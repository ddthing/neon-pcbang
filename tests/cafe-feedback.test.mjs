import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { DatabaseSync } from "node:sqlite";

import { gate, feedbackInviteSession, normalizeInviteCode } from "../lib/invite-gate.ts";
import {
  FEEDBACK_COOLDOWN_SEC,
  FEEDBACK_NTFY_ARRIVAL_TEXT,
  feedbackPreviewText,
  feedbackNotifyTitle,
  feedbackNotifyMessage,
  feedbackAdminLink,
  FEEDBACK_NTFY_TEST_TEXT,
  ensureFeedbackTable,
  feedbackMemberHash,
  listFeedbackForAdmin,
  parseDeviceInfo,
  readLastNotifyResult,
  resolveNtfyConfig,
  rotateNtfyTopic,
  saveNotifySettings,
  sendFeedbackArrivalNotifications,
  submitFeedbackApi,
  updateFeedbackStatus,
  validatePublicHttpsUrl,
} from "../lib/cafe-feedback.mjs";
import {
  FEEDBACK_CATEGORIES,
  FEEDBACK_STATUSES,
  feedbackErrorText,
  validateFeedbackDraft,
} from "../public/tycoon-feedback.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");

function makeSqliteDb() {
  const sqlite = new DatabaseSync(":memory:");
  function wrap(sql, params = []) {
    return {
      bind(...next) {
        return wrap(sql, next);
      },
      async first(col) {
        const row = sqlite.prepare(sql).get(...params) ?? null;
        return row && col ? row[col] : row;
      },
      async all() {
        return { results: sqlite.prepare(sql).all(...params) };
      },
      async run() {
        const info = sqlite.prepare(sql).run(...params);
        return { success: true, meta: { changes: Number(info.changes || 0) } };
      },
      _sql: sql,
      _params: params,
    };
  }
  return {
    sqlite,
    prepare(sql) {
      return wrap(sql);
    },
    async batch(stmts) {
      const out = [];
      for (const s of stmts) {
        const sql = s._sql || "";
        if (/^\s*(SELECT|INSERT[\s\S]+RETURNING|WITH)/i.test(sql)) {
          out.push(await s.all());
        } else {
          out.push(await s.run());
        }
      }
      return out;
    },
    exec(sql) {
      sqlite.exec(sql);
    },
  };
}

function applyAllMigrations(db) {
  const dir = path.join(ROOT, "drizzle");
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".sql"))
    .sort();
  for (const file of files) {
    db.exec(fs.readFileSync(path.join(dir, file), "utf8"));
  }
}

function makeGateEnv(db, extra = {}) {
  return {
    DB: db,
    NEON_ADMIN_PASSWORD: "test-admin-password-32-chars-minimum",
    NEON_INVITE_VAULT_KEY: "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
    ...extra,
  };
}

function mergeCookies(...setCookieHeaders) {
  const map = new Map();
  for (const raw of setCookieHeaders.flat().filter(Boolean)) {
    const pair = String(raw).split(";")[0];
    const eq = pair.indexOf("=");
    if (eq > 0) map.set(pair.slice(0, eq).trim(), pair.slice(eq + 1).trim());
  }
  return Array.from(map.entries())
    .map(([k, v]) => `${k}=${v}`)
    .join("; ");
}

function extractCsrf(html, actionPath) {
  const re = new RegExp(`action="${actionPath}"[^>]*>[\\s\\S]*?name="csrf" value="([^"]+)"`);
  const m = re.exec(html);
  assert.ok(m, `missing csrf input for ${actionPath}`);
  return m[1];
}

async function loginAdmin(db, env) {
  const loginRes = await gate(new Request("https://example.test/admin/login"), env);
  const loginHtml = await loginRes.text();
  const csrf = extractCsrf(loginHtml, "/auth/admin-login");
  const postRes = await gate(
    new Request("https://example.test/auth/admin-login", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ password: env.NEON_ADMIN_PASSWORD, csrf }),
    }),
    env,
  );
  assert.equal(postRes.status, 303);
  const cookie = mergeCookies(postRes.headers.get("set-cookie"));
  assert.ok(cookie.includes("cafe_access=a_"));
  return cookie;
}

