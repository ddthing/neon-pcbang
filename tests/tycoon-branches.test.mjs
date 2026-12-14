// 2호점 1단계: 엔진 (docs/second-shop-plan.md)
import test from "node:test";
import assert from "node:assert/strict";
import { createCleanState, ZONES, startBusinessDay, stepSimulation, completeDay, startNewStore } from "../public/tycoon-engine.mjs";
import { serializeSave, migrateSave } from "../public/tycoon-save.mjs";
import { applyStagingSeed } from "../public/tycoon-staging-seed.mjs";
import {
  BRANCH, OWNER_KEYS, canOpenBranch, openBranch, switchBranch, settleAwayBranches, awayDailyIncome,
  shiftShopDays, shopPart, ownerTotalEarned, closeActiveBranch, normalizeBranches,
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

test("2호점 조건: 동네 명소, 1층 구역 전부, 개업 자금, 준비 시간, 가게 2개까지", () => {
  const s = grownShop(2);
  assert.deepEqual(canOpenBranch(s), { ok: true });
  assert.equal(canOpenBranch({ ...s, gold: BRANCH.openCost - 1 }).reason, "gold");
  assert.equal(canOpenBranch({ ...s, unlockedZones: ["starter"] }).reason, "zones");
  assert.equal(canOpenBranch({ ...s, dayPhase: "open" }).reason, "phase");
  assert.equal(canOpenBranch({ ...s, meta: { ...s.meta, shopRank: { id: "town" } } }).reason, "rank");
  assert.equal(openBranch(s, { district: s.market.district }).reason, "district", "1호점과 같은 상권은 안 된다");
  assert.equal(openBranch(s, { district: "academy" }).ok, true);
  assert.equal(canOpenBranch(s).reason, "max");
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
  "guide.day",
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
  const bad = normalizeBranches({ activeBranch: "b1", branches: [{ id: "b1", shop: {} }, { id: "x", shop: {} }, { id: "b2", shop: null }, { id: "b3", shop: {}, awayDays: -2, awayEarned: NaN }, { id: "b4", shop: {} }] });
  assert.equal(bad.branches.length, 1);
  assert.equal(bad.branches[0].id, "b3");
  assert.equal(bad.branches[0].awayDays, 0);
  assert.equal(bad.branches[0].awayEarned, 0);
});

test("폐업: 다른 가게가 있으면 그 가게로 옮기고, 새 매장을 열어도 비워 둔 가게는 지킨다", () => {
  const a = grownShop(2);
  openBranch(a, { district: "academy" });
  const c = closeActiveBranch(a);
  assert.equal(c.ok, true);
  assert.equal(c.state.activeBranch, "b2");
  assert.deepEqual(c.state.branches, []);
  assert.equal(closeActiveBranch(c.state).reason, "last");
  const n = startNewStore(a, {});
  assert.equal(n.branches.length, 1, "새 매장을 열어도 2호점은 남는다");
  assert.equal(n.activeBranch, a.activeBranch);
});
