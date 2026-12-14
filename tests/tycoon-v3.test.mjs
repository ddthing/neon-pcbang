import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  createCleanState, completeDay, computeDaySummary, unlockZone, placeFurniture, claimQuest, claimAttendance,
  startNewStore, closeStoreVoluntarily, resolveSeatAction, isFurnitureUnlocked, getCookingSpecFor, closeShop,
} from "../public/tycoon-engine.mjs";
import { BALANCE } from "../public/tycoon-balance.mjs";
import { computeFixedCosts, takeLoan, canTakeLoan, previewBooks, openingCosts, payOpeningCosts } from "../public/tycoon-economy.mjs";
import {
  ACHIEVEMENTS, evaluateAchievements, unlockPerk, equipPerk, unequipPerk, hasPerk, perkSlots, achievementProgress,
} from "../public/tycoon-achievements.mjs";
import { listQuests, rollQuests, QUEST_POOL } from "../public/tycoon-quests.mjs";
import { migrateSave, serializeSave, SAVE_SOFT_LIMIT } from "../public/tycoon-save.mjs";
import { RANKING_SQL, listTycoonRankings, sanitizeStateJson } from "../lib/cafe-tycoon.mjs";
import { runPolicy } from "../scripts/sim-balance.mjs";

const root = new URL("../", import.meta.url);

/** 정산 직전 상태를 만들기 위해 하루 끝으로 이동 */
function closeEmptyDay(s) {
  s.minutes = 24 * 60;
  return completeDay(s);
}

test("v3 economy: new-store grace waives rent on days 1–3, full from day 4", () => {
  const s = createCleanState();
  const rents = [];
  for (let d = 0; d < 5; d++) {
    rents.push(computeFixedCosts(s).rent);
    s.gold = 10_000; // 폐업 없이 일차만 넘김
    closeEmptyDay(s);
  }
  assert.deepEqual(rents, [0, 0, 0, 160, 160]);
});

test("v3 economy: fixed costs scale with zones, PC tier and staff wages", () => {
  const s = createCleanState();
  s.day = 10; // 유예 종료
  s.unlockedZones = ["starter", "solo"];
  s.zonePcTier.starter = 2;
  s.staffHired.bear_cleaner = 2;
  const c = computeFixedCosts(s);
  assert.equal(c.rent, 160 + 70);
  assert.equal(c.powerBase, 6 * 16 + 4 * 10); // 좌석당 정액 (사용량 포함)
  assert.equal(c.maint, 6 * 5 + 4 * 3);
  assert.equal(c.wage, Math.round(BALANCE.wage.bear_cleaner * 1.4));
});

test("v3 debt: no interest, the loan is repaid every day at opening, ≤ −500G forces closure", () => {
  const s = createCleanState();
  s.day = 10;
  s.gold = -200;
  assert.equal(canTakeLoan(s), true);
  const loan = takeLoan(s);
  assert.equal(loan.ok, true);
  assert.equal(s.gold, 200);
  assert.equal(canTakeLoan(s), false, "one loan per store");

  // 매출이 없는 날에도 하루 60G 를 영업 시작 때 낸다 (미루지 않는다)
  assert.equal(computeDaySummary(s).exp.loan, BALANCE.loan.perDay);
  const due = openingCosts(s);
  assert.equal(due.loan, BALANCE.loan.perDay);
  const before = s.gold;
  assert.equal(payOpeningCosts(s).total, due.total);
  assert.equal(before - s.gold, due.total);
  assert.equal(s.econ.loan.remaining, BALANCE.loan.perDay * (BALANCE.loan.days - 1));
  assert.equal(payOpeningCosts(s), null, "하루에 한 번만");
  // 낸 뒤에는 마감 때 더 빠지는 돈이 없다
  const sum = computeDaySummary(s);
  assert.equal(sum.remainingExpenses, 0);
  assert.equal(sum.projectedGold, s.gold);

  // 마이너스 이자는 없다. 운영비를 내고 −500G 이하로 마감하면 폐업
  const deep = createCleanState();
  deep.day = 10;
  deep.gold = -480;
  const p = previewBooks(deep);
  assert.equal(p.exp.interest, 0);
  assert.equal(p.closure, true);

  const res = closeEmptyDay(deep);
  assert.equal(res.closure, true);
  assert.equal(deep.closure.reason, "debt");
  assert.equal(deep.day, 10, "day does not advance on closure");
});

