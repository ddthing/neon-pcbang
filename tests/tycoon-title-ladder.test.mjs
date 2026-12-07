import test from "node:test";
import assert from "node:assert/strict";
import { TITLE_LADDER, TITLES, titleDef, titleLadderProgress, evaluateTitleLadder, evaluateAchievements, grantSeasonAwards, ensureMeta, HIDDEN_TITLE_DESC } from "../public/tycoon-achievements.mjs";
import { createCleanState } from "../public/tycoon-engine.mjs";

test("칭호 사다리: 7계열 일반·희귀·전설이 모두 있고 TITLES 에 실린다", () => {
  const lines = new Set(TITLE_LADDER.map((t) => t.line));
  assert.equal(lines.size, 7);
  for (const line of ["money", "work", "guest", "rival", "survive", "pattern"]) {
    const tiers = new Set(TITLE_LADDER.filter((t) => t.line === line).map((t) => t.tier));
    for (const tier of ["normal", "rare", "legendary"]) assert.ok(tiers.has(tier), `${line} ${tier}`);
  }
  for (const t of TITLE_LADDER) assert.equal(titleDef(t.id).tier, t.tier, t.id);
  assert.equal(new Set(TITLES.map((t) => t.id)).size, TITLES.length, "칭호 id 중복 없음");
  const hidden = TITLE_LADDER.filter((t) => t.hidden);
  assert.deepEqual(hidden.map((t) => t.id), ["무대출의 왕", "진상 킬러"]);
  for (const t of hidden) assert.equal(titleDef(t.id).desc, HIDDEN_TITLE_DESC, "전설 2종 조건 비공개");
});

test("칭호 사다리: 조건을 채우면 칭호만 받고, 전설만 축하 연출", () => {
  const s = createCleanState();
  ensureMeta(s);
  const perks = s.meta.perks.points;
  s.econ.profitStreak = 3;
  s.meta.stats.earned = 500000;
  s.events = [];
  const fresh = evaluateTitleLadder(s).map((t) => t.id);
  assert.ok(fresh.includes("흑자 장인") && fresh.includes("동네 부자") && fresh.includes("백만장자 사장"));
  assert.equal(s.meta.perks.points, perks, "특성 포인트는 주지 않는다");
  const legend = s.events.filter((e) => e.legendTitle);
  assert.deepEqual(legend.map((e) => e.legendTitle), ["백만장자 사장"]);
  assert.equal(evaluateTitleLadder(s).length, 0, "두 번 주지 않는다");
  assert.deepEqual(titleLadderProgress(s, "동네 부자"), { cur: 30000, goal: 30000, done: true });
});

test("칭호 사다리: 진행도·retro 는 조용히, 시즌 입상·챔피언", () => {
  const s = createCleanState();
  ensureMeta(s);
  s.meta.stats.cleaned = 40;
  assert.deepEqual(titleLadderProgress(s, "청소부 사장"), { cur: 40, goal: 100, done: false });
  s.meta.stats.cleaned = 120;
  s.events = [];
  evaluateAchievements(s, { trigger: "retro" });
  assert.ok(s.meta.unlocks.titles.includes("청소부 사장"));
  assert.equal(s.events.filter((e) => String(e.id).startsWith("ev-title-")).length, 0);
  grantSeasonAwards(s, [{ season: "2026-11", rank: 1 }]);
  assert.ok(s.meta.unlocks.titles.includes("시즌 입상자") && s.meta.unlocks.titles.includes("시즌 챔피언"));
});

test("칭호 사다리: 베타 졸업생은 얼리 테스터만", () => {
  const s = createCleanState();
  ensureMeta(s);
  s.meta.stats.days = 40;
  evaluateTitleLadder(s, { quiet: true });
  assert.ok(!s.meta.unlocks.titles.includes("베타 졸업생"));
  s.meta.earlyTester = true;
  evaluateTitleLadder(s, { quiet: true });
  assert.ok(s.meta.unlocks.titles.includes("베타 졸업생"));
});
