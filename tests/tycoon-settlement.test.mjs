import test from "node:test";
import assert from "node:assert/strict";
import {
  beginDaySettlement, completeDay, computeDaySummary, createCleanState, startBusinessDay, stepSimulation,
} from "../public/tycoon-engine.mjs";
import { BALANCE } from "../public/tycoon-balance.mjs";
import { payLive, takeLoan } from "../public/tycoon-economy.mjs";
import { migrateSave, serializeSave } from "../public/tycoon-save.mjs";

const reload = (state) => migrateSave(JSON.parse(serializeSave(state))).state;

for (const early of [true, false]) {
  test(`${early ? "early" : "midnight"} closing survives reload before confirmation`, () => {
    let state = createCleanState({ dayPhase: "prep" });
    assert.equal(beginDaySettlement(state), false);
    assert.equal(startBusinessDay(state).ok, true);
    if (!early) {
      state.minutes = 24 * 60 - 0.01;
      assert.equal(stepSimulation(state, 0.1).endOfDay, true);
    }
    assert.equal(beginDaySettlement(state), true);
    const preview = computeDaySummary(state);
    state = reload(state);
    assert.equal(state.dayPhase, "closing");
    assert.equal(state.speed, 0);
    const closedAt = state.minutes;
    assert.equal(startBusinessDay(state).ok, false);
    assert.equal(stepSimulation(state, 0.1).endOfDay, false);
    assert.equal(state.minutes, closedAt);
    assert.equal(beginDaySettlement(state), true);
    assert.equal(state.econ.history.length, 0);
    assert.equal(computeDaySummary(state).projectedGold, preview.projectedGold);
    completeDay(state, { nextPhase: "prep" });
    assert.equal(state.dayPhase, "prep");
    assert.equal(state.day, 2);
    assert.equal(state.econ.history.length, 1);
    assert.equal(state.gold, preview.projectedGold);
    assert.equal(state.ledger.openingGold, state.gold);
    assert.equal(beginDaySettlement(state), false);
  });
}

test("balance reconciles day profit with purchases and live expenses", () => {
  const state = createCleanState();
  state.gold -= 269;
  state.gold += 160;
  state.ledger.inc.pc += 160;
  payLive(state, "event", 32);
  const summary = computeDaySummary(state);
  assert.equal(summary.outsideLedger, -269);
  assert.equal(summary.projectedGold, summary.openingGold + summary.net - 269);
  assert.equal(summary.projectedGold, summary.cashBeforeSettlement + summary.questGold - summary.remainingExpenses);
  completeDay(state);
  assert.equal(state.gold, summary.projectedGold);
});

test("existing saves still explain their final balance without an opening snapshot", () => {
  const legacy = createCleanState({ dayPhase: "closing" });
  delete legacy.ledger.openingGold;
  legacy.gold = -100;
  const state = reload(legacy);
  const summary = computeDaySummary(state);
  assert.equal(summary.openingGold, null);
  assert.equal(summary.exp.interest, 0, "마이너스 이자는 없다");
  // 운영비를 안 낸 옛 세이브: 낼 몫이 남은 비용으로 보이고, 확정하면 그만큼만 빠진다
  assert.ok(summary.remainingExpenses > 0);
  assert.equal(summary.projectedGold, state.gold - summary.remainingExpenses);
  completeDay(state);
  assert.equal(state.gold, summary.projectedGold);
});

test("debt-limit preview matches actual closure or relaxed-mode adjustment after a loan", () => {
  for (const relaxed of [false, true]) {
    const state = createCleanState({ relaxed });
    state.gold = BALANCE.debtLimit - BALANCE.loan.amount - 20;
    assert.equal(takeLoan(state).ok, true);
    beginDaySettlement(state);
    const summary = computeDaySummary(state);
    assert.equal(summary.closure, !relaxed);
    if (relaxed) {
      assert.ok(summary.debtAdjustment > 0);
      assert.equal(summary.projectedGold, BALANCE.debtLimit + 1);
    }
    const result = completeDay(state, { nextPhase: "prep" });
    assert.equal(result.closure, summary.closure);
    assert.equal(state.gold, summary.projectedGold);
    assert.equal(state.day, relaxed ? 2 : 1);
    if (!relaxed) assert.equal(beginDaySettlement(state), false);
  }
});
