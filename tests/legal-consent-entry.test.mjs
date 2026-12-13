// 12-13 노션 「공개 입장 첫 화면에 약관 동의 단계 추가 — 동의 누르고 로딩」
// 정식 공개 뒤에는 초대코드 화면을 거치지 않으므로 게임 첫 화면(consent-gate.js)이 묻고 /api/consent 에 시각을 남긴다.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { gate } from "../lib/invite-gate.ts";
import { LEGAL_VERSION } from "../lib/legal-docs.mjs";

const origin = "https://pcbang.example.test";
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

function makeEnv() {
  const sqlite = new DatabaseSync(":memory:");
  for (const f of readdirSync(new URL("../drizzle/", import.meta.url)).filter((x) => /^\d{4}_.*\.sql$/.test(x)).sort()) {
    sqlite.exec(read(`drizzle/${f}`));
  }
  sqlite.exec("INSERT INTO invite_settings (key, value) VALUES ('site_access', 'public') ON CONFLICT(key) DO UPDATE SET value = excluded.value");
  const db = {
    prepare(sql) {
      const st = sqlite.prepare(sql);
      const bound = (...v) => ({
        async first() { return st.get(...v) ?? null; },
        async all() { return { results: st.all(...v) }; },
        async run() { const i = st.run(...v); return { success: true, meta: { changes: Number(i.changes) } }; },
      });
      return { ...bound(), bind: (...v) => bound(...v) };
    },
    async batch(list) {
      sqlite.exec("BEGIN");
      try { const out = []; for (const s of list) out.push(await s.run()); sqlite.exec("COMMIT"); return out; } catch (e) { sqlite.exec("ROLLBACK"); throw e; }
    },
  };
  return { sqlite, env: { DB: db, NEON_ADMIN_PASSWORD: "local-test-admin-password-do-not-use", NEON_INVITE_VAULT_KEY: "7d".repeat(32) } };
}
const ask = (env, cookie) => gate(new Request(`${origin}/api/consent`, { headers: cookie ? { Cookie: cookie } : {} }), env);
const agree = (env, body, headers = {}) => gate(new Request(`${origin}/api/consent`, {
  method: "POST",
  headers: { "Content-Type": "application/json", Origin: origin, "CF-Connecting-IP": "203.0.113.20", ...headers },
  body: JSON.stringify(body),
}), env);
const consents = (sqlite) => sqlite.prepare("SELECT * FROM legal_consents").all();

test("동의 API: 처음 온 기기는 미동의, 동의하면 판·시각만 한 줄 남는다", async () => {
  const { sqlite, env } = makeEnv();
  const first = await ask(env);
  assert.equal(first.status, 200);
  assert.deepEqual(await first.json(), { agreed: false, version: LEGAL_VERSION });

  const before = Date.now();
  const res = await agree(env, { agree: true, version: LEGAL_VERSION });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).ok, true);
  const rows = consents(sqlite);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].terms_version, LEGAL_VERSION);
  assert.equal(rows[0].privacy_version, LEGAL_VERSION);
  assert.ok(rows[0].agreed_at >= before);
  assert.equal(rows[0].invite_id, null);
  assert.equal(rows[0].session_id, null);
});

test("동의 API: 체크 없이·다른 판·다른 사이트에서 보낸 동의는 받지 않고, 연타·도배는 막는다", async () => {
  const { sqlite, env } = makeEnv();
  assert.equal((await agree(env, { agree: false, version: LEGAL_VERSION })).status, 400);
  assert.equal((await agree(env, { agree: true, version: "2020-01-01" })).status, 400);
  assert.equal((await agree(env, { agree: true, version: LEGAL_VERSION }, { Origin: "https://evil.example" })).status, 403);
  assert.equal(consents(sqlite).length, 0);
  let last;
  for (let i = 0; i < 21; i++) last = await agree(env, { agree: true, version: LEGAL_VERSION });
  assert.equal(last.status, 429);
  assert.equal(consents(sqlite).length, 20);
});

