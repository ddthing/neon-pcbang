import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  createCleanState, stepSimulation, resolveSeatAction, completeDay, placeFurniture, startNewStore,
  unlockOrUpgradeRecipe, hireOrUpgradeStaff, spawnCustomerAt, getSeatDef, ZONES, RECIPES, closeShop, FURNITURE_CATALOG,
} from "../public/tycoon-engine.mjs";
import { BALANCE } from "../public/tycoon-balance.mjs";
import { computeFixedCosts, previewBooks } from "../public/tycoon-economy.mjs";
import { computeNoise, applyNoise, zonesWithPartitions, segmentHitsRect } from "../public/tycoon-noise.mjs";
import {
  setZonePrice, zoneDemand, feeMult, setPromo, isHappyHour, buyNightLicense, setNightOps, dayEndMinutes, spawnRateMult,
} from "../public/tycoon-pricing.mjs";
import {
  staffWorked, staffRecord, staffOvernight, setShift, trainStaff, trainCost, wageFactor, staffSpeedMult, staffRest, isAbsent,
} from "../public/tycoon-staffmgmt.mjs";
import {
  setStockMode, buyStock, orderCost, snackOvernight, rollTrends, recipeWeight, toggleSet,
} from "../public/tycoon-snackbar.mjs";
import { rollDailyEvent, stepEvents, chooseEvent, eventEffects, isReleaseActive } from "../public/tycoon-events.mjs";
import { equipPerk, evaluateAchievements } from "../public/tycoon-achievements.mjs";
import { migrateSave, serializeSave } from "../public/tycoon-save.mjs";
import { runNoiseScenario, PARTITION_SPOTS } from "../scripts/sim-balance.mjs";

const root = new URL("../", import.meta.url);
const seq = (...vals) => { let i = 0; return () => vals[Math.min(i++, vals.length - 1)]; };
const clamp = (v) => Math.max(0, Math.min(100, v));

/** 구역을 손님으로 가득 채움 (착석 상태) */
function fillZone(s, zoneId, sat = 70) {
  const z = ZONES.find((x) => x.id === zoneId);
  for (const seat of z.seats) {
    const c = spawnCustomerAt(s, { ...seat, zoneId }, { sat });
    c.state = "sitting";
    c.x = seat.x; c.y = seat.y;
    c.game = null; // v4 게임별 소음 보정을 빼고 구역 기본 소음만 본다
  }
}

function lateGame() {
  const s = createCleanState();
  s.level = 12;
  s.day = 10;
  s.econ.openDay = null;
  s.gold = 50_000;
  return s;
}

// ── 소음 ──────────────────────────────────────────────
test("noise: a full guild table floods the adjacent solo booth; partitions on the path absorb it", () => {
  const s = lateGame();
  s.unlockedZones = ["starter", "solo", "guild"];
  fillZone(s, "guild");
  const before = computeNoise(s);
  assert.ok(before.solo.excess > 4, `solo excess ${before.solo.excess}`);
  assert.equal(before.guild.emit, 5 * 1.5, "3+ guests trigger voice-chat crowd noise");
  assert.equal(before.solo.emit, 0);

  for (const [tx, ty] of PARTITION_SPOTS.slice(0, 2)) assert.ok(placeFurniture(s, "partition", tx, ty).ok);
  const after = computeNoise(s);
  const fromGuild = (n) => n.solo.sources.find((x) => x.from === "guild").amount;
  // 두 장이 흡수하는 양 = min(흡수 상한, 2 × 파티션 흡수율) — 수치 조정(0.35 → 0.45)에도 의미가 유지되게 카탈로그에서 읽는다
  const absorb = FURNITURE_CATALOG.find((f) => f.id === "partition").absorb;
  const kept = 1 - Math.min(BALANCE.noise.absorbCap, absorb * 2);
  assert.ok(Math.abs(fromGuild(after) - fromGuild(before) * kept) < 0.05, `two partitions keep ${kept} of the guild noise`);
  assert.ok(kept <= 0.3, "two partitions absorb at least 70%");
  assert.ok(zonesWithPartitions(s).size > 0);
});

