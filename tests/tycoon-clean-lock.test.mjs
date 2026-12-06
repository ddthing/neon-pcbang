// 사용자 제보 12-07: 청소 곰돌이가 치우러 가는 자리에도 사장님 청소 아이콘이 떠 있음
import { test } from "node:test";
import assert from "node:assert/strict";
import { createCleanState, assignZoneClean, zoneCleanTarget, ZONES, activeZoneSeats } from "../public/tycoon-engine.mjs";
import { bubbleList } from "../public/tycoon-renderer.js";

function setup(dirtyIds) {
  const s = createCleanState();
  s.dayPhase = "open";
  s.staffHired.bear_cleaner = 1;
  for (const id of dirtyIds) s.seatStates[id] = { ...(s.seatStates[id] || {}), dirty: true, occupantId: null, need: null };
  return s;
}
const starter = ZONES.find((z) => z.id === "starter");

test("청소 곰돌이가 맡은 자리만 더러우면 말풍선은 '곰돌이 청소 중'(발바닥 아이콘·점선)으로 바뀌고 사장님 청소는 안내만", () => {
  const ids = activeZoneSeats(createCleanState(), starter).map((st) => st.id);
  const s = setup([ids[0]]);
  s.staffEntities = [{ id: "b1", type: "bear_cleaner", x: 0, y: 0, targetSeatId: ids[0] }];
  const bb = bubbleList(s, new Set(s.unlockedZones)).find((b) => b.kind === "clean");
  assert.ok(bb);
  assert.equal(bb.muted, true);
  assert.equal(bb.caption, "곰돌이 청소 중");
  assert.equal(bb.staff, "bear_cleaner");
  assert.equal(zoneCleanTarget(s, "starter"), null);
  assert.deepEqual(assignZoneClean(s, "starter"), { ok: false, reason: "staff", staff: "bear_cleaner" });
});

test("곰돌이가 안 맡은 자리가 남으면 그 자리 수만 세고 사장님이 그 자리로 간다", () => {
  const ids = activeZoneSeats(createCleanState(), starter).map((st) => st.id);
  const s = setup([ids[0], ids[1]]);
  s.staffEntities = [{ id: "b1", type: "bear_cleaner", x: 0, y: 0, targetSeatId: ids[0] }];
  const bb = bubbleList(s, new Set(s.unlockedZones)).find((b) => b.kind === "clean");
  assert.equal(bb.muted, false);
  assert.equal(bb.caption, "청소 1석");
  assert.equal(zoneCleanTarget(s, "starter").id, ids[1]);
});
