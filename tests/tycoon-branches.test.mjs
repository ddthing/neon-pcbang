// 2호점 1단계: 엔진 (docs/second-shop-plan.md)
import test from "node:test";
import assert from "node:assert/strict";
import { createCleanState, ZONES, startBusinessDay, stepSimulation, completeDay, startNewStore } from "../public/tycoon-engine.mjs";
import { serializeSave, migrateSave } from "../public/tycoon-save.mjs";
import { applyStagingSeed } from "../public/tycoon-staging-seed.mjs";
import {
  BRANCH, OWNER_KEYS, canOpenBranch, openBranch, switchBranch, settleAwayBranches, awayDailyIncome,
  shiftShopDays, shopPart, ownerTotalEarned, closeActiveBranch, normalizeBranches,
  nextOpenCost, awayRateFor, usedDistricts, shopCount,
} from "../public/tycoon-branches.mjs";

let clock = 0;
const T0 = Date.UTC(2026, 11, 14, 3);
function runDays(st, n) {
  for (let d = 0; d < n; d++) {
    st.gold = Math.max(st.gold, 3000);
    if (st.dayPhase === "prep") {
      const r = startBusinessDay(st);
      if (!r?.ok && r?.reason === "holiday") { completeDay(st, { nextPhase: "prep", holiday: true }); continue; }
    }
    let g = 0;
    while (st.dayPhase !== "prep" && g++ < 20000) {
      stepSimulation(st, 0.25, T0 + (clock++) * 250);
      if (st.dayPhase === "closing") completeDay(st, { nextPhase: "prep" });
    }
  }
}
function grownShop(days = 12) {
  const s = createCleanState({ dayPhase: "prep" });
  applyStagingSeed(s, "landmark");
  s.unlockedZones = ZONES.map((z) => z.id);
  runDays(s, days);
  s.gold = 40_000;
  return s;
}
const reload = (s) => migrateSave(JSON.parse(serializeSave(s))).state;

test("2호점 조건: 동네 명소, 1층 구역 전부, 개업 자금, 준비 시간", () => {
  const s = grownShop(2);
  assert.deepEqual(canOpenBranch(s), { ok: true });
  assert.equal(canOpenBranch({ ...s, gold: BRANCH.openCost - 1 }).reason, "gold");
  assert.equal(canOpenBranch({ ...s, unlockedZones: ["starter"] }).reason, "zones");
  assert.equal(canOpenBranch({ ...s, dayPhase: "open" }).reason, "phase");
  assert.equal(canOpenBranch({ ...s, meta: { ...s.meta, shopRank: { id: "town" } } }).reason, "rank");
  assert.equal(openBranch(s, { district: s.market.district }).reason, "district", "1호점과 같은 상권은 안 된다");
  assert.equal(openBranch(s, { district: "academy" }).ok, true);
  assert.equal(canOpenBranch(s).reason, "branchRank", "3호점은 2호점이 자리 잡은 뒤에");
});

test("2호점을 내면 개업 자금이 빠지고, 오늘 개업한 빈 매장이 비워 둔 가게로 들어간다", () => {
  const s = grownShop(3);
  const gold = s.gold;
  const r = openBranch(s, { district: "office", shopName: "역전 PC방" });
  assert.equal(r.id, "b2");
  assert.equal(s.gold, gold - BRANCH.openCost);
  const b = s.branches[0];
  assert.equal(b.shop.shopName, "역전 PC방");
  assert.deepEqual(b.shop.unlockedZones, ["starter"]);
  assert.equal(b.shop.market.district, "office");
  assert.equal(b.shop.econ.openDay, s.day, "개업일은 오늘");
  assert.equal(b.shop.occasions.startDay, s.day);
  assert.equal(b.shop.shopMeta.shopRank.id, "alley", "가게 등급은 처음부터");
  assert.equal(b.shop.totalEarned, 0);
  for (const k of OWNER_KEYS) if (k !== "events") assert.ok(!(k in b.shop), `사장님 칸 ${k} 은 가게에 없다`);
});

