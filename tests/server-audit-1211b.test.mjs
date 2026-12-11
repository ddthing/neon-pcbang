// 2026-12-11 전체 검수 서버 쪽 남은 항목의 회귀 테스트
// (시즌 순위·공동 목표 합계·배틀 목록을 워커 인스턴스마다 잠깐 기억 / 완전 초기화가 지우는 범위 / 건의 알림 뒤로 보내기 / 낡은 스키마 스크립트)
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

import { tycoonApi, memberHash, resetTycoonSave, SEASON_RANK_CACHE_MS } from "../lib/cafe-tycoon.mjs";
import { coopPayload, recordCoopContributionDetail, COOP_CACHE_MS } from "../lib/cafe-coop.mjs";
import { esportsBattleApi, BATTLE, BATTLE_CACHE_MS } from "../lib/cafe-esports-battle.mjs";

/**
 * D1 흉내 (실제 SQLite). wrap() 을 부를 때마다 같은 DB 를 보는 새 손잡이를 준다 —
 * 기억은 손잡이마다 따로라 「다른 워커 인스턴스」를 흉내 낼 수 있다. 손잡이의 log 에 보낸 SQL 이 쌓인다.
 */
function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  for (const f of readdirSync(new URL("../drizzle/", import.meta.url)).filter((x) => /^\d{4}_.*\.sql$/.test(x)).sort()) {
    sqlite.exec(readFileSync(new URL(`../drizzle/${f}`, import.meta.url), "utf8"));
  }
  sqlite.exec("DELETE FROM cafe_tycoon_meta");
  const wrap = () => {
    const log = [];
    const db = {
      log,
      prepare(sql) {
        const st = sqlite.prepare(sql);
        const isSelect = /^\s*(?:SELECT|WITH)\b/i.test(sql);
        const bound = (...v) => ({
          _sql: sql, _isSelect: isSelect,
          _exec(kind) { return kind === "first" ? st.get(...v) ?? null : kind === "all" ? { results: st.all(...v) } : { success: true, meta: { changes: Number(st.run(...v).changes) } }; },
          async first() { log.push(sql); return this._exec("first"); },
          async all() { log.push(sql); return this._exec("all"); },
          async run() { log.push(sql); return this._exec("run"); },
        });
        return { ...bound(), bind: (...v) => bound(...v) };
      },
      async batch(list) {
        log.push(list.map((s) => s._sql).join(";"));
        return list.map((s) => s._exec(s._isSelect ? "all" : "run"));
      },
    };
    return db;
  };
  return { sqlite, wrap };
}
const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const post = async (db, body, now, ip = "1.2.3.4") => {
  const r = await tycoonApi(new Request("https://x.test/api/tycoon", {
    method: "POST", headers: { "content-type": "application/json", "CF-Connecting-IP": ip }, body: JSON.stringify(body),
  }), db, now);
  return { status: r.status, body: await r.json() };
};
const saveBody = (n, earned, st = {}) => ({
  member: uuid(n), action: "save", shopName: "가게" + n, ownerName: "사장", level: 5, gold: 100, hearts: 1, day: 10, totalEarned: earned,
  stateJson: JSON.stringify({ version: 3, level: 5, day: 10, totalEarned: earned, ...st }),
});
/** 다른 인스턴스가 저장한 것처럼 표에 바로 넣는다 */
function insertShop(sqlite, id, { shop = "가게", earned = 1000, at = 1, day = 10, state = "{}", seasonKey = "2026-12" } = {}) {
  sqlite.prepare(`INSERT INTO cafe_tycoon_saves (member_id, shop_name, owner_name, level, day, total_earned, state_json, updated_at, save_version, season_key, first_saved_at)
    VALUES (?, ?, '사장', 5, ?, ?, ?, ?, 3, ?, 0)`).run(id, shop, day, earned, state, at, seasonKey);
}
const count = (log, re) => log.filter((sql) => re.test(sql)).length;

// ---------------------------------------------------------------------------
// 1-4 시즌 순위
// ---------------------------------------------------------------------------
const SEASON_SORT = /ORDER BY season_earned DESC/;