test("noise: partitions cost upkeep and slow staff; sound panel, white noise and the quiet perk help", () => {
  const s = lateGame();
  s.unlockedZones = ["starter", "solo", "guild"];
  const base = computeFixedCosts(s).maint;
  placeFurniture(s, "partition", 13, 14);
  assert.equal(computeFixedCosts(s).maint, base + BALANCE.furnitureUpkeep.partition);

  fillZone(s, "guild");
  const n0 = computeNoise(s);
  s.meta.unlocks.furniture.push("sound_panel");
  assert.ok(placeFurniture(s, "sound_panel", 22, 22).ok);
  assert.ok(computeNoise(s).guild.emit < n0.guild.emit, "panel lowers guild emission");

  assert.ok(placeFurniture(s, "white_noise", 5, 10).ok);
  assert.equal(computeNoise(s).solo.tol, BALANCE.noise.tol.solo + 1);
  assert.equal(computeFixedCosts(s).powerBase > 0, true);

  s.meta.perks.unlocked.push("quiet");
  const loud = computeNoise(s).guild.emit;
  equipPerk(s, "quiet");
  assert.ok(Math.abs(computeNoise(s).guild.emit - loud * 0.85) < 1e-9);
  assert.equal(segmentHitsRect({ x: 0, y: 0 }, { x: 10, y: 10 }, { x: 4, y: 4, w: 2, h: 2 }), true);
  assert.equal(segmentHitsRect({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 4, y: 4, w: 2, h: 2 }), false);
});

test("noise: seated guests lose satisfaction once over tolerance and each complains only once", () => {
  const s = lateGame();
  s.unlockedZones = ["starter", "solo", "guild"];
  fillZone(s, "guild");
  fillZone(s, "solo", 70);
  applyNoise(s, 60, clamp);
  const solo = s.customers.filter((c) => c.seatId.startsWith("so-"));
  assert.ok(solo.every((c) => c.sat < 70));
  assert.equal(s.ledger.noiseComplaints, 4);
  applyNoise(s, 60, clamp);
  assert.equal(s.ledger.noiseComplaints, 4);
  assert.equal(s.ledger.noiseByZone.solo, 4);
  assert.ok(previewBooks(s).diagnostics.some((d) => d.includes("소음")));
});

test("noise: guests whose satisfaction bottoms out walk out early and pay only for used time", () => {
  const s = lateGame();
  s.seatStates["st-0"] = { occupantId: null, need: null, dirty: false };
  const c = spawnCustomerAt(s, getSeatDef("st-0"), { sat: 20 });
  // needChecked: 무작위 블루스크린이 걸리면 환불(0G)이 되므로 니즈 판정은 건너뜀
  c.state = "sitting"; c.elapsed = c.stayDuration * 0.5; c.needChecked = true; s.spawnCooldown = 99;
  stepSimulation(s, 0.05, 1000);
  assert.equal(c.state, "leaving");
  assert.equal(s.ledger.lostBy.walkout, 1);
  assert.ok(s.ledger.inc.pc > 0);
});

// ── 요금제 · 심야 ───────────────────────────────────────
test("pricing: level gate, price/demand elasticity, happy hour and tournament", () => {
  const low = createCleanState();
  assert.equal(setZonePrice(low, "starter", 1.3).reason, "level");

  const s = lateGame();
  assert.ok(setZonePrice(s, "starter", 1.3).ok);
  assert.ok(zoneDemand(s, "starter") < 1);
  setZonePrice(s, "vip", 1.3);
  assert.ok(zoneDemand(s, "vip") > zoneDemand(s, "starter"), "VIP is less price-sensitive");
  assert.equal(setZonePrice(s, "starter", 9).mult, BALANCE.pricing.multMax);
  assert.equal(feeMult(s, "starter"), 1.5);

  s.minutes = 12 * 60;
  assert.equal(setPromo(s, "happy", 11).reason, "hour", "past hours cannot be booked");
  assert.ok(setPromo(s, "happy", 13).ok);
  assert.equal(setPromo(s, "tournament").reason, "today", "one promo per day");
  s.minutes = 13 * 60 + 10;
  assert.equal(isHappyHour(s), true);
  const rate = spawnRateMult(s, ["starter"]);
  s.minutes = 14 * 60 + 1;
  assert.ok(rate > spawnRateMult(s, ["starter"]) * 1.7);
  assert.ok(Math.abs(feeMult(s, "starter", { happy: true }) - 1.5 * 0.7) < 1e-9);

  const t = lateGame();
  assert.ok(setPromo(t, "tournament").ok);
  assert.equal(feeMult(t, "guild"), 1.2);
  assert.equal(feeMult(t, "starter"), 1);
});

