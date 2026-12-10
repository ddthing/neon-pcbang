// 12-09 사용자 「설명 없이 단순 산수처럼」: 하루 운영비는 영업 시작 때 한 번에 낸다.
// 마감 때 빠지는 돈이 없으므로 화면의 골드가 언제나 진짜 내 돈이고, 식은 하나다:
//   시작 잔고 + 번 돈 − 운영비 − 산 것 = 마감 잔고
import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../public/tycoon-engine.mjs";
import { BALANCE } from "../public/tycoon-balance.mjs";
import { openingCosts, openingDue, payOpeningCosts, computeFixedCosts } from "../public/tycoon-economy.mjs";
import { readFileSync } from "node:fs";
import { migrateSave, serializeSave } from "../public/tycoon-save.mjs";

const runDay = (s) => {
  let r; let now = 0;
  do { now += 100; r = E.stepSimulation(s, 0.25, now); s.events.length = 0; } while (!r.endOfDay);
};

test("opening: the open button's price is exactly what leaves the gold, once a day", () => {
  const s = E.createCleanState({ dayPhase: "prep" });
  s.day = 10; // 임대료 유예 끝
  const due = openingDue(s);
  const c = openingCosts(s);
  assert.equal(due, c.rent + c.power + c.maint + c.wage + c.loan);
  assert.ok(due > 0 && Number.isInteger(due));
  const gold = s.gold;
  const opened = E.startBusinessDay(s);
  assert.equal(opened.paid, due);
  assert.equal(s.gold, gold - due);
  assert.equal(openingDue(s), 0);
  assert.equal(payOpeningCosts(s), null);
  E.stepSimulation(s, 0.1, 1);
  assert.ok(s.gold >= gold - due, "stepping does not charge again");
  assert.deepEqual([s.ledger.exp.rent, s.ledger.exp.power, s.ledger.exp.maint, s.ledger.exp.wage], [c.rent, c.power, c.maint, c.wage]);
});

test("closing: confirming the day takes nothing more — the gold on screen is the balance", () => {
  const s = E.createCleanState({ dayPhase: "prep" });
  s.day = 10;
  s.gold = 2000;
  E.startBusinessDay(s);
  runDay(s);
  if (s.dayPhase !== "closing") E.beginDaySettlement(s);
  const sum = E.computeDaySummary(s);
  assert.equal(sum.remainingExpenses, 0);
  assert.equal(sum.projectedGold, s.gold + sum.questGold);
  // 한 줄 식: 시작 잔고 + 번 돈 − 운영비 − 산 것 + 그 밖에 받은 돈 = 마감 잔고
  assert.equal(Math.round(sum.openingGold + sum.incTotal - sum.expTotal - sum.outsideSpent + sum.outsideGot), sum.projectedGold);
  const out = E.completeDay(s, { nextPhase: "prep" });
  assert.equal(out.closure, false);
  assert.ok(s.gold >= sum.projectedGold, "only rewards can be added on confirm");
});

test("closing: buying while the ledger is open is allowed and cannot bankrupt the shop (12-09 신고 흐름)", () => {
  const s = E.createCleanState({ dayPhase: "prep" });
  s.level = 30;
  E.startBusinessDay(s);
  runDay(s);
  if (s.dayPhase !== "closing") E.beginDaySettlement(s);
  s.gold = BALANCE.zoneCost.guild + 5; // 화면에 보이는 돈으로 딱 살 수 있다
  assert.equal(E.unlockZone(s, "guild").ok, true);
  assert.equal(s.gold, 5);
  const out = E.completeDay(s, { nextPhase: "prep" });
  assert.equal(out.closure, false);
  assert.ok(s.gold >= 5);
  // 살 수 있는지는 골드만 본다
  s.gold = 10;
  assert.equal(E.hireAdditionalStaff(s, "cat_server").reason, "gold");
});

test("mid-day changes cost from tomorrow: a hire after opening adds no wage today", () => {
  const s = E.createCleanState({ dayPhase: "prep" });
  s.gold = 5000;
  E.startBusinessDay(s);
  const paidWage = s.ledger.exp.wage;
  assert.equal(E.hireAdditionalStaff(s, "cat_server").ok, true);
  assert.equal(s.ledger.exp.wage, paidWage, "today's books unchanged");
  assert.equal(E.computeDaySummary(s).remainingExpenses, 0);
  s.minutes = 24 * 60;
  E.completeDay(s, { nextPhase: "prep" });
  assert.equal(openingCosts(s).wage, computeFixedCosts(s).wage);
  assert.ok(openingCosts(s).wage >= BALANCE.wage.cat_server, "tomorrow's opening includes the new wage");
});

