// 컨텐츠 확장 축 5 — 요일 이벤트(요일마다 손님층·메뉴 흐름이 달라짐)와 주간 미션(이번 주 누적 목표).
// 한 주 = 게임 7일 (계절도 7일마다 넘어가므로 주 = 계절 한 바퀴). 1일차 = 월요일.
import { RECIPE_CATEGORY } from "./tycoon-snackbar.mjs";

// ── 요일 이벤트 ─────────────────────────────────────────
// fx 는 달력 효과(tycoon-events calendarEffects)에 곱해진다. 엔진이 28일 평균으로 정규화하므로 경제 균형은 그대로.
export const WEEKDAYS = [
  { id: "mon", short: "월", title: "월요병", desc: "직장인은 지쳐서 덜 오고, 공강인 대학생이 들러요.", fx: { crowdMult: { worker: 0.85, univ: 1.15 } } },
  { id: "tue", short: "화", title: "학원 휴강일", desc: "학생 손님이 늘고 직장인은 조금 줄어요.", fx: { crowdMult: { student: 1.2, worker: 0.9 } } },
  { id: "wed", short: "수", title: "수요 회식", desc: "직장인이 몰리고 음료가 잘 팔려요.", fx: { crowdMult: { worker: 1.2, student: 0.85 }, drinkMult: 1.1 } },
  { id: "thu", short: "목", title: "목요 공강", desc: "공강인 대학생이 늘어요.", fx: { crowdMult: { univ: 1.15, owl: 0.9 } } },
  { id: "fri", short: "금", title: "불금", desc: "밤샘 게이머가 늘어나는 금요일.", fx: { crowdMult: { owl: 1.25, student: 0.9 } } },
  { id: "sat", short: "토", title: "주말 러시", desc: "학생이 낮부터 몰리고 면류가 잘 팔려요.", fx: { crowdMult: { student: 1.15, worker: 0.9 }, noodleMult: 1.1 } },
  { id: "sun", short: "일", title: "느긋한 일요일", desc: "대학생은 줄고 늦잠 잔 게이머가 라면을 찾아요.", fx: { crowdMult: { univ: 0.9, owl: 1.1 }, noodleMult: 1.1 } },
];

export function weekdayOf(day) {
  const d = Math.max(1, Math.floor(Number(day) || 1));
  return WEEKDAYS[(d - 1) % 7];
}

export function weekIndexOf(day) {
  return Math.floor((Math.max(1, Math.floor(Number(day) || 1)) - 1) / 7);
}

// ── 주간 미션 ───────────────────────────────────────────
// 하루 장부(ledger)에서 읽는 지표를 마감 때마다 이번 주 합계에 더한다. 진행도 = 주간 합계 + 오늘 장부.
const catQty = (L, cat) => Object.entries(L?.menuSales || {})
  .reduce((n, [id, e]) => n + (RECIPE_CATEGORY[id] === cat ? (e?.qty || 0) : 0), 0);
const sales = (inc = {}) => (inc.pc || 0) + (inc.snack || 0) + (inc.floor2 || 0);

export const WEEKLY_METRICS = {
  served: (L) => L?.served || 0,
  noodle: (L) => catQty(L, "noodle"),
  drink: (L) => catQty(L, "drink"),
  perfect: (L) => L?.perfect || 0,
  cleaned: (L) => L?.cleaned || 0,
  guests: (L) => L?.guests || 0,
  revenue: (L) => sales(L?.inc),
};

/** goals = 레벨 구간(브론즈 Lv1–4 · 실버 Lv5–9 · 골드 Lv10+)별 목표 */
export const WEEKLY_POOL = [
  { id: "w_serve", metric: "served", unit: "회", title: "이번 주 주문 서빙", goals: [40, 100, 200] },
  { id: "w_noodle", metric: "noodle", unit: "그릇", title: "이번 주 면·밥 메뉴 판매", goals: [25, 60, 120] },
  { id: "w_guests", metric: "guests", unit: "명", title: "이번 주 손님 맞이", goals: [60, 150, 300] },
  { id: "w_perfect", metric: "perfect", unit: "회", title: "이번 주 PERFECT 조리", goals: [15, 35, 70] },
  { id: "w_drink", metric: "drink", unit: "잔", title: "이번 주 음료 판매", goals: [25, 60, 120] },
  { id: "w_clean", metric: "cleaned", unit: "회", title: "이번 주 빈 자리 청소", goals: [25, 60, 120] },
  { id: "w_revenue", metric: "revenue", unit: "G", title: "이번 주 매출", goals: [3000, 8000, 20000] },
];
export const WEEKLY_REWARD = { gold: [150, 400, 900], hearts: [10, 18, 30], exp: [80, 160, 300] };
export const WEEKLY_COUNT = 3;