async function createAndRedeemInvite(db, env, adminCookie) {
  const adminPage = await gate(
    new Request("https://example.test/admin?tab=invite", { headers: { Cookie: adminCookie } }),
    env,
  );
  const html = await adminPage.text();
  const createCsrf = extractCsrf(html, "/auth/invite-create");
  const createRes = await gate(
    new Request("https://example.test/auth/invite-create", {
      method: "POST",
      headers: { Cookie: adminCookie, "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        label: "테스터용",
        count: "5",
        days: "7",
        csrf: createCsrf,
      }),
    }),
    env,
  );
  assert.equal(createRes.status, 303);
  const nextPath = createRes.headers.get("location") || "/admin";
  const afterHtml = await (
    await gate(new Request(`https://example.test${nextPath}`, { headers: { Cookie: adminCookie } }), env)
  ).text();
  const codeMatch = afterHtml.match(/([23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}-){2}[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}/);
  assert.ok(codeMatch, "issued invite code should render on admin page");
  const code = normalizeInviteCode(codeMatch[0]);

  const inviteRes = await gate(new Request("https://example.test/invite"), env);
  const inviteHtml = await inviteRes.text();
  const redeemCsrf = extractCsrf(inviteHtml, "/auth/redeem");
  const redeemRes = await gate(
    new Request("https://example.test/auth/redeem", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ code, csrf: redeemCsrf, agree: "yes" }),
    }),
    env,
  );
  assert.equal(redeemRes.status, 303);
  const userCookie = mergeCookies(redeemRes.headers.get("set-cookie"));
  assert.ok(userCookie.includes("cafe_access=u_"));
  return userCookie;
}

test("migration 0018 creates feedback tables without altering cafe_early_testers", () => {
  const db = makeSqliteDb();
  applyAllMigrations(db);
  const tables = db.sqlite
    .prepare(`SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name`)
    .all()
    .map((r) => r.name);
  assert.ok(tables.includes("cafe_feedback"));
  assert.ok(tables.includes("cafe_feedback_rate_limits"));
  assert.ok(tables.includes("cafe_feedback_config"));
  assert.ok(tables.includes("cafe_early_testers"));

  const earlyCols = db.sqlite
    .prepare(`PRAGMA table_info(cafe_early_testers)`)
    .all()
    .map((r) => r.name);
  assert.deepEqual(earlyCols, ["key", "created_at"]);
});

test("validateFeedbackDraft enforces categories and 5..1000 length", () => {
  assert.equal(FEEDBACK_CATEGORIES.length, 3);
  assert.equal(FEEDBACK_STATUSES.length, 4);
  assert.equal(validateFeedbackDraft({ category: "bad", content: "유효한 글" }).ok, false);
  assert.equal(validateFeedbackDraft({ category: "bug", content: "   " }).error, "empty_content");
  assert.equal(validateFeedbackDraft({ category: "bug", content: "짧음" }).error, "too_short");
  assert.equal(validateFeedbackDraft({ category: "suggestion", content: "가".repeat(1001) }).error, "too_long");
  const valid = validateFeedbackDraft({ category: "bug", content: "  로그인 화면이 가끔 느려요  " });
  assert.deepEqual(valid, { ok: true, category: "bug", content: "로그인 화면이 가끔 느려요" });
  assert.ok(feedbackErrorText("invite_required").includes("새로고침"));
});

test("invite-only enforcement holds even when site_access is public", async () => {
  const db = makeSqliteDb();
  applyAllMigrations(db);
  const env = makeGateEnv(db);
  const adminCookie = await loginAdmin(db, env);
  const userCookie = await createAndRedeemInvite(db, env, adminCookie);

  await db
    .prepare(`INSERT INTO invite_settings (key, value) VALUES ('site_access', 'public') ON CONFLICT(key) DO UPDATE SET value = 'public'`)
    .run();

  const anonReq = new Request("https://example.test/api/feedback", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ category: "other", content: "초대 세션 없는 요청 테스트" }),
  });
  assert.equal(await feedbackInviteSession(db, anonReq), null);
  const anonOut = await submitFeedbackApi(anonReq, env, { session: null });
  assert.equal(anonOut.status, 401);
  assert.equal(anonOut.body.error, "invite_required");

  const userSession = await feedbackInviteSession(
    db,
    new Request("https://example.test/api/feedback", { headers: { Cookie: userCookie } }),
  );
  assert.equal(userSession?.role, "user");
  assert.ok(userSession?.inviteId);
});

function rfc2047Decode(strings) {
  return `=?UTF-8?B?${Buffer.from(strings[0], "utf8").toString("base64")}?=`;
}

