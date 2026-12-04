// QA4 Sprint 3 검증: G-1 알바 다중 고용(존 상한·누진 임금·중복 타겟 방지), G-2 즉시 해고·퇴직금 50%·당일 재고용 차단
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  createCleanState, unlockZone, maxStaffCount, hireAdditionalStaff, upgradeStaffInstance,
  fireStaff, staffFireSeverance, staffRosterOf, stepSimulation, completeDay,
} from "../public/tycoon-engine.mjs";
import { computeFixedCosts, previewBooks } from "../public/tycoon-economy.mjs";
import { BALANCE } from "../public/tycoon-balance.mjs";
import { normalizeV3, serializeSave } from "../public/tycoon-save.mjs";
import { setShift } from "../public/tycoon-staffmgmt.mjs";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");

test("Sprint 3 G-1: zone-linked hire caps (dog_manager fixed at 1), progressive costs/wages, and save migration", () => {
  const s = createCleanState();
  s.gold = 20000;
  s.level = 10;
  s.day = 5;
  assert.equal(maxStaffCount(s, "dog_manager"), 1);
  assert.equal(maxStaffCount(s, "cat_server"), 1);
  assert.ok(hireAdditionalStaff(s, "cat_server").ok);
  assert.equal(hireAdditionalStaff(s, "cat_server").reason, "cap");

  assert.ok(unlockZone(s, "guild").ok);
  assert.equal(maxStaffCount(s, "dog_manager"), 1);
  assert.equal(maxStaffCount(s, "cat_server"), 2);
  assert.ok(hireAdditionalStaff(s, "cat_server").ok);

  assert.ok(unlockZone(s, "couple").ok);
  assert.equal(maxStaffCount(s, "cat_server"), 3);
  assert.ok(hireAdditionalStaff(s, "cat_server").ok);
  assert.equal(staffRosterOf(s, "cat_server").length, 3);

  // Progressive wage: 1.0x + 1.5x + 2.0x = 4.5x base wage
  const expectedWage = Math.round(BALANCE.wage.cat_server * 1.0)
    + Math.round(BALANCE.wage.cat_server * 1.5)
    + Math.round(BALANCE.wage.cat_server * 2.0);
  assert.equal(computeFixedCosts(s).wage, expectedWage);

  // Per-instance shift on #2 works independently of #1
  const second = staffRosterOf(s, "cat_server")[1];
  assert.ok(setShift(s, second.mgmtKey, "am").ok);
  assert.equal(
    computeFixedCosts(s).wage,
    Math.round(BALANCE.wage.cat_server * 1.0)
      + Math.round(BALANCE.wage.cat_server * 1.5) * 0.5
      + Math.round(BALANCE.wage.cat_server * 2.0),
  );

  // Upgrade instance #2 increases Lv and wage
  assert.ok(upgradeStaffInstance(s, second.uid).ok);
  assert.equal(second.lv, 2);

  // Legacy single-worker save migrates into staffRoster cleanly
  const legacy = normalizeV3({ staffHired: { bear_cleaner: 2 } });
  assert.equal(staffRosterOf(legacy, "bear_cleaner").length, 1);
  assert.equal(staffRosterOf(legacy, "bear_cleaner")[0].lv, 2);
  const stored = normalizeV3(JSON.parse(serializeSave(s)));
  assert.equal(staffRosterOf(stored, "cat_server").length, 3);
});

test("Sprint 3 G-1: multiple same-role workers never target the same seat simultaneously", () => {
  const s = createCleanState();
  s.gold = 10000;
  s.level = 6;
  unlockZone(s, "guild");
  assert.ok(hireAdditionalStaff(s, "cat_server").ok);
  assert.ok(hireAdditionalStaff(s, "cat_server").ok);
  s.customers = [
    { id: "c1", seatId: "st-0", state: "sitting", sat: 75, elapsed: 1, stayDuration: 30, game: "aos" },
    { id: "c2", seatId: "st-1", state: "sitting", sat: 75, elapsed: 1, stayDuration: 30, game: "aos" },
  ];
  s.seatStates["st-0"] = { occupantId: "c1", need: "order", recipeId: "cup_ramen", vip: false };
  s.seatStates["st-1"] = { occupantId: "c2", need: "order", recipeId: "cup_ramen", vip: false };
  stepSimulation(s, 0.05, 1000);
  const cats = s.staffEntities.filter((e) => e.type === "cat_server");
  assert.equal(cats.length, 2);
  assert.ok(cats[0].targetSeatId && cats[1].targetSeatId);
  assert.notEqual(cats[0].targetSeatId, cats[1].targetSeatId);
});

test("Sprint 3 G-2: fireStaff pays 50% severance, retains today's wage, blocks same-day rehire, allows next-day rehire", () => {
  const s = createCleanState();
  s.gold = 5000;
  s.day = 5;
  assert.ok(hireAdditionalStaff(s, "bear_cleaner").ok);
  const entry = staffRosterOf(s, "bear_cleaner")[0];
  const goldBefore = s.gold;
  const sev = staffFireSeverance(s, entry.uid);
  assert.equal(sev, Math.round(BALANCE.wage.bear_cleaner * 0.5));

  const res = fireStaff(s, entry.uid);
  assert.equal(res.ok, true);
  assert.equal(s.gold, goldBefore - sev);
  assert.equal(staffRosterOf(s, "bear_cleaner").length, 0);
  assert.equal(s.staffHired.bear_cleaner, 0);
  assert.equal(computeFixedCosts(s).wage, BALANCE.wage.bear_cleaner, "today's wage remains owed after firing");
  assert.ok(previewBooks(s).outsideItems.some((x) => x.label === "알바 퇴직금" && x.amt === -sev));

  // Same-day rehire blocked
  assert.equal(hireAdditionalStaff(s, "bear_cleaner").reason, "fired_today");

  // Next day lifts rehire lock and clears firedWageToday
  completeDay(s);
  assert.equal(computeFixedCosts(s).wage, 0);
  assert.ok(hireAdditionalStaff(s, "bear_cleaner").ok);

  // UI wires severance confirmation dialog
  const ui = read("public/tycoon-v2.js");
  assert.match(ui, /해고할까요\?/);
  assert.match(ui, /퇴직금/);
});
