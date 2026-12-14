// 관리자 「가게 저장 옮기기」: 브라우저 데이터를 지워 기기 ID를 잃은 테스터의 가게를 새 기기로 옮긴다.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { gate } from "../lib/invite-gate.ts";
import { memberHash, moveTycoonSave, findTycoonSavesByShop, tycoonApi } from "../lib/cafe-tycoon.mjs";

const origin = "https://pcbang.example.test";
const password = "local-test-admin-password-do-not-use";

function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  for (const f of ["0002_invitation_access", "0003_invite_form_tokens", "0004_invite_code_vault", "0022_legal_consents"]) {
    sqlite.exec(readFileSync(new URL(`../drizzle/${f}.sql`, import.meta.url), "utf8"));
  }
  const db = {
    prepare(sql) {
      // D1처럼 실행할 때 컴파일한다 (같은 batch 안에서 앞서 만든 표를 쓰는 문장이 있으므로)
      const st = () => sqlite.prepare(sql);
      const bound = (...values) => ({
        async first() { return st().get(...values) ?? null; },
        async all() { return { results: st().all(...values) }; },
        async run() {
          const info = st().run(...values);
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

async function addSave(sqlite, db, member, shop, owner, level, updatedAt) {
  await findTycoonSavesByShop(db, "준비"); // 테이블 지연 생성
  const id = await memberHash(member);
  sqlite.prepare(`INSERT INTO cafe_tycoon_saves (member_id, shop_name, owner_name, level, day, state_json, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)`).run(id, shop, owner, level, level * 3, JSON.stringify({ shop, level }), updatedAt);
  return id;
}

const OLD = "11111111-1111-4111-8111-111111111111"; // 지워진 옛 기기
const NEW = "22222222-2222-4222-8222-222222222222"; // 테스터의 새 기기

test("moveTycoonSave: 옛 저장을 새 기기 ID로 옮기고 임시 저장은 지운다", async () => {
  const { sqlite, db } = makeDb();
  const oldId = await addSave(sqlite, db, OLD, "데롱데롱", "사장A", 14, 1000);
  const newId = await addSave(sqlite, db, NEW, "복구1208", "사장A", 1, 2000);

  assert.deepEqual(await moveTycoonSave(db, oldId, oldId), { error: "same" });
  assert.deepEqual(await moveTycoonSave(db, "x", newId), { error: "id" });
  assert.deepEqual(await moveTycoonSave(db, "f".repeat(64), newId), { error: "missing" });

  assert.deepEqual(await moveTycoonSave(db, oldId, newId, 5000), { ok: true });
  const rows = sqlite.prepare("SELECT member_id, shop_name, level, updated_at FROM cafe_tycoon_saves").all();
  assert.equal(rows.length, 1);
  assert.equal(rows[0].member_id, newId);
  assert.equal(rows[0].shop_name, "데롱데롱");
  assert.equal(rows[0].level, 14);
  assert.equal(rows[0].updated_at, 5000, "새 기기 화면에 「그 가게 불러오기」가 뜨도록 저장 시각을 올린다");

  // 새 기기가 불러오기를 하면 옛 가게가 온다
  const res = await tycoonApi(new Request(origin + "/api/tycoon", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "load", member: NEW }),
  }), db);
  const body = await res.json();
  assert.equal(body.save.shop_name, "데롱데롱");
});

test("관리자 화면: 이름으로 찾고, 확인 체크 후에만 옮긴다. 관리자만 가능", async () => {
  const { sqlite, db } = makeDb();
  const env = { DB: db, NEON_ADMIN_PASSWORD: password, NEON_INVITE_VAULT_KEY: "7d".repeat(32) };
  const oldId = await addSave(sqlite, db, OLD, "데롱데롱", "사장A", 14, 1000);
  const newId = await addSave(sqlite, db, NEW, "복구1208", "사장A", 1, 2000);

  const get = (path, c) => new Request(origin + path, { headers: c ? { Cookie: c } : {} });
  const csrfOf = async (path, c) => {
    const res = await gate(get(path, c), env);
    assert.equal(res.status, 200);
    const html = await res.text();
    return { html, csrf: html.match(/name="csrf" value="([a-f0-9]{64})"/)?.[1] };
  };
  const submit = (path, values, c, csrf) => new Request(origin + path, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", ...(c ? { Cookie: c } : {}) },
    body: new URLSearchParams({ csrf, ...values }).toString(),
  });

  // 로그인 안 한 사람은 옮길 수 없다
  const anon = await csrfOf("/admin/login");
  const denied = await gate(submit("/auth/admin-save-move", { from: oldId, to: newId, confirm: "yes" }, null, anon.csrf), env);
  assert.notEqual(denied.status, 303);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM cafe_tycoon_saves").get().n, 2);

  const login = await gate(submit("/auth/admin-login", { password }, null, (await csrfOf("/admin/login")).csrf), env);
  const admin = login.headers.get("Set-Cookie").split(";")[0];

  // 검색: GET 양식에는 보안 토큰을 넣지 않는다 (주소에 남지 않게)
  const search = await csrfOf("/admin?moveFrom=" + encodeURIComponent("데롱데롱") + "&moveTo=" + encodeURIComponent("복구1208"), admin);
  assert.match(search.html, /<form method="get" action="\/admin#save-move">(?!<input type="hidden" name="csrf")/);
  assert.match(search.html, /사장A/);
  assert.match(search.html, new RegExp(`name="from" value="${oldId}"`));
  assert.match(search.html, new RegExp(`name="to" value="${newId}"`));

  // 확인 체크 없으면 거절
  const noConfirm = await gate(submit("/auth/admin-save-move", { from: oldId, to: newId }, admin, search.csrf), env);
  assert.equal(noConfirm.headers.get("Location"), "/admin?moveMsg=confirm#save-move");
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM cafe_tycoon_saves").get().n, 2);

  const again = await csrfOf("/admin?tab=save", admin);
  const moved = await gate(submit("/auth/admin-save-move", { from: oldId, to: newId, confirm: "yes" }, admin, again.csrf), env);
  assert.equal(moved.headers.get("Location"), "/admin?moveMsg=moved#save-move");
  const row = sqlite.prepare("SELECT member_id, shop_name FROM cafe_tycoon_saves").all();
  assert.deepEqual(row.map((r) => [r.member_id, r.shop_name]), [[newId, "데롱데롱"]]);

  // 관리자 작업 기록: 옮긴 것만 한 줄 (거절된 시도는 남지 않는다), 화면에 보인다
  const log = sqlite.prepare("SELECT action, member_id, from_id, shop_name, owner_name, detail FROM cafe_admin_actions").all();
  assert.equal(log.length, 1);
  assert.deepEqual([log[0].action, log[0].member_id, log[0].from_id, log[0].shop_name], ["move", newId, oldId, "데롱데롱"]);
  assert.match(log[0].detail, /레벨 14 · 42일차.*「복구1208」 사장A · 레벨 1 · 3일차/);
  const after = await csrfOf("/admin?tab=save", admin);
  assert.match(after.html, /<section id="admin-actions">[\s\S]*저장 옮기기<\/td>[\s\S]*데롱데롱 · 사장A/);
  assert.match(after.html, new RegExp(`${oldId.slice(0, 8)} → ${newId.slice(0, 8)}`));
  assert.ok(!after.html.includes(oldId), "기록 표에는 기기 해시 전체를 싣지 않는다");
});
