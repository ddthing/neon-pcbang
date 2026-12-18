// 타이쿤 v3 경제: 일일 장부(P&L), 하루 운영비(영업 시작 때 선불), 유예, 긴급 대출, 폐업 판정.
// 12-09 개편: 마감 때 빠지는 돈이 없다 — 운영비는 payOpeningCosts 가 문 열 때 한 번에 뺀다. 마이너스 이자·구매 전 경고(buyGuard)는 삭제.
// 순수 모듈 — DOM 없음. 엔진과 서로 import 하지만 최상위에서는 상대 모듈 값을 쓰지 않는다.
import { BALANCE } from "./tycoon-balance.mjs";
import { ZONES, STAFF_TYPES, STAFF_MULTI_MULT, FURNITURE_CATALOG, activeZoneSeats } from "./tycoon-engine.mjs";
import { hasPerk } from "./tycoon-achievements.mjs";
import { wageFactor, shiftWageFactor, shiftBlocks } from "./tycoon-staffmgmt.mjs";
import { floor2DailyUpkeep } from "./tycoon-floors.mjs";
import { rankFloorDailyUpkeep } from "./tycoon-rank-floor.mjs";
import { esportsDailySalary } from "./tycoon-esports.mjs";
import { districtOf, missedSummary, satLossSummary, gameDef } from "./tycoon-market.mjs";
import { menuSalesSummary } from "./tycoon-snackbar.mjs";
import { rankRentMult } from "./tycoon-scaling.mjs";
import { scenarioDailyCharges, applyScenarioCharges, canTakeShark, SHARK } from "./tycoon-scenarios.mjs";

export const INCOME_KEYS = ["pc", "snack", "floor2", "tip", "quest", "other"];
export const EXPENSE_KEYS = ["rent", "power", "maint", "wage", "cogs", "event", "interest", "loan"];

export const INCOME_LABELS = {
  pc: "PC 요금", snack: "매점 매출", floor2: "2층 놀이공간", tip: "팁", quest: "미션·출석", other: "이벤트·기타",
};
export const EXPENSE_LABELS = {
  rent: "임대료", power: "전기세", maint: "유지비 (PC, 방음, 위층)", wage: "알바 일급",
  cogs: "매점 원가", event: "이벤트 비용", interest: "마이너스 이자", loan: "대출 상환",
};

export function freshLedger(openingGold = null) {
  return {
    openingGold, // 전날 정산 직후(또는 새 매장 개업 시) 보유 골드
    inc: { pc: 0, snack: 0, floor2: 0, tip: 0, quest: 0, other: 0 },
    exp: { rent: 0, power: 0, maint: 0, wage: 0, cogs: 0, event: 0, interest: 0, loan: 0 },
    paidLive: 0, // 이미 골드에서 빠진 지출 (영업 시작 때 낸 하루 운영비 + 매점 원가·재고·이벤트)
    openPaid: false, // 오늘 하루 운영비(임대료·전기·유지비·일급·대출 상환)를 냈는지
    open: null, // 낸 운영비 내역 { total, rent, power, maint, wage, loan, nightBase, grace, ... }
    guests: 0, served: 0, cleaned: 0, repaired: 0, perfect: 0,
    lost: 0, lostBy: { dirty: 0, order: 0, repair: 0, walkout: 0, price: 0 },
    repairRefundGold: 0, // 블루스크린 방치로 받지 못한(환불한) PC 요금 합계 — 수입에는 이미 빠져 있다
    menuSales: {},
    targets: null,
    satSum: 0, satN: 0,
    peakGuests: 0, peakNeglect: 0,
    manual: 0,
    // Phase 2
    noiseComplaints: 0, noiseByZone: {},
    nightInc: 0, nightRan: false, fullTurned: 0, fullHouse: false, breakdowns: 0,
    stockouts: 0,
    minGold: null,
    satWhy: {}, // v4: 만족도 원인별 하루 합계
    outsideLog: [],
  };
}

export function freshEcon(day = 1) {
  return {
    openDay: day,          // 새 매장 개업일 (개업 유예 기준). 마이그레이션 세이브는 null
    migrationCloses: null, // 마이그레이션 후 정산 횟수 (null = 해당 없음)
    history: [],
    profitStreak: 0,
    negSinceDay: null,     // 잔고가 처음 음수가 된 정산일
    lowestGold: 0,
    loan: null,            // { remaining, perDay }
    loanUsed: false,
  };
}

/** 원장에 수입 기록 (골드 반영은 호출자가) */
export function ledgerIncome(state, key, amt) {
  if (!amt || !state?.ledger?.inc) return;
  state.ledger.inc[key] = (state.ledger.inc[key] || 0) + amt;
}

