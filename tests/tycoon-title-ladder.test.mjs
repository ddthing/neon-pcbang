import test from "node:test";
import assert from "node:assert/strict";
import { TITLE_LADDER, TITLES, titleDef, titleLadderProgress, evaluateTitleLadder, evaluateAchievements, grantSeasonAwards, grantBetaGraduate, ensureMeta, HIDDEN_TITLE_DESC, titleCondition } from "../public/tycoon-achievements.mjs";
import { createCleanState, resolveSeatAction, getUnlockedSeats, restoreBlackout, TOWN_CHARACTERS } from "../public/tycoon-engine.mjs";
import { triggerCrisisEvent, chooseEvent } from "../public/tycoon-events.mjs";
import { serializeSave, migrateSave } from "../public/tycoon-save.mjs";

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

// 노션 「칭호 사다리 확장 (E-6 보강)」 수치 대조표의 확정안 (2026-12-07 사용자 확정)
// 같은 날 사용자 추가 결정: 동네 명물 30 → 14(주민 전원, 30명은 주민이 14명뿐이라 불가), 풀하우스 만석 5일 → 1일
test("칭호 사다리: 동네 명물 목표는 동네 주민 수와 같다 (달성 가능)", () => {
  assert.equal(TITLE_LADDER.find((t) => t.id === "동네 명물").goal, TOWN_CHARACTERS.length);
});

// 12-09 사용자 확정: 야행성 사장 3 → 10일, 단골 제조기(단골 5명) 신설
test("칭호 사다리: 26종 목표 수치가 확정안과 같다", () => {
  const goals = Object.fromEntries(TITLE_LADDER.map((t) => [t.id, t.goal]));
  assert.deepEqual(goals, {
    "흑자 장인": 7, "동네 부자": 50000, // 12-18 사용자 결정: 10만 → 5만 (길모퉁이 재벌과 겹침)
    "백만장자 사장": 1000000,
    "청소부 사장": 100, "서빙왕": 1000, "청소왕": 500, "라면 장인": 5000,
    "풀하우스": 1, "단골 제조기": 5, "단골 부자": 10, "동네 명물": 14,
    "옆집 울리기": 1, "상권 깡패": 10, "상권 제패자": 30,
    "무사고 사장": 7, "존버 사장": 1, "불사조": 1,
    "야행성 사장": 10, "밤샘 장인": 50, "정전 극복자": 5, "무대출의 왕": 1, "성실 납세자": 6, "진상 킬러": 30,
    "시즌 입상자": 1, "시즌 챔피언": 1, "개업 공신": 1,
  });
});

test("칭호 사다리: 조건을 채우면 칭호만 받고, 전설만 축하 연출", () => {
  const s = createCleanState();
  ensureMeta(s);
  const perks = s.meta.perks.points;
  s.econ.profitStreak = 6;
  s.meta.stats.earned = 1000000;
  s.events = [];
  let fresh = evaluateTitleLadder(s).map((t) => t.id);
  assert.ok(!fresh.includes("흑자 장인") && fresh.includes("동네 부자") && fresh.includes("백만장자 사장"));
  s.econ.profitStreak = 7;
  assert.deepEqual(evaluateTitleLadder(s).map((t) => t.id), ["흑자 장인"]);
  assert.equal(s.meta.perks.points, perks, "특성 포인트는 주지 않는다");
  assert.deepEqual(s.events.filter((e) => e.legendTitle).map((e) => e.legendTitle), ["백만장자 사장"]);
  assert.equal(evaluateTitleLadder(s).length, 0, "두 번 주지 않는다");
  assert.deepEqual(titleLadderProgress(s, "동네 부자"), { cur: 50000, goal: 50000, done: true });
});

