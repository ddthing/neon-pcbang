import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";

import { tycoonApi, memberHash, RANKING_SQL, RATE_LIMITS, clampRankProgress, RANK_GUARD } from "../lib/cafe-tycoon.mjs";
import { TITLE_IDS } from "../lib/tycoon-title-ids.mjs";
import { clientIpKey, readTextCapped, applySecurityHeaders as applyHeaders } from "../lib/security-headers.mjs";
import { ARCADE_SUBMIT_MAX } from "../lib/cafe-arcade.mjs";
import { LINK as LINK_CFG } from "../lib/cafe-tycoon.mjs";
import { TITLES, TITLE_LADDER } from "../public/tycoon-achievements.mjs";
import { pvpArena } from "../lib/cafe-pvp.mjs";
import { arcadeLeaderboard } from "../lib/cafe-arcade.mjs";
import { gate, clearUserInviteSession } from "../lib/invite-gate.ts";
import { applySecurityHeaders, MAIN_HTML_CSP } from "../lib/security-headers.mjs";
import { GET as presenceGet, POST as presencePost } from "../app/api/presence/route.ts";
import { GET as snacksGet, POST as snacksPost } from "../app/api/snacks/route.ts";
import { GET as boardGet, POST as boardPost } from "../app/api/cafe-board/route.ts";
import { GET as weatherGet } from "../app/api/weather/route.ts";
import { GET as worldGet } from "../app/world.js/route.ts";
import { createCleanState, ZONES, seatExpansionLevel, seatExpansionInfo } from "../public/tycoon-engine.mjs";
import { migrateSave, serializeSave, SAVE_SOFT_LIMIT } from "../public/tycoon-save.mjs";
import { zonesWithPartitions } from "../public/tycoon-noise.mjs";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const SECRET = "cd".repeat(32);

function makeSqliteDb({ traceSelect = null } = {}) {
  const sqlite = new DatabaseSync(":memory:");
  const db = {
    prepare(sql) {
      const statement = sqlite.prepare(sql);
      const isSelect = /^\s*(?:SELECT|WITH)\b/i.test(sql);
      const bound = (...values) => ({
        _isSelect: isSelect,
        async first() {
          if (traceSelect) traceSelect(sql);
          return statement.get(...values) ?? null;
        },
        async all() {
          if (traceSelect) traceSelect(sql);
          return { results: statement.all(...values) };
        },
        async run() {
          const info = statement.run(...values);
          return { success: true, meta: { changes: Number(info.changes) } };
        },
      });
      return { ...bound(), bind: (...values) => bound(...values) };
    },
    async batch(statements) {
      sqlite.exec("BEGIN");
      try {
        const results = [];
        for (const statement of statements) {
          results.push(statement._isSelect ? await statement.all() : await statement.run());
        }
        sqlite.exec("COMMIT");
        return results;
      } catch (error) {
        sqlite.exec("ROLLBACK");
        throw error;
      }
    },
  };
  return { sqlite, db };
}

function applyMigrations(sqlite, maxPrefix = 9999, { clearResetAt = true } = {}) {
  const files = readdirSync(new URL("../drizzle/", import.meta.url))
    .filter((f) => /^\d{4}_.*\.sql$/.test(f))
    .sort()
    .filter((f) => Number(f.slice(0, 4)) <= maxPrefix);
  for (const f of files) {
    sqlite.exec(read(`drizzle/${f}`));
  }
  if (clearResetAt && maxPrefix >= 13) {
    sqlite.exec("DELETE FROM cafe_tycoon_meta WHERE key = 'play_reset_at'");
  }
  return files;
}

