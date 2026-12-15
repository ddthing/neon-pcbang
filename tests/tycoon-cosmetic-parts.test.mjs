import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AVATAR_WARDROBE } from "../public/tycoon-wardrobe.mjs";
import {
  COSMETIC_PALETTE,
  COSMETIC_PARTS_CATALOG,
  COSMETIC_PART_BY_ID,
  COSMETIC_UNIVERSAL_PARTS,
  COSMETIC_SPECIES_PARTS,
  isPartCompatibleWithSpecies,
  normalizeCosmeticPartIds,
  drawCosmeticPartsBody,
  drawCosmeticPartsTail,
  drawCosmeticPartsHead,
  drawCosmeticPartsEar,
  partsHideEars,
} from "../public/tycoon-cosmetic-parts.mjs";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");

function parseSharedKeys(rendererSrc) {
  const geoMatch = rendererSrc.match(/const geo = \{([\s\S]*?)\n\s*\};/);
  assert.ok(geoMatch, "SHARED.geo block must exist");
  const validGeos = new Set([...geoMatch[1].matchAll(/^\s*([a-zA-Z0-9_]+)\s*:/gm)].map((m) => m[1]));

  const matMatch = rendererSrc.match(/const mat = \{([\s\S]*?)\n\s*\};/);
  assert.ok(matMatch, "SHARED.mat block must exist");
  const validMats = new Set([...matMatch[1].matchAll(/^\s*([a-zA-Z0-9_]+)\s*:/gm)].map((m) => m[1]));
  return { validGeos, validMats };
}

function makeMockBatch() {
  const calls = [];
  return {
    calls,
    add(geo, mat, hex, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0, rx = 0, rz = 0, pick = null) {
      calls.push({ geo, mat, hex, x, y, z, sx, sy, sz, ry, rx, rz, pick });
    },
  };
}