test("시즌 순위 기억: 20초 동안은 전체 정렬을 다시 하지 않고, 지나면 기억하지 않은 답과 같아진다", async () => {
  const { sqlite, wrap } = makeDb();
  const T = Date.parse("2026-12-25T03:00:00Z");
  const ids = [];
  for (let i = 1; i <= 12; i++) {
    ids[i] = await memberHash(uuid(i));
    insertShop(sqlite, ids[i], { shop: "가게" + i, earned: (13 - i) * 1000, at: T - i });
  }
  const A = wrap();
  const rank = async (db, n, now) => (await post(db, { member: uuid(n), action: "rankings" }, now)).body.season.rankings;

  const first = await rank(A, 12, T);
  assert.deepEqual(first.map((r) => r.shop_name), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => "가게" + i));
  assert.ok(first.every((r) => !r.isMine && !("member_id" in r) && !("updated_at" in r)), "기기 ID·저장 시각은 내보내지 않는다");
  assert.equal(count(A.log, SEASON_SORT), 1);

  // 다른 인스턴스에서 11번(남)과 12번(나)이 크게 벌었다
  sqlite.prepare("UPDATE cafe_tycoon_saves SET total_earned = ? WHERE member_id = ?").run(60_000, ids[11]);
  sqlite.prepare("UPDATE cafe_tycoon_saves SET total_earned = ? WHERE member_id = ?").run(50_000, ids[12]);
  const mid = await rank(A, 12, T + 5000);
  assert.equal(count(A.log, SEASON_SORT), 1, "기억한 동안은 전체 정렬을 다시 하지 않는다");
  assert.deepEqual([mid[0].shop_name, mid[0].isMine, mid[0].season_earned], ["가게12", true, 50_000], "내 줄은 늘 새로 읽어 끼워 넣는다");
  assert.equal(mid.length, 10);
  assert.ok(!mid.some((r) => r.shop_name === "가게11"), "남의 변화는 최대 20초 늦는다");

  const fresh = await rank(wrap(), 12, T + 5000);
  assert.deepEqual(fresh.slice(0, 2).map((r) => r.shop_name), ["가게11", "가게12"]);
  const after = await rank(A, 12, T + SEASON_RANK_CACHE_MS + 1);
  assert.deepEqual(after, fresh, "기억이 끝나면 기억하지 않은 답과 같다");
  assert.equal(count(A.log, SEASON_SORT), 2);
});

test("시즌 순위 기억: 순위에 있던 내가 빠져도 10줄이 채워지고, 손님(기기 ID 없음) 조회는 내 줄을 읽지 않는다", async () => {
  const { sqlite, wrap } = makeDb();
  const T = Date.parse("2026-12-25T03:00:00Z");
  const ids = [];
  for (let i = 1; i <= 12; i++) {
    ids[i] = await memberHash(uuid(i));
    insertShop(sqlite, ids[i], { shop: "가게" + i, earned: (13 - i) * 1000, at: T - i });
  }
  const A = wrap();
  const get = async (now) => (await (await tycoonApi(new Request("https://x.test/api/tycoon"), A, now)).json()).season.rankings;
  assert.equal((await get(T)).length, 10);
  const before = A.log.length;
  await get(T + 1000);
  assert.equal(count(A.log.slice(before), /season_base/), 0, "손님 조회는 기억한 목록만 쓴다");

  // 1위였던 내가 다른 인스턴스에서 새 매장을 열어 시즌 매출이 0이 됐다
  sqlite.prepare("UPDATE cafe_tycoon_saves SET total_earned = 0 WHERE member_id = ?").run(ids[1]);
  const mine = (await post(A, { member: uuid(1), action: "rankings" }, T + 2000)).body.season.rankings;
  assert.deepEqual(mine.map((r) => r.shop_name), [2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => "가게" + i));
  assert.ok(mine.every((r) => !r.isMine));
});