async function postTycoon(db, body, { now = Date.now(), ip = "10.0.0.1", secret = SECRET, headers = {} } = {}) {
  const req = new Request("https://motoongpc.com/api/tycoon", {
    method: "POST",
    headers: { "CF-Connecting-IP": ip, "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
  const res = await tycoonApi(req, db, now, { linkSecret: secret });
  return { res, status: res.status, body: await res.json() };
}

test("migration 0015 backfills save_version/equipped_title and RANKING_SQL uses partial index without table scan", async () => {
  const { sqlite } = makeSqliteDb();
  applyMigrations(sqlite, 14);

  sqlite.prepare(`INSERT INTO cafe_tycoon_saves (
    member_id, shop_name, owner_name, avatar, level, gold, hearts, day, season, reputation, total_earned, state_json, updated_at
  ) VALUES (?, ?, '사장', '000000', ?, 500, 10, 3, 'spring', 4.0, ?, ?, 1000)`)
    .run("m-v2", "구버전방", 9, 999_999, JSON.stringify({ version: 2, equippedTitle: "구칭호" }));
  sqlite.prepare(`INSERT INTO cafe_tycoon_saves (
    member_id, shop_name, owner_name, avatar, level, gold, hearts, day, season, reputation, total_earned, state_json, updated_at
  ) VALUES (?, ?, '사장', '000000', ?, 500, 10, 3, 'spring', 4.0, ?, ?, 1000)`)
    .run("m-v3", "신버전방", 5, 12_000, JSON.stringify({ version: 3, equippedTitle: "밤샘 장인" }));
  sqlite.prepare(`INSERT INTO cafe_tycoon_saves (
    member_id, shop_name, owner_name, avatar, level, gold, hearts, day, season, reputation, total_earned, state_json, updated_at
  ) VALUES (?, ?, '사장', '000000', ?, 500, 10, 3, 'spring', 4.0, ?, ?, 1000)`)
    .run("m-bad", "손상방", 99, 5_000_000, "{broken");

  sqlite.exec(read("drizzle/0015_tycoon_perf_security.sql"));

  const rows = sqlite.prepare("SELECT member_id, save_version, equipped_title FROM cafe_tycoon_saves ORDER BY member_id").all();
  assert.deepEqual(
    rows.map((r) => ({ id: r.member_id, ver: r.save_version, title: r.equipped_title })),
    [
      { id: "m-bad", ver: 0, title: "" },
      { id: "m-v2", ver: 2, title: "구칭호" },
      { id: "m-v3", ver: 3, title: "밤샘 장인" },
    ],
  );

  const plan = sqlite.prepare(`EXPLAIN QUERY PLAN ${RANKING_SQL}`).all();
  const detailText = plan.map((r) => r.detail).join(" | ");
  assert.match(detailText, /USING (?:COVERING )?INDEX cafe_tycoon_v3_rank/, `unexpected query plan: ${detailText}`);
  assert.doesNotMatch(detailText, /USE TEMP B-TREE/i);
  assert.doesNotMatch(detailText, /SCAN cafe_tycoon_saves(?! USING)/i);
  sqlite.close();
});

test("tycoonApi ranking privacy, storeId spoof isolation, save response stripping, and peek", async () => {
  const { sqlite, db } = makeSqliteDb();
  applyMigrations(sqlite);
  const memberA = randomUUID();
  const memberB = randomUUID();

  const stateA = createCleanState({ shopName: "A가게", ownerName: "알파" });
  stateA.equippedTitle = "라면 마스터";
  stateA.totalEarned = 8000;
  const jsonA = serializeSave(stateA);
  const storeIdA = JSON.parse(jsonA).storeId;

  const saveA = await postTycoon(db, {
    member: memberA,
    action: "save",
    shopName: "A가게",
    ownerName: "알파",
    level: 4,
    gold: 1200,
    hearts: 50,
    day: 5,
    totalEarned: 8000,
    stateJson: jsonA,
  }, { now: 1000, ip: "1.1.1.1" });
  assert.equal(saveA.status, 200);
  assert.equal(saveA.body.ok, true);
  assert.equal("rankings" in saveA.body, false, "save omits rankings to keep write path minimal");

  // Attacker attempts to copy victim storeId into another member save
  const stateB = createCleanState({ shopName: "A가게", ownerName: "알파" });
  stateB.storeId = storeIdA;
  stateB.totalEarned = 4000;
  const saveB = await postTycoon(db, {
    member: memberB,
    action: "save",
    shopName: "A가게",
    ownerName: "알파",
    level: 3,
    gold: 700,
    hearts: 20,
    day: 4,
    totalEarned: 4000,
    stateJson: serializeSave(stateB),
  }, { now: 2000, ip: "2.2.2.2" });
  assert.equal(saveB.status, 200);

  const getRes = await tycoonApi(new Request("https://motoongpc.com/api/tycoon"), db, 2100);
  const getBody = await getRes.json();
  assert.equal(getBody.rankings.length, 2);
  for (const row of getBody.rankings) {
    assert.equal("member_id" in row, false);
    assert.equal("store_id" in row, false);
    assert.equal(row.isMine, false);
  }

  const rankA = await postTycoon(db, { member: memberA, action: "rankings" }, { now: 2200, ip: "1.1.1.1" });
  assert.equal(rankA.status, 200);
  assert.equal(rankA.body.rankings[0].isMine, true);
  assert.equal(rankA.body.rankings[0].equipped_title, "라면 마스터");
  assert.equal(rankA.body.rankings[1].isMine, false);

  const loadB = await postTycoon(db, { member: memberB, action: "load" }, { now: 2300, ip: "2.2.2.2" });
  assert.equal(loadB.body.rankings[0].isMine, false);
  assert.equal(loadB.body.rankings[1].isMine, true);

  const peekA = await postTycoon(db, { member: memberA, action: "peek" }, { now: 2400, ip: "1.1.1.1" });
  assert.equal(peekA.status, 200);
  assert.equal(peekA.body.updatedAt, 1000);
  assert.equal(peekA.body.resetAt, null);
  sqlite.close();
});

test("tycoonApi enforces economy sanity caps against inflated totals/levels/days", async () => {
  const { sqlite, db } = makeSqliteDb();
  applyMigrations(sqlite);
  const member = randomUUID();

  // Day-1 save claiming astronomical totalEarned
  const day1 = await postTycoon(db, {
    member,
    action: "save",
    shopName: "과장방",
    ownerName: "테스트",
    level: 1,
    day: 1,
    totalEarned: 999_999_999,
    stateJson: JSON.stringify({ version: 3, day: 1, level: 1, totalEarned: 999_999_999 }),
  }, { now: 1000, ip: "3.3.3.3" });
  assert.equal(day1.status, 200);
  assert.equal(day1.body.saved.totalEarned, 20_000); // 1일차 첫 저장: 하루치 상한

  // Mismatched top-level payload trying to exceed stateJson values
  const mismatch = await postTycoon(db, {
    member,
    action: "save",
    shopName: "과장방",
    ownerName: "테스트",
    level: 99,
    day: 500,
    totalEarned: 10_000_000,
    stateJson: JSON.stringify({ version: 3, day: 2, level: 3, totalEarned: 1200 }),
  }, { now: 2000, ip: "3.3.3.3" });
  assert.equal(mismatch.status, 200);
  assert.equal(mismatch.body.saved.day, 2);
  assert.equal(mismatch.body.saved.level, 3);
  assert.equal(mismatch.body.saved.totalEarned, 1200);
  sqlite.close();
});

test("tycoonApi rate limits write, new-store, and link-create; link actions fail closed without secret and prune attempts", async () => {
  const { sqlite, db } = makeSqliteDb();
  applyMigrations(sqlite);

  // 1) Fail closed without valid linkSecret (>= 32 chars)
  const member = randomUUID();
  await postTycoon(db, {
    member,
    action: "save",
    shopName: "시크릿방",
    ownerName: "사장",
    stateJson: JSON.stringify({ version: 3 }),
  }, { now: 1000, ip: "4.4.4.4" });

  for (const badSecret of ["", "too-short"]) {
    const lc = await postTycoon(db, { member, action: "link-create" }, { now: 1100, ip: "4.4.4.1", secret: badSecret });
    assert.equal(lc.status, 503);
    assert.equal(lc.body.error, "unavailable");
    const lu = await postTycoon(db, { member, action: "link-use", code: "222222" }, { now: 1100, ip: "4.4.4.1", secret: badSecret });
    assert.equal(lu.status, 503);
    assert.equal(lu.body.error, "unavailable");
  }

  // 2) Link-create rate limit
  for (let i = 0; i < RATE_LIMITS.linkCreateMax; i++) {
    const r = await postTycoon(db, { member, action: "link-create" }, { now: 1200 + i, ip: "4.4.4.4" });
    assert.equal(r.status, 200);
  }
  const blockedLc = await postTycoon(db, { member, action: "link-create" }, { now: 1300, ip: "4.4.4.4" });
  assert.equal(blockedLc.status, 429);
  assert.equal(blockedLc.body.error, "rate_limit");

  // 3) noteLinkFail prunes expired attempt rows
  sqlite.prepare("INSERT INTO cafe_device_link_attempts (id, count, reset_at) VALUES ('stale-attempt', 9, 100)").run();
  const wrongUse = await postTycoon(db, { member, action: "link-use", code: "222222" }, { now: 2000, ip: "4.4.4.5" });
  assert.equal(wrongUse.status, 400);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM cafe_device_link_attempts WHERE id = 'stale-attempt'").get().n, 0);

  // 4) New store creation rate limit per IP
  for (let i = 0; i < RATE_LIMITS.newStoreMax; i++) {
    const r = await postTycoon(db, {
      member: randomUUID(),
      action: "save",
      shopName: `신규${i}`,
      ownerName: "사장",
      stateJson: JSON.stringify({ version: 3 }),
    }, { now: 3000 + i, ip: "5.5.5.5" });
    assert.equal(r.status, 200);
  }
  const blockedNew = await postTycoon(db, {
    member: randomUUID(),
    action: "save",
    shopName: "초과방",
    ownerName: "사장",
    stateJson: JSON.stringify({ version: 3 }),
  }, { now: 3100, ip: "5.5.5.5" });
  assert.equal(blockedNew.status, 429);
  assert.equal(blockedNew.body.error, "rate_limit");

  // 5) Write rate limit on existing store updates
  for (let i = 1; i < RATE_LIMITS.writeMax; i++) {
    const r = await postTycoon(db, {
      member,
      action: "save",
      shopName: "시크릿방",
      ownerName: "사장",
      stateJson: JSON.stringify({ version: 3 }),
    }, { now: 4000 + i, ip: "6.6.6.6" });
    assert.equal(r.status, 200);
  }
  const lastOk = await postTycoon(db, {
    member,
    action: "save",
    shopName: "시크릿방",
    ownerName: "사장",
    stateJson: JSON.stringify({ version: 3 }),
  }, { now: 4100, ip: "6.6.6.6" });
  assert.equal(lastOk.status, 200);
  const blockedWrite = await postTycoon(db, {
    member,
    action: "save",
    shopName: "시크릿방",
    ownerName: "사장",
    stateJson: JSON.stringify({ version: 3 }),
  }, { now: 4200, ip: "6.6.6.6" });
  assert.equal(blockedWrite.status, 429);
  assert.equal(blockedWrite.body.error, "rate_limit");
  sqlite.close();
});

test("tycoonApi, pvpArena, and arcadeLeaderboard reject cross-origin requests and strip unsafe inputs/error details", async () => {
  const { sqlite, db } = makeSqliteDb();
  applyMigrations(sqlite);
  const crossHeaders = { Origin: "https://evil.example", "Content-Type": "application/json" };

  for (const fn of [
    () => tycoonApi(new Request("https://motoongpc.com/api/tycoon", { method: "POST", headers: crossHeaders, body: "{}" }), db, 1000),
    () => pvpArena(new Request("https://motoongpc.com/api/pvp", { method: "POST", headers: crossHeaders, body: "{}" }), db, 1000),
    () => arcadeLeaderboard(new Request("https://motoongpc.com/api/arcade", { method: "POST", headers: crossHeaders, body: "{}" }), db, 1000),
  ]) {
    const res = await fn();
    assert.equal(res.status, 403);
    assert.deepEqual(await res.json(), { error: "origin" });
  }

  // Malformed JSON and internal DB failure never expose stack/detail
  const badJson = await tycoonApi(new Request("https://motoongpc.com/api/tycoon", { method: "POST", body: "{broken" }), db, 1000);
  assert.equal(badJson.status, 400);
  assert.deepEqual(await badJson.json(), { error: "request" });

  const brokenDb = {
    async batch() { throw new Error("SQLITE_TOP_SECRET_SCHEMA_DETAIL"); },
    prepare() { throw new Error("SQLITE_TOP_SECRET_SCHEMA_DETAIL"); },
  };
  const errRes = await tycoonApi(new Request("https://motoongpc.com/api/tycoon"), brokenDb, 1000);
  assert.equal(errRes.status, 500);
  const errBody = await errRes.json();
  assert.deepEqual(errBody, { error: "server" });
  assert.equal("detail" in errBody, false);

  // PvP seat/targetSeat sanitization + safe textContent DOM rendering
  const pvpCreate = await pvpArena(new Request("https://motoongpc.com/api/pvp", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "create",
      token: randomUUID(),
      game: "omok",
      name: "테스터",
      seat: "<script>alert(1)</script>",
      targetSeat: "<img onerror=1>",
    }),
  }), db, 1000);
  assert.equal(pvpCreate.status, 200);
  const pvpData = await pvpCreate.json();
  assert.equal(pvpData.match.hostSeat, "");
  assert.equal(pvpData.match.invitedSeat, undefined);

  const pvpJs = read("public/pvp.js");
  assert.doesNotMatch(pvpJs, /roomsList\.innerHTML\s*=.*hostName/);
  assert.match(pvpJs, /titleEl\.textContent\s*=/);
  assert.match(pvpJs, /subEl\.textContent\s*=/);

  // Arcade metric sanitization
  const arcRes = await arcadeLeaderboard(new Request("https://motoongpc.com/api/arcade", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "submit",
      game: "tetris",
      mode: "standard",
      member: randomUUID(),
      nickname: "플레이어",
      score: 1200,
      metric: "42줄 <script>xss</script>",
    }),
  }), db, 1000);
  assert.equal(arcRes.status, 200);
  const arcData = await arcRes.json();
  assert.equal(/[<>]/.test(arcData.entries[0].metric), false);
  sqlite.close();
});

