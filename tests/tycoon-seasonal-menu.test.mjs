// 매점 확장 ② — 계절 한정 메뉴(봄·여름·가을) + 날씨 한정(비 오는 날·무더위 날)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCleanState, RECIPES, isRecipeAvailable, unlockOrUpgradeRecipe } from "../public/tycoon-engine.mjs";
import { RECIPE_CATEGORY } from "../public/tycoon-snackbar.mjs";
import { limitedActive, limitedLabel } from "../public/tycoon-menu.mjs";
import { calendarEventsForDay } from "../public/tycoon-events.mjs";
import { hasIcon } from "../public/ui-icons.mjs";

const byId = (id) => RECIPES.find((r) => r.id === id);
const SEASONAL = ["spring_strawberry_latte", "spring_egg_sandwich", "summer_bibim_ramen", "summer_watermelon", "autumn_goguma", "autumn_hoppang"];
const WEATHER = ["rain_kimchijeon", "heat_naengmyeon", "heat_sikhye"];
function at(seasonIndex, day = 1) {
  const s = createCleanState();
  s.seasonIndex = seasonIndex;
  s.day = day;
  s.gold = 10_000;
  return s;
}
/** 1년(4계절 × 7일) 동안 그 메뉴가 열린 날 수 */
function openDays(id, years = 4) {
  let n = 0;
  for (let d = 1; d <= 28 * years; d++) if (limitedActive(at(Math.floor((d - 1) / 7) % 4, d), byId(id))) n++;
  return n / years;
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
  assert.equal(limitedLabel(byId("rain_kimchijeon")), "비 오는 날 한정");
  // 기존 한정 메뉴 이름표는 그대로
  assert.equal(limitedLabel(byId("summer_bingsu")), "여름방학 한정");
});

test("weather menus: follow the day's weather", () => {
  for (let d = 1; d <= 112; d++) {
    const s = at(Math.floor((d - 1) / 7) % 4, d);
    const w = calendarEventsForDay(s).weather;
    assert.equal(limitedActive(s, byId("rain_kimchijeon")), w === "rainy_day");
    assert.equal(limitedActive(s, byId("heat_naengmyeon")), w === "hot_day");
    assert.equal(limitedActive(s, byId("heat_sikhye")), w === "hot_day");
  }
  // 1년(28일)에 비 오는 날 몇 번, 무더위는 여름에만 몇 번
  const rain = openDays("rain_kimchijeon");
  const heat = openDays("heat_sikhye");
  assert.ok(rain >= 2 && rain <= 8, `rain ${rain}`);
  assert.ok(heat >= 1 && heat <= 5, `heat ${heat}`);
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
