// 서버 공동 목표 (컨텐츠 확장 축 14-8, 2026-12-09 사용자 추진 결정).
// 서버 전체가 함께 채우는 누적 목표 하나. 목표치 = 1인당 목표량 × 활성 사장님 수(최근 7일 저장, 하한 있음) — 서버가 계산한다.
// 25/50/75/100% 구간마다 작은 보상, 100%면 전원 한정 칭호. 무임승차 허용(기여 0이어도 받는다), 실패해도 벌칙 없음.
// 동시에 1개만, 시즌 이벤트와 묶어서. 날짜는 실제 달력 한국 시각(KST) — 게임과 서버가 같은 표를 본다.
// 순수 ESM 잎 모듈 (브라우저·Node·워커 공용). 엔진·업적을 import 하지 않는다.

const KST_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 86_400_000;

/**
 * 공동 목표 표. from~to(포함) = 기여를 받는 기간, claimTo(포함) = 끝난 뒤 보상을 받아 갈 수 있는 마지막 날.
 * perPerson·보상 수치는 2026-12-09 클로드 제안 (시뮬: 한정 메뉴는 초보 가게 게임 하루(실제 약 3.3분)에 평균 5~6개) — 사용자 확인 필요.
 */
export const COOP_GOALS = Object.freeze([
  Object.freeze({
    id: "2026-xmas",
    title: "크리스마스 케이크 다 같이 굽기",
    short: "크리스마스 케이크",
    from: "2026-12-18",
    to: "2026-12-31",
    claimTo: "2027-01-07",
    recipeId: "xmas_cake",
    perPerson: 60, // 게임 하루 약 10일치(실제 30~40분) 판매량
    minActive: 10, // 활성 사장님이 적어도 이만큼은 있다고 보고 목표를 잡는다 (몇 명만 하면 너무 쉬워지지 않게)
    stages: Object.freeze([
      Object.freeze({ pct: 25, hearts: 30 }),
      Object.freeze({ pct: 50, hearts: 50 }),
      Object.freeze({ pct: 75, hearts: 80 }),
      Object.freeze({ pct: 100, hearts: 150, title: "산타의 일손" }),
    ]),
  }),
]);

/** 공동 목표 보상으로만 받는 칭호 (판매·조건 판정 없음) */
export const COOP_TITLES = Object.freeze(
  COOP_GOALS.flatMap((g) => g.stages.filter((s) => s.title).map((s) => Object.freeze({ id: s.title, goal: g.id, desc: `공동 목표 「${g.short}」 100% 달성 때 함께한 사장님 모두에게 지급` }))),
);

/** 실제 시각의 한국 날짜 "YYYY-MM-DD" */
export function kstDateKey(now = Date.now()) {
  return new Date(now + KST_MS).toISOString().slice(0, 10);
}

/** 한국 날짜의 0시(ms) */
export function kstDayStart(dateKey) {
  return Date.parse(`${dateKey}T00:00:00Z`) - KST_MS;
}

/** 지금의 공동 목표: { goal, phase: "active" | "claim" } 또는 null */
export function coopGoalAt(now = Date.now()) {
  const today = kstDateKey(now);
  for (const goal of COOP_GOALS) {
    if (today >= goal.from && today <= goal.to) return { goal, phase: "active" };
    if (today > goal.to && today <= goal.claimTo) return { goal, phase: "claim" };
  }
  return null;
}

export function coopGoalById(id) {
  return COOP_GOALS.find((g) => g.id === id) || null;
}

/** 이 메뉴가 지금 공동 목표 메뉴로 열려 있는지 (한정 메뉴 limited.real === "coop") */
export function coopMenuOpen(recipeId, now = Date.now()) {
  const g = coopGoalAt(now);
  return Boolean(g && g.phase === "active" && g.goal.recipeId === recipeId);
}

/** 공동 목표 기간의 남은 날 (오늘 포함). 기간이 아니면 0 */
export function coopDaysLeft(goal, now = Date.now()) {
  const left = Math.floor((kstDayStart(goal.to) + DAY_MS - now) / DAY_MS) + 1;
  return Math.max(0, Math.min(left, Math.round((kstDayStart(goal.to) - kstDayStart(goal.from)) / DAY_MS) + 1));
}

function ensureCoopMeta(state) {
  const meta = state.meta || (state.meta = {});
  if (!meta.coop || typeof meta.coop !== "object" || Array.isArray(meta.coop)) meta.coop = {};
  if (!meta.coopClaimed || typeof meta.coopClaimed !== "object" || Array.isArray(meta.coopClaimed)) meta.coopClaimed = {};
  return meta;
}

/**
 * 판매 한 건 기록. 공동 목표 기간에 그 메뉴를 팔면 내 기여 +1 (state.meta.coop[목표 id], 새 매장을 열어도 남는다).
 * 서버가 저장 때 이 값을 받아 실제 흐른 시간으로 상한을 건다. 기여가 늘었으면 새 값, 아니면 0.
 */
export function recordCoopSale(state, recipeId, now = Date.now()) {
  const g = coopGoalAt(now);
  if (!g || g.phase !== "active" || g.goal.recipeId !== recipeId) return 0;
  const meta = ensureCoopMeta(state);
  const n = Math.max(0, Math.floor(Number(meta.coop[g.goal.id]) || 0)) + 1;
  meta.coop[g.goal.id] = n;
  return n;
}

/** 내가 이 목표에 보낸 기여 (기기 기록) */
export function coopMine(state, goalId) {
  return Math.max(0, Math.floor(Number(state?.meta?.coop?.[goalId]) || 0));
}

/**
 * 서버가 알려 준 도달 구간(view.reached: 0/25/50/75/100)만큼 아직 안 받은 보상을 준다.
 * 무임승차 허용: 기여가 0이어도 받는다. 새로 받은 구간 목록 [{ pct, hearts, title? }].
 */
export function claimCoopStages(state, view) {
  const goal = coopGoalById(view?.id);
  const reached = Number(view?.reached) || 0;
  if (!goal || reached <= 0) return [];
  const meta = ensureCoopMeta(state);
  const got = Array.isArray(meta.coopClaimed[goal.id]) ? meta.coopClaimed[goal.id] : (meta.coopClaimed[goal.id] = []);
  const fresh = [];
  for (const st of goal.stages) {
    if (st.pct > reached || got.includes(st.pct)) continue;
    got.push(st.pct);
    state.hearts = (state.hearts || 0) + st.hearts;
    if (st.title) {
      const titles = meta.unlocks?.titles;
      if (Array.isArray(titles) && !titles.includes(st.title)) titles.push(st.title);
    }
    fresh.push(st);
  }
  return fresh;
}

/** 서버 응답의 공동 목표 한 줄을 화면용으로 다듬는다 (모양이 이상하면 null) */
export function normalizeCoopView(raw) {
  if (!raw || typeof raw !== "object") return null;
  const goal = coopGoalById(raw.id);
  if (!goal) return null;
  const num = (v) => Math.max(0, Math.floor(Number(v) || 0));
  const target = Math.max(1, num(raw.target));
  const total = num(raw.total);
  const reached = goal.stages.map((s) => s.pct).filter((p) => p <= num(raw.reached)).pop() || 0;
  return {
    id: goal.id, goal, phase: raw.phase === "claim" ? "claim" : "active",
    total, target, reached, mine: num(raw.mine), active: num(raw.active),
    pct: Math.max(reached, Math.min(100, Math.floor((total / target) * 100))),
  };
}
