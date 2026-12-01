import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  ICONS_12, ICONS_16, ICON_PALETTE, iconSize, iconSVG, intScale, drawIcon, hasIcon, iconRuns,
} from "../public/pixel-icons.mjs";
import { cameraFit, clampCenter, snapZoom, integerize, isPortraitMobile, PADS } from "../public/tycoon-camera.mjs";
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
    "public/tycoon-snackbar.mjs", "public/tycoon-events.mjs", "public/pixel-icons.mjs", "public/tycoon-camera.mjs",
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

test("font roles: titles and numbers in Mabiyet, prose in TtukttakGamja at 13px or more", () => {
  const css = read("public/tycoon-v2.css");
  assert.match(css, /--tv2-font-display:\s*"Mabiyet"/);
  assert.match(css, /--tv2-font-prose:\s*"TtukttakGamja"/);
  assert.match(css, /font-family: var\(--tv2-font-prose\);\s*font-size: max\(13px/);
  assert.match(read("public/tycoon-renderer.js"), /DISPLAY_FONT_FAMILY = "'Mabiyet'/);
});

// ── 카메라 ──────────────────────────────────────────────
test("camera: portrait phones fill the screen at an integer device-pixel scale; desktops fit the whole shop", () => {
  const phone = cameraFit({ vw: 375, vh: 812, dpr: 2, worldW: 800, worldH: 560 });
  assert.equal(phone.defaultMode, "fill");
  assert.ok(phone.fitZoom < 0.5, "old full-fit is tiny on phones");
  assert.equal(phone.fillZoom * 2, 2, "2 device pixels per art pixel");
  assert.ok(560 * phone.fillZoom <= 812 - PADS.fill.top - PADS.fill.bottom, "shop height fits between HUD and dock");

  const tall = cameraFit({ vw: 430, vh: 932, dpr: 3, worldW: 800, worldH: 560 });
  assert.ok(Number.isInteger(tall.fillZoom * 3));

  const desk = cameraFit({ vw: 1280, vh: 800, dpr: 1, worldW: 800, worldH: 560 });
  assert.equal(desk.defaultMode, "fit");
  assert.equal(isPortraitMobile(1280, 800), false);
  assert.equal(integerize(1.67, 1), 1.67, "below 2 device px stays fractional");
  assert.equal(integerize(2.4, 1), 2);
  assert.equal(integerize(1.3, 2), 1);
});

test("camera: panning stops at the shop edges and pinch snaps to integer device pixels", () => {
  const view = { vw: 375, vh: 812, worldW: 800, worldH: 560, mode: "fill" };
  const left = clampCenter({ ...view, x: -999, y: 280, zoom: 1 });
  const right = clampCenter({ ...view, x: 9999, y: 280, zoom: 1 });
  assert.equal(left.x, 375 / 2);
  assert.equal(right.x, 800 - 375 / 2);
  // 세로로 다 들어가면 안전 영역 가운데
  const mid = clampCenter({ ...view, x: 400, y: -500, zoom: 1 });
  assert.equal(mid.y, clampCenter({ ...view, x: 400, y: 9999, zoom: 1 }).y);

  assert.equal(snapZoom(1.3, { fitZoom: 0.45, maxZoom: 2.5, dpr: 2 }), 1.5);
  assert.equal(snapZoom(0.6, { fitZoom: 0.45, maxZoom: 2.5, dpr: 2 }), 0.5);
  assert.equal(snapZoom(0.46, { fitZoom: 0.45, maxZoom: 2.5, dpr: 2 }), 0.45);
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
  t.seatStates["st-2"] = { occupantId: null, need: null, dirty: false };
  const c = spawnCustomerAt(t, getSeatDef("st-2"));
  c.state = "sitting"; c.elapsed = c.stayDuration; c.needChecked = true; t.spawnCooldown = 99;
  t.events = [];
  stepSimulation(t, 0.05, 1);
  assert.ok(t.events.some((e) => e.auto && /\+\d+G/.test(e.text)));
});
