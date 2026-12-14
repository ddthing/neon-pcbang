import test from "node:test";
import assert from "node:assert/strict";
import {
  ZONES, claimQuest, computeDaySummary, createCleanState, getSeatDef, unlockZone, upgradeZonePcs,
} from "../public/tycoon-engine.mjs";
import { QUEST_POOL, judgeCloseQuests, listQuests, questDef, recordQuestActivity, rollQuests } from "../public/tycoon-quests.mjs";
import { MID_TERM_MILESTONES, nextMilestoneGoal, skipGuide, startGuide } from "../public/tycoon-guide.mjs";
import {
  SAT_REASONS, SUDDEN_TREND, activeTrendShift, isHotGame, marketOvernight,
  resolveRegularRequest, rollRegularRequest, triggerSuddenTrendShift, trendWeight,
} from "../public/tycoon-market.mjs";
import { NOISE_ESCALATION, computeNoise, noiseEscalation } from "../public/tycoon-noise.mjs";
import { migrateSave, serializeSave } from "../public/tycoon-save.mjs";

const withRandom = (...values) => () => values.shift() ?? 0;
const questStates = (...ids) => ids.map((id) => ({ id, claimed: false }));
const restore = (state) => migrateSave(JSON.parse(serializeSave(state))).state;

test("quest rolls are deterministic, retain each tier's IDs, and pick core + one rotating branch every day", () => {
  for (const [level, prefix, tier] of [[1, "b_", 0], [5, "s_", 1], [10, "g_", 2]]) {
    const seen = new Set();
    for (let day = 7; day <= 36; day += 1) { // 실버·골드는 5·7일째부터 (BALANCE.unlockDay)
      const picked = rollQuests(level, day, null, { night: true });
      assert.deepEqual(rollQuests(level, day, null, { night: true }), picked);
      assert.ok(!rollQuests(level, day).some(({ id }) => questDef(id).requires === "night"), "심야 미해금이면 심야 미션 없음");
      assert.equal(picked.length, 2, "하루 2개: 기본 1 + 갈래 1 (12-14 개선 계획 ③)");
      assert.equal(questDef(picked[0].id).branch, "core");
      assert.notEqual(questDef(picked[1].id).branch, "core");
      for (const { id } of picked) {
        assert.ok(id.startsWith(prefix));
        seen.add(id);
      }
    }
    assert.deepEqual(seen, new Set(QUEST_POOL.filter((quest) => quest.tier === tier).map(({ id }) => id)));
  }
});

test("only qualifying times, crowds, recipes and games advance scoped quests", () => {
  const state = createCleanState();
  state.quests = questStates("b_lunch_serve", "b_student_serve", "s_worker_serve", "s_owl_serve", "s_trend_menu", "b_hot_game");
  assert.ok(listQuests(state).every(({ progress }) => progress === 0), "old ledgers have no activity counters");
  state.market.trend = { week: 0, hot: "aos", rising: "kart", cold: "study" };
  state.snack.trends = { day: state.day, up: ["iced_tea"], down: ["cup_ramen"] };
  const recordServe = (crowd, recipeId, minutes) =>
    recordQuestActivity(state, "serve", { customer: { crowd }, recipeId, minutes });
  recordServe("student", "jjagyechi", 12 * 60 - 1);
  recordServe("student", "cup_ramen", 12 * 60);
  recordServe("worker", "cup_ramen", 13 * 60);
  recordServe("worker", "iced_tea", 14 * 60);
  recordServe("owl", "cup_ramen", 19 * 60 - 1);
  recordServe("owl", "iced_tea", 19 * 60);
  recordQuestActivity(state, "guest", { customer: { game: "aos" } });
  recordQuestActivity(state, "guest", { customer: { game: "kart" } });
  state.day += 1;
  recordServe("univ", "iced_tea", 14 * 60);
  const loaded = restore(state);
  const progress = Object.fromEntries(listQuests(loaded).map((quest) => [quest.id, quest.progress]));
  assert.deepEqual(progress, {
    b_lunch_serve: 2, b_student_serve: 1, s_worker_serve: 1,
    s_owl_serve: 1, s_trend_menu: 2, b_hot_game: 1,
  });
  assert.equal(claimQuest(loaded, "b_lunch_serve").ok, true);
  assert.equal(claimQuest(loaded, "b_lunch_serve").ok, false);
  assert.equal(judgeCloseQuests(loaded, {}).length, 0);
});

