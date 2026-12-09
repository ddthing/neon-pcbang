import test from "node:test";
import assert from "node:assert/strict";
import {
  CROWD_PRICE_SENSITIVITY, MENU_PRICE_RANGE, effectiveMenuPrice, ensureSnackPricing,
  menuPriceMult, menuSalesSummary, menuWalkoutChance, recordMenuSale, setMenuPrice,
} from "../public/tycoon-snackbar.mjs";
import {
  applyBooks, buildDailyTargets, compareSettlementToTargets, freshLedger, periodTrend,
  previewBooks, recordPriceWalkout,
} from "../public/tycoon-economy.mjs";
import { MARKETING_ACTIONS, ensureMarketing, launchMarketing, marketingEffects, spawnRateMult } from "../public/tycoon-pricing.mjs";
import { createCleanState } from "../public/tycoon-engine.mjs";

test("menu prices default to 100%, round to 5% steps, and clamp at 80% and 120%", () => {
  const legacy = {};
  assert.deepEqual(MENU_PRICE_RANGE, { min: 0.8, max: 1.2, step: 0.05 });
  assert.equal(menuPriceMult(legacy, "cup_ramen"), 1);
  assert.equal(effectiveMenuPrice(legacy, "cup_ramen", 25), 25);
  assert.equal(legacy.snack, undefined, "reads do not change old saves");

  const prices = ensureSnackPricing(legacy);
  assert.equal(prices.cup_ramen, 1);
  assert.equal(prices.iced_tea, 1);
  assert.deepEqual(setMenuPrice(legacy, "cup_ramen", 0.3), { ok: true, mult: 0.8 });
  assert.deepEqual(setMenuPrice(legacy, "cup_ramen", 0.825), { ok: true, mult: 0.85 });
  assert.deepEqual(setMenuPrice(legacy, "cup_ramen", 1.127), { ok: true, mult: 1.15 });
  assert.deepEqual(setMenuPrice(legacy, "cup_ramen", 1.75), { ok: true, mult: 1.2 });
  assert.equal(effectiveMenuPrice(legacy, "cup_ramen", 28), 34);
  assert.equal(menuPriceMult(legacy, "iced_tea"), 1);
  for (const invalid of [NaN, Infinity, "1.2", null]) assert.equal(setMenuPrice(legacy, "cup_ramen", invalid).ok, false);
  assert.equal(setMenuPrice(legacy, "unknown", 1.1).ok, false);
  assert.equal(menuPriceMult(legacy, "cup_ramen"), 1.2);

  const restored = JSON.parse(JSON.stringify(legacy));
  assert.equal(ensureSnackPricing(restored).cup_ramen, 1.2);
});

test("price walkout chance is bounded, zero at discounts, and follows crowd sensitivity", () => {
  const state = createCleanState();
  assert.deepEqual(CROWD_PRICE_SENSITIVITY, { student: 1.4, univ: 1.2, owl: 0.9, worker: 0.7 });
  assert.equal(menuWalkoutChance(state, "student", "cup_ramen"), 0);
  setMenuPrice(state, "cup_ramen", 0.8);
  assert.equal(menuWalkoutChance(state, "student", "cup_ramen"), 0);
  setMenuPrice(state, "cup_ramen", 1.1);
  const modest = menuWalkoutChance(state, "student", "cup_ramen");
  setMenuPrice(state, "cup_ramen", 1.2);
  const [student, univ, owl, worker] = ["student", "univ", "owl", "worker"].map((crowd) => menuWalkoutChance(state, crowd, "cup_ramen"));
  assert.ok(student <= 0.45 && student > univ && univ > owl && owl > worker && worker > 0);
  assert.ok(student > modest);
  assert.ok(Number.isFinite(menuWalkoutChance(state, "unknown", "cup_ramen")));
});

