// 축 14-2 시나리오 모드 + 14-6 사금융(시나리오 전용): 시작 조건·판정·빚 상환·사채 가드레일·회생·본편 분리.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCleanState, completeDay, hireAdditionalStaff } from "../public/tycoon-engine.mjs";
import { TITLES, evaluateAchievements } from "../public/tycoon-achievements.mjs";
import { previewBooks, applyBooks, canTakeLoan, takeLoan, takeShark } from "../public/tycoon-economy.mjs";
import {
  SCENARIOS, SHARK, SHARK_TEXT, applyScenarioSetup, isScenarioUnlocked, scenarioDayClose, scenarioDailyCharges, canTakeShark, canRescue, rescueScenario,
  recordScenarioResult, scenarioProgressText,
} from "../public/tycoon-scenarios.mjs";
import { TITLE_IDS } from "../lib/tycoon-title-ids.mjs";

const scn = (id) => applyScenarioSetup(createCleanState({ dayPhase: "prep" }), id);
const day = (s, net, extra = {}) => { const r = scenarioDayClose(s, { net, inc: { snack: extra.snack || 0 }, exp: { rent: extra.rent || 0 } }, { closure: Boolean(extra.closure) }); s.day += 1; return r; };

test("scenarios: easy first, then in order; titles are real ranking titles", () => {
  assert.deepEqual(SCENARIOS.map((d) => d.levelLabel), ["쉬움", "보통", "어려움"]);
  const main = createCleanState();
  assert.equal(isScenarioUnlocked(main, "solo_week"), true);
  assert.equal(isScenarioUnlocked(main, "snack_rent"), false);
  main.meta.scenarios = { solo_week: { cleared: true } };
  assert.equal(isScenarioUnlocked(main, "snack_rent"), true);
  assert.equal(isScenarioUnlocked(main, "debt_start"), false);
  for (const d of SCENARIOS) {
    assert.ok(TITLES.some((t) => t.id === d.title.id), d.title.id);
    assert.ok(TITLE_IDS.includes(d.title.id), d.title.id);
  }
});

test("scenario 쉬움: no staff, 7-day net total decides", () => {
  const s = scn("solo_week");
  assert.equal(hireAdditionalStaff(s, "bear_cleaner").reason, "scenario");
  for (let i = 0; i < 6; i++) assert.equal(day(s, 220).status, "playing");
  assert.equal(day(s, 220).status, "cleared", "7일 합계 1,540 G ≥ 1,500 G");
  const f = scn("solo_week");
  for (let i = 0; i < 7; i++) day(f, 100);
  assert.equal(f.scenario.status, "failed");
  assert.match(scenarioProgressText(f), /순이익 700 G/);
});

test("scenario 보통: snack ≥ rent days, rent-free days don't count", () => {
  const s = scn("snack_rent");
  day(s, 0, { snack: 300, rent: 0 });
  assert.equal(s.scenario.progress.snackDays, 0);
  for (let i = 0; i < 4; i++) day(s, 0, { snack: 300, rent: 280 });
  assert.equal(s.scenario.status, "playing");
  assert.equal(day(s, 0, { snack: 280, rent: 280 }).status, "cleared");
});

test("scenario 어려움: starts in the red, old debt is charged even on a losing day", () => {
  const s = scn("debt_start");
  assert.equal(s.gold, -300);
  assert.equal(s.econ.openDay, null, "개업 임대료 면제 없음");
  assert.deepEqual(s.scenario.debts.old, { remaining: 2000, perDay: 200 });
  s.dayPhase = "closing";
  const b = previewBooks(s);
  assert.equal(b.scenarioCharges.old, 200);
  assert.ok(b.exp.loan >= 200);
  applyBooks(s, b);
  assert.equal(s.scenario.debts.old.remaining, 1800);
  // 빚이 남아 있으면 골드가 많아도 성공이 아니다
  s.gold = 5000;
  assert.equal(scenarioDayClose(s, { net: 0, inc: {}, exp: {} }).status, "playing");
  s.scenario.debts.old = null;
  assert.equal(scenarioDayClose(s, { net: 0, inc: {}, exp: {} }).status, "cleared");
});

