// 축 14-2 시나리오 모드 + 축 14-6 사금융(시나리오에서 먼저 시험).
// 본편과 별개의 조건 플레이. 화면(tycoon-v2.js)은 본편 저장을 그대로 두고 시나리오 상태를 따로 저장한다(SCENARIO_KEY).
// 끝나면 칭호만 본편 meta 로 옮긴다. 실패해도 본편에 영향 없음, 재도전 자유.
// 수치 근거(12-08 시뮬 `scripts/sim-balance.mjs runLong` + init/afterDay 훅, 시드 7·11·23·31·47):
//   쉬움   알바 없이 7일 순이익 합계 — 대충(half) 1,785~2,446 · 보통(mid) 2,508~3,045 → 목표 1,500G (모두 성공)
//   보통   10일 중 매점 매출 ≥ 그날 임대료인 날 — half 4~6 · mid 7~8 → 목표 5일 (보통 플레이는 성공, 대충은 반반)
//   어려움 시작 −300 G · 묵은 빚 200 G×10일 · 임대료 면제 없음, 8시드 15일 (성공 / 8):
//          대충 — 대출 안 씀 2 · 은행만 7 · 은행+사채 5 (사채가 오히려 손해) · +회생 7
//          보통 — 대출 안 씀 7 · 은행만 8 · 은행+사채 8
//          (묵은 빚 250 G면 대충은 회생 없이 거의 전멸 → 200 G로 정함)
// 잎 모듈(아무것도 import 하지 않음): 업적(칭호 목록)·경제(빚 상환)·엔진(판정)이 최상위에서 써도 순환 import 가 생기지 않는다.
// 사채를 실제로 빌리는 takeShark 는 장부를 건드리므로 tycoon-economy.mjs 에 있다.

export const SCENARIO_TITLE_LINE = "scenario";

export const SCENARIOS = Object.freeze([
  {
    id: "solo_week", level: 1, levelLabel: "쉬움", name: "알바 없이 일주일", days: 7,
    desc: "알바를 한 명도 쓰지 않고 7일 동안 가게를 꾸려요.",
    goalText: "7일 순이익 합계 1,500 G 이상", goal: 1500,
    rules: { noStaff: true },
    title: { id: "나 홀로 사장", tier: "normal", desc: "알바 없이 일주일을 버틴 사장님 (시나리오)" },
  },
  {
    id: "snack_rent", level: 2, levelLabel: "보통", name: "매점으로 임대료 벌기", days: 10,
    desc: "PC 요금 말고 매점 매출만으로 임대료를 감당해 봐요.",
    goalText: "10일 안에 매점 매출이 그날 임대료 이상인 날 5일 (임대료를 내는 날만)", goal: 5,
    rules: {},
    title: { id: "매점의 달인", tier: "rare", desc: "매점 매출로 임대료를 벌어 낸 사장님 (시나리오)" },
  },
  {
    id: "debt_start", level: 3, levelLabel: "어려움", name: "빚더미 가게 살리기", days: 14,
    desc: "잔고 −300 G, 묵은 빚 상환 매일 200 G × 10일, 개업 임대료 면제 없음으로 시작해요. 급하면 은행 긴급 대출과 사채(수상한 명함)도 있어요.",
    goalText: "14일 안에 묵은 빚을 다 갚고 보유 골드 500 G 이상", goal: 500,
    startGold: -300, oldDebt: { perDay: 200, days: 10 }, noRentGrace: true, shark: true,
    rules: {},
    title: { id: "재기의 아이콘", tier: "legendary", desc: "빚더미 가게를 흑자로 돌려 낸 사장님 (시나리오)" },
  },
]);

