// 2026-12-11 전체 검수에서 나온 서버 쪽 문제의 회귀 테스트 (저장 경합·되돌리기·공신 명단·저장 옮기기·오락기 점수·기권·연결 코드 대입)
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

import {
  tycoonApi, memberHash, restoreTycoonSave, listTycoonSaveHistory, moveTycoonSave, resolveEarlyTester, useDeviceLink,
  applyLaunchReset, LAUNCH_AT, LINK, RATE_LIMITS, saveBlockedByRestore,
} from "../lib/cafe-tycoon.mjs";
import { arcadeLeaderboard, ARCADE_RULES } from "../lib/cafe-arcade.mjs";
import { pvpArena } from "../lib/cafe-pvp.mjs";
import { saveSig } from "../public/tycoon-save-sig.mjs";

/** D1 흉내 (실제 SQLite). hook 으로 특정 문장 직전에 멈춰 요청이 겹치는 순간을 만든다 */
function makeDb() {
  let hook = null;
  const sqlite = new DatabaseSync(":memory:");
  const db = {
    prepare(sql) {
      const st = sqlite.prepare(sql);
      const isSelect = /^\s*(?:SELECT|WITH)\b/i.test(sql);
      const bound = (...v) => ({
        _sql: sql, _isSelect: isSelect,
        async first() { if (hook) await hook(sql, "first"); return st.get(...v) ?? null; },
        async all() { if (hook) await hook(sql, "all"); return { results: st.all(...v) }; },
        async run() { if (hook) await hook(sql, "run"); const i = st.run(...v); return { success: true, meta: { changes: Number(i.changes) } }; },
      });
      return { ...bound(), bind: (...v) => bound(...v) };
    },
    async batch(list) {
      if (hook) await hook(list.map((s) => s._sql).join(";"), "batch");
      const h = hook; hook = null;
      const out = [];
      sqlite.exec("BEGIN");
      try {
        for (const s of list) out.push(s._isSelect ? await s.all() : await s.run());
        sqlite.exec("COMMIT");
      } catch (err) { sqlite.exec("ROLLBACK"); throw err; } finally { hook = h; }
      return out;
    },
  };
  for (const f of readdirSync(new URL("../drizzle/", import.meta.url)).filter((x) => /^\d{4}_.*\.sql$/.test(x)).sort()) {
    sqlite.exec(readFileSync(new URL(`../drizzle/${f}`, import.meta.url), "utf8"));
  }
  sqlite.exec("DELETE FROM cafe_tycoon_meta");
  return { sqlite, db, setHook: (h) => { hook = h; } };
}
const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const req = (body, ip = "1.2.3.4") => new Request("https://x.test/api/tycoon", {
  method: "POST", headers: { "content-type": "application/json", "CF-Connecting-IP": ip }, body: JSON.stringify(body),
});
const stateOf = (extra = {}) => JSON.stringify({ version: 3, level: 5, day: 3, totalEarned: 1000, ...extra });
const savePayload = (member, extra = {}, st = {}) => ({
  member, action: "save", shopName: "가게", ownerName: "사장", level: 5, gold: 100, hearts: 1, day: 3, totalEarned: 1000, stateJson: stateOf(st), ...extra,
});
const post = async (db, body, now, opts) => {
  const r = await tycoonApi(req(body), db, now, opts);
  return { status: r.status, body: await r.json() };
};
/** 저장 쓰기(batch) 직전에 멈췄다가 release() 로 풀어 준다 */
function holdSaveWrites(setHook) {
  const waiting = [];
  setHook(async (sql, kind) => {
    if (kind === "batch" && /INSERT INTO cafe_tycoon_saves \(\s*member_id, shop_name/.test(sql)) await new Promise((r) => waiting.push(r));
  });
  return { waiting, until: async (n) => { while (waiting.length < n) await new Promise((r) => setTimeout(r, 2)); } };
}

test("저장 경합: 두 기기가 같은 baseAt 으로 동시에 저장하면 먼저 쓴 쪽만 되고 나머지는 stale", async () => {
  const { sqlite, db, setHook } = makeDb();
  const M = uuid(1);
  const first = await post(db, savePayload(M, {}, { who: "init" }), 1_000_000);
  const baseAt = first.body.saved.updatedAt;
  const gate = holdSaveWrites(setHook);
  // 요청마다 해시 계산이 스레드풀에서 끝나 도착 순서가 매번 달라진다 → 하나씩 멈춰 세워 waiting 순서를 고정한다
  const pA = post(db, savePayload(M, { baseAt, gold: 111 }, { who: "A" }), 2_000_000);
  await gate.until(1);
  const pB = post(db, savePayload(M, { baseAt, gold: 222 }, { who: "B" }), 2_000_050);
  await gate.until(2); // 둘 다 「서버 저장 = baseAt」을 읽고 검사를 지났다
  setHook(null);
  gate.waiting[1](); const b = await pB; // B 가 먼저 쓴다
  gate.waiting[0](); const a = await pA;
  assert.equal(b.status, 200);
  assert.equal(a.status, 409, "늦게 쓴 쪽은 덮어쓰지 못한다");
  assert.equal(a.body.error, "stale");
  assert.equal(a.body.updatedAt, 2_000_050, "평소 충돌 응답과 같은 모양");
  assert.deepEqual({ ...sqlite.prepare("SELECT gold, updated_at FROM cafe_tycoon_saves").get() }, { gold: 222, updated_at: 2_000_050 });
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM cafe_tycoon_save_history").get().n, 1, "진 쪽은 이력도 남기지 않는다 (B 의 스냅샷 1개뿐)");
});

test("저장 경합: force(「이 기기 걸로 계속」)도 방금 들어온 다른 기기 저장은 덮지 않는다", async () => {
  const { sqlite, db, setHook } = makeDb();
  const M = uuid(2);
  const baseAt = (await post(db, savePayload(M), 1_000_000)).body.saved.updatedAt;
  const gate = holdSaveWrites(setHook);
  const pA = post(db, savePayload(M, { baseAt, gold: 111, force: true }, { who: "A" }), 2_000_000);
  await gate.until(1);
  setHook(null);
  assert.equal((await post(db, savePayload(M, { baseAt, gold: 222 }, { who: "B" }), 2_000_050)).status, 200);
  gate.waiting[0]();
  const a = await pA;
  assert.equal(a.status, 409);
  assert.equal(sqlite.prepare("SELECT gold FROM cafe_tycoon_saves").get().gold, 222);
});

test("저장 경합: 같은 기기의 저장 두 개가 겹친 것이면(서버 저장이 내 지문) 한 번 다시 써서 둘 다 성공", async () => {
  const { sqlite, db, setHook } = makeDb();
  const M = uuid(3);
  const baseAt = (await post(db, savePayload(M), 1_000_000)).body.saved.updatedAt;
  const one = savePayload(M, { baseAt, gold: 111 }, { n: 1 });
  const two = savePayload(M, { baseAt, gold: 222 }, { n: 2 });
  const sigs = [saveSig(two.stateJson), saveSig(one.stateJson)];
  const gate = holdSaveWrites(setHook);
  const p1 = post(db, { ...one, ownSigs: [sigs[1]] }, 2_000_000);
  await gate.until(1); // 도착 순서 고정 (위와 같은 이유)
  const p2 = post(db, { ...two, ownSigs: sigs }, 2_000_050);
  await gate.until(2);
  setHook(null);
  gate.waiting[0](); const r1 = await p1;
  gate.waiting[1](); const r2 = await p2;
  assert.equal(r1.status, 200);
  assert.equal(r2.status, 200, "내 저장끼리는 충돌로 알리지 않는다");
  assert.equal(sqlite.prepare("SELECT gold FROM cafe_tycoon_saves").get().gold, 222);
});

test("되돌리기 경합: 관리자 되돌리기가 읽기와 쓰기 사이에 들어와도 진행 중이던 저장이 덮어쓰지 못한다", async () => {
  const { sqlite, db, setHook } = makeDb();
  const M = uuid(4); const mid = await memberHash(M);
  let t = 10_000_000;
  const s1 = await post(db, savePayload(M, { gold: 500 }, { who: "good" }), t);
  t += 2 * 3_600_000;
  const s2 = await post(db, savePayload(M, { gold: -5007, baseAt: s1.body.saved.updatedAt }, { who: "broken1" }), t);
  const good = (await listTycoonSaveHistory(db, mid)).find((h) => h.gold === 500);
  const gate = holdSaveWrites(setHook);
  const p = post(db, savePayload(M, { gold: -6000, baseAt: s2.body.saved.updatedAt }, { who: "broken2" }), t + 60_000);
  await gate.until(1);
  setHook(null);
  const restoredAt = t + 60_040;
  assert.deepEqual(await restoreTycoonSave(db, mid, good.id, restoredAt), { ok: true });
  gate.waiting[0]();
  const late = await p;
  assert.equal(late.status, 409);
  assert.equal(late.body.restored, true, "화면은 「불러오기」만 보여 준다");
  const row = sqlite.prepare("SELECT gold, updated_at, restored_at FROM cafe_tycoon_saves").get();
  assert.equal(row.gold, 500, "되돌린 저장이 남아 있다");
  assert.ok(row.updated_at >= row.restored_at, "updated_at 이 restored_at 보다 이른 행은 생기지 않는다");
  // 불러온 뒤에는 평소처럼 저장된다 (예전엔 이 유저가 일반·강제 저장 모두 409 로 막혔다)
  const load = await post(db, { member: M, action: "load" }, restoredAt + 5000);
  assert.equal((await post(db, savePayload(M, { gold: 510, baseAt: load.body.save.updated_at }), restoredAt + 6000)).status, 200);
});

test("되돌린 가게 판정: 확인 전에는 baseAt 없는 저장도 막고, 확인 뒤에는 되돌리기 전 baseAt 만 막는다", () => {
  assert.equal(saveBlockedByRestore({ restored_at: 0 }, NaN), false);
  assert.equal(saveBlockedByRestore({ restored_at: 5000 }, NaN), true);
  assert.equal(saveBlockedByRestore({ restored_at: 5000 }, 4999), true);
  assert.equal(saveBlockedByRestore({ restored_at: 5000 }, 5000), false);
  assert.equal(saveBlockedByRestore({ restored_at: -5000 }, NaN), false, "확인 뒤: 폐업 후 새 매장(baseAt 없음)은 받는다");
  assert.equal(saveBlockedByRestore({ restored_at: -5000 }, 4999), true, "확인 뒤에도 되돌리기 전 저장을 든 기기는 막는다");
  assert.equal(saveBlockedByRestore({ restored_at: -5000 }, 6000), false);
});

test("서버 초기화 경합: 초기화 직전에 시작된 저장이 초기화 뒤에 도착하면 써지지 않는다 (새 매장 포함)", async () => {
  const { sqlite, db, setHook } = makeDb();
  const before = LAUNCH_AT - 500;
  const old = uuid(5);
  const baseAt = (await post(db, savePayload(old), before - 60_000)).body.saved.updatedAt;
  const gate = holdSaveWrites(setHook);
  // 자정 직전에 시작된 요청 둘: 있던 가게의 저장, 처음 저장하는 새 가게
  const pOld = post(db, savePayload(old, { baseAt, gold: 777 }), before, { launchAt: LAUNCH_AT });
  await gate.until(1); // 도착 순서 고정 (위와 같은 이유)
  const pNew = post(db, savePayload(uuid(6), { newShop: true }), before, { launchAt: LAUNCH_AT });
  await gate.until(2);
  setHook(null);
  assert.equal(await applyLaunchReset(db, LAUNCH_AT + 10, LAUNCH_AT), true);
  gate.waiting[0](); const rOld = await pOld;
  gate.waiting[1](); const rNew = await pNew;
  for (const r of [rOld, rNew]) {
    assert.equal(r.status, 409);
    assert.equal(r.body.error, "reset", "다시 읽어 보니 초기화됐다 → 평소 초기화 응답");
    assert.equal(r.body.resetAt, LAUNCH_AT + 10);
  }
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM cafe_tycoon_saves").get().n, 0, "베타 저장은 살아남지 않는다");
  // 초기화를 본 뒤의 새 매장 개업은 평소처럼 된다
  assert.equal((await post(db, savePayload(uuid(6), { newShop: true }), LAUNCH_AT + 5000, { launchAt: LAUNCH_AT })).status, 200);
});

test("개업 공신 명단: 정식 오픈 뒤에는 초대제여도 새로 올리지 않고, 올라 있던 사람은 계속 알아본다", async () => {
  const { sqlite, db } = makeDb();
  const open = { inviteId: "inv-1", open: true };
  assert.equal(await resolveEarlyTester(db, "beta-device", null, open, LAUNCH_AT - 1), true);
  assert.equal(await resolveEarlyTester(db, "late-device", null, { inviteId: "inv-2", open: true }, LAUNCH_AT), false, "오픈 뒤 신규");
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM cafe_early_testers WHERE key IN ('m:late-device', 'i:inv-2')").get().n, 0);
  assert.equal(await resolveEarlyTester(db, "beta-device", null, { inviteId: "inv-9", open: true }, LAUNCH_AT + 86_400_000), true);
  assert.equal(await resolveEarlyTester(db, "new-phone", null, open, LAUNCH_AT + 86_400_000), true, "베타 때 쓴 초대 코드로도 알아본다");
});

test("불러오기(load)는 주소 하나당 분당 횟수 제한이 있다", async () => {
  const { db } = makeDb();
  let last = 200;
  for (let i = 0; i < RATE_LIMITS.loadMax + 1; i++) last = (await post(db, { member: uuid(1000 + i), action: "load" }, 5_000_000)).status;
  assert.equal(last, 429);
  assert.equal((await tycoonApi(req({ member: uuid(1), action: "load" }, "5.6.7.8"), db, 5_000_000)).status, 200, "다른 주소는 영향 없음");
  assert.equal((await post(db, { member: uuid(1), action: "load" }, 5_000_000 + RATE_LIMITS.loadWindowMs + 1)).status, 200, "1분 뒤 풀린다");
});

test("가게 저장 옮기기: 시즌 순위·공동 목표 기여·유저 배틀 기록도 새 ID 로 따라간다", async () => {
  const { sqlite, db } = makeDb();
  const oldId = await memberHash(uuid(7)), newId = await memberHash(uuid(8)), other = await memberHash(uuid(9));
  await post(db, savePayload(uuid(7), { shopName: "옛가게" }), 1_000_000);
  await post(db, savePayload(uuid(8), { shopName: "임시" }), 1_000_100);
  sqlite.exec(`CREATE TABLE IF NOT EXISTS cafe_coop_contrib (goal_id TEXT NOT NULL, member_id TEXT NOT NULL, amount INTEGER NOT NULL, updated_at INTEGER NOT NULL, PRIMARY KEY (goal_id, member_id))`);
  const season = sqlite.prepare("INSERT INTO cafe_season_results (season_key, member_id, shop_name, owner_name, earned, rank) VALUES (?, ?, '가게', '사장', 100, ?)");
  season.run("2026-11", oldId, 1); season.run("2026-11", newId, 9); season.run("2026-10", oldId, 3);
  const coop = sqlite.prepare("INSERT INTO cafe_coop_contrib (goal_id, member_id, amount, updated_at) VALUES ('2026-xmas', ?, ?, 1)");
  coop.run(oldId, 300); coop.run(newId, 20);
  const battle = sqlite.prepare(`INSERT INTO cafe_esports_battles (day_key, week_key, attacker, defender, win, att_power, def_power, score, created_at) VALUES (?, 'w1', ?, ?, 1, 1, 1, '2:0', 1)`);
  battle.run("d1", oldId, other); battle.run("d1", other, oldId);
  battle.run("d1", newId, other); // 임시 가게의 배틀: 그대로 옮기면 (도전자, 날짜, 상대) 유일 색인에 걸린다
  battle.run("d2", newId, oldId); // 두 가게끼리 싸운 판

  assert.deepEqual(await moveTycoonSave(db, oldId, newId, 2_000_000), { ok: true });
  const ids = (sql) => sqlite.prepare(sql).all().map((r) => Object.values(r).join("|")).sort();
  assert.deepEqual(ids("SELECT season_key, rank FROM cafe_season_results WHERE member_id = '" + newId + "'"), ["2026-10|3", "2026-11|1"]);
  assert.deepEqual(ids("SELECT amount FROM cafe_coop_contrib"), ["300"], "공동 목표가 두 번 세지지 않는다");
  assert.equal(sqlite.prepare("SELECT member_id FROM cafe_coop_contrib").get().member_id, newId);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM cafe_esports_battles WHERE attacker = ? OR defender = ?").get(oldId, oldId).n, 0);
  assert.deepEqual(ids("SELECT day_key, attacker = '" + newId + "', defender = '" + newId + "' FROM cafe_esports_battles"), ["d1|0|1", "d1|1|0"]);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM cafe_season_results WHERE member_id = ?").get(oldId).n, 0);
});

test("가게 저장 옮기기: 딸린 표가 아직 없어도(공동 목표·배틀) 실패하지 않는다", async () => {
  const { sqlite, db } = makeDb();
  await post(db, savePayload(uuid(7)), 1_000_000);
  await post(db, savePayload(uuid(8)), 1_000_100);
  for (const t of ["cafe_coop_contrib", "cafe_esports_battles", "cafe_esports_offers"]) sqlite.exec(`DROP TABLE IF EXISTS ${t}`);
  assert.deepEqual(await moveTycoonSave(db, await memberHash(uuid(7)), await memberHash(uuid(8)), 2_000_000), { ok: true });
});

test("오락기 순위: 없는 모드와 사람이 낼 수 없는 점수는 400, 정상 기록은 그대로 받는다", async () => {
  const { sqlite, db } = makeDb();
  let n = 0;
  const call = async (body) => (await arcadeLeaderboard(new Request("https://x.test/api/arcade", {
    method: "POST", headers: { "Content-Type": "application/json", "CF-Connecting-IP": `10.1.${Math.floor(n / 20)}.${n++ % 20}` },
    body: JSON.stringify({ action: "submit", member: uuid(2000 + n), ...body }),
  }), db, 50_000)).status;
  // 지뢰찾기: 1초 클리어는 받지 않는다 (영구 1위가 되던 값)
  assert.equal(await call({ game: "mines", mode: "easy", score: 1 }), 400);
  assert.equal(await call({ game: "mines", mode: "hard", score: 5 }), 400);
  assert.equal(await call({ game: "mines", mode: "easy", score: 4 }), 200);
  assert.equal(await call({ game: "mines", mode: "medium", score: 25 }), 200);
  assert.equal(await call({ game: "mines", mode: "hard", score: 68 }), 200);
  // 모드: 게임이 실제로 보내는 이름만
  assert.equal(await call({ game: "mines", mode: "ezpz", score: 50 }), 400);
  assert.equal(await call({ game: "mines", score: 50 }), 400, "지뢰찾기에는 standard 모드가 없다");
  assert.equal(await call({ game: "tetris", mode: "anything", score: 50 }), 400);
  assert.equal(await call({ game: "tetris", score: 5 }), 200, "모드를 안 보내면 standard");
  assert.equal(await call({ game: "knit", mode: "stage3", score: 1350 }), 200);
  assert.equal(await call({ game: "knit", mode: "stage12-col", score: 900 }), 200);
  assert.equal(await call({ game: "knit", mode: "stage0", score: 900 }), 400);
  assert.equal(await call({ game: "pvp", mode: "alkkagi", score: 12 }), 200);
  // 화면이 실제로 낼 수 있는 최고·최저 근처
  assert.equal(await call({ game: "sudoku", mode: "28", score: 100 }), 200);
  assert.equal(await call({ game: "sudoku", mode: "28", score: (55 - 28) * 80 - 120 }), 200, "어려움 2분 완성");
  assert.equal(await call({ game: "sudoku", mode: "42", score: 2000 }), 400, "쉬움에서 나올 수 없는 점수");
  assert.equal(await call({ game: "solitaire", mode: "draw3", score: 1380 }), 200);
  assert.equal(await call({ game: "solitaire", mode: "draw1", score: 9_999_999 }), 400);
  assert.equal(await call({ game: "merge", score: 255 }), 400);
  assert.equal(await call({ game: "merge", score: 20_480 }), 200);
  assert.equal(await call({ game: "tetris", score: 9_999_999 }), 400);
  for (const [game, rule] of Object.entries(ARCADE_RULES)) assert.ok(rule.modes && rule.min !== undefined && rule.max !== undefined, game);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM cafe_leaderboard WHERE mode NOT IN ('easy','medium','hard','standard','stage3','stage12-col','alkkagi','28','draw3')").get().n, 0);
  // 조회도 없는 모드는 받지 않는다
  const list = await arcadeLeaderboard(new Request("https://x.test/api/arcade", { method: "POST", body: JSON.stringify({ game: "mines", mode: "x".repeat(10) }) }), db, 50_000);
  assert.equal(list.status, 400);
});

test("대국 기권: 이미 끝난 판의 승자를 기권으로 뒤집지 못한다", async () => {
  const { sqlite, db, setHook } = makeDb();
  const host = uuid(31), guest = uuid(32);
  let now = 1_000_000;
  const send = async (token, body) => (await pvpArena(new Request("https://x.test/api/pvp", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, name: "손님", ...body }),
  }), db, now += 10)).json();
  const created = await send(host, { action: "create", game: "omok" });
  const matchId = created.match.id;
  await send(guest, { action: "join", matchId });
  assert.equal(sqlite.prepare("SELECT status FROM cafe_pvp_matches").get().status, "playing");
  // 진 쪽(guest)의 기권 요청이 판을 읽은 직후, 마지막 수로 host 승리가 확정된다
  let release; let reached;
  const read = new Promise((r) => { reached = r; });
  setHook(async (sql, kind) => {
    if (kind === "run" && /UPDATE cafe_pvp_matches SET status = 'finished', winner = \?/.test(sql)) { reached(); await new Promise((r) => { release = r; }); }
  });
  const leaving = send(guest, { action: "leave", matchId });
  await read;
  setHook(null);
  sqlite.prepare("UPDATE cafe_pvp_matches SET status = 'finished', winner = 'guest' WHERE id = ?").run(matchId);
  release();
  await leaving;
  assert.equal(sqlite.prepare("SELECT winner FROM cafe_pvp_matches").get().winner, "guest", "기권(상대 승)으로 바뀌지 않았다");
  // 대국 중 기권은 그대로 된다
  const again = await send(host, { action: "create", game: "omok" });
  await send(guest, { action: "join", matchId: again.match.id });
  await send(host, { action: "leave", matchId: again.match.id });
  assert.equal(sqlite.prepare("SELECT winner, status FROM cafe_pvp_matches WHERE id = ?").get(again.match.id).winner, "guest");
});