test("walkouts and menu sales initialize legacy data and report quantities, revenue, and sets", () => {
  const state = { ledger: { lost: 4, lostBy: { order: 2 }, inc: { snack: 76 } } };
  assert.deepEqual(menuSalesSummary({}), { items: [], totals: { qty: 0, rev: 0, bySet: 0 } });
  assert.equal(recordPriceWalkout(state, { crowdId: "student", recipeId: "cup_ramen" }), 1);
  assert.equal(recordPriceWalkout(state), 2);
  assert.equal(state.ledger.lost, 6);
  assert.deepEqual(state.ledger.lostBy, { order: 2, price: 2 });
  assert.equal(recordPriceWalkout({}), 1);
  assert.equal(freshLedger().lostBy.price, 0);
  assert.equal(freshLedger().targets, null);

  recordMenuSale(state, "cup_ramen", 30);
  recordMenuSale(state, "cup_ramen", 25, { bySet: true });
  recordMenuSale(state, "iced_tea", 21, { bySet: true });
  assert.equal(recordMenuSale(state, "iced_tea", -1), null);
  assert.equal(recordMenuSale(state, "invalid", 100), null);
  const summary = menuSalesSummary(state);
  assert.deepEqual(summary, {
    items: [
      { recipeId: "cup_ramen", qty: 2, rev: 55, bySet: 1 },
      { recipeId: "iced_tea", qty: 1, rev: 21, bySet: 1 },
    ],
    totals: { qty: 3, rev: 76, bySet: 2 },
  });
  summary.items[0].qty = 99;
  assert.equal(state.ledger.menuSales.cup_ramen.qty, 2);
  assert.equal(state.ledger.inc.snack, 76, "analytics does not post the sale twice");
});

test("7- and 14-day trends compare chronological sales, profit, guests and measured satisfaction", () => {
  const history = Array.from({ length: 14 }, (_, index) => {
    const d = index + 1;
    return { d, i: [d * 10, d, 2, 100, 200, 300], net: d * 2, g: d, sat: d === 14 ? 80 : d === 7 ? 70 : null };
  });
  const state = { econ: { history } };
  const weekly = periodTrend(state);
  assert.deepEqual(weekly.series.map((day) => day.day), [8, 9, 10, 11, 12, 13, 14]);
  assert.deepEqual(weekly.series.at(-1), { day: 14, rev: 156, net: 28, guests: 14, sat: 80 });
  assert.deepEqual(weekly.totals, { rev: 861, net: 154, guests: 77, sat: 80 });
  assert.deepEqual(weekly.previousTotals, { rev: 322, net: 56, guests: 28, sat: 70 });
  assert.deepEqual(weekly.periodDelta, { rev: 539, net: 98, guests: 49, sat: 10 });
  assert.deepEqual(weekly.dayDelta, { rev: 11, net: 2, guests: 1, sat: null });
  assert.equal(periodTrend(state, 14).series.length, 14);
  assert.equal(periodTrend(state, 14).periodDelta, null);
  assert.equal(periodTrend({ econ: { history: history.slice(0, 8) } }).periodDelta, null);
  const empty = periodTrend({});
  assert.deepEqual(empty.series, []);
  assert.deepEqual(empty.totals, { rev: 0, net: 0, guests: 0, sat: null });
  assert.equal(empty.dayDelta, null);
  assert.equal(empty.previousTotals, null);
});