test("a time-slot close quest requires attendance and only counts losses in that window", () => {
  const state = createCleanState();
  state.quests = questStates("s_lunch_no_loss");
  assert.equal(computeDaySummary(state).quests[0].ok, false);
  for (let i = 0; i < 3; i += 1) recordQuestActivity(state, "guest", { minutes: 13 * 60 });
  recordQuestActivity(state, "lost", { minutes: 14 * 60 });
  assert.equal(computeDaySummary(state).quests[0].ok, true);
  recordQuestActivity(state, "lost", { minutes: 14 * 60 - 1 });
  assert.equal(computeDaySummary(state).quests[0].ok, false);
});

test("mid-term guidance advances immediately after onboarding, opening a zone, and upgrading a PC", () => {
  const state = createCleanState();
  startGuide(state);
  skipGuide(state);
  const first = nextMilestoneGoal(state);
  assert.equal(first.id, MID_TERM_MILESTONES[0].id);
  assert.equal(first.actionTarget, "build");
  assert.match(first.title, /길드/);
  assert.ok(first.progressPct >= 0 && first.progressPct < 100);
  state.gold = 3000;
  assert.equal(nextMilestoneGoal(state).progressPct, 100, "affording a room does not skip the purchase");
  state.gold = 20_000; // 정산 몫까지 넉넉히 (12-09 buyGuard)
  assert.equal(unlockZone(state, "guild").ok, true);
  assert.equal(nextMilestoneGoal(state).id, "pc_tier_2");
  assert.equal(upgradeZonePcs(state, "starter").ok, true);
  assert.equal(nextMilestoneGoal(state).id, "first_staff");
  state.staffHired.cat_server = 1;
  assert.equal(nextMilestoneGoal(state).id, "third_zone");
  assert.equal(unlockZone(state, "couple").ok, true);
  assert.equal(nextMilestoneGoal(state).id, "floor2_level");
  state.level = 5;
  const waitDay = nextMilestoneGoal(state); // 12-14 해금 일정: 레벨이 닿아도 9일째 전에는 날짜가 목표
  assert.equal(waitDay.id, "floor2_level");
  assert.equal(waitDay.title, "9일째까지 영업하기");
  state.day = 9;
  assert.equal(nextMilestoneGoal(state).id, "floor2_open");
  assert.ok(nextMilestoneGoal({}).title, "legacy saves can get a next goal");
});

test("advanced shops get rival, rank, or recurring operating goals without mutating state", () => {
  const state = createCleanState();
  state.guide = { finished: true };
  state.unlockedZones = ZONES.map(({ id }) => id);
  state.zonePcTier.starter = 3;
  state.staffHired.cat_server = 1;
  state.floors[2].unlocked = true;
  state.rival = { status: "open", pressure: 3, defeated: 0 };
  state.meta.shopRank = { id: "hotspot" };
  assert.equal(nextMilestoneGoal(state).id, "rival_defense");
  assert.equal(nextMilestoneGoal(state).progressPct, 50);
  state.rival.defeated = 1;
  assert.equal(nextMilestoneGoal(state).id, "shop_rank");
  state.meta.shopRank.id = "landmark";
  assert.equal(nextMilestoneGoal(state).title, "전국구로 승급하기");
  state.meta.shopRank.id = "national";
  const before = structuredClone(state);
  assert.equal(nextMilestoneGoal(state).id, "operating_week");
  assert.deepEqual(state, before);
});

test("regular requests check available zones and menu orders and adjust satisfaction only once", () => {
  const state = createCleanState();
  state.unlockedZones.push("guild");
  const guest = { regular: true, game: "aos", sat: 97 };
  assert.equal(rollRegularRequest(state, { sat: 60 }, withRandom(0)), null);
  const skipped = { regular: true, sat: 60 };
  assert.equal(rollRegularRequest(state, skipped, withRandom(0.99)), null);
  assert.equal(rollRegularRequest(state, skipped, withRandom(0)), null);
  const zoneRequest = rollRegularRequest(state, guest, withRandom(0, 0, 0.9));
  assert.equal(zoneRequest.zoneId, "guild");
  assert.equal(rollRegularRequest(state, guest, withRandom(0.9)), zoneRequest);
  assert.equal(resolveRegularRequest(state, guest, getSeatDef("gd-0")).fulfilled, true);
  assert.equal(guest.sat, 100);
  assert.equal(state.ledger.satWhy.regularRequest, 3, "the ledger records the actual clamped change");
  assert.equal(resolveRegularRequest(state, guest, null, false), null);
  assert.equal(state.ledger.satWhy.regularRequest, 3);

  const diner = { regular: true, sat: 70 };
  const menu = rollRegularRequest(state, diner, withRandom(0, 0.5, 0.9));
  assert.equal(menu.id, "menu");
  assert.ok(state.recipes[menu.recipeId] > 0);
  assert.equal(resolveRegularRequest(state, diner, getSeatDef("st-0")), null, "seating does not resolve a meal request");
  assert.equal(resolveRegularRequest(state, diner, getSeatDef("st-0"), { recipeId: menu.recipeId }).fulfilled, true);
  assert.equal(diner.sat, 78);

  const quiet = { regular: true, sat: 70 };
  assert.equal(rollRegularRequest(state, quiet, withRandom(0, 0.99)).id, "quiet");
  assert.equal(resolveRegularRequest(state, quiet, null, false).fulfilled, false);
  assert.equal(quiet.why.regularRequest, -5);
  const calm = { regular: true, sat: 70 };
  rollRegularRequest(state, calm, withRandom(0, 0.99));
  assert.equal(resolveRegularRequest(state, calm, getSeatDef("st-0")).fulfilled, true);
  assert.equal(calm.why.regularRequest, 7);
  assert.ok(SAT_REASONS.price && SAT_REASONS.regularRequest && SAT_REASONS.noiseComplaint);
});

