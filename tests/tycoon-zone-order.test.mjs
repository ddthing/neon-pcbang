// 구역 해금 순서: 계산대에서 가까운 구역부터 열린다 (1인 부스가 첫 해금이던 때는 가장 먼 구석까지 왕복해야 했다)
import test from "node:test";
import assert from "node:assert/strict";
import { ZONES, createCleanState, zoneSeatSlots, getStateNavGrid, COUNTER_CHECKOUT_POINT } from "../public/tycoon-engine.mjs";
import { findPath } from "../public/tycoon-pathfind.mjs";

const walk = (grid, from, to) => {
  let d = 0, x = from.x, y = from.y;
  for (const q of findPath(grid, from.x, from.y, to.x, to.y)) { d += Math.hypot(q.x - x, q.y - y); x = q.x; y = q.y; }
  return d / 16;
};

test("zone unlocks get pricier in array order, and the first three go nearest-first from the counter", () => {
  const costs = ZONES.map((z) => z.cost);
  for (let i = 1; i < costs.length; i++) assert.ok(costs[i] > costs[i - 1], `${ZONES[i].id} costs more than ${ZONES[i - 1].id}`);

  const s = createCleanState();
  s.unlockedZones = ZONES.map((z) => z.id);
  const grid = getStateNavGrid(s);
  const avg = (z) => {
    const seats = zoneSeatSlots(z);
    return seats.reduce((a, st) => a + walk(grid, COUNTER_CHECKOUT_POINT, st), 0) / seats.length;
  };
  // 섬·VIP는 넓고 비싼 후반 구역이라 제외하고, 초반 세 구역은 가까운 순
  const early = ZONES.slice(1, 4).map((z) => ({ id: z.id, d: avg(z) }));
  for (let i = 1; i < early.length; i++) assert.ok(early[i].d >= early[i - 1].d, JSON.stringify(early));
  assert.equal(early[0].id, "guild");
  assert.ok(early[0].d < 20, `first unlock is close to the counter: ${early[0].d.toFixed(1)} tiles`);
});