test("POST feedback ignores spoofed client fields, attaches server metadata, and pushes arrival-only ntfy", async () => {
  const db = makeSqliteDb();
  applyAllMigrations(db);
  const rawMemberToken = "player-secret-token-1234";
  const expectedMemberHash = await feedbackMemberHash(rawMemberToken);
  await db
    .prepare(
      `INSERT INTO cafe_tycoon_saves (member_id, shop_name, owner_name, avatar, level, gold, hearts, day, season, reputation, total_earned, state_json, updated_at, save_version)
       VALUES (?, ?, '사장님', '000000', 7, 50000, 30, 15, 'spring', 4.5, 120000, ?, 1000, 4)`,
    )
    .bind(
      expectedMemberHash,
      "네온스타 PC방",
      JSON.stringify({ version: 4, meta: { shopRank: { id: "hotspot" } } }),
    )
    .run();

  const ntfyCalls = [];
  const mockFetch = async (url, init) => {
    ntfyCalls.push({ url: String(url), init });
    return new Response("ok", { status: 200 });
  };
  const mockEnv = {
    DB: db,
    ASSETS: {
      async fetch() {
        return new Response(
          JSON.stringify({ version: "abc1234", notes: [{ version: "qa5j" }] }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      },
    },
  };

  const session = { sessionId: "sess-1", role: "user", inviteId: "inv-real-999" };
  const req = new Request("https://example.test/api/feedback", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "User-Agent":
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1",
      "CF-Connecting-IP": "203.0.113.10",
    },
    body: JSON.stringify({
      category: "bug",
      content: "손님 좌석 클릭이 가끔 <script>alert(1)</script> 씹혀요.",
      memberId: rawMemberToken,
      shopName: "해커PC방",
      shopLevel: 999,
      shopRank: "전국구",
      buildVersion: "forged-build",
      deviceInfo: "ForgedDevice",
      inviteId: "forged-invite",
      status: "applied",
    }),
  });

  const out = await submitFeedbackApi(req, mockEnv, { session, fetchImpl: mockFetch, now: 1700000000000 });
  assert.equal(out.status, 201);
  assert.equal(out.body.ok, true);
  assert.equal(out.body.status, "received");
  assert.equal(out.body.notified, true);

  const saved = await db.prepare(`SELECT * FROM cafe_feedback WHERE id = ?`).bind(out.body.id).first();
  assert.equal(saved.invite_id, "inv-real-999");
  assert.equal(saved.member_id, expectedMemberHash);
  assert.equal(saved.status, "received");
  assert.equal(saved.shop_name, "네온스타 PC방");
  assert.equal(saved.shop_level, 7);
  assert.equal(saved.shop_rank, "동네 명소");
  assert.equal(saved.build_version, "qa5j (abc1234)");
  assert.match(saved.device_info, /Mobile/);
  assert.match(saved.device_info, /iOS/);

  // ntfy topic must be random 160-bit and payload strictly arrival-only
  assert.equal(ntfyCalls.length, 1);
  const ntfyUrl = ntfyCalls[0].url;
  const ntfyBody = ntfyCalls[0].init.body;
  const ntfyHeaders = JSON.stringify(ntfyCalls[0].init.headers);
  assert.match(ntfyUrl, /^https:\/\/ntfy\.sh\/gilmotungi-fb-[0-9a-f]{40}$/);
  // 알림 = 제목 「보낸 가게 · 분류」 + 본문 내용 전체 (초대 ID·기기 정보는 넣지 않는다, 12-08)
  assert.equal(ntfyBody, "손님 좌석 클릭이 가끔 <script>alert(1)</script> 씹혀요.");
  assert.equal(ntfyCalls[0].init.headers.Title, rfc2047Decode`네온스타 PC방 · 버그`);
  assert.match(ntfyCalls[0].init.headers.Title, /^=\?UTF-8\?B\?[A-Za-z0-9+/=]+\?=$/);
  assert.equal(ntfyCalls[0].init.headers.Tags, "speech_balloon");
  assert.equal(ntfyBody.includes("inv-real"), false);
  assert.equal(ntfyBody.includes("iOS"), false);
  assert.equal(ntfyHeaders.includes("손님"), false);
  assert.equal(ntfyHeaders.includes("inv-real"), false);
  // 알림을 누르면 관리 화면의 해당 건의 카드로 이동
  assert.equal(ntfyCalls[0].init.headers.Click, `https://example.test/admin?fbStatus=all#fb-${out.body.id}`);

  // Graceful fallback when ntfy throws
  const out2 = await submitFeedbackApi(
    new Request("https://example.test/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json", "CF-Connecting-IP": "203.0.113.10" },
      body: JSON.stringify({ category: "suggestion", content: "오전 타임 손님 배속도 있으면 좋겠어요." }),
    }),
    mockEnv,
    {
      session,
      fetchImpl: async () => {
        throw new Error("ntfy offline");
      },
      now: 1700000065000,
    },
  );
  assert.equal(out2.status, 201);
  assert.equal(out2.body.ok, true);
  assert.equal(out2.body.notified, false);
});