test("a midweek boom can be attempted once per day and lasts only one day per week", () => {
  const state = createCleanState();
  state.market.trend = { week: 0, hot: "aos", rising: "mmo", cold: "kart", release: null };
  state.day = 3;
  assert.equal(triggerSuddenTrendShift(state, withRandom(0)), null);
  state.day = 4;
  assert.equal(triggerSuddenTrendShift(state, withRandom(0.99)), null);
  assert.equal(triggerSuddenTrendShift(state, withRandom(0)), null);
  state.day = 5;
  const shift = triggerSuddenTrendShift(state, withRandom(0, 0));
  assert.notEqual(shift.game, "aos");
  assert.equal(activeTrendShift(state), shift);
  assert.equal(trendWeight(state, shift.game), SUDDEN_TREND.weight);
  assert.equal(isHotGame(state, shift.game), true);
  assert.equal(state.market.trend.hot, "aos");
  assert.deepEqual(activeTrendShift(restore(state)), shift);
  state.day = 6;
  assert.equal(activeTrendShift(state), null);
  assert.equal(marketOvernight(state).trendShiftEnded, true);
  assert.equal(state.market.trend.hot, "aos");
  assert.equal(triggerSuddenTrendShift(state, withRandom(0)), null);
  state.day = 8;
  marketOvernight(state, withRandom(0, 0));
  assert.equal(state.market.trend.hot, "mmo", "the weekly rising game is still promoted");
  state.day = 11;
  assert.ok(triggerSuddenTrendShift(state, withRandom(0, 0)));
});

test("noise complaints escalate after continuous exposure, reach seated guests once, and reset", () => {
  const state = createCleanState();
  state.unlockedZones = ["starter", "guild", "solo"];
  const guild = ZONES.find(({ id }) => id === "guild");
  const sourceGuests = guild.seats.map((seat, i) => ({ id: `guild-${i}`, seatId: seat.id, state: "sitting", game: "aos", sat: 80 }));
  const affected = { id: "quiet", seatId: "so-0", state: "sitting", game: "study", sat: 80 };
  const bystander = { id: "walking", seatId: "so-1", state: "entering", sat: 80 };
  state.customers = [...sourceGuests, affected, bystander];
  const noise = computeNoise(state);
  assert.ok(noise.solo.excess > 0 && noise.solo.sources.some(({ from }) => from === "guild"));
  const requester = { regular: true, sat: 70 };
  rollRegularRequest(state, requester, withRandom(0, 0.99));
  assert.equal(resolveRegularRequest(state, requester, getSeatDef("so-0")).fulfilled, false);

  const advance = (gameMin) => noiseEscalation(state, { gameMin, noise, apply: true });
  assert.equal(advance(NOISE_ESCALATION.warningMinutes - 1).warningLevel, 0);
  assert.equal(advance(1).zones.solo.warningLevel, 1);
  const complaint = advance(NOISE_ESCALATION.complaintMinutes - NOISE_ESCALATION.warningMinutes);
  assert.equal(complaint.zones.solo.warningLevel, 2);
  assert.deepEqual(new Set(complaint.targets.map(({ customerId }) => customerId)), new Set(["quiet", ...sourceGuests.map(({ id }) => id)]));
  assert.equal(affected.sat, 80 + NOISE_ESCALATION.complaintSat);
  assert.equal(bystander.sat, 80);
  assert.equal(state.ledger.satWhy.noiseComplaint, (1 + sourceGuests.length) * NOISE_ESCALATION.complaintSat);
  assert.deepEqual(advance(1).targets, []);
  assert.equal(noiseEscalation(state, { noise: { solo: { excess: 0 } } }).warningLevel, 0);
  assert.equal(advance(NOISE_ESCALATION.warningMinutes).warningLevel, 1);
  state.day += 1;
  assert.equal(advance(1).warningLevel, 0);
});