test("연결 코드 대입: 한 주소에서 동시에 200번 보내도 10번만 검사되고, 막힌 시도는 전체 상한을 채우지 않는다", async () => {
  const { sqlite, db } = makeDb();
  const now = 7_000_000;
  const tries = await Promise.all(Array.from({ length: 200 }, (_, i) =>
    useDeviceLink(db, req({}, "7.7.7.7"), "ABCDE" + "23456789"[i % 8], "s".repeat(40), now)));
  assert.equal(tries.filter((t) => t.error === "code").length, LINK.maxFails);
  assert.equal(tries.filter((t) => t.error === "blocked").length, 200 - LINK.maxFails);
  const global = sqlite.prepare("SELECT count FROM cafe_device_link_attempts WHERE id = 'device-link-global'").get().count;
  assert.equal(global, LINK.maxFails, "막힌 주소가 모두의 이어하기를 막는 전체 상한을 밀어 올리지 못한다");
});

test("연결 코드: 맞는 코드는 틀린 입력으로 세지 않는다", async () => {
  const { sqlite, db } = makeDb();
  const secret = "k".repeat(40);
  const A = uuid(41);
  await post(db, savePayload(A), 1_000_000);
  for (let i = 0; i < 3; i++) {
    const made = await post(db, { member: A, action: "link-create" }, 2_000_000 + i, { linkSecret: secret });
    const used = await post(db, { member: uuid(42), action: "link-use", code: made.body.code }, 2_000_100 + i, { linkSecret: secret });
    assert.equal(used.body.member, A);
  }
  assert.equal(sqlite.prepare("SELECT COALESCE(SUM(count), 0) AS n FROM cafe_device_link_attempts").get().n, 0);
});

