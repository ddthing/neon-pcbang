import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { gate, renewUserCookie } from "../lib/invite-gate.ts";

const origin = "https://pcbang.example.test";
const password = "local-test-admin-password-do-not-use";
const sqlite = new DatabaseSync(":memory:");
sqlite.exec(readFileSync(new URL("../drizzle/0002_invitation_access.sql", import.meta.url), "utf8"));
sqlite.exec(readFileSync(new URL("../drizzle/0003_invite_form_tokens.sql", import.meta.url), "utf8"));
sqlite.exec(readFileSync(new URL("../drizzle/0004_invite_code_vault.sql", import.meta.url), "utf8"));
sqlite.exec(readFileSync(new URL("../drizzle/0022_legal_consents.sql", import.meta.url), "utf8"));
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
const env = { DB: db, NEON_ADMIN_PASSWORD: password, NEON_INVITE_VAULT_KEY: "7d".repeat(32) };
let latestCsrf = "";
function captureCsrf(response, body) {
  assert.ok(response.status === 200);
  const matches = body.match(/name="csrf" value="([a-f0-9]{64})"/g) || [];
  assert.ok(matches.length > 0, "HTML forms must include server-issued security token");
  latestCsrf = matches[0].match(/[a-f0-9]{64}/)[0];
  assert.equal(response.headers.get("Set-Cookie"), null, "CSRF should not depend on a browser cookie");
}
function get(path, accessCookie) {
  return new Request(origin + path, { headers: accessCookie ? { Cookie: accessCookie } : {} });
}
function post(path, values, accessCookie, extraHeaders = {}) {
  return new Request(origin + path, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      ...(accessCookie ? { Cookie: accessCookie } : {}),
      ...extraHeaders,
    },
    body: new URLSearchParams({ csrf: latestCsrf, ...(path === "/auth/redeem" ? { agree: "yes" } : {}), ...values }).toString(),
  });
}
async function refreshForm(path, cookie) {
  const response = await gate(get(path, cookie), env);
  const body = await response.text();
  captureCsrf(response, body);
  return body;
}
function issuedCookie(response) {
  const set = response.headers.get("Set-Cookie");
  assert.ok(set, "Server must issue a session cookie");
  assert.match(set, /HttpOnly/);
  assert.match(set, /SameSite=Strict/);
  return set.split(";")[0];
}

