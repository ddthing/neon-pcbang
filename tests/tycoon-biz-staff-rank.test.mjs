// Phase 2 Agent C — 직원 숙련도·피크 교대, 달력/날씨 이벤트, 가게 장기 등급 단위 테스트.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCleanState, hireOrUpgradeStaff, ZONES } from "../public/tycoon-engine.mjs";
import { computeFixedCosts } from "../public/tycoon-economy.mjs";
import {
  SHIFTS, PEAK_WINDOWS, PROFICIENCY_LEVELS, PROFICIENCY_MAX_LV,
  onShift, wageFactor, setShift, staffRecord, staffProficiency, staffWorked, staffSpeedMult,
} from "../public/tycoon-staffmgmt.mjs";
import {
  CALENDAR_EVENTS, calendarEventsForDay, calendarEffects, eventEffects, triggerCrisisEvent,
} from "../public/tycoon-events.mjs";
import {
  SHOP_RANKS, TITLES, ensureShopRank, evaluateShopRank, shopRankSummary, shopRankBonus,
} from "../public/tycoon-achievements.mjs";
import { ICONS } from "../public/ui-icons.mjs";
import { weekdayOf } from "../public/tycoon-weekly.mjs";

const root = new URL("../", import.meta.url);

function staffedState() {
  const s = createCleanState();
  s.level = 12;
  s.day = 10;
  s.gold = 50_000;
  hireOrUpgradeStaff(s, "cat_server");
  return s;
}

// ── 5-5 피크 교대 ─────────────────────────────────────────
test("staff: peak shift exists and works only 12-14h and 19-22h (boundaries)", () => {
  assert.deepEqual(SHIFTS.peak, { label: "피크", desc: "12:00-14:00 · 19:00-22:00" });
  assert.deepEqual(PEAK_WINDOWS, [[720, 840], [1140, 1320]]);
  const s = staffedState();
  assert.ok(setShift(s, "cat_server", "peak").ok);
  const at = (h, m = 0) => { s.minutes = h * 60 + m; return onShift(s, "cat_server"); };
  assert.equal(at(11, 59), false);
  assert.equal(at(12, 0), true);
  assert.equal(at(13, 59), true);
  assert.equal(at(14, 0), false);
  assert.equal(at(18, 59), false);
  assert.equal(at(19, 0), true);
  assert.equal(at(21, 59), true);
  assert.equal(at(22, 0), false);
  assert.equal(at(25, 0), false);
  // 결근이면 피크라도 근무 안 함
  staffRecord(s, "cat_server").offDay = s.day;
  assert.equal(at(12, 30), false);
});

test("staff: peak shift pays 0.75x wage; existing shifts unchanged", () => {
  const s = staffedState();
  const full = computeFixedCosts(s).wage;
  assert.equal(wageFactor(s, "cat_server"), 1);
  setShift(s, "cat_server", "peak");
  assert.equal(wageFactor(s, "cat_server"), 0.75);
  assert.equal(computeFixedCosts(s).wage, Math.round(full * 0.75));
  setShift(s, "cat_server", "am");
  assert.equal(wageFactor(s, "cat_server"), 0.5);
  setShift(s, "cat_server", "pm");
  assert.equal(wageFactor(s, "cat_server"), 0.6);
});

// ── 5-5 숙련도 ───────────────────────────────────────────
test("proficiency: table is Lv 0..5 with rising XP and bonuses", () => {
  assert.equal(PROFICIENCY_LEVELS.length, 6);
  assert.equal(PROFICIENCY_MAX_LV, 5);
  for (let i = 1; i < PROFICIENCY_LEVELS.length; i++) {
    const a = PROFICIENCY_LEVELS[i - 1], b = PROFICIENCY_LEVELS[i];
    assert.equal(b.lv, i);
    assert.ok(b.xp > a.xp);
    assert.ok(b.speedMult > a.speedMult);
    assert.ok(b.fatigueMult < a.fatigueMult);
    assert.ok(b.tipBonus > a.tipBonus);
  }
  assert.deepEqual(PROFICIENCY_LEVELS[0], { lv: 0, xp: 0, label: "신입", speedMult: 1, fatigueMult: 1, tipBonus: 0 });
});

