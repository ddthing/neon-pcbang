import test from "node:test";
import assert from "node:assert/strict";
import { createCleanState, serviceZonePcs, zoneServiceCost, upgradeZonePcs} from "../public/tycoon-engine.mjs";
import { rollDailyEvent, triggerCrisisEvent } from "../public/tycoon-events.mjs";
import { runLong } from "../scripts/sim-balance.mjs";
import { computeFixedCosts } from "../public/tycoon-economy.mjs";
import { SCALING, rankTierOf, addWear, wearRatio, wearBluescreenMult, isFreshGear, rankFeeMult, scalingSummary } from "../public/tycoon-scaling.mjs";
import { rivalAttraction, ensureRival } from "../public/tycoon-rival.mjs";
import { serializeSave, migrateSave } from "../public/tycoon-save.mjs";

const atRank = (id) => { const s = createCleanState(); s.day = 40; s.econ.openDay = 1; s.meta.shopRank = { id, reached: { [id]: 1 } }; return s; };

test("골목 가게(0단계)는 스케일링 압박이 없다", () => {
  const s = atRank("alley");
  assert.equal(rankTierOf(s), 0);
  addWear(s, "starter");
  assert.equal(wearRatio(s, "starter"), 0);
  assert.equal(rankFeeMult(s), 1);
  assert.equal(isFreshGear(s, "starter"), false);
  assert.equal(scalingSummary(s).wears, false);
});

test("등급이 오르면 임대료·경쟁점 매력·요금이 함께 오른다", () => {
  const low = atRank("alley"), high = atRank("national");
  assert.ok(computeFixedCosts(high).rent > computeFixedCosts(low).rent);
  assert.equal(rankFeeMult(high), SCALING.feeMult[4]);
  for (const s of [low, high]) { ensureRival(s); Object.assign(s.rival, { status: "open", rep: 3, price: 1, tier: 1 }); }
  assert.ok(rivalAttraction(high) > rivalAttraction(low));
});

test("장비는 쓸수록 낡아 고장이 잦아지고, 정비하면 새것이 된다 (정비비는 장부에)", () => {
  const s = atRank("hotspot");
  for (let i = 0; i < 400; i++) addWear(s, "starter");
  assert.equal(wearRatio(s, "starter"), 1);
  assert.equal(wearBluescreenMult(s, "starter"), SCALING.wear.bsMaxMult);
  s.gold = 5000;
  const cost = zoneServiceCost(s, "starter");
  assert.ok(cost > 0);
  const r = serviceZonePcs(s, "starter");
  assert.equal(r.ok, true);
  assert.equal(s.gold, 5000 - cost);
  assert.equal(wearRatio(s, "starter"), 0);
  assert.equal(isFreshGear(s, "starter"), true);
  assert.equal(serviceZonePcs(s, "starter").reason, "fresh");
  // PC 업그레이드도 새 장비
  for (let i = 0; i < 100; i++) addWear(s, "starter");
  s.gold = 99999;
  upgradeZonePcs(s, "starter");
  assert.equal(wearRatio(s, "starter"), 0);
});

test("노후도는 저장·불러오기 뒤에도 남는다", () => {
  const s = atRank("hotspot");
  for (let i = 0; i < 30; i++) addWear(s, "starter");
  const back = migrateSave(JSON.parse(serializeSave(s))).state;
  assert.equal(wearRatio(back, "starter"), wearRatio(s, "starter"));
});

// ── 12-07 뮤즈 재검수(명소 구간) 반영 ─────────────────────
test("회선 장애·정전은 한 번 겪으면 사흘은 다시 오지 않는다", () => {
  const s = atRank("hotspot");
  s.day = 10;
  let hit = null;
  for (let r = 0; r < 1 && hit == null; r += 0.005) { rollDailyEvent(s, () => r); if (s.event?.id === "blackout") hit = r; else s.eventsMeta.lastPowerDay = 0; }
  assert.notEqual(hit, null);
  for (const day of [11, 12, 13]) {
    s.day = day;
    rollDailyEvent(s, () => hit);
    assert.ok(!["blackout", "outage"].includes(s.event?.id), `day ${day}`);
  }
  s.day = 14;
  rollDailyEvent(s, () => hit);
  assert.equal(s.event?.id, "blackout");
});

test("강제로 낸 정전도 3일 쉼을 시작한다 (뮤즈 12-07: 24일차 정전 → 27일차 재발)", () => {
  const s = atRank("hotspot");
  s.day = 24;
  s.eventsMeta.lastPowerDay = 0;
  assert.equal(triggerCrisisEvent(s, "blackout").ok, true);
  assert.equal(s.eventsMeta.lastPowerDay, 24);
  for (const day of [25, 26, 27]) {
    s.day = day;
    for (let r = 0; r < 1; r += 0.01) {
      rollDailyEvent(s, () => r);
      assert.ok(!["blackout", "outage"].includes(s.event?.id), `day ${day} r ${r}`);
    }
  }
});

test("보통 플레이(75% 대응 + 알바)도 동네 명소에서 문 닫지 않고 흑자를 낸다", () => {
  for (const seed of [3, 41]) { // 임대료 ×1.5 때 명소 승급 뒤 폐업하던 시드
    const { rows } = runLong({ days: 45, seed, play: "mid" });
    assert.ok(!rows.some((r) => r.day === "폐업"), `seed ${seed} 폐업`);
    const hot = rows.filter((r) => r.dayRank === "hotspot");
    assert.ok(hot.length >= 5, `seed ${seed} 명소 ${hot.length}일`);
    const op = hot.reduce((a, r) => a + r.net + (r.exp.event > 1000 ? r.exp.event : 0), 0) / hot.length;
    assert.ok(op >= 250, `seed ${seed} 명소 영업 이익 ${Math.round(op)}G/일`);
  }
});

test("후반 빠듯함 완화 (12-07): 임대료 1.2/1.3배, 경쟁점 매력 1.03/1.05배, 이기고 있는 경쟁점은 평판이 더 오르지 않는다", async () => {
  const { SCALING } = await import("../public/tycoon-scaling.mjs");
  const { RIVAL } = await import("../public/tycoon-rival.mjs");
  assert.deepEqual(SCALING.rentMult, [1, 1, 1.1, 1.2, 1.3]);
  assert.deepEqual(SCALING.rivalMult, [1, 1, 1.0, 1.03, 1.05]);
  assert.equal(RIVAL.repGrowsWhenBehindOnly, true);
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../public/tycoon-rival.mjs", import.meta.url), "utf8");
  assert.match(src, /if \(!RIVAL\.repGrowsWhenBehindOnly \|\| share >= RIVAL\.parShare\) r\.rep = /);
});