test("feedback submission enforces 60s consecutive cooldown and 10m burst rate limits", async () => {
  const db = makeSqliteDb();
  applyAllMigrations(db);
  const env = { DB: db };
  const session = { sessionId: "s", role: "user", inviteId: "inv-spam-check" };
  const okFetch = async () => new Response("ok", { status: 200 });

  assert.equal(FEEDBACK_COOLDOWN_SEC, 60);
  const first = await submitFeedbackApi(
    new Request("https://example.test/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json", "CF-Connecting-IP": "198.51.100.5" },
      body: JSON.stringify({ category: "other", content: "첫 번째 정상 건의 메시지입니다." }),
    }),
    env,
    { session, fetchImpl: okFetch, now: 1700000000000 },
  );
  assert.equal(first.status, 201);

  // Consecutive submission within 60s must be blocked immediately
  const immediateSecond = await submitFeedbackApi(
    new Request("https://example.test/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json", "CF-Connecting-IP": "198.51.100.5" },
      body: JSON.stringify({ category: "other", content: "10초 뒤 연속 전송 도배 테스트" }),
    }),
    env,
    { session, fetchImpl: okFetch, now: 1700000010000 },
  );
  assert.equal(immediateSecond.status, 429);
  assert.equal(immediateSecond.body.error, "rate_limited");
  assert.equal(immediateSecond.body.retryAfterSec, 50);
  assert.ok(feedbackErrorText("rate_limited", immediateSecond.body.retryAfterSec).includes("50초"));

  // Spaced (>60s) submissions succeed up to 5 within 10 minutes, then 6th is blocked
  for (let i = 1; i < 5; i++) {
    const r = await submitFeedbackApi(
      new Request("https://example.test/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json", "CF-Connecting-IP": "198.51.100.5" },
        body: JSON.stringify({ category: "other", content: `정상 건의 메시지 번호 ${i + 1}` }),
      }),
      env,
      { session, fetchImpl: okFetch, now: 1700000000000 + i * 65_000 },
    );
    assert.equal(r.status, 201);
  }
  const sixthBlocked = await submitFeedbackApi(
    new Request("https://example.test/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json", "CF-Connecting-IP": "198.51.100.5" },
      body: JSON.stringify({ category: "other", content: "10분 내 여섯 번째 요청 테스트" }),
    }),
    env,
    { session, fetchImpl: okFetch, now: 1700000000000 + 5 * 65_000 },
  );
  assert.equal(sixthBlocked.status, 429);
  assert.equal(sixthBlocked.body.error, "rate_limited");
  assert.ok(Number(sixthBlocked.body.retryAfterSec) > 0);
});