test("night operations: license gate, day ends at 02:00, night wage allowance paid at midnight, night revenue", () => {
  const s = lateGame();
  assert.equal(setNightOps(s, true).reason, "license");
  s.level = BALANCE.unlockLevel.night - 1;
  assert.equal(buyNightLicense(s).reason, "level");
  s.level = BALANCE.unlockLevel.night;
  assert.ok(buyNightLicense(s).ok);
  assert.ok(setNightOps(s, true, true).ok);
  assert.equal(dayEndMinutes(s), 26 * 60);
  hireOrUpgradeStaff(s, "bear_cleaner");
  const dayWage = computeFixedCosts(s).wage;
  s.minutes = 23 * 60;
  s.speed = 1;
  stepSimulation(s, 0.1, 1); // 첫 걸음: 오늘 운영비(일급 포함)를 낸다
  assert.equal(s.ledger.exp.wage, dayWage);
  s.minutes = 24 * 60 - 0.01;
  const beforeNight = s.gold;
  stepSimulation(s, 0.1, 2);
  assert.equal(s.ledger.nightRan, true);
  // 자정을 넘기는 순간 심야 수당(일급의 20%)을 한 번만 낸다
  assert.equal(s.ledger.exp.wage, dayWage + Math.round(dayWage * 0.2));
  assert.equal(beforeNight - s.gold, Math.round(dayWage * 0.2));
  stepSimulation(s, 0.1, 3);
  assert.equal(s.ledger.exp.wage, dayWage + Math.round(dayWage * 0.2));
  assert.equal(computeFixedCosts(s).wage, dayWage, "내일 운영비 미리보기는 심야 수당과 무관");
  // 심야 손님 매출 집계 → C-08
  s.ledger.nightInc = 1200;
  s.minutes = 26 * 60;
  completeDay(s);
  assert.ok(s.meta.achv.done["C-08"]);
});

// ── 알바 관리 ───────────────────────────────────────────
test("staff: fatigue slows, then causes mistakes; exhausted staff are absent next day without wages", () => {
  const s = lateGame();
  hireOrUpgradeStaff(s, "cat_server");
  const rec = staffRecord(s, "cat_server");
  staffWorked(s, "cat_server");
  assert.equal(rec.fatigue, BALANCE.staff.fatiguePerTask);
  rec.fatigue = 75;
  assert.ok(staffSpeedMult(s, "cat_server") < 1);
  rec.fatigue = 95;
  assert.equal(staffWorked(s, "cat_server", () => 0.01).mistake, true);
  rec.trait = "careful";
  assert.equal(staffWorked(s, "cat_server", () => 0.01).mistake, false);
  rec.trait = null;
  rec.fatigue = 100;
  assert.deepEqual(staffOvernight(s), ["cat_server"]);
  s.day += 1;
  assert.equal(isAbsent(s, "cat_server"), true);
  assert.equal(wageFactor(s, "cat_server"), 0);
  assert.equal(computeFixedCosts(s).wage, 0);

  // 소파가 있으면 회복 2배
  const r2 = staffRecord(s, "cat_server");
  r2.fatigue = 50;
  staffRest(s, "cat_server", 10);
  const plain = 50 - r2.fatigue;
  s.meta.unlocks.furniture.push("rest_sofa");
  placeFurniture(s, "rest_sofa", 24, 18);
  r2.fatigue = 50;
  staffRest(s, "cat_server", 10);
  assert.equal(50 - r2.fatigue, plain * 2);
});

