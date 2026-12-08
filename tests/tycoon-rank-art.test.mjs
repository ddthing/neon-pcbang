import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FURNITURE_CATALOG, WORLD_W, WORLD_H, TILE } from "../public/tycoon-engine.mjs";
import { SHOP_RANKS } from "../public/tycoon-achievements.mjs";
import { ARENA_STANDS, STAND_ROW_SEATS, ARENA_STALLS } from "../public/tycoon-rank-floor.mjs";
import { ESPORTS, TEAM_COLORS } from "../public/tycoon-esports.mjs";
import {
  RANK_PALETTE,
  RANK_FURNITURE_SETS,
  RANK_FURNITURE_ITEMS,
  RANK_FURNITURE_BY_ID,
  RANK_FURNITURE_HEIGHT,
  RANK_ZONE_PROPOSALS,
  RANK_ZONE_PALETTE,
  RANK_FLOOR_PROPS,
  RANK_FLOOR_PROP_BY_ID,
  TEAM_GEAR_CATALOG,
  TEAM_GEAR_BY_ID,
  FEAST_SEAT_OFFSETS,
  drawRankFurnitureModel,
  drawRankZoneConstruction,
  drawRankZoneModel,
  drawArenaStandTier,
  drawArenaStands,
  drawRankFloorProp,
  drawTeamGear,
  drawTeamBanner,
  drawTeamCup,
  drawTeamFeastTable,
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
  assert.match(rendererSrc, /export function createRankFloorPropPreview\(/);
  assert.match(rendererSrc, /getFurnitureDef\(f\.itemId\)/);
  assert.match(rendererSrc, /drawRankFurnitureModel\(b, itemId, cx, cz, w, d, mat\)/);
  assert.match(rendererSrc, /drawRankZoneConstruction\(b, zone\.id/);
  assert.match(rendererSrc, /drawRankZoneModel\(b, zone\.id/);
});

test("3rd-floor props cover core arena/floor props, fan lounge 4, and pro wall decor 4 with valid metadata", () => {
  const expectedIds = [
    "bleachers",
    "arena_stands",
    "merch_display",
    "trophy_wall",
    "photo_zone",
    "fan_snack_bar",
    "merch_stall",
    "signature_wall",
    "highlight_tv",
    "pennant_string",
    "tourney_poster",
    "sponsor_banner",
    "neon_strip",
    "popcorn",
    "hotdog",
    "nuggets",
    "team_drink",
    "feast_table",
  ];
  assert.deepEqual(
    RANK_FLOOR_PROPS.map((p) => p.id),
    expectedIds,
  );
  assert.equal(RANK_FLOOR_PROP_BY_ID.size, expectedIds.length);
  for (const prop of RANK_FLOOR_PROPS) {
    assert.equal(RANK_FLOOR_PROP_BY_ID.get(prop.id), prop);
    assert.ok(typeof prop.name === "string" && prop.name.trim().length > 0);
    assert.ok(typeof prop.desc === "string" && prop.desc.trim().length > 0);
    assert.ok(Number.isFinite(prop.w) && prop.w > 0);
    assert.ok(Number.isFinite(prop.d) && prop.d > 0);
    assert.ok(Number.isFinite(prop.height) && prop.height > 0.5 && prop.height <= 4);
  }
});

test("drawRankFloorProp emits valid primitives across day/night and rotations, and ignores unknown ids", () => {
  const rendererSrc = read("public/tycoon-renderer.js");
  const { validGeos, validMats } = parseSharedKeys(rendererSrc);

  const empty = makeMockBatch();
  assert.equal(drawRankFloorProp(empty, "unknown_prop", 0, 0, 0), false);
  assert.equal(empty.calls.length, 0);

  for (const prop of RANK_FLOOR_PROPS) {
    for (const night of [false, true]) {
      for (const ry of [0, Math.PI / 2, Math.PI]) {
        const b = makeMockBatch();
        const pick = { kind: "prop", id: prop.id };
        const handled = drawRankFloorProp(b, prop.id, 12, -5, ry, { night, pick, openRows: 2 });
        assert.equal(handled, true, `${prop.id} must be handled`);
        assertValidBatchCalls(b.calls, validGeos, validMats, `${prop.id}:night=${night}:ry=${ry}`);
        assert.ok(b.calls.some((c) => c.pick === pick), `${prop.id} must propagate pick`);
      }
    }
  }

  // Rotation check: rotating bleachers (w=6, d=2.8) by +PI/2 around (4, -3) maps (x, z) -> (4 + z, -3 - x)
  const b0 = makeMockBatch();
  drawRankFloorProp(b0, "bleachers", 0, 0, 0);
  const xs0 = b0.calls.map((c) => c.x), zs0 = b0.calls.map((c) => c.z);
  const minX0 = Math.min(...xs0), maxX0 = Math.max(...xs0), minZ0 = Math.min(...zs0), maxZ0 = Math.max(...zs0);
  const span0 = { x: maxX0 - minX0, z: maxZ0 - minZ0 };

  const b90 = makeMockBatch();
  drawRankFloorProp(b90, "bleachers", 4, -3, Math.PI / 2);
  const xs90 = b90.calls.map((c) => c.x), zs90 = b90.calls.map((c) => c.z);
  const minX90 = Math.min(...xs90), maxX90 = Math.max(...xs90), minZ90 = Math.min(...zs90), maxZ90 = Math.max(...zs90);
  const span90 = { x: maxX90 - minX90, z: maxZ90 - minZ90 };

  assert.ok(span0.x > span0.z, "at ry=0 bleachers is wider along X than Z");
  assert.ok(span90.z > span90.x, "at ry=PI/2 bleachers is wider along Z than X");
  assert.ok(Math.abs(span90.x - span0.z) < 1e-6 && Math.abs(span90.z - span0.x) < 1e-6);
  assert.ok(Math.abs(minX90 - (4 + minZ0)) < 1e-6 && Math.abs(maxX90 - (4 + maxZ0)) < 1e-6);
  assert.ok(Math.abs(minZ90 - (-3 - maxX0)) < 1e-6 && Math.abs(maxZ90 - (-3 - minX0)) < 1e-6);
});

test("drawArenaStands and drawArenaStandTier align 1:1 with ARENA_STANDS coordinates across openRows 1..4", () => {
  const rendererSrc = read("public/tycoon-renderer.js");
  const { validGeos, validMats } = parseSharedKeys(rendererSrc);
  const sx = (x) => (x - WORLD_W / 2) / TILE;
  const sz = (y) => (y - WORLD_H / 2) / TILE;

  for (const openRows of [1, 2, 3, 4]) {
    for (const night of [false, true]) {
      const b = makeMockBatch();
      drawArenaStands(b, { openRows, night });
      assertValidBatchCalls(b.calls, validGeos, validMats, `drawArenaStands:open=${openRows}:night=${night}`);
    }
  }

  // Verify each tier matches ARENA_STANDS left/right centers (4.5, 15.5) and row Zs (4.0, 6.5, 9.0, 11.5)
  for (let row = 0; row < ARENA_STANDS.length / STAND_ROW_SEATS; row++) {
    const rowSeats = ARENA_STANDS.slice(row * STAND_ROW_SEATS, (row + 1) * STAND_ROW_SEATS);
    const leftSeats = rowSeats.slice(0, 4);
    const rightSeats = rowSeats.slice(4);
    const expectedRowZ = sz(rowSeats[0].y);
    const expectedLeftCx = (sx(leftSeats[0].x) + sx(leftSeats[3].x)) / 2;
    const expectedRightCx = (sx(rightSeats[0].x) + sx(rightSeats[3].x)) / 2;
    assert.equal(expectedLeftCx, 4.5);
    assert.equal(expectedRightCx, 15.5);

    const b = makeMockBatch();
    drawArenaStandTier(b, expectedLeftCx, expectedRowZ, {
      row,
      rowH: rowSeats[0].rowH,
      side: "left",
      unlocked: true,
      isTopRow: row === 3,
    });
    assertValidBatchCalls(b.calls, validGeos, validMats, `tier:${row}`);
    // Seat cushion top sits at rowH + 0.45 and spans all 4 left seats
    const cushions = b.calls.filter((c) => c.geo === "box" && c.hex === RANK_PALETTE.cream && Math.abs(c.y - (rowSeats[0].rowH + 0.415)) < 1e-6);
    assert.equal(cushions.length, 4);
    for (let i = 0; i < 4; i++) {
      assert.ok(Math.abs(cushions[i].x - sx(leftSeats[i].x)) < 1e-6, `row ${row} seat ${i} aligns with ARENA_STANDS`);
      assert.ok(Math.abs(cushions[i].z - (expectedRowZ - 0.02)) < 1e-6);
    }
  }
});

test("TEAM_GEAR_CATALOG matches ESPORTS.gear IDs without circular imports, and renderer exposes createTeamGearPreview", () => {
  const rankSrc = read("public/tycoon-rank-art.mjs");
  const rendererSrc = read("public/tycoon-renderer.js");

  assert.doesNotMatch(rankSrc, /tycoon-esports/, "tycoon-rank-art must receive team color via argument without importing tycoon-esports");
  assert.match(rendererSrc, /export function createTeamGearPreview\(/);
  assert.deepEqual(
    TEAM_GEAR_CATALOG.map((g) => g.id),
    ESPORTS.gear.map((g) => g.id),
  );
  assert.equal(TEAM_GEAR_BY_ID.size, 3);
  for (const g of TEAM_GEAR_CATALOG) {
    assert.equal(TEAM_GEAR_BY_ID.get(g.id), g);
    assert.equal(g.maxLevel, 3);
    assert.ok(g.w > 0 && g.d > 0 && g.height > 0);
  }
});

test("drawTeamGear emits valid, escalating Lv.1~3 models across all 3 gear types, 6 team colors, rotations, and y offsets", () => {
  const rendererSrc = read("public/tycoon-renderer.js");
  const { validGeos, validMats } = parseSharedKeys(rendererSrc);

  // Unknown id or level < 1 returns false without emitting
  for (const [id, lv] of [["keyboard", 0], ["headset", -1], ["unknown_gear", 2]]) {
    const empty = makeMockBatch();
    assert.equal(drawTeamGear(empty, id, lv, 0, 0, 0), false);
    assert.equal(empty.calls.length, 0);
  }

  for (const gear of TEAM_GEAR_CATALOG) {
    const counts = [];
    for (const lv of [1, 2, 3]) {
      const b0 = makeMockBatch();
      assert.equal(drawTeamGear(b0, gear.id, lv, 0, 0, 0, { color: TEAM_COLORS[0] }), true);
      counts.push(b0.calls.length);
      for (const tc of TEAM_COLORS) {
        for (const night of [false, true]) {
          for (const ry of [0, Math.PI / 2, -Math.PI / 2]) {
            const b = makeMockBatch();
            const pick = { kind: "team-gear", id: gear.id, lv };
            const ok = drawTeamGear(b, gear.id, lv, 2.5, -1.5, ry, { color: tc, night, y: 0.98, pick });
            assert.equal(ok, true);
            assertValidBatchCalls(b.calls, validGeos, validMats, `${gear.id}:lv${lv}:${tc.id}:night=${night}`);
            assert.ok(b.calls.some((c) => c.pick === pick));
            assert.ok(b.calls.every((c) => c.y > 0.9), `${gear.id} respects baseY=0.98 offset`);
          }
        }
      }
    }
    assert.ok(counts[0] < counts[1] && counts[1] < counts[2], `${gear.id} visual detail must escalate Lv.1 < Lv.2 < Lv.3 (${counts.join(" < ")})`);
  }

  // Rotation check on keyboard (-Math.PI / 2 rotates X width onto Z depth)
  const kb0 = makeMockBatch();
  drawTeamGear(kb0, "keyboard", 2, 0, 0, 0, { color: TEAM_COLORS[1] });
  const spanX0 = Math.max(...kb0.calls.map((c) => c.x)) - Math.min(...kb0.calls.map((c) => c.x));
  const spanZ0 = Math.max(...kb0.calls.map((c) => c.z)) - Math.min(...kb0.calls.map((c) => c.z));
  const kb90 = makeMockBatch();
  drawTeamGear(kb90, "keyboard", 2, 0, 0, -Math.PI / 2, { color: TEAM_COLORS[1] });
  const spanX90 = Math.max(...kb90.calls.map((c) => c.x)) - Math.min(...kb90.calls.map((c) => c.x));
  const spanZ90 = Math.max(...kb90.calls.map((c) => c.z)) - Math.min(...kb90.calls.map((c) => c.z));
  assert.ok(spanX0 > spanZ0 && spanZ90 > spanX90);
  assert.ok(Math.abs(spanX90 - spanZ0) < 1e-6 && Math.abs(spanZ90 - spanX0) < 1e-6);
});

test("drawTeamBanner renders team colors and scales victory stars by banners count", () => {
  const rendererSrc = read("public/tycoon-renderer.js");
  const { validGeos, validMats } = parseSharedKeys(rendererSrc);

  // Fallback with missing/malformed color stays valid and non-black
  const fallbackBatch = makeMockBatch();
  assert.equal(drawTeamBanner(fallbackBatch, 0, 0, 0, { color: { body: "#000000", sub: "bad" }, banners: 1 }), true);
  assertValidBatchCalls(fallbackBatch.calls, validGeos, validMats, "banner:fallback");

  const starCounts = [];
  for (const banners of [0, 1, 3, 5, 7]) {
    const b = makeMockBatch();
    assert.equal(drawTeamBanner(b, -4, 2, Math.PI / 4, { color: TEAM_COLORS[0], banners, night: true, y: 0.22 }), true);
    assertValidBatchCalls(b.calls, validGeos, validMats, `banner:banners=${banners}`);
    starCounts.push(b.calls.filter((c) => c.geo === "star").length);
  }
  assert.ok(starCounts[0] < starCounts[1] && starCounts[1] < starCounts[2] && starCounts[2] < starCounts[3] && starCounts[3] < starCounts[4]);

  for (const tc of TEAM_COLORS) {
    for (const night of [false, true]) {
      const b = makeMockBatch();
      assert.equal(drawTeamBanner(b, 0, 0, 0, { color: tc, banners: 3, night }), true);
      assertValidBatchCalls(b.calls, validGeos, validMats, `banner:${tc.id}:night=${night}`);
    }
  }
});

test("3F fan lounge 4 & wall decor 4 enforce dimensions, -Z wall mounting, day/night glow, and options", () => {
  const rendererSrc = read("public/tycoon-renderer.js");
  const { validGeos, validMats } = parseSharedKeys(rendererSrc);

  // 1) signature_wall: thickness <= 0.30 at ry=0, back at -Z; at ry=PI/2 back faces -X and front faces +X
  const sw0 = makeMockBatch();
  assert.equal(drawRankFloorProp(sw0, "signature_wall", 0, 0, 0, { night: true }), true);
  assertValidBatchCalls(sw0.calls, validGeos, validMats, "signature_wall:ry0");
  const swSolid0 = sw0.calls.filter((c) => c.mat !== "shade");
  const minZ0 = Math.min(...swSolid0.map((c) => c.z - c.sz / 2));
  const maxZ0 = Math.max(...swSolid0.map((c) => c.z + c.sz / 2));
  assert.ok(minZ0 >= -0.16 && maxZ0 <= 0.16 && maxZ0 - minZ0 <= 0.31, `signature_wall depth bounds [${minZ0}, ${maxZ0}]`);
  assert.ok(swSolid0.some((c) => c.z < 0), "signature_wall back board sits on -Z");
  assert.ok(swSolid0.some((c) => c.z > 0.05), "signature_wall tray/plaques face +Z");

  const sw90 = makeMockBatch();
  assert.equal(drawRankFloorProp(sw90, "signature_wall", 0, 0, Math.PI / 2), true);
  const swSolid90 = sw90.calls.filter((c) => c.mat !== "shade");
  assert.ok(swSolid90.every((c) => c.x >= -0.16 && c.x <= 0.16));
  assert.ok(swSolid90.some((c) => c.x < -0.05) && swSolid90.some((c) => c.x > 0.05));

  // 2) Wall decor 4종: upper wall height [1.35..2.80], zero floor shade, opts.y shift, -Z -> -X rotation
  const wallIds = ["pennant_string", "tourney_poster", "sponsor_banner", "neon_strip"];
  for (const id of wallIds) {
    const b0 = makeMockBatch();
    assert.equal(drawRankFloorProp(b0, id, 0, 0, 0, { night: false }), true);
    assertValidBatchCalls(b0.calls, validGeos, validMats, `${id}:wall`);
    assert.equal(b0.calls.some((c) => c.mat === "shade"), false, `${id} must not cast floor shadow`);
    const minY = Math.min(...b0.calls.map((c) => c.y));
    const maxY = Math.max(...b0.calls.map((c) => c.y));
    assert.ok(minY >= 1.35 && maxY <= 2.8, `${id} mounted in upper wall zone [${minY}, ${maxY}]`);
    assert.ok(b0.calls.every((c) => c.z >= -0.16 && c.z <= 0.14), `${id} slim -Z wall depth`);

    const bShift = makeMockBatch();
    assert.equal(drawRankFloorProp(bShift, id, 0, 0, Math.PI / 2, { y: 0.4 }), true);
    assert.ok(Math.min(...bShift.calls.map((c) => c.y)) >= minY + 0.39);
    assert.ok(bShift.calls.every((c) => c.x >= -0.16 && c.x <= 0.14), `${id} ry=PI/2 mounts flush to -X wall`);
  }

  // 3) pennant_string: length & colors + pure black fallback
  const psShort = makeMockBatch();
  const psLong = makeMockBatch();
  drawRankFloorProp(psShort, "pennant_string", 0, 0, 0, { length: 2.4 });
  drawRankFloorProp(psLong, "pennant_string", 0, 0, 0, { length: 6.8, colors: ["#F4C2D7", "#B8E0D2"] });
  assertValidBatchCalls(psShort.calls, validGeos, validMats, "pennant:short");
  assertValidBatchCalls(psLong.calls, validGeos, validMats, "pennant:long");
  const spanShort = Math.max(...psShort.calls.map((c) => c.x)) - Math.min(...psShort.calls.map((c) => c.x));
  const spanLong = Math.max(...psLong.calls.map((c) => c.x)) - Math.min(...psLong.calls.map((c) => c.x));
  assert.ok(spanLong > spanShort * 2 && psLong.calls.length > psShort.calls.length);
  assert.ok(psLong.calls.some((c) => c.hex === "#F4C2D7") && psLong.calls.some((c) => c.hex === "#B8E0D2"));

  const psSafe = makeMockBatch();
  drawRankFloorProp(psSafe, "pennant_string", 0, 0, 0, { colors: ["#000000", "invalid"] });
  assertValidBatchCalls(psSafe.calls, validGeos, validMats, "pennant:fallback");
  assert.equal(psSafe.calls.some((c) => c.hex.toLowerCase() === "#000000"), false);

  // 4) tourney_poster: variants 0, 1, 2 produce 3 distinct graphic signatures
  const posterSigs = new Set();
  for (const variant of [0, 1, 2]) {
    const bp = makeMockBatch();
    assert.equal(drawRankFloorProp(bp, "tourney_poster", 0, 0, 0, { variant, night: true }), true);
    assertValidBatchCalls(bp.calls, validGeos, validMats, `poster:v${variant}`);
    posterSigs.add(bp.calls.map((c) => `${c.geo}:${c.hex}`).join("|"));
  }
  assert.equal(posterSigs.size, 3);

  // 5) sponsor_banner: width & color customization (hex or { body, sub, trim })
  const sbNarrow = makeMockBatch();
  const sbWide = makeMockBatch();
  drawRankFloorProp(sbNarrow, "sponsor_banner", 0, 0, 0, { width: 2.8, color: "#95C3E2" });
  drawRankFloorProp(sbWide, "sponsor_banner", 0, 0, 0, {
    width: 5.6,
    color: { body: "#B8E0D2", sub: "#E295B4", trim: "#F7D478" },
  });
  assertValidBatchCalls(sbNarrow.calls, validGeos, validMats, "sponsor:narrow");
  assertValidBatchCalls(sbWide.calls, validGeos, validMats, "sponsor:wide");
  const sbSpanN = Math.max(...sbNarrow.calls.map((c) => c.x)) - Math.min(...sbNarrow.calls.map((c) => c.x));
  const sbSpanW = Math.max(...sbWide.calls.map((c) => c.x)) - Math.min(...sbWide.calls.map((c) => c.x));
  assert.ok(sbSpanW > sbSpanN + 2.0);
  assert.ok(sbNarrow.calls.some((c) => c.hex === "#95C3E2"));
  assert.ok(sbWide.calls.some((c) => c.hex === "#B8E0D2") && sbWide.calls.some((c) => c.hex === "#E295B4"));

  // 6) neon_strip: matte by day (0 glow calls), glowing at night, length widens span
  const nsDay = makeMockBatch();
  const nsNight = makeMockBatch();
  drawRankFloorProp(nsDay, "neon_strip", 0, 0, 0, { night: false, length: 3.0 });
  drawRankFloorProp(nsNight, "neon_strip", 0, 0, 0, { night: true, length: 6.2, color: "#95C3E2", subColor: "#B8E0D2" });
  assertValidBatchCalls(nsDay.calls, validGeos, validMats, "neon_strip:day");
  assertValidBatchCalls(nsNight.calls, validGeos, validMats, "neon_strip:night");
  assert.equal(nsDay.calls.filter((c) => c.mat === "glow").length, 0);
  assert.ok(nsNight.calls.filter((c) => c.mat === "glow").length >= 3);
  const nsSpanDay = Math.max(...nsDay.calls.map((c) => c.x)) - Math.min(...nsDay.calls.map((c) => c.x));
  const nsSpanNight = Math.max(...nsNight.calls.map((c) => c.x)) - Math.min(...nsNight.calls.map((c) => c.x));
  assert.ok(nsSpanNight > nsSpanDay + 2.5);
});

test("Arena cheer stalls 4 match ARENA_STALLS IDs, fit side-by-side width, toggle live glow, and tint team_drink", () => {
  const rendererSrc = read("public/tycoon-renderer.js");
  const { validGeos, validMats } = parseSharedKeys(rendererSrc);
  const stallIds = ARENA_STALLS.map((s) => s.id);
  assert.deepEqual(stallIds, ["popcorn", "hotdog", "nuggets", "team_drink"]);

  for (const id of stallIds) {
    assert.ok(RANK_FLOOR_PROP_BY_ID.has(id), `${id} must be in RANK_FLOOR_PROPS`);
    assert.ok(RANK_FLOOR_PROP_BY_ID.get(id).w <= 2.3, `${id} width must fit 4 stalls side by side`);

    const offBatch = makeMockBatch();
    const liveBatch = makeMockBatch();
    assert.equal(drawRankFloorProp(offBatch, id, 0, 0, 0, { live: false, night: false }), true);
    assert.equal(drawRankFloorProp(liveBatch, id, 0, 0, 0, { live: true, night: false }), true);
    assertValidBatchCalls(offBatch.calls, validGeos, validMats, `${id}:off`);
    assertValidBatchCalls(liveBatch.calls, validGeos, validMats, `${id}:live`);

    const offGlow = offBatch.calls.filter((c) => c.mat === "glow").length;
    const liveGlow = liveBatch.calls.filter((c) => c.mat === "glow").length;
    assert.ok(liveGlow > offGlow, `${id} must light up marquee/heat/steam when live (${liveGlow} vs ${offGlow})`);
    assert.ok(liveBatch.calls.length >= offBatch.calls.length);

    const solidOff = offBatch.calls.filter((c) => c.mat !== "shade");
    const minX = Math.min(...solidOff.map((c) => c.x - c.sx / 2));
    const maxX = Math.max(...solidOff.map((c) => c.x + c.sx / 2));
    assert.ok(maxX - minX <= 2.3, `${id} solid X span must fit <= 2.3, got ${(maxX - minX).toFixed(2)}`);

    // Rotate PI/2 cleanly swaps local X -> world Z
    const r90 = makeMockBatch();
    assert.equal(drawRankFloorProp(r90, id, 5, -2, Math.PI / 2, { live: true, night: true }), true);
    assertValidBatchCalls(r90.calls, validGeos, validMats, `${id}:rot90`);
  }

  // team_drink dynamically uses TEAM_COLORS and falls back safely on pure black/invalid colors
  for (const tc of TEAM_COLORS) {
    const b = makeMockBatch();
    assert.equal(drawRankFloorProp(b, "team_drink", 0, 0, 0, { live: true, teamColor: tc }), true);
    assertValidBatchCalls(b.calls, validGeos, validMats, `team_drink:${tc.id}`);
    assert.ok(b.calls.some((c) => c.hex === tc.body), `team_drink reflects ${tc.id}.body`);
    assert.ok(b.calls.some((c) => c.hex === tc.sub), `team_drink reflects ${tc.id}.sub`);
  }
  const safeDrink = makeMockBatch();
  assert.equal(drawRankFloorProp(safeDrink, "team_drink", 0, 0, 0, { teamColor: { body: "#000000", sub: "bad" } }), true);
  assertValidBatchCalls(safeDrink.calls, validGeos, validMats, "team_drink:fallback");
  assert.equal(safeDrink.calls.some((c) => c.hex.toLowerCase() === "#000000"), false);
});

test("drawTeamCup and drawTeamFeastTable support team colors, scaling, 5 seats, and 3 escalating tiers", () => {
  const rendererSrc = read("public/tycoon-renderer.js");
  const { validGeos, validMats } = parseSharedKeys(rendererSrc);

  // 1) Team Cup standalone & prop entry
  const cupBare = makeMockBatch();
  const cupShaded = makeMockBatch();
  assert.equal(drawTeamCup(cupBare, 1, 2, 0.4, { teamColor: TEAM_COLORS[2], scale: 0.9, y: 0.45 }), true);
  assert.equal(drawRankFloorProp(cupShaded, "team_cup", 1, 2, 0.4, { teamColor: TEAM_COLORS[2] }), true);
  assertValidBatchCalls(cupBare.calls, validGeos, validMats, "team_cup:bare");
  assertValidBatchCalls(cupShaded.calls, validGeos, validMats, "team_cup:prop");
  assert.equal(cupBare.calls.some((c) => c.mat === "shade"), false);
  assert.equal(cupShaded.calls.some((c) => c.mat === "shade"), true);
  assert.ok(cupBare.calls.some((c) => c.hex === TEAM_COLORS[2].body) && cupBare.calls.some((c) => c.hex === TEAM_COLORS[2].sub));

  const cupFallback = makeMockBatch();
  drawTeamCup(cupFallback, 0, 0, 0, { teamColor: { body: "#000000", trim: null } });
  assertValidBatchCalls(cupFallback.calls, validGeos, validMats, "team_cup:fallback");

  // 2) Feast seats: 5 seats clearly separated outside tabletop half-depth (0.59)
  assert.equal(FEAST_SEAT_OFFSETS.length, 5);
  for (let i = 0; i < FEAST_SEAT_OFFSETS.length; i++) {
    const s = FEAST_SEAT_OFFSETS[i];
    assert.ok(Math.abs(s.z) >= 0.9, `seat ${i} stays outside tabletop z edge`);
    for (let j = i + 1; j < FEAST_SEAT_OFFSETS.length; j++) {
      const o = FEAST_SEAT_OFFSETS[j];
      const dist = Math.hypot(s.x - o.x, s.z - o.z);
      assert.ok(dist >= 0.72, `seats ${i} & ${j} spacing (${dist.toFixed(2)}) avoids overlapping cushions`);
    }
  }

  // 3) Feast Table tiers 1..3: escalating visual detail + distinct layouts + team color + rotation
  const sigs = new Set();
  const tierCounts = [];
  for (const tier of [1, 2, 3]) {
    const b = makeMockBatch();
    assert.equal(drawTeamFeastTable(b, 0, 0, 0, { tier, teamColor: TEAM_COLORS[0] }), true);
    assertValidBatchCalls(b.calls, validGeos, validMats, `feast:tier=${tier}`);
    tierCounts.push(b.calls.length);
    sigs.add(b.calls.map((c) => `${c.geo}:${c.hex}`).join("|"));
    assert.ok(b.calls.some((c) => c.hex === TEAM_COLORS[0].body), `tier ${tier} includes team body color`);
  }
  assert.equal(sigs.size, 3, "feast tiers 1..3 produce 3 distinct food spreads");
  assert.ok(tierCounts[0] < tierCounts[1] && tierCounts[1] < tierCounts[2], `feast richness grows 1<2<3 (${tierCounts.join("<")})`);

  const propFeast = makeMockBatch();
  assert.equal(drawRankFloorProp(propFeast, "feast_table", 4, -3, Math.PI / 2, { tier: 3, teamColor: TEAM_COLORS[2], night: true }), true);
  assertValidBatchCalls(propFeast.calls, validGeos, validMats, "feast:prop_rot90");
});