test("14-6 사채: only in that scenario, only after the bank loan, fixed numbers, charged from the next day", () => {
  const main = createCleanState();
  main.gold = -100;
  assert.equal(canTakeShark(main).reason, "scenario", "본편에는 없다");
  const s = scn("debt_start");
  assert.equal(canTakeShark(s).reason, "bank_first");
  assert.ok(canTakeLoan(s));
  takeLoan(s);
  assert.ok(canTakeShark(s).ok);
  const g = s.gold;
  assert.ok(takeShark(s).ok);
  assert.equal(s.gold, g + SHARK.amount);
  assert.equal(canTakeShark(s).reason, "used");
  assert.equal(scenarioDailyCharges(s).shark, 0, "빌린 날은 안 갚는다");
  s.day += 1;
  assert.equal(scenarioDailyCharges(s).shark, SHARK.perDay);
  // 화면 문구: 고금리 숫자를 그대로, 수상한 말투로
  assert.match(SHARK_TEXT.terms(), /모두 700G를 갚아요\. 이자는 200G \(7일에 40%/);
  assert.match(SHARK_TEXT.pitch, /서류 없이/);
  const src = readFileSync(new URL("../public/tycoon-scenarios.mjs", import.meta.url), "utf8");
  assert.doesNotMatch(src, /Math\.random/, "결과는 확률이 아니라 확정 숫자");
});

test("파산 = 끝이 아님: first bankruptcy in a scenario waits for 회생 or 재도전, 회생 once", () => {
  const s = scn("debt_start");
  takeLoan(s); takeShark(s);
  s.day += 2;
  s.scenario.debts.shark.remaining = 500; // 200 G 갚은 상태
  assert.equal(day(s, -900, { closure: true }).status, "bankrupt");
  assert.ok(canRescue(s));
  assert.ok(rescueScenario(s).ok);
  assert.equal(s.gold, 0);
  assert.equal(s.scenario.status, "playing");
  assert.deepEqual([s.scenario.debts.shark.remaining, s.scenario.debts.shark.perDay], [300, 43], "남은 원금 300 G만, 7일에 나눠");
  day(s, -900, { closure: true });
  assert.equal(canRescue(s), false, "회생은 한 번");
});

test("completeDay: a scenario bankruptcy does not close the store; the main game's achievements are untouched", () => {
  const s = scn("debt_start");
  s.dayPhase = "closing";
  s.gold = -3000;
  const res = completeDay(s, { nextPhase: "prep" });
  assert.equal(res.closure, false);
  assert.equal(res.scenario.status, "bankrupt");
  assert.equal(s.closure ?? null, null);
  assert.deepEqual(evaluateAchievements(s), []);
});

test("result goes to the main save: title + best days, scenario state stays separate", () => {
  const main = createCleanState();
  const s = scn("solo_week");
  for (let i = 0; i < 7; i++) day(s, 300);
  assert.equal(recordScenarioResult(main, s), true);
  assert.ok(main.meta.unlocks.titles.includes("나 홀로 사장"));
  assert.deepEqual(main.meta.scenarios.solo_week, { cleared: true, bestDays: 7, rescued: false });
  assert.equal(recordScenarioResult(main, s), false, "두 번째는 처음이 아니다");
  assert.equal(main.scenario, undefined);
});

test("UI: separate save slot, no cloud/ranking upload, one card in the 경영 tab", () => {
  const js = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(js, /localStorage\.setItem\(state\?\.scenario \? SCENARIO_KEY : SAVE_KEY/);
  assert.match(js, /if \(state\.scenario && action !== "reset"\) return false;/);
  assert.match(js, /renderDexCard\(body\);\n\s*renderScenarioCard\(body\);/);
  assert.match(js, /if \(state\.scenario\) \{ announceScenario\(\{ status: "failed" \}\); return; \}/, "시나리오 판 폐업은 새 매장을 열지 않는다");
});
