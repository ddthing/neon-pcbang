import test from "node:test";
import assert from "node:assert/strict";
import { createCleanState } from "../public/tycoon-engine.mjs";
import {
  partsForSpecies, hiddenSpeciesPartCount, buyCosmeticPart, equipCosmeticPart, unequipCosmeticPart, equippedParts, ownsPart, partPrice,
} from "../public/tycoon-cosmetic-shop.mjs";
import { COSMETIC_PARTS_CATALOG } from "../public/tycoon-cosmetic-parts.mjs";

test("종족마다 공용 8종 + 자기 종족 전용만 판다 (여우 내부 키는 tiger)", () => {
  const universal = COSMETIC_PARTS_CATALOG.filter((p) => !p.species).length;
  assert.equal(partsForSpecies("human").length, universal);
  const fox = partsForSpecies("tiger");
  assert.ok(fox.some((p) => p.id === "cp_fox_spirit_mask"));
  assert.ok(!fox.some((p) => p.id === "cp_cat_fish_hat"));
});

test("골드로 사면 바로 장착되고, 같은 부위는 하나만 낀다", () => {
  const s = createCleanState();
  s.gold = 5000;
  const r = buyCosmeticPart(s, "cp_univ_star_halo", "human");
  assert.equal(r.ok, true);
  assert.equal(s.gold, 5000 - partPrice("cp_univ_star_halo"));
  assert.ok(ownsPart(s, "cp_univ_star_halo"));
  assert.deepEqual(equippedParts(s), ["cp_univ_star_halo"]);
  assert.equal(buyCosmeticPart(s, "cp_univ_star_halo", "human").reason, "owned");
  buyCosmeticPart(s, "cp_univ_propeller_cap", "human"); // 같은 머리 부위 → 헤일로 대신 낌
  assert.deepEqual(equippedParts(s), ["cp_univ_propeller_cap"]);
  assert.equal(equipCosmeticPart(s, "cp_univ_star_halo", "human").ok, true);
  assert.deepEqual(equippedParts(s), ["cp_univ_star_halo"]);
  unequipCosmeticPart(s, "cp_univ_star_halo");
  assert.deepEqual(equippedParts(s), []);
});

test("다른 종족 전용·골드 부족·안 산 파츠는 거절", () => {
  const s = createCleanState();
  s.gold = 100;
  assert.equal(buyCosmeticPart(s, "cp_univ_star_halo", "human").reason, "gold");
  s.gold = 9999;
  assert.equal(buyCosmeticPart(s, "cp_cat_fish_hat", "bear").reason, "species");
  assert.equal(equipCosmeticPart(s, "cp_univ_angel_wings", "human").reason, "not-owned");
  s.meta.cosmeticParts = ["cp_univ_angel_wings", "nope"]; // 안 산 것·없는 id 는 장착 목록에서 빠진다
  assert.deepEqual(equippedParts(s), []);
});

test("산 파츠와 장착 파츠는 저장·불러오기 뒤에도 남는다", async () => {
  const { serializeSave, migrateSave } = await import("../public/tycoon-save.mjs");
  const s = createCleanState();
  s.gold = 5000;
  buyCosmeticPart(s, "cp_univ_cloud_cape", "human");
  const back = migrateSave(JSON.parse(serializeSave(s))).state;
  assert.ok(ownsPart(back, "cp_univ_cloud_cape"));
  assert.deepEqual(equippedParts(back), ["cp_univ_cloud_cape"]);
});

test("보이는 파츠 + 다른 종족 전용(숨김) = 한정판 뺀 전체 (뮤즈 검수 12-07)", () => {
  const total = COSMETIC_PARTS_CATALOG.filter((p) => !p.limited).length;
  for (const sp of ["human", "bunny", "tiger"]) {
    assert.equal(partsForSpecies(sp).length + hiddenSpeciesPartCount(sp), total, sp);
  }
  assert.ok(hiddenSpeciesPartCount("bunny") > 0);
});
