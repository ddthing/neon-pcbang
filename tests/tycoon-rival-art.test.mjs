import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { STREET } from "../public/tycoon-renderer.js";
import {
  RIVAL_FOOTPRINT,
  RIVAL_ART_PALETTE,
  RIVAL_THEMES,
  RIVAL_STYLE_ACCENTS,
  RIVAL_CLERK_SPOT,
  RIVAL_VISITOR_SPOTS,
  rivalHalfWidth,
  rivalDepth,
  RIVAL_SCALE,
  RIVAL_ORIGIN,
  rivalClerkSpot,
  rivalVisitorSpots,
  getRivalSeats,
  rivalGuestCount,
  drawRivalBuildingModel,
} from "../public/tycoon-rival-art.mjs";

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

test("rival footprint aligns with STREET.rival and seat/clerk/visitor slots stay strictly inside lot", () => {
  assert.equal(RIVAL_FOOTPRINT.x0, STREET.rival.x0);
  assert.equal(RIVAL_FOOTPRINT.x1, STREET.rival.x1);
  assert.equal(RIVAL_FOOTPRINT.z0, STREET.rival.z0);
  assert.equal(RIVAL_FOOTPRINT.z1, STREET.rival.z1);
  assert.equal(RIVAL_THEMES.length, 3);
  assert.deepEqual(Object.keys(RIVAL_STYLE_ACCENTS).sort(), ["budget", "showman", "tech"]);

  assert.deepEqual([getRivalSeats(1).length, getRivalSeats(2).length, getRivalSeats(3).length], [12, 24, 30]);
  for (const lv of [1, 2, 3]) {
    for (const s of getRivalSeats(lv)) {
      assert.ok(Math.abs(s.dx) <= RIVAL_FOOTPRINT.w / 2 - 0.8);
      assert.ok(s.dz >= -2 && s.dz <= rivalDepth(lv) - 2.75 - 0.8);
      assert.ok(Number.isFinite(s.yaw));
    }
  }
  assert.ok(Math.abs(RIVAL_CLERK_SPOT.dx) <= RIVAL_FOOTPRINT.w / 2 - 0.5);
  assert.ok(RIVAL_VISITOR_SPOTS.length >= 2);
});

test("rivalGuestCount scales by level/tier/promo and drops on mishap", () => {
  assert.equal(rivalGuestCount(null, 1), 0);
  assert.equal(rivalGuestCount({ status: "announced", level: 1, tier: 1 }, 1), 0);
  assert.equal(rivalGuestCount({ status: "closed", level: 1, tier: 1 }, 1), 0);
  assert.equal(rivalGuestCount({ status: "open", disabled: true, level: 1, tier: 1 }, 1), 0);

  const lv1Base = rivalGuestCount({ status: "open", level: 1, tier: 1 }, 5);
  const lv3Max = rivalGuestCount({ status: "open", level: 3, tier: 3 }, 5);
  const mishap = rivalGuestCount({ status: "open", level: 3, tier: 3, promo: { kind: "mishap", until: 10 } }, 5);
  assert.ok(lv1Base >= 3 && lv1Base <= 6);
  assert.ok(lv3Max > lv1Base && lv3Max <= 30);
  assert.equal(mishap, 2);
});

test("drawRivalBuildingModel emits valid SHARED primitives inside STREET.rival across all states, levels, styles and promos", () => {
  const rendererSrc = read("public/tycoon-renderer.js");
  const { validGeos, validMats } = parseSharedKeys(rendererSrc);
  const pick = { kind: "rival" };

  // none or disabled emits nothing and returns false
  for (const rv of [null, { status: "none" }, { status: "open", disabled: true }]) {
    const b = makeMockBatch();
    assert.equal(drawRivalBuildingModel(b, rv, { pick }), false);
    assert.equal(b.calls.length, 0);
  }

  for (const status of ["announced", "closed"]) {
    for (const level of [1, 2, 3]) {
      const b = makeMockBatch();
      assert.equal(drawRivalBuildingModel(b, { status, level, tier: 1 }, { night: false, day: 5, pick }), true);
      assertValidBatchCalls(b.calls, validGeos, validMats, `${status}-lv${level}`);
      assert.ok(b.calls.every((c) => c.pick === pick), `${status} primitives carry pick`);
      for (const c of b.calls) {
        assert.ok(c.x >= STREET.rival.x0 - 0.1 && c.x <= STREET.rival.x1 + 0.1, `${status} x=${c.x} within rival lot`);
        assert.ok(c.z >= STREET.rival.z0 - 0.1 && c.z <= STREET.rival.z1 + 0.1, `${status} z=${c.z} within rival lot`);
      }
    }
  }

  const countsByLevel = [];
  for (const level of [1, 2, 3]) {
    for (const tier of [1, 2, 3]) {
      for (const style of ["budget", "tech", "showman"]) {
        for (const promoKind of [null, "opening", "pricewar", "event", "tourney", "mishap"]) {
          for (const night of [false, true]) {
            const b = makeMockBatch();
            const rv = {
              status: "open",
              level,
              tier,
              style,
              promo: promoKind ? { kind: promoKind, until: 20 } : null,
            };
            assert.equal(drawRivalBuildingModel(b, rv, { night, day: 10, pick }), true);
            const label = `open-lv${level}-t${tier}-${style}-${promoKind || "none"}-${night ? "night" : "day"}`;
            assertValidBatchCalls(b.calls, validGeos, validMats, label);
            assert.ok(b.calls.length >= 90, `${label} must build a detailed cutaway diorama (got ${b.calls.length})`);
            assert.ok(b.calls.filter((c) => c.mat !== "shade").every((c) => c.pick === pick), `${label} must propagate pick`);
            for (const c of b.calls) {
              assert.ok(c.x >= STREET.rival.x0 - 0.15 && c.x <= STREET.rival.x1 + 0.15, `${label} x=${c.x} within lot`);
              assert.ok(c.z >= STREET.rival.z0 - 0.15 && c.z <= STREET.rival.z1 + 0.15, `${label} z=${c.z} within lot`);
            }
            if (tier === 1 && style === "budget" && !promoKind && !night) {
              countsByLevel.push(b.calls.length);
            }
          }
        }
      }
    }
  }
  assert.ok(countsByLevel[2] > countsByLevel[0], "Lv.3 diorama should have more seat/prop primitives than Lv.1");
});