test("staff: shifts change wages and working hours; training costs gold and a day off", () => {
  const s = lateGame();
  hireOrUpgradeStaff(s, "bear_cleaner");
  const full = computeFixedCosts(s).wage;
  assert.ok(setShift(s, "bear_cleaner", "am").ok);
  assert.equal(computeFixedCosts(s).wage, Math.round(full * 0.5));
  const lowLv = createCleanState();
  lowLv.gold = 5000;
  hireOrUpgradeStaff(lowLv, "bear_cleaner");
  assert.equal(setShift(lowLv, "bear_cleaner", "am").reason, "level");

  const gold = s.gold;
  const cost = trainCost(s, "bear_cleaner");
  assert.ok(trainStaff(s, "bear_cleaner", "fast").ok);
  assert.equal(s.gold, gold - cost);
  assert.equal(staffRecord(s, "bear_cleaner").offDay, s.day + 1);
  assert.equal(trainStaff(s, "bear_cleaner", "charm").reason, "already");
  assert.ok(staffSpeedMult(s, "bear_cleaner") > 1);

  // 오전 근무자는 16시 이후 일하지 않음
  s.minutes = 17 * 60;
  s.seatStates["st-0"] = { occupantId: null, need: null, dirty: true };
  const stf = s.staffEntities.find((e) => e.type === "bear_cleaner");
  stf.x = getSeatDef("st-0").x; stf.y = getSeatDef("st-0").y + 12;
  s.spawnCooldown = 99;
  for (let i = 0; i < 20; i++) stepSimulation(s, 0.1, i);
  assert.equal(s.seatStates["st-0"].dirty, true);
});

// ── 매점 운영 ───────────────────────────────────────────
test("snack: bulk stock is cheaper but risky — prepaid units, emergency restock at 55%, dessert waste", () => {
  const low = createCleanState();
  assert.equal(setStockMode(low, "bulk").reason, "level");

  const s = lateGame();
  assert.equal(buyStock(s, "noodle", 70).reason, "mode");
  assert.ok(setStockMode(s, "bulk").ok);
  const r = buyStock(s, "noodle", 70);
  assert.equal(r.value, 100, "70G buys 100G worth at auto-order cost");
  assert.equal(s.ledger.exp.cogs, 70);
  // 라면 원가(24 × 40% = 10)를 재고에서 차감 → 실효 원가율 28%
  assert.equal(orderCost(s, "cup_ramen", 24).cost, 0);
  assert.equal(s.snack.stock.noodle, 90);
  // 재고 0 → 긴급 보충 55%
  assert.deepEqual(orderCost(s, "iced_tea", 22), { cost: Math.round(22 * 0.55), emergency: true });
  assert.equal(s.ledger.stockouts, 1);
  // 부분 부족이면 부족분만 긴급 단가
  s.snack.stock.noodle = 5;
  assert.equal(orderCost(s, "cup_ramen", 24).cost, Math.round(24 * 0.55 * 0.5));

  unlockOrUpgradeRecipe(s, "bungeoppang"); // 디저트 원가 44 × 40% ≈ 17.6G/인분
  buyStock(s, "dessert", 70);
  assert.deepEqual(snackOvernight(s), { wastedUnits: 5, wasted: 70 });
  assert.equal(s.snack.stock.dessert, 0);
  s.snack.stock.noodle = 40;
  snackOvernight(s);
  assert.equal(s.snack.stock.noodle, 40, "noodles carry over");
});

test("snack: daily trends weight orders, set menus trigger discounted follow-up orders", () => {
  const s = lateGame();
  unlockOrUpgradeRecipe(s, "jjagyechi");
  unlockOrUpgradeRecipe(s, "eolbaksa");
  rollTrends(s, seq(0.99, 0.0, 0.5, 0.5));
  assert.equal(s.snack.trends.up.length, 2);
  const up = s.snack.trends.up[0];
  assert.equal(recipeWeight(s, up), BALANCE.snack.trendUp);
  assert.equal(recipeWeight(s, "iced_tea", { heatwave: true }) >= 2, true);

  assert.ok(toggleSet(s, "set_jjagye_energy").ok);
  assert.equal(toggleSet(s, "set_bungeo_coffee").reason, "recipe");
  // 세트 첫 메뉴 서빙 → 후속 주문 예약
  s.seatStates["st-0"] = { occupantId: null, need: null, dirty: false };
  const c = spawnCustomerAt(s, getSeatDef("st-0"));
  c.state = "sitting"; c.elapsed = 5; c.stayDuration = 30;
  s.seatStates["st-0"].need = "order";
  s.seatStates["st-0"].recipeId = "jjagyechi";
  const orig = Math.random;
  Math.random = () => 0.01;
  try { resolveSeatAction(s, "st-0", { now: 1 }); } finally { Math.random = orig; }
  assert.equal(c.followUp.recipeId, "eolbaksa");
  c.elapsed = c.followUp.at + 0.1;
  s.spawnCooldown = 99;
  stepSimulation(s, 0.01, 2);
  assert.equal(s.seatStates["st-0"].need, "order");
  assert.equal(s.seatStates["st-0"].set, true);
  const res = resolveSeatAction(s, "st-0", { now: 100_000 });
  const price = RECIPES.find((r) => r.id === "eolbaksa").basePrice;
  assert.equal(res.gold, Math.round(price * 0.9));
});

