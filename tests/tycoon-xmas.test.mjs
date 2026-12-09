// 크리스마스 시즌 (12-09): 제미나이 모델 파츠 6 + 데코 5, 팔지 않고 12/18~12/31 영업 마감 선물로만
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCleanState, completeDay, FURNITURE_CATALOG, isFurnitureUnlocked } from "../public/tycoon-engine.mjs";
import { XMAS_GIFTS, XMAS_FURNITURE, XMAS_FURNITURE_HEIGHT, xmasSeasonYear, grantXmasDayGift, xmasGiftsLeft } from "../public/tycoon-xmas.mjs";
import { COSMETIC_PART_BY_ID, drawCosmeticPartsHead, drawCosmeticPartsBody } from "../public/tycoon-cosmetic-parts.mjs";
import { buyCosmeticPart, partsForSpecies } from "../public/tycoon-cosmetic-shop.mjs";
import { FURNITURE_MODELS } from "../public/tycoon-furniture-models.mjs";
import { ensureMeta } from "../public/tycoon-achievements.mjs";

const kst = (iso) => Date.parse(`${iso}+09:00`);
const XMAS_DAY = kst("2026-12-24T20:00:00");
const PARTS = XMAS_GIFTS.filter((g) => g.kind === "part").map((g) => g.id);

test("xmas: season is real 12/18 ~ 12/31 in KST", () => {
  assert.equal(xmasSeasonYear(kst("2026-12-17T23:59:00")), 0);
  assert.equal(xmasSeasonYear(kst("2026-12-18T00:00:00")), 2026);
  assert.equal(xmasSeasonYear(kst("2026-12-31T23:59:00")), 2026);
  assert.equal(xmasSeasonYear(kst("2027-01-01T00:00:00")), 0);
  assert.equal(xmasSeasonYear(kst("2027-12-20T12:00:00")), 2027);
});

test("xmas: 11 gifts, one per closed day in season, owned ones skipped, nothing outside season", () => {
  assert.equal(XMAS_GIFTS.length, 11);
  assert.equal(PARTS.length, 6);
  const s = createCleanState();
  ensureMeta(s);
  assert.equal(grantXmasDayGift(s, kst("2026-12-10T12:00:00")), null);
  s.meta.unlocks.cosmetics.push("cp_xmas_snowman_hat"); // 이미 가진 건 건너뜀
  const got = [];
  for (let i = 0; i < 12; i++) { const g = grantXmasDayGift(s, XMAS_DAY); if (g) got.push(g.id); }
  assert.equal(got.length, 10);
  assert.ok(!got.includes("cp_xmas_snowman_hat"));
  assert.equal(got[0], "xmas_tree");
  assert.equal(xmasGiftsLeft(s), 0);
  for (const id of PARTS) assert.ok(s.meta.unlocks.cosmetics.includes(id));
  for (const f of XMAS_FURNITURE) assert.ok(isFurnitureUnlocked(s, f.id), f.id);
});

test("xmas: not for sale — parts limited (hidden until owned), furniture reward-only, free, one each", () => {
  const s = createCleanState();
  ensureMeta(s);
  for (const id of PARTS) {
    const p = COSMETIC_PART_BY_ID.get(id);
    assert.ok(p.limited && p.scope === "universal", id);
    assert.equal(buyCosmeticPart(createCleanState(), id, "bunny").ok, false);
    assert.ok(!partsForSpecies("bunny", s).some((x) => x.id === id));
  }
  const slots = PARTS.map((id) => COSMETIC_PART_BY_ID.get(id).slot).sort();
  assert.deepEqual(slots, ["body", "body", "face", "face", "head", "head"]); // 세트마다 머리·얼굴·몸 한 칸씩
  for (const f of XMAS_FURNITURE) {
    const def = FURNITURE_CATALOG.find((x) => x.id === f.id);
    assert.ok(def && def.reward && def.cost === 0 && def.limit === 1, f.id);
    assert.equal(isFurnitureUnlocked(s, f.id), false);
    assert.equal(typeof FURNITURE_MODELS[f.id], "function");
    assert.ok(XMAS_FURNITURE_HEIGHT[f.id] > 0);
  }
});