/** 정산 장부(영업 수입/지출) 외 현금 변동을 항목별로 기록 */
export function recordOutsideCash(state, label, amt) {
  if (!amt || !state?.ledger) return;
  if (!Array.isArray(state.ledger.outsideLog)) state.ledger.outsideLog = [];
  const prev = state.ledger.outsideLog.find((x) => x.label === label);
  if (prev) prev.amt += amt;
  else state.ledger.outsideLog.push({ label, amt });
}

/** 주문 엔진은 가격 때문에 포기한 손님당 한 번 호출한다. */
export function recordPriceWalkout(state, _details = {}) {
  const ledger = state.ledger ??= freshLedger();
  const lostBy = ledger.lostBy ??= {};
  ledger.lost = (ledger.lost ?? 0) + 1;
  lostBy.price = (lostBy.price ?? 0) + 1;
  return lostBy.price;
}

/** 영업 중 즉시 차감되는 지출 (매점 원가) */
export function payLive(state, key, amt) {
  if (!amt) return;
  state.ledger.exp[key] = (state.ledger.exp[key] || 0) + amt;
  state.ledger.paidLive += amt;
  state.gold -= amt;
}

export function cogsRate(state, recipeId) {
  let rate = BALANCE.cogsRate;
  if (hasPerk(state, "chef")) rate -= 0.05;
  if ((state.recipes?.[recipeId] || 0) >= 5 && state.meta?.unlocks?.buffs?.includes("masterRecipe")) {
    rate -= BALANCE.masterRecipeCogsCut;
  }
  return Math.max(0.1, rate);
}

export function staffDailyWage(typeId, lv) {
  if (!lv) return 0;
  const base = BALANCE.wage[typeId] || 0;
  return Math.round(base * (1 + BALANCE.wageLvStep * (lv - 1)));
}

/** 오늘 적용되는 유예 배율 */
export function graceFactors(state) {
  let rent = 1;
  let fixed = 1;
  const econ = state.econ || {};
  if (econ.openDay != null) {
    const idx = state.day - econ.openDay;
    if (idx >= 0 && idx < BALANCE.newStoreRentFactor.length) rent = BALANCE.newStoreRentFactor[idx];
  }
  if (econ.migrationCloses != null && econ.migrationCloses < BALANCE.migrationCostFactor.length) {
    fixed = BALANCE.migrationCostFactor[econ.migrationCloses];
  }
  // 두 유예가 겹치면 작은 쪽
  return { rent: Math.min(rent, fixed), fixed };
}

/** 알바별 관리 키와 하루 기본 일급 (다중 고용 누진 포함, 교대·결근 배율 적용 전) */
export function staffWageRows(state) {
  const rows = [];
  for (const s of STAFF_TYPES) {
    const entries = (state.staffRoster || []).filter((r) => r.type === s.id);
    if (entries.length > 0) {
      entries.forEach((r, idx) => {
        const mult = STAFF_MULTI_MULT[idx] || STAFF_MULTI_MULT[STAFF_MULTI_MULT.length - 1];
        rows.push({ key: r.mgmtKey || s.id, base: Math.round(staffDailyWage(s.id, r.lv || 1) * mult) });
      });
    } else {
      rows.push({ key: s.id, base: staffDailyWage(s.id, state.staffHired?.[s.id] || 0) });
    }
  }
  return rows;
}