test("proficiency: each task grants 1 XP and levels up at thresholds", () => {
  const s = staffedState();
  const p0 = staffProficiency(s, "cat_server");
  assert.equal(p0.xp, 0);
  assert.equal(p0.lv, 0);
  assert.equal(p0.nextXp, PROFICIENCY_LEVELS[1].xp);
  const need = PROFICIENCY_LEVELS[1].xp;
  let last;
  for (let i = 0; i < need; i++) {
    staffRecord(s, "cat_server").fatigue = 0; // 실수 판정 영향 제거
    last = staffWorked(s, "cat_server", () => 0.99);
    if (i < need - 1) assert.equal(last.leveledUp, false);
  }
  assert.equal(last.leveledUp, true);
  assert.equal(last.profLv, 1);
  const p1 = staffProficiency(s, "cat_server");
  assert.equal(p1.xp, need);
  assert.equal(p1.lv, 1);
  assert.equal(p1.speedMult, PROFICIENCY_LEVELS[1].speedMult);

  // 최고 레벨에서 멈춤
  staffRecord(s, "cat_server").xp = 10_000;
  staffWorked(s, "cat_server", () => 0.99);
  const pMax = staffProficiency(s, "cat_server");
  assert.equal(pMax.lv, 5);
  assert.equal(pMax.nextXp, null);
  assert.equal(pMax.progressPct, 100);
});

test("proficiency: speed bonus feeds staffSpeedMult and reduces fatigue gain", () => {
  const s = staffedState();
  const rec = staffRecord(s, "cat_server");
  const base = staffSpeedMult(s, "cat_server");
  rec.fatigue = 0;
  staffWorked(s, "cat_server", () => 0.99);
  const gainLv0 = rec.fatigue;

  rec.xp = PROFICIENCY_LEVELS[3].xp;
  rec.lv = 3;
  assert.equal(staffSpeedMult(s, "cat_server"), base * PROFICIENCY_LEVELS[3].speedMult);
  rec.fatigue = 0;
  staffWorked(s, "cat_server", () => 0.99);
  assert.ok(Math.abs(rec.fatigue - gainLv0 * PROFICIENCY_LEVELS[3].fatigueMult) < 1e-9);
  // 기존 피로 감속은 그대로 곱해진다
  rec.fatigue = 75;
  assert.ok(staffSpeedMult(s, "cat_server") < PROFICIENCY_LEVELS[3].speedMult);
});

test("proficiency: old saves without xp/lv (or broken values) are normalized", () => {
  const s = staffedState();
  s.staffMgmt.cat_server = { fatigue: 10, shift: "full", trait: null, offDay: null };
  const p = staffProficiency(s, "cat_server");
  assert.equal(p.xp, 0);
  assert.equal(p.lv, 0);
  s.staffMgmt.cat_server.xp = "oops";
  s.staffMgmt.cat_server.lv = undefined;
  assert.equal(staffProficiency(s, "cat_server").lv, 0);
  // xp 만 있고 lv 가 없는 경우 xp 기준으로 레벨 복원
  s.staffMgmt.cat_server = { fatigue: 0, shift: "full", trait: null, offDay: null, xp: PROFICIENCY_LEVELS[2].xp };
  assert.equal(staffProficiency(s, "cat_server").lv, 2);
  // staffMgmt 자체가 없는 세이브
  delete s.staffMgmt;
  assert.equal(staffProficiency(s, "cat_server").lv, 0);
  assert.equal(staffWorked(s, "cat_server", () => 0.99).mistake, false);
});

// ── 5-6 달력 이벤트 ──────────────────────────────────────
test("calendar: deterministic for the same (day, seasonIndex)", () => {
  for (let day = 1; day <= 60; day++) {
    for (let seasonIndex = 0; seasonIndex < 4; seasonIndex++) {
      const a = calendarEventsForDay({ day, seasonIndex });
      const b = calendarEventsForDay({ day, seasonIndex });
      assert.deepEqual(a, b);
      assert.ok(CALENDAR_EVENTS[a.weather], `weather ${a.weather}`);
      assert.equal(CALENDAR_EVENTS[a.weather].kind, "weather");
      assert.ok(a.active.includes(a.weather));
      assert.deepEqual(calendarEffects({ day, seasonIndex }), calendarEffects({ day, seasonIndex }));
    }
  }
});