test("가게를 옮기면 사장님 기록은 그대로, 가게는 바뀌고, 돌아오면 떠날 때 모습 그대로", () => {
  const a = grownShop(5);
  openBranch(a, { district: "academy" });
  const before = shopPart(a);
  const sw = switchBranch(a, "b2");
  assert.equal(sw.ok, true);
  const b = reload(sw.state);
  assert.equal(b.activeBranch, "b2");
  assert.equal(b.gold, a.gold);
  assert.equal(b.day, a.day);
  assert.equal(b.level, a.level);
  assert.deepEqual(b.meta.achv, a.meta.achv);
  assert.deepEqual(b.meta.unlocks.titles, a.meta.unlocks.titles);
  assert.deepEqual(b.unlockedZones, ["starter"]);
  assert.equal(b.meta.shopRank.id, "alley");
  assert.deepEqual(b.customers, []);
  assert.equal(b.branches[0].id, "b1");
  // 바로 돌아오면(0일) 1호점은 날짜까지 그대로
  const back = switchBranch(b, "b1");
  const a2 = back.state;
  assert.equal(a2.meta.shopRank.id, a.meta.shopRank.id);
  assert.deepEqual(a2.unlockedZones, a.unlockedZones);
  assert.deepEqual(shopPart(a2).placedFurniture, before.placedFurniture);
  assert.deepEqual(shopPart(a2).rival, before.rival);
  assert.equal(a2.branches[0].id, "b2");
});

test("가게는 준비 시간에만, 시나리오 중엔 옮길 수 없다", () => {
  const a = grownShop(2);
  openBranch(a, { district: "campus" });
  assert.equal(switchBranch({ ...a, dayPhase: "open" }, "b2").reason, "phase");
  assert.equal(switchBranch({ ...a, scenario: { id: "x" } }, "b2").reason, "scenario");
  assert.equal(switchBranch(a, "b9").reason, "missing");
});

test("비워 둔 가게 수입: 최근 7일 평균 순이익의 60%, 마이너스면 0, 쉬는 날은 0", () => {
  const hist = (nets) => ({ econ: { history: nets.map((net, i) => ({ d: i + 1, net })) } });
  assert.equal(awayDailyIncome(hist([99999, 700, 700, 700, 700, 700, 700, 700])), 420, "최근 7일만 본다");
  assert.equal(awayDailyIncome(hist([500, 500, 500, 500, 500, 500, 500])), 300);
  assert.equal(awayDailyIncome(hist([-800, -800, -800])), 0);
  assert.equal(awayDailyIncome(hist([])), 0);
  const s = { gold: 100, branches: [{ id: "b2", shop: { totalEarned: 10, ...hist([1000, 1000]) }, awayDays: 0, awayEarned: 0 }] };
  assert.equal(settleAwayBranches(s), 600);
  assert.equal(s.gold, 700);
  assert.equal(s.branches[0].awayDays, 1);
  assert.equal(s.branches[0].awayEarned, 600);
  assert.equal(s.branches[0].shop.totalEarned, 610, "랭킹 합계에 들어간다");
  assert.equal(settleAwayBranches(s, { holiday: true }), 0);
  assert.equal(s.branches[0].awayDays, 2, "쉬는 날도 멈춘 날수에는 센다");
  assert.equal(ownerTotalEarned({ totalEarned: 5, branches: s.branches }), 615);
});

test("하루 마감(completeDay)이 비워 둔 가게를 정산한다", () => {
  const a = grownShop(2);
  openBranch(a, { district: "academy" });
  a.branches[0].shop.econ.history = [{ d: 1, net: 2000 }];
  const g = a.gold;
  runDays(a, 1);
  assert.equal(a.branches[0].awayDays, 1);
  assert.equal(a.branches[0].awayEarned, 1200);
  assert.ok(a.gold !== g);
});