/** 하루 고정비 (임대료·전기·유지비·일급). 영업 시작 때 한 번에 낸다 (payOpeningCosts) */
export function computeFixedCosts(state) {
  const unlocked = new Set(state.unlockedZones || ["starter"]);
  const g = graceFactors(state);
  let rent = 0, powerBase = 0, maint = 0;
  for (const z of ZONES) {
    if (!unlocked.has(z.id)) continue;
    const tier = Math.max(1, Math.min(3, state.zonePcTier?.[z.id] || 1));
    rent += BALANCE.rent[z.id] || 0;
    const seatN = activeZoneSeats(state, z).length;
    powerBase += BALANCE.powerBasePerSeat[tier - 1] * seatN;
    maint += BALANCE.maintPerSeat[tier - 1] * seatN;
  }
  // 방음 가구 유지비 · 화이트노이즈 전기 · 2층 시설 유지비
  for (const f of state.placedFurniture || []) {
    maint += BALANCE.furnitureUpkeep[f.itemId] || 0;
    powerBase += BALANCE.furniturePower[f.itemId] || 0;
  }
  rent *= rankRentMult(state); // 장기 스케일링: 이름난 가게일수록 임대료가 오른다
  maint += floor2DailyUpkeep(state);
  maint += rankFloorDailyUpkeep(state);
  if (state.event?.id === "heatwave" && state.event.day === state.day) powerBase *= BALANCE.events.heatwave.powerMult;

  // 일급: 로스터 다중 고용 누진 배율(1.0 / 1.5 / 2.0) · 교대 · 결근 · 당일 해고자 일급 보전 · 심야 영업 수당
  let wage = state.firedWageToday || 0;
  let staffWage = 0; // 심야 수당 기준: 자정 뒤(night 블록)에도 일하는 알바 일급만 (주간 전담·해고자·선수 연봉 제외, 12-18 점검)
  for (const row of staffWageRows(state)) {
    const w = row.base * wageFactor(state, row.key);
    wage += w;
    if (w && shiftBlocks(state, row.key).includes("night")) staffWage += w;
  }
  wage += esportsDailySalary(state); // e스포츠 선수 연봉

  const d = districtOf(state);
  const rentFactors = [];
  if (d?.rent && d.rent !== 1) {
    rent *= d.rent; // 상권 임대료
    const pct = Math.round((d.rent - 1) * 100);
    rentFactors.push(`${d.name} ${pct > 0 ? "+" : "−"}${Math.abs(pct)}%`);
  }
  const rentBeforeLease = Math.round(rent * g.rent);
  if (hasPerk(state, "lease")) {
    rent *= 0.9;
    rentFactors.push("장기 임대 −10%");
  }
  const rentFinal = Math.round(rent * g.rent);
  const rentDiscountAmt = Math.max(0, rentBeforeLease - rentFinal);
  const powerFactors = [];
  const powerMult = hasPerk(state, "bios") ? 0.85 : 1;
  if (powerMult < 1) powerFactors.push("저전력 BIOS −15%");
  const powerBeforeBios = Math.round(powerBase * g.fixed);
  const powerFinal = Math.round(powerBase * g.fixed * powerMult);
  const powerDiscountAmt = Math.max(0, powerBeforeBios - powerFinal);
  return {
    rent: rentFinal,
    rentDiscountAmt,
    powerBase: powerFinal,
    powerDiscountAmt,
    maint: Math.round(maint * g.fixed),
    wage: Math.round(wage * g.fixed),
    nightBase: Math.round(staffWage * g.fixed * BALANCE.night.wageAllowance), // 자정을 넘기면 내는 심야 수당
    grace: g,
    rentFactors,
    powerFactors,
  };
}

/** 놓인 방음 가구 일일 유지비 합 (UI 표시용) */
export function furnitureUpkeepTotal(state) {
  let t = 0;
  for (const f of state.placedFurniture || []) t += (BALANCE.furnitureUpkeep[f.itemId] || 0) + (BALANCE.furniturePower[f.itemId] || 0);
  return t;
}

export function furnitureDef(id) {
  return FURNITURE_CATALOG.find((f) => f.id === id);
}

const sum = (o) => Object.values(o).reduce((a, b) => a + (Number(b) || 0), 0);

// 매출은 유료 서비스 수입으로 집계한다. 미션 보상이나 팁은 수입과 손익에는 포함된다.
const sales = ({ pc = 0, snack = 0, floor2 = 0 } = {}) => pc + snack + floor2;
const historyIncome = ({ i } = {}) => ({ pc: i?.[0] ?? 0, snack: i?.[1] ?? 0, floor2: i?.[2] ?? 0 });
const historyOf = (state) => Array.isArray(state.econ?.history) ? state.econ.history : [];

function trendTotals(rows) {
  let rev = 0, net = 0, guests = 0, satSum = 0, satDays = 0;
  for (const row of rows) {
    rev += row.rev;
    net += row.net;
    guests += row.guests;
    if (row.sat !== null) {
      satSum += row.sat;
      satDays += 1;
    }
  }
  return { rev, net, guests, sat: satDays ? Math.round(satSum * 10 / satDays) / 10 : null };
}

function trendDelta(current, previous) {
  if (!current || !previous) return null;
  return {
    rev: current.rev - previous.rev,
    net: current.net - previous.net,
    guests: current.guests - previous.guests,
    sat: current.sat === null || previous.sat === null ? null : Math.round((current.sat - previous.sat) * 10) / 10,
  };
}

/** 완료한 영업일만 차트에 포함한다. 직전 구간과 길이가 같을 때 기간 증감을 계산한다. */
export function periodTrend(state, days = 7) {
  const windowDays = Number.isInteger(days) && days > 0 ? Math.min(days, BALANCE.historyDays) : 7;
  const rows = historyOf(state).map((entry) => ({
    day: entry.d,
    rev: sales(historyIncome(entry)),
    net: entry.net ?? 0,
    guests: entry.g ?? 0,
    sat: Number.isFinite(entry.sat) ? entry.sat : null,
  }));
  const series = rows.slice(-windowDays);
  const previousSeries = rows.slice(-2 * windowDays, -windowDays);
  const totals = trendTotals(series);
  const previousTotals = previousSeries.length ? trendTotals(previousSeries) : null;
  return {
    days: windowDays, series, totals, previousTotals,
    dayDelta: trendDelta(rows.at(-1), rows.at(-2)),
    periodDelta: previousSeries.length === series.length ? trendDelta(totals, previousTotals) : null,
  };
}