test("/admin displays escaped feedback list, topic copy, 42908 diagnostics, and enforces CSRF on actions", async () => {
  const db = makeSqliteDb();
  applyAllMigrations(db);
  const env = makeGateEnv(db);
  const adminCookie = await loginAdmin(db, env);
  const userCookie = await createAndRedeemInvite(db, env, adminCookie);
  const userSession = await feedbackInviteSession(
    db,
    new Request("https://example.test/api/feedback", { headers: { Cookie: userCookie } }),
  );

  const memberToken = "admin-test-member-999";
  const memberHash = await feedbackMemberHash(memberToken);
  await db
    .prepare(
      `INSERT INTO cafe_tycoon_saves (member_id, shop_name, owner_name, avatar, level, gold, hearts, day, season, reputation, total_earned, state_json, updated_at, save_version)
       VALUES (?, '달빛PC방', '사장', '000000', 4, 1000, 30, 5, 'spring', 4.0, 2000, ?, 1000, 4)`,
    )
    .bind(memberHash, JSON.stringify({ version: 4, meta: { shopRank: { id: "town" } } }))
    .run();

  const submitRes = await submitFeedbackApi(
    new Request("https://example.test/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json", "User-Agent": "Mozilla/5.0 Chrome/126.0 Windows" },
      body: JSON.stringify({
        category: "bug",
        content: "<img src=x onerror=alert(1)> 화면 멈춤 신고",
        memberId: memberToken,
      }),
    }),
    { ...env, NEON_BUILD_VERSION: "qa5j (deadbeef)" },
    {
      session: userSession,
      fetchImpl: async () =>
        new Response(
          JSON.stringify({ code: 42908, http: 429, error: "limit reached: daily message quota reached" }),
          { status: 429, headers: { "Content-Type": "application/json" } },
        ),
      now: 1700000000000,
    },
  );
  assert.equal(submitRes.status, 201);
  assert.equal(submitRes.body.notified, false);
  const fbId = submitRes.body.id;

  const diag = await readLastNotifyResult(db);
  assert.equal(diag?.ntfy?.status, 429);
  assert.equal(diag?.ntfy?.code, 42908);

  const adminRes = await gate(
    new Request("https://example.test/admin", { headers: { Cookie: adminCookie } }),
    env,
  );
  assert.equal(adminRes.status, 200);
  const html = await adminRes.text();
  assert.ok(html.includes('id="feedback-list"'));
  assert.ok(html.includes("&lt;img src=x onerror=alert(1)&gt; 화면 멈춤 신고"));
  assert.ok(!html.includes("<img src=x onerror=alert(1)>"));
  assert.ok(html.includes("달빛PC방 · Lv.4 (동네 가게)"));
  assert.ok(html.includes("qa5j (deadbeef)"));
  assert.ok(html.includes('data-copy="ntfy-topic-name"'));
  assert.ok(html.includes('data-copy="ntfy-subscribe-url"'));
  assert.ok(html.includes("code 42908"));
  assert.match(html, /<details class="fb-ntfy">\s*<summary>ntfy 도착 알림 설정<\/summary>/);

  // Missing CSRF must be rejected
  const noCsrfRes = await gate(
    new Request("https://example.test/auth/feedback-status", {
      method: "POST",
      headers: { Cookie: adminCookie, "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ id: fbId, status: "applied" }),
    }),
    env,
  );
  assert.equal(noCsrfRes.status, 403);

  // Valid CSRF updates status
  const statusCsrf = extractCsrf(html, "/auth/feedback-status");
  const updateRes = await gate(
    new Request("https://example.test/auth/feedback-status", {
      method: "POST",
      headers: { Cookie: adminCookie, "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ id: fbId, status: "applied", fbStatus: "all", csrf: statusCsrf }),
    }),
    env,
  );
  assert.equal(updateRes.status, 303);
  const afterList = await listFeedbackForAdmin(db, { status: "applied" });
  assert.equal(afterList.items.length, 1);
  assert.equal(afterList.items[0].status, "applied");

  // Filter empty view + fresh CSRF token
  const receivedRes = await gate(
    new Request("https://example.test/admin?fbStatus=received", { headers: { Cookie: adminCookie } }),
    env,
  );
  const receivedHtml = await receivedRes.text();
  assert.ok(receivedHtml.includes("아직 접수된 건의가 없어요."));

  // Save ntfy token & Telegram config via CSRF-protected POST; secret tokens must not echo in HTML
  const cfgCsrf = extractCsrf(receivedHtml, "/auth/feedback-ntfy-config");
  const cfgOk = await gate(
    new Request("https://example.test/auth/feedback-ntfy-config", {
      method: "POST",
      headers: { Cookie: adminCookie, "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        fbStatus: "all",
        ntfyBaseUrl: "https://ntfy.example.com",
        ntfyToken: "tk_secret_ntfy_token_999",
        tgBotToken: "12345678:AABBCCDDEEFFGGHHIIJJKKLLMMNNOOPP",
        tgChatId: "-100987654321",
        csrf: cfgCsrf,
      }),
    }),
    env,
  );
  assert.equal(cfgOk.status, 303);
  assert.match(cfgOk.headers.get("location") || "", /fbMsg=ntfy_saved/);

  const afterCfgHtml = await (
    await gate(new Request("https://example.test/admin", { headers: { Cookie: adminCookie } }), env)
  ).text();
  assert.ok(afterCfgHtml.includes("https://ntfy.example.com"));
  assert.ok(afterCfgHtml.includes("(저장됨)"));
  assert.ok(afterCfgHtml.includes("(연결됨)"));
  assert.equal(afterCfgHtml.includes("tk_secret_ntfy_token_999"), false);
  assert.equal(afterCfgHtml.includes("12345678:AABBCCDDEEFFGGHHIIJJKKLLMMNNOOPP"), false);
  assert.equal(afterCfgHtml.includes("-100987654321"), false);

  // Topic rotate requires CSRF and changes topic
  const beforeCfg = await resolveNtfyConfig(db, env);
  const rotateNoCsrf = await gate(
    new Request("https://example.test/auth/feedback-ntfy-rotate", {
      method: "POST",
      headers: { Cookie: adminCookie, "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ fbStatus: "all" }),
    }),
    env,
  );
  assert.equal(rotateNoCsrf.status, 403);

  const rotateCsrf = extractCsrf(afterCfgHtml, "/auth/feedback-ntfy-rotate");
  const rotateOk = await gate(
    new Request("https://example.test/auth/feedback-ntfy-rotate", {
      method: "POST",
      headers: { Cookie: adminCookie, "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ fbStatus: "all", csrf: rotateCsrf }),
    }),
    env,
  );
  assert.equal(rotateOk.status, 303);
  const afterCfg = await resolveNtfyConfig(db, env);
  assert.notEqual(afterCfg.topic, beforeCfg.topic);
  assert.match(afterCfg.topic, /^gilmotungi-fb-[0-9a-f]{40}$/);
});

test("validatePublicHttpsUrl rejects SSRF/local URLs and sendFeedbackArrivalNotifications dispatches token + Telegram arrival-only", async () => {
  assert.equal(validatePublicHttpsUrl("http://ntfy.sh").ok, false);
  assert.equal(validatePublicHttpsUrl("https://127.0.0.1/ntfy").ok, false);
  assert.equal(validatePublicHttpsUrl("https://localhost:8080").ok, false);
  assert.equal(validatePublicHttpsUrl("https://192.168.1.5").ok, false);
  assert.equal(validatePublicHttpsUrl("https://169.254.169.254").ok, false);
  assert.equal(validatePublicHttpsUrl("https://[::1]/ntfy").ok, false);
  assert.deepEqual(validatePublicHttpsUrl("https://ntfy.myhost.example/"), {
    ok: true,
    value: "https://ntfy.myhost.example",
  });

  const db = makeSqliteDb();
  await ensureFeedbackTable(db);
  const saved = await saveNotifySettings(db, {}, {
    ntfyBaseUrl: "https://ntfy.myhost.example",
    ntfyToken: "tk_custom_bearer_1234",
    tgBotToken: "98765432:ZZYYXXWWVVUUTTSSRRQQPPOONNMMLLKK",
    tgChatId: "123456789",
  });
  assert.equal(saved.ok, true);

  const calls = [];
  const res = await sendFeedbackArrivalNotifications(
    db,
    {},
    {
      isTest: true,
      fetchImpl: async (url, init) => {
        calls.push({ url: String(url), headers: init.headers, body: init.body });
        if (String(url).includes("ntfy.myhost.example")) {
          return new Response(JSON.stringify({ code: 42908, error: "quota" }), { status: 429 });
        }
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      },
      now: 1700000000000,
    },
  );
  assert.equal(res.ntfy.sent, false);
  assert.equal(res.ntfy.code, 42908);
  assert.equal(res.telegram.configured, true);
  assert.equal(res.telegram.sent, true);
  assert.equal(res.sent, true);

  const ntfyCall = calls.find((c) => c.url.includes("ntfy.myhost.example"));
  assert.equal(ntfyCall.headers.Authorization, "Bearer tk_custom_bearer_1234");
  assert.equal(ntfyCall.body, FEEDBACK_NTFY_TEST_TEXT);

  const tgCall = calls.find((c) => c.url.includes("api.telegram.org/bot"));
  assert.ok(tgCall);
  assert.equal(JSON.parse(tgCall.body).text, FEEDBACK_NTFY_TEST_TEXT);
  assert.equal(JSON.parse(tgCall.body).chat_id, "123456789");
});

test("rotateNtfyTopic, ensureFeedbackTable, updateFeedbackStatus, and parseDeviceInfo handle edge cases", async () => {
  const db = makeSqliteDb();
  await ensureFeedbackTable(db);
  const cfg1 = await resolveNtfyConfig(db, {});
  const cfg2 = await rotateNtfyTopic(db, {});
  assert.notEqual(cfg1.topic, cfg2.topic);
  const badUpdate = await updateFeedbackStatus(db, { id: "", status: "bad" });
  assert.equal(badUpdate.ok, false);
  const ua = parseDeviceInfo(
    new Headers({ "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/128.0.0.0" }),
  );
  assert.equal(ua, "Desktop · Chrome (Windows)");
});

test("feedback sources stay free of email/Gmail sending, emojis, THREE, and pure black", () => {
  const forbiddenMail = /nodemailer|smtp|gmail|mailto:/i;
  for (const rel of [
    "public/tycoon-feedback.mjs",
    "lib/cafe-feedback.mjs",
    "app/api/feedback/route.ts",
  ]) {
    const src = fs.readFileSync(path.join(ROOT, rel), "utf8");
    assert.equal(forbiddenMail.test(src), false, `${rel} must not send or reference email/Gmail`);
  }
  const clientSrc = fs.readFileSync(path.join(ROOT, "public/tycoon-feedback.mjs"), "utf8");
  assert.equal(/\p{Extended_Pictographic}/u.test(clientSrc), false);
  assert.equal(/THREE|#000000|#000\b/.test(clientSrc), false);

  const uiSrc = fs.readFileSync(path.join(ROOT, "public/tycoon-v2.js"), "utf8");
  assert.ok(uiSrc.includes('activeTab === "feedback"'));
  assert.ok(uiSrc.includes('fetch("./api/feedback"'));
  assert.ok(uiSrc.includes('buildFeedbackEntryCard("settings")'));
  assert.ok(uiSrc.includes('buildFeedbackEntryCard("board")'));
  assert.ok(uiSrc.includes("건의함에 버그나 건의 보내기"));
});

test("feedbackNotifyTitle names the sender shop, feedbackNotifyMessage keeps full content", () => {
  assert.equal(feedbackNotifyTitle({ category: "bug", shopName: "우주냥다방" }), "우주냥다방 · 버그");
  assert.equal(feedbackNotifyTitle({ category: "suggestion", shopName: "" }), "이름 없는 가게 · 건의");
  assert.equal(feedbackNotifyTitle({ category: "x", shopName: "a\nb" }), "a b · 기타");
  const long = "가".repeat(900) + "\r\n\n\n\n끝\u0007";
  assert.equal(feedbackNotifyMessage({ content: long }), "가".repeat(900) + "\n\n끝");
});

test("feedbackPreviewText trims to 40 chars with category, and feedbackAdminLink only builds https links", () => {
  assert.equal(feedbackPreviewText({ category: "suggestion", content: "  짧은\n건의  " }), "[건의] 짧은 건의");
  const long = "가".repeat(50);
  assert.equal(feedbackPreviewText({ category: "bug", content: long }), `[버그] ${"가".repeat(40)}…`);
  assert.equal(feedbackPreviewText({ category: "weird", content: "x" }), "[기타] x");
  assert.equal(feedbackAdminLink("https://a.example/api/feedback", "1234abcd-0000"), "https://a.example/admin?fbStatus=all#fb-1234abcd-0000");
  assert.equal(feedbackAdminLink("http://a.example", "1234abcd-0000"), "");
  assert.equal(feedbackAdminLink("https://a.example", "bad id<script>"), "");
});

test("form tokens are bound to their page: a token from the public invite page cannot submit the admin login form", async () => {
  const db = makeSqliteDb();
  applyAllMigrations(db);
  const env = makeGateEnv(db);
  const inviteHtml = await (await gate(new Request("https://example.test/invite"), env)).text();
  const inviteCsrf = extractCsrf(inviteHtml, "/auth/redeem");
  const cross = await gate(new Request("https://example.test/auth/admin-login", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ password: env.NEON_ADMIN_PASSWORD, csrf: inviteCsrf }),
  }), env);
  assert.equal(cross.status, 403);
  assert.match(await cross.text(), /FORM_TOKEN/);
  // 같은 페이지에서 받은 토큰은 그대로 통한다
  const cookie = await loginAdmin(db, env);
  assert.ok(cookie.includes("cafe_access=a_"));
});