test("settlement uses the opening snapshot, exposes price loss, and keeps API return fields compatible", () => {
  const state = createCleanState();
  const firstDay = buildDailyTargets(state);
  assert.ok(Object.values(firstDay).every((n) => Number.isInteger(n) && n > 0));
  assert.equal(state.ledger.targets, null);
  state.econ.history.push({ d: 1, i: [500, 90, 10, 20, 0, 0], net: 125, g: 18, sat: 76 });
  const targets = buildDailyTargets(state);
  assert.deepEqual(targets, { revGoal: 660, guestsGoal: 20, satGoal: 79, snackGoal: 100 });
  state.ledger.targets = targets;
  state.econ.history.push({ d: 2, i: [5000], net: 2500, g: 40, sat: 99 });
  Object.assign(state.ledger, { guests: 24, satSum: 78, satN: 1 });
  Object.assign(state.ledger.inc, { pc: 600, snack: 120, quest: 100 });
  recordMenuSale(state, "cup_ramen", 120);
  recordPriceWalkout(state);
  const snapshot = structuredClone(state.ledger);
  const preview = previewBooks(state);
  assert.deepEqual(preview.targets, targets);
  assert.deepEqual(preview.targetComparison, {
    rev: { actual: 720, goal: 660, pct: 109, achieved: true, delta: 60 },
    guests: { actual: 24, goal: 20, pct: 120, achieved: true, delta: 4 },
    sat: { actual: 78, goal: 79, pct: 99, achieved: false, delta: -1 },
    snack: { actual: 120, goal: 100, pct: 120, achieved: true, delta: 20 },
    priceLost: 1,
  });
  assert.equal(preview.priceLost, 1);
  assert.equal(preview.menuSales.totals.rev, 120);
  assert.match(preview.diagnostics.join(" "), /매점 가격 때문에 손님 1명/);
  assert.deepEqual(state.ledger, snapshot, "preview does not edit settled or target state");
  assert.deepEqual(applyBooks(state, preview), {
    closure: preview.closure, targets, targetComparison: preview.targetComparison,
    menuSales: preview.menuSales, priceLost: 1,
  });
  assert.equal(state.gold, preview.projectedGold);

  const legacy = compareSettlementToTargets({}, { avgSat: null });
  assert.equal(legacy.priceLost, 0);
  assert.deepEqual(legacy.sat, { actual: null, goal: 70, pct: null, achieved: false, delta: null });
});

test("marketing charges once, boosts arrivals during the active dates and awaits its cooldown", () => {
  for (const id of ["sns", "coupon", "flyer"]) {
    const state = createCleanState();
    delete state.marketing;
    const action = MARKETING_ACTIONS[id];
    const base = spawnRateMult(state, state.unlockedZones, 1.2);
    assert.deepEqual(ensureMarketing(state), { active: null, cooldownUntil: {} });
    assert.deepEqual(marketingEffects(state), { spawnMult: 1, crowdMult: { student: 1, univ: 1, owl: 1, worker: 1 } });
    assert.equal(launchMarketing(state, "toString").ok, false);
    state.gold = action.cost - 1;
    assert.deepEqual(launchMarketing(state, id), { ok: false, reason: "gold" });
    assert.equal(state.ledger.outsideLog.length, 0);
    state.gold = action.cost;
    // 잔고를 다 쓰면 정산 때 마이너스라 처음엔 알림만, 한 번 더 누르면 산다 (12-09 buyGuard)
    assert.equal(launchMarketing(state, id).reason, "negative");
    const launched = launchMarketing(state, id);
    assert.deepEqual(launched, {
      ok: true, cost: action.cost, untilDay: 1 + action.durationDays,
      cooldownUntil: 1 + action.durationDays + action.cooldownDays,
    });
    assert.equal(state.gold, 0);
    assert.deepEqual(state.ledger.outsideLog, [{ label: action.name, amt: -action.cost }]);
    assert.deepEqual(launchMarketing(state, id === "sns" ? "coupon" : "sns"), { ok: false, reason: "active" });
    assert.ok(Math.abs(spawnRateMult(state, state.unlockedZones, 1.2) - base * action.spawnBoost) < 1e-12);
    for (const [crowd, boost] of Object.entries(action.crowdBonus)) assert.equal(marketingEffects(state).crowdMult[crowd], boost);
    state.day = launched.untilDay - 1;
    assert.equal(marketingEffects(state).spawnMult, action.spawnBoost);
    state.day = launched.untilDay;
    assert.equal(marketingEffects(state).spawnMult, 1);
    assert.equal(spawnRateMult(state, state.unlockedZones, 1.2), base);
    state.gold = action.cost;
    state.day = launched.cooldownUntil - 1;
    assert.deepEqual(launchMarketing(state, id), { ok: false, reason: "cooldown" });
    assert.equal(state.gold, action.cost);
    state.day += 1;
    assert.equal(launchMarketing(state, id).reason, "negative");
    assert.equal(launchMarketing(state, id).ok, true);
    assert.equal(state.ledger.outsideLog[0].amt, -2 * action.cost);
  }
});