/** 개점 시 반환값을 ledger.targets에 저장하면 그날 목표가 고정된다. */
export function buildDailyTargets(state) {
  const recent = historyOf(state).slice(-7);
  const unlocked = state.unlockedZones || ["starter"];
  const seats = ZONES.reduce((count, zone) => count + (unlocked.includes(zone.id) ? activeZoneSeats(state, zone).length : 0), 0);
  const dailyAverage = (read, fallback) => recent.length ? recent.reduce((total, day) => total + read(day), 0) / recent.length : fallback;
  const measured = recent.filter((day) => Number.isFinite(day.sat));
  const sat = measured.length ? measured.reduce((total, day) => total + day.sat, 0) / measured.length + 3 : 70;
  const goldGoal = (average, floor) => Math.max(floor, Math.ceil(average * 1.1 / 10) * 10);
  return {
    revGoal: goldGoal(dailyAverage((day) => sales(historyIncome(day)), seats * 45), 100),
    guestsGoal: Math.max(4, Math.ceil(dailyAverage((day) => day.g ?? 0, seats * 2) * 1.1)),
    satGoal: Math.max(65, Math.min(90, Math.round(sat))),
    snackGoal: goldGoal(dailyAverage((day) => historyIncome(day).snack, seats * 8), 20),
  };
}

/** 실적이 없는 만족도는 null이다. pct는 초과 달성도 그대로 보여 준다. */
export function compareSettlementToTargets(state, preview) {
  const targets = state.ledger?.targets ?? preview.targets ?? buildDailyTargets(state);
  const measure = (actual, goal) => ({
    actual, goal, pct: actual === null ? null : Math.round(actual * 100 / goal),
    achieved: actual !== null && actual >= goal,
    delta: actual === null ? null : actual - goal,
  });
  return {
    rev: measure(sales(preview.inc), targets.revGoal),
    guests: measure(preview.guests ?? 0, targets.guestsGoal),
    sat: measure(preview.avgSat ?? null, targets.satGoal),
    snack: measure(preview.inc?.snack ?? 0, targets.snackGoal),
    priceLost: preview.lostBy?.price ?? state.ledger?.lostBy?.price ?? 0,
  };
}

function diagnose(s) {
  const out = [];
  const lb = s.lostBy;
  const causes = [
    ["dirty", lb.dirty, `청소가 밀려 입장 전에 손님 ${lb.dirty}명이 돌아갔어요`],
    ["repair", lb.repair, `블루스크린 방치로 ${lb.repair}명에게 PC 요금을 환불했어요`],
    ["order", lb.order, `주문을 못 받은 손님 ${lb.order}명이 불만을 안고 떠났어요`],
    ["price", lb.price, `매점 가격 때문에 손님 ${lb.price}명이 주문을 포기했어요`],
    ["walkout", lb.walkout || 0, `만족도가 바닥난 손님 ${lb.walkout || 0}명이 중간에 자리를 떴어요`],
  ].filter((c) => c[1] > 0).sort((a, b) => b[1] - a[1]);
  for (const c of causes.slice(0, 2)) out.push(c[2]);
  if (s.noiseComplaints > 0) {
    const worst = Object.entries(s.noiseByZone || {}).sort((a, b) => b[1] - a[1])[0];
    const zn = ZONES.find((z) => z.id === worst?.[0])?.name || "일부 구역";
    out.push(`${zn}에서 소음 불만 ${s.noiseComplaints}건. 구역 사이에 방음 파티션을 세워 보세요`);
  }
  // v4: 놓친 수요(사양 부족으로 돌아간 손님)와 만족도를 가장 깎은 원인
  if (s.missed?.top?.count >= 3) {
    const g = s.missed.top.game;
    const action = s.maxPcTier >= g.minTier ? `지금은 권장 PC Lv.${g.minTier} 이상을 갖췄어요` : `권장 사양은 PC Lv.${g.minTier}예요. 배치에서 구역의 PC를 업그레이드할 수 있어요`;
    out.push(`'${g.name}' 손님 ${s.missed.top.count}명이 당시 사양을 보고 돌아갔어요. ${action}`);
  }
  const worstWhy = (s.satLoss || []).find((r) => ["spec", "theme", "checkout", "outage"].includes(r.key));
  if (worstWhy?.key === "spec") out.push(`PC 사양이 모자라 만족도가 ${Math.abs(worstWhy.delta)}점 깎였어요. 유행 게임 권장 사양을 봐 주세요`);
  else if (worstWhy?.key === "theme") out.push(`전용석에 다른 게임 손님이 앉아 만족도가 ${Math.abs(worstWhy.delta)}점 깎였어요. 전용석을 다시 정해 보세요`);
  else if (worstWhy?.key === "checkout") {
    const canKiosk = (s.projectedGold ?? 0) >= (BALANCE.autoKioskCost || 450);
    out.push(canKiosk
      ? `계산을 기다리다 만족도가 ${Math.abs(worstWhy.delta)}점 깎였어요. 카운터를 자주 비우거나 키오스크를 들여 보세요`
      : `계산을 기다리다 만족도가 ${Math.abs(worstWhy.delta)}점 깎였어요. 손님이 나가기 전에 카운터를 비워 주세요`);
  }
  if (s.fullTurned >= 3) out.push(`자리가 꽉 차서 그냥 돌아간 손님 ${s.fullTurned}명. 자리를 늘릴 때예요`);
  if (s.stockouts > 0) out.push(`재료가 떨어져 급하게 ${s.stockouts}번 채웠어요 (원가 55%). 아침에 넉넉히 사 두세요`);
  if (s.inc.snack >= 100 && s.cogsRatio > 0.42) out.push(`매점 원가율이 ${Math.round(s.cogsRatio * 100)}%예요. 비싼 메뉴 레시피를 올려 보세요`);
  // 손으로 다 챙기느라 바쁜 사장님께: 알바는 길게 보면 손해가 아니다 (12-13 사용자 「숙제처럼 느끼지 않게」)
  const handMissed = (s.lostBy?.order || 0) + (s.lostBy?.repair || 0) + (s.lostBy?.dirty || 0);
  if (s.noStaff && handMissed >= 4) out.push(`손이 모자라 놓친 손님 ${handMissed}명. 알바를 들이면 알아서 챙겨요`);
  if (s.incTotal > 0 && s.exp.wage > s.incTotal * 0.35) out.push("인건비가 매출의 35%를 넘었어요. 일에 비해 알바가 많은 것 같아요");
  if (s.incTotal > 0 && s.exp.rent > s.incTotal * 0.4) out.push("임대료에 비해 매출이 적어요. 자리가 더 빨리 돌게 해 보세요");
  if (s.avgSat !== null && s.avgSat < 60) out.push(`평균 만족도 ${s.avgSat}%. 손님이 부르면 더 빨리 가 보세요`);
  if (!out.length) out.push(s.net >= 0 ? "막힌 데 없이 무난한 하루였어요" : "손님이 너무 적었어요. 붐비는 시간엔 자리를 비워 두세요");
  return out.slice(0, 4);
}