test("calendar: seasons gate vacation, esports and snow", () => {
  const seen = { spring: new Set(), summer: new Set(), autumn: new Set(), winter: new Set() };
  for (let day = 1; day <= 200; day++) {
    for (let si = 0; si < 4; si++) {
      const c = calendarEventsForDay({ day, seasonIndex: si });
      for (const id of c.active) seen[c.seasonId].add(id);
      if (c.active.includes("esports_season")) assert.ok(c.dayInSeason >= 4);
    }
  }
  assert.ok(seen.summer.has("vacation") && seen.winter.has("vacation"));
  assert.ok(!seen.spring.has("vacation") && !seen.autumn.has("vacation"));
  assert.ok(seen.spring.has("esports_season") && seen.autumn.has("esports_season"));
  assert.ok(!seen.summer.has("esports_season") && !seen.winter.has("esports_season"));
  assert.ok(seen.winter.has("snowy_day") && !seen.summer.has("snowy_day"));
  assert.ok(seen.summer.has("hot_day") && seen.summer.has("rainy_day"));
  // 날씨가 한 가지로 고정되지 않는다
  assert.ok(seen.winter.has("sunny_day"));
});

test("calendar: effects multiply season bonus, events and weather", () => {
  let snowDay = null;
  for (let day = 1; day <= 200 && !snowDay; day++) {
    if (calendarEventsForDay({ day, seasonIndex: 3 }).weather === "snowy_day") snowDay = day;
  }
  assert.ok(snowDay);
  const fx = calendarEffects({ day: snowDay, seasonIndex: 3 });
  // 겨울 = 계절 보너스(stay 1.1, noodle 1.15) × 방학(spawn 1.15, stay 1.1) × 눈(spawn 0.85, stay 1.25, noodle 1.6, power 1.15)
  assert.equal(fx.weather, "snowy_day");
  assert.equal(fx.spawnMult, Math.round(1.15 * 0.85 * 1000) / 1000);
  assert.equal(fx.stayMult, Math.round(1.1 * 1.1 * 1.25 * 1000) / 1000);
  // 요일 이벤트(축 5)는 손님층·메뉴 배율만 바꾼다
  const wd = weekdayOf(snowDay).fx;
  assert.equal(fx.noodleMult, Math.round(1.15 * 1.6 * (wd.noodleMult ?? 1) * 1000) / 1000);
  assert.equal(fx.powerMult, 1.15);
  assert.equal(fx.crowdMult.student, Math.round(1.4 * (wd.crowdMult?.student ?? 1) * 1000) / 1000);
  assert.equal(fx.weekday, weekdayOf(snowDay).id);
  assert.deepEqual(fx.labels, fx.active.map((id) => CALENDAR_EVENTS[id].title));
  // 계산이 안전한 범위 안에 있다
  for (let day = 1; day <= 100; day++) {
    for (let si = 0; si < 4; si++) {
      const f = calendarEffects({ day, seasonIndex: si });
      for (const k of ["spawnMult", "stayMult", "drinkMult", "noodleMult", "powerMult", "bluescreenMult"]) {
        assert.ok(f[k] > 0.5 && f[k] < 2.5, `${k}=${f[k]}`);
      }
    }
  }
});

test("calendar: missing day/seasonIndex never crashes", () => {
  assert.equal(calendarEventsForDay({}).day, 1);
  assert.equal(calendarEventsForDay({}).seasonId, "spring");
  assert.ok(calendarEffects(undefined).spawnMult > 0);
  assert.equal(calendarEventsForDay({ day: 3, seasonIndex: 7 }).seasonId, "winter");
});

test("calendar: eventEffects carries calendar fx without changing crisis multipliers", () => {
  const s = createCleanState();
  s.day = 9;
  s.seasonIndex = 1;
  const fx = eventEffects(s);
  assert.deepEqual(fx.calendar, calendarEffects(s));
  assert.equal(fx.spawnMult, 1);
  assert.equal(fx.powerMult, 1);
  assert.equal(fx.bluescreenMult, 1);
  triggerCrisisEvent(s, "patch_rush");
  assert.equal(eventEffects(s).spawnMult, 1.8);
  assert.equal(eventEffects(s).bluescreenMult, 2.2);
});

