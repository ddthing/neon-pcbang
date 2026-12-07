// 매점 확장 ② — 계절 한정 메뉴(봄·여름·가을) + 축 10 폭염 주간 메뉴(김치전·수박 화채는 축 10 것을 그대로 씀)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCleanState, RECIPES, isRecipeAvailable, unlockOrUpgradeRecipe } from "../public/tycoon-engine.mjs";
import { RECIPE_CATEGORY } from "../public/tycoon-snackbar.mjs";
import { limitedActive, limitedLabel } from "../public/tycoon-menu.mjs";
import { calendarEventsForDay } from "../public/tycoon-events.mjs";
import { hasIcon } from "../public/ui-icons.mjs";

const byId = (id) => RECIPES.find((r) => r.id === id);
const SEASONAL = ["spring_strawberry_latte", "spring_egg_sandwich", "summer_bibim_ramen", "autumn_goguma", "autumn_hoppang"];
const WEATHER = ["heat_naengmyeon", "heat_sikhye"];
function at(seasonIndex, day = 1) {
  const s = createCleanState();
  s.seasonIndex = seasonIndex;
  s.day = day;
  s.gold = 10_000;
  return s;
}
test("seasonal menus: defined with category, icon and price inside the limited band", () => {
  for (const id of [...SEASONAL, ...WEATHER]) {
    const r = byId(id);
    assert.ok(r?.limited, id);
    assert.ok(RECIPE_CATEGORY[id], `${id} category`);
    assert.ok(hasIcon(r.cookIcon), `${id} icon`);
    for (const [ic] of r.cookSteps || []) assert.ok(hasIcon(ic), `${id} step ${ic}`);
    assert.ok(r.unlockCost >= 560 && r.unlockCost <= 980, `${id} unlock`);
    assert.ok(r.basePrice >= 40 && r.basePrice <= 66, `${id} price`);
  }
});

test("seasonal menus: open all week in their season, closed otherwise", () => {
  const season = { spring: 0, summer: 1, autumn: 2 };
  for (const id of SEASONAL) {
    const si = season[id.split("_")[0]];
    for (let k = 0; k < 4; k++) {
      for (let d = 0; d < 7; d++) assert.equal(limitedActive(at(k, k * 7 + d + 1), byId(id)), k === si, `${id} season ${k} day ${d}`);
    }
  }
  assert.equal(limitedLabel(byId("spring_strawberry_latte")), "봄 한정");
  assert.equal(limitedLabel(byId("heat_sikhye")), "폭염 주간 한정");
  // 기존 한정 메뉴 이름표는 그대로
  assert.equal(limitedLabel(byId("summer_bingsu")), "여름방학 한정");
});

test("heat-week menus: open with the axis-10 heat week (from 동네 명소), not on a plain hot day", () => {
  const ref = byId("heat_hwachae"); // 축 10 폭염 주간 메뉴와 같이 열리고 닫힌다
  for (const tier of [null, "hotspot"]) {
    for (let d = 1; d <= 56; d++) {
      const s = at(Math.floor((d - 1) / 7) % 4, d);
      if (tier) s.meta.shopRank = { id: tier, reached: { alley: 1, town: 2, hotspot: 3 } };
      assert.equal(limitedActive(s, byId("heat_naengmyeon")), limitedActive(s, ref), `day ${d}`);
      assert.equal(limitedActive(s, byId("heat_sikhye")), limitedActive(s, ref), `day ${d}`);
    }
  }
  // 겹치는 스펙 메뉴는 하나만: 김치전·수박화채는 축 10 것
  assert.equal(RECIPES.filter((r) => /김치전/.test(r.name)).length, 1);
  assert.equal(RECIPES.filter((r) => /화채/.test(r.name)).length, 1);
});

test("seasonal menus: unlock in season, keep level, reopen next year", () => {
  const s = at(0, 1);
  assert.ok(unlockOrUpgradeRecipe(s, "spring_egg_sandwich").ok);
  s.seasonIndex = 1; s.day = 8;
  assert.equal(isRecipeAvailable(s, byId("spring_egg_sandwich")), false);
  assert.equal(unlockOrUpgradeRecipe(s, "spring_egg_sandwich").reason, "locked");
  s.seasonIndex = 0; s.day = 29;
  assert.equal(isRecipeAvailable(s, byId("spring_egg_sandwich")), true);
  assert.equal(s.recipes.spring_egg_sandwich, 1);
});

test("menu tab: off-season limited menus collapse into one row", () => {
  const src = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(src, /laterMenus\.push\(rec\)/);
  assert.match(src, /다시 열리는 한정 메뉴/);
});