function assertValidCalls(calls, validGeos, validMats, label) {
  assert.ok(calls.length > 0, `${label} must emit at least 1 primitive`);
  for (let i = 0; i < calls.length; i++) {
    const c = calls[i];
    assert.ok(validGeos.has(c.geo), `${label}[${i}] unknown geo "${c.geo}"`);
    assert.ok(validMats.has(c.mat), `${label}[${i}] unknown mat "${c.mat}"`);
    assert.match(String(c.hex), /^#[0-9a-fA-F]{6}$/, `${label}[${i}] invalid hex "${c.hex}"`);
    assert.notEqual(c.hex.toLowerCase(), "#000000", `${label}[${i}] must not use pure black #000000`);
    for (const key of ["x", "y", "z", "sx", "sy", "sz", "ry", "rx", "rz"]) {
      assert.ok(Number.isFinite(c[key]), `${label}[${i}].${key} must be finite, got ${c[key]}`);
    }
    assert.ok(c.sx > 0 && c.sy > 0 && c.sz > 0, `${label}[${i}] scales must be positive`);
  }
}

test("cosmetic catalog defines 38 universal (300-900G) and 11 non-limited species parts (500-1200G)", () => {
  // 상시 20 + 신년 한정 2 + 설 한정 1 + 국경일 1 + 크리스마스 한정 6 + 의상 1~4차 29 (12-10, 도토리 모자는 전 종족판으로 공용 전환) + 쉬는 날 목욕탕 한정 1 (12-14) + 사과 선물 한정 2 (12-14)
  assert.equal(COSMETIC_PARTS_CATALOG.length, 63);
  assert.equal(COSMETIC_PART_BY_ID.size, 63);
  assert.equal(COSMETIC_UNIVERSAL_PARTS.filter((p) => !p.limited).length, 38);
  assert.equal(COSMETIC_SPECIES_PARTS.length, 11);

  const validSpecies = new Set(AVATAR_WARDROBE.skins.map((s) => s.species));
  const validSlots = new Set(["head", "face", "neck", "back", "body", "ear", "tail"]);
  const validAnchors = new Set(["head", "ear", "body", "tail"]);
  const seenIds = new Set();

  for (const p of COSMETIC_PARTS_CATALOG) {
    assert.ok(p.id.startsWith("cp_"), `${p.id} must start with cp_`);
    assert.ok(!seenIds.has(p.id), `duplicate id ${p.id}`);
    seenIds.add(p.id);
    assert.equal(COSMETIC_PART_BY_ID.get(p.id), p);
    assert.equal(p.limited, /^cp_(newyear|seol|national|xmas|bath|sorry)_/.test(p.id), `${p.id} limited only for holiday gifts`);
    assert.ok(validSlots.has(p.slot), `${p.id} invalid slot ${p.slot}`);
    assert.ok(validAnchors.has(p.anchor), `${p.id} invalid anchor ${p.anchor}`);
    assert.ok(p.name && p.desc);

    if (p.scope === "universal") {
      assert.equal(p.species, null);
      assert.equal(p.speciesLabel, "공용");
      if (p.limited) assert.equal(p.suggestedCost, 0, `${p.id} limited gifts are not sold`);
      else assert.ok(p.suggestedCost >= 300 && p.suggestedCost <= 900, `${p.id} universal price out of range: ${p.suggestedCost}`);
    } else {
      assert.equal(p.scope, "species");
      assert.ok(validSpecies.has(p.species), `${p.id} unknown species ${p.species}`);
      assert.ok(p.suggestedCost >= 500 && p.suggestedCost <= 1200, `${p.id} species price out of range: ${p.suggestedCost}`);
    }
  }

  // Verify Fox uses internal key "tiger" with Korean label "여우"
  const foxParts = COSMETIC_SPECIES_PARTS.filter((p) => p.species === "tiger");
  assert.equal(foxParts.length, 2);
  assert.ok(foxParts.every((p) => p.speciesLabel === "여우"));
});

test("species compatibility filtering and normalization handle valid, mismatched, and invalid IDs cleanly", () => {
  assert.equal(isPartCompatibleWithSpecies("cp_univ_star_halo", "human"), true);
  assert.equal(isPartCompatibleWithSpecies("cp_univ_star_halo", "penguin"), true);
  assert.equal(isPartCompatibleWithSpecies("cp_bear_honey_pot_hat", "bear"), true);
  assert.equal(isPartCompatibleWithSpecies("cp_bear_honey_pot_hat", "cat"), false);
  assert.equal(isPartCompatibleWithSpecies("cp_fox_willow_flame", "tiger"), true);
  assert.equal(isPartCompatibleWithSpecies("cp_fox_willow_flame", "fox"), false);
  assert.equal(isPartCompatibleWithSpecies("unknown_part", "bunny"), false);

  assert.deepEqual(
    normalizeCosmeticPartIds(
      ["cp_univ_star_halo", "cp_univ_star_halo", "cp_bunny_ear_ribbons", "cp_bear_honey_pot_hat", "bad_id"],
      "bunny",
    ),
    ["cp_univ_star_halo", "cp_bunny_ear_ribbons"],
  );
  assert.deepEqual(normalizeCosmeticPartIds(null, "bunny"), []);
});

test("all 20 cosmetic parts emit valid SHARED primitives on matching species and 0 on incompatible species", () => {
  const rendererSrc = read("public/tycoon-renderer.js");
  const { validGeos, validMats } = parseSharedKeys(rendererSrc);
  const sb = { sx: 1, sy: 1, sz: 1, armX: 0.34, footX: 0.14, tailZ: -0.3 };

  for (const part of COSMETIC_PARTS_CATALOG) {
    const testSpecies = part.species ? [part.species] : ["human", "bunny", "bear", "penguin", "tiger"];
    for (const sp of testSpecies) {
      const b = makeMockBatch();
      const look = { species: sp, fur: "#F7ECEE" };
      drawCosmeticPartsBody(b, [part.id], look, 0.42, sb, 0.35);
      drawCosmeticPartsTail(b, [part.id], look, 0.42, sb, 0.1, 0.35);
      drawCosmeticPartsHead(b, [part.id], look, 0.35, 0);
      drawCosmeticPartsEar(b, [part.id], look, 0.35);
      assertValidCalls(b.calls, validGeos, validMats, `${part.id}@${sp}`);
    }

    if (part.species) {
      const wrongSpecies = part.species === "cat" ? "penguin" : "cat";
      const b = makeMockBatch();
      const look = { species: wrongSpecies, fur: "#F7ECEE" };
      drawCosmeticPartsBody(b, [part.id], look, 0.42, sb, 0);
      drawCosmeticPartsTail(b, [part.id], look, 0.42, sb, 0, 0);
      drawCosmeticPartsHead(b, [part.id], look, 0, 0);
      drawCosmeticPartsEar(b, [part.id], look, 0);
      assert.equal(b.calls.length, 0, `${part.id} must emit 0 calls for incompatible species ${wrongSpecies}`);
    }
  }
});

test("cosmetic module obeys STYLE_GUIDE rules and addCharacter hook order preserves mobile hair contract", () => {
  const src = read("public/tycoon-cosmetic-parts.mjs");
  const code = src.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
  const rendererSrc = read("public/tycoon-renderer.js");
  const pictographic = /\p{Extended_Pictographic}/u;

  assert.doesNotMatch(code, /\bTHREE\b/);
  assert.doesNotMatch(code, /MeshStandardMaterial|MeshPhongMaterial|flatShading/);
  assert.doesNotMatch(src, /#000000\b|#000\b|0x000000\b/i);
  assert.equal(pictographic.test(src), false);
  for (const hex of Object.values(COSMETIC_PALETTE)) {
    assert.match(hex, /^#[0-9a-fA-F]{6}$/);
    assert.notEqual(hex.toLowerCase(), "#000000");
  }

  const addCharStart = rendererSrc.indexOf("function addCharacter(");
  const addCharBody = rendererSrc.slice(addCharStart, rendererSrc.indexOf("// 6) 업무 도구", addCharStart));
  const hairPos = addCharBody.indexOf("hairAndHatParts(b, look, t, headY - 1.06");
  const headCosPos = addCharBody.indexOf("drawCosmeticPartsHead(b, cosmeticParts");
  const earLagPos = addCharBody.indexOf("const earLagY =");
  const earPartsPos = addCharBody.indexOf("earParts(b, look)");
  const earCosPos = addCharBody.indexOf("drawCosmeticPartsEar(b, cosmeticParts");
  assert.ok(hairPos > 0 && headCosPos > hairPos && earLagPos > headCosPos, "head cosmetics must precede earLagY");
  assert.ok(earPartsPos > earLagPos && earCosPos > earPartsPos, "ear cosmetics must follow earParts inside earLagY");
});

test("snowman top hat tucks long ears, bust widens for head parts, HUD portrait shows parts (12-09)", () => {
  assert.equal(partsHideEars(["cp_xmas_snowman_hat"], "bunny"), true);
  assert.equal(partsHideEars([{ id: "cp_xmas_snowman_hat" }], "cat"), true);
  assert.equal(partsHideEars(["cp_xmas_snowman_hat"], "tiger"), true);
  assert.equal(partsHideEars(["cp_xmas_snowman_hat"], "bear"), false);
  assert.equal(partsHideEars(["cp_xmas_antler_band"], "bunny"), false);
  assert.equal(partsHideEars(null, "bunny"), false);
  const renderer = read("public/tycoon-renderer.js");
  assert.match(renderer, /partsHideEars\(cosmeticParts, look\.species\)/);
  assert.match(renderer, /BUST_FRAME_TALL/);
  const v2 = read("public/tycoon-v2.js");
  const hud = v2.slice(v2.indexOf("function renderHudPortrait"), v2.indexOf("function renderHudPortrait") + 1500);
  assert.match(hud, /cosmeticParts: parts/);
  assert.match(hud, /parts\.join/);
});

test("의상 1~4차 30파츠: 전 종족 골드 상시 판매, 후드는 귀·꼬리 코트는 종족 꼬리를 숨기고 몸 옷은 소매색이 있다", async () => {
  const P = await import("../public/tycoon-cosmetic-parts.mjs");
  const ids = P.COSMETIC_PARTS_CATALOG.filter((p) => /^cp_(win|spr|sea|aut)_/.test(p.id) || p.id === "cp_squirrel_acorn_beret");
  assert.equal(ids.length, 30);
  for (const p of ids) {
    assert.equal(p.limited, false, p.id);
    assert.equal(p.species, null, p.id);
    assert.ok(p.suggestedCost >= 450 && p.suggestedCost <= 900, p.id);
    if (p.slot === "body") assert.match(P.partSleeve(p.id), /^#[0-9A-F]{6}$/i, `${p.id} 소매색`);
    else assert.equal(P.partSleeve(p.id), null, p.id);
  }
  for (const sp of ["human", "bunny", "tiger"]) assert.equal(P.partsHideEars(["cp_sea_whale_hood"], sp), true);
  assert.equal(P.partsHideEars(["cp_aut_eringi_hat"], "bunny"), false);
  assert.equal(P.partsHideTail(["cp_aut_fox_cloak"]), true);
  assert.equal(P.partsHideTail(["cp_aut_maple_cape"]), false);
  const src = (await import("node:fs")).readFileSync(new URL("../public/tycoon-cosmetic-parts.mjs", import.meta.url), "utf8");
  for (const p of ids) assert.match(src, new RegExp(`case "${p.id}": \\{`), `${p.id} 그리기 코드`);
});
