// 축 4 — 알바 교대 근무 블록 (시간대별 편성 · 심야 수당 · 연속 근무 피로)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCleanState, hireOrUpgradeStaff } from "../public/tycoon-engine.mjs";
import { DAY_PARTS } from "../public/tycoon-market.mjs";
import {
  SHIFTS, SHIFT_BLOCKS, NIGHT_WAGE_MULT, LONG_SHIFT_MINUTES, LONG_SHIFT_FATIGUE_MULT,
  onShift, wageFactor, setShift, staffRecord, shiftBlocks, toggleShiftBlock, continuousWorkMinutes, staffWorked,
} from "../public/tycoon-staffmgmt.mjs";

function staffed() {
  const s = createCleanState();
  s.level = 12;
  s.day = 10;
  s.gold = 50_000;
  hireOrUpgradeStaff(s, "cat_server");
  return s;
}
const at = (s, h) => { s.minutes = h * 60; return s; };

test("shift blocks: same boundaries as briefing DAY_PARTS", () => {
  assert.deepEqual(SHIFT_BLOCKS.map((b) => [b.id, b.from, b.to]), DAY_PARTS.map((p) => [p.id, p.from, p.to]));
});

test("shift blocks: day preset works 9-19, night preset 22-close", () => {
  const s = staffed();
  assert.ok(setShift(s, "cat_server", "day").ok);
  assert.equal(onShift(at(s, 9), "cat_server"), true);
  assert.equal(onShift(at(s, 18.9), "cat_server"), true);
  assert.equal(onShift(at(s, 19), "cat_server"), false);
  setShift(s, "cat_server", "night");
  assert.equal(onShift(at(s, 21.9), "cat_server"), false);
  assert.equal(onShift(at(s, 22), "cat_server"), true);
  assert.equal(onShift(at(s, 26), "cat_server"), true);
  assert.equal(SHIFTS.night.label, "심야 전담");
});

test("shift blocks: wage is hour-proportional with night premium", () => {
  const s = staffed();
  setShift(s, "cat_server", "day");
  assert.equal(wageFactor(s, "cat_server"), Math.round((10 / 15) * 100) / 100);
  setShift(s, "cat_server", "night");
  // 심야 영업 없음: 22~24시 2시간 × 1.5
  assert.equal(wageFactor(s, "cat_server"), Math.round(((2 * NIGHT_WAGE_MULT) / 15) * 100) / 100);
  s.pricing.night = true;
  s.licenses = { ...(s.licenses || {}), night: true };
  assert.equal(wageFactor(s, "cat_server"), Math.round(((8 * NIGHT_WAGE_MULT) / 15) * 100) / 100);
  // 기존 고정 배율은 그대로
  setShift(s, "cat_server", "full");
  assert.equal(wageFactor(s, "cat_server"), 1);
  setShift(s, "cat_server", "peak");
  assert.equal(wageFactor(s, "cat_server"), 0.75);
});

test("shift blocks: toggling makes a custom schedule and snaps back to presets", () => {
  const s = staffed();
  setShift(s, "cat_server", "peak");
  const r = toggleShiftBlock(s, "cat_server", "morning");
  assert.equal(r.shift, "custom");
  assert.deepEqual(shiftBlocks(s, "cat_server"), ["morning", "lunch", "evening"]);
  assert.equal(onShift(at(s, 10), "cat_server"), true);
  assert.equal(onShift(at(s, 15), "cat_server"), false);
  assert.equal(wageFactor(s, "cat_server"), Math.round((8 / 15) * 100) / 100);
  assert.equal(toggleShiftBlock(s, "cat_server", "morning").shift, "peak");
  assert.equal(staffRecord(s, "cat_server").blocks, undefined);
  // 마지막 블록은 뺄 수 없다
  toggleShiftBlock(s, "cat_server", "lunch");
  assert.equal(toggleShiftBlock(s, "cat_server", "evening").reason, "empty");
  // 미고용·저레벨은 거절
  assert.equal(toggleShiftBlock(s, "bear_cleaner", "lunch").reason, "hire");
  s.level = 1;
  assert.equal(toggleShiftBlock(s, "cat_server", "lunch").reason, "level");
});

test("shift blocks: long continuous work builds fatigue faster", () => {
  const s = staffed();
  setShift(s, "cat_server", "full");
  at(s, 10);
  assert.equal(continuousWorkMinutes(s, "cat_server"), 60);
  staffRecord(s, "cat_server").fatigue = 0;
  staffWorked(s, "cat_server", () => 1);
  const early = staffRecord(s, "cat_server").fatigue;
  at(s, 9 + LONG_SHIFT_MINUTES / 60);
  staffRecord(s, "cat_server").fatigue = 0;
  staffWorked(s, "cat_server", () => 1);
  const late = staffRecord(s, "cat_server").fatigue;
  assert.ok(Math.abs(late - early * LONG_SHIFT_FATIGUE_MULT) < 1e-9);
  // 쉬는 블록이 끼면 연속 근무가 끊긴다
  setShift(s, "cat_server", "peak");
  at(s, 20);
  assert.equal(continuousWorkMinutes(s, "cat_server"), 60);
  at(s, 15);
  assert.equal(continuousWorkMinutes(s, "cat_server"), 0);
});

test("shift blocks: staff card shows a timeline bar and empty-slot hint", () => {
  const src = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(src, /tv2-shift-line/);
  assert.match(src, /toggleShiftBlock\(state, st\.id, blk\.id\)/);
  assert.match(src, /빈 시간대:/);
});