test("초대코드 입장 때 이미 동의한 기기는 다시 묻지 않는다 (같은 초대 코드의 다른 기기도)", async () => {
  const { sqlite, env } = makeEnv();
  const token = "u_" + "ab".repeat(32);
  const hash = createHash("sha256").update(token).digest("hex");
  const now = Date.now();
  sqlite.prepare("INSERT INTO invite_codes (id, code_hash, created_at, expires_at, max_uses, uses) VALUES ('inv-1', 'h', ?, ?, 5, 1)").run(now, now + 9e9);
  sqlite.prepare("INSERT INTO invite_sessions (id, token_hash, role, invite_id, created_at, expires_at) VALUES ('sess-1', ?, 'user', 'inv-1', ?, ?)").run(hash, now, now + 9e9);
  const jar = `cafe_access=${token}`;
  assert.equal((await (await ask(env, jar)).json()).agreed, false, "동의 기록이 없으면 묻는다");
  sqlite.prepare("INSERT INTO legal_consents (id, invite_id, session_id, terms_version, privacy_version, agreed_at) VALUES ('c1', 'inv-1', 'old-session', ?, ?, ?)").run(LEGAL_VERSION, LEGAL_VERSION, now);
  assert.equal((await (await ask(env, jar)).json()).agreed, true);
  // 예전 판에만 동의했으면 다시 묻는다
  sqlite.exec("UPDATE legal_consents SET terms_version = '2020-01-01', privacy_version = '2020-01-01'");
  assert.equal((await (await ask(env, jar)).json()).agreed, false);
});

test("첫 화면: 동의 화면이 로딩 화면보다 먼저(동기 스크립트·위 레이어) 뜨고, 동의한 기기는 묻지 않는다", () => {
  const html = read("app/cafe.html");
  const js = read("public/consent-gate.js");
  assert.match(js, new RegExp(`var VERSION = "${LEGAL_VERSION}"`), "판이 서버(LEGAL_VERSION)와 같다");
  const at = html.indexOf('<script src="./consent-gate.js"></script>');
  assert.ok(at > 0, "defer·module 없이 head 에서 먼저 읽는다");
  assert.ok(at < html.indexOf('type="module"'), "게임 모듈보다 먼저");
  assert.ok(at < html.indexOf("</head>"));
  const z = (sel) => Number(html.match(new RegExp(`${sel}[^{]*\\{[^}]*z-index:(\\d+)`))?.[1]);
  assert.ok(z("html\\.tv2-need-consent #tv2-consent") > z("#tv2-loading"), "로딩 화면 위에 덮는다");
  // 필수 체크 → 버튼 → 서버 기록, 전문 링크 유지
  assert.match(html, /id="tv2-consent-check"/);
  assert.match(html, /id="tv2-consent-go" disabled>동의하고 시작하기</);
  assert.match(html, /<a href="\/terms" target="_blank" rel="noopener">이용약관<\/a> 및 <a href="\/privacy" target="_blank" rel="noopener">개인정보처리방침<\/a>에 동의합니다/);
  assert.match(js, /if \(stored\(\) === VERSION\) return;/, "이 기기에서 동의했으면 바로 넘어간다");
  assert.match(js, /method: "POST"/);
  assert.match(js, /if \(!r\.ok\) throw/, "기록이 실패하면 들여보내지 않고 다시 누르게 한다");
  assert.match(js, /d\.agreed === true/, "초대코드 때 동의한 기기는 서버 답으로 넘어간다");
  assert.match(js, /prefers-reduced-motion/);
});

// 12-13 사용자 「동의하니까 화면 안 넘어가」: DOMContentLoaded 는 게임 모듈을 다 받고 실행한 뒤에야 와서 폰 첫 접속 내내 버튼이 먹지 않았다
test("동의 버튼은 게임 모듈을 기다리지 않고 화면에 보이는 즉시 눌린다 (문서 위임)", () => {
  const js = read("public/consent-gate.js");
  assert.doesNotMatch(js, /addEventListener\("DOMContentLoaded"/);
  assert.match(js, /document\.addEventListener\("click"/);
  assert.match(js, /document\.addEventListener\("change"/);
  assert.match(js, /closest\("#tv2-consent-go"\)/);
});