test("legacy retired API and world.js handlers return 410 Gone with no-store", async () => {
  const checks = [
    presenceGet(),
    presencePost(),
    snacksGet(),
    snacksPost(),
    boardGet(),
    boardPost(),
    weatherGet(),
    worldGet(),
  ];
  for (const res of checks) {
    assert.equal(res.status, 410);
    assert.equal(res.headers.get("Cache-Control"), "no-store");
    assert.equal(res.headers.get("X-Content-Type-Options"), "nosniff");
  }
});

test("invite-gate caches static asset checks briefly, invalidates on mutations, never treats /api/*.js as static, and prunes expired rows", async () => {
  let selectCount = 0;
  const { sqlite, db } = makeSqliteDb({
    traceSelect(sql) {
      if (/^\s*SELECT\b/i.test(sql)) selectCount += 1;
    },
  });
  sqlite.exec(read("drizzle/0002_invitation_access.sql"));
  sqlite.exec(read("drizzle/0003_invite_form_tokens.sql"));
  sqlite.exec(read("drizzle/0004_invite_code_vault.sql"));
  sqlite.exec(read("drizzle/0022_legal_consents.sql"));

  const password = "admin-password-over-16-chars";
  const env = { DB: db, NEON_ADMIN_PASSWORD: password, NEON_INVITE_VAULT_KEY: "9a".repeat(32) };
  const origin = "https://pcbang.example.test";
  const get = (path, cookie) => new Request(origin + path, { headers: cookie ? { Cookie: cookie } : {} });
  const getCsrf = async (path, cookie) => {
    const res = await gate(get(path, cookie), env);
    const html = await res.text();
    const m = html.match(/name="csrf" value="([a-f0-9]{64})"/);
    assert.ok(m);
    return m[1];
  };
  const submit = (path, values, cookie, csrf) => new Request(origin + path, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", ...(cookie ? { Cookie: cookie } : {}) },
    body: new URLSearchParams({ csrf, ...(path === "/auth/redeem" ? { agree: "yes" } : {}), ...values }).toString(),
  });

  // Insert an already-expired session and attempt row to verify pruning
  sqlite.prepare("INSERT INTO invite_sessions (id, token_hash, role, invite_id, created_at, expires_at) VALUES ('exp-1', 'dead', 'admin', NULL, 1, 2)").run();
  sqlite.prepare("INSERT INTO invite_login_attempts (id, count, reset_at) VALUES ('exp-att', 5, 2)").run();

  const adminLoginCsrf = await getCsrf("/admin/login");
  // Trigger rateLimit once to ensure expired attempt cleanup runs
  await gate(submit("/auth/admin-login", { password: "wrong" }, null, adminLoginCsrf), env);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM invite_login_attempts WHERE id = 'exp-att'").get().n, 0);

  const adminLoginCsrf2 = await getCsrf("/admin/login");
  const adminRes = await gate(submit("/auth/admin-login", { password }, null, adminLoginCsrf2), env);
  const adminCookie = adminRes.headers.get("Set-Cookie").split(";")[0];
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM invite_sessions WHERE id = 'exp-1'").get().n, 0);

  // Create invite & redeem user cookie
  const panelCsrf = await getCsrf("/admin", adminCookie);
  const created = await gate(submit("/auth/invite-create", { label: "cache-test", count: "1", days: "7", sheets: "1" }, adminCookie, panelCsrf), env);
  const revealHtml = await (await gate(get(created.headers.get("Location"), adminCookie), env)).text();
  const code = revealHtml.match(/value="([2-9A-HJKMNP-Z]{4}(?:-[2-9A-HJKMNP-Z]{4}){2})"/)?.[1];
  assert.ok(code);

  const inviteCsrf = await getCsrf("/invite");
  const redeemRes = await gate(submit("/auth/redeem", { code }, null, inviteCsrf), env);
  const userCookie = redeemRes.headers.get("Set-Cookie").split(";")[0];

  // 1) /api/foo.js must NEVER be treated as a cacheable static asset
  const apiNoCookie = await gate(get("/api/foo.js"), env);
  assert.equal(apiNoCookie.status, 401);

  // 2) After cache invalidation (or cold worker), 1st static hit checks D1 then caches for 15s (0 D1 SELECTs)
  const coldCsrf = await getCsrf("/admin", adminCookie);
  await gate(submit("/auth/access-mode", { mode: "invite" }, adminCookie, coldCsrf), env);
  selectCount = 0;
  assert.equal(await gate(get("/tycoon-v2.js", userCookie), env), null);
  assert.ok(selectCount >= 1, "first cold static hit queries D1 once to validate access mode and session");
  const afterWarm = selectCount;
  assert.equal(await gate(get("/tycoon-v2.css", userCookie), env), null);
  assert.equal(await gate(get("/vendor/three/three.min.js", userCookie), env), null);
  assert.equal(selectCount, afterWarm, "repeat static assets hit memory cache with zero D1 SELECTs");

  // 3) HTML and API still verify session live against D1
  const beforeHtml = selectCount;
  assert.equal(await gate(get("/", userCookie), env), null);
  assert.ok(selectCount > beforeHtml);

  // 4) clearUserInviteSession immediately invalidates cached static session
  const cleared = await clearUserInviteSession(db, get("/", userCookie));
  assert.match(cleared, /Max-Age=0/);
  const kicked = await gate(get("/tycoon-v2.js", userCookie), env);
  assert.equal(kicked.status, 303);
  assert.equal(kicked.headers.get("Location"), "/invite");

  // 5) Public access mode caches static assets and invalidates immediately when toggled back to invite
  const modeCsrf = await getCsrf("/admin", adminCookie);
  await gate(submit("/auth/access-mode", { mode: "public", confirm: "yes" }, adminCookie, modeCsrf), env);
  assert.equal(await gate(get("/tycoon-v2.js"), env), null);
  const pubBefore = selectCount;
  assert.equal(await gate(get("/tycoon-v2.css"), env), null);
  assert.equal(selectCount, pubBefore, "public mode static asset hits accessModeCache");

  const modeCsrf2 = await getCsrf("/admin", adminCookie);
  await gate(submit("/auth/access-mode", { mode: "invite" }, adminCookie, modeCsrf2), env);
  const deniedAfterToggle = await gate(get("/tycoon-v2.js"), env);
  assert.equal(deniedAfterToggle.status, 303);
  assert.equal(deniedAfterToggle.headers.get("Location"), "/invite");
  sqlite.close();
});