// ── 14-6 사금융 (시나리오 「빚더미 가게 살리기」 전용) ─────────────────
// 가드레일: 좋은 선택지로 포장하지 않는다(수상한 말투·고금리 숫자 그대로 표기) · 결과는 확정 숫자(확률 없음) ·
// 파산 = 끝이 아니라 회생·재시작 · 은행 긴급 대출을 쓴 뒤에만 열린다(마지막 줄).
// 상환은 매일 영업 시작 때 하루 운영비와 함께 빠져나간다 (은행 긴급 대출도 12-09부터 같다).
export const SHARK = Object.freeze({ amount: 500, perDay: 100, days: 7 }); // 총 700 G = 이자 200 G (7일에 40%)
export const SHARK_TEXT = Object.freeze({
  name: "수상한 명함",
  pitch: "「사장님, 급하시죠? 서류 없이 바로 됩니다. 이자요? 에이, 그런 건 나중에…」",
  terms: () => `빌리는 돈 ${SHARK.amount} G · 내일부터 ${SHARK.days}일 동안 매일 ${SHARK.perDay} G (영업 시작 때 빠져나감) · 총 ${SHARK.perDay * SHARK.days} G 상환 = 이자 ${SHARK.perDay * SHARK.days - SHARK.amount} G (7일에 ${Math.round(((SHARK.perDay * SHARK.days) / SHARK.amount - 1) * 100)}%, 은행 긴급 대출의 약 ${sharkVsBank()}배)`,
});
// 은행 긴급 대출(400 G 빌려 480 G) 대비 이자율 배수 — 화면에 비교로 보여 준다
function sharkVsBank() {
  const bank = (60 * 8) / 400 - 1;
  const shark = (SHARK.perDay * SHARK.days) / SHARK.amount - 1;
  return Math.round(shark / bank);
}
/** 회생: 시나리오 한 판에 한 번. 잔고를 0으로 맞추고 사채는 남은 원금만, 이자 없이 7일에 나눠 갚는다 */
export const RESCUE = Object.freeze({ days: 7, onlyOnce: true });

export function scenarioDef(id) {
  return SCENARIOS.find((s) => s.id === id) || null;
}

/** 본편 meta 기준: 이 시나리오를 열 수 있나 (쉬운 것부터 차례로 열린다) */
export function isScenarioUnlocked(mainState, id) {
  const i = SCENARIOS.findIndex((s) => s.id === id);
  if (i <= 0) return i === 0;
  return Boolean(mainState?.meta?.scenarios?.[SCENARIOS[i - 1].id]?.cleared);
}

/** 시나리오 상태 만들기: createCleanState 로 만든 새 가게(본편과 다른 meta)에 시작 조건을 얹는다 */
export function applyScenarioSetup(state, id) {
  const def = scenarioDef(id);
  if (!def) return state;
  state.scenario = {
    id, startDay: state.day || 1, status: "playing", rescued: false,
    progress: { net: 0, snackDays: 0 },
    debts: { old: def.oldDebt ? { remaining: def.oldDebt.perDay * def.oldDebt.days, perDay: def.oldDebt.perDay } : null, shark: null },
    sharkUsed: false,
  };
  if (def.startGold != null) {
    state.gold = def.startGold;
    if (state.ledger) state.ledger.openingGold = def.startGold;
  }
  if (def.noRentGrace && state.econ) state.econ.openDay = null;
  return state;
}

export function scenarioRule(state, key) {
  return Boolean(state?.scenario && scenarioDef(state.scenario.id)?.rules?.[key]);
}

/** 시나리오 날짜: 1일차부터 */
export function scenarioDayNo(state) {
  return state?.scenario ? (state.day || 1) - state.scenario.startDay + 1 : 0;
}

/** 오늘 정산에서 빠질 시나리오 빚 상환 (묵은 빚 + 사채): 적자인 날에도 미루지 않는다 */
export function scenarioDailyCharges(state) {
  const d = state?.scenario?.debts;
  if (!d || state.scenario.status !== "playing") return { old: 0, shark: 0, total: 0 };
  const old = d.old && d.old.remaining > 0 ? Math.min(d.old.perDay, d.old.remaining) : 0;
  const shark = d.shark && d.shark.remaining > 0 && (state.day || 1) > d.shark.day ? Math.min(d.shark.perDay, d.shark.remaining) : 0;
  return { old, shark, total: old + shark };
}

/** 정산 적용 뒤 빚 잔액 줄이기 (applyBooks 가 부른다) */
export function applyScenarioCharges(state, charges) {
  const d = state?.scenario?.debts;
  if (!d || !charges) return;
  if (d.old) { d.old.remaining = Math.max(0, d.old.remaining - (charges.old || 0)); if (!d.old.remaining) d.old = null; }
  if (d.shark) { d.shark.remaining = Math.max(0, d.shark.remaining - (charges.shark || 0)); if (!d.shark.remaining) d.shark = null; }
}

/** 사채를 빌릴 수 있나: 이 시나리오 · 은행 긴급 대출을 이미 씀 · 한 판에 한 번 · 진행 중 */
export function canTakeShark(state) {
  const sc = state?.scenario;
  if (!sc || sc.status !== "playing" || !scenarioDef(sc.id)?.shark) return { ok: false, reason: "scenario" };
  if (sc.sharkUsed) return { ok: false, reason: "used" };
  if (!state.econ?.loanUsed) return { ok: false, reason: "bank_first" };
  return { ok: true };
}

