// QA3 종합 수정 검증 테스트 (Phase 1+)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  createCleanState, startBusinessDay, stepSimulation, maxGuests,
  placeFurniture, removeFurniture, upgradeZonePcs, hireOrUpgradeStaff,
  buyBackupLine, buyNeighborSnack, COOK_QUALITY, STAFF_TYPES, TOWN_CHARACTERS,
  resolveCounterCheckout, getCookingSpec,
} from "../public/tycoon-engine.mjs";
import { computeFixedCosts, previewBooks, takeLoan } from "../public/tycoon-economy.mjs";
import { startGuide, updateGuide } from "../public/tycoon-guide.mjs";
import { unlockPerk, equipPerk } from "../public/tycoon-achievements.mjs";
import { QUEST_POOL } from "../public/tycoon-quests.mjs";
import { TOWN_CROWD } from "../public/tycoon-market.mjs";
import { FLOORS } from "../public/tycoon-floors.mjs";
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

test("QA3 P1-1: COOK_QUALITY.miss uses miss chime, timing gauges are gentler, audio & coach UX improved", () => {
  assert.equal(COOK_QUALITY.miss.sound, "miss");
  const ramen = getCookingSpec("cup_ramen");
  assert.deepEqual(ramen.perfectRange, [39, 61]);
  assert.ok(ramen.cookSpeed <= 0.9);
  const ui = readFileSync(new URL("public/tycoon-v2.js", root), "utf8");
  // 효과음 음량은 tycoon-audio.mjs SFX 표로 옮겼다 (12-08 생동감 패키지): 큰 사건도 0.14 이하
  // 재생 코드는 12-08 tycoon-synth.mjs 로 옮김 (소리 작업대와 공유)
  const synth = readFileSync(new URL("public/tycoon-synth.mjs", root), "utf8");
  assert.match(synth, /const vol = cap\(def\.vol, SYNTH_CAPS\.sfx/);
  assert.match(ui, /coachDeferUntil\s*=\s*performance\.now\(\)\s*\+\s*4000/);
  assert.match(ui, /id:\s*"theme",\s*icon:\s*"pin",\s*phase:\s*"prep"/);
  assert.match(ui, /className = "tv2-cook-timer-bar"/);
});

test("QA3 P1-2: Staff speeds boosted, cat_server serves the oldest order first and slows order decay", () => {
  assert.ok(STAFF_TYPES.every((s) => s.speed >= 84));
  const s = createCleanState();
  s.gold = 2000;
  hireOrUpgradeStaff(s, "cat_server");
  s.customers = [
    { id: "c1", seatId: "st-0", state: "sitting", sat: 80, elapsed: 1, stayDuration: 25, game: "aos" },
    { id: "c2", seatId: "st-1", state: "sitting", sat: 42, elapsed: 1, stayDuration: 25, game: "aos" },
    { id: "c3", seatId: "st-2", state: "sitting", sat: 90, elapsed: 1, stayDuration: 25, game: "aos" },
  ];
  s.seatStates["st-0"] = { occupantId: "c1", need: "order", recipeId: "cup_ramen", vip: false, orderWaitSec: 9 };
  s.seatStates["st-1"] = { occupantId: "c2", need: "order", recipeId: "cup_ramen", vip: false, orderWaitSec: 2 };
  s.seatStates["st-2"] = { occupantId: "c3", need: "order", recipeId: "cup_ramen", vip: true, orderWaitSec: 4 };
  stepSimulation(s, 0.1, 1000);
  assert.equal(s.staffEntities[0].targetSeatId, "st-0", "cat_server picks the oldest order first (접수 순)");
  assert.match(readFileSync(new URL("public/tycoon-renderer.js", root), "utf8"), /tv3-staff-act.*이동 중/);
});

test("QA3 P1-3 & A4: taskbar replaces misleading dock badges, toasts stack, pricing moved up, pastel CSS tokens exist", () => {
  const html = readFileSync(new URL("app/cafe.html", root), "utf8");
  const ui = readFileSync(new URL("public/tycoon-v2.js", root), "utf8");
  const css = readFileSync(new URL("public/tycoon-v2.css", root), "utf8");
  assert.ok(!html.includes("tv2-clean-badge") && !html.includes("tv2-order-badge") && !html.includes("tv2-checkout-badge"));
  assert.ok(html.includes('id="tv2-taskbar"'));
  assert.match(ui, /function renderTaskbar\(\)/);
  assert.match(ui, /tv2-toast-stack/);
  assert.ok(ui.indexOf("renderPricingOps(body)") < ui.indexOf("renderRivalCard(body)"));
  assert.ok(css.includes("--pastel-mint:") && css.includes(".tv2-task-pill"));
  const renderer = readFileSync(new URL("public/tycoon-renderer.js", root), "utf8");
  assert.match(renderer, /Math\.max\(w \+ pad \* 2, 52\)/);
  assert.match(ui, /hit: renderer\.hitTest\(e\.clientX, e\.clientY\)/);
});

test("QA3 P2 & A2/A3/A5/A7/A9: crowd variety, deferred manual satSum, silver quest scale, syncCloud guard, 63 seats copy", () => {
  assert.equal(TOWN_CHARACTERS.length, 14);
  for (const t of TOWN_CHARACTERS) assert.ok(Array.isArray(TOWN_CROWD[t.id]), `TOWN_CROWD mapped for ${t.id}`);

  // A3: manual checkout defers satSum/satN until settlePendingCheckout
  const s = createCleanState();
  s.minutes = 11 * 60;
  s.seatStates["st-0"] = { occupantId: "m1", need: null, dirty: false };
  s.customers.push({ id: "m1", seatId: "st-0", state: "sitting", sat: 78, stayDuration: 20, elapsed: 20, needChecked: true, game: "aos", crowd: "univ", persona: "budget_student" });
  stepSimulation(s, 0.1, 1000);
  assert.equal(s.ledger.satN, 0, "satN is not recorded before counter settlement");
  const cust = s.customers.find((c) => c.id === "m1");
  cust.state = "checkout_wait";
  cust.sat = 60;
  assert.ok(resolveCounterCheckout(s, { byStaff: false }).ok);
  assert.equal(s.ledger.satN, 1);
  assert.equal(s.ledger.satSum, 60, "avgSat captures checkout wait penalty");

  // A5: Silver quests realistically scaled
  assert.equal(QUEST_POOL.find((q) => q.id === "s_perfect10").goal, 6);
  assert.equal(QUEST_POOL.find((q) => q.id === "s_cogs38").check({ inc: { snack: 190 }, cogsRatio: 0.35 }), true);
  assert.equal(QUEST_POOL.find((q) => q.id === "s_noise0").check({ guests: 19, noiseComplaints: 0 }), true);

  // A7 & A9
  const ui = readFileSync(new URL("public/tycoon-v2.js", root), "utf8");
  assert.match(ui, /const saved = TEST_SERVER_NO_SAVE \? true : await syncCloud\("save"\)/);
  assert.ok(FLOORS[0].desc.includes("63석"));
  assert.ok(readFileSync(new URL("app/cafe.html", root), "utf8").includes("63석"));
  assert.ok(readFileSync(new URL("public/tycoon-v2.css", root), "utf8").includes("blur(1.5px)"));
});
