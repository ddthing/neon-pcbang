// 첫날 안내 (③): 개업 카드로 연 새 매장에만, 필수는 영업 시작·첫 정산뿐, 보상은 단계마다 한 번.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  createCleanState, startBusinessDay, stepSimulation, completeDay, moveFurniture, startNewStore,
} from "../public/tycoon-engine.mjs";
import { GUIDE_STEPS, startGuide, updateGuide, skipGuide, guideActive, guideFocus } from "../public/tycoon-guide.mjs";
import { migrateSave, serializeSave } from "../public/tycoon-save.mjs";

const fresh = () => {
  const s = createCleanState({ dayPhase: "prep" });
  startGuide(s);
  return s;
};

test("only shops opened from the onboarding card get the guide (old saves and reopened shops do not)", () => {
  const plain = createCleanState({ dayPhase: "prep" });
  assert.equal(guideActive(plain), false);
  assert.equal(guideFocus(plain), null);
  const loaded = migrateSave(JSON.parse(serializeSave(plain))).state;
  assert.equal(loaded.guide, undefined, "an old save stays without a guide");

  const s = fresh();
  assert.equal(guideActive(s), true);
  assert.equal(guideActive(startNewStore(s, { dayPhase: "prep" })), false, "reopening after closure starts without the guide");
});

test("step 1 points at the open button, and opening checks it without a gold reward", () => {
  const s = fresh();
  assert.equal(guideFocus(s).target, "open-btn");
  const gold = s.gold;
  const opened = startBusinessDay(s);
  assert.ok(opened.paid > 0, "opening pays the day's running costs");
  assert.deepEqual(updateGuide(s), ["open"]);
  assert.equal(s.gold, gold - opened.paid);
  assert.notEqual(guideFocus(s).target, "open-btn");
});

test("order and clean pay once each, even when updateGuide runs every tick, and record quest income", async () => {
  const { previewBooks } = await import("../public/tycoon-economy.mjs");
  const s = fresh();
  startBusinessDay(s);
  updateGuide(s);
  const gold = s.gold;
  s.stats.served += 1;
  s.stats.cleaned += 1;
  for (let i = 0; i < 5; i++) updateGuide(s);
  assert.equal(s.gold - gold, 30, "+20G order, +10G clean, once");
  assert.equal(s.ledger.inc.quest, 30, "guide rewards enter ledger.inc.quest");
  assert.equal(previewBooks(s).outsideLedger, 0, "no unexplained outsideLedger drift");
  assert.ok(s.guide.done.order && s.guide.done.clean);
});

test("the focus follows what is on screen: an order bubble, then a dirty seat, then decorating", () => {
  const s = fresh();
  startBusinessDay(s);
  updateGuide(s);
  s.seatStates.a = { occupantId: "c1", need: "order" };
  s.seatStates.b = { dirty: true, occupantId: null };
  assert.equal(guideFocus(s).target, "order");
  delete s.seatStates.a;
  assert.equal(guideFocus(s).target, "clean");
  delete s.seatStates.b;
  assert.equal(guideFocus(s).target, null, "before the first order: just wait for a guest, no decorating yet");
  s.seatStates.b = { dirty: true, occupantId: null };
  s.stats.served += 1; updateGuide(s);
  assert.equal(guideFocus(s).target, "clean");
  s.stats.cleaned += 1; updateGuide(s);
  assert.equal(guideFocus(s).target, "decor");
  assert.equal(guideFocus(s, { ledgerOpen: true }).target, "ledger");
});

test("moving a starter rug counts as decorating (no purchase needed) and gives hearts", () => {
  const s = fresh();
  const hearts = s.hearts;
  const rug = s.placedFurniture[0];
  assert.ok(moveFurniture(s, rug.uid, rug.tx - 3, rug.ty).ok);
  updateGuide(s);
  assert.ok(s.guide.done.decor);
  assert.equal(s.hearts - hearts, 5);
});

test("an idle first day records settlement and keeps optional tasks on the next day", () => {
  const s = fresh();
  const start = s.gold;
  startBusinessDay(s);
  let now = 0;
  let ended = false;
  for (let i = 0; i < 20000 && !ended; i++) {
    now += 100;
    ended = stepSimulation(s, 0.1, now).endOfDay;
    updateGuide(s);
  }
  assert.ok(ended, "the day reaches closing");
  completeDay(s, { nextPhase: "prep" });
  updateGuide(s);
  assert.ok(s.guide.done.settle);
  assert.equal(s.guide.finished, false);
  assert.equal(guideActive(s), true);
  assert.ok(!s.guide.done.order && !s.guide.done.clean, "optional steps stay unchecked");
  assert.ok(s.gold < start + 400, "no free money for idling");
  s.stats.served += 1;
  s.stats.cleaned += 1;
  const rug = s.placedFurniture[0];
  assert.ok(moveFurniture(s, rug.uid, rug.tx - 3, rug.ty).ok);
  updateGuide(s);
  assert.equal(s.guide.finished, true);
});

test("skip turns the guide off for good", () => {
  const s = fresh();
  assert.ok(skipGuide(s));
  assert.equal(guideActive(s), false);
  assert.equal(guideFocus(s), null);
  assert.deepEqual(updateGuide(s), []);
});

test("progress survives save/load and a reload never pays twice", () => {
  const s = fresh();
  startBusinessDay(s);
  s.stats.served += 1;
  updateGuide(s);
  const back = migrateSave(JSON.parse(serializeSave(s))).state;
  assert.ok(back.guide.done.order && back.guide.done.open);
  const gold = back.gold;
  updateGuide(back);
  assert.equal(back.gold, gold);
  assert.equal(guideActive(back), true);
});

test("reward budget: total gold from the guide stays far under 30% of a played first day", () => {
  const total = GUIDE_STEPS.reduce((a, st) => a + (st.gold || 0), 0);
  assert.equal(total, 30);
  assert.ok(total <= 368 * 0.3, "lowest active first-day income in the 80-run sample was 368G");
  assert.ok(total <= 152 * 0.3, "a half-played first day in the real game made 152G");
  assert.deepEqual(GUIDE_STEPS.filter((st) => st.required).map((st) => st.id), ["open", "settle"]);
});

test("UI wiring: onboarding starts the guide, coach cards wait, bubbles get the nudge", () => {
  const ui = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(ui, /state\.meta\.perks\.points \+= 1;[^\n]*\n\s*startGuide\(state\);/);
  assert.match(ui, /if \(guideActive\(state\)\) return;\s*const hint = COACH_HINTS/);
  assert.match(ui, /nudge: guideNudge/);
  const r = readFileSync(new URL("../public/tycoon-renderer.js", import.meta.url), "utf8");
  assert.match(r, /i === nudgeAt \? " is-nudge" : ""/);
});