export function weeklyTier(level) {
  return level >= 10 ? 2 : level >= 5 ? 1 : 0;
}

/** 주차·레벨로 정해지는 이번 주 미션 3개 (같은 주에 다시 뽑아도 동일) */
export function rollWeekly(level, week) {
  const tier = weeklyTier(level);
  const n = WEEKLY_POOL.length;
  const ids = [];
  for (let k = 0; ids.length < WEEKLY_COUNT; k++) {
    const def = WEEKLY_POOL[(week * 2 + k * 3) % n];
    if (!ids.includes(def.id)) ids.push(def.id);
  }
  return ids.map((id) => {
    const def = WEEKLY_POOL.find((d) => d.id === id);
    return { id, goal: def.goals[tier], tier, claimed: false };
  });
}

function freshWeekly(state) {
  const week = weekIndexOf(state.day);
  return { week, counts: {}, quests: rollWeekly(state.level || 1, week) };
}

/** 저장에 없거나 깨졌으면 이번 주 것으로 채운다 */
export function ensureWeekly(state) {
  const w = state.weekly;
  const ok = w && typeof w === "object" && Number.isInteger(w.week) && w.counts && typeof w.counts === "object"
    && Array.isArray(w.quests) && w.quests.every((q) => q && WEEKLY_POOL.some((d) => d.id === q.id) && q.goal > 0);
  if (!ok) state.weekly = freshWeekly(state);
  return state.weekly;
}

export function weeklyDef(id) {
  return WEEKLY_POOL.find((d) => d.id === id) || null;
}

function progressOf(state, q) {
  const def = weeklyDef(q.id);
  const metric = WEEKLY_METRICS[def.metric];
  return Math.floor((state.weekly.counts[def.metric] || 0) + metric(state.ledger));
}

export function weeklyReward(q) {
  return { gold: WEEKLY_REWARD.gold[q.tier] ?? 0, hearts: WEEKLY_REWARD.hearts[q.tier] ?? 0, exp: WEEKLY_REWARD.exp[q.tier] ?? 0 };
}

/** UI용: 이번 주 미션 + 진행도 + 남은 날 */
export function listWeekly(state) {
  const w = ensureWeekly(state);
  const daysLeft = 7 - ((Math.max(1, state.day | 0) - 1) % 7);
  return {
    week: w.week, daysLeft,
    quests: w.quests.map((q) => {
      const def = weeklyDef(q.id);
      const cur = Math.min(q.goal, progressOf(state, q));
      return {
        id: q.id, title: def.title, unit: def.unit, goal: q.goal, progress: cur, claimed: q.claimed,
        ready: !q.claimed && cur >= q.goal, ...weeklyReward(q),
      };
    }),
  };
}

/** 수령 가능하면 claimed 로 표시하고 보상을 돌려준다 (지급은 엔진 award) */
export function takeWeekly(state, id) {
  const w = ensureWeekly(state);
  const q = w.quests.find((x) => x.id === id);
  if (!q || q.claimed || progressOf(state, q) < q.goal) return null;
  q.claimed = true;
  return { title: weeklyDef(id).title, ...weeklyReward(q) };
}

/** 마감: 오늘 장부를 이번 주 합계에 더한다 (state.day 를 올리기 전에 호출) */
export function weeklyAddDay(state) {
  const w = ensureWeekly(state);
  for (const [k, read] of Object.entries(WEEKLY_METRICS)) w.counts[k] = (w.counts[k] || 0) + read(state.ledger);
}

/** 다음 날로 넘어간 뒤: 주가 바뀌었으면 달성하고 못 받은 보상을 모아 돌려주고 새 주 미션을 뽑는다 */
export function weeklyRollover(state) {
  const w = ensureWeekly(state);
  const week = weekIndexOf(state.day);
  if (w.week === week) return { rolled: false, paid: [] };
  const paid = [];
  for (const q of w.quests) {
    if (q.claimed) continue;
    const def = weeklyDef(q.id);
    if ((w.counts[def.metric] || 0) >= q.goal) {
      q.claimed = true;
      paid.push({ title: def.title, ...weeklyReward(q) });
    }
  }
  state.weekly = freshWeekly(state);
  return { rolled: true, paid };
}