test("calendar: icon keys exist in ui-icons", () => {
  for (const [id, def] of Object.entries(CALENDAR_EVENTS)) assert.ok(ICONS[def.icon], `${id} icon ${def.icon}`);
});

// ── 5-7 가게 등급 ────────────────────────────────────────
function history(days, { net = 400, sat = 85 } = {}) {
  return Array.from({ length: days }, (_, i) => ({ d: i + 1, i: [], e: [], net, sat, g: 20, l: 0 }));
}

test("shop rank: five tiers alley -> town -> hotspot -> landmark -> national", () => {
  assert.deepEqual(SHOP_RANKS.map((r) => r.id), ["alley", "town", "hotspot", "landmark", "national"]);
  assert.deepEqual(SHOP_RANKS.map((r) => r.name), ["골목 가게", "동네 가게", "동네 명소", "지역 대표", "전국구"]);
  assert.deepEqual(SHOP_RANKS.map((r) => r.tier), [0, 1, 2, 3, 4]);
  assert.ok(TITLES.some((t) => t.id === "지역 대표 사장님"));
  assert.ok(TITLES.some((t) => t.id === "전국구 사장님"));
  const s = createCleanState();
  assert.equal(shopRankSummary(s).id, "alley");
  assert.equal(shopRankSummary(s).next.id, "town");
  assert.deepEqual(evaluateShopRank(s), []);
  assert.equal(s.meta.shopRank.id, "alley");
});

test("shop rank: promotes one tier when all hotspot conditions met, with perk reward", () => {
  const s = createCleanState();
  s.unlockedZones = ZONES.slice(0, 3).map((z) => z.id);
  s.meta.stats.earned = 15_000;
  s.econ.history = history(7, { sat: 72 });
  s.friendships = { "town:minji": { hearts: 3 } };
  const pts0 = s.meta.perks.points;
  // 단골이 1명뿐이면 동네 명소(단골 2) 승급 없음 — 동네 가게까지만
  assert.deepEqual(evaluateShopRank(s).map((r) => r.id), ["town"]);
  assert.equal(s.meta.perks.points, pts0 + 1);
  const pts = s.meta.perks.points;
  const sum = shopRankSummary(s);
  assert.equal(sum.reqs.find((r) => r.id === "regulars").met, false);
  assert.ok(sum.progressPct < 100);

  // 친밀도 2는 단골로 치지 않는다, 3이 되면 단골
  s.friendships["town:mochi"] = { hearts: 2 };
  assert.deepEqual(evaluateShopRank(s), []);
  s.friendships["town:mochi"].hearts = 3;
  const up = evaluateShopRank(s);
  assert.deepEqual(up.map((r) => r.id), ["hotspot"]);
  assert.equal(s.meta.shopRank.id, "hotspot");
  assert.equal(s.meta.perks.points, pts + 1);
  assert.ok(s.events.some((e) => e.id === "ev-shoprank-hotspot"));
  assert.equal(shopRankBonus(s).spawnMult, 1.05);
  // 다시 평가해도 중복 보상 없음
  assert.deepEqual(evaluateShopRank(s), []);
  assert.equal(s.meta.perks.points, pts + 1);
});

test("shop rank: every tier needs earnings + rating + regulars (one number alone never promotes)", () => {
  for (const r of SHOP_RANKS.slice(1)) {
    const ids = r.reqs.map((q) => q.id);
    for (const need of ["earned", "sat", "regulars"]) assert.ok(ids.includes(need), `${r.id} ${need}`);
  }
  const s = createCleanState();
  s.meta.stats.earned = 1_000_000;
  s.econ.history = history(7, { sat: 99 });
  s.unlockedZones = ZONES.map((z) => z.id);
  s.meta.stats.rivalsBeaten = 9;
  assert.deepEqual(evaluateShopRank(s), [], "no regulars → no promotion");
});

