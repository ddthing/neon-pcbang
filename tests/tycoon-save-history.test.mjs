// 세이브 이력·유저 한 명 되돌리기 (2026-12-09): 버그로 망가진 유저 저장을 터미널 없이 관리자 화면에서 되돌린다.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { gate } from "../lib/invite-gate.ts";
import {
  SAVE_HISTORY, memberHash, upsertTycoonSave, listTycoonSaveHistory, restoreTycoonSave,
  resetTycoonSave, moveTycoonSave, searchTycoonSaves, tycoonApi, listAdminActions, ADMIN_ACTIONS,
} from "../lib/cafe-tycoon.mjs";

const origin = "https://pcbang.example.test";
const password = "local-test-admin-password-do-not-use";
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

function makeDb({ gateTables = false } = {}) {
  const sqlite = new DatabaseSync(":memory:");
  if (gateTables) {
    for (const f of ["0002_invitation_access", "0003_invite_form_tokens", "0004_invite_code_vault", "0022_legal_consents"]) {
      sqlite.exec(read(`drizzle/${f}.sql`));
    }
  }
  const db = {
    prepare(sql) {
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

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const T0 = Date.UTC(2026, 11, 1, 3, 0, 0); // 12-01 12:00 KST

function payload(level, gold, day) {
  return {
    shopName: "길모퉁이 PC방 테스트점", ownerName: "길부", avatar: "000000",
    level, gold, hearts: 100, day, season: "autumn", reputation: 4, totalEarned: day * 1000,
    stateJson: JSON.stringify({ version: 3, level, gold, day, totalEarned: day * 1000 }),
  };
}
// 랭킹 시간 제한(clampRankProgress)을 피하려고 일차는 그대로 두고 골드·레벨만 바꾼다
const save = (db, id, at, level, gold, day = 10) => upsertTycoonSave(db, id, payload(level, gold, day), at, { prev: null });

test("이력: 덮어쓰기 직전 행을 1시간에 한 번 남긴다", async () => {
  const { sqlite, db } = makeDb();
  const id = await memberHash("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");
  await save(db, id, T0, 10, 100);
  assert.equal((await listTycoonSaveHistory(db, id)).length, 0, "첫 저장은 덮어쓸 행이 없다");
  await save(db, id, T0 + MIN, 11, 200);
  let hist = await listTycoonSaveHistory(db, id);
  assert.equal(hist.length, 1);
  assert.equal(hist[0].gold, 100, "덮어쓰기 직전(첫 저장) 값이 남는다");
  assert.equal(hist[0].saved_at, T0);
  await save(db, id, T0 + 10 * MIN, 12, 300);
  assert.equal((await listTycoonSaveHistory(db, id)).length, 1, "1시간 안에는 더 남기지 않는다");
  await save(db, id, T0 + MIN + SAVE_HISTORY.everyMs + 1, 13, 400);
  hist = await listTycoonSaveHistory(db, id);
  assert.equal(hist.length, 2);
  assert.equal(hist[0].gold, 300, "최근 순");
  assert.equal(sqlite.prepare("SELECT gold FROM cafe_tycoon_saves WHERE member_id = ?").get(id).gold, 400);
});

test("이력 정리: 24시간 안은 전부, 7일까지는 한국 날짜당 1개, 그 뒤는 지운다", async () => {
  const { sqlite, db } = makeDb();
  const id = await memberHash("bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb");
  const end = T0 + 10 * DAY;
  for (let at = T0; at <= end; at += 31 * MIN) await save(db, id, at, 10, at % 1000);
  const rows = sqlite.prepare("SELECT taken_at FROM cafe_tycoon_save_history WHERE member_id = ? ORDER BY taken_at").all(id);
  const last = rows.at(-1).taken_at;
  assert.ok(rows.every((r) => r.taken_at >= last - SAVE_HISTORY.keepMs), "7일 넘은 이력은 없다");
  const recent = rows.filter((r) => r.taken_at >= last - SAVE_HISTORY.recentMs);
  assert.ok(recent.length >= 22 && recent.length <= 26, `최근 24시간은 1시간 단위로 남는다 (${recent.length})`);
  const older = rows.filter((r) => r.taken_at < last - SAVE_HISTORY.recentMs);
  const days = older.map((r) => Math.floor((r.taken_at + 9 * HOUR) / DAY));
  assert.equal(new Set(days).size, days.length, "24시간 넘은 이력은 하루 1개");
  assert.ok(rows.length <= 48 + 8, `유저당 이력 수가 묶여 있다 (${rows.length})`);
});

test("되돌리기: 고른 시점으로 돌리고, 저장 시각을 올려 망가진 기기의 덮어쓰기를 막는다", async () => {
  const { sqlite, db } = makeDb();
  const member = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
  const id = await memberHash(member);
  await save(db, id, T0, 52, 60, 40);
  await save(db, id, T0 + HOUR, 55, -5007, 40); // 버그로 망가진 저장 → 직전(골드 60)이 이력에 남는다
  const good = (await listTycoonSaveHistory(db, id)).find((h) => h.gold === 60);
  assert.ok(good);

  assert.deepEqual(await restoreTycoonSave(db, id, "x"), { error: "id" });
  assert.deepEqual(await restoreTycoonSave(db, "zz", good.id), { error: "id" });
  const other = await memberHash("dddddddd-dddd-4ddd-8ddd-dddddddddddd");
  assert.deepEqual(await restoreTycoonSave(db, other, good.id), { error: "missing" }, "다른 유저 이력으로는 못 돌린다");

  const now = T0 + 2 * HOUR;
  assert.deepEqual(await restoreTycoonSave(db, id, good.id, now), { ok: true });
  const row = sqlite.prepare("SELECT level, gold, day, updated_at, state_json FROM cafe_tycoon_saves WHERE member_id = ?").get(id);
  assert.equal(row.level, 52);
  assert.equal(row.gold, 60);
  assert.equal(row.updated_at, now, "유저 화면에 「불러오기」가 뜨도록 저장 시각을 지금으로");
  assert.equal(JSON.parse(row.state_json).gold, 60);

  const hist = await listTycoonSaveHistory(db, id);
  assert.equal(hist[0].reason, "restore");
  assert.equal(hist[0].gold, -5007, "되돌리기 직전 상태도 남아 다시 되돌릴 수 있다");

  // 관리자 작업 기록: 성공한 되돌리기만 한 줄, 무엇에서 무엇으로 돌렸는지
  const log = await listAdminActions(db);
  assert.equal(log.length, 1);
  assert.deepEqual([log[0].action, log[0].member_id, log[0].from_id, log[0].at], ["restore", id, "", now]);
  assert.match(log[0].detail, /^레벨 55 · 골드 -5,007 · \d+일차 → 레벨 52 · 골드 60 · \d+일차 \(\d\d\/\d\d \d\d:\d\d 저장분\)$/);

  // 망가진 저장을 들고 있는 기기가 옛 baseAt 으로 다시 올리면 거절된다
  const res = await tycoonApi(new Request(origin + "/api/tycoon", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "save", member, baseAt: T0 + HOUR, ...payload(55, -5007, 40) }),
  }), db, now + MIN);
  assert.equal(res.status, 409);
  assert.equal((await res.json()).error, "stale");
  assert.equal(sqlite.prepare("SELECT gold FROM cafe_tycoon_saves WHERE member_id = ?").get(id).gold, 60);
});

