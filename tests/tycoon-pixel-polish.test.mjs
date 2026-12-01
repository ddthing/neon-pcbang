import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  createCleanState, stepSimulation, findNearestInteractable, moveBossByVector,
  spawnCustomerAt, getSeatDef, startBusinessDay, buyAutoKiosk, hasAutoCheckout,
  ZONES, ENTRANCE, KITCHEN_ANCHOR, COUNTER_BOX, COUNTER_CHECKOUT_POINT, KIOSK_POINT,
  FURNITURE_CATALOG, BOSS_WALK_SPEED, BOSS_KEY_SPEED,
} from "../public/tycoon-engine.mjs";
import { buildNavGrid, findPath, isWalkableTile, worldToTile } from "../public/tycoon-pathfind.mjs";
import { TOP_HUD_PAD_WORLD, computeBlit, clampCenterFloat } from "../public/tycoon-camera.mjs";
import { TYCOON_CHAR_W, TYCOON_CHAR_H } from "../public/avatar-sprites.js";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");

test("1. Pixel grid 1:1 parity: 16x24 characters, >=16x20 chairs, 32x32 desks, 16-multiple snack props, zero drawImage downscaling", () => {
  assert.equal(TYCOON_CHAR_W, 16);
  assert.equal(TYCOON_CHAR_H, 24);

  const props = JSON.parse(read("public/assets/props/props.json")).sprites;
  for (const chair of ["chair_up_blue", "chair_up_plum", "chair_down_lav", "chair_down_pink", "chair_right_blue", "chair_right_pink", "chair_right_lav"]) {
    assert.ok(props[chair].w >= 16 && props[chair].h >= 20, `${chair} must be >= 16x20 (got ${props[chair].w}x${props[chair].h})`);
  }
  for (const desk of ["desk_basic_on", "desk_basic_off", "desk_tower_on", "desk_pro_pink", "desk_pro_blue"]) {
    assert.equal(props[desk].w, 32, `${desk} width 32`);
    assert.ok(props[desk].h >= 28 && props[desk].h <= 32, `${desk} height 28..32`);
  }
  for (const snack of ["fridge_front", "kitchen_sink_stove", "ramen_stove_3", "counter_pos_front", "snack_rack_1", "snack_rack_2", "snack_rack_ramen", "microwave_rack", "water_cooler", "cup_stand", "recycle_bins", "kiosk_front"]) {
    assert.equal(props[snack].w % 16, 0, `${snack} width ${props[snack].w} is multiple of 16`);
    assert.equal(props[snack].h % 8, 0, `${snack} height ${props[snack].h} is clean 8/16 grid`);
  }

  const rendererSrc = read("public/tycoon-renderer.js");
  assert.ok(rendererSrc.includes("drawAvatarSheet16x24"), "renderer uses 16x24 1:1 avatar sheets");
  assert.ok(!rendererSrc.includes("{ w: 18, h: chH }"), "no dead downscaling options on chair draw");
  assert.ok(!rendererSrc.includes("col * 32, row * 64"), "no 2x mixel 32x64 customer draws remain");
});