test("xmas: completeDay in season hands out the next gift with a toast", () => {
  const s = createCleanState();
  const real = Date.now;
  Date.now = () => XMAS_DAY;
  try {
    const out = completeDay(s);
    assert.equal(out.xmas?.id, "xmas_tree");
    assert.ok(s.meta.unlocks.furniture.includes("xmas_tree"));
  } finally {
    Date.now = real;
  }
  const out2 = completeDay(createCleanState());
  if (!xmasSeasonYear()) assert.equal(out2.xmas, null);
});

function mockBatch() {
  const calls = [];
  return { calls, add: (geo, mat, hex, x, y, z, sx = 1, sy = 1, sz = 1) => calls.push({ geo, mat, hex, x, y, z, sx, sy, sz }) };
}

test("xmas: parts ≤ 9 primitives on every species (snowman hat ≤ 11), glow only on the Rudolph nose", () => {
  const sb = { sx: 1, sy: 1, sz: 1, armX: 0.34, footX: 0.14, tailZ: -0.3 };
  for (const id of PARTS) {
    for (const species of ["human", "bunny", "bear", "cat", "penguin", "tiger", "squirrel"]) {
      const b = mockBatch();
      drawCosmeticPartsHead(b, [id], { species }, 0, 0);
      drawCosmeticPartsBody(b, [id], { species }, 0.42, sb, 0);
      const cap = id === "cp_xmas_snowman_hat" ? 11 : 9; // 눈 더미 공이 늘어 모자만 11개 (12-09 재의뢰)
      assert.ok(b.calls.length > 0 && b.calls.length <= cap, `${id}@${species}: ${b.calls.length}`);
      const glow = b.calls.filter((c) => c.mat === "glow").length;
      assert.equal(glow, id === "cp_xmas_rudolph_nose" ? 1 : 0, id);
    }
  }
});

test("xmas: decor models stay in their footprint and near the planned height, ≤ 45 primitives", () => {
  const K = {
    PALETTE: new Proxy({}, { get: () => "#F7EFE5" }),
    boxAt(b, color, x, z, w, h, d, y0 = 0, ry = 0, pick = null, mat = "plush") { b.add("box", mat, color, x, y0 + h / 2, z, w, h, d); },
    softShadow() {},
  };
  for (const f of XMAS_FURNITURE) {
    const b = mockBatch();
    FURNITURE_MODELS[f.id](b, 0, 0, f.w, f.h, "std", "plush", K, 0);
    assert.ok(b.calls.length <= 45, `${f.id}: ${b.calls.length}`);
    for (const c of b.calls) {
      assert.ok(Math.abs(c.x) <= f.w / 2 + 0.05 && Math.abs(c.z) <= f.h / 2 + 0.05, `${f.id} ${c.geo} at ${c.x.toFixed(2)},${c.z.toFixed(2)}`);
      assert.notEqual(String(c.hex).toLowerCase(), "#000000");
    }
    const top = Math.max(...b.calls.map((c) => c.y + c.sy / 2));
    assert.ok(Math.abs(top - XMAS_FURNITURE_HEIGHT[f.id]) <= XMAS_FURNITURE_HEIGHT[f.id] * 0.15, `${f.id} top ${top.toFixed(2)}`);
  }
});

test("xmas: snowman · Rudolph suits hide the base outfit under the suit (12-09)", () => {
  const src = readFileSync(new URL("../public/tycoon-renderer.js", import.meta.url), "utf8");
  assert.match(src, /const FULL_SUIT_SLEEVE = \{ cp_xmas_snowman_suit: "#FFFDF8", cp_xmas_rudolph_suit: "#9E6E4C" \}/);
  assert.match(src, /const outfitFn = [^\n]*!suitSleeve/);
  assert.match(src, /suitSleeve \? \{ \.\.\.look, outfit: suitSleeve \}/);
});
