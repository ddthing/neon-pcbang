// 축 11 세금 신고 1차 (사용자 확정 12-07)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCleanState, completeDay } from "../public/tycoon-engine.mjs";
import { normalizeV3 } from "../public/tycoon-save.mjs";
import {
  TAX, taxRate, ensureTax, taxAddDay, taxRollover, billAmount, fileTax, toggleDeduction,
  acceptEvasion, declineEvasion, hireOctopus, canHireOctopus, taxSummary,
} from "../public/tycoon-tax.mjs";

/** day 1~7 을 하루 매출 rev·순이익 net 으로 채우고 8일차로 넘겨 정산서를 받는다 */
function season(s, { rev = 3000, net = 1000, wage = 0, log = [], rankTier = 0 } = {}) {
  const start = s.day;
  for (let i = 0; i < 7; i++) {
    taxAddDay(s, { rev, net: Array.isArray(net) ? net[i] : net, wage, outsideLog: log });
    s.day += 1;
    taxRollover(s, { rankTier, rand: () => 0.99 });
  }
  assert.equal(s.day, start + 7);
  return s.tax.bill;
}
const fresh = (gold = 50_000) => { const s = createCleanState(); s.gold = gold; s.day = 1; return s; };

test("tax: confirmed numbers", () => {
  assert.deepEqual(TAX.brackets.map(([c, r]) => [c, r]), [[10_000, 0], [20_000, 0.06], [30_000, 0.10], [Infinity, 0.15]]);
  assert.equal(TAX.fileDays, 3);
  assert.deepEqual({ ...TAX.books }, { profitDays: 6, refund: 0.1 });
  assert.equal(TAX.deduct, 0.05);
  assert.deepEqual({ ...TAX.loyal }, { seasons: 4, refund: 0.1 });
  assert.deepEqual({ ...TAX.evade }, { cut: 0.5, risk: 0.2, penalty: 3 });
  assert.deepEqual({ ...TAX.octopus }, { minRankTier: 2, hire: 3000, fee: 150 });
  assert.equal(taxRate(9_999), 0);
  assert.equal(taxRate(10_000), 0.06);
  assert.equal(taxRate(25_000), 0.10);
  assert.equal(taxRate(31_000), 0.15);
});

test("tax: bill at season change, rate by revenue, tax only on profit", () => {
  const s = fresh();
  const b = season(s, { rev: 3000, net: 1000 }); // 매출 21,000 → 10%, 순이익 7,000
  assert.equal(b.rate, 0.10);
  assert.equal(b.net, 7000);
  assert.equal(b.books, true); // 7일 흑자
  const a = billAmount(s);
  assert.equal(a.base, 700);
  assert.equal(a.books, 70);
  assert.equal(a.due, 630);
  assert.equal(b.dueDay, 10);
  // 적자 시즌은 0원
  const s2 = fresh();
  season(s2, { rev: 3000, net: -200 });
  assert.equal(billAmount(s2).due, 0);
  // 작은 가게(매출 1만 미만)는 0%
  const s3 = fresh();
  season(s3, { rev: 1000, net: 500 });
  assert.equal(billAmount(s3).due, 0);
});

test("tax: books refund needs 6 profit days, deductions only for things spent on", () => {
  const s = fresh();
  const b = season(s, { rev: 3000, net: [2000, 2000, 2000, 2000, 2000, -100, -100], wage: 50, log: [{ label: "PC 업그레이드", amt: -500 }] });
  assert.equal(b.books, false);
  assert.deepEqual(b.eligible, { invest: true, wage: true, decor: false });
  assert.equal(toggleDeduction(s, "decor").ok, false);
  toggleDeduction(s, "invest"); toggleDeduction(s, "wage");
  const a = billAmount(s); // 순이익 9,800 × 10% = 980, 공제 2칸 10% = 98
  assert.equal(a.base, 980);
  assert.equal(a.deduct, 98);
  assert.equal(a.due, 882);
  const gold = s.gold;
  const r = fileTax(s);
  assert.equal(r.paid, 882);
  assert.equal(s.gold, gold - 882);
  assert.equal(s.tax.bill, null);
  assert.ok(s.ledger.outsideLog.some((x) => x.label === "세금 납부" && x.amt === -882));
});

test("tax: auto-filed at the end of day 3 without deductions", () => {
  const s = fresh();
  season(s, { rev: 3000, net: 1000, wage: 10 });
  const gold = s.gold;
  for (let i = 0; i < 2; i++) { s.day += 1; assert.equal(taxRollover(s).filed, null); }
  s.day += 1; // 11일차: 기한(10일) 지남
  const out = taxRollover(s);
  assert.equal(out.filed.auto, true);
  assert.equal(out.filed.deduct, 0);
  assert.equal(s.gold, gold - 630);
});

