// 컨텐츠 확장 축 5 — 요일 이벤트 · 주간 미션
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCleanState, completeDay, claimWeeklyQuest } from "../public/tycoon-engine.mjs";
import { calendarEffects, calendarAhead } from "../public/tycoon-events.mjs";
import {
  WEEKDAYS, WEEKLY_POOL, WEEKLY_REWARD, weekdayOf, weekIndexOf, rollWeekly, ensureWeekly, listWeekly, weeklyTier,
} from "../public/tycoon-weekly.mjs";

test("weekday events: day 1 is Monday, 7-day cycle, effects reach the calendar", () => {
  assert.equal(weekdayOf(1).id, "mon");
  assert.equal(weekdayOf(5).id, "fri");
  assert.equal(weekdayOf(8).id, "mon");
  assert.equal(weekIndexOf(7), 0);
  assert.equal(weekIndexOf(8), 1);
  const fri = calendarEffects({ day: 5, seasonIndex: 0 });
  assert.equal(fri.weekday, "fri");
  assert.ok(fri.crowdMult.owl >= 1.25);
  assert.equal(calendarAhead({ day: 1, seasonIndex: 0 }, 7).map((d) => d.weekday.short).join(""), "월화수목금토일");
});

test("weekday events: only shift crowd mix and menu taste, never visitor volume (balance stays put)", () => {
  for (const w of WEEKDAYS) {
    for (const k of Object.keys(w.fx)) assert.ok(["crowdMult", "drinkMult", "noodleMult"].includes(k), `${w.id}.${k}`);
    for (const m of Object.values(w.fx.crowdMult || {})) assert.ok(m >= 0.8 && m <= 1.3);
    assert.ok(w.title && w.desc);
  }
  // 한 주 평균으로 어느 손님층도 크게 늘거나 줄지 않는다
  for (const crowd of ["student", "univ", "worker", "owl"]) {
    const avg = WEEKDAYS.reduce((a, w) => a + (w.fx.crowdMult?.[crowd] ?? 1), 0) / 7;
    assert.ok(avg > 0.95 && avg < 1.06, `${crowd} ${avg}`);
  }
});

test("weekly missions: 3 distinct missions per week, same week → same picks, tiered goals", () => {
  const a = rollWeekly(1, 0);
  assert.equal(a.length, 3);
  assert.equal(new Set(a.map((q) => q.id)).size, 3);
  assert.deepEqual(rollWeekly(1, 0), a);
  assert.notDeepEqual(rollWeekly(1, 1).map((q) => q.id), a.map((q) => q.id));
  const hi = rollWeekly(12, 0);
  assert.equal(weeklyTier(12), 2);
  for (const q of hi) assert.equal(q.goal, WEEKLY_POOL.find((d) => d.id === q.id).goals[2]);
  // 주마다 모든 미션이 언젠가 나온다
  const seen = new Set();
  for (let w = 0; w < 7; w++) for (const q of rollWeekly(1, w)) seen.add(q.id);
  assert.equal(seen.size, WEEKLY_POOL.length);
});

test("weekly missions: progress = this week's closed days + today's ledger; claim pays once", () => {
  const s = createCleanState();
  s.level = 1;
  const w = ensureWeekly(s);
  w.quests = [{ id: "w_serve", goal: 10, tier: 0, claimed: false }];
  w.counts.served = 6;
  s.ledger.served = 3;
  assert.equal(listWeekly(s).quests[0].progress, 9);
  assert.equal(claimWeeklyQuest(s, "w_serve").ok, false);
  s.ledger.served = 4;
  assert.equal(listWeekly(s).quests[0].ready, true);
  const gold = s.gold;
  const r = claimWeeklyQuest(s, "w_serve");
  assert.ok(r.ok);
  assert.equal(s.gold, gold + WEEKLY_REWARD.gold[0]);
  assert.equal(claimWeeklyQuest(s, "w_serve").ok, false);
});

test("weekly missions: day close adds the ledger; a new week pays finished-but-unclaimed and re-rolls", () => {
  const s = createCleanState();
  s.day = 7; // 일요일 → 마감하면 다음 주 월요일
  s.gold = 5000;
  const w = ensureWeekly(s);
  w.quests = [{ id: "w_serve", goal: 5, tier: 0, claimed: false }, { id: "w_clean", goal: 999, tier: 0, claimed: false }];
  s.ledger.served = 5;
  const res = completeDay(s);
  assert.equal(res.weekRolled, true);
  assert.equal(res.weeklyPaid.length, 1);
  assert.equal(res.weeklyPaid[0].gold, WEEKLY_REWARD.gold[0]);
  assert.equal(s.weekly.week, 1);
  assert.deepEqual(s.weekly.counts, {});
  // 주 중간 마감은 합계만 쌓는다
  s.ledger.served = 2;
  const mid = completeDay(s);
  assert.equal(mid.weekRolled, false);
  assert.equal(s.weekly.counts.served, 2);
});

test("weekly missions: broken or missing save data is rebuilt", () => {
  const s = createCleanState();
  s.weekly = { week: "x", quests: [{ id: "nope" }] };
  assert.equal(ensureWeekly(s).quests.length, 3);
});

test("quest panel lists weekly missions; briefing shows the weekday", () => {
  const src = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(src, /이번 주 미션 \(\$\{weekly\.daysLeft\}일 남음\)/);
  assert.match(src, /claimWeeklyQuest\(state, q\.id\)/);
  assert.match(src, /labeledRow\(`\$\{todayWd\.short\}요일`, \[whyChip\(todayWd\.title, "is-key"\), ...fxChips\(todayWd\.fx\)\]\)/);
});
