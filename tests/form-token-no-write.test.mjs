// 12-09 보안 점검: 로그인 없이 /invite·/admin/login 을 열어도 D1 에 쓰지 않는다 (서명 토큰).
// 토큰은 한 번만 쓸 수 있고, 위조·다른 용도·다른 비밀값 토큰은 거절한다.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { gate } from "../lib/invite-gate.ts";

const origin = "https://pcbang.example.test";
const password = "local-test-admin-password-do-not-use";

function makeEnv(adminPassword = password) {
  const sqlite = new DatabaseSync(":memory:");
  for (const f of ["0002_invitation_access", "0003_invite_form_tokens", "0004_invite_code_vault", "0022_legal_consents"]) {
    sqlite.exec(readFileSync(new URL(`../drizzle/${f}.sql`, import.meta.url), "utf8"));
  }
  const writes = [];
  const db = {
    prepare(sql) {
      const statement = sqlite.prepare(sql);
      const bound = (...values) => ({
        async first() { return statement.get(...values) ?? null; },
        async all() { return { results: statement.all(...values) }; },
        async run() {
          if (!/^\s*SELECT/i.test(sql)) writes.push(sql);
          const info = statement.run(...values);
          return { success: true, meta: { changes: Number(info.changes) } };
        },
      });
      return { ...bound(), bind: (...values) => bound(...values) };
    },
    async batch(statements) {
      const results = [];
      for (const s of statements) results.push(await s.run());
      return results;
    },
  };
  return { env: { DB: db, NEON_ADMIN_PASSWORD: adminPassword, NEON_INVITE_VAULT_KEY: "7d".repeat(32) }, writes };
}
const tokenOf = async (res) => (await res.text()).match(/name="csrf" value="([a-f0-9]{64})"/)?.[1];
const post = (path, values) => new Request(origin + path, {
  method: "POST",
  headers: { "Content-Type": "application/x-www-form-urlencoded", Origin: origin, "Sec-Fetch-Site": "same-origin" },
  body: new URLSearchParams(values).toString(),
});

test("opening /invite and /admin/login many times performs no D1 writes", async () => {
  const { env, writes } = makeEnv();
  for (let i = 0; i < 5; i++) {
    for (const path of ["/invite", "/admin/login"]) {
      const res = await gate(new Request(origin + path), env);
      assert.equal(res.status, 200);
      assert.ok(await tokenOf(res));
    }
  }
  assert.deepEqual(writes, []);
});

test("signed form token is single-use, purpose-bound and secret-bound", async () => {
  const { env } = makeEnv();
  const login = await tokenOf(await gate(new Request(origin + "/admin/login"), env));
  const first = await gate(post("/auth/admin-login", { csrf: login, password }), env);
  assert.equal(first.status, 303);
  assert.equal(first.headers.get("Location"), "/admin");
  // 같은 토큰을 다시 내면 거절
  const replay = await gate(post("/auth/admin-login", { csrf: login, password }), env);
  assert.equal(replay.status, 403);
  assert.match(await replay.text(), /FORM_TOKEN/);

  // 초대 화면 토큰으로 관리자 로그인 불가
  const inviteToken = await tokenOf(await gate(new Request(origin + "/invite"), env));
  const cross = await gate(post("/auth/admin-login", { csrf: inviteToken, password }), env);
  assert.equal(cross.status, 403);

  // 서명 한 글자 바꾸면 거절
  const fresh = await tokenOf(await gate(new Request(origin + "/admin/login"), env));
  const tampered = fresh.slice(0, 63) + (fresh[63] === "0" ? "1" : "0");
  assert.equal((await gate(post("/auth/admin-login", { csrf: tampered, password }), env)).status, 403);
  // 만료 부분을 늘리면 서명이 맞지 않아 거절
  const later = (parseInt(fresh.slice(0, 8), 16) + 60).toString(16).padStart(8, "0") + fresh.slice(8);
  assert.equal((await gate(post("/auth/admin-login", { csrf: later, password }), env)).status, 403);

  // 다른 비밀값(다른 서버)에서 만든 토큰은 거절
  const other = makeEnv("another-admin-password-for-other-server");
  const foreign = await tokenOf(await gate(new Request(origin + "/admin/login"), other.env));
  assert.equal((await gate(post("/auth/admin-login", { csrf: foreign, password }), env)).status, 403);
});
