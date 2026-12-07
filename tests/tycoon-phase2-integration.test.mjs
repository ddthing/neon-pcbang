// Phase 2 통합 (Agent E): 엔진·세이브·UI 가 B·C·D 도메인 API 를 실제로 쓰는지 확인한다.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  createCleanState, spawnCustomerAt, stepSimulation, resolveSeatAction, completeDay, calendarNow, ZONES, RECIPES,
  recipeSellPrice, SEASONS, cogsRate,
} from "../public/tycoon-engine.mjs";
import { setMenuPrice, menuSalesSummary } from "../public/tycoon-snackbar.mjs";
import { launchMarketing } from "../public/tycoon-pricing.mjs";
import { staffProficiency } from "../public/tycoon-staffmgmt.mjs";
import { migrateSave, serializeSave } from "../public/tycoon-save.mjs";
import { SAVE_VERSION } from "../public/tycoon-balance.mjs";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");

function withRandom(value, fn) {
  const orig = Math.random;
  Math.random = typeof value === "function" ? value : () => value;
  try { return fn(); } finally { Math.random = orig; }
}

function openState() {
  const s = createCleanState();
  s.dayPhase = "open";
  s.speed = 1;
  s.minutes = 12 * 60 + 30; // 점심
  s.spawnCooldown = 9999;   // 테스트 중 새 손님 유입 막기
  return s;
}

function seatedCustomer(s, { crowd = "univ", recipeOrder = false } = {}) {
  const seat = { ...ZONES[0].seats[0], zoneId: ZONES[0].id };
  const c = spawnCustomerAt(s, seat, { sat: 70, profile: { crowd, game: null } });
  c.state = "sitting";
  c.x = seat.x; c.y = seat.y; c.path = [];
  c.regular = false; c.regularRequest = null;
  if (recipeOrder) {
    s.seatStates[seat.id].need = "order";
    s.seatStates[seat.id].recipeId = "cup_ramen";
  }
  return { c, seat };
}

// ── 메뉴 가격 · 판매 기록 · 미션 활동 ─────────────────────
test("serve: menu price multiplier raises the sale, cogs stay on base price, sales and quest activity are recorded", () => {
  const s = openState();
  const { c, seat } = seatedCustomer(s, { recipeOrder: true });
  setMenuPrice(s, "cup_ramen", 1.2);
  const rec = RECIPES.find((r) => r.id === "cup_ramen");
  const base = recipeSellPrice(rec, s.recipes.cup_ramen || 1);
  const r = resolveSeatAction(s, seat.id, { byStaff: true, now: 0 });
  assert.equal(r.ok, true);
  assert.equal(r.gold, Math.round(base * 1.2)); // 알바 서빙 = GOOD, 다른 배율 없음
  assert.equal(r.cogs, Math.round(base * cogsRate(s, "cup_ramen")), "cogs computed from base price, not the raised price");
  const sales = menuSalesSummary(s);
  assert.equal(sales.items[0].recipeId, "cup_ramen");
  assert.equal(sales.items[0].qty, 1);
  assert.equal(sales.items[0].rev, r.gold);
  assert.equal(s.ledger.questActivity.servedByPart.lunch, 1);
  assert.ok(c.sat > 0);
});

test("order roll: a raised price can make a price-sensitive guest give up ordering (price walkout + bumpSat)", () => {
  const s = openState();
  for (const r of RECIPES) setMenuPrice(s, r.id, 1.2);
  const { c, seat } = seatedCustomer(s, { crowd: "student" });
  c.needChecked = false;
  c.elapsed = c.stayDuration * 0.5;
  const sat0 = c.sat;
  withRandom(0, () => stepSimulation(s, 0.05));
  assert.equal(s.ledger.lostBy.price, 1);
  assert.equal(s.ledger.lost >= 1, true);
  assert.equal(s.seatStates[seat.id].need, null, "no order was placed");
  assert.ok(c.why.price < 0, "price is shown as a satisfaction cause");
  assert.ok(c.sat < sat0);
  assert.equal(s.ledger.questActivity.lostByPart.lunch, 1);
});

test("order roll: at the default price nobody walks out over price", () => {
  const s = openState();
  const { c, seat } = seatedCustomer(s, { crowd: "student" });
  c.needChecked = false;
  c.elapsed = c.stayDuration * 0.5;
  withRandom(0, () => stepSimulation(s, 0.05));
  assert.equal(s.ledger.lostBy.price || 0, 0);
  assert.equal(s.seatStates[seat.id].need, "order");
});

// ── 달력 · 날씨 ───────────────────────────────────────────
test("calendar: engine normalizes calendar multipliers so the long-run average stays ~1", () => {
  for (const k of ["spawnMult", "stayMult", "powerMult", "bluescreenMult"]) {
    let sum = 0, n = 0;
    for (let rep = 0; rep < 8; rep++) {
      for (let si = 0; si < SEASONS.length; si++) {
        for (let d = 1; d <= 7; d++) { sum += calendarNow({ day: rep * 28 + si * 7 + d, seasonIndex: si })[k]; n += 1; }
      }
    }
    assert.ok(Math.abs(sum / n - 1) < 0.01, `${k} avg ${sum / n}`);
  }
  // 그래도 날마다 차이는 있다
  const vals = new Set();
  for (let d = 1; d <= 28; d++) vals.add(calendarNow({ day: d, seasonIndex: Math.floor((d - 1) / 7) }).stayMult.toFixed(3));
  assert.ok(vals.size > 2);
});