/**
 * 하루 운영비 (상태 변경 없음): 임대료·전기·유지비·일급 + 대출 상환.
 * 「영업 시작 −○G」 버튼에 보이는 숫자와 실제로 빠지는 돈이 같다.
 */
export function openingCosts(state) {
  const fixed = computeFixedCosts(state);
  const loan = state.econ?.loan;
  // 긴급 대출: 매일 정해진 만큼 (불굴 특성이면 절반씩 천천히)
  const perDay = loan ? Math.round(loan.perDay * (hasPerk(state, "grit") ? 0.5 : 1)) : 0;
  const bank = loan && loan.remaining > 0 ? Math.min(perDay, loan.remaining) : 0;
  const scenarioCharges = scenarioDailyCharges(state); // 시나리오 빚(묵은 빚 · 사채)
  const loanPay = bank + scenarioCharges.total;
  return {
    rent: fixed.rent, power: fixed.powerBase, maint: fixed.maint, wage: fixed.wage, loan: loanPay,
    total: fixed.rent + fixed.powerBase + fixed.maint + fixed.wage + loanPay,
    bank, scenarioCharges, fixed,
  };
}

/**
 * 폐업선 (12-10 사용자 「비례형 A」): 하루 운영비(임대료·전기·유지비·일급) 1일치, 최소 BALANCE.debtLimit(−500G).
 * 후반 하루 운영비가 2,000G대인데 −500G는 그 4분의 1도 안 돼, 손님이 준 날 이틀이면 폐업했다(파산 점검 시뮬).
 * 초반(하루 78~238G)은 −500G 그대로. 시나리오 판은 설계한 고정 −500G 를 쓴다.
 * 반환은 음수(예: −2,180).
 */
export function debtLimitFor(state) {
  const base = BALANCE.debtLimit;
  if (!state || state.scenario) return base;
  const f = computeFixedCosts(state);
  const daily = Math.round((f.rent || 0) + (f.powerBase || 0) + (f.maint || 0) + (f.wage || 0));
  return Math.min(base, -daily);
}

/** 영업 시작 때 내는 운영비 항목 (정산서·영수증이 같은 묶음을 쓴다) */
export const OPENING_COST_KEYS = ["rent", "power", "maint", "wage", "loan"];

/**
 * 오늘 운영비가 어제 낸 것과 얼마나 다른지 (12-10 뮤즈 리포트: 유지비가 430G → 504G 로 왜 올랐는지 안 보임).
 * 어제 장부(econ.history 마지막 줄이 어제일 때)가 없거나 같으면 null. parts 는 달라진 항목만.
 */
