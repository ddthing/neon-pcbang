// 올해의 동네 PC방 시상식 (12-14 개선 계획 ②): 28일마다, 내 기록으로 부문별 메달, 골드 없음, 금상이면 다음 해 손님 조금 더.
import test from "node:test";
import assert from "node:assert/strict";
import { createCleanState, completeDay } from "../public/tycoon-engine.mjs";
import { AWARDS, AWARD_CATS, awardsDayClose, awardsSpawnMult, ensureAwards, medalFor, awardDayOfYear } from "../public/tycoon-awards.mjs";
import { migrateSave, serializeSave } from "../public/tycoon-save.mjs";

const day = (patch = {}) => ({ avgSat: 70, net: 100, guests: 20, lost: 1, inc: { pc: 300, snack: 100, floor2: 0 }, ...patch });

test("시상식은 28일째 마감 때 한 번, 그 전에는 기록만 쌓는다", () => {
  const s = createCleanState();
  for (let d = 1; d <= AWARDS.yearDays; d += 1) {
    s.day = d;
    const r = awardsDayClose(s, day(), { rivalShare: 0.6 });
    if (d < AWARDS.yearDays) assert.equal(r, null, `${d}일째는 아직`);
    else {
      assert.equal(r.year, 1);
      for (const cat of AWARD_CATS) assert.ok(cat in r.medals, cat);
      assert.equal(s.awards.year, 2, "다음 해로 넘어감");
      assert.equal(s.awards.cur.days, 0, "새 해 기록은 비움");
      assert.equal(s.awards.pending, r, "화면이 보여 줄 결과");
      assert.equal(s.awards.history.length, 1);
    }
  }
});

test("쉬는 날은 기록에 안 넣지만, 28일째가 쉬는 날이어도 시상식은 연다", () => {
  const s = createCleanState();
  for (let d = 1; d <= AWARDS.yearDays; d += 1) {
    s.day = d;
    const holiday = d % 7 === 0;
    const r = awardsDayClose(s, day(), { holiday });
    if (d === AWARDS.yearDays) {
      assert.ok(r, "28일째(일요일) 쉬어도 시상식");
      assert.equal(s.awards.history[0].values.sat, 70);
    }
  }
  assert.equal(s.awards.history.length, 1);
});

test("메달 문턱, 값이 없으면 부문 없음(null), 시나리오는 시상식 없음", () => {
  for (const cat of AWARD_CATS) {
    const [b, sv, g] = AWARDS.tiers[cat];
    assert.equal(medalFor(cat, g), 3); assert.equal(medalFor(cat, sv), 2); assert.equal(medalFor(cat, b), 1);
    assert.equal(medalFor(cat, b - (cat === "regulars" ? 1 : 0.001)), 0);
    assert.equal(medalFor(cat, null), null);
  }
  const s = createCleanState(); s.scenario = { id: "solo_week" }; s.day = 28;
  assert.equal(awardsDayClose(s, day()), null);
});

test("금상이 있으면 다음 해에만 손님 배율, 그다음 해에 금상이 없으면 꺼진다. 골드는 주지 않는다", () => {
  const s = createCleanState();
  const g0 = s.gold;
  const runYear = (sat) => { for (let i = 0; i < AWARDS.yearDays; i += 1) { s.day = (s.awards.year - 1) * AWARDS.yearDays + i + 1; awardsDayClose(s, day({ avgSat: sat })); } };
  assert.equal(awardsSpawnMult(s), 1);
  runYear(90);
  assert.equal(s.awards.history[0].medals.sat, 3);
  assert.equal(awardsSpawnMult(s), AWARDS.bonusSpawn, "2년차에 보너스");
  runYear(10);
  if (s.awards.history[1].golds === 0) assert.equal(awardsSpawnMult(s), 1, "금상 없는 해 다음엔 꺼짐");
  assert.equal(s.gold, g0, "골드 보상 없음");
});

test("엔진 하루 마감과 저장: 28일째 completeDay 가 결과를 돌려주고, 저장을 오가도 기록이 남는다", () => {
  const s = createCleanState();
  let last = null;
  for (let d = 1; d <= AWARDS.yearDays; d += 1) { s.gold = 100000; last = completeDay(s); } // 빈 가게라 돈을 채워 폐업을 막는다
  assert.ok(last.awards, "28일째 결과");
  assert.equal(awardDayOfYear(s), 1, "29일째 = 새 해 첫날");
  const back = migrateSave(JSON.parse(serializeSave(s))).state;
  assert.equal(back.awards.history.length, 1);
  assert.equal(back.awards.year, 2);
  // 망가진 값은 정리, 옛 저장(필드 없음)은 새로
  const raw = JSON.parse(serializeSave(s));
  delete raw.awards;
  assert.equal(migrateSave(raw).state.awards.year, 1);
  const broken = { awards: { year: "x", cur: null, history: "nope" } };
  ensureAwards(broken);
  assert.equal(broken.awards.year, 1);
  assert.deepEqual(broken.awards.history, []);
  assert.equal(broken.awards.cur.days, 0);
});