test("돌아올 때 날짜 칸만 비운 날수만큼 미루고, 지난 기록은 그대로 둔다", () => {
  const shop = {
    tax: { bill: { dueDay: 12, week: 1 }, cur: { week: 1, days: 4 } },
    rival: { nextMoveDay: 15, openDay: 3, promo: { until: 11 } },
    econ: { openDay: 1, history: [{ d: 9, net: 5, day: 9 }] },
    occasions: { nextVisitDay: 20, timeline: [{ d: 1, day: 1 }], done: { "open:30": 30 } },
    ledger: { day: 10 }, stats: { bestDay: 9 },
    staffMgmt: { records: { s1: { offDay: 11, fatigue: 3 } } },
  };
  const moved = shiftShopDays(shop, 5);
  assert.equal(shop.tax.bill.dueDay, 17, "세금 마감도 미뤄져 가산세가 붙지 않는다");
  assert.equal(shop.tax.cur.days, 4, "날수 세기는 날짜가 아니다");
  assert.equal(shop.rival.nextMoveDay, 20);
  assert.equal(shop.rival.promo.until, 16);
  assert.equal(shop.occasions.nextVisitDay, 25);
  assert.equal(shop.staffMgmt.records.s1.offDay, 16);
  assert.equal(shop.econ.history[0].day, 9, "지난 장부는 그대로");
  assert.equal(shop.occasions.timeline[0].day, 1, "연표는 그대로");
  assert.equal(shop.occasions.done["open:30"], 30);
  assert.equal(shop.ledger.day, 10);
  assert.ok(moved.includes("tax.bill.dueDay"));
});

// 새 날짜 칸이 생기면 여기서 걸린다: 미뤄도 되는 「날짜」인지 보고 목록에 더한다
const APPROVED_SHIFT = new Set([
  "ads.day", "econ.openDay", "econ.negSinceDay", "event.day", "eventsMeta.lastPowerDay", "eventsMeta.releaseNext.day", "eventsMeta.releaseUntil",
  "floors.3.closedDay", "market.curfewDay", "market.patch.day", "market.trendShift.day", "market.trendShiftAttemptDay", "noiseEscalation.day",
  "occasions.buff.until", "occasions.firstRegularDay", "occasions.nextVisitDay", "occasions.startDay", "occasions.visit.day", "occasions.anniv.day",
  "rival.announceDay", "rival.nextMoveDay", "rival.openDay", "rival.promo.until", "rival.campaign.until", "rival.match.day",
  "snack.trends.day", "stories.active.cameDay", "tax.bill.dueDay", "pricing.active.startDay", "pricing.active.untilDay", "pricing.promo.day",
  "ads.buffs.guestBoostDay", "ads.buffs.cookBoostDay", "ads.buffs.interestWaiverDay", "ads.buffs.wageWaiverDay", "staffMgmt.records.*.offDay",
  "guide.day", "eventsMeta.releaseSeason", "occasions.openDay", "marketing.cooldownUntil{}", "stories.active.from",
]);
test("미루는 날짜 칸은 확인한 목록 안에서만 (오래 돌린 가게)", () => {
  const a = grownShop(25);
  openBranch(a, { district: "campus" });
  const paths = [...shiftShopDays(shopPart(a), 1), ...shiftShopDays(JSON.parse(JSON.stringify(a.branches[0].shop)), 1)]
    .map((p) => p.replace(/^staffMgmt\.records\.[^.]+\./, "staffMgmt.records.*.").replace(/\[\]/g, ""));
  const unknown = [...new Set(paths)].filter((p) => !APPROVED_SHIFT.has(p));
  assert.deepEqual(unknown, []);
});

test("두 가게를 오가며 60일: 예외 없이, 골드와 날짜가 이어지고 저장도 한도 안", () => {
  let s = grownShop(10);
  openBranch(s, { district: "academy" });
  for (let round = 0; round < 6; round++) {
    const to = s.activeBranch === "b2" ? "b1" : "b2";
    const day = s.day;
    const r = switchBranch(s, to);
    assert.equal(r.ok, true);
    s = reload(r.state);
    assert.equal(s.day, day);
    runDays(s, 10);
    assert.ok(Number.isFinite(s.gold));
  }
  assert.equal(s.branches.length, 1);
  assert.ok(serializeSave(s).length < 120_000);
  assert.ok(ownerTotalEarned(s) >= s.totalEarned);
});

test("저장을 불러와도 2호점이 남고, 깨진 항목은 버린다", () => {
  const a = grownShop(2);
  openBranch(a, { district: "academy" });
  const r = reload(a);
  assert.equal(r.branches.length, 1);
  assert.equal(r.branches[0].shop.market.district, "academy");
  const bad = normalizeBranches({ activeBranch: "b1", branches: [{ id: "b1", shop: {} }, { id: "x", shop: {} }, { id: "b2", shop: null }, { id: "b3", shop: {}, awayDays: -2, awayEarned: NaN }, { id: "b4", shop: {} }, { id: "b5", shop: {} }, { id: "b6", shop: {} }] });
  assert.equal(bad.branches.length, 3, "비워 둔 가게는 3곳까지 (가게 4곳)");
  assert.deepEqual(bad.branches.map((b) => b.id), ["b3", "b4", "b5"]);
  assert.equal(bad.branches[0].id, "b3");
  assert.equal(bad.branches[0].awayDays, 0);
  assert.equal(bad.branches[0].awayEarned, 0);
});