// ── 돌발 이벤트 ─────────────────────────────────────────
test("events: none during grace days; booking accepted → reserved seats → group bonus at 19:00", () => {
  const early = createCleanState();
  early.day = 2;
  assert.equal(rollDailyEvent(early, () => 0), null);

  const s = lateGame();
  s.unlockedZones = ["starter", "guild"];
  // 표 순서: inspection .10, rude .12, outage .08, booking .15 → 0.31 이면 booking
  rollDailyEvent(s, seq(0.31));
  assert.equal(s.event.id, "booking");
  s.minutes = 10 * 60;
  stepEvents(s);
  assert.equal(s.event.status, "prompt");
  assert.ok(chooseEvent(s, "accept").ok);
  s.minutes = 18 * 60 + 5;
  assert.equal(eventEffects(s).reservedZone, "guild");
  s.minutes = 19 * 60;
  const gold = s.gold;
  stepEvents(s);
  assert.equal(s.event.result, "success");
  assert.equal(s.gold - gold, BALANCE.events.booking.bonus);
  assert.equal(s.ledger.inc.other, BALANCE.events.booking.bonus);
  assert.equal(s.customers.filter((c) => c.group).length, 5);

  const f = lateGame();
  f.unlockedZones = ["starter", "guild"];
  rollDailyEvent(f, seq(0.31));
  f.minutes = 10 * 60; stepEvents(f); chooseEvent(f, "accept");
  f.seatStates["gd-0"] = { occupantId: null, dirty: true };
  f.minutes = 19 * 60; stepEvents(f);
  assert.equal(f.event.result, "failed");
});

test("events: rude customer choices, decision timeout fallback, inspection fine, outage stops billing", () => {
  const r = lateGame();
  rollDailyEvent(r, seq(0.15, 0));
  assert.equal(r.event.id, "rude");
  r.minutes = r.event.at; stepEvents(r);
  const g = r.gold;
  chooseEvent(r, "refund");
  assert.equal(g - r.gold, BALANCE.events.rude.refund);
  assert.equal(r.ledger.exp.event, BALANCE.events.rude.refund);

  const t = lateGame();
  rollDailyEvent(t, seq(0.15, 0));
  t.minutes = t.event.at; stepEvents(t);
  t.minutes = t.event.deadline; stepEvents(t);
  assert.equal(t.event.result, "ignored", "no answer = default choice");

  const ins = lateGame();
  rollDailyEvent(ins, seq(0.05));
  assert.equal(ins.event.id, "inspection");
  ins.minutes = 9 * 60; stepEvents(ins);
  ins.seatStates["st-0"] = { dirty: true }; ins.seatStates["st-1"] = { dirty: true };
  ins.minutes = 15 * 60;
  const ig = ins.gold;
  stepEvents(ins);
  assert.equal(ig - ins.gold, BALANCE.events.inspection.fine);

  const o = lateGame();
  rollDailyEvent(o, seq(0.25, 0));
  assert.equal(o.event.id, "outage");
  assert.equal(o.event.minutes, 60);
  o.seatStates["st-0"] = { occupantId: null, need: null, dirty: false };
  const c = spawnCustomerAt(o, getSeatDef("st-0"));
  c.state = "sitting"; c.stayDuration = 1000;
  o.minutes = o.event.at; o.spawnCooldown = 999;
  stepEvents(o);
  for (let i = 0; i < 10; i++) stepSimulation(o, 0.1, i);
  assert.ok(c.outageSec > 0.9);
  closeShop(o);
  assert.equal(o.ledger.inc.pc, Math.round(10 * ((c.elapsed - c.outageSec) * 4.6 / 60)));

  // 다람쥐 Lv2 · 백업 회선 · 회선 이중화로 장애 시간 단축
  const fast = lateGame();
  fast.licenses.backupLine = true;
  rollDailyEvent(fast, seq(0.25, 0));
  assert.equal(fast.event.minutes, BALANCE.events.outage.backupMinutes);
});