test("firing: before opening the day's wage joins the opening cost, after opening it was already paid", () => {
  const a = E.createCleanState({ dayPhase: "prep" });
  a.gold = 5000;
  E.hireAdditionalStaff(a, "cat_server");
  const wage = openingCosts(a).wage;
  E.fireStaff(a, a.staffRoster[0].uid);
  assert.equal(openingCosts(a).wage, wage, "fired before opening: today's wage is still owed");
  E.startBusinessDay(a);
  assert.equal(a.firedWageToday, 0);

  const b = E.createCleanState({ dayPhase: "prep" });
  b.gold = 5000;
  E.hireAdditionalStaff(b, "cat_server");
  E.startBusinessDay(b);
  E.fireStaff(b, b.staffRoster[0].uid);
  assert.equal(b.firedWageToday, 0, "fired after opening: nothing more is owed");
});

test("old saves without the opening flag pay once on the first step and survive a reload", () => {
  const legacy = E.createCleanState({ dayPhase: "open" });
  legacy.day = 10;
  delete legacy.ledger.openPaid;
  delete legacy.ledger.open;
  legacy.ledger.exp.power = 12.5; // 옛 방식으로 쌓여 있던 전기 사용량
  let s = migrateSave(JSON.parse(serializeSave(legacy))).state;
  const due = openingDue(s);
  const gold = s.gold;
  E.stepSimulation(s, 0.01, 1);
  assert.equal(s.gold, gold - due);
  assert.equal(s.ledger.exp.power, openingCosts({ ...s, ledger: { ...s.ledger, openPaid: false } }).power);
  s = migrateSave(JSON.parse(serializeSave(s))).state;
  assert.equal(s.ledger.openPaid, true);
  E.stepSimulation(s, 0.01, 2);
  assert.equal(s.gold, gold - due);
});

test("relaxed mode never drops to the closure line; normal mode closes at ≤ −500G after the day", () => {
  for (const relaxed of [false, true]) {
    const s = E.createCleanState({ dayPhase: "prep", relaxed });
    s.day = 10;
    s.gold = BALANCE.debtLimit + 50;
    E.startBusinessDay(s);
    E.beginDaySettlement(s);
    const out = E.completeDay(s, { nextPhase: "prep" });
    assert.equal(out.closure, !relaxed);
    if (relaxed) assert.equal(s.gold, BALANCE.debtLimit + 1);
  }
});

test("opening receipt: the open button shows the cost lines first, and only the button inside starts the day", () => {
  const ui = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(ui, /if \(openingDue\(state\) > 0\) \{ showOpeningReceipt\(\); return; \}/);
  // 12-10 사용자 「영업시작과 취소도 한 라인에」: 버튼 글자는 고정, 금액은 합계 줄·aria-label
  assert.match(ui, /label: "영업 시작", cls: "is-mint", onClick: beginBusinessDay/);
  assert.match(ui, /setAttribute\("aria-label", `영업 시작, 운영비 \$\{spentG\(c\.total\)\}`\)/);
  assert.match(ui, /line\("합계", c\.total, "is-total"\)/);
  assert.match(ui, /line\("내고 남는 골드", left/);
  // 종이 영수증(#200): 줄이 한 번만 찍히고, 흔들림 줄이기면 움직임 없음
  const css = readFileSync(new URL("../public/tycoon-v2.css", import.meta.url), "utf8");
  assert.match(ui, /uxui-prompt\/#200\)\n\s*\/\/ 톱니 밑단/);
  assert.match(css, /\.tv2-paper > \* \{ animation: tv2-paper-print 140ms ease-out both;/);
  assert.match(css, /html\.tv2-reduce-fx \.tv2-paper > \* \{ animation: none; \}/);
  assert.doesNotMatch(css.slice(css.indexOf(".tv2-paper {"), css.indexOf("/* 오늘의 계산")), /infinite/);
  // 영수증에 적힌 합계 = 실제로 빠지는 돈
  const s = E.createCleanState({ dayPhase: "prep" });
  s.day = 10;
  const c = openingCosts(s);
  assert.equal(c.total, c.rent + c.power + c.maint + c.wage + c.loan);
  assert.equal(E.startBusinessDay(s).paid, c.total);
});

test("opening receipt popup is a bare sheet of paper: no dialog box, buttons on the paper, flag cleared on close", () => {
  const ui = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  const css = readFileSync(new URL("../public/tycoon-v2.css", import.meta.url), "utf8");
  assert.match(css, /\.tv2-paper-actions \{ display: grid; grid-template-columns: 1fr 1fr;/);
  assert.match(ui, /classList\.add\("is-paper"\)/);
  assert.match(ui, /wrap\.hidden = true; wrap\.classList\.remove\("is-paper"\);/);
  assert.match(ui, /foot\.append\(\.\.\.\(actions\?\.children \|\| \[\]\)\)/);
  assert.match(css, /#tv2-notice\.is-paper \.tv2-modal \{ background: none !important; border: 0 !important;/);
  assert.match(css, /#tv2-notice\.is-paper #tv2-notice-actions \{ display: none; \}/);
});