test("되돌리기: 초기화로 지워진 저장은 이력도 함께 지워진다(개인정보 삭제), 저장 옮기기는 이력도 옮긴다", async () => {
  const { sqlite, db } = makeDb();
  const a = await memberHash("eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee");
  const b = await memberHash("ffffffff-ffff-4fff-8fff-ffffffffffff");
  await save(db, a, T0, 10, 100);
  await save(db, a, T0 + MIN, 11, 200);
  await save(db, b, T0, 1, 500);
  await save(db, b, T0 + MIN, 1, 400);
  assert.equal((await listTycoonSaveHistory(db, b)).length, 1);

  assert.deepEqual(await moveTycoonSave(db, a, b, T0 + 2 * MIN), { ok: true });
  const moved = await listTycoonSaveHistory(db, b);
  assert.deepEqual(moved.map((h) => h.gold), [100], "옛 가게 이력이 새 기기로 오고 임시 가게 이력은 버린다");
  assert.equal((await listTycoonSaveHistory(db, a)).length, 0);

  await resetTycoonSave(db, b);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM cafe_tycoon_save_history").get().n, 0);
  // 작업 기록은 시각·종류만 남기고 그 유저를 가리키는 값은 비운다
  assert.deepEqual(sqlite.prepare("SELECT at, action, member_id, from_id, shop_name, owner_name, detail FROM cafe_admin_actions").all()
    .map((r) => ({ ...r })), [{ at: T0 + 2 * MIN, action: "move", member_id: "", from_id: "", shop_name: "", owner_name: "", detail: "" }]);
});

