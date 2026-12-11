import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCleanState, ZONES, serviceAllPlan, serviceAllZonePcs, zoneServiceCost } from "../public/tycoon-engine.mjs";
import { SCALING, wearRatio } from "../public/tycoon-scaling.mjs";

function worn() {
  const s = createCleanState();
  s.unlockedZones = ZONES.slice(0, 3).map((z) => z.id);
  s.pcWear = { [ZONES[0].id]: SCALING.wear.full * 0.6, [ZONES[1].id]: SCALING.wear.full * 0.3, [ZONES[2].id]: 0 };
  s.gold = 100_000;
  return s;
}

test("bulk service plan lists only zones that need service and sums their costs", () => {
  const s = worn();
  const plan = serviceAllPlan(s);
  assert.deepEqual(plan.zones.map((z) => z.id), [ZONES[0].id, ZONES[1].id]);
  assert.equal(plan.total, zoneServiceCost(s, ZONES[0].id) + zoneServiceCost(s, ZONES[1].id));
  // 잠긴 구역은 낡았어도 넣지 않는다
  s.pcWear[ZONES[4].id] = SCALING.wear.full;
  assert.equal(serviceAllPlan(s).zones.length, 2);
});

test("bulk service pays the total once and resets wear on every listed zone", () => {
  const s = worn();
  const { total } = serviceAllPlan(s);
  const r = serviceAllZonePcs(s);
  assert.deepEqual({ ok: r.ok, total: r.total, count: r.count }, { ok: true, total, count: 2 });
  assert.equal(s.gold, 100_000 - total);
  assert.equal(wearRatio(s, ZONES[0].id), 0);
  assert.equal(wearRatio(s, ZONES[1].id), 0);
  assert.equal(serviceAllZonePcs(s).reason, "fresh");
});

test("bulk service does nothing when gold is short of the total", () => {
  const s = worn();
  const { total } = serviceAllPlan(s);
  s.gold = total - 1;
  const r = serviceAllZonePcs(s);
  assert.equal(r.ok, false);
  assert.equal(r.reason, "gold");
  assert.equal(s.gold, total - 1);
  assert.ok(wearRatio(s, ZONES[0].id) > 0 && wearRatio(s, ZONES[1].id) > 0);
});

test("shop tab offers the bulk service button with a confirm step", () => {
  const src = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(src, /buildOther\.append\(zHead, zNote, \.\.\.upgradeAllRow\(\), \.\.\.serviceAllRow\(\), zGrid/);
  assert.match(src, /showNotice\("장비를 한 번에 정비할까요\?"/);
  assert.match(src, /goldShort\(btn, plan\.total\)/);
});