test("notification tokens are sealed in the DB when the vault key exists, and still work; plaintext rows from before keep working", async () => {
  const env = { NEON_INVITE_VAULT_KEY: "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef" };
  const db = makeSqliteDb();
  await ensureFeedbackTable(db);
  const saved = await saveNotifySettings(db, env, {
    ntfyBaseUrl: "https://ntfy.myhost.example",
    ntfyToken: "tk_custom_bearer_1234",
    tgBotToken: "98765432:ZZYYXXWWVVUUTTSSRRQQPPOONNMMLLKK",
    tgChatId: "123456789",
  });
  assert.equal(saved.ok, true);
  const rows = (await db.prepare("SELECT key, value FROM cafe_feedback_config WHERE key IN ('ntfy_token', 'tg_bot_token')").all()).results;
  assert.equal(rows.length, 2);
  for (const r of rows) {
    assert.ok(r.value.startsWith("enc1:"), `${r.key} is sealed`);
    assert.ok(!r.value.includes("tk_custom") && !r.value.includes("ZZYYXX"));
  }
  // 봉인된 값으로도 알림이 그대로 나간다
  const calls = [];
  await sendFeedbackArrivalNotifications(db, env, {
    fetchImpl: async (url, init) => { calls.push({ url: String(url), auth: init?.headers?.Authorization || "" }); return new Response("{}", { status: 200 }); },
    isTest: true,
  });
  assert.ok(calls.some((c) => c.auth === "Bearer tk_custom_bearer_1234"), "ntfy token is opened for sending");
  assert.ok(calls.some((c) => c.url.includes("98765432:ZZYYXXWWVVUUTTSSRRQQPPOONNMMLLKK")), "telegram token is opened for sending");
  // 금고 키 없이는 봉인된 값을 쓸 수 없다 (잘못된 토큰으로 보내지 않는다)
  const noKey = [];
  await sendFeedbackArrivalNotifications(db, {}, {
    fetchImpl: async (url, init) => { noKey.push({ url: String(url), auth: init?.headers?.Authorization || "" }); return new Response("{}", { status: 200 }); },
    isTest: true,
  });
  assert.ok(noKey.every((c) => !c.auth && !c.url.includes("api.telegram.org")));
});