/** 회생 신청: 파산한 시나리오를 한 번 살린다 */
export function canRescue(state) {
  const sc = state?.scenario;
  return Boolean(sc && sc.status === "bankrupt" && !sc.rescued);
}
export function rescueScenario(state) {
  if (!canRescue(state)) return { ok: false };
  const sc = state.scenario;
  const shark = sc.debts.shark;
  if (shark) {
    const paid = SHARK.perDay * SHARK.days - shark.remaining;
    const principalLeft = Math.max(0, shark.principal - paid);
    sc.debts.shark = principalLeft > 0 ? { ...shark, remaining: principalLeft, perDay: Math.ceil(principalLeft / RESCUE.days) } : null;
  }
  state.gold = 0;
  state.closure = null;
  sc.status = "playing";
  sc.rescued = true;
  return { ok: true };
}

/**
 * 하루 정산 뒤 판정 (completeDay 가 부른다). summary = 그날 장부.
 * 반환 { status, changed } — status: playing | cleared | failed | bankrupt
 */
export function scenarioDayClose(state, summary, { closure = false } = {}) {
  const sc = state?.scenario;
  if (!sc || sc.status !== "playing") return null;
  const def = scenarioDef(sc.id);
  const dayNo = scenarioDayNo(state);
  sc.progress.net = Math.round((sc.progress.net || 0) + (summary?.net || 0));
  if ((summary?.exp?.rent || 0) > 0 && (summary?.inc?.snack || 0) >= summary.exp.rent) sc.progress.snackDays = (sc.progress.snackDays || 0) + 1;
  let status = "playing";
  if (closure) status = "bankrupt";
  else if (def.id === "solo_week") { if (dayNo >= def.days) status = sc.progress.net >= def.goal ? "cleared" : "failed"; }
  else if (def.id === "snack_rent") { if (sc.progress.snackDays >= def.goal) status = "cleared"; else if (dayNo >= def.days) status = "failed"; }
  else if (def.id === "debt_start") {
    const debtFree = !sc.debts.old && !sc.debts.shark;
    if (debtFree && state.gold >= def.goal) status = "cleared";
    else if (dayNo >= def.days) status = "failed";
  }
  sc.status = status;
  if (status === "cleared") sc.clearedDay = dayNo;
  return { status, dayNo };
}

/** 진행 한 줄: "3/7일 · 순이익 1,020 / 1,500 G" */
export function scenarioProgressText(state) {
  const sc = state?.scenario;
  if (!sc) return "";
  const def = scenarioDef(sc.id);
  const dayNo = Math.min(def.days, Math.max(1, scenarioDayNo(state)));
  const g = (n) => `${Math.round(n).toLocaleString("ko-KR")} G`;
  if (def.id === "solo_week") return `${dayNo}/${def.days}일 · 순이익 ${g(sc.progress.net)} / ${g(def.goal)}`;
  if (def.id === "snack_rent") return `${dayNo}/${def.days}일 · 매점 ≥ 임대료 ${sc.progress.snackDays}/${def.goal}일`;
  const old = sc.debts.old?.remaining || 0;
  const shark = sc.debts.shark?.remaining || 0;
  return `${dayNo}/${def.days}일 · 남은 빚 ${g(old + shark)} · 목표 보유 ${g(def.goal)}`;
}

/** 본편에 결과 기록 + 칭호 지급. 처음 깬 것이면 true */
export function recordScenarioResult(mainState, scState) {
  const sc = scState?.scenario;
  if (!mainState?.meta || !sc || sc.status !== "cleared") return false;
  const def = scenarioDef(sc.id);
  const m = mainState.meta;
  if (!m.scenarios || typeof m.scenarios !== "object" || Array.isArray(m.scenarios)) m.scenarios = {};
  const prev = m.scenarios[sc.id];
  const first = !prev?.cleared;
  const days = sc.clearedDay || def.days;
  // rescued: 회생 없이 깬 적이 한 번이라도 있으면 false
  m.scenarios[sc.id] = { cleared: true, bestDays: prev?.bestDays ? Math.min(prev.bestDays, days) : days, rescued: first ? Boolean(sc.rescued) : Boolean(prev.rescued && sc.rescued) };
  if (!Array.isArray(m.unlocks?.titles)) { m.unlocks ??= {}; m.unlocks.titles = []; }
  if (!m.unlocks.titles.includes(def.title.id)) m.unlocks.titles.push(def.title.id);
  return first;
}
