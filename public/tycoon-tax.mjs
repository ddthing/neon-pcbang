// 축 11 세금 신고 1차 (사용자 확정 12-07). 엔진을 import 하지 않는다: 엔진이 하루 기록과 날짜 넘김을 알려 준다.
// 시즌(7일)마다 정산서 → 3일 안에 신고(안 하면 3일째 마감 때 자동 신고).
// 세율은 시즌 매출 구간으로 정하고, 세금은 그 시즌 순이익(0 초과)에만 매긴다 → 적자 시즌은 세금 0.
// 절세(공제 3칸)·장부 정리 환급·성실 납세 환급은 보너스, 탈세는 문어 세무사가 건네는 선택형 위험.
import { recordOutsideCash } from "./tycoon-economy.mjs";

export const TAX = Object.freeze({
  brackets: Object.freeze([[10_000, 0], [20_000, 0.06], [30_000, 0.10], [Infinity, 0.15]]),
  fileDays: 3,
  books: Object.freeze({ profitDays: 6, refund: 0.10 }),
  deduct: 0.05,
  loyal: Object.freeze({ seasons: 4, refund: 0.10 }),
  evade: Object.freeze({ cut: 0.5, risk: 0.2, penalty: 3 }),
  octopus: Object.freeze({ minRankTier: 2, hire: 3000, fee: 150 }),
  cap: 0.15, // 한 번 낼 때 그때 잔고의 15%까지만 (넘는 몫은 면제) — 12-09 사용자 A안: 번 돈을 재투자한 뒤 정산서가 잔고를 뭉텅 깎는 부담 완화
});

/** 지금 잔고로 한 번에 낼 수 있는 세금 한도 */
export function taxCap(state) {
  return Math.max(0, Math.floor(Math.max(0, Number(state?.gold) || 0) * TAX.cap));
}

export const TAX_DEDUCTIONS = [
  { id: "invest", name: "PC·구역 투자", desc: "PC 업그레이드, 구역 확장, 자리 늘리기, 장비 정비" },
  { id: "wage", name: "알바 인건비", desc: "이번 시즌 알바 일급" },
  { id: "decor", name: "가구·인테리어", desc: "가구 배치, 바닥과 벽지 시공" },
];
const SEASON_NAMES = ["봄", "여름", "가을", "겨울"];
const INVEST_RE = /^(PC 업그레이드|구역 확장|좌석 증설|장비 정비|2층 개방|2층 시설|무인 키오스크|백업 회선)$|증설$/;
const DECOR_SET = new Set(["가구 배치", "바닥 시공", "벽지 시공"]);

const weekOf = (day) => Math.floor((Math.max(1, day | 0) - 1) / 7);
const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);

function freshCur(state) {
  return { week: weekOf(state.day), season: (state.seasonIndex | 0) % 4, rev: 0, net: 0, days: 0, profitDays: 0, invest: false, wage: false, decor: false };
}

/** 저장 정규화 (이전 세이브에는 없음 → 이번 시즌부터 기록) */
export function ensureTax(state) {
  const raw = isObj(state.tax) ? state.tax : {};
  const t = {
    cur: isObj(raw.cur) ? { ...freshCur(state), ...raw.cur } : freshCur(state),
    bill: isObj(raw.bill) ? raw.bill : null,
    risk: Math.max(0, Math.min(1, num(raw.risk))),
    evadedSum: Math.max(0, num(raw.evadedSum)),
    streak: Math.max(0, num(raw.streak) | 0),
    loyalSum: Math.max(0, num(raw.loyalSum)),
    hired: Boolean(raw.hired),
    paidTotal: Math.max(0, num(raw.paidTotal)),
    filings: Math.max(0, num(raw.filings) | 0),
    honest: Math.max(0, num(raw.honest) | 0), // 「성실 납세자」 칭호: 탈세 없이 직접 신고한, 세금이 붙은 시즌 수
    last: isObj(raw.last) ? raw.last : null,
  };
  if (t.bill) {
    t.bill.picked = isObj(t.bill.picked) ? t.bill.picked : {};
    t.bill.eligible = isObj(t.bill.eligible) ? t.bill.eligible : {};
  }
  state.tax = t;
  return t;
}

/**
 * 세율 구간을 정할 매출. 가게가 여럿이면 그 주에 이 가게를 연 날(쉬는 날 포함)의 하루 평균 × 7 (12-18, docs/second-shop-plan.md 15절).
 * 가게를 하루씩 옮겨 다니면 가게마다 주 매출이 작게 잡혀 0% 구간에 드는 것을 막는다. 가게 하나면 그대로
 */
export function bracketRev(state, c) {
  const rev = Math.max(0, Number(c?.rev) || 0);
  if (!(Array.isArray(state?.branches) && state.branches.length)) return rev;
  const open = (c?.days | 0) + (c?.holidays | 0);
  return open > 0 && open < 7 ? Math.round((rev * 7) / open) : rev;
}

