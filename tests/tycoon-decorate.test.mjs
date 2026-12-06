import test from "node:test";
import assert from "node:assert/strict";
import {
  ZONES, canPlaceFurniture, createCleanState, furniturePlacementIssue, getStateNavGrid, moveFurniture, placeFurniture, removeFurniture,
} from "../public/tycoon-engine.mjs";
import { isWalkablePixel } from "../public/tycoon-pathfind.mjs";
import { computeNoise } from "../public/tycoon-noise.mjs";
import { normalizeV3, serializeSave } from "../public/tycoon-save.mjs";

function shop() {
  const state = createCleanState();
  state.gold = 1000;
  state.placedFurniture = [];
  state.unlockedZones = ZONES.map((z) => z.id);
  return state;
}

test("rotating a solid 1×2 part in place replaces the cached walkable cells and keeps its UID", () => {
  const state = shop();
  // 솔로존 아래 2칸 통로 (12-06 배치: 좌석 앞 칸은 늘 열려 있으므로 좌석에서 떨어진 칸을 쓴다)
  const { entry } = placeFurniture(state, "floor_lamp", 2, 20);
  const open = (grid, tx, ty) => isWalkablePixel(grid, tx * 16 + 8, ty * 16 + 8);
  const old = getStateNavGrid(state);
  assert.equal(open(old, 2, 21), false);
  assert.equal(open(old, 3, 20), true);
  assert.equal(moveFurniture(state, entry.uid, 2, 20, 1).ok, true);
  assert.equal(state.placedFurniture[0], entry);
  const next = getStateNavGrid(state);
  assert.notEqual(next, old);
  assert.equal(open(next, 2, 21), true);
  assert.equal(open(next, 3, 20), false);
  assert.equal(canPlaceFurniture(state, "floor_lamp", 3, 20), false);
  assert.equal(moveFurniture(state, entry.uid, 0, 0, 2).ok, false);
  assert.equal(entry.rot, 1);
  assert.equal(state.gold, 910);
});

test("a rotated partition changes sound absorption while remaining walkable", () => {
  const state = shop();
  state.customers = ZONES.flatMap((z) => z.seats.map((s) => ({ seatId: s.id, state: "sitting" })));
  const before = getStateNavGrid(state);
  const { entry } = placeFurniture(state, "partition", 5, 11);
  const noise = computeNoise(state).solo.felt;
  assert.equal(moveFurniture(state, entry.uid, 5, 11, 1).ok, true);
  assert.ok(computeNoise(state).solo.felt < noise);
  assert.deepEqual(getStateNavGrid(state).cells, before.cells);
});

test("rotated furniture and actual payment survive a save, and selling a coupon purchase refunds zero", () => {
  const state = shop();
  state.meta.coupons = 1;
  const free = placeFurniture(state, "floor_lamp", 2, 18, { rot: 1 });
  assert.equal(free.coupon, true);
  const stored = normalizeV3(JSON.parse(serializeSave(state)));
  assert.equal(stored.placedFurniture[0].rot, 1);
  assert.equal(removeFurniture(stored, free.entry.uid).refund, 0);
  assert.equal(stored.gold, 1000);
  const paid = placeFurniture(stored, "floor_lamp", 2, 18);
  assert.equal(removeFurniture(stored, paid.entry.uid).refund, 54);
  const legacy = normalizeV3({ unlockedZones: ["starter", "solo"], placedFurniture: [{ uid: "old", itemId: "floor_lamp", tx: 2, ty: 18 }] });
  assert.equal(legacy.placedFurniture[0].rot, 0);
  assert.equal(removeFurniture(legacy, "old").refund, 54);
});

test("locked zone and footprint overlap block purchases and moves; legacy refund happens once", () => {
  const state = createCleanState();
  state.gold = 300;
  assert.equal(furniturePlacementIssue(state, "paw_trail", 17, 17), "locked-zone");
  assert.equal(furniturePlacementIssue(state, "floor_lamp", 25, 11, { rot: 1 }), "locked-zone");
  assert.equal(placeFurniture(state, "paw_trail", 17, 17).ok, false);
  assert.equal(moveFurniture(state, "init-1", 17, 17).ok, false);
  assert.equal(state.gold, 300);
  state.placedFurniture.push(
    { uid: "paid", itemId: "paw_trail", tx: 17, ty: 17, paidGold: 40 },
    { uid: "coupon", itemId: "paw_trail", tx: 18, ty: 17, paidGold: 0 },
  );
  const recovered = normalizeV3(state);
  assert.equal(recovered.placedFurniture.length, 2);
  assert.equal(recovered.gold, 340);
  assert.equal(normalizeV3(JSON.parse(serializeSave(recovered))).gold, 340);
});