test("v3 closure: new store resets the shop but keeps achievements, perks, unlocks and lifetime stats", () => {
  const s = createCleanState({ shopName: "별빛 PC방" });
  s.meta.perks.unlocked.push("lease");
  s.perksEquipped.push("lease");
  s.meta.achv.done["M-03"] = 3;
  s.meta.unlocks.furniture.push("induction");
  s.meta.stats.served = 120;
  s.unlockedZones.push("solo");
  s.gold = -600;
  s.friendships["town:ruby"] = { hearts: 4, talkedDay: 1, giftedDay: 0 };

  const n = startNewStore(s);
  assert.equal(n.gold, BALANCE.startGold);
  assert.deepEqual(n.unlockedZones, ["starter"]);
  assert.equal(n.shopName, "별빛 PC방");
  assert.equal(n.meta.achv.done["M-03"], 3);
  assert.ok(n.meta.perks.unlocked.includes("lease"));
  assert.deepEqual(n.perksEquipped, ["lease"]);
  assert.ok(isFurnitureUnlocked(n, "induction"));
  assert.equal(n.meta.stats.served, 120);
  assert.equal(n.meta.stats.stores, 2);
  assert.equal(n.friendships["town:ruby"].hearts, 4);
  assert.equal(n.closure, null);

  const v = closeStoreVoluntarily(n);
  assert.equal(v.meta.stats.stores, 3);
});

test("v3 perks: points unlock, only equipped perks apply, 2 slots base and 3 after C-03", () => {
  const s = createCleanState();
  s.day = 10;
  assert.equal(unlockPerk(s, "lease").reason, "points");
  s.meta.perks.points = 3;
  assert.ok(unlockPerk(s, "lease").ok);
  assert.ok(unlockPerk(s, "bios").ok);
  assert.ok(unlockPerk(s, "chef").ok);
  assert.equal(unlockPerk(s, "grit").ok, false, "hidden perk cannot be bought");

  const rentBefore = computeFixedCosts(s).rent;
  assert.equal(hasPerk(s, "lease"), false);
  assert.ok(equipPerk(s, "lease").ok);
  assert.equal(computeFixedCosts(s).rent, Math.round(rentBefore * 0.9));
  assert.ok(equipPerk(s, "bios").ok);
  assert.equal(perkSlots(s), 2);
  assert.equal(equipPerk(s, "chef").reason, "slots");

  s.econ.profitStreak = 7;
  evaluateAchievements(s);
  assert.ok(s.meta.achv.done["C-03"]);
  assert.equal(perkSlots(s), 3);
  assert.ok(equipPerk(s, "chef").ok);
  assert.ok(unequipPerk(s, "lease").ok);
  assert.equal(hasPerk(s, "lease"), false);
});

test("v3 achievements: milestone, day-close challenge and hidden rewards change gameplay", () => {
  const s = createCleanState();
  s.gold = 100_000;
  unlockZone(s, "solo");
  unlockZone(s, "couple");
  assert.ok(s.meta.achv.done["M-03"]);
  assert.equal(s.meta.perks.points, 1);
  assert.ok(s.events.some((e) => e.kind === "achv"));

  // C-04: 알바 없이 순이익 500G 이상
  const c4 = createCleanState();
  c4.ledger.inc.pc = 800;
  closeEmptyDay(c4);
  assert.ok(c4.meta.achv.done["C-04"]);
  assert.ok(isFurnitureUnlocked(c4, "self_kiosk"));

  // H-02 + C-06: −400G 이하로 떨어졌다가 3일 안에 회복
  const h = createCleanState();
  h.day = 10;
  h.gold = -150;
  closeEmptyDay(h); // 고정비로 더 깊어짐
  assert.ok(h.gold < 0 && h.econ.negSinceDay === 10);
  // 다음 날: −450G 바닥을 찍은 뒤 하루 매출 2,000G (장부와 잔고를 함께 반영)
  h.econ.lowestGold = -450;
  h.ledger.inc.pc = 2000;
  h.gold = -450 + 2000;
  closeEmptyDay(h);
  assert.ok(h.gold >= 0);
  assert.ok(h.meta.achv.done["C-06"]);
  assert.ok(h.meta.achv.done["H-02"]);
  assert.ok(h.meta.perks.unlocked.includes("grit"));

  // C-05 PERFECT 10연속 → 황금 국자 (PERFECT 구간 확장)
  const c5 = createCleanState();
  for (let i = 0; i < 10; i++) {
    c5.seatStates["st-0"] = { occupantId: "c", need: "order", recipeId: "cup_ramen", vip: false, dirty: false };
    resolveSeatAction(c5, "st-0", { cookQuality: "perfect", now: i * 100_000 });
  }
  assert.ok(c5.meta.achv.done["C-05"]);
  assert.equal(placeFurniture(c5, "golden_ladle", 24, 18).ok, true);
  assert.deepEqual(getCookingSpecFor(c5, "cup_ramen").perfectRange, [37, 63]);

  // 모든 업적은 진행도를 계산할 수 있어야 한다
  for (const def of ACHIEVEMENTS) {
    const p = achievementProgress(s, def);
    assert.ok(Number.isFinite(p.cur) && p.goal > 0, def.id);
  }
});