export function taxRate(rev) {
  for (const [cap, rate] of TAX.brackets) if (rev < cap) return rate;
  return TAX.brackets[TAX.brackets.length - 1][1];
}

/** 정산 마감 때 오늘 장부를 이번 시즌 기록에 더한다 (completeDay, 날짜 넘기기 전) */
export function taxAddDay(state, { rev = 0, net = 0, wage = 0, outsideLog = [], holiday = false } = {}) {
  const t = ensureTax(state);
  const c = t.cur;
  // 쉬는 날은 영업일로 세지 않고, 장부 정리 환급의 「흑자 6일」에서 그만큼 빼 준다 (쉬어도 손해 없게, 12-14 검수)
  if (holiday) { c.holidays = (c.holidays | 0) + 1; return; }
  c.rev += Math.max(0, Math.round(rev));
  c.net += Math.round(net);
  c.days += 1;
  if (net > 0) c.profitDays += 1;
  if (wage > 0) c.wage = true;
  for (const x of outsideLog || []) {
    if (!(x?.amt < 0)) continue;
    if (INVEST_RE.test(x.label || "")) c.invest = true;
    if (DECOR_SET.has(x.label)) c.decor = true;
  }
}

/** 정산서 금액 계산 (picked 공제·탈세 포함) */
export function billAmount(state, bill = state.tax?.bill) {
  if (!bill) return null;
  const base = Math.round(Math.max(0, bill.net) * bill.rate);
  const picks = TAX_DEDUCTIONS.filter((d) => bill.eligible[d.id] && (bill.picked[d.id] || state.tax?.hired)).length;
  const deduct = Math.round(base * TAX.deduct * picks);
  const books = bill.books ? Math.round((base - deduct) * TAX.books.refund) : 0;
  const honest = Math.max(0, base - deduct - books);
  const cap = taxCap(state);
  const cut = bill.evaded ? Math.round(honest * TAX.evade.cut) : 0;
  const due = Math.min(Math.max(0, honest - cut), cap);
  // evaded = 줄여 적어서 실제로 덜 낸 몫. 잔고 한도 때문에 어차피 면제될 몫은 넣지 않는다
  // (한도에 걸린 가게가 아낀 것도 없이 가산세만 크게 쌓이던 문제, 12-18 점검)
  const evaded = Math.min(honest, cap) - due;
  const full = honest - evaded;
  const capCut = full - due;
  return { base, deduct, picks, books, evaded, full, capCut, due };
}

/** 하루가 넘어간 뒤(completeDay, day += 1 이후): 기한 지난 정산서 자동 신고 → 새 시즌이면 정산서 발행 */
export function taxRollover(state, { rankTier = 0, rand = Math.random } = {}) {
  let t = ensureTax(state);
  const out = { filed: null, billed: null };
  if (t.bill && state.day > t.bill.dueDay) out.filed = fileTax(state, { auto: true, rand });
  t = state.tax; // fileTax 가 ensureTax 로 state.tax 를 새 객체로 바꾼다
  if (weekOf(state.day) !== t.cur.week) {
    const c = t.cur;
    // 아직 안 낸 정산서가 있으면 새 정산서로 덮기 전에 자동 신고한다 (12-18 버그: 가게를 비워 두면 그 가게 날짜는 멈추는데
    // 시즌은 달력으로 넘어가서, 돌아온 날 새 정산서가 안 낸 정산서를 덮어 세금이 사라졌다. 가게 하나면 기한이 먼저 와서 생기지 않는다)
    if (c.days > 0 && t.bill && !out.filed) { out.filed = fileTax(state, { auto: true, rand }); t = state.tax; }
    if (c.days > 0) {
      const rate = taxRate(bracketRev(state, c));
      t.bill = {
        week: c.week, season: c.season, rev: c.rev, net: c.net, rate, days: c.days,
        books: c.profitDays >= TAX.books.profitDays - (c.holidays | 0),
        eligible: { invest: c.invest, wage: c.wage, decor: c.decor },
        picked: {}, dueDay: state.day + TAX.fileDays - 1,
        offer: rankTier >= TAX.octopus.minRankTier && Math.round(Math.max(0, c.net) * rate) > 0,
        evaded: false,
      };
      out.billed = t.bill;
    }
    t.cur = freshCur(state);
  }
  return out;
}

export function taxSeasonName(bill) {
  return `${SEASON_NAMES[(bill?.season | 0) % 4]} 시즌`;
}

/** 직접 신고 화면: 공제 칸 켜고 끄기 (그 시즌에 쓴 항목만) */
export function toggleDeduction(state, id) {
  const b = ensureTax(state).bill;
  if (!b || !b.eligible[id]) return { ok: false };
  b.picked[id] = !b.picked[id];
  return { ok: true, on: b.picked[id] };
}

