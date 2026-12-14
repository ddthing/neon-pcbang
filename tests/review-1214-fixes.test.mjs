// 12-14 전체 검수에서 나온 버그 수정 (패치 데이·쉬는 날·휴면 정리·문구 정리 부작용·e스포츠 중계)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCleanState, spawnCustomerAt, getSeatDef, stepSimulation, startBusinessDay, completeDay, startNewStore, finishPatch } from "../public/tycoon-engine.mjs";
import { activePatch, patchSitIssue } from "../public/tycoon-pcdesk.mjs";
import { startHoliday, onHoliday } from "../public/tycoon-holiday.mjs";
import { ensureTax, taxAddDay, taxRollover } from "../public/tycoon-tax.mjs";

const ui = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");

function patchState(phase = "prep") {
  const s = createCleanState({ dayPhase: phase });
  s.market.patch = { day: s.day, game: s.market.trend.hot, done: false, early: false, by: null };
  return s;
}
function sunday() {
  const s = createCleanState({ dayPhase: "prep" });
  s.day = 7;
  return s;
}

test("패치가 끝나면(10:30 자동 포함) 이미 「패치 대기」로 멈춘 자리도 풀린다", () => {
  const s = patchState("open");
  const game = activePatch(s).game;
  const seat = getSeatDef("st-0");
  const c = spawnCustomerAt(s, seat);
  c.game = game;
  for (let k = 0; !patchSitIssue(s, c) && k < 50; k++) c.id = `${c.id}x`;
  Object.assign(c, { state: "sitting", x: seat.x, y: seat.y, stayDuration: 40, elapsed: 1, needChecked: true, extendAsked: true });
  s.seatStates[seat.id].occupantId = c.id;
  stepSimulation(s, 0.1, 100);
  assert.equal(s.seatStates[seat.id].repairKind, "patch");
  finishPatch(s, "auto");
  assert.equal(s.seatStates[seat.id].need, null);
  assert.equal(s.seatStates[seat.id].repairKind, null);
});

test("수리 다람쥐가 결근한 날엔 문 열 때 패치를 대신 받지 않는다", () => {
  const s = patchState("prep");
  s.staffHired.tech_squirrel = 1;
  s.staffMgmt = s.staffMgmt || {};
  s.staffMgmt.tech_squirrel = { fatigue: 0, shift: "full", trait: null, offDay: s.day, xp: 0, lv: 0 };
  startBusinessDay(s);
  assert.equal(activePatch(s).done, false);
});

test("쉬는 날 도중 폐업해도 새 가게로 쉬는 날이 넘어가지 않는다", () => {
  const s = sunday();
  assert.equal(startHoliday(s).ok, true);
  const next = startNewStore(s, { dayPhase: "prep" });
  next.day = 7;
  assert.equal(onHoliday(next), false);
});

test("쉬는 날은 영업일로 안 세고, 장부 정리 환급의 흑자 6일에서 하루를 빼 준다", () => {
  const s = createCleanState({ dayPhase: "prep" });
  s.day = 6;
  ensureTax(s);
  Object.assign(s.tax.cur, { days: 5, profitDays: 5, rev: 1000, net: 500 });
  taxAddDay(s, { holiday: true });
  assert.equal(s.tax.cur.days, 5);
  assert.equal(s.tax.cur.holidays, 1);
  s.day = 8;
  taxRollover(s, { rand: () => 0.99 });
  assert.equal(s.tax.bill.books, true);
});

test("방문 손님 날이 쉬는 날이면 보상 없이 다음 날로 미룬다", () => {
  const s = sunday();
  s.occasions.visit = { id: "visitor:youtuber", day: 7, came: false, ready: null };
  startHoliday(s);
  const h0 = s.hearts;
  const res = completeDay(s, { nextPhase: "prep", holiday: true });
  assert.equal(s.occasions.visit.day, 8);
  assert.ok(!(res.occasions?.awards || []).length);
  assert.ok(s.hearts - h0 <= 5); // 등급 매일 보너스 정도만
});

test("문구 정리 부작용: 구역 칩·채용 효과음·경쟁점 칩·매니저 칩", () => {
  assert.match(ui, /const s = \/\^\(\.\*\\S\)\\\.\\s\+\(\[\^\.\]\+\)\$\/\.exec\(d\);/);
  assert.match(ui, /text\.includes\("채용"\) \|\| text\.includes\("뽑았어요"\)/);
  assert.match(ui, /ri\.promo\.split\(\/\\\.\\s\+\/\)/);
  assert.match(ui, /items\.length > 1 && items\.every\(\(x\) => x\.length <= 14\)/);
});

test("e스포츠 중계: 열려 있는 동안 단축키를 막고, 세트 정보 없는 옛 기록은 중계하지 않는다", () => {
  assert.match(ui, /ledgerOpen \|\| castClose \|\| state\.closure/);
  assert.match(ui, /cookSession \|\| noticeOpen \|\| ledgerOpen \|\| castClose\)/);
  assert.match(ui, /if \(ev\.key === "Tab"\) \{ ev\.preventDefault\(\); ev\.stopPropagation\(\); btn\.focus/);
  assert.match(ui, /!newest\.forfeit && Array\.isArray\(newest\.sets\) && newest\.sets\.length/);
  assert.match(ui, /if \(activeTab !== "esports"\) openSheet\("esports"\)/);
  assert.match(ui, /\|\| rec\.seasonMvp\.name\)/);
});
