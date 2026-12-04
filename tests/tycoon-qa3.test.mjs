// QA3 종합 수정 검증 테스트 (Phase 1+)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  createCleanState, startBusinessDay, stepSimulation, maxGuests,
  placeFurniture, removeFurniture, upgradeZonePcs, hireOrUpgradeStaff,
  buyBackupLine, buyNeighborSnack,
} from "../public/tycoon-engine.mjs";
import { computeFixedCosts, previewBooks, takeLoan } from "../public/tycoon-economy.mjs";
import { startGuide, updateGuide } from "../public/tycoon-guide.mjs";
import { unlockPerk, equipPerk } from "../public/tycoon-achievements.mjs";
import { runRealistic } from "../scripts/sim-balance.mjs";

const root = new URL("../", import.meta.url);

test("QA3 P0-1: guide gold rewards record into ledger.inc.quest so outsideLedger stays 0", () => {
  const s = createCleanState({ dayPhase: "prep" });
  startGuide(s);
  startBusinessDay(s);
  updateGuide(s);
  s.stats.served += 1;
  s.stats.cleaned += 1;
  updateGuide(s);
  const books = previewBooks(s);
  assert.equal(books.inc.quest, 30);
  assert.equal(books.outsideLedger, 0);
  assert.deepEqual(books.outsideItems, []);
});

test("QA3 P0-2: non-operating cash flows itemize cleanly into outsideItems and match outsideLedger", () => {
  const s = createCleanState();
  s.day = 5;
  s.gold = 5000;
  s.ledger.openingGold = 5000;
  assert.ok(placeFurniture(s, "bear_rug", 24, 20).ok);
  const uid = s.placedFurniture.at(-1).uid;
  assert.ok(removeFurniture(s, uid).ok);
  assert.ok(upgradeZonePcs(s, "starter").ok);
  assert.ok(hireOrUpgradeStaff(s, "bear_cleaner").ok);
  assert.ok(buyBackupLine(s).ok);
  assert.ok(buyNeighborSnack(s, 20).ok);
  const books = previewBooks(s);
  const itemSum = books.outsideItems.reduce((a, x) => a + x.amt, 0);
  assert.equal(itemSum, books.outsideLedger, "itemized outside cash sum matches outsideLedger exactly");
  assert.ok(books.outsideItems.some((x) => x.label === "백업 회선"));
  assert.ok(books.outsideItems.some((x) => x.label === "이웃 매장 간식"));
  assert.ok(!books.outsideItems.some((x) => x.label === "기타 현금 변동"), "no unexplained fallback bucket");

  s.gold = -100;
  s.ledger.openingGold = -100;
  assert.ok(takeLoan(s).ok);
  assert.ok(previewBooks(s).outsideItems.some((x) => x.label === "긴급 대출"));
});

test("QA3 P0-3: computeFixedCosts exposes rentFactors and powerFactors breakdown labels", () => {
  const s = createCleanState({ district: "academy" });
  s.day = 10;
  s.meta.perks.points += 2;
  unlockPerk(s, "lease");
  equipPerk(s, "lease");
  unlockPerk(s, "bios");
  equipPerk(s, "bios");
  const fixed = computeFixedCosts(s);
  assert.equal(fixed.rent, Math.round(160 * 0.85 * 0.9));
  assert.ok(fixed.rentFactors.includes("학원가 −15%"));
  assert.ok(fixed.rentFactors.includes("장기 임대 −10%"));
  assert.ok(fixed.powerFactors.includes("저전력 BIOS −15%"));
});

test("QA3 P0-4: maxGuests >= 3 at Lv.1 and checkout/leaving guests do not block new spawns", () => {
  const s = createCleanState();
  assert.ok(maxGuests(s) >= 3, `Lv.1 cap should be >= 3, got ${maxGuests(s)}`);
  // 2 guests at checkout should not block active seated/entering spawns up to cap
  s.seatStates["st-0"] = { occupantId: "c3", need: null, dirty: false, progress: 0.2 };
  s.customers = [
    { id: "c1", seatId: null, state: "checkout_wait" },
    { id: "c2", seatId: null, state: "leaving" },
    { id: "c3", seatId: "st-0", state: "sitting", game: "aos", stayDuration: 20, elapsed: 2, sat: 70, rate: 10 },
  ];
  for (let i = 0; i < 200; i++) {
    s.spawnCooldown = 0;
    stepSimulation(s, 0.1, (i + 1) * 100);
    if (s.customers.filter((c) => c.state === "entering" || c.state === "sitting").length >= 2) break;
  }
  const enteringOrSitting = s.customers.filter((c) => c.state === "entering" || c.state === "sitting");
  assert.ok(enteringOrSitting.length >= 2, "new customer spawns despite checkout/leaving guests");
});

test("QA3 P0-5: runRealistic survives Days 1-7 solvent with healthy balance", () => {
  const { rows } = runRealistic({ days: 7, seed: 7 });
  assert.equal(rows.length, 7);
  assert.ok(rows.every((r) => r.day !== "폐업"), "realistic player does not go bankrupt");
  assert.ok(rows.at(-1).gold > 0, `day 7 gold positive, got ${rows.at(-1).gold}`);
});

test("QA3 P0-6 & A1: ledger focuses next button, handles Enter/Escape, and closing does not freeze canvas", () => {
  const ui = readFileSync(new URL("public/tycoon-v2.js", root), "utf8");
  assert.match(ui, /document\.getElementById\("tv2-ledger-next"\)\s*;\s*\n?\s*focusBtn\?\.focus|const focusBtn = sum\.closure \? document\.getElementById\("tv2-ledger-close"\) : document\.getElementById\("tv2-ledger-next"\)/);
  assert.match(ui, /e\.key === "Escape"[\s\S]{0,80}dismissLedger\(\)/);
  assert.match(ui, /e\.key === "Enter"[\s\S]{0,120}tv2-ledger-next/);
  assert.doesNotMatch(ui, /isOverlayOpen\s*=\s*\(\)\s*=>\s*Boolean\([^)]*dayPhase === "closing"/, "closing phase no longer locks canvas pointer");
  assert.match(ui, /buyNeighborSnack\(state/);
  assert.match(ui, /buyBackupLine\(state\)/);
});
