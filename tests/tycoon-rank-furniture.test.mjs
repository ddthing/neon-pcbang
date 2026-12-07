import test from "node:test";
import assert from "node:assert/strict";
import {
  createCleanState, FURNITURE_CATALOG, isFurnitureUnlocked, placeFurniture, shopRankTier,
} from "../public/tycoon-engine.mjs";
import { RANK_FURNITURE_ITEMS } from "../public/tycoon-rank-art.mjs";

test("등급 전용 가구 20종이 가구 카탈로그에 제안가·꾸밈 점수 그대로 들어간다", () => {
  assert.equal(RANK_FURNITURE_ITEMS.length, 20);
  for (const it of RANK_FURNITURE_ITEMS) {
    const def = FURNITURE_CATALOG.find((f) => f.id === it.id);
    assert.ok(def, it.id);
    assert.equal(def.cost, it.suggestedCost);
    assert.equal(def.decor, it.decor);
    assert.equal(def.reqRankTier, it.rankTier);
  }
  assert.equal(new Set(FURNITURE_CATALOG.map((f) => f.id)).size, FURNITURE_CATALOG.length);
});

test("가게 등급이 오르기 전에는 그 등급 세트를 살 수 없다", () => {
  const s = createCleanState();
  s.gold = 99999;
  assert.equal(shopRankTier(s), 0);
  assert.equal(isFurnitureUnlocked(s, "rk_alley_chalkboard"), true);
  assert.equal(isFurnitureUnlocked(s, "rk_town_coffee_cart"), false);
  assert.equal(placeFurniture(s, "rk_national_fountain", 10, 10).reason, "locked");
  s.meta.shopRank = { id: "landmark", reached: { alley: 1, landmark: 9 } };
  assert.equal(shopRankTier(s), 3);
  assert.equal(isFurnitureUnlocked(s, "rk_landmark_trophy_case"), true);
  assert.equal(isFurnitureUnlocked(s, "rk_national_fountain"), false);
});