test("칭호 사다리: 청소는 사장님 손으로 치운 것만, 진행도·retro 는 조용히", () => {
  const s = createCleanState();
  ensureMeta(s);
  s.meta.stats.cleaned = 900; // 알바가 치운 것 포함 총합은 세지 않는다
  s.meta.stats.bossCleaned = 40;
  assert.deepEqual(titleLadderProgress(s, "청소부 사장"), { cur: 40, goal: 100, done: false });
  s.meta.stats.bossCleaned = 120;
  s.events = [];
  evaluateAchievements(s, { trigger: "retro" });
  assert.ok(s.meta.unlocks.titles.includes("청소부 사장") && !s.meta.unlocks.titles.includes("청소왕"));
  assert.equal(s.events.filter((e) => String(e.id).startsWith("ev-title-")).length, 0);
  // 직접 치우면 오르고, 알바가 치우면 안 오른다
  const seatId = Object.keys(s.seatStates)[0] || getUnlockedSeats(s)[0].id;
  for (const byStaff of [false, true]) {
    s.seatStates[seatId] = { ...(s.seatStates[seatId] || {}), dirty: true, occupantId: null, need: null };
    const before = s.meta.stats.bossCleaned;
    assert.equal(resolveSeatAction(s, seatId, { byStaff, now: 1 }).ok, true);
    assert.equal(s.meta.stats.bossCleaned - before, byStaff ? 0 : 1);
  }
});

test("칭호 사다리: 라면 장인은 메뉴 하나만 5,000개, 단골·우위·정전·진상 수치", () => {
  const s = createCleanState();
  ensureMeta(s);
  s.meta.stats.served = 9999;
  s.meta.menuMastery = { a: 3000, b: 2500 };
  s.meta.stats.leadDays = 10; s.meta.stats.blackoutFixed = 4; s.meta.stats.rudeSolved = 29; s.meta.stats.nightDays = 49;
  let got = evaluateTitleLadder(s, { quiet: true }).map((t) => t.id);
  assert.ok(!got.includes("라면 장인") && got.includes("옆집 울리기") && got.includes("상권 깡패") && !got.includes("상권 제패자"));
  assert.ok(!got.includes("정전 극복자") && !got.includes("진상 킬러") && !got.includes("밤샘 장인"));
  s.meta.menuMastery.a = 5000;
  s.meta.stats.leadDays = 30; s.meta.stats.blackoutFixed = 5; s.meta.stats.rudeSolved = 30; s.meta.stats.nightDays = 50;
  got = evaluateTitleLadder(s, { quiet: true }).map((t) => t.id);
  assert.deepEqual(got.sort(), ["라면 장인", "상권 제패자", "밤샘 장인", "정전 극복자", "진상 킬러"].sort());
});

test("칭호 사다리: 존버·불사조·무대출의 왕은 −400G 와 전국구 기준", () => {
  const s = createCleanState();
  ensureMeta(s);
  s.econ.lowestGold = -399; s.gold = 100;
  assert.equal(titleLadderProgress(s, "존버 사장").cur, 0);
  s.econ.lowestGold = -400; s.gold = -10;
  assert.equal(titleLadderProgress(s, "존버 사장").cur, 0, "아직 마이너스");
  s.gold = 0;
  assert.equal(titleLadderProgress(s, "존버 사장").cur, 1);
  s.meta.shopRank = { id: "landmark", reached: {} };
  assert.equal(titleLadderProgress(s, "불사조").cur, 0);
  assert.equal(titleLadderProgress(s, "무대출의 왕").cur, 0, "지역 대표로는 안 된다");
  s.meta.shopRank = { id: "national", reached: {} };
  assert.equal(titleLadderProgress(s, "불사조").cur, 1);
  assert.equal(titleLadderProgress(s, "무대출의 왕").cur, 1);
  s.econ.loanUsed = true;
  assert.equal(titleLadderProgress(s, "무대출의 왕").cur, 0);
});

test("칭호 사다리: 정전 복구·진상 해결을 센다", () => {
  const s = createCleanState();
  ensureMeta(s);
  triggerCrisisEvent(s, "blackout");
  assert.equal(restoreBlackout(s).ok, true);
  assert.equal(s.meta.stats.blackoutFixed, 1);
  for (const [choice, add] of [["refund", 1], ["evict", 1], ["ignore", 0]]) {
    const before = s.meta.stats.rudeSolved;
    triggerCrisisEvent(s, "rude");
    assert.equal(s.event.status, "prompt");
    chooseEvent(s, choice);
    assert.equal(s.meta.stats.rudeSolved - before, add, choice);
  }
});