test("관리자 작업 기록: 보관 기간이 지난 줄은 다음 기록 때 지운다, 마이그레이션 0026 과 런타임 표가 같다", async () => {
  const { sqlite, db } = makeDb();
  const a = await memberHash("abababab-abab-4bab-8bab-abababababab");
  await save(db, a, T0, 3, 100);
  await save(db, a, T0 + MIN, 4, 200);
  const snap = (await listTycoonSaveHistory(db, a))[0];
  sqlite.prepare(`INSERT INTO cafe_admin_actions (at, action, member_id, from_id, shop_name, owner_name, detail)
    VALUES (?, 'move', ?, '', '옛', '옛', ''), (?, 'move', ?, '', '최근', '최근', '')`)
    .run(T0 - ADMIN_ACTIONS.keepMs - HOUR, a, T0 - ADMIN_ACTIONS.keepMs + 2 * HOUR, a);
  assert.deepEqual(await restoreTycoonSave(db, a, snap.id, T0 + HOUR), { ok: true });
  assert.deepEqual((await listAdminActions(db)).map((r) => r.action + ":" + r.shop_name), ["restore:길모퉁이 PC방 테스트점", "move:최근"]);

  const fromMigration = new DatabaseSync(":memory:");
  fromMigration.exec(read("drizzle/0026_admin_actions.sql"));
  const cols = (s) => s.prepare("PRAGMA table_info(cafe_admin_actions)").all().map((c) => `${c.name}:${c.type}:${c.notnull}`);
  assert.deepEqual(cols(sqlite), cols(fromMigration));
  const idx = (s) => s.prepare("PRAGMA index_list(cafe_admin_actions)").all().map((i) => i.name);
  assert.deepEqual(idx(sqlite), idx(fromMigration));
});

test("관리자 검색: 가게 이름 일부·사장 이름으로 찾고, LIKE 특수문자는 글자 그대로", async () => {
  const { db } = makeDb();
  const id = await memberHash("12121212-1212-4212-8212-121212121212");
  await save(db, id, T0, 10, 100);
  assert.equal((await searchTycoonSaves(db, "테스트")).length, 1);
  assert.equal((await searchTycoonSaves(db, "길부")).length, 1);
  assert.equal((await searchTycoonSaves(db, "%")).length, 0);
  assert.equal((await searchTycoonSaves(db, "")).length, 0);
});