test("security headers helper sets CSP, X-Frame-Options, nosniff, and worker wires private asset caching", () => {
  const assetResp = applySecurityHeaders(new Response("ok"), { cacheControl: "private, max-age=600, stale-while-revalidate=86400" });
  assert.equal(assetResp.headers.get("X-Content-Type-Options"), "nosniff");
  assert.equal(assetResp.headers.get("Referrer-Policy"), "strict-origin-when-cross-origin");
  assert.equal(assetResp.headers.get("Permissions-Policy"), "camera=(), microphone=(), geolocation=()");
  assert.equal(assetResp.headers.get("Cache-Control"), "private, max-age=600, stale-while-revalidate=86400");
  assert.equal(assetResp.headers.get("Content-Security-Policy"), null);

  const htmlResp = applySecurityHeaders(new Response("<h1>hi</h1>"), { isHtml: true });
  assert.equal(htmlResp.headers.get("X-Frame-Options"), "DENY");
  assert.equal(htmlResp.headers.get("Content-Security-Policy"), MAIN_HTML_CSP);

  const existingCsp = applySecurityHeaders(new Response("<h1>gate</h1>", { headers: { "Content-Security-Policy": "default-src 'none'" } }), { isHtml: true });
  assert.equal(existingCsp.headers.get("Content-Security-Policy"), "default-src 'none'");

  const workerTs = read("worker/index.ts");
  assert.match(workerTs, /applySecurityHeaders/);
  assert.match(workerTs, /private, max-age=604800/);
  assert.match(workerTs, /private, max-age=600/);
  // 게임 코드는 배포 직후 옛 파일이 쓰이지 않도록 매번 확인한다 (뮤즈 검수 12-07)
  assert.match(workerTs, /gameCode \? "private, no-cache"/);
  assert.doesNotMatch(workerTs, /public, max-age=/);
});