test("건의 알림 제목은 RFC 2047 base64 라 Workers 헤더(ASCII)로 보낼 수 있다", async () => {
  const calls = [];
  const db = makeSqliteDb();
  await ensureFeedbackTable(db);
  await sendFeedbackArrivalNotifications(db, {}, {
    title: "별빛 PC방 · 건의",
    message: "첫 줄\n둘째 줄",
    fetchImpl: async (url, init) => { calls.push(init); return new Response("{}", { status: 200 }); },
  });
  const t = calls[0].headers.Title;
  assert.match(t, /^[\x20-\x7e]+$/);
  assert.equal(Buffer.from(t.slice(10, -2), "base64").toString("utf8"), "별빛 PC방 · 건의");
  assert.equal(calls[0].body, "첫 줄\n둘째 줄");
});

test("건의 제출: waitUntil 을 받으면 외부 알림을 기다리지 않고 바로 답한다 (12-11 검수)", async () => {
  const db = makeSqliteDb();
  applyAllMigrations(db);
  let release;
  let calls = 0;
  const slowFetch = async () => { calls += 1; await new Promise((r) => { release = r; }); return new Response("ok", { status: 200 }); };
  const background = [];
  const req = new Request("https://example.test/api/feedback", {
    method: "POST", headers: { "Content-Type": "application/json", "CF-Connecting-IP": "203.0.113.77" },
    body: JSON.stringify({ category: "bug", content: "알림 서버가 느려도 제출은 바로 끝나야 해요." }),
  });
  const out = await submitFeedbackApi(req, { DB: db, NEON_NTFY_TOPIC: "t".repeat(40) },
    { session: { sessionId: "s", role: "user", inviteId: "inv-wait" }, fetchImpl: slowFetch, now: 1700000000000, waitUntil: (p) => background.push(p) });
  assert.equal(out.status, 201, "알림이 아직 안 끝났는데 응답이 나왔다");
  assert.equal(out.body.notified, null, "알림 결과는 아직 모른다");
  assert.equal(background.length, 1);
  while (!release) await new Promise((r) => setTimeout(r, 2));
  release();
  await background[0];
  assert.ok(calls >= 1);
});

