import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FURNITURE_CATALOG } from "../public/tycoon-engine.mjs";
import { SHOP_RANKS } from "../public/tycoon-achievements.mjs";
import {
  RANK_PALETTE,
  RANK_FURNITURE_SETS,
  RANK_FURNITURE_ITEMS,
  RANK_FURNITURE_BY_ID,
  RANK_FURNITURE_HEIGHT,
  RANK_ZONE_PROPOSALS,
  RANK_ZONE_PALETTE,
  drawRankFurnitureModel,
  drawRankZoneConstruction,
  drawRankZoneModel,
} from "../public/tycoon-rank-art.mjs";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");

function parseSharedKeys(rendererSrc) {
  const geoMatch = rendererSrc.match(/const geo = \{([\s\S]*?)\n\s*\};/);
  assert.ok(geoMatch, "SHARED.geo block must exist in public/tycoon-renderer.js");
  const validGeos = new Set([...geoMatch[1].matchAll(/^\s*([a-zA-Z0-9_]+)\s*:/gm)].map((m) => m[1]));

  const matMatch = rendererSrc.match(/const mat = \{([\s\S]*?)\n\s*\};/);
  assert.ok(matMatch, "SHARED.mat block must exist in public/tycoon-renderer.js");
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

function assertValidBatchCalls(calls, validGeos, validMats, label) {
  assert.ok(calls.length > 0, `${label} must emit at least 1 primitive`);
  for (let i = 0; i < calls.length; i++) {
    const c = calls[i];
    assert.ok(validGeos.has(c.geo), `${label}[${i}] uses unknown geo "${c.geo}"`);
    assert.ok(validMats.has(c.mat), `${label}[${i}] uses unknown mat "${c.mat}"`);
    assert.match(String(c.hex), /^#[0-9a-fA-F]{6}$/, `${label}[${i}] hex must be #RRGGBB, got ${c.hex}`);
    assert.notEqual(c.hex.toLowerCase(), "#000000", `${label}[${i}] must not use pure black #000000`);
    for (const key of ["x", "y", "z", "sx", "sy", "sz", "ry", "rx", "rz"]) {
      assert.ok(Number.isFinite(c[key]), `${label}[${i}].${key} must be finite, got ${c[key]}`);
    }
    assert.ok(c.sx > 0 && c.sy > 0 && c.sz > 0, `${label}[${i}] scales must be positive`);
  }
}

test("rank furniture sets cover all 5 SHOP_RANKS with 4 unique non-colliding items each (20 total)", () => {
  assert.equal(RANK_FURNITURE_SETS.length, 5);
  assert.equal(SHOP_RANKS.length, 5);
  assert.equal(RANK_FURNITURE_ITEMS.length, 20);
  assert.equal(RANK_FURNITURE_BY_ID.size, 20);

  // 엔진 카탈로그에 합쳐진 뒤(클로드 연결)에는 기본 가구와만 겹치지 않으면 된다
  const catalogIds = new Set(FURNITURE_CATALOG.filter((f) => f.reqRankTier == null).map((f) => f.id));
  const seenIds = new Set();

  RANK_FURNITURE_SETS.forEach((set, idx) => {
    const rank = SHOP_RANKS[idx];
    assert.equal(set.rankId, rank.id);
    assert.equal(set.rankTier, idx);
    assert.equal(set.rankName, rank.name);
    assert.ok(set.setId && set.setName);
    assert.equal(set.items.length, 4, `${set.rankId} must have 4 items`);

    for (const item of set.items) {
      assert.ok(item.id.startsWith(`rk_${rank.id}_`), `${item.id} must use rk_${rank.id}_ prefix`);
      assert.ok(!catalogIds.has(item.id), `${item.id} must not collide with FURNITURE_CATALOG`);
      assert.ok(!seenIds.has(item.id), `duplicate rank furniture id: ${item.id}`);
      seenIds.add(item.id);
      assert.equal(RANK_FURNITURE_BY_ID.get(item.id), item);
      assert.equal(item.rankId, rank.id);
      assert.equal(item.rankTier, idx);
      assert.equal(item.setId, set.setId);
      assert.equal(item.setName, set.setName);
      assert.ok(Number.isInteger(item.w) && item.w >= 1 && item.w <= 3);
      assert.ok(Number.isInteger(item.h) && item.h >= 1 && item.h <= 2);
      assert.ok(typeof item.height === "number" && item.height > 0.3 && item.height <= 3);
      assert.equal(RANK_FURNITURE_HEIGHT[item.id], item.height);
      assert.ok(item.suggestedCost > 0 && item.decor > 0);
      assert.ok(typeof item.name === "string" && item.name.trim().length > 0);
      assert.ok(typeof item.desc === "string" && item.desc.trim().length > 0);
    }
  });
});

test("upper-rank zone proposals cover landmark and national tiers with valid style metadata", () => {
  assert.equal(RANK_ZONE_PROPOSALS.length, 2);
  assert.deepEqual(RANK_ZONE_PROPOSALS.map((z) => z.id), ["streaming_studio", "esports_arena"]);
  assert.equal(RANK_ZONE_PALETTE.streaming_studio.rankId, "landmark");
  assert.equal(RANK_ZONE_PALETTE.streaming_studio.rankTier, 3);
  assert.equal(RANK_ZONE_PALETTE.esports_arena.rankId, "national");
  assert.equal(RANK_ZONE_PALETTE.esports_arena.rankTier, 4);

  for (const z of RANK_ZONE_PROPOSALS) {
    assert.ok(z.name && z.desc && z.placementNote);
    assert.ok(z.tileW >= 12 && z.tileH >= 10);
    assert.ok(z.suggestedSeats >= 4 && z.suggestedCost > 0 && z.hourlyMultProposal >= 1.5);
    assert.equal(z.floorPair.length, 2);
    for (const hex of [...z.floorPair, z.grout, z.rug, z.accent, z.constTheme.tarp, z.constTheme.strip, z.constTheme.deck]) {
      assert.match(hex, /^#[0-9a-fA-F]{6}$/);
      assert.notEqual(hex.toLowerCase(), "#000000");
    }
  }
});

test("all 20 rank furniture items and both upper-rank zones emit valid SHARED primitives in every render mode", () => {
  const rendererSrc = read("public/tycoon-renderer.js");
  const { validGeos, validMats } = parseSharedKeys(rendererSrc);

  // Unknown id returns false without emitting
  const unknownBatch = makeMockBatch();
  assert.equal(drawRankFurnitureModel(unknownBatch, "does_not_exist", 0, 0, 1, 1, "std"), false);
  assert.equal(unknownBatch.calls.length, 0);

  for (const item of RANK_FURNITURE_ITEMS) {
    for (const mat of ["std", "ghost"]) {
      const b = makeMockBatch();
      const handled = drawRankFurnitureModel(b, item.id, 0, 0, item.w, item.h, mat);
      assert.equal(handled, true, `${item.id} (${mat}) must be handled`);
      assertValidBatchCalls(b.calls, validGeos, validMats, `${item.id}:${mat}`);
      if (mat === "ghost") {
        assert.ok(b.calls.every((c) => c.mat === "ghost"), `${item.id} ghost mode must use ghost material only`);
      }
    }
  }

  for (const z of RANK_ZONE_PROPOSALS) {
    const hw = z.tileW / 2;
    const hh = z.tileH / 2;
    const bounds = { x0: -hw, x1: hw, z0: -hh, z1: hh, cx: 0, cz: 0 };

    for (const opts of [
      { night: false, decorOnly: false },
      { night: true, decorOnly: false },
      { night: false, decorOnly: true },
    ]) {
      const b = makeMockBatch();
      const handled = drawRankZoneModel(b, z.id, bounds, opts);
      assert.equal(handled, true);
      assertValidBatchCalls(b.calls, validGeos, validMats, `${z.id}:${JSON.stringify(opts)}`);
    }

    const cb = makeMockBatch();
    const pick = { kind: "zone", id: z.id };
    assert.equal(drawRankZoneConstruction(cb, z.id, bounds, pick), true);
    assertValidBatchCalls(cb.calls, validGeos, validMats, `${z.id}:construction`);
    assert.ok(cb.calls.some((c) => c.pick === pick), `${z.id} construction must propagate pick object`);
  }
});

test("tycoon-rank-art.mjs follows STYLE_GUIDE & renderer rules and hooks exist cleanly", () => {
  const rankSrc = read("public/tycoon-rank-art.mjs");
  const rankCode = rankSrc.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
  const rendererSrc = read("public/tycoon-renderer.js");
  const pictographic = /\p{Extended_Pictographic}/u;

  assert.doesNotMatch(rankCode, /\bTHREE\b/, "rank art module must not reference THREE directly");
  assert.doesNotMatch(rankCode, /MeshStandardMaterial|MeshPhongMaterial|flatShading/, "must not use PBR or flatShading");
  assert.doesNotMatch(rankSrc, /#000000\b|#000\b|0x000000\b/i, "must not contain pure black");
  assert.equal(pictographic.test(rankSrc), false, "must contain zero system emojis");
  for (const hex of Object.values(RANK_PALETTE)) {
    assert.match(hex, /^#[0-9a-fA-F]{6}$/);
    assert.notEqual(hex.toLowerCase(), "#000000");
  }

  assert.match(rendererSrc, /export function createRankZonePreview\(/);
  assert.match(rendererSrc, /getFurnitureDef\(f\.itemId\)/);
  assert.match(rendererSrc, /drawRankFurnitureModel\(b, itemId, cx, cz, w, d, mat\)/);
  assert.match(rendererSrc, /drawRankZoneConstruction\(b, zone\.id/);
  assert.match(rendererSrc, /drawRankZoneModel\(b, zone\.id/);
});