test("시즌 순위 기억: 같은 인스턴스의 저장·초기화는 바로 보이고, 순위와 먼 저장은 기억을 버리지 않는다", async () => {
  const { sqlite, wrap } = makeDb();
  const T = Date.parse("2026-12-25T03:00:00Z");
  for (let i = 1; i <= 12; i++) insertShop(sqlite, await memberHash(uuid(i)), { shop: "가게" + i, earned: (13 - i) * 1000 + 20_000, at: T - i });
  const A = wrap();
  const names = async (now) => (await post(A, { member: uuid(99), action: "rankings" }, now)).body.season.rankings.map((r) => r.shop_name);
  await names(T);

  // 목록 끝줄(11위)보다 못 버는 가게의 저장: 순위가 바뀔 수 없으니 기억을 그대로 쓴다
  assert.equal((await post(A, saveBody(30, 500), T + 1000, "9.9.9.1")).status, 200);
  await names(T + 2000);
  assert.equal(count(A.log, SEASON_SORT), 1);

  // 순위에 들어올 수 있는 저장: 바로 보인다
  assert.equal((await post(A, saveBody(31, 90_000), T + 3000, "9.9.9.2")).status, 200);
  assert.equal((await names(T + 4000))[0], "가게31");
  assert.equal(count(A.log, SEASON_SORT), 2);

  // 순위에 있는 가게가 저장하면 버린다 (그 가게 줄이 바뀌었을 수 있다)
  assert.equal((await post(A, { ...saveBody(31, 95_000), baseAt: T + 3000 }, T + 5000, "9.9.9.2")).status, 200);
  await names(T + 6000);
  assert.equal(count(A.log, SEASON_SORT), 3);

  // 「저장 데이터 완전 초기화」: 지운 가게가 기억해 둔 목록에 남지 않는다
  assert.equal((await post(A, { member: uuid(31), action: "reset" }, T + 7000, "9.9.9.2")).status, 200);
  assert.ok(!(await names(T + 8000)).includes("가게31"));
});

// ---------------------------------------------------------------------------
// 1-4 공동 목표
// ---------------------------------------------------------------------------
const COOP_T = Date.parse("2026-12-20T03:00:00Z");
const COOP_SUM = /SUM\(amount\)/;

test("공동 목표 기억: 합계·활성 수는 20초 기억, 내 기여는 늘 새 값, 내가 방금 더한 만큼은 합계에도 바로 얹힌다", async () => {
  const { sqlite, wrap } = makeDb();
  sqlite.exec(`CREATE TABLE IF NOT EXISTS cafe_coop_contrib (goal_id TEXT NOT NULL, member_id TEXT NOT NULL, amount INTEGER NOT NULL, updated_at INTEGER NOT NULL, PRIMARY KEY (goal_id, member_id))`);
  insertShop(sqlite, "m1", { at: COOP_T });
  insertShop(sqlite, "m2", { at: COOP_T });
  const put = sqlite.prepare("INSERT INTO cafe_coop_contrib (goal_id, member_id, amount, updated_at) VALUES ('2026-xmas', ?, ?, ?) ON CONFLICT(goal_id, member_id) DO UPDATE SET amount = excluded.amount");
  put.run("m1", 200, COOP_T); put.run("m2", 250, COOP_T);
  const A = wrap();

  let p = await coopPayload(A, COOP_T, "m1", { cached: true });
  assert.deepEqual([p.total, p.mine, p.reached], [450, 200, 75]);

  // 다른 인스턴스에서 m2(남)와 m1(나)이 더 팔았다
  put.run("m2", 300, COOP_T); put.run("m1", 220, COOP_T);
  let mark = A.log.length;
  p = await coopPayload(A, COOP_T + 5000, "m1", { cached: true });
  assert.deepEqual([p.total, p.mine], [450, 220], "합계는 기억한 값, 내 기여는 새 값");
  assert.deepEqual([A.log.length - mark, count(A.log.slice(mark), COOP_SUM)], [1, 0], "내 기여 한 줄만 읽는다");
  mark = A.log.length;
  p = await coopPayload(A, COOP_T + 5000, "m1", { cached: true, mine: 220 });
  assert.equal(A.log.length - mark, 0, "내 기여를 이미 알면 아무것도 읽지 않는다");
  assert.equal(p.mine, 220);

  // 기억을 켜지 않은 호출(기본)은 늘 새로 센다
  assert.equal((await coopPayload(A, COOP_T + 5000, "m1")).total, 520);

  // 이 인스턴스에서 내가 10개를 더 보고: 기억한 합계에도 바로 +10
  const rec = await recordCoopContributionDetail(A, "m1", JSON.stringify({ meta: { coop: { "2026-xmas": 230 } } }), COOP_T + 10_000);
  assert.deepEqual(rec, { next: 230, mine: 230 });
  p = await coopPayload(A, COOP_T + 11_000, "m1", { cached: true, mine: rec.mine });
  assert.deepEqual([p.total, p.mine], [460, 230]);

  p = await coopPayload(A, COOP_T + COOP_CACHE_MS + 1, "m1", { cached: true });
  assert.deepEqual([p.total, p.mine], [530, 230], "기억이 끝나면 새로 센다");
  assert.deepEqual(p, await coopPayload(wrap(), COOP_T + COOP_CACHE_MS + 1, "m1"));
});