test("관리자 화면 「세이브 되돌리기」: 검색 → 이력 → 확인 체크 후에만 되돌린다. 관리자만 가능", async () => {
  const { sqlite, db } = makeDb({ gateTables: true });
  const env = { DB: db, NEON_ADMIN_PASSWORD: password, NEON_INVITE_VAULT_KEY: "7d".repeat(32) };
  const id = await memberHash("34343434-3434-4434-8434-343434343434");
  const t = Date.now() - 2 * HOUR;
  await save(db, id, t, 52, 60, 40);
  await save(db, id, t + HOUR, 55, -5007, 40);
  const snap = (await listTycoonSaveHistory(db, id))[0];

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

  const anon = await csrfOf("/admin/login");
  const denied = await gate(submit("/auth/admin-save-restore", { member: id, snap: String(snap.id), confirm: "yes" }, null, anon.csrf), env);
  assert.notEqual(denied.status, 303);
  assert.equal(sqlite.prepare("SELECT gold FROM cafe_tycoon_saves").get().gold, -5007);

  const login = await gate(submit("/auth/admin-login", { password }, null, (await csrfOf("/admin/login")).csrf), env);
  const admin = login.headers.get("Set-Cookie").split(";")[0];

  const page = await csrfOf("/admin?restoreQ=" + encodeURIComponent("테스트점"), admin);
  assert.match(page.html, /<section id="save-restore">/);
  assert.match(page.html, /<form method="get" action="\/admin#save-restore">(?!<input type="hidden" name="csrf")/);
  assert.match(page.html, /골드 -5,007/);
  assert.match(page.html, new RegExp(`name="snap" value="${snap.id}"`));

  const noConfirm = await gate(submit("/auth/admin-save-restore", { member: id, snap: String(snap.id), q: "테스트점" }, admin, page.csrf), env);
  assert.equal(noConfirm.headers.get("Location"), `/admin?restoreMsg=confirm&restoreQ=${encodeURIComponent("테스트점")}&restoreMember=${id}#save-restore`);
  assert.equal(sqlite.prepare("SELECT gold FROM cafe_tycoon_saves").get().gold, -5007);

  const again = await csrfOf("/admin?tab=save", admin);
  const done = await gate(submit("/auth/admin-save-restore", { member: id, snap: String(snap.id), q: "테스트점", confirm: "yes" }, admin, again.csrf), env);
  assert.match(done.headers.get("Location"), /restoreMsg=restored/);
  assert.equal(sqlite.prepare("SELECT gold FROM cafe_tycoon_saves").get().gold, 60);

  const after = await csrfOf(done.headers.get("Location").replace(/#.*/, ""), admin);
  assert.match(after.html, /되돌렸어요/);
  assert.match(after.html, /되돌리기 직전/);
});

test("마이그레이션 0024 와 런타임 표 생성이 같은 열을 만든다", async () => {
  const fromMigration = new DatabaseSync(":memory:");
  fromMigration.exec(read("drizzle/0024_tycoon_save_history.sql"));
  const { sqlite, db } = makeDb();
  await searchTycoonSaves(db, "준비"); // 런타임 표 생성
  const cols = (s) => s.prepare("PRAGMA table_info(cafe_tycoon_save_history)").all().map((c) => `${c.name}:${c.type}:${c.notnull}`);
  assert.deepEqual(cols(sqlite), cols(fromMigration));
});

test("운영 배포는 마이그레이션 직전에 DB 북마크를 남긴다", () => {
  const yml = read(".github/workflows/deploy.yml");
  const mark = yml.indexOf("wrangler d1 time-travel info neon-pcbang");
  const migrate = yml.indexOf("wrangler d1 migrations apply");
  assert.ok(mark > 0 && mark < migrate, "북마크 기록이 마이그레이션보다 먼저");
  assert.match(yml, /GITHUB_STEP_SUMMARY/);
  assert.ok(read("docs/rollback-runbook.md").includes("time-travel restore"));
});

test("되돌린 가게: 아직 안 불러온 기기는 「이 기기 걸로 계속」(force)도 거절, 불러온 뒤엔 저장된다", async () => {
  const { sqlite, db } = makeDb();
  const member = "56565656-5656-4656-8656-565656565656";
  const id = await memberHash(member);
  await save(db, id, T0, 52, 60, 40);
  await save(db, id, T0 + HOUR, 55, -5007, 40);
  const good = (await listTycoonSaveHistory(db, id)).find((h) => h.gold === 60);
  const restoredAt = T0 + 2 * HOUR;
  await restoreTycoonSave(db, id, good.id, restoredAt);

  const post = async (body, at) => {
    const res = await tycoonApi(new Request(origin + "/api/tycoon", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ member, ...body }),
    }), db, at);
    return { status: res.status, body: await res.json() };
  };
  const gold = () => sqlite.prepare("SELECT gold FROM cafe_tycoon_saves WHERE member_id = ?").get(id).gold;

  const load = await post({ action: "load" }, restoredAt + MIN);
  assert.equal(load.body.restoredAt, restoredAt, "불러오기 응답이 되돌린 시각을 알려 준다(화면이 버튼을 숨긴다)");
  assert.equal((await post({ action: "peek" }, restoredAt + MIN)).body.restoredAt, restoredAt);

  for (const extra of [{ baseAt: T0 + HOUR, force: true }, { force: true }, { baseAt: null, force: true }]) {
    const r = await post({ action: "save", ...payload(55, -5007, 40), ...extra }, restoredAt + 2 * MIN);
    assert.equal(r.status, 409, JSON.stringify(extra));
    assert.equal(r.body.error, "stale");
    assert.equal(r.body.restored, true);
  }
  assert.equal(gold(), 60, "망가진 기기가 덮어쓰지 못했다");

  // 불러온 기기는 baseAt = 되돌린 시각 → 정상 저장
  const ok = await post({ action: "save", ...payload(52, 80, 40), baseAt: restoredAt }, restoredAt + 3 * MIN);
  assert.equal(ok.status, 200);
  assert.equal(gold(), 80);

  // 플래그는 저장 테이블 열에 있다. 되돌린 저장을 불러온 기기가 그 위에 저장하면 「확인됨」(음수)으로 바뀐다 (12-11)
  assert.equal(sqlite.prepare("SELECT restored_at FROM cafe_tycoon_saves WHERE member_id = ?").get(id).restored_at, -restoredAt);
  assert.equal((await post({ action: "peek" }, restoredAt + 4 * MIN)).body.restoredAt, null, "확인된 뒤에는 화면에 되돌림을 더 알리지 않는다");
  // 확인 뒤에도 되돌리기 전 저장을 든 기기(baseAt 이 되돌린 시각보다 이름)는 force 여도 계속 거절
  const late = await post({ action: "save", ...payload(55, -5007, 40), baseAt: T0 + HOUR, force: true }, restoredAt + 5 * MIN);
  assert.equal(late.status, 409);
  assert.equal(late.body.restored, true);
  assert.equal(gold(), 80);
  // 폐업 뒤 새 매장(baseAt 없음 + force)은 이제 저장된다 — 예전엔 한 번 되돌린 가게는 영영 409 였다
  const fresh = await post({ action: "save", ...payload(1, 500, 1), force: true, newShop: true }, restoredAt + 6 * MIN);
  assert.equal(fresh.status, 200);
  assert.equal(gold(), 500);
  // 다시 되돌리면 플래그 시각이 새로 바뀐다
  const again = (await listTycoonSaveHistory(db, id))[0];
  await restoreTycoonSave(db, id, again.id, restoredAt + HOUR);
  assert.equal(sqlite.prepare("SELECT restored_at FROM cafe_tycoon_saves WHERE member_id = ?").get(id).restored_at, restoredAt + HOUR);
});