// 12-09 사용자 A안: 한 번 낼 때 잔고의 15%까지만 (넘는 몫 면제) → 빚도 안 지고 잔고가 뭉텅 깎이지도 않는다
test("tax: one filing takes at most 15% of the till, the rest is waived", () => {
  assert.equal(TAX.cap, 0.15);
  const s = fresh(100);
  season(s, { rev: 3000, net: 1000 }); // 세금 630
  const a = billAmount(s);
  assert.deepEqual([a.full, a.capCut, a.due], [630, 615, 15]);
  const r = fileTax(s);
  assert.equal(r.paid, 15);
  assert.equal(r.waived, 615);
  assert.equal(s.gold, 85);
  const rich = fresh(50_000);
  season(rich, { rev: 3000, net: 1000 });
  assert.equal(billAmount(rich).capCut, 0); // 넉넉한 가게는 그대로
  assert.equal(fileTax(rich).paid, 630);
  const poor = fresh(-300);
  season(poor, { rev: 3000, net: 1000 });
  assert.equal(fileTax(poor).paid, 0);
  assert.equal(poor.gold, -300);
});

// 12-09 사용자: 정산서 오기 전날 마감 때 예상 세금 한 줄 (낼 세금이 있을 때만, 시즌마다 1번)
test("tax: one-line heads-up at the close before the bill day", () => {
  const toasts = (s) => (s.events || []).filter((e) => /세금 정산서가 와요/.test(e.text || e.toast || "")).length;
  const s = fresh(50_000);
  s.day = 6;
  ensureTax(s);
  Object.assign(s.tax.cur, { rev: 15_000, net: 6_000, days: 5 });
  completeDay(s);
  assert.equal(s.day, 7);
  assert.equal(toasts(s), 1);
  const quiet = fresh(50_000);
  quiet.day = 5;
  ensureTax(quiet);
  Object.assign(quiet.tax.cur, { rev: 15_000, net: 6_000, days: 4 });
  completeDay(quiet); // 이틀 전엔 조용
  assert.equal(toasts(quiet), 0);
  const none = fresh(50_000);
  none.day = 6;
  ensureTax(none);
  Object.assign(none.tax.cur, { rev: 3_000, net: 1_000, days: 5 }); // 세율 0 구간
  completeDay(none);
  assert.equal(toasts(none), 0);
});

test("tax: loyal refund after 4 honest seasons, evasion resets it", () => {
  const s = fresh();
  let paid = 0;
  for (let k = 0; k < 4; k++) { season(s, { rev: 3000, net: 1000 }); const r = fileTax(s); paid += r.paid; if (k < 3) assert.equal(r.loyal, 0); else assert.equal(r.loyal, Math.round(paid * 0.1)); }
  const s2 = fresh();
  season(s2, { rev: 3000, net: 1000, rankTier: 2 }); fileTax(s2);
  season(s2, { rev: 3000, net: 1000, rankTier: 2 }); acceptEvasion(s2); fileTax(s2, { rand: () => 0.99 });
  assert.equal(s2.tax.streak, 0);
});

// 12-09 「성실 납세자」 칭호 (희귀, 6번): 세금 붙은 시즌을 직접·정직하게 신고한 횟수. 자동 신고·세금 0은 안 세고 안 끊음, 탈세하면 0
test("tax: 성실 납세자 counts direct honest taxed filings, evasion resets", async () => {
  const { evaluateTitleLadder, ensureMeta } = await import("../public/tycoon-achievements.mjs");
  const s = fresh();
  ensureMeta(s);
  season(s, { rev: 3000, net: 1000 }); fileTax(s); // 21,000 매출 · 세금 붙음
  assert.equal(s.tax.honest, 1);
  season(s, { rev: 1000, net: 500 }); fileTax(s); // 7,000 매출 → 세율 0
  assert.equal(s.tax.honest, 1);
  season(s, { rev: 3000, net: 1000 }); fileTax(s, { auto: true });
  assert.equal(s.tax.honest, 1);
  season(s, { rev: 3000, net: 1000, rankTier: 2 }); acceptEvasion(s); fileTax(s, { rand: () => 0.99 });
  assert.equal(s.tax.honest, 0);
  for (let k = 0; k < 5; k++) { season(s, { rev: 3000, net: 1000 }); fileTax(s, { rand: () => 0.99 }); }
  assert.equal(s.tax.honest, 5);
  evaluateTitleLadder(s, { quiet: true });
  assert.ok(!s.meta.unlocks.titles.includes("성실 납세자"));
  season(s, { rev: 3000, net: 1000 }); fileTax(s, { rand: () => 0.99 });
  evaluateTitleLadder(s, { quiet: true });
  assert.ok(s.meta.unlocks.titles.includes("성실 납세자"));
  assert.equal(ensureTax({ day: 1, tax: { honest: "x" } }).honest, 0);
});