test("관리 화면 알림 안내 문구가 실제로 나가는 내용(가게 이름·본문 전체)과 같다", () => {
  const src = fs.readFileSync(path.join(ROOT, "lib/invite-gate.ts"), "utf8");
  assert.doesNotMatch(src, /앞 40자/);
  assert.match(src, /가게 이름·분류와 건의 본문 전체/);
});

test("정식 공개 뒤 초대코드 없는 손님도 게임 기기 ID로 건의를 보낼 수 있다 (12-14 제보)", async () => {
  const db = makeSqliteDb();
  applyAllMigrations(db);
  const env = { DB: db };
  const okFetch = async () => new Response("ok", { status: 200 });
  const member = "8f14e45f-ceea-467a-9575-1a2b3c4d5e6f";
  const send = (content, now, { memberId = member, ip = "198.51.100.7" } = {}) => submitFeedbackApi(
    new Request("https://example.test/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json", "CF-Connecting-IP": ip },
      body: JSON.stringify({ category: "suggestion", content, memberId }),
    }),
    env,
    { session: null, fetchImpl: okFetch, now },
  );

  const first = await send("초대코드 없이 들어온 손님의 건의입니다.", 1700000000000);
  assert.equal(first.status, 201);
  const row = await db.prepare("SELECT invite_id, member_id FROM cafe_feedback").first();
  assert.equal(row.invite_id, "public");
  assert.equal(row.member_id, await feedbackMemberHash(member));

  // 같은 기기는 60초 안에 또 못 보낸다
  const again = await send("곧바로 다시 보내는 건의입니다.", 1700000010000);
  assert.equal(again.status, 429);

  // 기기 ID도 없으면 예전처럼 막는다
  const anon = await send("기기 ID 없는 요청입니다.", 1700000100000, { memberId: "", ip: "198.51.100.8" });
  assert.equal(anon.status, 401);
  assert.equal(anon.body.error, "invite_required");
});
