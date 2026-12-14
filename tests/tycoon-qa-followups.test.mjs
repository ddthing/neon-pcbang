import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import {
  assignBossTask, claimQuest, completeDay, computeDaySummary, createCleanState, getUnlockedSeats,
  resolveSeatAction, spawnCustomerAt, stepSimulation,
} from "../public/tycoon-engine.mjs";
import { triggerCrisisEvent } from "../public/tycoon-events.mjs";
import { listQuests, rollQuests } from "../public/tycoon-quests.mjs";
import { migrateSave, serializeSave } from "../public/tycoon-save.mjs";
import { RANKING_SQL } from "../lib/cafe-tycoon.mjs";

test("completed count quests are credited at closing, excluding manually claimed rewards", () => {
  const state = createCleanState();
  state.quests = [{ id: "b_clean5", claimed: false }, { id: "b_perfect4", claimed: false }];
  state.ledger.cleaned = 5;
  state.ledger.perfect = 4;
  assert.equal(claimQuest(state, "b_perfect4").ok, true);
  const preview = computeDaySummary(state);
  assert.equal(preview.questGold, 30);
  assert.equal(preview.inc.quest, 70);
  assert.equal(state.quests[0].claimed, false);
  const snapshot = migrateSave(JSON.parse(serializeSave(state))).state;
  assert.equal(completeDay(snapshot).summary.questGold, 30);
  assert.equal(snapshot.gold, preview.projectedGold);
  assert.equal(snapshot.econ.history[0].i[4], 70);
});

test("sales and loss targets use the previous day, persist, and share their claim and display rules", () => {
  const state = createCleanState();
  const yesterday = { inc: { pc: 180, snack: 146, quest: 100 }, guests: 18, lost: 12 };
  state.quests = [10, 11].flatMap((day) => rollQuests(5, day, yesterday)); // 실버는 5일째부터 (BALANCE.unlockDay)
  const sales = listQuests(state).find((q) => q.id === "s_rev1500");
  assert.equal(sales.goal, 380);
  assert.match(sales.title, /380G/);
  assert.equal(state.quests.find((q) => q.id === "s_lost2").maxLost, 9);
  state.ledger.inc.quest = 1500;
  assert.equal(claimQuest(state, sales.id).ok, false, "bonus gold is not sales");
  state.ledger.inc.pc = 380;
  const restored = migrateSave(JSON.parse(serializeSave(state))).state;
  assert.equal(listQuests(restored).find((q) => q.id === sales.id).goal, 380);
  assert.equal(claimQuest(restored, sales.id).ok, true);
});

test("a guest at the end of their session waits for the boss's accepted order", () => {
  const state = createCleanState();
  const seat = getUnlockedSeats(state)[0];
  const customer = spawnCustomerAt(state, seat);
  Object.assign(customer, { state: "sitting", elapsed: customer.stayDuration - 0.001, sat: 0 });
  Object.assign(state.seatStates[seat.id], { need: "order", recipeId: "cup_ramen" });
  const elapsed = customer.elapsed;
  assert.equal(assignBossTask(state, { kind: "cook_order", seatId: seat.id }).ok, true);
  stepSimulation(state, 0.1);
  assert.equal(customer.state, "sitting");
  assert.equal(customer.elapsed, elapsed);
  assert.equal(state.ledger.lost, 0);
  assert.equal(resolveSeatAction(state, seat.id, { cookQuality: "good" }).ok, true);
  assert.ok(state.ledger.inc.snack > 0);
  const sales = state.ledger.inc.snack;
  assert.equal(resolveSeatAction(state, seat.id, { byStaff: true }).ok, false);
  assert.equal(state.ledger.inc.snack, sales);
});

test("dirty seats block admission only until cleaning, and do not block the next day", () => {
  const state = createCleanState();
  const seats = getUnlockedSeats(state);
  for (const seat of seats) state.seatStates[seat.id] = { dirty: true };
  state.spawnCooldown = 0;
  stepSimulation(state, 0.1);
  assert.equal(state.ledger.guests, 0);
  assert.equal(state.ledger.lostBy.dirty, 1);
  assert.match(computeDaySummary(state).diagnostics[0], /입장 전.*1명/);
  resolveSeatAction(state, seats[0].id);
  state.spawnCooldown = 0;
  stepSimulation(state, 0.1);
  assert.equal(state.ledger.guests, 1);
  completeDay(state);
  assert.equal(state.ledger.lostBy.dirty, 0);
  assert.ok(Object.values(state.seatStates).every((s) => !s.dirty));
});

test("staff absence offers time to choose based on simulation time", () => {
  const state = createCleanState();
  assert.equal(triggerCrisisEvent(state, "absent_staff").ok, true);
  assert.equal(state.event.deadline - state.minutes, 210);
});

test("rankings keep distinct member stores without merging namesakes or letting spoofed storeId evict another shop", () => {
  const db = new DatabaseSync(":memory:");
  db.exec(`CREATE TABLE cafe_tycoon_saves (
    member_id TEXT PRIMARY KEY, state_json TEXT, updated_at INTEGER, shop_name TEXT, owner_name TEXT,
    avatar TEXT NOT NULL DEFAULT '000000', level INTEGER, reputation REAL, total_earned INTEGER, day INTEGER, season TEXT,
    save_version INTEGER NOT NULL DEFAULT 3, equipped_title TEXT NOT NULL DEFAULT ''
  )`);
  const insert = db.prepare("INSERT INTO cafe_tycoon_saves VALUES (?, ?, ?, '모퉁이', '사장님', '000000', ?, 3, ?, 3, 'spring', ?, '')");
  const state = createCleanState();
  const save = serializeSave(state);
  const spoofSave = JSON.stringify({ ...JSON.parse(save), version: 3 });
  insert.run("v2 shop", '{"version":2}', 99, 99, 9999, 2);
  insert.run("shop a", save, 1, 2, 500, 3);
  insert.run("spoofed same storeId", spoofSave, 10, 4, 600, 3);
  insert.run("different shop", serializeSave(createCleanState()), 2, 5, 800, 3);
  insert.run("legacy shop", '{"version":3}', 2, 7, 1000, 3);
  const ranked = db.prepare(RANKING_SQL).all();
  assert.deepEqual(ranked.map((row) => row.level), [7, 5, 4, 2]);
  assert.ok(ranked.some((row) => row.member_id === "shop a"), "spoofed storeId from another member never hides original shop");
  db.close();
});
