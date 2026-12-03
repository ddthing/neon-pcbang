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
import { AVATAR_WARDROBE, normalizeAvatarCode, encodeAvatarCode } from "../public/tycoon-wardrobe.mjs";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");

test("1. Wardrobe data preserves 11 species and 6-nibble hex codes (3D plushie chibis render procedurally)", () => {
  assert.equal(AVATAR_WARDROBE.skins.length, 11);
  assert.equal(encodeAvatarCode(normalizeAvatarCode("302410")), "302410");
});

test("2. CSS Z-index hierarchy, low-poly custom scrollbar, Korean keep-all, P&L sparkline guard, and 3D badge layer", () => {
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

  // Minimal neutral custom scrollbar tokens (STYLE_GUIDE.md §6)
  assert.match(css, /::-webkit-scrollbar-track[\s\S]*?background:\s*transparent/i);
  assert.match(css, /::-webkit-scrollbar-thumb[\s\S]*?background:\s*rgba\(35, 33, 31, 0\.18\)/i);

  // Korean typography keep-all & badge nowrap
  assert.match(css, /word-break:\s*keep-all/);
  assert.match(css, /overflow-wrap:\s*break-word/);
  assert.match(css, /white-space:\s*nowrap/);

  // Day-1 P&L sparkline guard + explicit CSS dimensions (overrides style.css global `svg { width: 20px; height: 20px }`)
  assert.match(css, /\.tv2-spark\s*\{[\s\S]*?width:\s*112px;[\s\S]*?height:\s*36px;/);
  const uiSrc = read("public/tycoon-v2.js");
  assert.match(uiSrc, /if\s*\(hist\.length\s*>=\s*2\)/, "sparkline only renders with >= 2 days");

  // 3D 배지 오버레이는 캔버스 위 · HUD 아래 (HUD·독바를 가리지 않음)
  assert.match(css, /\.tv3-overlay\s*\{[\s\S]*?z-index:\s*1;[\s\S]*?pointer-events:\s*none;/);
});

test("3A. A* opens one west lane into the Snack Bar (checkout → kitchen in a few steps) and forbids diagonal corner cutting", () => {
  const s = createCleanState();
  const grid = buildNavGrid(s, {
    zones: ZONES,
    counterBox: COUNTER_BOX,
    entrance: ENTRANCE,
    kitchenAnchor: KITCHEN_ANCHOR,
    furnitureCatalog: FURNITURE_CATALOG,
  });

  // West entrance lane (y=464..479, x=464..511) is walkable; the north side is the pickup counter (blocked)
  for (const x of [472, 488, 504]) {
    const t = worldToTile(x, 472);
    assert.equal(isWalkableTile(grid, t.tx, t.ty), true, `snack bar west lane tile x=${x} is walkable`);
  }
  for (const x of [488, 520, 600]) {
    const t = worldToTile(x, 456);
    assert.equal(isWalkableTile(grid, t.tx, t.ty), false, `pickup counter tile x=${x} is blocked`);
  }
  // Nothing else inside the box is walkable (customers never cut through the kitchen)
  const inner = worldToTile(560, 488);
  assert.equal(isWalkableTile(grid, inner.tx, inner.ty), false);

  // Checkout ↔ kitchen is a short straight walk
  const hop = findPath(grid, COUNTER_CHECKOUT_POINT.x, COUNTER_CHECKOUT_POINT.y, KITCHEN_ANCHOR.x, KITCHEN_ANCHOR.y);
  let hopLen = 0, px = COUNTER_CHECKOUT_POINT.x, py = COUNTER_CHECKOUT_POINT.y;
  for (const pt of hop) { hopLen += Math.hypot(pt.x - px, pt.y - py); px = pt.x; py = pt.y; }
  assert.ok(hopLen <= 56, `checkout → kitchen path ${hopLen.toFixed(0)}px`);

  // From the Starter Hall the boss enters through the west lane (never through the pickup counter)
  const path = findPath(grid, 508, 412, KITCHEN_ANCHOR.x, KITCHEN_ANCHOR.y);
  assert.ok(path.length >= 1);
  const end = path[path.length - 1];
  assert.ok(Math.hypot(end.x - KITCHEN_ANCHOR.x, end.y - KITCHEN_ANCHOR.y) <= 8, "reaches the kitchen");
  for (const pt of path) {
    const t = worldToTile(pt.x, pt.y);
    if (pt.x > COUNTER_BOX.x && pt.x < COUNTER_BOX.x + COUNTER_BOX.w && pt.y > COUNTER_BOX.y && pt.y < COUNTER_BOX.y + COUNTER_BOX.h) {
      assert.equal(t.ty, worldToTile(0, 472).ty, `inside the snack bar only on the lane row, got ${JSON.stringify(pt)}`);
    }
  }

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
  // 좌석 좌표는 엔진 표에서 읽는다 (열 배치가 바뀌어도 같은 상황을 만든다)
  const a = getSeatDef("st-4"), b = getSeatDef("st-5");
  const mid = { x: Math.round((a.x + b.x) / 2), y: a.y + 2 };
  s.boss.x = mid.x;
  s.boss.y = mid.y;
  s.seatStates["st-4"] = { occupantId: null, need: null, dirty: true };
  s.seatStates["st-5"] = { occupantId: "c1", need: "order", recipeId: "cup_ramen", dirty: false };
  s.customers.push({ id: "c1", seatId: "st-5", x: mid.x, y: mid.y, state: "sitting", name: "테스트", avatar: "100000" });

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
  s.boss.x = COUNTER_CHECKOUT_POINT.x;
  s.boss.y = COUNTER_CHECKOUT_POINT.y - 20;
  s.counterQueue = ["c-wait"];
  target = findNearestInteractable(s);
  assert.equal(target.kind, "checkout");

  // Clean beats npc when checkout is absent!
  s.counterQueue = [];
  s.boss.x = mid.x;
  s.boss.y = mid.y;
  s.customers = [{ id: "c1", seatId: "st-5", x: mid.x, y: mid.y, state: "sitting", name: "테스트", avatar: "100000" }];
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
  c.needChecked = true;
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
    "public/tycoon-wardrobe.mjs",
    "public/ui-icons.mjs",
  ]) {
    const src = read(rel);
    const m = EMOJI.exec(src);
    assert.equal(m, null, `unexpected emoji ${m?.[0]} in ${rel}`);
  }
});