test("shop rank: landmark needs a rival win, and never demotes", () => {
  const s = createCleanState();
  s.unlockedZones = ZONES.slice(0, 5).map((z) => z.id);
  s.econ.history = history(7, { sat: 85 });
  s.meta.stats.earned = 60_000;
  s.meta.unlocks.regulars = ["town:minji", "town:coco", "town:mochi"];
  s.meta.stats.rivalsBeaten = 0;
  assert.deepEqual(evaluateShopRank(s).map((r) => r.id), ["town", "hotspot"]);
  assert.equal(shopRankSummary(s).reqs.find((r) => r.id === "rivals").met, false);

  s.meta.stats.rivalsBeaten = 1;
  assert.deepEqual(evaluateShopRank(s).map((r) => r.id), ["landmark"]);
  assert.ok(s.meta.unlocks.titles.includes("지역 대표 사장님"));
  const sum = shopRankSummary(s);
  assert.equal(sum.maxed, false);
  assert.equal(sum.next.id, "national");
  // 승급 안내에 다음 등급 이름이 바로 붙는다 (해금 직후 목표 공백 금지)
  assert.match(s.events.find((e) => e.id === "ev-shoprank-landmark").text, /다음 「전국구」/);

  // 실적이 떨어져도 강등 없음
  s.econ.history = history(7, { net: -500, sat: 30 });
  assert.deepEqual(evaluateShopRank(s), []);
  assert.equal(s.meta.shopRank.id, "landmark");
});

test("shop rank: national mixes earnings, rating, regulars, zones and rival wins", () => {
  const s = createCleanState();
  s.unlockedZones = ZONES.map((z) => z.id);
  s.econ.history = history(7, { net: 900, sat: 88 });
  s.meta.stats.earned = 200_000;
  s.meta.stats.rivalsBeaten = 2;
  s.meta.unlocks.regulars = ["town:minji", "town:coco", "town:mochi"];
  s.friendships = { "town:minji": { hearts: 5 } }; // 이미 단골인 주민은 두 번 세지 않는다
  assert.deepEqual(evaluateShopRank(s).map((r) => r.id), ["town", "hotspot", "landmark"]);
  const sum = shopRankSummary(s);
  assert.equal(sum.next.id, "national");
  assert.deepEqual(sum.reqs.filter((r) => !r.met).map((r) => r.id), ["regulars"]);

  s.friendships["town:ruby"] = { hearts: 3 };
  s.friendships["town:yujin"] = { hearts: 4 };
  assert.deepEqual(evaluateShopRank(s).map((r) => r.id), ["national"]);
  assert.ok(s.meta.unlocks.titles.includes("전국구 사장님"));
  assert.equal(shopRankBonus(s).spawnMult, 1.15);
  assert.match(s.events.find((e) => e.id === "ev-shoprank-national").text, /최고 등급/);
  const top = shopRankSummary(s);
  assert.equal(top.maxed, true);
  assert.equal(top.next, null);
  assert.equal(top.progressPct, 100);
});

test("shop rank: old saves without meta.shopRank or with broken values are safe", () => {
  const s = createCleanState();
  delete s.meta.shopRank;
  assert.equal(shopRankSummary(s).id, "alley");
  s.meta.shopRank = { id: "nonsense" };
  assert.equal(ensureShopRank(s).id, "alley");
  s.meta.shopRank = { id: "hotspot" };
  assert.equal(ensureShopRank(s).id, "hotspot");
  assert.equal(typeof s.meta.shopRank.reached, "object");
  delete s.econ;
  assert.doesNotThrow(() => evaluateShopRank(s));
  assert.equal(shopRankBonus({}).spawnMult, 1);
});

// ── 공통 규칙 ────────────────────────────────────────────
test("agent C modules contain no emoji and no direct c.sat writes", () => {
  for (const f of ["public/tycoon-staffmgmt.mjs", "public/tycoon-events.mjs", "public/tycoon-achievements.mjs"]) {
    const src = readFileSync(new URL(f, root), "utf8");
    assert.equal(/\p{Extended_Pictographic}/u.test(src), false, f);
    assert.equal(/\bc\.sat\s*[+\-*/]?=(?!=)/.test(src), false, f);
  }
});