test("폐업: 다른 가게가 있으면 그 가게로 옮기고, 달력·사장님 기록은 그대로, 빚은 0으로 (검수 1)", () => {
  const a = grownShop(2);
  openBranch(a, { district: "academy" });
  const c = closeActiveBranch(a);
  assert.equal(c.ok, true);
  assert.equal(c.state.activeBranch, "b2");
  assert.deepEqual(c.state.branches, []);
  assert.equal(closeActiveBranch(c.state).reason, "last");
  a.esports = { team: "길모퉁이", fans: 120 };
  a.seasonIndex = 3;
  a.gold = -700;
  a.closure = { reason: "debt", day: a.day };
  const day = a.day;
  const n = startNewStore(a, {});
  assert.equal(n.activeBranch, "b2", "닫은 가게 대신 2호점으로 옮겨 간다");
  assert.deepEqual(n.branches, []);
  assert.equal(n.day, day, "달력이 1일로 돌아가지 않는다");
  assert.equal(n.seasonIndex, 3);
  assert.equal(n.esports.fans, 120, "e스포츠 팀은 사장님 몫");
  assert.equal(n.gold, 0, "빚은 닫은 가게 정리로 갚고 0부터");
  assert.equal(n.closure, null);
  // 마지막 가게면 지금처럼 새 매장
  const solo = startNewStore(n, {});
  assert.equal(solo.day, 1);
  assert.equal(solo.branches, undefined);
});

test("랭킹 누적 매출은 모든 가게 합이고, 서버도 같은 값을 읽는다 (검수 2)", async () => {
  const { ownerTotalEarned } = await import("../public/tycoon-branches.mjs");
  const { clampRankProgress } = await import("../lib/cafe-tycoon.mjs");
  const a = grownShop(5);
  openBranch(a, { district: "academy" });
  a.totalEarned = 40_000;
  a.branches[0].shop.totalEarned = 9_000;
  assert.equal(ownerTotalEarned(a), 49_000);
  const r = switchBranch(a, "b2");
  assert.equal(ownerTotalEarned(r.state), 49_000, "가게를 옮겨도 합은 그대로 (서버가 새 매장으로 착각하지 않음)");
  // 두 가게면 하루 상한도 두 배
  const prev = { day: 10, total_earned: 100_000, updated_at: 0 };
  const one = clampRankProgress({ day: 11, totalEarned: 160_000 }, prev, 10 ** 9, null, 1);
  const two = clampRankProgress({ day: 11, totalEarned: 160_000 }, prev, 10 ** 9, null, 2);
  assert.ok(two.totalEarned > one.totalEarned);
});

test("사장님 한 명에게 한 번인 보상은 2호점에서 다시 받지 않는다 (검수 3, 4)", () => {
  const a = grownShop(5);
  a.meta.stats.guests = 6000;
  a.meta.shopRank.reached = { ...a.meta.shopRank.reached, landmark: 3 };
  openBranch(a, { district: "academy" });
  const occ = a.branches[0].shop.occasions;
  assert.equal(occ.done["guests:1000"], 0);
  assert.equal(occ.done["guests:5000"], 0);
  assert.equal(occ.done["guests:10000"], undefined, "아직 못 넘은 기념일은 남는다");
  assert.equal(occ.done["regular:365"], 0, "첫 단골 1주년은 1호점이 맡는다");
  assert.equal(occ.openDay, a.day, "2호점 개업 n일은 2호점 개업일부터");
  assert.ok(a.meta.rankRewarded.landmark != null, "1호점에서 받은 등급 보상이 기록된다");
  // 1호점에서 1만 명을 넘긴 뒤 옮기면 2호점은 그 기념일을 다시 주지 않는다
  a.occasions.done["guests:10000"] = a.day;
  const r = switchBranch(a, "b2");
  assert.equal(r.state.occasions.done["guests:10000"], 0);
});

