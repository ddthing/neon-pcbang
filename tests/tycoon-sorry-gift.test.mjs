import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SORRY_GIFT, claimSorryGift } from "../public/tycoon-sorry-gift.mjs";
import { COSMETIC_PART_BY_ID, PART_SLEEVE, PART_HIDES_TAIL, partsHideEars, drawCosmeticPartsHead, drawCosmeticPartsBody } from "../public/tycoon-cosmetic-parts.mjs";
import { partsForSpecies, buyCosmeticPart, partTab } from "../public/tycoon-cosmetic-shop.mjs";
import { createCleanState } from "../public/tycoon-engine.mjs";

const before = Date.UTC(2026, 11, 14, 3, 0, 0);
const lastMinute = Date.UTC(2026, 11, 31, 14, 59, 0); // 한국 12/31 23:59
const after = Date.UTC(2026, 11, 31, 15, 0, 0); // 한국 1/1 00:00

test("사과 선물: 기간 안에 한 번만 두 파츠를 받는다", () => {
  const s = createCleanState();
  assert.deepEqual(claimSorryGift(s, before), ["cp_sorry_apple_hat", "cp_sorry_tanghulu_suit"]);
  assert.ok(SORRY_GIFT.parts.every((id) => s.meta.unlocks.cosmetics.includes(id)));
  assert.deepEqual(claimSorryGift(s, before), []);
  assert.equal(s.meta.unlocks.cosmetics.filter((id) => id === "cp_sorry_apple_hat").length, 1);
  assert.equal(claimSorryGift(createCleanState(), lastMinute).length, 2);
  assert.deepEqual(claimSorryGift(createCleanState(), after), []);
  assert.deepEqual(claimSorryGift({}, before), []);
});

test("사과 선물 파츠: 팔지 않고, 받으면 옷장 모자와 의상 탭에 보인다", () => {
  const s = createCleanState();
  for (const id of SORRY_GIFT.parts) {
    assert.equal(COSMETIC_PART_BY_ID.get(id)?.limited, true);
    assert.equal(buyCosmeticPart(createCleanState(), id, "human").ok, false);
  }
  assert.equal(partTab("cp_sorry_apple_hat"), "headset");
  assert.equal(partTab("cp_sorry_tanghulu_suit"), "outfit");
  assert.ok(!partsForSpecies("cat", s).some((p) => p.id.startsWith("cp_sorry_")));
  claimSorryGift(s, before);
  for (const sp of ["human", "cat", "bunny", "penguin"]) {
    const ids = partsForSpecies(sp, s).map((p) => p.id);
    assert.ok(ids.includes("cp_sorry_apple_hat") && ids.includes("cp_sorry_tanghulu_suit"), sp);
  }
  assert.ok(PART_SLEEVE.cp_sorry_tanghulu_suit);
  assert.ok(PART_HIDES_TAIL.has("cp_sorry_tanghulu_suit"));
  assert.ok(partsHideEars(["cp_sorry_apple_hat"], "bunny"));
});

test("사과 선물 파츠: 머리와 몸 모델을 그리고 상시 움직이지 않는다", () => {
  const draw = (fn, ...args) => { const calls = []; fn({ add: (...a) => calls.push(a) }, ...args); return calls; };
  const sb = { sx: 1, sy: 1, sz: 1 };
  const h0 = draw(drawCosmeticPartsHead, ["cp_sorry_apple_hat"], { species: "cat" }, 0);
  const h1 = draw(drawCosmeticPartsHead, ["cp_sorry_apple_hat"], { species: "cat" }, 3.7);
  assert.ok(h0.length >= 10);
  assert.deepEqual(h0, h1);
  const b0 = draw(drawCosmeticPartsBody, ["cp_sorry_tanghulu_suit"], { species: "cat" }, 0.5, sb, 0);
  const b1 = draw(drawCosmeticPartsBody, ["cp_sorry_tanghulu_suit"], { species: "cat" }, 0.5, sb, 2.2);
  assert.ok(b0.length >= 10);
  assert.deepEqual(b0, b1);
});

test("사과 선물: 게임 화면이 서버 확인 뒤에 주고 선물 카드를 띄운다", () => {
  const src = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(src, /import \{ claimSorryGift \} from "\.\/tycoon-sorry-gift\.mjs";/);
  assert.match(src, /sorryGiftTick\(nowMs, wall\);/);
  assert.match(src, /kicker: "알려 드려요", title: "잠시 접속이 원활하지 않았어요"/);
});