test("공동 목표 기억: 저장 응답은 합계를 다시 세지 않고, 내 기여와 그만큼 오른 합계를 돌려준다", async () => {
  const { wrap } = makeDb();
  const A = wrap();
  const save = (n, now, baseAt) => post(A, { ...saveBody(1, 1000, { meta: { coop: { "2026-xmas": n } } }), ...(baseAt ? { baseAt } : {}) }, now);
  // 가게를 연 지 30분이 지나야 기여를 받는다
  assert.equal((await save(5, COOP_T - 3_600_000)).status, 200);
  const one = await save(12, COOP_T, COOP_T - 3_600_000);
  assert.deepEqual([one.status, one.body.coop.mine, one.body.coop.total], [200, 12, 12]);
  const mark = A.log.length;
  const two = await save(20, COOP_T + 5000, COOP_T);
  assert.deepEqual([two.status, two.body.coop.mine, two.body.coop.total], [200, 20, 20]);
  const sent = A.log.slice(mark);
  assert.equal(count(sent, COOP_SUM), 0, "합계를 다시 세지 않는다");
  assert.equal(count(sent, /COUNT\(\*\) AS n FROM cafe_tycoon_saves/), 0, "활성 사장님 수도 다시 세지 않는다");
  assert.equal(count(sent, /SELECT amount FROM cafe_coop_contrib/), 0, "내 기여도 다시 읽지 않는다 (방금 쓴 값)");
});

