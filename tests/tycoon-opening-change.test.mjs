// 12-10 뮤즈 리포트 「정산서 운영비가 이중으로 빠지는 것처럼 보임」: 영수증에 어제와 달라진 운영비 항목을 보여 준다
import test from "node:test";
import assert from "node:assert/strict";
import { createCleanState } from "../public/tycoon-engine.mjs";
import { openingCosts, openingCostChange, OPENING_COST_KEYS, EXPENSE_KEYS } from "../public/tycoon-economy.mjs";

const yesterday = (s, vals) => {
  const e = EXPENSE_KEYS.map((k) => vals[k] || 0);
  s.econ.history.push({ d: s.day - 1, i: [], e, net: 0, sat: null, g: 0, l: 0 });
};

test("어제 장부가 없거나 운영비가 같으면 null", () => {
  const s = createCleanState();
  assert.equal(openingCostChange(s), null);
  s.day = 5;
  const c = openingCosts(s);
  yesterday(s, c);
  assert.equal(openingCostChange(s), null);
});

test("달라진 항목만, 어제보다 얼마나 다른지", () => {
  const s = createCleanState();
  s.day = 20;
  const c = openingCosts(s);
  yesterday(s, { ...c, maint: c.maint - 74, rent: c.rent });
  assert.deepEqual(openingCostChange(s), { total: 74, parts: [{ key: "maint", label: "유지비 (PC, 방음, 위층)", delta: 74 }] });
  // 어제 줄이 오래된 날이면 비교하지 않는다
  s.econ.history.at(-1).d = 10;
  assert.equal(openingCostChange(s), null);
});

test("영업 시작 운영비 묶음은 영수증 합계와 같다", () => {
  const s = createCleanState();
  s.day = 9;
  const c = openingCosts(s);
  assert.equal(OPENING_COST_KEYS.reduce((a, k) => a + c[k], 0), c.total);
});