test("v3 closing time: seated guests pay for the time they used, walking guests leave, refunds still apply", () => {
  const s = createCleanState();
  s.seatStates["st-0"] = { occupantId: "a", need: null, dirty: false };
  s.seatStates["st-1"] = { occupantId: "b", need: "repair", dirty: false };
  s.seatStates["st-2"] = { occupantId: "c", need: null, dirty: false };
  s.customers.push(
    { id: "a", seatId: "st-0", state: "sitting", elapsed: 10, stayDuration: 20, sat: 70, lines: [] },
    { id: "b", seatId: "st-1", state: "sitting", elapsed: 10, stayDuration: 20, sat: 70, lines: [] },
    { id: "c", seatId: "st-2", state: "entering", elapsed: 0, stayDuration: 20, sat: 70, lines: [] },
  );
  closeShop(s);
  assert.equal(s.ledger.inc.pc, Math.round(10 * (10 * 4.6 / 60)));
  assert.equal(s.ledger.lostBy.repair, 1);
  assert.equal(s.customers.length, 0);
  assert.equal(s.seatStates["st-2"].occupantId, null);
  closeShop(s); // idempotent
  assert.equal(s.ledger.inc.pc, 8);
});

test("v3 furniture: reward items stay locked until earned", () => {
  const s = createCleanState();
  s.gold = 5000;
  assert.equal(placeFurniture(s, "pro_cooler", 24, 18).reason, "locked");
  s.meta.unlocks.furniture.push("pro_cooler");
  assert.equal(placeFurniture(s, "pro_cooler", 24, 18).ok, true);
});

test("v3 attendance uses the real date: once per day, streak, coupon every 7th day makes furniture free", () => {
  const s = createCleanState();
  assert.ok(claimAttendance(s, "2026-12-01").ok);
  assert.equal(claimAttendance(s, "2026-12-01").ok, false);
  // 게임 일차를 넘겨도 다시 받을 수 없음 (조기 정산 파밍 방지)
  closeEmptyDay(s);
  assert.equal(claimAttendance(s, "2026-12-01").ok, false);
  for (let d = 2; d <= 7; d++) claimAttendance(s, `2026-12-0${d}`);
  assert.equal(s.meta.attendance.streak, 7);
  assert.equal(s.meta.coupons, 1);
  const gold = s.gold;
  const r = placeFurniture(s, "bookshelf", 24, 18);
  assert.equal(r.coupon, true);
  assert.equal(s.gold, gold);
  assert.equal(s.meta.coupons, 0);
  // 연속이 끊기면 1부터
  assert.equal(claimAttendance(s, "2026-12-20").streak, 1);
  assert.ok(s.ledger.inc.quest > 0);
});