test("beta invitation and public launch use one-time database-backed form tokens", async () => {
  assert.equal((await gate(get("/"), env)).headers.get("Location"), "/invite");
  assert.equal((await gate(get("/app.js"), env)).headers.get("Location"), "/invite");
  assert.equal((await gate(get("/api/presence"), env)).status, 401);
  assert.equal(await gate(get("/invite-entry.css"), env), null);
  assert.equal(await gate(get("/invite-hall-3d.webp"), env), null);
  assert.equal(await gate(get("/invite-hall-3d-2x.webp"), env), null);
  assert.equal(await gate(get("/logo.webp"), env), null);
  assert.equal(await gate(get("/fonts/MabinogiClassicR.woff2"), env), null);
  assert.equal(await gate(get("/og-image.jpg"), env), null);
  assert.equal((await gate(get("/pcbang-cozy-hall.png"), env)).headers.get("Location"), "/invite");
  const entryHtml = await refreshForm("/invite");
  assert.match(entryHtml, /href="\/invite-entry\.css"/);
  assert.match(entryHtml, /src="\/invite-hall-3d\.webp"/);
  assert.match(entryHtml, /property="og:title" content="길모퉁이 PC방"/);
  assert.match(entryHtml, /property="og:image" content="https:\/\/pcbang\.example\.test\/og-image\.jpg"/);
  assert.match(entryHtml, /name="twitter:card" content="summary_large_image"/);
  assert.match(entryHtml, /<form method="post" action="\/auth\/redeem">/);
  const retryPage = await gate(post("/auth/redeem", { csrf: "expired", code: "invalid" }), env);
  assert.equal(retryPage.status, 403);
  assert.match(await retryPage.text(), /id="entry-error" role="alert"/);
  const loginHtml = await refreshForm("/admin/login");
  assert.match(loginHtml, /name="csrf"/);

  // Reproduce the real production symptom: a proxy exposes a different Origin
  // than the request URL used by the server. The one-time token must win.
  const wrongPassword = await gate(post("/auth/admin-login", {password:"incorrect"}, null, {
    Origin:"https://motoongpc.com", "Sec-Fetch-Site":"same-site"
  }), env);
  assert.equal(wrongPassword.headers.get("Location"), "/admin/login?error=1");

  const replay = await gate(post("/auth/admin-login", {password}, null, {
    Origin:"https://motoongpc.com"
  }), env);
  assert.equal(replay.status, 403);

  const tokenless = new Request(origin + "/auth/admin-login", {
    method:"POST", headers:{"Content-Type":"application/x-www-form-urlencoded","Origin":origin},
    body:new URLSearchParams({password}).toString()
  });
  assert.equal((await gate(tokenless,env)).status,403);
  // Verify a totally different Origin also fails without a valid form token.
  const crossSite = new Request(origin + "/auth/admin-login", {
    method:"POST", headers:{"Content-Type":"application/x-www-form-urlencoded","Origin":"https://attacker.example"},
    body:new URLSearchParams({password}).toString()
  });
  assert.equal((await gate(crossSite,env)).status,403);

  await refreshForm("/admin/login");
  const adminLogin = await gate(post("/auth/admin-login",{password},null,{
    Origin:"https://motoongpc.com"
  }),env);
  assert.equal(adminLogin.headers.get("Location"),"/admin");
  const adminCookie=issuedCookie(adminLogin);
  const legacy = "ABCDEF-012345-6789AB-CDEF12";
  const now = Date.now();
  sqlite.prepare("INSERT INTO invite_codes (id, code_hash, label, created_at, expires_at) VALUES (?, ?, ?, ?, ?)")
    .run(crypto.randomUUID(), createHash("sha256").update(legacy).digest("hex"), "Legacy invite", now, now + 86400000);
  await refreshForm("/admin?tab=invite",adminCookie);
  const created=await gate(post("/auth/invite-create",{label:"Tester A",count:"1",days:"30"},adminCookie),env);
  assert.equal(created.status,303);
  const reveal = created.headers.get("Location");
  assert.match(reveal, /^\/admin\?code=[0-9a-f-]+#invite-code$/);
  const html = await refreshForm(reveal, adminCookie);
  const code=html.match(/value="([2-9A-HJKMNP-Z]{4}(?:-[2-9A-HJKMNP-Z]{4}){2})"/)?.[1];
  assert.ok(code);
  assert.equal((await gate(get(reveal), env)).headers.get("Location"), "/admin/login");
  assert.equal((await gate(get("/invite-admin.js"), env)).status, 403);
  assert.equal(await gate(get("/invite-admin.js", adminCookie), env), null);
  const list = await refreshForm("/admin?tab=invite", adminCookie);
  assert.ok(!list.includes(code));
  assert.match(list, /이전 발급분 · 원문 없음/);
  const reopened = await refreshForm(reveal, adminCookie);
  assert.ok(reopened.includes(code));
  const stored = sqlite.prepare("SELECT sealed FROM invite_code_vault").get();
  assert.ok(stored.sealed && !stored.sealed.includes(code));
  const badKey = await gate(get(reveal, adminCookie), { ...env, NEON_INVITE_VAULT_KEY: "cd".repeat(32) });
  assert.match(await badKey.text(), /보관된 코드를 열 수 없어요/);
  await refreshForm("/invite");
  assert.equal((await gate(post("/auth/redeem", { code: legacy }), env)).headers.get("Location"), "/");

  // 약관·처리방침 동의 없이는 입장 못 하고, 코드도 쓰이지 않는다
  const consentForm = await refreshForm("/invite");
  assert.match(consentForm, /<input type="checkbox" name="agree" value="yes" required>/);
  assert.match(consentForm, /href="\/terms"[^>]*>이용약관<\/a>/);
  assert.match(consentForm, /href="\/privacy"[^>]*>개인정보처리방침<\/a>/);
  assert.equal((await gate(post("/auth/redeem",{code,agree:""}),env)).headers.get("Location"),"/invite?error=agree");
  assert.match(await (await gate(get("/invite?error=agree"),env)).text(), /이용약관 및 개인정보처리방침에 동의하셔야 입장할 수 있습니다/);
  const consentsBefore = sqlite.prepare("SELECT COUNT(*) AS n FROM legal_consents").get().n;
  await refreshForm("/invite");
  const beforeRedeem = Date.now();
  const redeemed=await gate(post("/auth/redeem",{code}),env);
  assert.equal(redeemed.headers.get("Location"),"/");
  const userCookie=issuedCookie(redeemed);
  // 동의 기록(시각·문서 판)이 입장 세션과 함께 서버에 남는다
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM legal_consents").get().n, consentsBefore + 1);
  const consent = sqlite.prepare(`SELECT c.*, s.invite_id AS s_invite FROM legal_consents c
    JOIN invite_sessions s ON s.id = c.session_id ORDER BY c.agreed_at DESC LIMIT 1`).get();
  assert.ok(consent, "consent row must point at the new session");
  assert.equal(consent.invite_id, consent.s_invite);
  assert.equal(consent.terms_version, "2026-12-08");
  assert.equal(consent.privacy_version, "2026-12-08");
  assert.ok(consent.agreed_at >= beforeRedeem && consent.agreed_at <= Date.now());
  assert.equal(await gate(get("/",userCookie),env),null);
  assert.equal(await gate(get("/api/presence",userCookie),env),null);

  await refreshForm("/invite");
  assert.equal((await gate(post("/auth/redeem",{code}),env)).headers.get("Location"),"/invite?error=1");

  await refreshForm("/admin?tab=invite",adminCookie);
  assert.equal((await gate(post("/auth/access-mode",{mode:"public"},adminCookie),env)).status,400);
  await refreshForm("/admin?tab=invite",adminCookie);
  assert.equal((await gate(post("/auth/access-mode",{mode:"public",confirm:"yes"},adminCookie),env)).headers.get("Location"),"/admin?tab=invite#access-settings");
  assert.equal(await gate(get("/"),env),null);
  assert.equal((await gate(get("/admin"),env)).headers.get("Location"),"/admin/login");
  await refreshForm("/admin?tab=invite",adminCookie);
  assert.equal((await gate(post("/auth/access-mode",{mode:"invite"},adminCookie),env)).headers.get("Location"),"/admin?tab=invite#access-settings");

  await refreshForm("/admin?tab=invite",adminCookie);
  const invite=await db.prepare("SELECT id FROM invite_codes WHERE label = 'Tester A'").first();
  await gate(post("/auth/invite-revoke",{id:invite.id},adminCookie),env);
  assert.equal((await gate(get("/",userCookie),env)).headers.get("Location"),"/invite");
  assert.equal((await gate(get("/"),{DB:db})).status,503);
});

test("beta recruiting: bulk issue, typo-tolerant short codes, and redeem attempt limit", async () => {
  await refreshForm("/admin/login");
  const login = await gate(post("/auth/admin-login", { password }, null, { "CF-Connecting-IP": "10.0.0.9" }), env);
  const adminCookie = issuedCookie(login);
  await refreshForm("/admin?tab=invite", adminCookie);
  const made = await gate(post("/auth/invite-create", { label: "베타 1차", sheets: "3", count: "1", days: "14" }, adminCookie), env);
  const loc = made.headers.get("Location");
  assert.match(loc, /^\/admin\?batch=\d+#invite-code$/);
  const html = await refreshForm(loc, adminCookie);
  const codes = [...html.matchAll(/베타 1차 #\d · ([2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4})/g)].map((m) => m[1]);
  assert.equal(codes.length, 3);
  assert.equal(new Set(codes).size, 3);
  assert.match(html, /지금 쓸 수 있는 코드/);
  assert.match(html, /data-copy="issued-batch"/);
  // 소문자 · 하이픈 없이 · 공백 섞여도 들어간다
  await refreshForm("/invite");
  const typed = ` ${codes[0].replace(/-/g, "").toLowerCase()} `;
  assert.equal((await gate(post("/auth/redeem", { code: typed }, null, { "CF-Connecting-IP": "10.0.0.7" }), env)).headers.get("Location"), "/");
  // 한 IP에서 10번 틀리면 15분 동안 맞는 코드도 막힌다
  for (let i = 0; i < 10; i++) {
    await refreshForm("/invite");
    assert.equal((await gate(post("/auth/redeem", { code: "ZZZZ-ZZZZ-ZZZZ" }, null, { "CF-Connecting-IP": "10.0.0.8" }), env)).headers.get("Location"), "/invite?error=1");
  }
  await refreshForm("/invite");
  assert.equal((await gate(post("/auth/redeem", { code: codes[1] }, null, { "CF-Connecting-IP": "10.0.0.8" }), env)).headers.get("Location"), "/invite?error=busy");
  assert.match(await (await gate(get("/invite?error=busy"), env)).text(), /15분 뒤에 다시/);
  // 다른 IP는 영향 없음
  await refreshForm("/invite");
  assert.equal((await gate(post("/auth/redeem", { code: codes[1] }, null, { "CF-Connecting-IP": "10.0.0.6" }), env)).headers.get("Location"), "/");
});

test("admin invite delete & bulk purge remove codes, vault rows, and user sessions under FK enforcement", async () => {
  const fkSqlite = new DatabaseSync(":memory:");
  fkSqlite.exec("PRAGMA foreign_keys = ON;");
  fkSqlite.exec(readFileSync(new URL("../drizzle/0002_invitation_access.sql", import.meta.url), "utf8"));
  fkSqlite.exec(readFileSync(new URL("../drizzle/0003_invite_form_tokens.sql", import.meta.url), "utf8"));
  fkSqlite.exec(readFileSync(new URL("../drizzle/0004_invite_code_vault.sql", import.meta.url), "utf8"));
  fkSqlite.exec(readFileSync(new URL("../drizzle/0022_legal_consents.sql", import.meta.url), "utf8"));
  const fkDb = {
    prepare(sql) {
      const statement = fkSqlite.prepare(sql);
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
      fkSqlite.exec("BEGIN");
      try {
        const results = [];
        for (const statement of statements) results.push(await statement.run());
        fkSqlite.exec("COMMIT");
        return results;
      } catch (error) {
        fkSqlite.exec("ROLLBACK");
        throw error;
      }
    },
  };
  const fkEnv = { DB: fkDb, NEON_ADMIN_PASSWORD: password, NEON_INVITE_VAULT_KEY: "7d".repeat(32) };

  const getCsrf = async (path, c) => {
    const res = await gate(get(path, c), fkEnv);
    assert.equal(res.status, 200);
    const body = await res.text();
    const csrf = body.match(/name="csrf" value="([a-f0-9]{64})"/)?.[1];
    assert.ok(csrf);
    return { csrf, body };
  };
  const submit = (path, values, c, csrf) => new Request(origin + path, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", ...(c ? { Cookie: c } : {}) },
    body: new URLSearchParams({ csrf, ...(path === "/auth/redeem" ? { agree: "yes" } : {}), ...values }).toString(),
  });

  // Admin login
  const { csrf: loginCsrf } = await getCsrf("/admin/login");
  const loginRes = await gate(submit("/auth/admin-login", { password }, null, loginCsrf), fkEnv);
  const adminCookie = issuedCookie(loginRes);

  // Create 3 new codes + 1 legacy revoked code + 1 expired code
  const { csrf: c1 } = await getCsrf("/admin?tab=invite", adminCookie);
  const madeActive = await gate(submit("/auth/invite-create", { label: "유지코드", count: "2", days: "14" }, adminCookie, c1), fkEnv);
  const activeReveal = await getCsrf(madeActive.headers.get("Location"), adminCookie);
  const activeCode = activeReveal.body.match(/value="([2-9A-HJKMNP-Z]{4}(?:-[2-9A-HJKMNP-Z]{4}){2})"/)?.[1];

  const { csrf: c2 } = await getCsrf("/admin?tab=invite", adminCookie);
  const madeTarget = await gate(submit("/auth/invite-create", { label: "개별삭제대상", count: "1", days: "14" }, adminCookie, c2), fkEnv);
  const targetId = madeTarget.headers.get("Location").match(/code=([0-9a-f-]+)/)?.[1];
  const targetReveal = await getCsrf(madeTarget.headers.get("Location"), adminCookie);
  const targetCode = targetReveal.body.match(/value="([2-9A-HJKMNP-Z]{4}(?:-[2-9A-HJKMNP-Z]{4}){2})"/)?.[1];

  const { csrf: c3 } = await getCsrf("/admin?tab=invite", adminCookie);
  const madeRevoked = await gate(submit("/auth/invite-create", { label: "회수삭제대상", count: "1", days: "14" }, adminCookie, c3), fkEnv);
  const revokedId = madeRevoked.headers.get("Location").match(/code=([0-9a-f-]+)/)?.[1];
  const { csrf: revCsrf } = await getCsrf("/admin?tab=invite", adminCookie);
  await gate(submit("/auth/invite-revoke", { id: revokedId }, adminCookie, revCsrf), fkEnv);

  const now = Date.now();
  const legacyId = crypto.randomUUID();
  fkSqlite.prepare("INSERT INTO invite_codes (id, code_hash, label, created_at, expires_at, max_uses, uses, revoked_at) VALUES (?, ?, ?, ?, ?, 5, 5, ?)")
    .run(legacyId, createHash("sha256").update("OLD1").digest("hex"), "오리알초대", now - 20000, now - 1000, now - 5000);
  const expiredId = crypto.randomUUID();
  fkSqlite.prepare("INSERT INTO invite_codes (id, code_hash, label, created_at, expires_at, max_uses, uses, revoked_at) VALUES (?, ?, ?, ?, ?, 1, 0, NULL)")
    .run(expiredId, createHash("sha256").update("EXP1").digest("hex"), "만료코드", now - 20000, now - 1000);

  // Redeem both active and individual-delete codes so invite_sessions rows exist
  const { csrf: invCsrf1 } = await getCsrf("/invite");
  const userActiveCookie = issuedCookie(await gate(submit("/auth/redeem", { code: activeCode }, null, invCsrf1), fkEnv));
  const { csrf: invCsrf2 } = await getCsrf("/invite");
  const userTargetCookie = issuedCookie(await gate(submit("/auth/redeem", { code: targetCode }, null, invCsrf2), fkEnv));

  // Validation & authorization checks
  const { csrf: badUserCsrf } = await getCsrf("/admin?tab=invite", adminCookie);
  assert.equal((await gate(submit("/auth/invite-delete", { id: targetId }, userActiveCookie, badUserCsrf), fkEnv)).status, 403);
  const { csrf: badIdCsrf } = await getCsrf("/admin?tab=invite", adminCookie);
  assert.equal((await gate(submit("/auth/invite-delete", { id: "not-a-uuid" }, adminCookie, badIdCsrf), fkEnv)).status, 400);
  const { csrf: badPurgeCsrf } = await getCsrf("/admin?tab=invite", adminCookie);
  assert.equal((await gate(submit("/auth/invite-purge", { scope: "closed" }, adminCookie, badPurgeCsrf), fkEnv)).status, 400);
  const { csrf: badScopeCsrf } = await getCsrf("/admin?tab=invite", adminCookie);
  assert.equal((await gate(submit("/auth/invite-purge", { scope: "invalid", confirm: "yes" }, adminCookie, badScopeCsrf), fkEnv)).status, 400);

  // 1) Individual delete on a code with vault + user session, plus a legacy code without vault
  const { csrf: delCsrf1 } = await getCsrf("/admin?tab=invite", adminCookie);
  const del1 = await gate(submit("/auth/invite-delete", { id: targetId }, adminCookie, delCsrf1), fkEnv);
  assert.equal(del1.headers.get("Location"), "/admin?tab=invite#invite-list");
  assert.equal((await gate(get("/", userTargetCookie), fkEnv)).headers.get("Location"), "/invite");
  assert.equal(fkSqlite.prepare("SELECT COUNT(*) AS c FROM invite_codes WHERE id = ?").get(targetId).c, 0);
  assert.equal(fkSqlite.prepare("SELECT COUNT(*) AS c FROM invite_code_vault WHERE invite_id = ?").get(targetId).c, 0);

  const { csrf: delCsrf2 } = await getCsrf("/admin?tab=invite", adminCookie);
  const del2 = await gate(submit("/auth/invite-delete", { id: legacyId }, adminCookie, delCsrf2), fkEnv);
  assert.equal(del2.headers.get("Location"), "/admin?tab=invite#invite-list");
  const afterDel = await getCsrf("/admin?tab=invite", adminCookie);
  assert.ok(!afterDel.body.includes("개별삭제대상"));
  assert.ok(!afterDel.body.includes("오리알초대"));
  assert.match(afterDel.body, /action="\/auth\/invite-delete"/);
  assert.match(afterDel.body, /action="\/auth\/invite-purge"/);

  // 2) Purge closed only: removes revokedId + expiredId while keeping activeCode & userActiveCookie
  const purgeClosed = await gate(submit("/auth/invite-purge", { scope: "closed", confirm: "yes" }, adminCookie, afterDel.csrf), fkEnv);
  assert.equal(purgeClosed.headers.get("Location"), "/admin?tab=invite#invite-list");
  assert.equal(fkSqlite.prepare("SELECT COUNT(*) AS c FROM invite_codes").get().c, 1);
  assert.equal(await gate(get("/", userActiveCookie), fkEnv), null, "active user session must survive closed purge");
  const afterClosedPurge = await getCsrf("/admin?tab=invite", adminCookie);
  assert.ok(afterClosedPurge.body.includes("유지코드"));
  assert.ok(!afterClosedPurge.body.includes("회수삭제대상"));
  assert.ok(!afterClosedPurge.body.includes("만료코드"));

  // 3) Purge all: wipes remaining codes, vault, and user sessions, but keeps admin session & invite_settings
  const purgeAll = await gate(submit("/auth/invite-purge", { scope: "all", confirm: "yes" }, adminCookie, afterClosedPurge.csrf), fkEnv);
  assert.equal(purgeAll.headers.get("Location"), "/admin?tab=invite#invite-list");
  assert.equal(fkSqlite.prepare("SELECT COUNT(*) AS c FROM invite_codes").get().c, 0);
  assert.equal(fkSqlite.prepare("SELECT COUNT(*) AS c FROM invite_code_vault").get().c, 0);
  assert.equal(fkSqlite.prepare("SELECT COUNT(*) AS c FROM invite_sessions WHERE role = 'user'").get().c, 0);
  assert.equal(fkSqlite.prepare("SELECT COUNT(*) AS c FROM invite_sessions WHERE role = 'admin'").get().c, 1);
  assert.equal((await gate(get("/", userActiveCookie), fkEnv)).headers.get("Location"), "/invite");
  const emptyAdmin = await getCsrf("/admin?tab=invite", adminCookie);
  assert.match(emptyAdmin.body, /아직 발급한 코드가 없어요\./);
});


test("이용약관·개인정보처리방침 페이지는 입장 전에도 열리고, 본문은 docs/legal 원문 그대로다", async () => {
  const { renderLegalMarkdown } = await import("../lib/legal-page.mjs");
  const { TERMS_MD, PRIVACY_MD } = await import("../lib/legal-docs.mjs");
  const { normalizeLegalSource, LEGAL_SOURCES } = await import("../scripts/build-legal-docs.mjs");
  const src = (p) => normalizeLegalSource(readFileSync(new URL("../" + p, import.meta.url), "utf8"));
  const terms = src(LEGAL_SOURCES.terms);
  const privacy = src(LEGAL_SOURCES.privacy);
  assert.equal(TERMS_MD, terms, "lib/legal-docs.mjs 는 원문에서 다시 만들어야 해요 (node scripts/build-legal-docs.mjs)");
  assert.equal(PRIVACY_MD, privacy);
  assert.match(TERMS_MD, /## 부칙\n이 약관은 2026년 12월 8일부터 시행한다\.$/);
  assert.match(PRIVACY_MD, /## 부칙\n① 이 방침은 2026년 12월 8일부터 시행한다\.\n② \(2026년 12월 21일 개정\)/);
  assert.ok(!/텔레그램|Telegram/i.test(PRIVACY_MD), "텔레그램은 쓰지 않는다");
  assert.ok(!/[○\[\]]/.test(TERMS_MD + PRIVACY_MD), "자리표시가 남아 있으면 안 된다");
  const unescape = (h) => h.replace(/<[^>]+>/g, "\n").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  for (const [path, md, title] of [["/terms", TERMS_MD, "이용약관"], ["/privacy", PRIVACY_MD, "개인정보처리방침"]]) {
    const res = await gate(get(path), env); // 쿠키 없이
    assert.equal(res.status, 200, path);
    const html = await res.text();
    assert.match(html, new RegExp(`<title>${title} · 길모퉁이 PC방</title>`));
    assert.match(html, /aria-current="page"/);
    const text = unescape(html);
    // 원문 줄마다 마크다운 기호(#, ##, -)만 빼고 글자 그대로 들어 있어야 한다
    for (const line of md.split("\n")) {
      const body = line.replace(/^#{1,2} /, "").replace(/^- /, "").trim();
      if (!body || body === "---") continue;
      if (/^\d+\. /.test(body)) {
        const [, num, rest] = body.match(/^(\d+\.) (.*)$/);
        assert.ok(text.includes(num) && text.includes(rest), `${path}: ${body}`);
      } else assert.ok(text.includes(body), `${path}: ${body}`);
    }
  }
  assert.ok(!renderLegalMarkdown("<script>x</script>").includes("<script>"));
});

test("설정 화면에 이용약관·개인정보처리방침 메뉴가 있고 각 페이지로 연결된다", () => {
  const js = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(js, /legalLink\("\/terms", "[a-z]+", "이용약관"\)/);
  assert.match(js, /legalLink\("\/privacy", "[a-z]+", "개인정보처리방침"\)/);
  const html = readFileSync(new URL("../app/cafe.html", import.meta.url), "utf8");
  assert.match(html, /id="tv2-settings-btn"/, "시작 화면 HUD의 설정 버튼에서 바로 열린다");
  // 첫 화면(개업 카드)은 설정 버튼을 가리므로 카드 안에 바로 가는 링크를 둔다
  assert.match(html, /class="tv2-ob-legal"><a class="tv2-link-btn" href="\/terms"[^>]*>이용약관<\/a>.*href="\/privacy"[^>]*>개인정보처리방침<\/a>/);
});

test("초대 코드 입력 (12-11 검수): 세션을 못 만들면 쓴 횟수를 돌려놓고, 동시에 보낸 틀린 코드는 10번만 검사된다", async () => {
  await refreshForm("/admin/login");
  const adminCookie = issuedCookie(await gate(post("/auth/admin-login", { password }, null, { "CF-Connecting-IP": "10.0.2.1" }), env));
  await refreshForm("/admin?tab=invite", adminCookie);
  const made = await gate(post("/auth/invite-create", { label: "검수 1211", sheets: "1", count: "1", days: "14" }, adminCookie), env);
  const html = await refreshForm(made.headers.get("Location"), adminCookie);
  const code = /검수 1211[\s\S]*?([2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4})/.exec(html)[1];
  const usesOf = () => sqlite.prepare("SELECT uses FROM invite_codes WHERE label LIKE '검수 1211%'").get().uses;
  assert.equal(usesOf(), 0);

  // 세션 만들기(batch)만 실패하는 DB: 1회용 코드가 입장도 못 하고 소모되면 안 된다
  const failing = {
    prepare: (sql) => db.prepare(sql),
    async batch(statements) {
      const results = await db.batch(statements);
      if (sqlite.prepare("SELECT uses FROM invite_codes WHERE label LIKE '검수 1211%'").get().uses > 0) {
        // 코드 차감 뒤의 batch = 세션 생성. 넣은 세션을 지우고 실패시킨다
        sqlite.prepare("DELETE FROM invite_sessions WHERE created_at = (SELECT MAX(created_at) FROM invite_sessions) AND role = 'user'").run();
        throw new Error("D1 down");
      }
      return results;
    },
  };
  await refreshForm("/invite");
  const attemptsBefore = sqlite.prepare("SELECT COALESCE(SUM(count), 0) AS n FROM invite_login_attempts").get().n;
  const failed = await gate(post("/auth/redeem", { code }, null, { "CF-Connecting-IP": "10.0.2.2" }), { ...env, DB: failing });
  assert.equal(failed.status, 503);
  assert.equal(failed.headers.get("Set-Cookie"), null);
  assert.equal(usesOf(), 0, "쓴 횟수를 돌려놨다");
  assert.equal(sqlite.prepare("SELECT COALESCE(SUM(count), 0) AS n FROM invite_login_attempts").get().n, attemptsBefore, "맞는 코드는 틀린 입력으로 세지 않는다");
  await refreshForm("/invite");
  assert.equal((await gate(post("/auth/redeem", { code }, null, { "CF-Connecting-IP": "10.0.2.2" }), env)).headers.get("Location"), "/", "같은 코드로 다시 들어갈 수 있다");
  assert.equal(usesOf(), 1);

  // 한 주소에서 틀린 코드 30개를 동시에: 예전엔 「확인 후 기록」이라 30개가 모두 검사됐다
  const requests = [];
  for (let i = 0; i < 30; i++) {
    await refreshForm("/invite");
    requests.push(post("/auth/redeem", { code: "ZZZZ-ZZZZ-ZZZ" + "23456789"[i % 8] }, null, { "CF-Connecting-IP": "10.0.2.3" }));
  }
  const locations = (await Promise.all(requests.map((r) => gate(r, env)))).map((r) => r.headers.get("Location"));
  assert.equal(locations.filter((l) => l === "/invite?error=1").length, 10);
  assert.equal(locations.filter((l) => l === "/invite?error=busy").length, 20);
});