test("tycoon-rival-art.mjs follows STYLE_GUIDE & renderer hooks exist cleanly", () => {
  const artSrc = read("public/tycoon-rival-art.mjs");
  const artCode = artSrc.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
  const rendererSrc = read("public/tycoon-renderer.js");
  const pictographic = /\p{Extended_Pictographic}/u;

  assert.doesNotMatch(artCode, /\bTHREE\b/, "rival art module must not reference THREE directly");
  assert.doesNotMatch(artCode, /MeshStandardMaterial|MeshPhongMaterial|flatShading/, "must not use PBR or flatShading");
  assert.doesNotMatch(artSrc, /#000000\b|#000\b|0x000000\b/i, "must not contain pure black");
  assert.equal(pictographic.test(artSrc), false, "must contain zero system emojis");
  for (const hex of Object.values(RIVAL_ART_PALETTE)) {
    assert.match(hex, /^#[0-9a-fA-F]{6}$/);
    assert.notEqual(hex.toLowerCase(), "#000000");
  }

  assert.match(rendererSrc, /drawRivalBuildingModel\(/);
  assert.match(rendererSrc, /RIVAL_PICK/);
  assert.match(rendererSrc, /function rivalLife\(/);
  assert.match(rendererSrc, /export function createRivalPreview\(/);
});

test("rival building grows with level and every seat/clerk/visitor spot stays inside that level's walls", () => {
  const widths = [1, 2, 3].map((lv) => rivalHalfWidth(lv) * 2);
  assert.ok(widths[0] < widths[1] && widths[1] < widths[2], "Lv.1 < Lv.2 < Lv.3");
  assert.ok(widths[2] - widths[0] >= 3, "the size gap is big enough to notice");
  assert.ok(widths[2] * RIVAL_SCALE <= RIVAL_FOOTPRINT.w - 0.4, "largest building fits the lot");
  assert.ok(rivalDepth(1) < rivalDepth(2) && rivalDepth(2) <= rivalDepth(3), "deeper with level");
  // 배율을 곱한 실제 크기가 대지 안에 들어가고, 도로 쪽 벽은 길 건너 보도 바로 뒤에 선다
  assert.ok(RIVAL_ORIGIN.z - 3.0 * RIVAL_SCALE >= RIVAL_FOOTPRINT.z0);
  assert.ok(RIVAL_ORIGIN.z + (rivalDepth(3) - 2.75) * RIVAL_SCALE <= RIVAL_FOOTPRINT.z1);
  assert.ok(widths[0] * RIVAL_SCALE >= 12 && rivalDepth(1) * RIVAL_SCALE >= 11, "even the smallest rival is a real shop, not a kiosk");
  assert.equal(rivalHalfWidth(9), rivalHalfWidth(3));
  assert.equal(rivalHalfWidth(undefined), rivalHalfWidth(1));
  for (const lv of [1, 2, 3]) {
    const hw = rivalHalfWidth(lv);
    const seats = getRivalSeats(lv);
    for (const s of seats) assert.ok(Math.abs(s.dx) <= hw - 1.2, `Lv.${lv} seat ${s.id} inside walls`);
    const clerk = rivalClerkSpot(lv);
    assert.ok(clerk.dx > -hw + 0.6 && clerk.dx < Math.min(...seats.map((s) => s.dx)) - 1.5, `Lv.${lv} clerk behind the counter`);
    const spots = rivalVisitorSpots(lv);
    assert.equal(spots.length, RIVAL_VISITOR_SPOTS.length);
    for (const sp of spots) {
      assert.ok(Math.abs(sp.dx) <= hw - 0.8, `Lv.${lv} visitor inside walls`);
      for (const s of seats) assert.ok(Math.hypot(sp.dx - s.dx, sp.dz - s.dz) > 0.7, `Lv.${lv} visitor not on a chair`);
    }
    // 그려진 조각이 전부 그 레벨 대지 안쪽에 있다 (간판·차양 포함)
    const calls = [];
    drawRivalBuildingModel({ add: (...a) => calls.push(a) }, { status: "open", level: lv, tier: 2, style: "showman", promo: { kind: "opening", until: 9 } }, { originX: 0, originZ: 0 });
    for (const c of calls) assert.ok(Math.abs(c[3]) <= hw + 0.3, `Lv.${lv} piece at x=${c[3]} sticks out`);
  }
  assert.deepEqual(rivalClerkSpot(2), RIVAL_CLERK_SPOT);
});

test("renderer caps how many rival patrons it draws (each character costs ~3,200 triangles)", () => {
  const src = read("public/tycoon-renderer.js");
  const m = src.match(/const RIVAL_PATRON_DRAW_MAX = (\d+);/);
  assert.ok(m && Number(m[1]) <= 12);
  assert.match(src, /const drawn = Math\.min\(guests, RIVAL_PATRON_DRAW_MAX\);/);
});