export function openingCostChange(state, c = openingCosts(state)) {
  const last = state?.econ?.history?.at?.(-1);
  if (!last || last.d !== (state.day || 0) - 1 || !Array.isArray(last.e)) return null;
  const parts = [];
  for (const key of OPENING_COST_KEYS) {
    const before = Math.round(last.e[EXPENSE_KEYS.indexOf(key)] || 0);
    const delta = Math.round(c[key] || 0) - before;
    if (delta) parts.push({ key, label: EXPENSE_LABELS[key], delta });
  }
  if (!parts.length) return null;
  return { total: parts.reduce((a, x) => a + x.delta, 0), parts };
}

/** 오늘 운영비를 이미 냈으면 0, 아니면 낼 금액 (HUD 「영업 시작」 버튼용) */
export function openingDue(state) {
  if (!state?.ledger || state.ledger.openPaid || state.closure) return 0;
  return openingCosts(state).total;
}

/**
 * 영업 시작: 하루 운영비를 골드에서 바로 뺀다 (하루에 한 번).
 * 마감 때 빠지는 돈이 없도록 — 화면의 골드가 언제나 진짜 내 돈이다.
 */
export function payOpeningCosts(state) {
  const L = state?.ledger;
  if (!L || L.openPaid || state.closure) return null;
  const c = openingCosts(state);
  L.exp.rent = c.rent;
  L.exp.power = c.power; // 옛 세이브에 쌓여 있던 사용량 기록은 버린다 (전기는 이제 좌석당 정액)
  L.exp.maint = c.maint;
  L.exp.wage = c.wage;
  L.exp.loan = c.loan;
  L.exp.interest = 0;
  L.paidLive = (L.paidLive || 0) + c.total;
  state.gold -= c.total;
  L.openPaid = true;
  L.open = {
    total: c.total, rent: c.rent, power: c.power, maint: c.maint, wage: c.wage, loan: c.loan,
    nightBase: c.fixed.nightBase, grace: c.fixed.grace,
    rentFactors: c.fixed.rentFactors, rentDiscountAmt: c.fixed.rentDiscountAmt || 0,
    powerFactors: c.fixed.powerFactors, powerDiscountAmt: c.fixed.powerDiscountAmt || 0,
    scenarioCharges: c.scenarioCharges,
    // 문 열 때 값을 치른 것: 알바별 교대 배율·근무 블록(영업 중 교대를 늘리면 차액을 받는다), 운영비를 깎아 준 특성(오늘은 못 뺀다)
    wageFactor: {}, wageBlocks: {},
    costPerks: ["lease", "bios"].filter((id) => hasPerk(state, id)),
  };
  for (const row of staffWageRows(state)) {
    if (!row.base) continue;
    L.open.wageFactor[row.key] = shiftWageFactor(state, row.key);
    L.open.wageBlocks[row.key] = shiftBlocks(state, row.key);
  }
  if (c.scenarioCharges.total) applyScenarioCharges(state, c.scenarioCharges);
  const loan = state.econ?.loan;
  if (loan && c.bank) {
    loan.remaining -= c.bank;
    if (loan.remaining <= 0) state.econ.loan = null;
  }
  state.firedWageToday = 0; // 영업 전에 내보낸 알바의 오늘 일급은 방금 운영비에 들어갔다
  return c;
}

/** 자정을 넘겨 심야 영업을 하면 그 순간 심야 수당을 낸다 (하루에 한 번). 낸 금액을 돌려줌 */
export function payNightCost(state) {
  const L = state?.ledger;
  if (!L || L.nightRan) return 0;
  L.nightRan = true;
  const amt = Math.max(0, Math.round(L.open?.nightBase ?? computeFixedCosts(state).nightBase));
  if (amt) payLive(state, "wage", amt);
  return amt;
}

/**
 * 오늘 장부 미리보기 (상태 변경 없음).
 * 식은 하나: 시작 잔고 + 번 돈 − 운영비 ± 그 밖(산 것·받은 것) = 마감 잔고.
 * 운영비는 영업 시작 때 이미 냈으므로 마감 때 골드에서 더 빠지는 돈은 없다 (마감 미션 보상만 더해진다).
 * closeQuests: [{ id, title, ok, gold }] — 마감 판정형 미션 결과 (엔진이 넘겨줌)
 */