test("v3 quests: tiered pool, count quests are claimable, close quests are judged and paid at close", () => {
  for (const tier of [0, 1, 2]) assert.ok(QUEST_POOL.filter((q) => q.tier === tier).length >= 4);
  assert.equal(new Set(rollQuests(1, 5).map((q) => q.id)).size, 2, "하루 2개 (12-14 개선 계획 ③)");
  assert.ok(rollQuests(12, 7).every((q) => q.id.startsWith("g_")));
  assert.ok(rollQuests(12, 3).every((q) => q.id.startsWith("b_")), "레벨이 높아도 첫 주 초반은 브론즈 (BALANCE.unlockDay)");

  const s = createCleanState();
  s.quests = [{ id: "b_serve6", claimed: false }, { id: "b_sat70", claimed: false }];
  s.ledger.served = 6;
  const q = listQuests(s).find((x) => x.id === "b_serve6");
  assert.equal(q.ready, true);
  assert.ok(claimQuest(s, "b_serve6").ok);
  assert.equal(claimQuest(s, "b_serve6").ok, false);
  assert.equal(claimQuest(s, "b_sat70").ok, false, "close quests cannot be claimed early");

  s.ledger.satSum = 80 * 10;
  s.ledger.satN = 10;
  const sum = computeDaySummary(s);
  assert.deepEqual(sum.quests.map((x) => [x.id, x.ok]), [["b_sat70", true]]);
  assert.equal(sum.questGold, 45);
});

test("v2 → v3 migration keeps progress, moves earnings to legacy, retro-grants milestones and ramps costs", () => {
  const v2 = createCleanState();
  // v2 형태로 되돌림
  const raw = JSON.parse(JSON.stringify(v2));
  raw.version = 2;
  delete raw.ledger; delete raw.econ; delete raw.meta; delete raw.perksEquipped; delete raw.closure;
  Object.assign(raw, {
    gold: 15_000, totalEarned: 120_000, day: 40, level: 22,
    unlockedZones: ["starter", "solo", "couple", "guild"],
    staffHired: { cat_server: 3, bear_cleaner: 3, tech_squirrel: 2, dog_manager: 2 },
    stats: { served: 900, cleaned: 400, repaired: 80, attendanceDay: 40 },
    dayLedger: { seats: 300, orders: 200, repairClean: 50, bonus: 55, staffWage: 0, served: 12, cleaned: 4, repaired: 1 },
    quests: [{ id: "serve", title: "손님 간식 주문 서빙", goal: 3, gold: 55, hearts: 8, exp: 35, progress: 1, claimed: false }],
    customers: [{ id: "c1", townId: "town:ruby", seatId: "st-0", state: "sitting", x: 1, y: 1, stayDuration: 20, elapsed: 3 }],
  });

  const { state: s, migratedFrom } = migrateSave(raw);
  assert.equal(migratedFrom, 2);
  assert.equal(s.version, 3);
  assert.equal(s.gold, 15_000);
  assert.equal(s.day, 40);
  assert.equal(s.unlockedZones.length, 4);
  assert.equal(s.totalEarned, 0, "v3 ranking score starts from zero");
  assert.equal(s.meta.legacy.totalEarned, 120_000);
  assert.equal(s.meta.migrationNotice, true);
  assert.equal(s.ledger.inc.pc, 300);
  assert.equal(s.ledger.inc.snack, 200);
  assert.ok(s.quests.every((q) => !("title" in q)), "old quests are re-rolled");
  assert.equal(s.customers[0].sat, 70);
  assert.ok(Array.isArray(s.customers[0].lines));

  // 소급: M-02(서빙 300), M-03, M-05, M-06(누적 12만), M-07(알바 4종) → 특성 포인트는 최대 2
  for (const id of ["M-02", "M-03", "M-05", "M-06", "M-07"]) assert.ok(s.meta.achv.done[id], id);
  assert.equal(s.meta.achv.done["M-01"], undefined, "guest count was not tracked in v2");
  assert.equal(s.meta.perks.points, 2);
  assert.equal(s.events.length, 0, "retro achievements do not toast");

  // 고정비 50% → 75% → 100%, 개업 임대료 유예는 없음
  const full = (() => { const t = migrateSave(raw).state; t.econ.migrationCloses = 99; return computeFixedCosts(t); })();
  const factors = [];
  for (let i = 0; i < 3; i++) {
    factors.push(Math.round((computeFixedCosts(s).wage / full.wage) * 100) / 100);
    s.gold = 50_000;
    closeEmptyDay(s);
  }
  assert.deepEqual(factors, [0.5, 0.75, 1]);

  // v3 세이브 재로드는 그대로
  const again = migrateSave(JSON.parse(serializeSave(s)));
  assert.equal(again.migratedFrom, null);
  assert.equal(again.state.meta.legacy.totalEarned, 120_000);
  assert.equal(migrateSave({ version: 1 }), null);
  assert.equal(migrateSave(null), null);
});

