// 베타 모집 준비: 서버 초기화 마이그레이션(0013) · 구 초대코드 회수(0014) · 기기 저장 초기화 장치 검증
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { DatabaseSync } from "node:sqlite";

import { tycoonApi, loadServerResetAt } from "../lib/cafe-tycoon.mjs";
import { gate } from "../lib/invite-gate.ts";
import { cloudDecision, shouldResetLocalForServer, effectiveResetAt } from "../public/tycoon-cloud.mjs";
import { createCleanState } from "../public/tycoon-engine.mjs";
import { serializeSave } from "../public/tycoon-save.mjs";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");

function makeSqliteDb() {
  const sqlite = new DatabaseSync(":memory:");
  const db = {
    prepare(sql) {
      const statement = sqlite.prepare(sql);
      const bound = (...values) => ({
        async first() { return statement.get(...values) ?? null; },
        async all() { return { results: statement.all(...values) }; },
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
        for (const statement of statements) results.push(await statement.run());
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

function applyMigrations(sqlite, maxPrefix) {
  const files = readdirSync(new URL("../drizzle/", import.meta.url))
    .filter((f) => /^\d{4}_.*\.sql$/.test(f))
    .sort()
    .filter((f) => Number(f.slice(0, 4)) <= maxPrefix);
  for (const f of files) {
    sqlite.exec(read(`drizzle/${f}`));
  }
  return files;
}

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
const SECRET = "ab".repeat(32);

async function postTycoon(db, body, now = Date.now(), ip = "1.1.1.1") {
  const req = new Request("https://motoongpc.com/api/tycoon", {
    method: "POST",
    headers: { "CF-Connecting-IP": ip },
    body: JSON.stringify(body),
  });
  const res = await tycoonApi(req, db, now, { linkSecret: SECRET });
  return { status: res.status, body: await res.json() };
}

function makeShopPayload(member, name, gold = 500, extra = {}) {
  const s = createCleanState({ shopName: name, ownerName: "사장" });
  s.gold = gold;
  return {
    member,
    action: "save",
    shopName: s.shopName,
    ownerName: s.ownerName,
    level: s.level,
    gold: s.gold,
    day: s.day,
    totalEarned: s.totalEarned,
    stateJson: serializeSave(s),
    ...extra,
  };
}

test("migration 0013: wipes all 11 play tables, sets play_reset_at, and preserves invite_* tables", async () => {
  const { sqlite, db } = makeSqliteDb();
  applyMigrations(sqlite, 12);

  // Seed all 11 play tables
  const s = createCleanState({ shopName: "옛 테스트방", ownerName: "테스터" });
  sqlite.prepare(`INSERT INTO cafe_tycoon_saves (member_id, shop_name, owner_name, level, gold, day, total_earned, state_json, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).run("m1", s.shopName, s.ownerName, 3, 999, 5, 1200, serializeSave(s), 1000);

  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS cafe_device_links (
      code_hash TEXT PRIMARY KEY NOT NULL, member_id TEXT NOT NULL, sealed_member TEXT NOT NULL,
      created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, used_at INTEGER)`).bind(),
    db.prepare(`CREATE TABLE IF NOT EXISTS cafe_device_link_attempts (
      id TEXT PRIMARY KEY NOT NULL, count INTEGER NOT NULL, reset_at INTEGER NOT NULL)`).bind(),
  ]);
  sqlite.prepare(`INSERT INTO cafe_device_links (code_hash, member_id, sealed_member, created_at, expires_at) VALUES (?, ?, ?, ?, ?)`)
    .run("h1", "m1", "sealed", 100, 200);
  sqlite.prepare(`INSERT INTO cafe_device_link_attempts (id, count, reset_at) VALUES (?, ?, ?)`)
    .run("ip1", 3, 999999);
  sqlite.prepare(`INSERT INTO cafe_board_posts (id, kind, title, detail, status, created_at) VALUES (?, ?, ?, ?, ?, ?)`)
    .run("p1", "bug", "제목", "내용", "pending", 1000);
  sqlite.prepare(`INSERT INTO cafe_leaderboard (id, game, mode, member_id, nickname, score, metric, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
    .run("l1", "tetris", "standard", "m1", "닉", 100, "100점", 1000);
  sqlite.prepare(`INSERT INTO cafe_pvp_matches (id, game, status, host_id, host_name, turn, state_json, created_at, updated_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run("m1", "omok", "waiting", "h1", "호스트", "host", "{}", 1000, 1000, 2000);
  sqlite.prepare(`INSERT INTO cafe_visitors (id, name, color, x, y, facing, seat, wave, expires) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run("v1", "방문자", 1, 0, 0, 0, "hall:1", 0, 9999);
  sqlite.prepare(`INSERT INTO cafe_orders (id, member_id, seat, items, quantity, coupon, created_at, ready_at, visitor_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run("o1", "m1", "hall:1", "ramen", 1, 0, 1000, 2000, "v1");
  sqlite.prepare(`INSERT INTO cafe_loyalty (member_id, day, day_ms, total_ms, active_at, claim_day, stamps) VALUES (?, ?, ?, ?, ?, ?, ?)`)
    .run("m1", "2026-12-01", 10, 10, 1000, "", 1);
  sqlite.prepare(`INSERT INTO cafe_chat_messages (id, space, sender, text, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)`)
    .run("c1", "hall", "유저", "안녕", 1000, 9000);
  sqlite.prepare(`INSERT INTO cafe_chat_rate_limits (actor_id, last_sent_at, window_started_at, window_count, last_text_hash, last_nonce, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?)`)
    .run("a1", 1000, 1000, 1, "hash", "n1", 9000);

  // Seed invite_* tables
  sqlite.prepare(`INSERT INTO invite_codes (id, code_hash, label, created_at, expires_at, max_uses, uses) VALUES (?, ?, ?, ?, ?, ?, ?)`)
    .run("inv-1", "ch-1", "기존 테스터", 1000, 9999999999999, 5, 1);
  sqlite.prepare(`INSERT INTO invite_sessions (id, token_hash, role, invite_id, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)`)
    .run("sess-u", "th-u", "user", "inv-1", 1000, 9999999999999);
  sqlite.prepare(`INSERT INTO invite_sessions (id, token_hash, role, invite_id, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)`)
    .run("sess-a", "th-a", "admin", null, 1000, 9999999999999);

  // Apply 0013 only
  sqlite.exec(read("drizzle/0013_beta_play_reset.sql"));

  const playTables = [
    "cafe_tycoon_saves", "cafe_device_links", "cafe_device_link_attempts",
    "cafe_board_posts", "cafe_leaderboard", "cafe_pvp_matches",
    "cafe_orders", "cafe_visitors", "cafe_loyalty",
    "cafe_chat_messages", "cafe_chat_rate_limits",
  ];
  for (const tbl of playTables) {
    const cnt = sqlite.prepare(`SELECT COUNT(*) AS cnt FROM ${tbl}`).get().cnt;
    assert.equal(cnt, 0, `${tbl} must be wiped`);
  }

  const metaRow = sqlite.prepare(`SELECT value FROM cafe_tycoon_meta WHERE key = 'play_reset_at'`).get();
  assert.ok(metaRow && Number(metaRow.value) > 1700000000000, "play_reset_at must be valid ms epoch");
  assert.equal(await loadServerResetAt(db), Number(metaRow.value));

  // invite_* untouched by 0013
  assert.equal(sqlite.prepare(`SELECT COUNT(*) AS cnt FROM invite_codes`).get().cnt, 1);
  assert.equal(sqlite.prepare(`SELECT revoked_at FROM invite_codes WHERE id = 'inv-1'`).get().revoked_at, null);
  assert.equal(sqlite.prepare(`SELECT COUNT(*) AS cnt FROM invite_sessions`).get().cnt, 2);
  assert.equal(sqlite.prepare(`SELECT value FROM invite_settings WHERE key = 'site_access'`).get().value, "invite");
});

test("migration 0014 + gate(): revokes old test codes and user sessions while keeping admin session & new code flow", async () => {
  const { sqlite, db } = makeSqliteDb();
  applyMigrations(sqlite, 13);

  const sha = (v) => createHash("sha256").update(v).digest("hex");
  const now = Date.now();
  const future = now + 86400_000 * 30;
  const oldCode = "2233-4455-6677";
  const unusedCode = "3344-5566-7788";
  const userToken = "u_" + "a".repeat(64);
  const adminToken = "a_" + "b".repeat(64);

  sqlite.prepare(`INSERT INTO invite_codes (id, code_hash, label, created_at, expires_at, max_uses, uses, revoked_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
    .run("inv-old-revoked", sha("9999-8888-7777"), "이미 회수", 1000, future, 1, 0, 12345);
  sqlite.prepare(`INSERT INTO invite_codes (id, code_hash, label, created_at, expires_at, max_uses, uses, revoked_at) VALUES (?, ?, ?, ?, ?, ?, ?, NULL)`)
    .run("inv-used", sha(oldCode), "뮤즈 테스트", 1000, future, 5, 1);
  sqlite.prepare(`INSERT INTO invite_codes (id, code_hash, label, created_at, expires_at, max_uses, uses, revoked_at) VALUES (?, ?, ?, ?, ?, ?, ?, NULL)`)
    .run("inv-unused", sha(unusedCode), "미사용 구코드", 1000, future, 1, 0);

  sqlite.prepare(`INSERT INTO invite_sessions (id, token_hash, role, invite_id, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)`)
    .run("s-user", sha(userToken), "user", "inv-used", 1000, future);
  sqlite.prepare(`INSERT INTO invite_sessions (id, token_hash, role, invite_id, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)`)
    .run("s-admin", sha(adminToken), "admin", null, 1000, future);

  sqlite.exec(read("drizzle/0014_beta_revoke_test_invites.sql"));
  sqlite.exec(read("drizzle/0022_legal_consents.sql")); // 입장 시 약관 동의 기록 표

  assert.equal(sqlite.prepare(`SELECT revoked_at FROM invite_codes WHERE id = 'inv-old-revoked'`).get().revoked_at, 12345);
  assert.ok(sqlite.prepare(`SELECT revoked_at FROM invite_codes WHERE id = 'inv-used'`).get().revoked_at > 0);
  assert.ok(sqlite.prepare(`SELECT revoked_at FROM invite_codes WHERE id = 'inv-unused'`).get().revoked_at > 0);
  assert.equal(sqlite.prepare(`SELECT COUNT(*) AS cnt FROM invite_sessions WHERE role = 'user'`).get().cnt, 0);
  assert.equal(sqlite.prepare(`SELECT COUNT(*) AS cnt FROM invite_sessions WHERE role = 'admin'`).get().cnt, 1);
  assert.equal(sqlite.prepare(`SELECT value FROM invite_settings WHERE key = 'site_access'`).get().value, "invite");

  const env = { DB: db, NEON_ADMIN_PASSWORD: "local-test-admin-password-do-not-use", NEON_INVITE_VAULT_KEY: "7d".repeat(32) };
  const origin = "https://pcbang.example.test";

  // Old user cookie is kicked back to /invite
  const oldUserRes = await gate(new Request(origin + "/", { headers: { Cookie: `cafe_access=${userToken}` } }), env);
  assert.equal(oldUserRes.headers.get("Location"), "/invite");

  // Old invite code fails redeem
  const invitePage = await gate(new Request(origin + "/invite"), env);
  const csrf = (await invitePage.text()).match(/name="csrf" value="([a-f0-9]{64})"/)?.[1];
  const redeemOld = await gate(new Request(origin + "/auth/redeem", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ csrf, code: oldCode, agree: "yes" }).toString(),
  }), env);
  assert.equal(redeemOld.headers.get("Location"), "/invite?error=1");

  // Existing admin cookie still works and can issue a fresh code that works
  const adminRes = await gate(new Request(origin + "/admin", { headers: { Cookie: `cafe_access=${adminToken}` } }), env);
  assert.equal(adminRes.status, 200);
  const adminCsrf = (await adminRes.text()).match(/name="csrf" value="([a-f0-9]{64})"/)?.[1];
  const created = await gate(new Request(origin + "/auth/invite-create", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Cookie: `cafe_access=${adminToken}` },
    body: new URLSearchParams({ csrf: adminCsrf, label: "베타 1기", count: "1", days: "14" }).toString(),
  }), env);
  const revealUrl = created.headers.get("Location");
  const revealHtml = await (await gate(new Request(origin + revealUrl, { headers: { Cookie: `cafe_access=${adminToken}` } }), env)).text();
  const newCode = revealHtml.match(/value="([2-9A-HJKMNP-Z]{4}(?:-[2-9A-HJKMNP-Z]{4}){2})"/)?.[1];
  assert.ok(newCode);

  const freshInvitePage = await gate(new Request(origin + "/invite"), env);
  const freshCsrf = (await freshInvitePage.text()).match(/name="csrf" value="([a-f0-9]{64})"/)?.[1];
  const redeemNew = await gate(new Request(origin + "/auth/redeem", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ csrf: freshCsrf, code: newCode, agree: "yes" }).toString(),
  }), env);
  assert.equal(redeemNew.headers.get("Location"), "/");
});

test("tycoonApi returns resetAt across endpoints and blocks stale/unseen saves after server reset", async () => {
  const { sqlite, db } = makeSqliteDb();
  applyMigrations(sqlite, 13);
  const fixedResetAt = 50_000;
  sqlite.prepare(`UPDATE cafe_tycoon_meta SET value = ? WHERE key = 'play_reset_at'`).run(String(fixedResetAt));

  const getRes = await tycoonApi(new Request("https://motoongpc.com/api/tycoon"), db, 60_000);
  assert.equal((await getRes.json()).resetAt, fixedResetAt);

  const loadRes = await postTycoon(db, { member: A, action: "load" }, 60_000);
  assert.equal(loadRes.body.resetAt, fixedResetAt);
  assert.equal(loadRes.body.save, null);

  const peekRes = await postTycoon(db, { member: A, action: "peek" }, 60_000);
  assert.equal(peekRes.body.resetAt, fixedResetAt);

  const resetRes = await postTycoon(db, { member: A, action: "reset" }, 60_000);
  assert.equal(resetRes.body.resetAt, fixedResetAt);

  // Save without seenResetAt (e.g. open pre-reset tab) -> 409 reset
  const unseenSave = await postTycoon(db, makeShopPayload(A, "옛 탭 PC방", 888), 60_100);
  assert.equal(unseenSave.status, 409);
  assert.equal(unseenSave.body.error, "reset");
  assert.equal(unseenSave.body.resetAt, fixedResetAt);
  assert.equal(sqlite.prepare(`SELECT COUNT(*) AS cnt FROM cafe_tycoon_saves`).get().cnt, 0);

  // Save with baseAt <= resetAt even with seenResetAt -> 409 reset
  const staleSave = await postTycoon(db, makeShopPayload(A, "옛 기준 PC방", 888, { baseAt: fixedResetAt, seenResetAt: fixedResetAt }), 60_200);
  assert.equal(staleSave.status, 409);
  assert.equal(staleSave.body.error, "reset");
  assert.equal(sqlite.prepare(`SELECT COUNT(*) AS cnt FROM cafe_tycoon_saves`).get().cnt, 0);

  // New shop onboarding save (newShop: true, force: true) succeeds and sets updated_at > resetAt
  const openRes = await postTycoon(db, makeShopPayload(B, "새 베타 PC방", 500, { force: true, newShop: true }), 61_000);
  assert.equal(openRes.status, 200);
  assert.equal(openRes.body.ok, true);
  assert.equal(openRes.body.resetAt, fixedResetAt);
  assert.equal(openRes.body.saved.updatedAt, 61_000);

  // Follow-up save with seenResetAt and baseAt > resetAt succeeds
  const nextSave = await postTycoon(db, makeShopPayload(B, "새 베타 PC방", 650, { baseAt: 61_000, seenResetAt: fixedResetAt }), 62_000);
  assert.equal(nextSave.status, 200);
  assert.equal(nextSave.body.saved.gold, 650);
  assert.equal(nextSave.body.resetAt, fixedResetAt);
});

test("client reset logic: shouldResetLocalForServer, effectiveResetAt, and cloudDecision", () => {
  assert.equal(shouldResetLocalForServer({ hasLocal: true, serverResetAt: null }), false);
  assert.equal(shouldResetLocalForServer({ hasLocal: false, serverResetAt: 5000 }), false);
  assert.equal(shouldResetLocalForServer({ hasLocal: true, serverResetAt: 5000, seenServerResetAt: null, cloudAt: null }), true);
  assert.equal(shouldResetLocalForServer({ hasLocal: true, serverResetAt: 5000, seenServerResetAt: null, cloudAt: 4000 }), true);
  assert.equal(shouldResetLocalForServer({ hasLocal: true, serverResetAt: 5000, seenServerResetAt: 4000, cloudAt: 4500 }), true);
  assert.equal(shouldResetLocalForServer({ hasLocal: true, serverResetAt: 5000, seenServerResetAt: 5000, cloudAt: null }), false);
  assert.equal(shouldResetLocalForServer({ hasLocal: true, serverResetAt: 5000, seenServerResetAt: null, cloudAt: 6000 }), false);

  assert.equal(effectiveResetAt(null, null), null);
  assert.equal(effectiveResetAt(4000, 5000), 5000);
  assert.equal(effectiveResetAt(7000, 5000), 7000);

  const oldSave = { updated_at: 5000, state_json: serializeSave(createCleanState()) };
  const newSave = { updated_at: 6000, state_json: serializeSave(createCleanState()) };
  assert.equal(cloudDecision({ hasLocal: false, cloudAt: null, save: oldSave, resetAt: effectiveResetAt(null, 5000) }), "none");
  assert.equal(cloudDecision({ hasLocal: false, cloudAt: null, save: newSave, resetAt: effectiveResetAt(null, 5000) }), "adopt");
});

test("syntax check and tycoon-v2.js server reset markers", () => {
  for (const f of ["public/tycoon-v2.js", "public/tycoon-cloud.mjs", "lib/cafe-tycoon.mjs"]) {
    execFileSync(process.execPath, ["--check", new URL(f, root).pathname], { stdio: "pipe" });
  }
  const ui = read("public/tycoon-v2.js");
  const css = read("public/tycoon-v2.css");
  assert.match(ui, /SERVER_RESET_AT_KEY/);
  assert.match(ui, /SERVER_RESET_NOTICE_KEY/);
  assert.match(ui, /정식 오픈했어요 · 베타 기록을 비우고/);
  assert.match(ui, /if \(now - lastSave > 8000\) \{[\s\S]{0,120}!rootEl\?\.classList\.contains\("is-pregame"\)[\s\S]{0,60}persistLocalSave\(state\)/);
  assert.match(ui, /tv2-beta-reset-banner/);
  assert.match(css, /\.tv2-beta-reset-banner\s*\{/);
});