test("tax: octopus offer (from 동네 명소), evasion halves tax, risk stacks, caught = 3x", () => {
  const s = fresh();
  const b0 = season(s, { rev: 3000, net: 1000, rankTier: 0 });
  assert.equal(b0.offer, false);
  fileTax(s);
  const b = season(s, { rev: 3000, net: 1000, rankTier: 2 });
  assert.equal(b.offer, true);
  assert.ok(acceptEvasion(s).ok);
  const a = billAmount(s);
  assert.equal(a.evaded, 315);
  assert.equal(a.due, 315);
  const r = fileTax(s, { rand: () => 0 }); // 이번 신고에서는 아직 판정 안 함 (위험 0이었음)
  assert.equal(r.penalty, 0);
  assert.equal(s.tax.risk, 0.2);
  assert.equal(s.tax.evadedSum, 315);
  // 다음 신고: 거절해도 지난 탈세는 위험 20%로 판정
  season(s, { rev: 3000, net: 1000, rankTier: 2 });
  assert.ok(declineEvasion(s).ok);
  assert.equal(s.tax.bill.offer, false);
  const gold = s.gold;
  const r2 = fileTax(s, { rand: () => 0.1 });
  assert.equal(r2.penalty, 945);
  assert.equal(s.gold, gold - 630 - 945);
  assert.equal(s.tax.risk, 0);
  // 거절만 한 가게는 아무 일 없음
  const s2 = fresh();
  season(s2, { rev: 3000, net: 1000, rankTier: 2 }); declineEvasion(s2);
  assert.equal(fileTax(s2, { rand: () => 0 }).penalty, 0);
});

test("tax: octopus hire takes deductions automatically and charges a fee", () => {
  const s = fresh();
  assert.equal(canHireOctopus(s, 1).reason, "rank");
  assert.ok(hireOctopus(s, 2).ok);
  assert.equal(s.gold, 47_000);
  season(s, { rev: 3000, net: 1000, wage: 10, log: [{ label: "가구 배치", amt: -100 }], rankTier: 2 });
  const a = billAmount(s);
  assert.equal(a.picks, 2);
  const r = fileTax(s, { auto: true });
  assert.equal(r.fee, 150);
  assert.equal(r.deduct, 70);
});

test("tax: wired into completeDay and survives a save round-trip", () => {
  const s = createCleanState();
  s.gold = 10_000;
  for (let i = 0; i < 7; i++) completeDay(s);
  assert.equal(s.day, 8);
  assert.ok(s.tax.bill, "bill on day 8");
  assert.equal(s.tax.bill.days, 7);
  const back = normalizeV3(JSON.parse(JSON.stringify(s)));
  assert.equal(back.tax.bill.dueDay, 10);
  assert.equal(taxSummary(back).kind, "bill");
});

test("tax UI: one card in the stats tab, banner line while a bill is open", () => {
  const src = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(src, /renderRivalCard\(body\);\s*renderTaxCard\(body\);/);
  assert.match(src, /kind: "tax", title: `세금 신고/);
  assert.match(src, /문어 세무사 고용/);
});

test("tax phase 2: octopus taxman model (8 arms, 8 props, hat, ink) and click to the tax card", () => {
  const src = readFileSync(new URL("../public/tycoon-renderer.js", import.meta.url), "utf8");
  const arms = src.match(/const TAXMAN_ARMS = \[([\s\S]*?)\];/)[1];
  const props = [...arms.matchAll(/prop: "(\w+)"/g)].map((m) => m[1]);
  assert.equal(props.length, 8);
  assert.deepEqual([...props].sort(), ["abacus", "calculator", "coffee", "ink", "ledger", "pen", "receipts", "stamp"]);
  for (const p of props) assert.match(src, new RegExp(`case "${p}":`));
  assert.match(src, /function addTaxman\(b, x, z, t, mood/);
  assert.match(src, /mood\.scheming/); // 먹물 연출
  assert.match(src, /tx\.hired \|\| \(tx\.bill && shopRankTier\(state\) >= 2\)/); // 고용 = 상주, 아니면 신고 기간 방문
  // 프레임 루프 안에서 새 THREE 객체를 만들지 않는다 (addTaxman 은 Batch 부품만 쓴다)
  const body = src.slice(src.indexOf("function addTaxman("), src.indexOf("function visitorRig("));
  assert.doesNotMatch(body, /new THREE\./);
  const v2 = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(v2, /hit\?\.kind === "taxman"/);
});