test("2. CSS Z-index hierarchy, pixel custom scrollbar, Korean keep-all, P&L sparkline guard, and camera top padding", () => {
  const css = read("public/tycoon-v2.css");
  assert.match(css, /--z-canvas:\s*0;/);
  assert.match(css, /--z-hud:\s*10;/);
  assert.match(css, /--z-dock:\s*20;/);
  assert.match(css, /--z-modal-backdrop:\s*40;/);
  assert.match(css, /--z-modal:\s*50;/);
  assert.match(css, /--z-toast:\s*60;/);
  assert.match(css, /\.tv2-dock\s*\{[\s\S]*?z-index:\s*var\(--z-dock\)/);
  assert.match(css, /\.tv2-backdrop\s*\{[\s\S]*?z-index:\s*var\(--z-modal-backdrop\)/);
  assert.match(css, /\.tv2-sheet\s*\{[\s\S]*?z-index:\s*var\(--z-modal\)/);
  assert.match(css, /\.tv2-dialogue\s*\{[\s\S]*?z-index:\s*var\(--z-modal\)/);
  assert.match(css, /\.tv2-modal-wrap\s*\{[\s\S]*?z-index:\s*var\(--z-modal\)/);
  assert.match(css, /\.tv2-fx-layer\s*\{[\s\S]*?z-index:\s*var\(--z-toast\)/);

  // Pixel custom scrollbar tokens
  assert.match(css, /::-webkit-scrollbar-track[\s\S]*?background:\s*#ede0c8/i);
  assert.match(css, /::-webkit-scrollbar-thumb[\s\S]*?background:\s*#8c6239/i);
  assert.match(css, /::-webkit-scrollbar-thumb[\s\S]*?border-radius:\s*0/);

  // Korean typography keep-all & badge nowrap
  assert.match(css, /word-break:\s*keep-all/);
  assert.match(css, /overflow-wrap:\s*break-word/);
  assert.match(css, /white-space:\s*nowrap/);

  // Day-1 P&L sparkline guard + explicit CSS dimensions (overrides style.css global `svg { width: 20px; height: 20px }`)
  assert.match(css, /\.tv2-spark\s*\{[\s\S]*?width:\s*112px;[\s\S]*?height:\s*36px;/);
  const uiSrc = read("public/tycoon-v2.js");
  assert.match(uiSrc, /if\s*\(hist\.length\s*>=\s*2\)/, "sparkline only renders with >= 2 days");

  // Camera top HUD padding (2~3 tiles = 32..48 world px)
  assert.ok(TOP_HUD_PAD_WORLD >= 32 && TOP_HUD_PAD_WORLD <= 48, `TOP_HUD_PAD_WORLD=${TOP_HUD_PAD_WORLD}`);
  const cTop = clampCenterFloat({ x: 400, y: 56, k: 2, vw: 1280, vh: 800, dpr: 1, deviceW: 1280, deviceH: 800, worldW: 800, worldH: 560, topPadWorld: TOP_HUD_PAD_WORLD });
  const bTop = computeBlit({ worldW: 800, worldH: 560, deviceW: 1280, deviceH: 800, cx: cTop.x, cy: cTop.y, k: 2, topPadWorld: TOP_HUD_PAD_WORLD });
  assert.equal(bTop.originY, TOP_HUD_PAD_WORLD * 2, "top HUD clearance shifts world cleanly below top bar");
});

test("3A. A* opens north doorway into Snack Bar (no corridor detour) and forbids diagonal corner cutting", () => {
  const s = createCleanState();
  const grid = buildNavGrid(s, {
    zones: ZONES,
    counterBox: COUNTER_BOX,
    entrance: ENTRANCE,
    kitchenAnchor: KITCHEN_ANCHOR,
    furnitureCatalog: FURNITURE_CATALOG,
  });

  // North doorway tiles (x=496..527, y=448..495) must be walkable
  const doorTile = worldToTile(512, 456);
  assert.equal(isWalkableTile(grid, doorTile.tx, doorTile.ty), true, "snack bar north doorway tile is walkable");

  // Path from Starter Hall bottom exit straight to KITCHEN_ANCHOR goes directly south without looping left past x=464!
  const path = findPath(grid, 508, 412, KITCHEN_ANCHOR.x, KITCHEN_ANCHOR.y);
  assert.ok(path.length >= 1);
  assert.ok(path.every((pt) => pt.x >= 480 && pt.x <= 544), `direct path through north doorway, got ${JSON.stringify(path)}`);

  // Diagonal corner cutting test on full 50x35 grid
  const cornerGrid = { cols: 50, rows: 35, tile: 16, cells: new Uint8Array(50 * 35) };
  cornerGrid.cells[10 * 50 + 11] = 1; // (11,10) blocked
  cornerGrid.cells[11 * 50 + 10] = 1; // (10,11) blocked
  const p = findPath(cornerGrid, 10 * 16 + 8, 10 * 16 + 8, 11 * 16 + 8, 11 * 16 + 8);
  // Path from (10,10) to (11,11) cannot step diagonally directly in 1 step through the pinched corner
  assert.ok(p.length > 1, `diagonal corner cutting strictly forbidden, got ${JSON.stringify(p)}`);
});

test("3B. Strict E-key 5-tier priority: repair > order > checkout > clean > npc", () => {
  const s = createCleanState({ dayPhase: "open" });
  s.boss.x = 468;
  s.boss.y = 398;

  // Set up overlapping interactables within 68px of boss:
  // st-4 (464, 400) = closest (4px away) -> dirty empty seat (clean)
  // st-5 (536, 400) -> 68px away -> order
  // st-2 (464, 314) -> put boss near st-2/st-4/st-5
  s.boss.x = 496;
  s.boss.y = 396;
  s.seatStates["st-4"] = { occupantId: null, need: null, dirty: true };
  s.seatStates["st-5"] = { occupantId: "c1", need: "order", recipeId: "cup_ramen", dirty: false };
  s.customers.push({ id: "c1", seatId: "st-5", x: 496, y: 396, state: "sitting", name: "테스트", avatar: "100000" });

  // Order beats closer clean & npc!
  let target = findNearestInteractable(s);
  assert.equal(target.kind, "seat-task");
  assert.equal(target.taskKind, "order");

  // Repair beats order even if slightly farther!
  s.seatStates["st-4"] = { occupantId: "c2", need: "repair", dirty: false };
  target = findNearestInteractable(s);
  assert.equal(target.kind, "seat-task");
  assert.equal(target.taskKind, "repair");

  // Without repair & order, checkout beats clean & npc (when no auto kiosk)!
  s.seatStates["st-4"] = { occupantId: null, need: null, dirty: true };
  s.seatStates["st-5"] = { occupantId: "c1", need: null, dirty: false };
  s.boss.x = 456;
  s.boss.y = 440;
  s.counterQueue = ["c-wait"];
  target = findNearestInteractable(s);
  assert.equal(target.kind, "checkout");

  // Clean beats npc when checkout is absent!
  s.counterQueue = [];
  s.customers = [{ id: "c1", seatId: "st-5", x: 456, y: 440, state: "sitting", name: "테스트", avatar: "100000" }];
  target = findNearestInteractable(s);
  assert.equal(target.kind, "seat-task");
  assert.equal(target.taskKind, "clean");

  // Without any task, npc dialogue triggers
  s.seatStates["st-4"].dirty = false;
  target = findNearestInteractable(s);
  assert.equal(target.kind, "npc");
});

test("3C. Boss speed 1.35x boost and Kiosk auto-checkout coin flight FX (zero manual checkout prompt)", () => {
  assert.ok(BOSS_WALK_SPEED >= 186, `BOSS_WALK_SPEED=${BOSS_WALK_SPEED} >= 186`);
  assert.ok(BOSS_KEY_SPEED >= 205, `BOSS_KEY_SPEED=${BOSS_KEY_SPEED} >= 205`);

  const s = createCleanState({ dayPhase: "open" });
  s.gold = 1000;
  s.level = 3;
  const bought = buyAutoKiosk(s);
  assert.equal(bought.ok, true);
  assert.equal(hasAutoCheckout(s), true);

  // Even if counterQueue somehow had an entry, findNearestInteractable must NOT prompt manual checkout
  s.counterQueue = ["legacy"];
  s.boss.x = COUNTER_CHECKOUT_POINT.x;
  s.boss.y = COUNTER_CHECKOUT_POINT.y;
  assert.notEqual(findNearestInteractable(s)?.kind, "checkout");

  // Spawn customer, sit, finish stay -> emits kioskCoin flying to KIOSK_POINT!
  s.counterQueue = [];
  const seat = getSeatDef("st-0");
  const c = spawnCustomerAt(s, seat);
  c.state = "sitting";
  c.x = seat.x;
  c.y = seat.y;
  c.elapsed = c.stayDuration + 1;
  s.events = [];
  stepSimulation(s, 0.2);

  const coinEv = s.events.find((e) => e.kind === "kioskCoin");
  assert.ok(coinEv, "kiosk auto-checkout emits kioskCoin flight event");
  assert.equal(coinEv.toX, KIOSK_POINT.x);
  assert.ok(coinEv.gold > 0, "kioskCoin carries positive gold amount");
  assert.equal(s.counterQueue.length, 0, "customer does not wait in manual checkout queue");
});

test("4. Zero system emojis across all tycoon modules", () => {
  const EMOJI = /\p{Extended_Pictographic}/u;
  for (const rel of [
    "public/tycoon-v2.js",
    "public/tycoon-v2.css",
    "public/tycoon-renderer.js",
    "public/tycoon-engine.mjs",
    "public/tycoon-pathfind.mjs",
    "public/tycoon-camera.mjs",
    "public/avatar-sprites.js",
  ]) {
    const src = read(rel);
    const m = EMOJI.exec(src);
    assert.equal(m, null, `unexpected emoji ${m?.[0]} in ${rel}`);
  }
});
