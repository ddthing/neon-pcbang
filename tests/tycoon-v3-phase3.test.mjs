import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  ICONS_12, ICONS_16, ICON_PALETTE, iconSize, iconSVG, intScale, drawIcon, hasIcon, iconRuns,
} from "../public/pixel-icons.mjs";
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
    /\bico\(\s*"([a-z_0-9]+)"/g,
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
    "public/pixel-icons.mjs",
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
  // 3D 화면 배지: 본문 = 갈무리, 간판·해금 제목·플로팅 숫자 = 마비옛체 (2종 폰트 유지)
  assert.match(css, /\.tv3-badge\s*\{[\s\S]*?font-family:\s*var\(--tv2-font-body\)/);
  assert.match(css, /\.tv3-float\s*\{[^}]*font-family:\s*var\(--tv2-font-display\)/);
  assert.match(read("README.md"), /Galmuri11.*SIL OFL 1\.1/);
  assert.match(read("public/tycoon-v2.js"), /Galmuri11.*SIL OFL 1\.1/);
});

test("Step 2: #3B2820 ink unified in the house palette and the pixel icon palette", () => {
  const palette = JSON.parse(read("art/palette/palette.json")).colors.map((c) => c.hex.toUpperCase());
  assert.equal(palette[0], "#3B2820", "house palette ink unified to #3B2820");
  assert.equal(ICON_PALETTE.k, "#3B2820");
});

test("Step 3: avatar fallback keeps 1x dots (HUD portrait / wardrobe preview)", () => {
  const avSrc = read("public/avatar-sprites.js");
  assert.ok(!avSrc.includes("ctx.scale(2, 2)"), "avatar fallback must not draw 2px mixel dots");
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
