import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  ICONS_12, ICONS_16, ICON_PALETTE, iconSize, iconSVG, intScale, drawIcon, hasIcon, iconRuns,
} from "../public/pixel-icons.mjs";
import {
  TILE_PALETTE, TILES_16, tileRuns, drawTile16, drawDotShadow, hexToRgb, thresholdAlpha1Bit,
} from "../public/pixel-tiles-tycoon.mjs";
import {
  cameraFit, clampCenter, stepScaleK, snapScaleK, computeBlit, worldToCss, cssToWorld, hudIconScale, isPortraitMobile, PADS,
} from "../public/tycoon-camera.mjs";
import { SEASONS, RECIPES, createCleanState, resolveSeatAction, stepSimulation, spawnCustomerAt, getSeatDef } from "../public/tycoon-engine.mjs";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");

// ── 아이콘 정의 ─────────────────────────────────────────
test("pixel icons: 12×12 HUD badges and 16×16 button icons use only palette colors", () => {
  assert.ok(Object.keys(ICONS_12).length >= 40);
  assert.ok(Object.keys(ICONS_16).length >= 7);
  for (const [set, size] of [[ICONS_12, 12], [ICONS_16, 16]]) {
    for (const [id, grid] of Object.entries(set)) {
      assert.equal(grid.length, size, `${id} rows`);
      for (const row of grid) {
        assert.equal(row.length, size, `${id} row width`);
        for (const ch of row) assert.ok(ch === "." || ICON_PALETTE[ch], `${id} color ${ch}`);
      }
      assert.ok(iconRuns(id).length > 0, `${id} is not empty`);
      assert.equal(iconSize(id), size);
    }
  }
  // 강조색 4개 외에는 art/palette/palette.json 색만
  const palette = JSON.parse(read("art/palette/palette.json")).colors.map((c) => c.hex.toUpperCase());
  const accents = ["#E2574C", "#F28B6B", "#9EC3E0", "#6E9CC8"];
  for (const hex of Object.values(ICON_PALETTE)) assert.ok(palette.includes(hex) || accents.includes(hex), hex);
});

test("pixel icons: only integer scales (×1–×4), SVG and canvas sizes are exact multiples", () => {
  assert.equal(intScale(1.5), 2);
  assert.equal(intScale(0.3), 1);
  assert.equal(intScale(9), 4);
  assert.match(iconSVG("gold", 2), /width="24" height="24" viewBox="0 0 12 12"/);
  assert.match(iconSVG("build", 2), /width="32" height="32" viewBox="0 0 16 16"/);
  assert.match(iconSVG("gold", 2), /shape-rendering="crispEdges"/);

  const rects = [];
  const ctx = { set fillStyle(v) {}, fillRect: (x, y, w, h) => rects.push([x, y, w, h]) };
  drawIcon(ctx, "heart", 10.4, 20.6, 2.7);
  assert.ok(rects.length > 0);
  for (const [x, y, w, h] of rects) {
    assert.ok(Number.isInteger(x) && Number.isInteger(y), "snapped to whole pixels");
    assert.equal(h, 3, "scale rounded to 3");
    assert.equal(w % 3, 0);
  }
});