test("v3 save serialization strips derived data and stays under the server limit", () => {
  const s = createCleanState();
  s.customers.push({ id: "c1", townId: "town:ruby", lines: ["a", "b"], seatId: "st-0" });
  for (let i = 0; i < 40; i++) s.econ.history.push({ d: i, i: [1, 2, 3, 4, 5], e: [1, 2, 3, 4, 5, 6, 7], net: 1, sat: 70, g: 1, l: 0 });
  const out = serializeSave(s);
  assert.ok(out.length < SAVE_SOFT_LIMIT);
  const parsed = JSON.parse(out);
  assert.equal(parsed.customers[0].lines, undefined);
  assert.equal(parsed.econ.history.length, 14);
  assert.deepEqual(parsed.events, []);
});

test("v3 ranking: only version ≥ 3 saves rank, malformed state_json never breaks the query", async () => {
  assert.equal(sanitizeStateJson("{bad"), "{}");
  assert.equal(sanitizeStateJson("[1]"), "{}");
  assert.equal(sanitizeStateJson('{"version":3}'), '{"version":3}');

  let DatabaseSync;
  try {
    ({ DatabaseSync } = await import("node:sqlite"));
  } catch {
    return; // node:sqlite 미지원 런타임에서는 SQL 실행 검사를 건너뜀
  }
  const db = new DatabaseSync(":memory:");
  db.exec(`CREATE TABLE cafe_tycoon_saves (member_id TEXT PRIMARY KEY, shop_name TEXT, owner_name TEXT, avatar TEXT,
    level INTEGER, gold INTEGER, hearts INTEGER, day INTEGER, season TEXT, reputation REAL, total_earned INTEGER,
    state_json TEXT, updated_at INTEGER, save_version INTEGER NOT NULL DEFAULT 3, equipped_title TEXT NOT NULL DEFAULT '')`);
  const ins = db.prepare("INSERT INTO cafe_tycoon_saves VALUES (?, ?, 'o', 'a', 1, 0, 0, 1, 'spring', 3, ?, ?, 0, ?, ?)");
  ins.run("a", "v2 부자", 999_999, '{"version":2}', 2, "");
  ins.run("b", "v3 새싹", 1200, '{"version":3}', 3, "");
  ins.run("c", "깨진 세이브", 5_000_000, "{not json", 0, "");
  ins.run("d", "버전 없음", 7000, "{}", 2, "");
  ins.run("e", "v3 고수", 4800, '{"version":3,"gold":-20}', 3, "골목대장");
  const rows = db.prepare(RANKING_SQL).all();
  assert.deepEqual(rows.map((r) => r.shop_name), ["v3 고수", "v3 새싹"]);

  const d1 = {
    async batch(stmts) { return Promise.all(stmts.map((s) => s.run())); },
    prepare(sql) {
      const bound = (...args) => ({
        async all() {
          if (/SELECT save_version, equipped_title/i.test(sql) || /SELECT member_id,/i.test(sql)) {
            return { results: db.prepare(sql).all(...args) };
          }
          return { results: [] };
        },
        async run() { return { meta: { changes: 0 } }; },
        async first() { return null; },
      });
      return { ...bound(), bind: (...args) => bound(...args) };
    },
  };
  const apiRows = await listTycoonRankings(d1, "e");
  assert.equal(apiRows.length, 2);
  assert.equal(apiRows[0].isMine, true);
  assert.equal(apiRows[0].equipped_title, "골목대장");
  assert.equal(apiRows[1].isMine, false);
  for (const row of apiRows) {
    assert.equal("member_id" in row, false);
    assert.equal("store_id" in row, false);
  }
});