test("옮긴 날 장부는 새 잔고로, 하루 횟수는 사장님 몫 (검수 6, 8)", () => {
  const a = grownShop(5);
  openBranch(a, { district: "academy" });
  a.ads = { ...(a.ads || {}), todayCount: 3 };
  a.lab = { day: a.day, tries: 2 };
  const r = switchBranch(a, "b2");
  assert.equal(r.state.ledger.openingGold, r.state.gold);
  assert.equal(r.state.ads.todayCount, 3, "광고 횟수가 가게를 옮겨도 이어진다");
  assert.equal(r.state.lab.tries, 2);
  r.state.meta.marker = 1;
  assert.equal(a.meta.marker, undefined, "새 state 가 넘겨준 state 와 칸을 나눠 쓰지 않는다");
});

test("비워 둔 가게 수입은 영업 이익만 (미션 보상·이벤트·대출은 빼고, 검수 5)", () => {
  const shop = { econ: { history: [
    { d: 1, net: 900, i: [500, 200, 0, 50, 400, 300], e: [100, 50, 20, 80, 30, 0, 0, 0] },
  ] } };
  // 영업 이익 = (500+200+0+50) − (100+50+20+80+30) = 470 → × 0.6
  assert.equal(awayDailyIncome(shop), Math.round(470 * BRANCH.awayRate));
  assert.equal(awayDailyIncome({ econ: { history: [{ d: 1, net: 100 }] } }), Math.round(100 * BRANCH.awayRate), "칸별 기록이 없는 옛 줄은 순이익");
});

test("날짜 표 칸(광고 쿨다운)과 신작 시즌도 함께 미룬다 (검수 9)", () => {
  const shop = { marketing: { cooldownUntil: { flyer: 12, sns: 15 } }, eventsMeta: { releaseSeason: 9, releaseUntil: 14 } };
  shiftShopDays(shop, 5);
  assert.deepEqual(shop.marketing.cooldownUntil, { flyer: 17, sns: 20 });
  assert.equal(shop.eventsMeta.releaseSeason, 14);
  assert.equal(shop.eventsMeta.releaseUntil, 19);
});

test("팀 경기장은 어느 가게에 지어도 팀 전력에 들어간다 (검수 7)", async () => {
  const { teamPower } = await import("../public/tycoon-esports.mjs");
  const players = Array.from({ length: 5 }, (_, i) => ({ id: `p${i}`, skill: 50 }));
  const base = { esports: { founded: true, players }, floors: {} };
  const without = teamPower(base);
  const away = { ...base, branches: [{ id: "b2", shop: { floors: { 3: { built: { esports_arena: true } } } } }] };
  assert.ok(teamPower(away) > without, "2호점에 지은 경기장도 홈경기 보너스");
});

test("1호점도 개업 n일을 자기 날수로: 오래 비워 둬도 기념일을 잃지 않는다 (재검수 1)", () => {
  const a = grownShop(3);
  openBranch(a, { district: "academy" });
  assert.equal(a.occasions.openDay, 1);
  const away = switchBranch(a, "b2").state;
  // 2호점에서 120일 보낸 뒤 1호점으로
  away.branches[0].awayDays = 120;
  const back = switchBranch(away, "b1").state;
  assert.equal(back.occasions.openDay, 121, "개업일이 비운 날수만큼 미뤄진다");
  assert.equal(back.occasions.done["open:100"], undefined, "100일 기념일이 지나간 것으로 버려지지 않는다");
});

test("가게를 닫아도 랭킹 누적 매출은 줄지 않는다 (재검수 2)", () => {
  const a = grownShop(3);
  openBranch(a, { district: "academy" });
  a.totalEarned = 30_000;
  a.branches[0].shop.totalEarned = 5_000;
  const before = ownerTotalEarned(a);
  const c = closeActiveBranch(a);
  assert.equal(ownerTotalEarned(c.state), before);
});

test("switchBranch 는 넘겨준 state 를 바꾸지 않고, 깨진 activeBranch 는 진짜 b1 가게를 지킨다 (재검수 7)", () => {
  const a = grownShop(3);
  openBranch(a, { district: "academy" });
  const snap = JSON.stringify(a);
  switchBranch(a, "b2");
  assert.equal(JSON.stringify(a), snap);
  const b = switchBranch(a, "b2").state; // 지금 b2, 비워 둔 b1
  b.activeBranch = "zz";
  normalizeBranches(b);
  assert.equal(b.branches.length, 1, "b1 가게가 버려지지 않는다");
  assert.notEqual(b.activeBranch, "b1");
});