export function previewBooks(state, closeQuests = []) {
  const L = state.ledger;
  // 아직 운영비를 안 낸 장부(영업 준비 중 · 옛 세이브): 낼 몫을 더해서 보여 준다
  const pending = L.openPaid ? null : openingCosts(state);
  const open = pending
    ? { grace: pending.fixed.grace, rentFactors: pending.fixed.rentFactors, rentDiscountAmt: pending.fixed.rentDiscountAmt || 0, powerFactors: pending.fixed.powerFactors, powerDiscountAmt: pending.fixed.powerDiscountAmt || 0, scenarioCharges: pending.scenarioCharges }
    : (L.open || {});
  const inc = { ...L.inc };
  const questGold = closeQuests.filter((q) => q.ok).reduce((a, q) => a + q.gold, 0);
  inc.quest += questGold;
  const exp = { ...L.exp };
  if (pending) {
    exp.rent = pending.rent; exp.power = pending.power; exp.maint = pending.maint; exp.wage = pending.wage; exp.loan = pending.loan;
  }
  exp.interest = 0; // 마이너스 이자는 없앴다 (옛 기록 자리만 남김)
  let wageWaiverAmt = 0;
  if (state.ads?.buffs?.wageWaiverDay === state.day && exp.wage > 0) {
    wageWaiverAmt = Math.min(150, exp.wage); // 이미 낸 일급을 마감 때 돌려받는다
    exp.wage -= wageWaiverAmt;
  }

  const incTotal = sum(inc);
  const expTotal = sum(exp);
  const net = incTotal - expTotal;
  const netBeforeFinance = incTotal - sum({ ...exp, interest: 0, loan: 0 });
  const liveAlready = L.paidLive || 0;
  const remainingExpenses = expTotal - liveAlready; // 평소 0 (급여 지원을 받으면 음수 = 환급, 운영비를 아직 안 냈으면 그만큼)
  const projected = Math.round(state.gold + questGold - remainingExpenses);
  const debtLimit = debtLimitFor(state);
  // 느긋 모드는 예전처럼 −499G 아래로 내려가지 않는다 (빚이 깊어지지 않게)
  const projectedGold = state.relaxed ? Math.max(projected, BALANCE.debtLimit + 1) : projected;
  const openingGold = Number.isFinite(L.openingGold) ? L.openingGold : null;
  const outsideLedger = openingGold === null ? null : state.gold - openingGold - sum(L.inc) + liveAlready;
  const rawLog = (L.outsideLog || []).filter((x) => x && x.amt);
  const logSum = rawLog.reduce((a, x) => a + x.amt, 0);
  const outsideItems = rawLog.map((x) => ({ ...x }));
  if (outsideLedger !== null && outsideLedger !== logSum) {
    outsideItems.push({ label: "기타 현금 변동", amt: outsideLedger - logSum });
  }
  const outsideSpent = outsideItems.reduce((a, x) => a + (x.amt < 0 ? -x.amt : 0), 0);
  const outsideGot = outsideItems.reduce((a, x) => a + (x.amt > 0 ? x.amt : 0), 0);
  const avgSat = L.satN ? Math.round(L.satSum / L.satN) : null;
  const cogsRatio = inc.snack > 0 ? exp.cogs / inc.snack : 0;
  const s = {
    day: state.day,
    inc, exp, incTotal, expTotal, net, netBeforeFinance,
    guests: L.guests, served: L.served, lost: L.lost, lostBy: { price: 0, ...L.lostBy },
    avgSat, cogsRatio, manual: L.manual, perfect: L.perfect,
    peakGuests: L.peakGuests, peakNeglect: L.peakNeglect,
    noiseComplaints: L.noiseComplaints || 0, noiseByZone: { ...(L.noiseByZone || {}) },
    nightInc: L.nightInc || 0, nightRan: Boolean(L.nightRan), fullTurned: L.fullTurned || 0, fullHouse: Boolean(L.fullHouse), breakdowns: L.breakdowns || 0, stockouts: L.stockouts || 0,
    missed: missedSummary(state), satLoss: satLossSummary(L),
    maxPcTier: Math.max(1, ...(state.unlockedZones || []).map((id) => state.zonePcTier?.[id] || 1)),
    quests: closeQuests,
    questGold,
    grace: open.grace || graceFactors(state),
    rentFactors: open.rentFactors || [],
    rentDiscountAmt: open.rentDiscountAmt || 0,
    powerFactors: open.powerFactors || [],
    powerDiscountAmt: open.powerDiscountAmt || 0,
    wageWaiverAmt,
    interestWaiverAmt: 0,
    paidLive: liveAlready,
    loanDeferred: false,
    scenarioCharges: open.scenarioCharges || { old: 0, shark: 0, total: 0 },
    pendingOpen: pending,
    openingGold,
    outsideLedger,
    outsideItems,
    outsideSpent,
    outsideGot,
    repairRefundGold: Math.max(0, Math.round(L.repairRefundGold || 0)),
    // 장부 변동 내역 합계: 시작 잔고 + 오늘 수입 − 이미 낸 지출 + 영업 외 현금 = 현재 보유 골드
    // 마감 미션 보상(questGold)은 incTotal 에 들어 있지만 아직 지급 전이라 보유 골드에는 없다 → 빼고 맞춘다
    receivedIncome: incTotal - questGold,
    ledgerTrailTotal: openingGold === null ? null : openingGold + (incTotal - questGold) - liveAlready + outsideItems.reduce((a, x) => a + x.amt, 0),
    cashBeforeSettlement: state.gold,
    remainingExpenses,
    beforeInterest: projected,
    debtAdjustment: projectedGold - projected,
    projectedGold,
    closure: !state.relaxed && projected <= debtLimit,
    debtLimit,
    relaxed: Boolean(state.relaxed),
    prevNet: state.econ?.history?.length ? state.econ.history[state.econ.history.length - 1].net : null,
    menuSales: menuSalesSummary(state),
    targets: { ...(L.targets ?? buildDailyTargets(state)) },
  };
  s.targetComparison = compareSettlementToTargets(state, s);
  s.priceLost = s.targetComparison.priceLost;
  s.noStaff = !Object.values(state.staffHired || {}).some(Boolean); // 알바 권유 진단용
  s.diagnostics = diagnose(s);
  return s;
}

