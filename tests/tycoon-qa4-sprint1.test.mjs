// QA4 Sprint 1 검증: B-7 초기화/서버복구 가드, C-4/B-1 가구 선택/드래그, B-3 결산 ESC/Space, A-2/A-3 장부상세/임대할인, B-2 청소, C-1 모바일HUD, C-5 version.json
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  createCleanState, placeFurniture, findPlacedFurnitureAt, stepSimulation,
  hireOrUpgradeStaff, STAFF_TYPES, TILE,
} from "../public/tycoon-engine.mjs";
import { computeFixedCosts, previewBooks } from "../public/tycoon-economy.mjs";
import { unlockPerk, equipPerk, PERKS } from "../public/tycoon-achievements.mjs";
import { cloudDecision } from "../public/tycoon-cloud.mjs";
import { buildVersionPayload } from "../scripts/write-version.mjs";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");

test("Sprint 1 B-7: cloudDecision blocks pre-reset saves via resetAt and reset locks local save before sync", () => {
  const save = { updated_at: 5000, state_json: JSON.stringify(createCleanState()) };
  assert.equal(cloudDecision({ hasLocal: false, cloudAt: null, save, resetAt: 5500 }), "none");
  assert.equal(cloudDecision({ hasLocal: false, cloudAt: null, save, resetAt: 5000 }), "none");
  assert.equal(cloudDecision({ hasLocal: false, cloudAt: null, save, resetAt: 4000 }), "adopt");
  const ui = read("public/tycoon-v2.js");
  assert.match(ui, /localSaveFrozen = true;[\s\S]{0,120}syncCloud\("reset"\)/);
  assert.match(ui, /RESET_AT_KEY/);
  assert.match(ui, /localStorage\.setItem\(MEMBER_KEY,\s*crypto\.randomUUID\(\)\)/);
  assert.match(ui, /syncCloud\("save",\s*\{\s*force:\s*true\s*\}\)/);
});

test("Sprint 1 C-4 / B-1: findPlacedFurnitureAt resolves bear_rug and prefers props over overlapping rugs", () => {
  const s = createCleanState();
  s.gold = 2000;
  // Starter placedFurniture has init-1 (bear_rug at 24,26) and init-2 (plant_pot at 28,28)
  const hitRug = findPlacedFurnitureAt(s, 24.5 * TILE, 26.5 * TILE);
  assert.equal(hitRug?.uid, "init-1");
  const hitPlant = findPlacedFurnitureAt(s, 28.5 * TILE, 28.5 * TILE);
  assert.equal(hitPlant?.uid, "init-2");
  assert.ok(placeFurniture(s, "bear_rug", 24, 20).ok);
  const uid = s.placedFurniture.at(-1).uid;
  assert.equal(findPlacedFurnitureAt(s, 25.5 * TILE, 21.5 * TILE)?.uid, uid);

  const renderer = read("public/tycoon-renderer.js");
  assert.ok(!renderer.includes("plant(b, SX(224), SZ(404)"), "removed redundant fixed floor plants");
  assert.match(renderer, /selectedFurnitureUid/);
});

test("Sprint 1 B-3 & B-5/C-3 & B-4: ledger ESC stops propagation, Space confirms, cook miss shows clear fail", () => {
  const ui = read("public/tycoon-v2.js");
  assert.match(ui, /e\.key === "Escape"[\s\S]{0,60}e\.stopPropagation\(\)[\s\S]{0,60}dismissLedger\(\)/);
  assert.match(ui, /e\.code === "Space" \|\| e\.key === " "[\s\S]{0,200}tv2-ledger-next/);
  assert.match(ui, /실패 · \$\{customNote \|\| qDef\.label\} \(60%\)/);
  assert.match(ui, /is-perfect-pop/);
  assert.match(ui, /주변에 상호작용할 대상이 없어요/);
});

test("Sprint 1 A-2 / A-3: rentDiscountAmt calculates exact savings on Day 4+ and all PERKS exist", () => {
  const s = createCleanState();
  s.gold = 2000;
  s.day = 5; // Grace period ended -> full rent applies
  s.meta.perks.points += 2;
  unlockPerk(s, "lease");
  equipPerk(s, "lease");
  unlockPerk(s, "bios");
  equipPerk(s, "bios");
  const fixed = computeFixedCosts(s);
  assert.equal(fixed.rentDiscountAmt, Math.round(160) - Math.round(160 * 0.9));
  assert.ok(fixed.rentDiscountAmt > 0);
  assert.ok(fixed.powerDiscountAmt > 0);
  const books = previewBooks(s);
  assert.equal(books.rentDiscountAmt, fixed.rentDiscountAmt);
  assert.equal(PERKS.length, 14);
  const ui = read("public/tycoon-v2.js");
  assert.match(ui, /tv2-pl-details/);
});

test("Sprint 1 B-2: bear_cleaner speed is 92 and prioritizes same-zone / oldest dirty seat", () => {
  const cleanerDef = STAFF_TYPES.find((t) => t.id === "bear_cleaner");
  assert.ok(cleanerDef.speed >= 92);
  const s = createCleanState();
  s.gold = 2000;
  hireOrUpgradeStaff(s, "bear_cleaner");
  s.seatStates["st-2"] = { occupantId: null, dirty: true, dirtyAt: 100 };
  s.seatStates["st-0"] = { occupantId: null, dirty: true, dirtyAt: 600 };
  const cleaner = s.staffEntities.find((e) => e.type === "bear_cleaner");
  cleaner.x = 200;
  cleaner.y = 200;
  stepSimulation(s, 0.05, 1000);
  assert.equal(cleaner.targetSeatId, "st-2", "cleaner targets oldest dirty seat first");
});

test("Sprint 1 C-1 & C-5: mobile HUD right card styled compactly, version.json script & worker no-cache", () => {
  const css = read("public/tycoon-v2.css");
  assert.match(css, /@media \(max-width:\s*768px\)[\s\S]{0,1400}\.tv2-clock\s*\{[^}]*font-size:\s*13\.5px;\s*font-weight:\s*700/);
  const payload = buildVersionPayload({ version: "abc1234", builtAt: "2026-12-04T00:00:00Z" });
  assert.equal(payload.version, "abc1234");
  assert.ok(Array.isArray(payload.notes) && payload.notes.length >= 1);
  const workerSrc = read("worker/index.ts");
  assert.match(workerSrc, /pathname === "\/version\.json"[\s\S]{0,200}no-cache/);
  assert.match(workerSrc, /(?:Cache-Control",\s*|cacheControl:\s*)"private, no-cache, no-store, must-revalidate"/);
});