test("every icon key referenced by data, markup and code exists", () => {
  const keys = new Set();
  for (const s of SEASONS) keys.add(s.icon);
  for (const r of RECIPES) {
    keys.add(r.cookIcon);
    for (const [ico] of r.cookSteps || []) keys.add(ico);
  }
  const sources = ["public/tycoon-v2.js", "public/tycoon-renderer.js", "public/tycoon-engine.mjs", "public/tycoon-achievements.mjs", "app/cafe.html"].map(read).join("\n");
  const patterns = [
    /data-icon="([a-z_0-9]+)"/g,
    /iconEl\(\s*"([a-z_0-9]+)"/g,
    /iconSVG\(\s*"([a-z_0-9]+)"/g,
    /drawIcon\(ctx,\s*"([a-z_0-9]+)"/g,
    /setIconLabel\([^,]+,\s*"([a-z_0-9]+)"/g,
    /spawnToast\([^,]+,\s*"([a-z_0-9]+)"\)/g,
    /\bicon:\s*"([a-z_0-9]+)"/g,
  ];
  for (const re of patterns) for (const m of sources.matchAll(re)) keys.add(m[1]);
  for (const k of ["wrench", "crown", "bowl", "broom", "arrow_l", "arrow_r", "sparkle", "check", "poof", "achv"]) keys.add(k);
  const unknown = [...keys].filter((k) => !hasIcon(k));
  assert.deepEqual(unknown, []);
});

// ── 이모지 금지 (회귀 방지) ──────────────────────────────
test("no system emoji in the tycoon UI, engine, renderer, styles or the tycoon markup", () => {
  const pictographic = /\p{Extended_Pictographic}/u;
  const files = [
    "public/tycoon-v2.js", "public/tycoon-engine.mjs", "public/tycoon-renderer.js", "public/tycoon-v2.css",
    "public/tycoon-balance.mjs", "public/tycoon-economy.mjs", "public/tycoon-achievements.mjs", "public/tycoon-quests.mjs",
    "public/tycoon-save.mjs", "public/tycoon-noise.mjs", "public/tycoon-pricing.mjs", "public/tycoon-staffmgmt.mjs",
    "public/tycoon-snackbar.mjs", "public/tycoon-events.mjs", "public/tycoon-ko.mjs", "public/tycoon-pathfind.mjs", "public/tycoon-floors.mjs",
    "public/pixel-icons.mjs", "public/pixel-tiles-tycoon.mjs", "public/tycoon-camera.mjs",
  ];
  for (const f of files) {
    const lines = read(f).split("\n");
    const bad = lines.map((l, i) => [i + 1, l]).filter(([, l]) => pictographic.test(l));
    assert.deepEqual(bad.map(([n, l]) => `${f}:${n}: ${l.trim().slice(0, 60)}`), []);
  }
  const html = read("app/cafe.html").split("\n");
  const start = html.findIndex((l) => l.includes('id="tycoon-v2-root"'));
  const end = html.findIndex((l, i) => i > start && /^  <\/div>\s*$/.test(l));
  assert.ok(start > 0 && end > start);
  const bad = html.slice(start, end + 1).map((l, i) => [start + i + 1, l]).filter(([, l]) => pictographic.test(l));
  assert.deepEqual(bad.map(([n, l]) => `cafe.html:${n}: ${l.trim().slice(0, 60)}`), []);
});

test("font roles: strict 2-font system (Mabiyet display + Galmuri11/9 body & canvas, no TtukttakGamja/sans-serif)", () => {
  const css = read("public/tycoon-v2.css");
  assert.match(css, /--tv2-font-display:\s*"Mabiyet"/);
  assert.match(css, /--tv2-font-prose:\s*"Galmuri11"/);
  assert.match(css, /font-family:\s*"Galmuri11"/);
  assert.match(css, /font-family:\s*"Galmuri9"/);
  assert.ok(!css.includes("TtukttakGamja"), "TtukttakGamja must not be used after 2-font unification");
  assert.ok(!css.includes("sans-serif"), "sans-serif fallback must not be mixed into tycoon UI");
  assert.match(css, /font-family: var\(--tv2-font-prose\);\s*font-size: max\(13px/);
  assert.match(read("public/tycoon-renderer.js"), /DISPLAY_FONT_FAMILY = "'Galmuri11'/);
  assert.match(read("README.md"), /Galmuri11.*SIL OFL 1\.1/);
  assert.match(read("public/tycoon-v2.js"), /Galmuri11.*SIL OFL 1\.1/);
});

// ── 카메라 (Phase B: 레터박스 0px 풀블리드 기기 픽셀 정수 배율 + 오프스크린 800×560 블릿) ──
test("camera: full-bleed integer device-pixel scale across desktop, retina, fractional DPR, and mobile", () => {
  const cases = [
    // [name, vw, vh, dpr, fullBleedK]
    ["1280x800 DPR1", 1280, 800, 1, 2],
    ["1366x768 DPR1", 1366, 768, 1, 2],
    ["1920x1080 DPR1", 1920, 1080, 1, 3],
    ["2560x1440 DPR1", 2560, 1440, 1, 4],
    ["1470x956 DPR2", 1470, 956, 2, 4],
    ["390x844 DPR3", 390, 844, 3, 5],
    ["1536x864 DPR1.25", 1536, 864, 1.25, 3],
  ];
  for (const [label, vw, vh, dpr, expectedK] of cases) {
    const f = cameraFit({ vw, vh, dpr, worldW: 800, worldH: 560 });
    assert.equal(f.defaultK, expectedK, `${label} defaultK`);
    assert.equal(f.minK, expectedK, `${label} minK`);
    assert.equal(f.defaultMode, "fill", `${label} defaultMode`);
    assert.ok(800 * f.defaultK >= f.deviceW && 560 * f.defaultK >= f.deviceH, `${label} covers entire viewport with zero margins`);
    const hud = hudIconScale(f.defaultK, dpr);
    assert.equal(hud.cssScale, 2, `${label} HUD scale stays independent of camera zoom`);
  }

  const phone = cameraFit({ vw: 375, vh: 812, dpr: 2, worldW: 800, worldH: 560 });
  assert.equal(phone.defaultMode, "fill");
  assert.equal(phone.defaultK, 3);
  assert.equal(isPortraitMobile(1280, 800), false);
});

test("camera: integer blit offsets, full-bleed edge clamping, stepped k, and exact coordinate round-trip", () => {
  const view = { vw: 390, vh: 844, dpr: 3, worldW: 800, worldH: 560 };
  const left = clampCenter({ ...view, x: -999, y: 280, k: 5 });
  const right = clampCenter({ ...view, x: 9999, y: 280, k: 5 });
  assert.ok(Number.isInteger(left.x) && Number.isInteger(left.y));
  assert.ok(Number.isInteger(right.x) && Number.isInteger(right.y));
  assert.equal(left.x, Math.round(1170 / (2 * 5)));
  assert.equal(right.x, Math.round(800 - 1170 / (2 * 5)));

  // 정수 배율 단계 이동
  assert.equal(stepScaleK(2, 1, { minK: 2, maxK: 5 }), 3);
  assert.equal(stepScaleK(2, -1, { minK: 2, maxK: 5 }), 2);
  assert.equal(snapScaleK(2.6, { minK: 2, maxK: 5 }), 3);

  // 모든 해상도·DPR에서 블릿 좌표·크기 엄격 정수, 0px 여백, 좌표 왕복 일치 검증
  for (const [vw, vh, dpr, cx, cy, k] of [
    [1280, 800, 1, 0, 0, 2],
    [1366, 768, 1, 400, 280, 2],
    [1920, 1080, 1, 800, 560, 3],
    [2560, 1440, 1, 400, 280, 4],
    [1470, 956, 2, 400, 280, 4],
    [390, 844, 3, 508, 280, 5],
    [1536, 864, 1.25, 400, 280, 3],
  ]) {
    const deviceW = Math.round(vw * dpr);
    const deviceH = Math.round(vh * dpr);
    const blit = computeBlit({ worldW: 800, worldH: 560, deviceW, deviceH, cx, cy, k });
    for (const key of ["originX", "originY", "sx", "sy", "sw", "sh", "dx", "dy", "dw", "dh", "k"]) {
      assert.ok(Number.isInteger(blit[key]), `${vw}x${vh}@${dpr} blit.${key} must be integer`);
    }
    assert.equal(blit.dw, blit.sw * blit.k);
    assert.equal(blit.dh, blit.sh * blit.k);
    assert.ok(blit.dx <= 0 && blit.dx + blit.dw >= deviceW, `${vw}x${vh}@${dpr} zero horizontal letterbox`);
    assert.ok(blit.dy <= 0 && blit.dy + blit.dh >= deviceH, `${vw}x${vh}@${dpr} zero vertical letterbox`);

    for (const [wx, wy] of [[0, 0], [400, 280], [508, 492], [799, 559]]) {
      const s = worldToCss({ wx, wy, blit, cssW: vw, cssH: vh, deviceW, deviceH });
      const back = cssToWorld({ cssX: s.sx, cssY: s.sy, blit, cssW: vw, cssH: vh, deviceW, deviceH });
      assert.ok(Math.abs(back.wx - wx) < 1e-6 && Math.abs(back.wy - wy) < 1e-6, `round-trip (${wx},${wy}) on ${vw}x${vh}@${dpr}`);
    }
  }

  // 렌더러·CSS 픽셀 퍼펙트 계약 확인
  const css = read("public/tycoon-v2.css");
  assert.match(css, /#tycoon-v2-canvas[\s\S]*image-rendering:\s*pixelated;[\s\S]*image-rendering:\s*crisp-edges;/);
  const rendererSrc = read("public/tycoon-renderer.js");
  assert.ok(!rendererSrc.includes("ctx.scale(camera.zoom"), "world must render 1:1 offscreen without fractional ctx.scale");
  assert.ok(rendererSrc.includes("sctx.drawImage(worldCanvas, b.sx, b.sy, b.sw, b.sh, b.dx, b.dy, b.dw, b.dh)"));
});

test("Step 2: #3B2820 ink unified, 16x16 construction tiles strictly on palette, no dashed locked blueprints", () => {
  const palette = JSON.parse(read("art/palette/palette.json")).colors.map((c) => c.hex.toUpperCase());
  assert.equal(palette[0], "#3B2820", "house palette ink unified to #3B2820");
  assert.equal(ICON_PALETTE.k, "#3B2820");
  assert.equal(TILE_PALETTE.k, "#3B2820");

  for (const hex of Object.values(TILE_PALETTE)) {
    assert.ok(palette.includes(hex.toUpperCase()), `tile palette ${hex} must be in art/palette/palette.json`);
  }
  for (const [id, grid] of Object.entries(TILES_16)) {
    assert.equal(grid.length, 16, `${id} height 16`);
    for (const row of grid) {
      assert.equal(row.length, 16, `${id} width 16`);
      for (const ch of row) assert.ok(ch === "." || TILE_PALETTE[ch], `${id} valid color ${ch}`);
    }
    assert.ok(tileRuns(id).length > 0);
  }

  // drawTile16 & drawDotShadow draw only integer 1px coordinates
  const rects = [];
  const ctx = { set fillStyle(v) {}, fillRect: (x, y, w, h) => rects.push([x, y, w, h]) };
  drawTile16(ctx, "fence_h", 12.4, 24.6);
  drawDotShadow(ctx, 40.3, 50.7, 8, 2);
  assert.ok(rects.length > 0);
  for (const [x, y, w, h] of rects) {
    assert.ok(Number.isInteger(x) && Number.isInteger(y) && Number.isInteger(w) && Number.isInteger(h));
  }

  // 미해금 구역에 점선(setLineDash) / 반투명 양피지·책상 실루엣 없음, 정적 레이어 캐시 유지
  const rendererSrc = read("public/tycoon-renderer.js");
  assert.match(rendererSrc, /const INK = "#3b2820"/i);
  const lockedFn = rendererSrc.slice(rendererSrc.indexOf("function drawLockedConstructionZone"), rendererSrc.indexOf("function buildStaticWorldCanvas"));
  assert.ok(lockedFn.includes("fence_h") && lockedFn.includes("crate_stack"), "locked zones use construction fences and crates");
  assert.ok(!lockedFn.includes("setLineDash"), "locked zones must not use dashed lines");
  assert.ok(!lockedFn.includes("rgba(180, 152, 134"), "locked zones must not draw translucent desk silhouettes");
  assert.ok(rendererSrc.includes("staticWorldCache"), "static world layer remains cached");
});

test("Step 3: 1-bit bitmap text alpha, 1x pixelfx poof/steam, 1x avatar fallback, and semi-static layer cache", () => {
  // 1-bit alpha threshold produces strictly 0 or 255 alpha with 1px outline
  const src = new Uint8ClampedArray(5 * 5 * 4);
  src[(2 * 5 + 2) * 4 + 3] = 200; // center glyph pixel
  src[(2 * 5 + 1) * 4 + 3] = 40;  // faint AA pixel -> must drop to outline/0
  const bin = thresholdAlpha1Bit(src, 5, 5, hexToRgb("#fff3e4"), hexToRgb("#3b2820"));
  for (let i = 0; i < 25; i++) {
    const a = bin[i * 4 + 3];
    assert.ok(a === 0 || a === 255, `1-bit alpha only, got ${a}`);
  }
  assert.deepEqual([...bin.subarray((2 * 5 + 2) * 4, (2 * 5 + 2) * 4 + 4)], [255, 243, 228, 255]);
  assert.deepEqual([...bin.subarray((2 * 5 + 1) * 4, (2 * 5 + 1) * 4 + 4)], [59, 40, 32, 255]);
  assert.equal(bin[0 * 4 + 3], 0);

  // poof & steam-puff downscaled from 3px dot (87x87) to true 1px dot (29x29)
  for (const fx of ["poof", "steam-puff"]) {
    const meta = JSON.parse(read(`public/assets/fx/pfx/${fx}/fx.json`));
    assert.deepEqual(meta.frameSize, [29, 29], `${fx} frameSize is 1x`);
  }

  // avatar-sprites fallback has no 2x chunky dot scaling
  const avSrc = read("public/avatar-sprites.js");
  assert.ok(!avSrc.includes("ctx.scale(2, 2)"), "avatar fallback must not draw 2px mixel dots");

  // renderer implements semi-static layer caching and 1-bit bitmap text
  const rendererSrc = read("public/tycoon-renderer.js");
  assert.ok(rendererSrc.includes("semiStaticCache"), "semi-static layer cache present");
  assert.ok(rendererSrc.includes("thresholdAlpha1Bit"), "canvas text binarized to 1-bit alpha");
});

// ── 맵 피드백 분리 ──────────────────────────────────────
test("staff work and guest checkouts are flagged auto (HUD ticker); the player's own actions are not", () => {
  const s = createCleanState();
  s.seatStates["st-0"] = { occupantId: "x", need: "order", recipeId: "cup_ramen", dirty: false };
  s.events = [];
  resolveSeatAction(s, "st-0", { byStaff: true, now: 1 });
  assert.equal(s.events.find((e) => /G/.test(e.text || "")).auto, true);

  s.seatStates["st-1"] = { occupantId: "y", need: "order", recipeId: "cup_ramen", dirty: false };
  s.events = [];
  resolveSeatAction(s, "st-1", { byStaff: false, cookQuality: "perfect", now: 2 });
  const manual = s.events.find((e) => /G/.test(e.text || ""));
  assert.equal(manual.auto, undefined);
  assert.equal(manual.icon, "sparkle");

  const t = createCleanState();
  t.upgrades.autoKiosk = true;
  t.seatStates["st-2"] = { occupantId: null, need: null, dirty: false };
  const c = spawnCustomerAt(t, getSeatDef("st-2"));
  c.state = "sitting"; c.elapsed = c.stayDuration; c.needChecked = true; t.spawnCooldown = 99;
  t.events = [];
  stepSimulation(t, 0.05, 1);
  assert.ok(t.events.some((e) => e.auto && /\+\d+G/.test(e.text)));
});