// ---------------------------------------------------------------------------
// 1-8 유저 배틀 목록
// ---------------------------------------------------------------------------
const B_NOW = Date.UTC(2026, 11, 9, 3, 0); // 2026-12-09 (수) 12:00 KST
const team = (skill, name = "팀") => JSON.stringify({ esports: { founded: true, name, color: "mint", tier: 1, gear: { keyboard: 2 }, players: Array.from({ length: 5 }, () => ({ skill })) } });
const CANDIDATE_SQL = /json_array_length\(state_json/;
const NAME_SQL = /json_extract\(state_json, '\$\.esports\.name'\)/;

async function battleWorld() {
  const { sqlite, wrap } = makeDb();
  const ids = [];
  for (let i = 1; i <= 8; i++) {
    ids[i] = await memberHash(uuid(i));
    insertShop(sqlite, ids[i], { shop: "가게" + i, day: 80, at: B_NOW - i * 1000, state: team(40 + i * 3, "팀" + i) });
  }
  // 5명이 안 되는 팀·팀 없는 가게는 후보가 아니다
  insertShop(sqlite, "noteam", { shop: "팀없음", day: 80, at: B_NOW });
  const fight = sqlite.prepare(`INSERT INTO cafe_esports_battles (day_key, week_key, attacker, defender, win, att_power, def_power, score, created_at)
    VALUES (?, '2026-12-07', ?, ?, ?, 1, 1, '2:0', 1)`);
  fight.run("2026-12-07", ids[1], ids[2], 1); fight.run("2026-12-07", ids[1], ids[3], 1); fight.run("2026-12-08", ids[1], ids[4], 1);
  fight.run("2026-12-07", ids[2], ids[3], 1); fight.run("2026-12-08", ids[2], ids[4], 1); fight.run("2026-12-08", ids[2], ids[5], 0);
  fight.run("2026-12-07", ids[6], ids[7], 0);
  return { sqlite, wrap, ids, fight };
}
const list = async (db, id, now = B_NOW) => (await esportsBattleApi(db, id, { action: "battle-list" }, now)).data;

test("배틀 목록 기억: 누가 물어도 기억한 답이 기억하지 않은 답과 같고, 두 번째부터는 저장 원문을 읽지 않는다", async () => {
  const { wrap, ids } = await battleWorld();
  const A = wrap();
  for (const n of [1, 2, 5, 8]) {
    const mark = A.log.length;
    const cached = await list(A, ids[n]);
    const fresh = await list(wrap(), ids[n]);
    assert.equal(cached.opponents.length, BATTLE.offer);
    assert.ok(!cached.opponents.some((o) => o.shop === "가게" + n || o.shop === "팀없음"), "나와 팀 없는 가게는 안 나온다");
    assert.deepEqual(cached, fresh, `가게${n}`);
    if (n !== 1) {
      const sent = A.log.slice(mark);
      assert.deepEqual([count(sent, CANDIDATE_SQL), count(sent, NAME_SQL)], [0, 0], "후보·순위 이름을 다시 읽지 않는다");
    }
  }
  const top = (await list(A, ids[1])).rank;
  assert.deepEqual([top.top[0].shop, top.top[0].wins, top.mine.rank], ["가게1", 3, 1]);
});

test("배틀 목록 기억: 30초 뒤에는 새 가게가 보이고, 지운 가게는 바로 빠진다", async () => {
  const { sqlite, wrap, ids } = await battleWorld();
  const A = wrap();
  const shops = async (now) => (await list(A, ids[1], now)).opponents.map((o) => o.shop);
  await shops(B_NOW);
  // 내 전력과 똑같은 새 상대 (가장 가까워 맨 앞에 뽑힌다)
  insertShop(sqlite, "twin", { shop: "쌍둥이", day: 80, at: B_NOW + 1, state: team(43) });
  assert.ok(!(await shops(B_NOW + 5000)).includes("쌍둥이"), "기억한 동안은 아직 안 보인다");
  assert.equal((await shops(B_NOW + BATTLE_CACHE_MS + 1))[0], "쌍둥이");
  await resetTycoonSave(A, "twin");
  assert.ok(!(await shops(B_NOW + BATTLE_CACHE_MS + 2000)).includes("쌍둥이"));
});

test("배틀 순위 기억: 내 전적은 늘 새로 읽어 끼워 넣고, 방금 한 대결은 바로 순위에 보인다", async () => {
  const { wrap, ids, fight } = await battleWorld();
  const A = wrap();
  assert.equal((await list(A, ids[8])).rank.mine, null);
  assert.deepEqual((await list(A, ids[6])).rank.mine.wins, 0);

  // 다른 인스턴스에서 8번(순위에 없던 나)이 이겼고, 6번(순위에 있던 나)이 두 번 이겼다
  fight.run("2026-12-09", ids[8], ids[7], 1);
  fight.run("2026-12-09", ids[6], ids[5], 1); fight.run("2026-12-09", ids[6], ids[4], 1);
  const mark = A.log.length;
  const r8 = (await list(A, ids[8], B_NOW + 1000)).rank;
  assert.deepEqual([r8.mine.shop, r8.mine.team, r8.mine.wins, r8.mine.games, r8.mine.isMine], ["가게8", "팀8", 1, 1, true]);
  const r6 = (await list(A, ids[6], B_NOW + 1000)).rank;
  assert.deepEqual([r6.mine.wins, r6.mine.games], [2, 3]);
  assert.equal(count(A.log.slice(mark), NAME_SQL), 0, "순위 목록은 기억한 것을 쓴다");
  const fresh = (await list(wrap(), ids[6], B_NOW + 1000)).rank;
  assert.deepEqual([r6.mine.wins, r6.mine.games, r6.mine.rank], [fresh.mine.wins, fresh.mine.games, fresh.mine.rank]);

  // 이 인스턴스에서 대결: 응답과 다음 목록의 순위에 바로 반영
  const offer = (await list(A, ids[3], B_NOW + 2000)).opponents[0];
  const res = await esportsBattleApi(A, ids[3], { action: "battle-fight", ref: offer.ref }, B_NOW + 3000, () => 0);
  assert.deepEqual([res.status, res.data.win, res.data.rank.mine.wins], [200, true, 1]);
  const again = await list(A, ids[3], B_NOW + 4000);
  assert.deepEqual([again.rank.mine.wins, again.left], [1, BATTLE.perDay - 1]);
  assert.deepEqual(again.rank, (await list(wrap(), ids[3], B_NOW + 4000)).rank);
});

// ---------------------------------------------------------------------------
// 1-15 완전 초기화가 지우는 범위
// ---------------------------------------------------------------------------
test("완전 초기화: 시즌 결과·공동 목표 기여·배틀 상대 목록의 내 줄을 지우고, 배틀 전적(이름 없음)과 남의 줄은 남긴다", async () => {
  const { sqlite, wrap } = makeDb();
  const db = wrap();
  const me = await memberHash(uuid(1)), other = await memberHash(uuid(2));
  insertShop(sqlite, me); insertShop(sqlite, other);
  sqlite.exec(`CREATE TABLE IF NOT EXISTS cafe_coop_contrib (goal_id TEXT NOT NULL, member_id TEXT NOT NULL, amount INTEGER NOT NULL, updated_at INTEGER NOT NULL, PRIMARY KEY (goal_id, member_id))`);
  for (const id of [me, other]) {
    sqlite.prepare("INSERT INTO cafe_season_results (season_key, member_id, shop_name, owner_name, earned, rank) VALUES ('2026-11', ?, '이름가게', '이름사장', 100, 1)").run(id);
    sqlite.prepare("INSERT INTO cafe_coop_contrib (goal_id, member_id, amount, updated_at) VALUES ('2026-xmas', ?, 50, 1)").run(id);
  }
  const offer = sqlite.prepare("INSERT INTO cafe_esports_offers (attacker, day_key, ref, defender) VALUES (?, 'd1', ?, ?)");
  offer.run(me, "r1", other); offer.run(other, "r2", me); offer.run(other, "r3", "third");
  const battle = sqlite.prepare(`INSERT INTO cafe_esports_battles (day_key, week_key, attacker, defender, win, att_power, def_power, score, created_at) VALUES ('d1', 'w1', ?, ?, 1, 1, 1, '2:0', 1)`);
  battle.run(me, other); battle.run(other, me);

  await resetTycoonSave(db, me);
  const n = (sql, ...v) => sqlite.prepare(sql).get(...v).n;
  assert.equal(n("SELECT COUNT(*) AS n FROM cafe_tycoon_saves WHERE member_id = ?", me), 0);
  assert.equal(n("SELECT COUNT(*) AS n FROM cafe_season_results WHERE member_id = ?", me), 0, "가게·사장 이름이 든 시즌 결과");
  assert.equal(n("SELECT COUNT(*) AS n FROM cafe_coop_contrib WHERE member_id = ?", me), 0);
  assert.equal(n("SELECT COUNT(*) AS n FROM cafe_esports_offers WHERE attacker = ? OR defender = ?", me, me), 0);
  assert.equal(n("SELECT COUNT(*) AS n FROM cafe_esports_battles"), 2, "배틀 전적은 상대 기록이기도 해서 남긴다 (이름 열 없음)");
  assert.deepEqual(sqlite.prepare("PRAGMA table_info(cafe_esports_battles)").all().map((c) => c.name).filter((c) => /name|shop|owner|nick/.test(c)), []);
  assert.equal(n("SELECT COUNT(*) AS n FROM cafe_season_results WHERE member_id = ?", other), 1);
  assert.equal(n("SELECT COUNT(*) AS n FROM cafe_coop_contrib WHERE member_id = ?", other), 1);
  assert.equal(n("SELECT COUNT(*) AS n FROM cafe_esports_offers"), 1);
});

test("완전 초기화: 딸린 표가 아직 없어도(공동 목표·배틀) 실패하지 않는다", async () => {
  const { sqlite, wrap } = makeDb();
  const me = await memberHash(uuid(1));
  insertShop(sqlite, me);
  for (const t of ["cafe_coop_contrib", "cafe_esports_battles", "cafe_esports_offers"]) sqlite.exec(`DROP TABLE IF EXISTS ${t}`);
  await resetTycoonSave(wrap(), me);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM cafe_tycoon_saves").get().n, 0);
});

// ---------------------------------------------------------------------------
// 1-14 · 1-17
// ---------------------------------------------------------------------------
test("건의 제출 경로는 알림을 런타임(waitUntil)에 맡기고, 못 맡기면 기다렸다가 답한다", () => {
  const src = readFileSync(new URL("../app/api/feedback/route.ts", import.meta.url), "utf8");
  assert.match(src, /import \{ env, waitUntil \} from "cloudflare:workers"/);
  assert.match(src, /submitFeedbackApi\(request, cfEnv, \{\s*session,\s*waitUntil:/);
  assert.match(src, /catch \{\s*pending = work;\s*\}/);
  assert.match(src, /if \(pending\) await pending;/);
});

test("낡은 스키마 파일로 마이그레이션을 만드는 스크립트는 없다", () => {
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.equal(pkg.scripts["db:generate"], undefined);
  assert.match(readFileSync(new URL("../db/schema.ts", import.meta.url), "utf8").split("\n")[0], /실제 DB 구조와 맞지 않는다/);
});
