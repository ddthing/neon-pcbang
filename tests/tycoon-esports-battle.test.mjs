// e스포츠 유저 배틀: 서버 판정 비동기 대결 · 하루 3번 · 같은 상대 하루 한 번 · 주간 순위(공격 승 + 방어 승)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import { tycoonApi, memberHash, ensureTycoonTable } from "../lib/cafe-tycoon.mjs";
import { BATTLE, teamSnapshot, playBattle, battleWeekKey, battleDayKey } from "../lib/cafe-esports-battle.mjs";

function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const db = {
    sqlite,
    prepare(sql) {
      return {
        bind(...values) {
          const st = () => sqlite.prepare(sql);
          return {
            async first() { return st().get(...values) ?? null; },
            async all() { return { results: st().all(...values) }; },
            async run() { const i = st().run(...values); return { success: true, meta: { changes: Number(i.changes) } }; },
          };
        },
      };
    },
    async batch(stmts) { const out = []; for (const s of stmts) out.push(await s.run()); return out; },
  };
  return db;
}

const NOW = Date.UTC(2026, 11, 9, 3, 0); // 2026-12-09 (수) 12:00 KST
const req = (body) => new Request("https://x.test/api/tycoon", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
const call = async (db, member, body, now = NOW) => { const r = await tycoonApi(req({ member, ...body }), db, now); return { status: r.status, data: await r.json() }; };

const team = (skill, extra = {}) => ({ esports: { founded: true, name: "길모퉁이 펭귄즈", color: "mint", tier: 1, gear: { keyboard: 2, headset: 1 }, players: Array.from({ length: 5 }, () => ({ skill })), ...extra } });

async function addShop(db, shop, state) {
  await ensureTycoonTable(db);
  const member = randomUUID();
  const id = await memberHash(member);
  await db.prepare(`INSERT INTO cafe_tycoon_saves (member_id, shop_name, owner_name, avatar, level, gold, hearts, day, season, reputation, total_earned, state_json, updated_at, save_version, equipped_title)
    VALUES (?, ?, '사장', '000000', 10, 0, 30, 30, 'spring', 3, 1000, ?, ?, 3, '')`).bind(id, shop, JSON.stringify(state), NOW).run();
  return member;
}

test("배틀 계산: 팀 전력 = 선수 평균 + 장비 단계 합, 5명 미만이면 대결 불가, 주·날짜 키는 KST", () => {
  assert.equal(teamSnapshot(team(60)).power, 63);
  assert.equal(teamSnapshot({ esports: { founded: true, players: [{ skill: 99 }] } }), null);
  assert.equal(teamSnapshot("{broken"), null);
  assert.equal(teamSnapshot(team(150)).power, 102, "실력은 99까지만");
  assert.equal(battleWeekKey(NOW), "2026-12-07", "월요일");
  assert.equal(battleWeekKey(Date.UTC(2026, 11, 6, 16, 0)), "2026-12-07", "일요일 밤 0시(KST) 지나면 새 주");
  assert.equal(battleDayKey(Date.UTC(2026, 11, 8, 15, 30)), "2026-12-09");
  const r = playBattle(70, 60, () => 0.1);
  assert.deepEqual(r, { w: 2, l: 0, win: true });
});

test("유저 배틀 API: 상대 목록(내 가게·5명 미만 제외, 기기 ID 안 보임) → 대결 → 하루 3번·같은 상대 한 번", async () => {
  const db = makeDb();
  const mine = await addShop(db, "내 가게", { esports: { founded: false } });
  assert.equal((await call(db, mine, { action: "battle-list" })).data.error, "no_team", "팀이 없으면");
  db.sqlite.prepare("UPDATE cafe_tycoon_saves SET state_json = ? WHERE shop_name = '내 가게'").run(JSON.stringify(team(70)));
  const opps = [];
  for (let i = 0; i < 5; i++) opps.push(await addShop(db, `상대${i}`, team(50 + i * 5)));
  await addShop(db, "반쪽 팀", { esports: { founded: true, players: [{ skill: 90 }] } });
  const list = await call(db, mine, { action: "battle-list" });
  assert.equal(list.status, 200);
  assert.equal(list.data.left, BATTLE.perDay);
  assert.equal(list.data.opponents.length, BATTLE.offer);
  assert.ok(list.data.opponents.every((o) => /^[0-9a-f]{24}$/.test(o.ref) && o.shop.startsWith("상대")));
  assert.equal(list.data.opponents[0].shop, "상대4", "전력이 가까운 순");
  const raw = JSON.stringify(list.data);
  for (const m of [mine, ...opps]) { assert.ok(!raw.includes(m)); assert.ok(!raw.includes(await memberHash(m))); }
  // 대결
  const ref = list.data.opponents[0].ref;
  const f1 = await call(db, mine, { action: "battle-fight", ref });
  assert.equal(f1.status, 200);
  assert.ok(f1.data.w === 2 || f1.data.l === 2);
  assert.equal(f1.data.left, 2);
  assert.equal(f1.data.reward, f1.data.win ? BATTLE.reward[1] : 0);
  assert.equal((await call(db, mine, { action: "battle-fight", ref })).data.error, "again");
  const list2 = await call(db, mine, { action: "battle-list" });
  assert.ok(!list2.data.opponents.some((o) => o.shop === f1.data.opp.shop), "오늘 싸운 상대는 목록에서 빠진다");
  await call(db, mine, { action: "battle-fight", ref: list2.data.opponents[0].ref });
  await call(db, mine, { action: "battle-fight", ref: list2.data.opponents[1].ref });
  const over = await call(db, mine, { action: "battle-fight", ref: list2.data.opponents[2].ref });
  assert.equal(over.status, 429);
  assert.equal(over.data.error, "limit");
  // 다음 날이면 다시 3번
  assert.equal((await call(db, mine, { action: "battle-list" }, NOW + 86_400_000)).data.left, 3);
  assert.equal((await call(db, mine, { action: "battle-fight", ref: "zz" })).status, 400);
});

test("주간 순위: 공격 승 + 방어 승, 다른 주는 따로", async () => {
  const db = makeDb();
  const strong = await addShop(db, "강팀", team(95));
  const weak = await addShop(db, "약팀", team(5));
  const mid = await addShop(db, "중간", team(50));
  // 약팀이 강팀에 도전해서 짐 → 강팀 방어 1승
  const l = await call(db, weak, { action: "battle-list" });
  const toStrong = l.data.opponents.find((o) => o.shop === "강팀");
  const f = await call(db, weak, { action: "battle-fight", ref: toStrong.ref });
  assert.equal(f.data.win, false, "전력 차 90이면 사실상 못 이김");
  const s = await call(db, strong, { action: "battle-list" });
  const toMid = s.data.opponents.find((o) => o.shop === "중간");
  await call(db, strong, { action: "battle-fight", ref: toMid.ref });
  const r = (await call(db, strong, { action: "battle-list" })).data.rank;
  assert.equal(r.top[0].shop, "강팀");
  assert.equal(r.top[0].wins, 2, "공격 1승 + 방어 1승");
  assert.equal(r.mine.rank, 1);
  assert.equal(r.top[0].team, "길모퉁이 펭귄즈");
  const nextWeek = (await call(db, strong, { action: "battle-list" }, NOW + 7 * 86_400_000)).data.rank;
  assert.equal(nextWeek.top.length, 0);
  void mid;
});

test("배틀 테이블 마이그레이션은 코드 스키마와 같다", () => {
  const sql = readFileSync(new URL("../drizzle/0019_esports_battle.sql", import.meta.url), "utf8");
  const code = readFileSync(new URL("../lib/cafe-esports-battle.mjs", import.meta.url), "utf8");
  for (const col of ["day_key", "week_key", "attacker", "defender", "win", "att_power", "def_power", "score", "created_at"]) {
    assert.match(sql, new RegExp(`\\b${col}\\b`));
    assert.match(code, new RegExp(`\\b${col}\\b`));
  }
  const db = new DatabaseSync(":memory:");
  db.exec(sql);
});

test("유저 배틀 화면·상금: e스포츠 팀 카드에 배틀 칸, 상금은 장부 밖 수입으로 (최대 1,000G)", async () => {
  const { createCleanState } = await import("../public/tycoon-engine.mjs");
  const { applyBattleReward } = await import("../public/tycoon-esports.mjs");
  const s = createCleanState();
  const g0 = s.gold;
  assert.equal(applyBattleReward(s, 200), 200);
  assert.equal(s.gold, g0 + 200);
  assert.ok(s.ledger.outsideLog.some((x) => x.label === "e스포츠 유저 배틀 상금" && x.amt === 200));
  assert.equal(applyBattleReward(s, 999999), 1000);
  assert.equal(applyBattleReward(s, -5), 0);
  const ui = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(ui, /card\.append\(battleSection\(e\)\);/);
  assert.match(ui, /await syncCloud\("save"\); \/\/ 서버는 마지막 저장 기준으로 판정한다/);
  assert.match(ui, /tycoonPost\(\{ action: "battle-fight", ref \}\)|battleCall\(\{ action: "battle-fight", ref \}\)/);
});