// ── 일일 정산: 목표 · 가게 등급 · 돌발 유행 ───────────────
test("completeDay: fixes tomorrow's targets, evaluates shop rank, returns rankUps", () => {
  const s = createCleanState();
  s.dayPhase = "closing";
  s.day = 14; s.level = 5;
  s.unlockedZones = ZONES.slice(0, 3).map((z) => z.id);
  s.econ.history = Array.from({ length: 7 }, (_, i) => ({ d: i + 7, i: [300, 50, 0, 0, 0, 0], e: [0, 0, 0, 0, 0, 0, 0, 0], net: 400, sat: 80, g: 20, l: 0 }));
  s.gold = 5000;
  s.meta.stats.earned = 15_000;
  s.friendships = { "town:minji": { hearts: 3 }, "town:mochi": { hearts: 4 } };
  const res = completeDay(s, { nextPhase: "prep" });
  assert.equal(res.closure, false);
  assert.deepEqual(res.rankUps.map((r) => r.id), ["town", "hotspot"]);
  assert.equal(s.meta.shopRank.id, "hotspot");
  assert.ok(s.ledger.targets && s.ledger.targets.revGoal > 0, "targets frozen at open");
  assert.ok("trendShift" in res);
});

test("settlement preview carries target comparison and price-lost count", () => {
  const s = openState();
  s.ledger.lostBy.price = 2;
  const res = completeDay(s, { nextPhase: "prep" });
  assert.ok(res.summary.targetComparison);
  assert.equal(res.summary.targetComparison.priceLost, 2);
  assert.ok(res.summary.menuSales);
});

// ── 마케팅 ────────────────────────────────────────────────
test("marketing: launching a campaign spends gold and raises spawn rate through spawnRateMult", async () => {
  const { spawnRateMult } = await import("../public/tycoon-pricing.mjs");
  const s = createCleanState();
  s.gold = 1000;
  const before = spawnRateMult(s, s.unlockedZones);
  assert.equal(launchMarketing(s, "sns").ok, true);
  assert.ok(s.gold < 1000);
  assert.ok(spawnRateMult(s, s.unlockedZones) > before);
});

// ── 세이브 호환 ───────────────────────────────────────────
test("save: an old save without Phase 2 fields loads with safe defaults", () => {
  const s = createCleanState();
  const raw = JSON.parse(serializeSave(s));
  delete raw.marketing;
  delete raw.snack.priceMult;
  delete raw.meta.shopRank;
  delete raw.ledger.menuSales;
  delete raw.ledger.targets;
  for (const k of Object.keys(raw.staffMgmt)) { delete raw.staffMgmt[k].xp; delete raw.staffMgmt[k].lv; }
  raw.version = SAVE_VERSION;
  const { state } = migrateSave(raw);
  assert.deepEqual(state.marketing, { active: null, cooldownUntil: {} });
  assert.equal(state.snack.priceMult.cup_ramen, 1);
  assert.equal(state.meta.shopRank.id, "alley");
  assert.deepEqual(state.ledger.menuSales, {});
  assert.equal(state.ledger.targets, null);
  assert.equal(staffProficiency(state, "cat_server").lv, 0);
  assert.equal(state.staffMgmt.cat_server.xp, 0);
});

test("save: Phase 2 progress survives a save/load round trip", () => {
  const s = createCleanState();
  s.gold = 1000;
  setMenuPrice(s, "cup_ramen", 0.9);
  launchMarketing(s, "flyer");
  s.staffMgmt.cat_server.xp = 70;
  s.meta.shopRank = { id: "hotspot", reached: { alley: 1, hotspot: 3 } };
  const { state } = migrateSave(JSON.parse(serializeSave(s)));
  assert.equal(state.snack.priceMult.cup_ramen, 0.9);
  assert.equal(state.marketing.active.id, "flyer");
  assert.equal(staffProficiency(state, "cat_server").lv, 2);
  assert.equal(state.meta.shopRank.id, "hotspot");
  assert.ok(serializeSave(state).length < 22_000);
});

// ── UI 연결 ───────────────────────────────────────────────
test("UI: the HUD and sheets use the Phase 2 APIs", () => {
  const src = read("public/tycoon-v2.js");
  for (const sym of [
    "setMenuPrice(", "menuSalesSummary(", "launchMarketing(", "periodTrend(", "shopRankSummary(", "staffProficiency(",
    "nextMilestoneGoal(", "calendarNow(", "targetComparison", "priceLost", "activeTrendShift(",
  ]) assert.ok(src.includes(sym), sym);
  assert.equal(/\p{Extended_Pictographic}/u.test(src), false);
  const css = read("public/tycoon-v2.css");
  for (const cls of [".tv2-rank-badge", ".tv2-trend-chart", ".tv2-target-grid", ".tv2-goal-row"]) assert.ok(css.includes(cls), cls);
  assert.equal(/#000(000)?\b/i.test(css), false, "no pure black");
});