test("런북 C(서버 전체 되돌리기): 저장 시각·되돌림 플래그를 올리는 단계와 duplicate column 안내가 있다", () => {
  const doc = readFileSync(new URL("../docs/rollback-runbook.md", import.meta.url), "utf8");
  const c = doc.slice(doc.indexOf("## C. 서버 전체 되돌리기"));
  assert.match(c, /UPDATE cafe_tycoon_saves SET updated_at = CAST\(strftime\('%s','now'\) AS INTEGER\)\*1000, restored_at = CAST\(strftime\('%s','now'\) AS INTEGER\)\*1000"/);
  assert.match(c, /duplicate column name/);
});

test("런북 C 의 SQL 을 돌리면: 되돌리기 전 저장을 든 기기는 force 로도 못 덮고, 불러온 뒤엔 저장된다", async () => {
  const { sqlite, db } = makeDb();
  const M = uuid(51);
  const good = (await post(db, savePayload(M, { gold: 100 }), 1_000_000)).body.saved.updatedAt;
  const bad = (await post(db, savePayload(M, { gold: -9999, baseAt: good }), 2_000_000)).body.saved.updatedAt;
  // Time Travel: 행이 옛 시점으로 돌아간다 → 런북의 UPDATE
  sqlite.prepare("UPDATE cafe_tycoon_saves SET gold = 100, updated_at = ?").run(good);
  sqlite.prepare("UPDATE cafe_tycoon_saves SET updated_at = ?, restored_at = ?").run(3_000_000, 3_000_000);
  for (const extra of [{ baseAt: bad }, { baseAt: bad, force: true }]) {
    const r = await post(db, savePayload(M, { gold: -9999, ...extra }), 3_100_000);
    assert.equal(r.status, 409);
    assert.equal(r.body.restored, true);
  }
  assert.equal(sqlite.prepare("SELECT gold FROM cafe_tycoon_saves").get().gold, 100);
  assert.equal((await post(db, savePayload(M, { gold: 130, baseAt: 3_000_000 }), 3_200_000)).status, 200);
});