test("서버는 번호와 개업일이 맞는 가게만, 연 뒤 지난 날수만큼만 매출을 인정한다 (재검수 4)", async () => {
  const { parseStateMeta } = await import("../lib/cafe-tycoon.mjs");
  const base = { version: 3, day: 50, totalEarned: 10_000 };
  const fake = parseStateMeta(JSON.stringify({ ...base, branches: [{ shop: { totalEarned: 9e8 } }] }));
  assert.equal(fake.shops, 1, "번호·개업일 없는 가짜 가게는 가게로 치지 않는다");
  assert.equal(fake.parsedTotalEarned, 10_000);
  const real = parseStateMeta(JSON.stringify({ ...base, branches: [{ id: "b2", openedDay: 48, shop: { totalEarned: 9e8 } }] }));
  assert.equal(real.shops, 2);
  assert.equal(real.parsedTotalEarned, 10_000 + 3 * 30_000 * 2, "연 지 3일이면 3일치 상한까지만 (하루 3만 G × 가게 수, 12-19)");
  const future = parseStateMeta(JSON.stringify({ ...base, branches: [{ id: "b2", openedDay: 80, shop: { totalEarned: 5 } }] }));
  assert.equal(future.shops, 1, "오늘보다 늦게 연 가게는 없는 것으로");
});

// 3, 4호점 (docs/second-shop-plan.md 14절)
/** 비워 둔 가게를 「자리 잡은」 상태로: 동네 명소에 올랐고 1층 구역을 다 열었다 */
function settle(b) {
  b.shop.unlockedZones = ZONES.map((z) => z.id);
  b.shop.shopMeta.shopRank = { id: "hotspot", reached: { ...b.shop.shopMeta.shopRank.reached, hotspot: 1 } };
}

test("3, 4호점: 앞서 연 가게가 모두 자리 잡아야 열고, 상권마다 하나, 4곳까지", () => {
  const s = grownShop(2);
  s.gold = 1_000_000;
  assert.equal(openBranch(s, { district: "academy" }).ok, true);
  assert.equal(canOpenBranch(s).reason, "branchRank");
  s.branches[0].shop.shopMeta.shopRank = { id: "hotspot", reached: { alley: 1, hotspot: 2 } };
  assert.equal(canOpenBranch(s).reason, "branchZones", "2호점도 1층 구역을 다 열어야");
  settle(s.branches[0]);
  assert.deepEqual(canOpenBranch(s), { ok: true });
  assert.equal(openBranch(s, { district: "academy" }).reason, "district", "2호점 상권에는 못 낸다");
  assert.equal(openBranch(s, { district: "home" }).reason, "district", "1호점 상권에도 못 낸다");
  const gold = s.gold;
  const r3 = openBranch(s, { district: "office" });
  assert.equal(r3.id, "b3");
  assert.equal(s.gold, gold - BRANCH.openCosts[1]);
  assert.match(s.branches[1].shop.shopName, /3호점$/);
  settle(s.branches[1]);
  const g4 = s.gold;
  assert.equal(openBranch(s, { district: "campus" }).id, "b4");
  assert.equal(s.gold, g4 - BRANCH.openCosts[2]);
  assert.equal(shopCount(s), 4);
  assert.equal(canOpenBranch(s).reason, "max");
  assert.deepEqual(usedDistricts(s).sort(), ["academy", "campus", "home", "office"]);
  const back = reload(s);
  assert.equal(back.branches.length, 3, "불러와도 가게 4곳이 남는다");
});

test("개업 자금은 가게가 늘수록 오르고, 비워 둔 가게 수입 비율은 가게 수에 따라", () => {
  const s = grownShop(2);
  assert.equal(nextOpenCost(s), BRANCH.openCosts[0]);
  assert.equal(BRANCH.openCost, BRANCH.openCosts[0]);
  assert.ok(BRANCH.openCosts[0] < BRANCH.openCosts[1] && BRANCH.openCosts[1] < BRANCH.openCosts[2]);
  s.gold = 1_000_000;
  openBranch(s, { district: "academy" });
  assert.equal(nextOpenCost(s), BRANCH.openCosts[1]);
  assert.equal(awayRateFor(2), BRANCH.awayRate);
  for (const n of [2, 3, 4]) assert.equal(awayRateFor(n), BRANCH.awayRates[n - 2]);
  const shop = { econ: { history: [{ net: 1000 }] } };
  assert.equal(awayDailyIncome(shop, 4), Math.round(1000 * BRANCH.awayRates[2]));
});