test("events: new game release runs 3 days each season from day 9 on", () => {
  const s = lateGame();
  s.day = 9; // (9-1) % 7 === 1
  rollDailyEvent(s, () => 0.99);
  assert.equal(isReleaseActive(s), true);
  assert.equal(eventEffects(s).spawnMult, 1.5);
  s.day = 12;
  assert.equal(isReleaseActive(s), false);
});

// ── 업적 · 비밀 레시피 · 세이브 ─────────────────────────
test("Phase 2 achievements: quiet days unlock partition II, midnight ramen unlocks the secret recipe for every store", () => {
  const s = lateGame();
  assert.equal(unlockOrUpgradeRecipe(s, "night_ramen").reason, "locked");
  s.meta.stats.quietDays = 5;
  evaluateAchievements(s);
  assert.ok(s.meta.unlocks.furniture.includes("partition2"));

  s.minutes = 24 * 60 + 30;
  s.seatStates["st-0"] = { occupantId: "x", need: "order", recipeId: "cup_ramen", dirty: false };
  resolveSeatAction(s, "st-0", { cookQuality: "perfect", now: 1 });
  assert.ok(s.meta.achv.done["H-05"]);
  assert.equal(s.recipes.night_ramen, 1);
  const n = startNewStore(s);
  assert.equal(n.recipes.night_ramen, 1);
});

test("Phase 1 v3 saves load with Phase 2 defaults", () => {
  const s = createCleanState();
  const raw = JSON.parse(serializeSave(s));
  for (const k of ["pricing", "licenses", "staffMgmt", "snack", "event", "eventsMeta"]) delete raw[k];
  delete raw.ledger.noiseComplaints;
  const { state } = migrateSave(raw);
  assert.equal(state.pricing.mult.starter, 1);
  assert.equal(state.snack.mode, "auto");
  assert.equal(state.licenses.night, false);
  assert.equal(state.ledger.noiseComplaints, 0);
  assert.equal(state.staffMgmt.cat_server.shift, "full");
});

test("balance: in a busy late-game shop, partitions pay for themselves and cut complaints", () => {
  // v4 부터 손님마다 하는 게임(체류·소음·민감도)이 달라 시드 하나의 순이익은 ±수백 G 흔들린다.
  // 그래서 시드 8개를 합쳐서 본다: 파티션 쪽이 순이익 합계가 높고, 불만은 20% 넘게 줄고, 1인 부스 만족도는 +3 이상.
  // (12-07 1인 부스 허용 소음 1 → 2: 파티션 없이도 덜 괴로워져 차이가 +5 → 약 +3.4로 줄었다)
  const sum = { offNet: 0, onNet: 0, offC: 0, onC: 0, offSat: 0, onSat: 0 };
  const seeds = [1, 2, 3, 4, 5, 6, 7, 8];
  for (const seed of seeds) {
    const off = runNoiseScenario({ withPartitions: false, days: 7, seed });
    const on = runNoiseScenario({ withPartitions: true, days: 7, seed });
    sum.offNet += off.net; sum.onNet += on.net;
    sum.offC += off.complaints; sum.onC += on.complaints;
    sum.offSat += off.avgSoloSat; sum.onSat += on.avgSoloSat;
  }
  // 설계 목표: 바쁜 매장에서 파티션이 순이익 +6~10% (complaintFeeMult 0.6 · absorb 0.45 · 후반 PC Lv.2~3 기준 실측 +9.4%)
  assert.ok(sum.onNet >= sum.offNet * 1.05, `net ${sum.onNet} >= ${sum.offNet} × 1.05`);
  assert.ok(sum.onC < sum.offC * 0.8, `complaints ${sum.onC} vs ${sum.offC}`);
  assert.ok(sum.onSat / seeds.length >= sum.offSat / seeds.length + 3, `solo sat ${sum.onSat} vs ${sum.offSat}`);
});

test("Phase 2 modules contain no system emoji", () => {
  const pictographic = /\p{Extended_Pictographic}/u;
  for (const f of ["tycoon-noise.mjs", "tycoon-pricing.mjs", "tycoon-staffmgmt.mjs", "tycoon-snackbar.mjs", "tycoon-events.mjs"]) {
    assert.equal(pictographic.test(readFileSync(new URL(`public/${f}`, root), "utf8")), false, f);
  }
});
