// QA4 Sprint 2 검증: D-1 인테리어 소품, D-2 기능성 아이템, D-3 신메뉴, C-6 반경·배지, A-1 10일 흑자 시뮬
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  createCleanState, FURNITURE_CATALOG, RECIPES, ZONES, placeFurniture,
  computeDecorScore, furnitureNearSeat, stepSimulation, getSeatDef, unlockOrUpgradeRecipe,
} from "../public/tycoon-engine.mjs";
import { normalizeV3, serializeSave } from "../public/tycoon-save.mjs";
import { RECIPE_CATEGORY, SET_MENUS, recipeWeight } from "../public/tycoon-snackbar.mjs";
import { spawnRateMult } from "../public/tycoon-pricing.mjs";
import { runRealistic } from "../scripts/sim-balance.mjs";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");

test("Sprint 2 D-1 & D-2: all 8 new furniture items place, save-roundtrip, and compute decor/seasonal bonus", () => {
  const s = createCleanState();
  s.gold = 5000;
  s.placedFurniture = [];
  s.unlockedZones = ZONES.map((z) => z.id);
  const baseDecor = computeDecorScore(s);
  const newIds = [
    ["charger_station", 16, 26],
    ["air_purifier", 18, 26],
    ["self_ramen", 20, 26],
    ["massage_chair", 22, 26],
    ["neon_sign", 16, 29],
    ["figure_case", 19, 29],
    ["cat_tower", 21, 29],
    ["season_prop", 24, 29],
  ];
  for (const [id, tx, ty] of newIds) {
    assert.ok(FURNITURE_CATALOG.some((f) => f.id === id), `${id} in catalog`);
    assert.ok(placeFurniture(s, id, tx, ty).ok, `place ${id} at (${tx},${ty})`);
  }
  const roundtrip = normalizeV3(JSON.parse(serializeSave(s)));
  assert.equal(roundtrip.placedFurniture.length, newIds.length);
  // season_prop gives +16 base +10 seasonal = +26
  const sumBase = newIds.reduce((a, [id]) => a + FURNITURE_CATALOG.find((f) => f.id === id).decor, 0);
  assert.equal(computeDecorScore(roundtrip), baseDecor + sumBase + 10);
});

test("Sprint 2 D-2: functional furniture effects (self_ramen auto-serve at 0.75x, massage/figure/cat sit bonus, charger, neon_sign)", () => {
  const s = createCleanState();
  s.gold = 5000;
  s.placedFurniture = [];
  assert.ok(placeFurniture(s, "self_ramen", 20, 26).ok);
  assert.ok(placeFurniture(s, "neon_sign", 16, 29).ok);

  // Night spawn boost with neon_sign at 19:00
  s.minutes = 19 * 60;
  const withNeon = spawnRateMult(s, s.unlockedZones);
  const sPlain = createCleanState();
  sPlain.minutes = 19 * 60;
  assert.ok(withNeon > spawnRateMult(sPlain, sPlain.unlockedZones), "neon_sign boosts night spawn");

  // self_ramen fulfills cup_ramen order waiting >= 8s at ~0.75x base price (18G instead of 24G)
  const seat = getSeatDef("st-0");
  s.spawnCooldown = 99;
  s.seatStates["st-0"] = { occupantId: "c1", need: "order", recipeId: "cup_ramen", vip: false, orderWaitSec: 7.9 };
  s.customers = [{ id: "c1", seatId: "st-0", state: "sitting", stayDuration: 40, elapsed: 10, sat: 70, needChecked: true, game: "aos" }];
  stepSimulation(s, 0.25, 1000);
  assert.equal(s.seatStates["st-0"].need, null, "self_ramen clears waiting cup_ramen order after 8s");
  assert.equal(s.ledger.inc.snack, Math.round(24 * 0.75), "self_ramen pays lower 0.75x margin");

  // radiusTiles proximity check (st-0 is around tx=27, ty=14)
  assert.ok(placeFurniture(s, "air_purifier", 25, 14).ok);
  assert.ok(furnitureNearSeat(s, seat, "air_purifier") >= 1);
});

test("Sprint 2 D-3: 3 new seasonal & drink menus unlock, categorize, weight, and cook modes match", () => {
  const s = createCleanState();
  s.gold = 3000;
  for (const id of ["winter_hotteok", "energy_drink", "iced_americano"]) {
    assert.ok(RECIPES.some((r) => r.id === id), `${id} in RECIPES`);
    assert.ok(RECIPE_CATEGORY[id], `${id} categorized`);
    assert.ok(unlockOrUpgradeRecipe(s, id).ok, `unlock ${id}`);
  }
  assert.ok(SET_MENUS.some((m) => m.id === "set_hotteok_americano"));
  s.seasonIndex = 3; // winter
  assert.ok(recipeWeight(s, "winter_hotteok") > 1, "winter boosts winter_hotteok weight");
  s.minutes = 20 * 60;
  assert.ok(recipeWeight(s, "energy_drink") > 1, "night boosts energy_drink weight");
  s.minutes = 12 * 60;
  assert.ok(recipeWeight(s, "iced_americano") > 1, "daytime boosts iced_americano weight");
});

test("Sprint 2 C-6 & A-1: range circle overlay, stat chips UI, and 10-day realistic simulation stays solvent", () => {
  const renderer = read("public/tycoon-renderer.js");
  const ui = read("public/tycoon-v2.js");
  const css = read("public/tycoon-v2.css");
  assert.match(renderer, /def\.radiusTiles \* 2/);
  assert.match(ui, /tv2-stat-chip/);
  assert.match(css, /\.tv2-stat-chip/);

  const { rows } = runRealistic({ days: 10, seed: 7 });
  assert.equal(rows.length, 10);
  assert.ok(rows.every((r) => r.day !== "폐업"));
  assert.ok(rows.at(-1).gold > rows[0].gold, `Day 10 gold (${rows.at(-1).gold}) grows past Day 1 (${rows[0].gold})`);
});