test("late-game save serialization compacts below SAVE_SOFT_LIMIT and round-trips seatStates cleanly", () => {
  const s = createCleanState({ shopName: "풀확장방", ownerName: "만렙" });
  s.unlockedZones = ZONES.map((z) => z.id);
  for (const z of ZONES) {
    s.zonePcTier[z.id] = 4;
    s.seatExpansions[z.id] = seatExpansionInfo(s, z.id)?.max || 0;
    for (let i = 0; i < (z.seats?.length || 6) + seatExpansionLevel(s, z); i++) {
      s.seatStates[`${z.id}-${i}`] = { occupantId: null, need: null, recipeId: null, vip: false, dirty: false, progress: 0 };
    }
  }
  s.seatStates["st-0"] = { occupantId: "c1", need: "order", recipeId: "cup_ramen", vip: false, dirty: true, progress: 0.3 };
  s.placedFurniture = Array.from({ length: 40 }, (_, i) => ({ uid: `f-${i}`, itemId: "bear_rug", tx: 10 + (i % 10), ty: 10 + Math.floor(i / 10), rot: 0 }));
  s.econ.history = Array.from({ length: 30 }, (_, d) => ({ day: d + 1, inc: 3000 + d * 10, exp: 1200, net: 1800, guests: 35, rating: 4.5 }));
  s.meta.visitedShops = {
    _social: { likes: { s1: true, s2: true }, replies: { s1: [{ author: "나", text: "감사합니다", at: 1700000000000 }] } },
  };
  for (let i = 0; i < 10; i++) {
    s.meta.visitedShops[`shop-${i}`] = {
      stars: 5,
      note: `이웃 PC방 ${i} 방문 후기입니다. 인테리어가 멋지고 음식이 맛있어요!`,
      bought: true,
      visitedDay: i + 1,
      snackBought: true,
      at: 1700000000000 + i,
      entries: Array.from({ length: 5 }, (_, j) => ({ author: `손님${j}`, text: `응원 남기고 갑니다 ${j}`, at: 1700000000000 })),
      replies: Array.from({ length: 3 }, (_, j) => ({ author: "사장님", text: `답글 ${j}`, at: 1700000000000 })),
      snapshot: { ownerName: `사장${i}`, avatar: "30241032", catBoss: false, title: "전설의 사장님", level: 20, bio: "최고의 매장" },
    };
  }
  s.customers = Array.from({ length: 20 }, (_, i) => ({
    id: `c-${i}`, townId: "mina", name: `손님${i}`, avatar: "10023100", state: "sitting",
    seatId: i === 0 ? "st-0" : `g-${i}`, x: 120, y: 120, sat: 82.4, lines: ["긴 대사".repeat(10)], path: [{ x: 1, y: 2 }], why: { game: 2.4 },
  }));

  const raw = serializeSave(s);
  assert.ok(raw.length <= SAVE_SOFT_LIMIT, `late-game save ${raw.length} exceeded SAVE_SOFT_LIMIT ${SAVE_SOFT_LIMIT}`);

  const migrated = migrateSave(JSON.parse(raw));
  assert.ok(migrated);
  assert.equal(migrated.state.version, 3);
  assert.equal(migrated.state.seatStates["st-0"].dirty, true);
  assert.ok(Object.keys(migrated.state.seatStates).length >= 57, "all unlocked empty seatStates restored on load");
});