test("화면: 운영자가 되돌린 가게면 칩에서 「이 기기 걸로 계속」을 숨긴다", () => {
  const src = read("public/tycoon-v2.js");
  assert.match(src, /if \(cloudRestored\) chip\.append\(text, load\);\s*else chip\.append\(text, load, keep\);/);
  assert.match(src, /markCloudNewer\(data\?\.restored === true\)/, "저장 거절(stale·restored)에서 되돌림 모드로");
  assert.match(src, /decision === "newer"\) noteNewerCloudSave\(data\.save, data\.restoredAt\)/, "불러오기 응답에서 되돌림 모드로");
  assert.match(src, /if \(restoredSince\(r\.data\.restoredAt\)\) \{ markCloudNewer\(true\); return; \}/, "탭 복귀 확인(peek)에서도");
  // 되돌린 저장은 「내가 보낸 저장」 판정보다 먼저 본다 (지문이 같아도 조용히 넘기지 않는다)
  assert.match(src, /if \(!restoredSince\(restoredAt\) && isOwnSave\(/);
  assert.match(src, /markCloudNewer\(restoredSince\(restoredAt\)\);\s*\}/);
});

test("마이그레이션 0025: 저장 테이블에 restored_at 플래그 열 (기본 0), 런타임 보정과 같다", async () => {
  const { sqlite, db } = makeDb();
  sqlite.exec(`CREATE TABLE cafe_tycoon_saves (member_id TEXT PRIMARY KEY NOT NULL, shop_name TEXT NOT NULL, owner_name TEXT NOT NULL,
    avatar TEXT NOT NULL DEFAULT '000000', level INTEGER NOT NULL DEFAULT 1, gold INTEGER NOT NULL DEFAULT 500, hearts INTEGER NOT NULL DEFAULT 30,
    day INTEGER NOT NULL DEFAULT 1, season TEXT NOT NULL DEFAULT 'spring', reputation REAL NOT NULL DEFAULT 3.0, total_earned INTEGER NOT NULL DEFAULT 0,
    state_json TEXT NOT NULL, updated_at INTEGER NOT NULL)`);
  sqlite.exec(`INSERT INTO cafe_tycoon_saves (member_id, shop_name, owner_name, state_json, updated_at) VALUES ('m', 's', 'o', '{}', 1)`);
  await searchTycoonSaves(db, "준비"); // 런타임 보정이 열을 붙인다
  const fromMigration = new DatabaseSync(":memory:");
  fromMigration.exec("CREATE TABLE cafe_tycoon_saves (member_id TEXT PRIMARY KEY)");
  fromMigration.exec(read("drizzle/0025_tycoon_restored_flag.sql"));
  const col = (s) => s.prepare("PRAGMA table_info(cafe_tycoon_saves)").all().find((c) => c.name === "restored_at");
  assert.deepEqual([col(sqlite).type, col(sqlite).notnull, col(sqlite).dflt_value], [col(fromMigration).type, col(fromMigration).notnull, col(fromMigration).dflt_value]);
  assert.equal(sqlite.prepare("SELECT restored_at FROM cafe_tycoon_saves").get().restored_at, 0);
});