test("가게 3곳 이상 저장은 가게 4곳을 아는 기기만 저장한다 (서버)", async () => {
  const { hasManyBranches, needsManyBranchCap, clientHasCap } = await import("../lib/cafe-tycoon.mjs");
  const s = grownShop(2);
  s.gold = 1_000_000;
  openBranch(s, { district: "academy" });
  const two = serializeSave(s);
  assert.equal(hasManyBranches(two), false, "2호점까지는 예전 기기도 된다");
  settle(s.branches[0]);
  openBranch(s, { district: "office" });
  const three = serializeSave(s);
  assert.equal(hasManyBranches(three), true);
  assert.equal(needsManyBranchCap({ state_json: three }, { stateJson: two }), true);
  assert.equal(needsManyBranchCap({ state_json: two }, { stateJson: two }), false);
  assert.equal(clientHasCap({ caps: ["branches", "branches4"] }, "branches4"), true);
});

test("가게가 여럿이면 저장이 커도 지금 가게 장부 기록을 지우지 않는다 (비워 두면 7일 기록으로 번다)", async () => {
  const { saveSoftLimit, SAVE_SOFT_LIMIT } = await import("../public/tycoon-save.mjs");
  const s = grownShop(9);
  assert.equal(saveSoftLimit(s), SAVE_SOFT_LIMIT);
  s.gold = 1_000_000;
  openBranch(s, { district: "academy" });
  settle(s.branches[0]);
  openBranch(s, { district: "office" });
  settle(s.branches[1]);
  openBranch(s, { district: "campus" });
  assert.equal(saveSoftLimit(s), SAVE_SOFT_LIMIT * 4);
  const hist = s.econ.history.length;
  assert.ok(hist >= 7);
  const raw = serializeSave(s);
  assert.ok(raw.length > SAVE_SOFT_LIMIT || hist > 0);
  assert.equal(JSON.parse(raw).econ.history.length, Math.min(14, hist));
});

test("3, 4호점 칭호와 화면 문구 (12-18 사용자 승인)", async () => {
  const { ACHIEVEMENTS, TITLES, evaluateAchievements } = await import("../public/tycoon-achievements.mjs");
  const { TITLE_IDS } = await import("../lib/tycoon-title-ids.mjs").catch(() => ({}));
  for (const id of ["3호점 사장님", "온 동네 사장님"]) {
    assert.ok(TITLES.some((t) => t.id === id), id);
    if (TITLE_IDS) assert.ok([...TITLE_IDS].includes(id), `서버 칭호 목록에 ${id}`);
  }
  const m20 = ACHIEVEMENTS.find((a) => a.id === "M-20");
  const m21 = ACHIEVEMENTS.find((a) => a.id === "M-21");
  assert.equal(m20.progress({ branches: [{}, {}] }), 3);
  assert.equal(m21.progress({ branches: [{}, {}, {}] }), 4);
  assert.equal(m21.progress({}), 1);
  void evaluateAchievements;
  const { readFileSync } = await import("node:fs");
  const v2 = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(v2, /\$\{shopCount\(state\) \+ 1\}호점 내기/);
  assert.match(v2, /」도 동네 명소가 되고 1층 구역을 다 열면 낼 수 있어요/);
  assert.match(v2, /아직 가게가 없는 동네만 고를 수 있어요\./);
  assert.match(v2, /\["두", "세", "네"\]/);
  assert.match(v2, /\$\{1 \+ Math\.min\(3, Number\(rk\.branch\)\)\}호점/);
  const guide = readFileSync(new URL("../public/tycoon-unlock-guide.mjs", import.meta.url), "utf8");
  assert.match(guide, /동네마다 하나씩, 4곳까지예요/);
  assert.match(guide, /4호점이 120,000 G예요/);
});

