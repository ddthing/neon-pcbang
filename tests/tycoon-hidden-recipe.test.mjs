// 매점 확장 ③ — 숨은 레시피 실험실 (사용자 확정: 30G·하루 3번·실패 15G 환급·판매가 52/50/56/48)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCleanState, RECIPES, isRecipeAvailable } from "../public/tycoon-engine.mjs";
import { RECIPE_CATEGORY } from "../public/tycoon-snackbar.mjs";
import { normalizeV3 } from "../public/tycoon-save.mjs";
import { LAB, HIDDEN_RECIPES, LAB_INGREDIENTS, runExperiment, labTriesLeft, canExperiment, isHiddenFound } from "../public/tycoon-lab.mjs";
import { hasIcon } from "../public/ui-icons.mjs";

const byId = (id) => RECIPES.find((r) => r.id === id);
const fresh = () => { const s = createCleanState(); s.gold = 1000; s.day = 5; return s; };

test("hidden recipes: confirmed numbers and definitions", () => {
  assert.deepEqual({ ...LAB }, { cost: 30, perDay: 3, failRefund: 15, minPick: 2, maxPick: 3 });
  assert.equal(LAB_INGREDIENTS.length, 7);
  const price = { hidden_jjapaguri: 52, hidden_cheese_bomb: 50, hidden_buldak_coolpis: 56, hidden_egg_ramen: 48 };
  for (const h of HIDDEN_RECIPES) {
    const r = byId(h.id);
    assert.ok(r?.secret && r.hidden, h.id);
    assert.equal(r.basePrice, price[h.id]);
    assert.ok(RECIPE_CATEGORY[h.id]);
    assert.ok(hasIcon(r.cookIcon));
    for (const c of h.combo) assert.ok(LAB_INGREDIENTS.some((i) => i.id === c), c);
  }
  // 조합끼리 겹치지 않는다
  const keys = HIDDEN_RECIPES.map((h) => [...h.combo].sort().join("+"));
  assert.equal(new Set(keys).size, keys.length);
});

test("hidden recipes: hidden until found, then on the menu at Lv.1 (order doesn't matter)", () => {
  const s = fresh();
  assert.equal(isRecipeAvailable(s, byId("hidden_jjapaguri")), false);
  const r = runExperiment(s, ["spicy", "jjajang"]);
  assert.equal(r.found, "hidden_jjapaguri");
  assert.equal(s.gold, 970);
  assert.equal(s.recipes.hidden_jjapaguri, 1);
  assert.ok(isHiddenFound(s, "hidden_jjapaguri"));
  assert.equal(isRecipeAvailable(s, byId("hidden_jjapaguri")), true);
  // 치즈 두 장
  assert.equal(runExperiment(s, ["cheese", "ramen", "cheese"]).found, "hidden_cheese_bomb");
  assert.ok(s.ledger.outsideLog.some((x) => x.label === "숨은 레시피 실험" && x.amt === -60));
});

test("hidden recipes: failure sells as today's experiment (+15G), near-miss hint, known recipe", () => {
  const s = fresh();
  const r = runExperiment(s, ["cheese", "yogurt"]);
  assert.ok(r.ok && !r.found);
  assert.equal(r.refund, 15);
  assert.equal(s.gold, 985);
  assert.equal(r.close, false);
  assert.equal(runExperiment(s, ["ramen", "egg"]).close, true); // 계란 라면 정식 재료 2개
  runExperiment(s, ["jjajang", "spicy"]);
  assert.equal(s.gold, 985 - 15 - 30);
  const s2 = fresh();
  runExperiment(s2, ["jjajang", "spicy"]);
  assert.equal(runExperiment(s2, ["spicy", "jjajang"]).known, "hidden_jjapaguri");
  assert.ok(s2.ledger.outsideLog.some((x) => x.label === "오늘의 실험작 판매" && x.amt === 15));
});

test("hidden recipes: 3 tries a day, resets next day, bad picks and gold refused", () => {
  const s = fresh();
  assert.equal(canExperiment(s, ["ramen"]).reason, "pick");
  assert.equal(canExperiment(s, ["ramen", "ramen", "ramen", "ramen"]).reason, "pick");
  assert.equal(canExperiment(s, ["ramen", "nope"]).reason, "pick");
  for (let i = 0; i < 3; i++) assert.ok(runExperiment(s, ["cheese", "yogurt"]).ok);
  assert.equal(labTriesLeft(s), 0);
  assert.equal(runExperiment(s, ["cheese", "yogurt"]).reason, "tries");
  s.day += 1;
  assert.equal(labTriesLeft(s), 3);
  s.gold = 20;
  assert.equal(canExperiment(s, ["cheese", "yogurt"]).reason, "gold");
});

test("hidden recipes: discovery survives save round-trip, lab tries too", () => {
  const s = fresh();
  runExperiment(s, ["ramen", "egg", "seaweed"]);
  const back = normalizeV3(JSON.parse(JSON.stringify(s)));
  assert.ok(back.meta.unlocks.recipes.includes("hidden_egg_ramen"));
  assert.equal(back.recipes.hidden_egg_ramen, 1);
  assert.equal(labTriesLeft(back), 2);
});

test("menu tab shows the lab and a hidden tag", () => {
  const src = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(src, /body\.append\(grid, labSection\(\)\)/);
  assert.match(src, /숨은 레시피 실험실/);
  assert.match(src, /rec\.hidden/);
});