test("시즌 기준점: 일차가 그대로면 매출이 잠깐 줄어도 지키고, 새 매장(일차 줄어듦)일 때만 0으로 (12-19)", async () => {
  const { sqlite, db } = makeDb();
  const id = "season-base-keep";
  const p = (day, te) => ({ ...payload(5, 100, day), totalEarned: te, stateJson: JSON.stringify({ version: 3, level: 5, gold: 100, day, totalEarned: te }) });
  await upsertTycoonSave(db, id, p(10, 10_000), T0, { prev: null });
  sqlite.prepare("UPDATE cafe_tycoon_saves SET season_base = 8000 WHERE member_id = ?").run(id);
  await upsertTycoonSave(db, id, p(10, 7_000), T0 + MIN, { prev: null });
  const base = () => sqlite.prepare("SELECT season_base FROM cafe_tycoon_saves WHERE member_id = ?").get(id).season_base;
  assert.equal(base(), 8000, "가게를 옮기다 매출이 잠깐 줄어도 시즌 기준점은 그대로");
  await upsertTycoonSave(db, id, p(1, 100), T0 + 2 * MIN, { prev: null });
  assert.equal(base(), 0, "새 매장은 0부터");
});

test("12-19 시즌 기준점 복구 마이그레이션: 여러 가게 저장에서 0이 된 기준점만 12월 첫 이력 매출로", () => {
  const { sqlite } = makeDb();
  const files = readdirSync(new URL("../drizzle/", import.meta.url)).filter((f) => /^\d{4}_.*\.sql$/.test(f)).sort();
  for (const f of files.filter((f) => Number(f.slice(0, 4)) < 28)) sqlite.exec(read(`drizzle/${f}`));
  const cols = sqlite.prepare("PRAGMA table_info(cafe_tycoon_saves)").all().map((c) => c.name);
  assert.ok(cols.includes("season_base") && cols.includes("first_saved_at"), "표 모양")
  const DEC1 = 1796050800000;
  const ins = sqlite.prepare(`INSERT INTO cafe_tycoon_saves (member_id, shop_name, owner_name, avatar, level, gold, hearts, day, season, reputation,
    total_earned, state_json, updated_at, save_version, equipped_title, season_key, season_base, first_saved_at)
    VALUES (?, 's', 'o', '000000', 5, 0, 0, ?, 'spring', 3, ?, ?, 0, 3, '', '2026-12', ?, ?)`);
  const hist = sqlite.prepare(`INSERT INTO cafe_tycoon_save_history (member_id, taken_at, reason, shop_name, owner_name, avatar, level, gold, hearts, day, season,
    reputation, total_earned, state_json, saved_at, save_version, equipped_title, first_saved_at)
    VALUES (?, ?, 'auto', 's', 'o', '000000', 5, 0, 0, ?, 'spring', 3, ?, '{}', 0, 3, '', 0)`);
  ins.run("hit", 4, 160_000, '{"activeBranch":"b1","day":140}', 0, 1); // 랭킹 열은 버그로 깎여 있다 (일차 4, 16만 G)
  hist.run("hit", DEC1 + 11 * DAY, 130, 3_000_000);
  hist.run("hit", DEC1 + 15 * DAY, 135, 160_000); // 깎였던 때 이력은 쓰지 않는다
  sqlite.prepare("UPDATE cafe_tycoon_save_history SET shop_name = 'ENDZONE 2호점' WHERE member_id = 'hit'").run();
  ins.run("other", 4, 160_000, '{"activeBranch":"b1","day":140}', 0, 1); // 같은 버그를 겪은 다른 사람: 이번엔 건드리지 않음
  hist.run("other", DEC1 + 11 * DAY, 130, 3_000_000);
  ins.run("solo", 140, 3_800_000, "{}", 0, 1); // 가게 하나: 건드리지 않음
  hist.run("solo", DEC1 + 11 * DAY, 130, 3_000_000);
  ins.run("restarted", 5, 2_000, '{"activeBranch":"b1","day":5}', 0, 1); // 그 뒤 새 매장: 건드리지 않음
  hist.run("restarted", DEC1 + 11 * DAY, 130, 3_000_000);
  ins.run("newcomer", 40, 90_000, '{"activeBranch":"b1","day":40}', 0, DEC1 + DAY); // 12월에 처음 온 가게: 0이 맞다
  sqlite.exec(read("drizzle/0028_rank_repair_1219.sql"));
  const base = (id) => sqlite.prepare("SELECT season_base FROM cafe_tycoon_saves WHERE member_id = ?").get(id).season_base;
  assert.equal(base("hit"), 3_000_000);
  assert.equal(base("solo"), 0);
  assert.equal(base("restarted"), 0);
  assert.equal(base("newcomer"), 0);
  assert.equal(base("other"), 0, "1위 한 명만");
});