test("랭킹 branch 칸은 비워 둔 가게 수 (SQLite)", async () => {
  const { DatabaseSync } = await import("node:sqlite");
  const { RANKING_SQL } = await import("../lib/cafe-tycoon.mjs");
  const col = RANKING_SQL.match(/\(\(length\(state_json\).*?AS branch/)[0];
  const db = new DatabaseSync(":memory:");
  db.exec("CREATE TABLE t (state_json TEXT)");
  const s = grownShop(2);
  s.gold = 1_000_000;
  const rows = [serializeSave(s)];
  openBranch(s, { district: "academy" });
  rows.push(serializeSave(s));
  settle(s.branches[0]);
  openBranch(s, { district: "office" });
  settle(s.branches[1]);
  openBranch(s, { district: "campus" });
  rows.push(serializeSave(s));
  for (const r of rows) db.prepare("INSERT INTO t VALUES (?)").run(r);
  assert.deepEqual(db.prepare(`SELECT ${col} FROM t`).all().map((r) => r.branch), [0, 1, 3]);
});

test("가게가 여럿이면 다른 가게에서 이긴 경쟁점도 다음 경쟁점 세기에 센다 (가게 하나면 그대로)", async () => {
  const { RIVAL, rivalOvernight } = await import("../public/tycoon-rival.mjs");
  const announce = (st) => {
    st.rival = { ...(st.rival || {}), status: "closed", announceDay: st.day, defeated: 2 };
    rivalOvernight(st, () => 0.1);
    return st.rival.level;
  };
  const one = grownShop(2);
  assert.equal(announce(one), 3, "가게 하나: 이긴 수 + 1");
  const many = grownShop(2);
  many.gold = 1_000_000;
  openBranch(many, { district: "academy" });
  many.branches[0].shop.rival = { ...(many.branches[0].shop.rival || {}), defeated: 4 };
  assert.equal(announce(many), 3 + Math.floor(4 * RIVAL.levelFromOtherShops));
  // 닫은 가게, 새 매장 전 기록(사장님 통계)은 세지 않는다
  const fresh = grownShop(2);
  fresh.meta.stats.rivalsBeaten = 9;
  assert.equal(announce(fresh), 3);
});

test("세율 구간: 가게가 여럿이면 그 가게를 연 날의 하루 평균으로 (가게 하나, 쉬는 날은 그대로)", async () => {
  const { bracketRev, taxRate } = await import("../public/tycoon-tax.mjs");
  const one = { branches: [] };
  assert.equal(bracketRev(one, { rev: 6000, days: 2 }), 6000, "가게 하나면 주 매출 그대로");
  const many = { branches: [{ id: "b2" }] };
  assert.equal(bracketRev(many, { rev: 6000, days: 2 }), 21000, "이틀에 6,000이면 한 주 21,000으로 본다");
  assert.equal(taxRate(bracketRev(many, { rev: 6000, days: 2 })), taxRate(21000));
  assert.equal(bracketRev(many, { rev: 18000, days: 6, holidays: 1 }), 18000, "쉬는 날까지 7일이면 그대로");
  assert.equal(bracketRev(many, { rev: 0, days: 0 }), 0);
});

test("비워 둔 가게에 안 낸 정산서가 있어도 새 시즌 정산서가 덮지 않고 먼저 낸다 (12-18 세금 사라짐 버그)", async () => {
  const { taxRollover, ensureTax } = await import("../public/tycoon-tax.mjs");
  const s = createCleanState({ dayPhase: "prep" });
  s.gold = 100_000;
  s.day = 15; // 3주째 (week 2)
  const t = ensureTax(s);
  // 1주째 정산서가 아직 기한 전인 채로 남아 있고 (가게를 비워 둔 동안 기한도 같이 미뤄졌다), 2주째 기록도 있다
  t.bill = { week: 0, season: 0, rev: 25_000, net: 10_000, rate: 0.1, days: 7, books: false, eligible: {}, picked: {}, dueDay: 30, offer: false, evaded: false };
  t.cur = { ...t.cur, week: 1, rev: 9000, net: 3000, days: 2 };
  const paidBefore = t.paidTotal;
  const out = taxRollover(s, { rand: () => 0.99 });
  assert.ok(out.filed, "안 낸 정산서를 먼저 낸다");
  assert.ok(s.tax.paidTotal > paidBefore);
  assert.equal(s.tax.bill.week, 1, "그다음 새 정산서");
});