test("칭호 사다리: 시즌 입상자는 상위 10%, 챔피언은 1위", () => {
  const s = createCleanState();
  ensureMeta(s);
  grantSeasonAwards(s, [{ season: "2026-09", rank: 7, total: 40 }]); // 10위 안이지만 상위 10%(4위)는 아님
  assert.ok(s.meta.unlocks.titles.includes("2026년 9월 시즌 TOP 10") && !s.meta.unlocks.titles.includes("시즌 입상자"));
  grantSeasonAwards(s, [{ season: "2026-10", rank: 14, total: 150 }]); // 10위 밖이어도 상위 10%
  assert.ok(s.meta.unlocks.titles.includes("시즌 입상자") && !s.meta.unlocks.titles.includes("시즌 챔피언"));
  grantSeasonAwards(s, [{ season: "2026-11", rank: 1, total: 3 }]);
  assert.ok(s.meta.unlocks.titles.includes("시즌 챔피언"));
});

test("칭호 사다리: 개업 공신은 서버가 베타 참여를 확인해 줄 때만 (조건형 아님)", () => {
  const s = createCleanState();
  ensureMeta(s);
  s.meta.stats.days = 400;
  evaluateTitleLadder(s, { quiet: true });
  assert.ok(!s.meta.unlocks.titles.includes("개업 공신"), "오래 했다고 받지 않는다");
  // 오픈 뒤 새로 만든 가게에는 얼리 테스터 표시가 없으므로, 서버 확인(betaGraduate)만으로 준다 (12-13)
  assert.equal(grantBetaGraduate(s), true);
  assert.equal(grantBetaGraduate(s), false, "두 번 주지 않는다");
  assert.ok(s.meta.unlocks.titles.includes("개업 공신"));
  const back = migrateSave(JSON.parse(serializeSave(s))).state;
  assert.ok(back.meta.betaGraduate === true && back.meta.unlocks.titles.includes("개업 공신"));
});

// 12-09 사용자 지적: 칭호 목록에 조건이 있는 것과 없는 것이 섞여 있었다
test("칭호 표기 통일: 모든 칭호가 조건·지급 문구를 갖고, 숨은 전설 2종만 「???」", () => {
  assert.equal(HIDDEN_TITLE_DESC, "???");
  for (const t of TITLES) {
    const cond = titleCondition(t.id);
    assert.ok(cond && cond !== "특별 해금 칭호", `${t.id} 조건 없음`);
    if (t.hidden) assert.equal(cond, "???", t.id);
    else assert.notEqual(cond, "???", t.id);
  }
  assert.equal(TITLES.filter((t) => titleCondition(t.id) === "???").map((t) => t.id).sort().join(), ["무대출의 왕", "진상 킬러"].sort().join());
  assert.equal(titleCondition("진상 킬러", { owned: true }), "진상 손님 30번 해결하기", "얻은 뒤에는 조건이 보인다");
  assert.equal(titleCondition("수다왕"), "주민 한 명과 친밀도 5 달성", "수다왕은 실제 판정(H-03) 기준");
  assert.match(titleCondition("얼리 테스터"), /베타 기간에 플레이한 사장님에게 지급/);
  assert.equal(titleCondition("야행성 사장"), "자정 넘겨 영업한 날 10일");
  assert.equal(titleCondition("단골 제조기"), "단골 5명 만들기");
});

test("개업 공신: 개업 카드로 새 가게를 열어도 서버가 확인해 준 칭호를 이어 받는다 (12-14 테스터 제보)", async () => {
  const { readFileSync } = await import("node:fs");
  const js = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  // 불러오기 응답은 가게가 바뀌었어도(epoch 다름) 개업 공신 확인만큼은 기억한다
  assert.match(js, /data\?\.betaGraduate === true\) \{ betaGraduateConfirmed = true; applyBetaGraduate\(\); \}\s*\n\s*if \(!ok \|\| epoch !== syncEpoch/);
  // 개업 카드 중에는 달지 않고, 가게를 연 다음 새 가게에 단다
  assert.match(js, /function applyBetaGraduate\(\) \{\s*\n\s*if \(!betaGraduateConfirmed \|\| rootEl\?\.classList\.contains\("is-pregame"\)\) return;/);
  assert.match(js, /state = createCleanState\(\{[\s\S]{0,400}const gotBetaTitle = betaGraduateConfirmed && grantBetaGraduate\(state\);/);
});