test("12-19 즉시 복구: 깎인 랭킹 매출과 일차를 이력의 값으로, 저장 본문의 진짜 합을 넘지 않게", () => {
  const { sqlite } = makeDb();
  const files = readdirSync(new URL("../drizzle/", import.meta.url)).filter((f) => /^\d{4}_.*\.sql$/.test(f)).sort();
  for (const f of files.filter((f) => Number(f.slice(0, 4)) < 28)) sqlite.exec(read(`drizzle/${f}`));
  const DEC1 = 1796050800000;
  const ins = sqlite.prepare(`INSERT INTO cafe_tycoon_saves (member_id, shop_name, owner_name, avatar, level, gold, hearts, day, season, reputation,
    total_earned, state_json, updated_at, save_version, equipped_title, season_key, season_base, first_saved_at)
    VALUES (?, 's', 'o', '000000', 5, 0, 0, ?, 'spring', 3, ?, ?, 0, 3, '', '2026-12', ?, 1)`);
  const hist = sqlite.prepare(`INSERT INTO cafe_tycoon_save_history (member_id, taken_at, reason, shop_name, owner_name, avatar, level, gold, hearts, day, season,
    reputation, total_earned, state_json, saved_at, save_version, equipped_title, first_saved_at)
    VALUES (?, ?, 'auto', 's', 'o', '000000', 5, 0, 0, ?, 'spring', 3, ?, '{}', 0, 3, '', 0)`);
  const state = (day, te, branches, closed = 0, name = "남의 가게") => JSON.stringify({ day, totalEarned: te, activeBranch: "b1", branches: branches.map((v, i) => ({ id: `b${i + 2}`, shop: { totalEarned: v, shopName: `${name} ${i + 2}호점` } })), meta: { closedEarned: closed } });
  // 문의 재현: 진짜 합 2,290,000 (1호점 1,800,000 + 2호점 490,000), 이력엔 깎이기 전 2,290,000 / 130일, 랭킹 열은 160,000 / 4일
  ins.run("hit", 4, 160_000, state(130, 1_800_000, [490_000], 0, "ENDZONE"), 2_200_000); // 1호점으로 옮겨 지금 이름엔 2호점이 없다
  hist.run("hit", DEC1 + 15 * DAY, 125, 2_200_000);
  hist.run("hit", DEC1 + 17 * DAY, 130, 2_290_000);
  hist.run("hit", DEC1 + 18 * DAY, 4, 160_000);
  // 같은 버그를 겪은 다른 사람은 이번 복구 대상이 아니다
  ins.run("other", 4, 100_000, state(90, 500_000, [100_000]), 0);
  hist.run("other", DEC1 + 17 * DAY, 90, 600_000);
  // 그 뒤 새 매장(저장 본문 일차가 작다): 옛 이력으로 올리지 않는다
  ins.run("restarted", 3, 2_000, state(3, 2_000, [500]), 0);
  hist.run("restarted", DEC1 + 17 * DAY, 130, 2_290_000);
  // 가게 하나 저장은 건드리지 않는다
  ins.run("solo", 4, 160_000, JSON.stringify({ day: 130, totalEarned: 2_290_000 }), 0);
  hist.run("solo", DEC1 + 17 * DAY, 130, 2_290_000);
  sqlite.exec(read("drizzle/0028_rank_repair_1219.sql"));
  const row = (id) => ({ ...sqlite.prepare("SELECT day, total_earned AS te, total_earned - season_base AS season FROM cafe_tycoon_saves WHERE member_id = ?").get(id) });
  assert.deepEqual(row("hit"), { day: 130, te: 2_290_000, season: 90_000 }, "랭킹, 일차, 시즌 매출이 깎이기 전으로");
  assert.deepEqual([row("other").day, row("other").te], [4, 100_000], "1위 한 명만");
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE name = '_rank_repair_1219_target'").get().n, 0, "임시 표는 지운다");
  assert.deepEqual([row("restarted").day, row("restarted").te], [3, 2_000]);
  assert.deepEqual([row("solo").day, row("solo").te], [4, 160_000]);
});