/** 장부 확정: 마감 미션 보상 지급, 히스토리, 연속 기록. 폐업 여부를 돌려줌 */
export function applyBooks(state, s) {
  const econ = state.econ;
  const targets = s.targets ?? { ...(state.ledger?.targets ?? buildDailyTargets(state)) };
  const targetComparison = s.targetComparison ?? compareSettlementToTargets(state, s);
  const menuSales = s.menuSales ?? menuSalesSummary(state);
  state.gold = s.projectedGold;
  state.totalEarned += s.questGold;
  if (state.meta?.stats) state.meta.stats.earned += s.questGold;

  // 운영비를 안 낸 채 확정한 장부(엔진을 직접 부른 경우): 빚 잔액은 여기서 줄인다
  if (s.pendingOpen && state.ledger && !state.ledger.openPaid) {
    state.ledger.openPaid = true;
    if (s.pendingOpen.scenarioCharges?.total) applyScenarioCharges(state, s.pendingOpen.scenarioCharges);
    if (econ.loan && s.pendingOpen.bank) {
      econ.loan.remaining -= s.pendingOpen.bank;
      if (econ.loan.remaining <= 0) econ.loan = null;
    }
  }

  econ.profitStreak = s.net > 0 ? econ.profitStreak + 1 : 0;
  if (state.gold < 0 && econ.negSinceDay == null) econ.negSinceDay = state.day;
  econ.lowestGold = Math.min(econ.lowestGold ?? 0, state.gold - s.debtAdjustment);
  if (econ.migrationCloses != null) econ.migrationCloses += 1;

  econ.history.push({
    d: s.day,
    i: INCOME_KEYS.map((k) => Math.round(s.inc[k] || 0)),
    e: EXPENSE_KEYS.map((k) => Math.round(s.exp[k] || 0)),
    net: Math.round(s.net),
    sat: s.avgSat,
    g: s.guests,
    l: s.lost,
  });
  while (econ.history.length > BALANCE.historyDays) econ.history.shift();

  return { closure: s.closure, targets, targetComparison, menuSales, priceLost: targetComparison.priceLost };
}

/**
 * 긴급 대출은 사장님 한 명에 한 번 (가게마다 한 번씩 받던 것, 사용자 결정 12-18).
 * meta.loanUsed 가 사장님 기록, 예전 저장은 가게별 econ.loanUsed 도 본다
 */
export function ownerLoanUsed(state) {
  return Boolean(state?.econ?.loanUsed || state?.meta?.loanUsed
    || (Array.isArray(state?.branches) && state.branches.some((b) => b?.shop?.econ?.loanUsed)));
}

export function canTakeLoan(state) {
  return state.gold < 0 && !ownerLoanUsed(state) && !state.closure;
}

export function takeLoan(state) {
  if (!canTakeLoan(state)) return { ok: false };
  const L = BALANCE.loan;
  state.gold += L.amount;
  recordOutsideCash(state, "긴급 대출", L.amount);
  state.econ.loan = { remaining: L.perDay * L.days, perDay: L.perDay };
  state.econ.loanUsed = true;
  if (state.meta) state.meta.loanUsed = true;
  return { ok: true, amount: L.amount, total: L.perDay * L.days };
}

/** 축 14-6 사채 (시나리오 「빚더미 가게 살리기」 전용, 은행 긴급 대출을 쓴 뒤에만) */
export function takeShark(state) {
  const c = canTakeShark(state);
  if (!c.ok) return c;
  const sc = state.scenario;
  state.gold += SHARK.amount;
  recordOutsideCash(state, "사채 (수상한 명함)", SHARK.amount);
  sc.debts.shark = { principal: SHARK.amount, remaining: SHARK.perDay * SHARK.days, perDay: SHARK.perDay, day: state.day || 1 };
  sc.sharkUsed = true;
  return { ok: true, amount: SHARK.amount, total: SHARK.perDay * SHARK.days };
}

export function averageSat(state, days = 7) {
  const h = (state.econ?.history || []).slice(-days).filter((x) => x.sat != null);
  if (!h.length) return null;
  return h.reduce((a, x) => a + x.sat, 0) / h.length;
}