test("boot CSS bundle minimized, lazy arcade style loader ordered properly, and noise/renderer hot-path caches hold", () => {
  const html = read("app/cafe.html");
  const stylesheets = [...html.matchAll(/<link\s+rel="stylesheet"[^>]*href="([^"]+)"/g)].map((m) => m[1]);
  // 본문 글꼴 CSS 는 @import 대신 HTML 에서 나란히 받는다 (12-09 성능 점검)
  assert.deepEqual(stylesheets, ["https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;600;700&amp;display=swap", "./tycoon-v2.css"]);
  const preloads = html.match(/<link\s+rel="modulepreload"/g) || [];
  assert.ok(preloads.length >= 10, `expected >= 10 modulepreload hints, got ${preloads.length}`);

  const appJs = read("public/app.js");
  assert.match(appJs, /function ensureArcadeStyles\(\)/);
  assert.match(appJs, /insertBefore\(link, anchor\)/);

  const rendererJs = read("public/tycoon-renderer.js");
  assert.match(rendererJs, /new ResizeObserver/);
  assert.match(rendererJs, /ro\?\.disconnect\(\)/);
  const renderStart = rendererJs.indexOf("function render(state,");
  const renderSection = rendererJs.slice(renderStart, renderStart + 4000);
  assert.doesNotMatch(renderSection, /JSON\.stringify\(/);

  // zonesWithPartitions returns identical cached Set while partition layout is unchanged
  const st = createCleanState();
  const z1 = zonesWithPartitions(st);
  const z2 = zonesWithPartitions(st);
  assert.equal(z1, z2);
  st.placedFurniture.push({ uid: "p1", itemId: "partition", tx: 22, ty: 20, rot: 0 });
  const z3 = zonesWithPartitions(st);
  assert.notEqual(z3, z2);
  assert.ok(z3.size >= 1);
});

test("ranking guard: a fresh store cannot jump to day 99999 with huge earnings, and progress is bounded by real elapsed time", async () => {
  const { sqlite, db } = makeSqliteDb();
  applyMigrations(sqlite);
  const member = randomUUID();
  const t0 = 1_800_000_000_000;
  const save = (over, now) => postTycoon(db, {
    member, action: "save", shopName: "뻥튀기", ownerName: "테스트", level: 5, ...over,
    stateJson: JSON.stringify({ version: 3, level: 5, day: over.day, totalEarned: over.totalEarned, equippedTitle: over.title ?? "" }),
  }, { now, ip: "9.9.9.9" });

  // 첫 저장에 99999일차·9억 G → 첫 저장 허용치(30일 남짓)까지만
  const first = await save({ day: 99_999, totalEarned: 999_999_999 }, t0);
  assert.equal(first.status, 200);
  assert.ok(first.body.saved.day <= 2 + RANK_GUARD.firstSaveDays, `day ${first.body.saved.day}`);
  assert.ok(first.body.saved.totalEarned <= (first.body.saved.day + 1) * RANK_GUARD.earnPerDayMax);

  // 10초 뒤 다시 크게 부풀려도 흐른 시간만큼(하루 남짓)만 오른다
  const second = await save({ day: 99_999, totalEarned: 999_999_999 }, t0 + 10_000);
  assert.ok(second.body.saved.day <= first.body.saved.day + 2);
  assert.ok(second.body.saved.totalEarned <= first.body.saved.totalEarned + 3 * RANK_GUARD.earnPerDayMax);

  // 정상 진행(196초에 하루, 하루 3,000G)은 그대로 통과한다
  const legit = randomUUID();
  let now = t0;
  for (let day = 1; day <= 6; day++) {
    const r = await postTycoon(db, { member: legit, action: "save", shopName: "정직", ownerName: "테스트", level: 2, day, totalEarned: day * 3000,
      stateJson: JSON.stringify({ version: 3, level: 2, day, totalEarned: day * 3000 }) }, { now, ip: "8.8.8.8" });
    assert.equal(r.body.saved.day, day);
    assert.equal(r.body.saved.totalEarned, day * 3000);
    now += 196_000;
  }
  sqlite.close();
});

test("ranking guard: clampRankProgress treats a lower total as a new store and never returns more than time allows", () => {
  const prev = { day: 40, total_earned: 120_000, updated_at: 1_000_000 };
  // 3배속 하루(약 65초) 뒤 41일차 +5,000G: 통과
  assert.deepEqual(clampRankProgress({ day: 41, totalEarned: 125_000 }, prev, 1_000_000 + 65_000), { day: 41, totalEarned: 125_000 });
  // 같은 시각에 1,000일 점프: 잘림
  const jump = clampRankProgress({ day: 1040, totalEarned: 90_000_000 }, prev, 1_000_000 + 1000);
  assert.ok(jump.day <= 42 && jump.totalEarned <= 120_000 + 3 * RANK_GUARD.earnPerDayMax);
  // 새 매장(누적이 줄어듦): 1일차·0G 기준으로 다시
  const fresh = clampRankProgress({ day: 1, totalEarned: 119_999 }, prev, 1_000_000 + 1000);
  assert.equal(fresh.day, 1);
  assert.ok(fresh.totalEarned <= RANK_GUARD.earnPerDayMax);
  // 오프라인으로 하루(실시간) 놀다 온 저장은 그만큼 허용
  const offline = clampRankProgress({ day: 300, totalEarned: 900_000 }, prev, 1_000_000 + 86_400_000);
  assert.deepEqual(offline, { day: 300, totalEarned: 900_000 });
});

test("ranking guard: only real game titles reach the ranking board, and the server list matches the game's", async () => {
  assert.deepEqual([...TITLE_IDS].sort(), [...new Set([...TITLES.map((t) => t.id), ...TITLE_LADDER.map((t) => t.id)])].sort());
  const { sqlite, db } = makeSqliteDb();
  applyMigrations(sqlite);
  const titleOf = async (title, raw = null) => {
    const member = randomUUID();
    const stateJson = raw ?? JSON.stringify({ version: 3, level: 1, day: 1, totalEarned: 0, equippedTitle: title });
    const r = await postTycoon(db, { member, action: "save", shopName: "칭호", ownerName: "테스트", level: 1, day: 1, totalEarned: 0, stateJson }, { now: 5000, ip: `7.7.7.${Math.floor(Math.random() * 200)}` });
    assert.equal(r.status, 200);
    return sqlite.prepare("SELECT equipped_title AS t FROM cafe_tycoon_saves WHERE member_id = ?").get(await memberHash(member)).t;
  };
  assert.equal(await titleOf("라면 마스터"), "라면 마스터");
  assert.equal(await titleOf("운영자"), "");
  assert.equal(await titleOf("2026년 12월 시즌 1위!"), "");
  // 정식 전환 전에는 베타 졸업생을 달 수 없다
  assert.equal(await titleOf("베타 졸업생"), "");
  // \\u 이스케이프로 얼리 테스터 검사를 피해 가던 경로 (명단에 없는 기기)
  const escaped = `{"version":3,"level":1,"day":1,"totalEarned":0,"equippedTitle":"\\uc5bc\\ub9ac \\ud14c\\uc2a4\\ud130"}`;
  assert.equal(JSON.parse(escaped).equippedTitle, "얼리 테스터");
  assert.equal(await titleOf(null, escaped), "");
  sqlite.close();
});

test("hardening 2: IPv6 addresses are limited per /64, HSTS is set, oversized bodies are refused before reading", async () => {
  const ipOf = (ip) => clientIpKey(new Request("https://x.test/", { headers: { "CF-Connecting-IP": ip } }));
  assert.equal(ipOf("203.0.113.9"), "203.0.113.9");
  assert.equal(ipOf("2001:db8:12:34:aaaa:bbbb:cccc:dddd"), ipOf("2001:0db8:0012:0034::1"));
  assert.notEqual(ipOf("2001:db8:12:34::1"), ipOf("2001:db8:12:35::1"));
  assert.equal(ipOf("2001:db8::1"), ipOf("2001:db8:0:0:ffff::2"));
  assert.equal(clientIpKey(new Request("https://x.test/")), "unknown");

  const withHeaders = applyHeaders(new Response("ok"));
  assert.match(withHeaders.headers.get("Strict-Transport-Security") || "", /max-age=\d{7,}/);

  let read = false;
  const big = { headers: new Headers({ "Content-Length": "999999" }), text: async () => { read = true; return ""; } };
  assert.equal(await readTextCapped(big, 2048), null);
  assert.equal(read, false, "body is not read when Content-Length is already too large");
  assert.equal(await readTextCapped(new Request("https://x.test/", { method: "POST", body: "x".repeat(3000) }), 2048), null);
  assert.equal(await readTextCapped(new Request("https://x.test/", { method: "POST", body: "{}" }), 2048), "{}");
});

test("hardening 2: arcade score submits are rate limited per address, listing is not", async () => {
  const { sqlite, db } = makeSqliteDb();
  applyMigrations(sqlite);
  const call = (body, ip) => arcadeLeaderboard(new Request("https://motoongpc.com/api/arcade", {
    method: "POST", headers: { "CF-Connecting-IP": ip, "Content-Type": "application/json" }, body: JSON.stringify(body),
  }), db, 50_000);
  let last = 200;
  for (let i = 0; i < ARCADE_SUBMIT_MAX + 1; i++) last = (await call({ game: "tetris", action: "submit", member: randomUUID(), score: 10 + i }, "2001:db8:1:2::" + (i + 1).toString(16))).status;
  assert.equal(last, 429, "the same /64 cannot keep submitting with fresh device ids");
  assert.equal((await call({ game: "tetris", action: "list" }, "2001:db8:1:2::1")).status, 200);
  assert.equal((await call({ game: "tetris", action: "submit", member: randomUUID(), score: 5 }, "198.51.100.7")).status, 200);
  const rows = sqlite.prepare("SELECT COUNT(*) AS n FROM cafe_leaderboard").get().n;
  assert.equal(rows, ARCADE_SUBMIT_MAX + 1);
  sqlite.close();
});

test("hardening 2: device-link guessing hits a global ceiling even when every guess comes from a new address", async () => {
  const { sqlite, db } = makeSqliteDb();
  applyMigrations(sqlite);
  let blockedAt = -1;
  for (let i = 0; i < LINK_CFG.globalMaxFails + 5; i++) {
    const r = await postTycoon(db, { member: randomUUID(), action: "link-use", code: "ABCDEF".replace("A", "23456789"[i % 8]) }, { now: 9000 + i, ip: `10.${(i >> 8) & 255}.${i & 255}.9` });
    if (r.body.error === "blocked") { blockedAt = i; break; }
  }
  assert.ok(blockedAt >= LINK_CFG.globalMaxFails - 1 && blockedAt <= LINK_CFG.globalMaxFails + 1, `blocked at ${blockedAt}`);
  sqlite.close();
});

test("hardening 12-08: wrong link codes from one network block that network, not everyone", async () => {
  const { sqlite, db } = makeSqliteDb();
  applyMigrations(sqlite);
  const guess = (i, ip) => postTycoon(db, { member: randomUUID(), action: "link-use", code: "ABCDEF".replace("A", "23456789"[i % 8]) }, { now: 9000 + i, ip });
  // 같은 /24 안에서 주소를 바꿔 가며 틀리면 망 상한에서 막힌다
  let blockedAt = -1;
  for (let i = 0; i < LINK_CFG.netMaxFails + 5; i++) {
    const r = await guess(i, `203.0.113.${i + 1}`);
    if (r.body.error === "blocked") { blockedAt = i; break; }
  }
  assert.equal(blockedAt, LINK_CFG.netMaxFails, `network blocked at ${blockedAt}`);
  // 다른 망의 사람은 그대로 코드를 넣을 수 있다 (막힘이 아니라 「코드가 틀림」)
  const other = await guess(99, "198.51.100.7");
  assert.notEqual(other.body.error, "blocked");
  // 전체 상한은 몇 사람이 일부러 틀려서 모두를 막기 어렵게 충분히 높다
  assert.ok(LINK_CFG.globalMaxFails >= 1000 && LINK_CFG.netMaxFails > LINK_CFG.maxFails);
  sqlite.close();
});
