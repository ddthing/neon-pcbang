// 컨텐츠 확장 축 3 — 기간 한정 메뉴 · 메뉴 숙련도
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCleanState, RECIPES, isRecipeAvailable, unlockOrUpgradeRecipe } from "../public/tycoon-engine.mjs";
import { RECIPE_CATEGORY, recipeWeight } from "../public/tycoon-snackbar.mjs";
import { SAT_REASONS } from "../public/tycoon-market.mjs";
import {
  limitedActive, limitedLabel, MENU_MASTERY, menuMastery, recordMenuMastery, masteryOrderMult,
  pickRegularMenu, LIMITED_ORDER_WEIGHT,
} from "../public/tycoon-menu.mjs";

const byId = (id) => RECIPES.find((r) => r.id === id);
// 계절은 7일 주기: seasonIndex 0 봄 · 1 여름 · 2 가을 · 3 겨울, 대회 시즌은 계절 5일째(dayInSeason 4)부터
function at(seasonIndex, dayInSeason = 0) {
  const s = createCleanState();
  s.seasonIndex = seasonIndex;
  s.day = 1 + dayInSeason;
  s.gold = 10_000;
  return s;
}

test("limited menus: every limited recipe has a category and a real calendar event", () => {
  const limited = RECIPES.filter((r) => r.limited);
  assert.equal(limited.length, 19); // 오곡밥 포함 · 방학·대회 4종 + 축 10 계절 시즌 4종 + 매점 확장 ② 7종 + 새해 떡국 + 동지 팥죽 + 크리스마스 케이크(공동 목표)
  for (const r of limited) {
    assert.ok(RECIPE_CATEGORY[r.id], `${r.id} category`);
    assert.ok(limitedLabel(r).endsWith("한정"), r.id);
  }
});

test("limited menus: open only during their event and season", () => {
  assert.equal(limitedActive(at(1), byId("summer_bingsu")), true);
  assert.equal(limitedActive(at(3), byId("summer_bingsu")), false);
  assert.equal(limitedActive(at(3), byId("winter_odeng")), true);
  assert.equal(limitedActive(at(0, 1), byId("cheer_chicken")), false);
  assert.equal(limitedActive(at(0, 4), byId("cheer_chicken")), true);
  assert.equal(limitedActive(at(2, 5), byId("cheer_ade")), true);
  assert.equal(limitedLabel(byId("summer_bingsu")), "여름방학 한정");
  assert.equal(limitedLabel(byId("cheer_chicken")), "지역 e스포츠 대회 시즌 한정");
});

test("limited menus: can unlock in season, locked (but kept) out of season", () => {
  const s = at(1);
  assert.ok(unlockOrUpgradeRecipe(s, "summer_bingsu").ok);
  assert.equal(s.recipes.summer_bingsu, 1);
  s.seasonIndex = 2;
  assert.equal(isRecipeAvailable(s, byId("summer_bingsu")), false);
  assert.equal(unlockOrUpgradeRecipe(s, "summer_bingsu").reason, "locked");
  assert.equal(s.recipes.summer_bingsu, 1, "level stays for next summer");
  // 기본 메뉴는 영향 없음
  assert.equal(isRecipeAvailable(s, byId("cup_ramen")), true);
});

test("limited menus: ordered more while open", () => {
  const s = at(1);
  const base = recipeWeight(s, "iced_tea");
  assert.ok(Math.abs(recipeWeight(s, "summer_bingsu") / base - LIMITED_ORDER_WEIGHT) < 1e-9);
});

test("menu mastery: grows with cumulative sales and boosts order weight", () => {
  const s = createCleanState();
  assert.equal(menuMastery(s, "cup_ramen").lv, 0);
  let ups = 0;
  for (let i = 0; i < MENU_MASTERY[2].qty; i++) if (recordMenuMastery(s, "cup_ramen").leveledUp) ups += 1;
  const m = menuMastery(s, "cup_ramen");
  assert.equal(ups, 2);
  assert.equal(m.lv, 2);
  assert.equal(m.label, "단골 메뉴");
  assert.equal(m.nextQty, MENU_MASTERY[3].qty);
  assert.ok(Math.abs(masteryOrderMult(s, "cup_ramen") - 1.16) < 1e-9);
  assert.equal(masteryOrderMult(s, "iced_tea"), 1);
  // 매장을 새로 열어도 사장님 기록(meta)이라 남는다
  assert.equal(s.meta.menuMastery.cup_ramen, MENU_MASTERY[2].qty);
});

test("menu mastery: regulars ask for the best-raised menu half the time", () => {
  const s = createCleanState();
  s.meta.menuMastery = { jjagyechi: 300 };
  assert.equal(pickRegularMenu(s, ["cup_ramen", "jjagyechi", "iced_tea"], () => 0.1), "jjagyechi");
  assert.equal(pickRegularMenu(s, ["cup_ramen", "jjagyechi", "iced_tea"], (() => { const q = [0.9, 0]; return () => q.shift(); })()), "cup_ramen");
  assert.equal(SAT_REASONS.mastery, "단골이 아는 맛");
});

test("menu tab shows limited tag and mastery bar", () => {
  const src = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(src, /tv2-menu-limited/);
  assert.match(src, /메뉴 숙련도 ★/);
});