/** 문어 세무사의 수상한 제안 수락 / 거절 */
export function acceptEvasion(state) {
  const b = ensureTax(state).bill;
  if (!b || !b.offer || b.evaded) return { ok: false };
  b.evaded = true;
  return { ok: true };
}
export function declineEvasion(state) {
  const b = ensureTax(state).bill;
  if (!b || !b.offer) return { ok: false };
  b.offer = false;
  return { ok: true };
}

export function canHireOctopus(state, rankTier) {
  const t = ensureTax(state);
  if (t.hired) return { ok: false, reason: "already" };
  if (rankTier < TAX.octopus.minRankTier) return { ok: false, reason: "rank" };
  if ((state.gold || 0) < TAX.octopus.hire) return { ok: false, reason: "gold" };
  return { ok: true };
}
export function hireOctopus(state, rankTier) {
  const chk = canHireOctopus(state, rankTier);
  if (!chk.ok) return chk;
  state.gold -= TAX.octopus.hire;
  recordOutsideCash(state, "문어 세무사 고용", -TAX.octopus.hire);
  state.tax.hired = true;
  return { ok: true };
}

/** 신고(직접 또는 자동). 낼 돈은 잔고의 15%까지만(billAmount.capCut 만큼 면제, 세금 때문에 폐업하지 않게). 가산세는 예외 */
export function fileTax(state, { auto = false, rand = Math.random } = {}) {
  const t = ensureTax(state);
  const b = t.bill;
  if (!b) return null;
  const a = billAmount(state, b);
  const fee = t.hired && a.base > 0 ? TAX.octopus.fee : 0;
  // 지난번에 줄여 적은 게 있으면 이번 신고 때 적발 판정 (이번 신고의 탈세는 다음부터)
  let penalty = 0;
  if (t.risk > 0 && t.evadedSum > 0 && rand() < t.risk) {
    penalty = Math.round(t.evadedSum * TAX.evade.penalty);
    t.risk = 0;
    t.evadedSum = 0;
  }
  const paid = Math.min(a.due, Math.max(0, Math.floor(state.gold || 0)));
  state.gold -= paid;
  if (paid) recordOutsideCash(state, "세금 납부", -paid);
  if (fee) { state.gold -= fee; recordOutsideCash(state, "문어 세무사 수수료", -fee); }
  if (penalty) { state.gold -= penalty; recordOutsideCash(state, "세금 가산세", -penalty); }
  if (b.evaded) {
    t.risk = Math.min(1, t.risk + TAX.evade.risk);
    t.evadedSum += a.evaded;
    t.streak = 0;
    t.loyalSum = 0;
    t.honest = 0;
    if (state.meta) state.meta.taxHonest = 0; // 성실 납세 칭호는 사장님 기준으로 센다 (어느 가게에서 줄여 적어도 처음부터, 사용자 결정 12-18)
  } else {
    t.streak += 1;
    t.loyalSum += paid;
    // 자동 신고·세금 0 시즌은 세지 않지만 끊지도 않는다 (매 시즌 챙기라는 압박 없이 누적)
    if (!auto && a.base > 0) {
      if (state.meta) state.meta.taxHonest = (state.meta.taxHonest ?? t.honest) + 1;
      t.honest += 1;
    }
  }
  // 성실 납세: 4시즌 연속(탈세 없이) 신고하면 그 4시즌 세금의 10% 환급
  let loyal = 0;
  if (t.streak > 0 && t.streak % TAX.loyal.seasons === 0) {
    loyal = Math.round(t.loyalSum * TAX.loyal.refund);
    t.loyalSum = 0;
    if (loyal) { state.gold += loyal; recordOutsideCash(state, "성실 납세 환급", loyal); }
  }
  t.paidTotal += paid + fee + penalty - loyal;
  t.filings += 1;
  t.last = {
    week: b.week, season: b.season, auto, rate: b.rate, rev: b.rev, net: b.net,
    base: a.base, deduct: a.deduct, books: a.books, evaded: a.evaded, paid, waived: a.full - paid, capCut: a.capCut,
    fee, penalty, loyal, streak: t.streak,
  };
  t.bill = null;
  return t.last;
}

/** 경영 탭 한 줄 요약 */
export function taxSummary(state) {
  const t = ensureTax(state);
  if (t.bill) {
    const a = billAmount(state, t.bill);
    return { kind: "bill", due: a.due, daysLeft: Math.max(0, t.bill.dueDay - state.day + 1), bill: t.bill, amount: a };
  }
  const c = t.cur;
  const rate = taxRate(bracketRev(state, c));
  const raw = Math.round(Math.max(0, c.net) * rate);
  const est = Math.min(raw, taxCap(state)); // 지금 잔고 기준 (한도 적용)
  return { kind: "season", estimate: est, estimateRaw: raw, rate, daysToBill: 7 - ((Math.max(1, state.day | 0) - 1) % 7), cur: c };
}
