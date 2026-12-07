import test from "node:test";
import assert from "node:assert/strict";
import { createCleanState, serviceZonePcs, zoneServiceCost, upgradeZonePcs } from "../public/tycoon-engine.mjs";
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
  for (let i = 0; i < 200; i++) addWear(s, "starter");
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
