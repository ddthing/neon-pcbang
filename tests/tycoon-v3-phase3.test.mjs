import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import {
  ICONS, ICON_PALETTE, LARGE_ICONS, iconSize, iconSVG, iconScale, hasIcon, iconFacets,
} from "../public/ui-icons.mjs";
import * as shimIcons from "../public/pixel-icons.mjs";
import { PALETTE } from "../public/tycoon-renderer.js";
import { SEASONS, RECIPES, createCleanState, resolveSeatAction, stepSimulation, spawnCustomerAt, getSeatDef } from "../public/tycoon-engine.mjs";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");

// ── 아이콘 정의 (로우폴리 파스텔 벡터 세트) ──────────────────────
test("low-poly UI icons: full icon set renders valid facets with soft plum ink and no pure black", () => {
  assert.ok(Object.keys(ICONS).length >= 50);
  assert.ok(LARGE_ICONS.size >= 7);
  for (const id of Object.keys(ICONS)) {
    const facets = iconFacets(id);
    assert.ok(facets.length > 0, `${id} has facets`);
    assert.equal(iconSize(id), LARGE_ICONS.has(id) ? 18 : 14);
    assert.equal(shimIcons.hasIcon(id), true, `pixel-icons.mjs shim exposes ${id}`);
  }
  for (const hex of Object.values(ICON_PALETTE)) {
    assert.ok(!/^#000(?:000)?$/i.test(hex), `no pure black in ICON_PALETTE (${hex})`);
  }
});

test("low-poly UI icons: scales clamp cleanly and produce crisp 24×24 SVG markup", () => {
  assert.equal(iconScale(1.5), 1.5);
  assert.equal(iconScale(0.2), 0.5);
  assert.equal(iconScale(9), 4);
  assert.match(iconSVG("gold", 2), /width="28" height="28" viewBox="-1 -1 26 26"/);
  assert.match(iconSVG("build", 2), /width="36" height="36" viewBox="-1 -1 26 26"/);
  assert.ok(!iconSVG("gold", 2).includes("crispEdges"), "low-poly icons are smooth vector SVGs");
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
    "public/tycoon-wardrobe.mjs", "public/ui-icons.mjs", "public/pixel-icons.mjs",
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

test("STYLE_GUIDE.md §6 modern minimal floating HUD typography & tokens (no legacy pixel fonts)", () => {
  const css = read("public/tycoon-v2.css");
  assert.match(css, /--bg-canvas:\s*#f5f3ef/);
  assert.match(css, /--ink-primary:\s*#23211f/);
  assert.match(css, /--ink-muted:\s*#57534e/);
  assert.match(css, /backdrop-filter:\s*blur\(18px\)/);
  assert.ok(!css.includes("TtukttakGamja"), "TtukttakGamja must not be used");
  assert.ok(!css.includes("Galmuri"), "legacy pixel font Galmuri must not be used");
  assert.match(css, /\.tv3-badge\s*\{[\s\S]*?font-family:\s*var\(--tv2-font-body\)/);
  assert.match(css, /\.tv3-float\s*\{[\s\S]*?font-family:\s*var\(--tv2-font-display\)/);
  assert.match(read("README.md"), /Noto Sans KR.*SIL OFL 1\.1/);
  assert.match(read("public/tycoon-v2.js"), /Noto Sans KR.*SIL OFL 1\.1/);
});

test("ink tokens stay non-black across 3D palette, UI icons, and STYLE_GUIDE.md §6 HUD", () => {
  assert.equal(PALETTE.ink, "#4A3A48");
  assert.equal(ICON_PALETTE.ink, "#4A3A48");
  assert.match(read("public/tycoon-v2.css"), /--ink-primary:\s*#23211f/);
});

test("legacy pixel avatar module removed and portraits use 3D createChibiPreview", () => {
  assert.equal(existsSync(new URL("public/avatar-sprites.js", root)), false);
  assert.equal(existsSync(new URL("public/tycoon-wardrobe.mjs", root)), true);
  const ui = read("public/tycoon-v2.js");
  assert.match(ui, /createChibiPreview/);
  assert.match(ui, /lookForStaff/);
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