test("v3 balance targets: overnight cleaning restores traffic, idle still closes, average stays solvent", () => {
  for (const seed of [7, 11, 23]) {
    const idle = runPolicy("idle", { days: 14, seed });
    const closedAt = idle.rows.findIndex((r) => r.day === "폐업");
    // 4일차까지 연장된 개업 유예 + 초반 정원 확대로 순수 방치 폐업은 7~13일차(인덱스 7..13)에 일어난다
    assert.ok(closedAt >= 7 && closedAt <= 13, `idle seed ${seed} closure index ${closedAt}`);
    assert.ok(idle.rows.slice(0, closedAt).every((r) => r.guests > 0), `idle seed ${seed} admits customers each day`);
    assert.ok(idle.rows.slice(0, 2).every((r) => r.gold > 0), "no bankruptcy during the grace days");
    const avg = runPolicy("average", { days: 8, seed });
    assert.ok(avg.rows.every((r) => r.day !== "폐업"), `average seed ${seed} survives`);
    assert.ok(avg.rows.slice(1).reduce((t, r) => t + r.net, 0) > 0, `average seed ${seed} profitable overall`);
  }
  // 「보통 플레이는 둘째 날부터 흑자」는 시드 3개의 하루하루로 보면 난수 순서만 바뀌어도 깨진다(12-13 시간 충전 추가 때 seed 23 4일차 −66G).
  // 그래서 시드 24개 × 7일로 본다: 적자·본전인 날 5% 이하, 하루 평균 순이익 250G 이상 (12-13 실측: 3.6% · 311G, 추가 전 2.4% · 306G)
  let days = 0, bad = 0, netSum = 0;
  for (let seed = 1; seed <= 24; seed++) {
    for (const r of runPolicy("average", { days: 8, seed }).rows.slice(1)) {
      if (r.day === "폐업") continue;
      days += 1; netSum += r.net; if (r.net <= 0) bad += 1;
    }
  }
  assert.ok(bad / days <= 0.05, `average non-positive days ${bad}/${days}`);
  assert.ok(netSum / days >= 250, `average daily net ${Math.round(netSum / days)}`);

  // 첫날 순이익은 시드마다 600~1100G로 흔들려 시드 하나로는 난수 순서만 바뀌어도 깨진다 (12-13: 30시드 평균 789G → 시간 충전 뒤 831G).
  // 그래서 시드 8개 평균으로 본다. 상한 900G = 「첫날부터 너무 쉽지 않게」
  const day1 = [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => runPolicy("perfect", { days: 1, seed }).rows[0].net);
  const day1Avg = day1.reduce((a, b) => a + b, 0) / day1.length;
  assert.ok(day1Avg >= 300 && day1Avg <= 900, `perfect day1 avg net ${Math.round(day1Avg)} (${day1.join(", ")})`);

  const over = runPolicy("overhire", { days: 4 });
  const per = runPolicy("perfect", { days: 4 });
  const sumNet = (r) => r.rows.reduce((a, x) => a + (x.net || 0), 0);
  assert.ok(sumNet(over) < sumNet(per), "hiring every staff early costs more than it earns");
});

test("v3 modules contain no system emoji (Phase 3 extends this to all UI files)", () => {
  const pictographic = /\p{Extended_Pictographic}/u;
  for (const f of ["tycoon-balance.mjs", "tycoon-economy.mjs", "tycoon-achievements.mjs", "tycoon-quests.mjs", "tycoon-save.mjs"]) {
    const src = readFileSync(new URL(`public/${f}`, root), "utf8");
    assert.equal(pictographic.test(src), false, f);
  }
});

test("하루 미션 2개(12-14 개선 계획 ③): 빠진 갈래 미션 몫을 남은 갈래 미션 보상에 얹는다", async () => {
  const { questReward, BRANCH_REWARD_MULT } = await import("../public/tycoon-quests.mjs");
  const core = QUEST_POOL.find((q) => q.branch === "core");
  const branch = QUEST_POOL.find((q) => q.branch && q.branch !== "core");
  assert.deepEqual(questReward(core), { gold: core.gold, hearts: core.hearts, exp: core.exp }, "기본 미션은 그대로");
  assert.equal(questReward(branch).gold, Math.round(branch.gold * BRANCH_REWARD_MULT));
  const s = createCleanState();
  s.quests = [{ id: branch.id, claimed: false }];
  assert.equal(listQuests(s)[0].gold, questReward(branch).gold, "화면에 보이는 보상도 같은 값");
});