test("12-19 즉시 복구: 진짜 합을 넘지 않게, 같은 이름이 둘이면 아무도 건드리지 않음", () => {
  const setup = (names) => {
    const { sqlite } = makeDb();
    const files = readdirSync(new URL("../drizzle/", import.meta.url)).filter((f) => /^\d{4}_.*\.sql$/.test(f)).sort();
    for (const f of files.filter((f) => Number(f.slice(0, 4)) < 28)) sqlite.exec(read(`drizzle/${f}`));
    const ins = sqlite.prepare(`INSERT INTO cafe_tycoon_saves (member_id, shop_name, owner_name, avatar, level, gold, hearts, day, season, reputation,
      total_earned, state_json, updated_at, save_version, equipped_title, season_key, season_base, first_saved_at)
      VALUES (?, ?, 'o', '000000', 5, 0, 0, 4, 'spring', 3, 100_000, ?, 0, 3, '', '2026-12', 0, 1)`);
    const hist = sqlite.prepare(`INSERT INTO cafe_tycoon_save_history (member_id, taken_at, reason, shop_name, owner_name, avatar, level, gold, hearts, day, season,
      reputation, total_earned, state_json, saved_at, save_version, equipped_title, first_saved_at)
      VALUES (?, 1796050800000 + 17 * 86400000, 'auto', 's', 'o', '000000', 5, 0, 0, 90, 'spring', 3, 900_000, '{}', 0, 3, '', 0)`);
    names.forEach((n, i) => {
      ins.run(`m${i}`, n, JSON.stringify({ day: 90, totalEarned: 500_000, activeBranch: "b1", branches: [{ id: "b2", shop: { totalEarned: 100_000 } }] }));
      hist.run(`m${i}`);
    });
    sqlite.exec(read("drizzle/0028_rank_repair_1219.sql"));
    return (id) => sqlite.prepare("SELECT total_earned AS te FROM cafe_tycoon_saves WHERE member_id = ?").get(id).te;
  };
  const one = setup(["ENDZONE 2호점"]);
  assert.equal(one("m0"), 600_000, "이력 90만이어도 저장 본문의 진짜 합 60만까지만");
  const two = setup(["ENDZONE 2호점", "ENDZONE 2호점"]);
  assert.deepEqual([two("m0"), two("m1")], [100_000, 100_000]);
});
