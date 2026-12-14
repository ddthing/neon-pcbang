// 타이쿤 v3 일일 미션 — 레벨 구간별 풀에서 매일 3개.
// kind "count": 영업 중 직접 수령 또는 마감 때 자동 지급 / kind "close": 마감 때 판정
import { dayPartAt, isHotGame } from "./tycoon-market.mjs";
import { RECIPE_CATEGORY } from "./tycoon-snackbar.mjs";
import { featureOpen } from "./tycoon-unlocks.mjs";

const sales = (entries) => (entries.pc || 0) + (entries.snack || 0) + (entries.floor2 || 0);
const scopedCount = (id, tier, branch, title, goal, read) => ({
  id, tier, branch, kind: "count", title, goal, read,
  // 갈래 미션은 목표가 가벼워 거의 매일 달성되므로 골드는 기본 미션보다 낮게 둔다 (통합 시 장기 시뮬 기준 조정)
  gold: [15, 35, 70][tier], hearts: [4, 7, 10][tier], exp: [30, 55, 85][tier],
});
const timedServe = (id, tier, slot, label, goal) =>
  scopedCount(id, tier, "time_slot", `${label}에 주문 ${goal}회 서빙`, goal, (L) => L?.questActivity?.servedByPart?.[slot]);
const CROWD_ORDERS = {
  student: { label: "학생 손님에게 라면·아이스티", matches: (recipeId) => recipeId === "cup_ramen" || recipeId === "iced_tea" },
  univ: { label: "대학생 손님에게 주문", matches: () => true },
  worker: { label: "직장인 손님에게 음료", matches: (recipeId) => RECIPE_CATEGORY[recipeId] === "drink" },
  owl: { label: "저녁 이후 밤샘 게이머에게 주문", matches: (_recipeId, part) => ["evening", "late", "night"].includes(part) },
};
const crowdServe = (id, tier, crowd, goal) =>
  scopedCount(id, tier, "crowd_order", `${CROWD_ORDERS[crowd].label} ${goal}회 서빙`, goal, (L) => L?.questActivity?.servedByCrowd?.[crowd]);
const hotGame = (id, tier, goal) =>
  scopedCount(id, tier, "trend_menu", `유행 게임 손님 ${goal}명 맞이하기`, goal, (L) => L?.questActivity?.hotGameGuests);
const trendMenu = (id, tier, goal) =>
  scopedCount(id, tier, "trend_menu", `오늘의 인기 메뉴 ${goal}회 서빙`, goal, (L) => L?.questActivity?.trendMenuServed);
const timedNoLoss = (id, tier, slot, label, minGuests, gold, hearts, exp) => ({
  id, tier, branch: "time_slot", kind: "close",
  title: `${label} 이탈 없이 운영하기 (입장 ${minGuests}명 이상)`, gold, hearts, exp,
  check: (_preview, _quest, L) => (L?.questActivity?.guestsByPart?.[slot] ?? 0) >= minGuests && !L.questActivity.lostByPart?.[slot],
});

export const QUEST_POOL = [
  // 브론즈 (Lv1–4)
  { id: "b_perfect4", tier: 0, kind: "count", title: "PERFECT 조리 4회", goal: 4, gold: 40, hearts: 4, exp: 30, read: (L) => L.perfect },
  { id: "b_serve6", tier: 0, kind: "count", title: "주문 서빙 6회", goal: 6, gold: 35, hearts: 4, exp: 25, read: (L) => L.served },
  { id: "b_clean5", tier: 0, kind: "count", title: "빈 자리 청소 5회", goal: 5, gold: 30, hearts: 3, exp: 20, read: (L) => L.cleaned },
  { id: "b_repair2", tier: 0, kind: "count", title: "블루스크린 수리 2회", goal: 2, gold: 35, hearts: 3, exp: 25, read: (L) => L.repaired },
  { id: "b_peak0", tier: 0, branch: "time_slot", kind: "close", title: "피크타임 블루스크린 놓치지 않고 처리하기 (피크 손님 3명 이상)", gold: 50, hearts: 6, exp: 35,
    check: (d) => d.peakGuests >= 3 && d.peakNeglect === 0 },
  { id: "b_sat70", tier: 0, kind: "close", title: "평균 만족도 70% 이상으로 마감", gold: 45, hearts: 5, exp: 30,
    check: (d) => d.avgSat !== null && d.avgSat >= 70 },
  timedServe("b_lunch_serve", 0, "lunch", "점심 러시", 2),
  crowdServe("b_student_serve", 0, "student", 2),
  crowdServe("b_univ_serve", 0, "univ", 2),
  hotGame("b_hot_game", 0, 3),
  // 실버 (Lv5–9)
  { id: "s_perfect10", tier: 1, kind: "count", title: "PERFECT 조리 6회", goal: 6, gold: 120, hearts: 8, exp: 60, read: (L) => L.perfect },
  { id: "s_cogs38", tier: 1, kind: "close", title: "매점 원가율 38% 이하 (매점 매출 180G+)", gold: 120, hearts: 6, exp: 50,
    check: (d) => d.inc.snack >= 180 && d.cogsRatio <= 0.38 },
  { id: "s_sat80", tier: 1, kind: "close", title: "평균 만족도 80% 이상으로 마감", gold: 150, hearts: 10, exp: 60,
    check: (d) => d.avgSat !== null && d.avgSat >= 80 },
  { id: "s_rev1500", tier: 1, kind: "count", title: "하루 매출 1,500G", goal: 1500, gold: 140, hearts: 8, exp: 60,
    read: (L) => sales(L.inc) },
  { id: "s_lost2", tier: 1, kind: "close", title: "이탈 손님 2명 이하 (손님 25명+)", gold: 130, hearts: 8, exp: 55,
    check: (d, q) => d.guests >= (q.minGuests ?? 25) && d.lost <= (q.maxLost ?? 2) },
  { id: "s_noise0", tier: 1, kind: "close", title: "소음 불만 0건으로 마감 (손님 18명+)", gold: 130, hearts: 8, exp: 55,
    check: (d) => d.guests >= 18 && (d.noiseComplaints || 0) === 0 },
  timedServe("s_evening_serve", 1, "evening", "퇴근 피크", 3),
  timedNoLoss("s_lunch_no_loss", 1, "lunch", "점심 러시", 3, 45, 8, 55),
  crowdServe("s_worker_serve", 1, "worker", 3),
  crowdServe("s_owl_serve", 1, "owl", 3),
  hotGame("s_hot_game", 1, 5),
  trendMenu("s_trend_menu", 1, 3),
  // 골드 (Lv10+)
  { id: "g_net1200", tier: 2, kind: "close", title: "하루 순이익 1,200G", gold: 250, hearts: 12, exp: 90,
    check: (d) => d.netBeforeFinance >= 1200 },
  { id: "g_guests60", tier: 2, kind: "close", title: "손님 60명 + 평균 만족도 85%", gold: 250, hearts: 12, exp: 90,
    check: (d) => d.guests >= 60 && d.avgSat !== null && d.avgSat >= 85 },
  { id: "g_rev4000", tier: 2, kind: "count", title: "하루 매출 4,000G", goal: 4000, gold: 260, hearts: 12, exp: 90,
    read: (L) => sales(L.inc) },
  { id: "g_perfect15", tier: 2, kind: "count", title: "PERFECT 조리 15회", goal: 15, gold: 220, hearts: 10, exp: 80, read: (L) => L.perfect },
  { id: "g_night500", tier: 2, branch: "time_slot", requires: "night", kind: "count", title: "심야 매출 500G (심야 영업)", goal: 500, gold: 240, hearts: 10, exp: 80, read: (L) => L.nightInc || 0 },
  timedNoLoss("g_evening_no_loss", 2, "evening", "퇴근 피크", 5, 80, 11, 90),
  crowdServe("g_worker_serve", 2, "worker", 5),
  crowdServe("g_owl_serve", 2, "owl", 5),
  hotGame("g_hot_game", 2, 8),
  trendMenu("g_trend_menu", 2, 5),
].map((quest) => ({ branch: "core", ...quest }));

const EXTRA_BRANCHES = ["time_slot", "crowd_order", "trend_menu"];

/** 착석 완료(guest), 서빙 완료(serve), 이탈(lost)마다 엔진에서 한 번 호출한다. */
export function recordQuestActivity(state, kind, { customer, recipeId, minutes = state.minutes } = {}) {
  if (!state.ledger || !["guest", "serve", "lost"].includes(kind)) return;
  const activity = state.ledger.questActivity ??= {};
  const part = dayPartAt(minutes).id;
  const add = (field, key) => {
    const counts = activity[field] ??= {};
    counts[key] = (counts[key] || 0) + 1;
  };
  if (kind === "guest") {
    add("guestsByPart", part);
    if (isHotGame(state, customer?.game)) activity.hotGameGuests = (activity.hotGameGuests || 0) + 1;
  } else if (kind === "serve") {
    add("servedByPart", part);
    const crowd = customer?.crowd;
    if (Object.hasOwn(CROWD_ORDERS, crowd) && CROWD_ORDERS[crowd].matches(recipeId, part)) add("servedByCrowd", crowd);
    const trends = state.snack?.trends;
    if (recipeId && trends?.day === state.day && trends.up?.includes(recipeId)) activity.trendMenuServed = (activity.trendMenuServed || 0) + 1;
  } else add("lostByPart", part);
}

export function questDef(id) {
  return QUEST_POOL.find((q) => q.id === id);
}

export function questTier(level, day = Infinity, features = {}) {
  // 12-14 해금 일정: 실버는 5일째, 골드는 7일째부터 (BALANCE.unlockDay). 일차를 안 주면 레벨로만 본다.
  // features.tier 가 있으면 가게 상태로 판정한 값(날짜 규칙 전 저장의 예외 포함, questFeatures)을 쓴다
  if (Number.isInteger(features?.tier)) return features.tier;
  const st = { level, day };
  return featureOpen(st, "missionsGold") ? 2 : featureOpen(st, "missions") ? 1 : 0;
}

/** 지금 열려 있는 기능(심야 영업 허가 등). 잠긴 기능이 필요한 미션은 뽑지 않는다 (사용자 제보 12-06: 심야 미해금인데 심야 매출 미션) */
export function questFeatures(state) {
  return { night: !!state?.licenses?.night, tier: featureOpen(state, "missionsGold") ? 2 : featureOpen(state, "missions") ? 1 : 0 };
}

export function questAvailable(def, features = {}) {
  return !def?.requires || !!features[def.requires];
}

/**
 * 하루 미션 수와 보상 배율 (12-14 개선 계획 ③, docs/tycoon-improve-plan.md).
 * 3개(기본 1 + 갈래 2) → 2개(기본 1 + 갈래 1). 빠진 것은 갈래 미션 하나라서 그 몫을 남은 갈래 미션에 그대로 얹는다(×2).
 * 기본 미션 보상은 그대로. 40일 8시드 모의(①만 들어간 상태 대비): 미션 수입 완벽 대응 +5.4%, 절반 대응 −3.7%,
 * 40일 순익 완벽 +3.3%, 절반 −0.7%. 모의는 기본 미션(PERFECT 조리 등)을 거의 못 깨므로 기본 몫은 손대지 않았다.
 */
export const DAILY_QUEST_COUNT = 2;
export const BRANCH_REWARD_MULT = 2;

/** 미션 하나의 실제 보상 (갈래 미션은 정의 값 × 2) */
export function questReward(def) {
  const k = def?.branch && def.branch !== "core" ? BRANCH_REWARD_MULT : 1;
  return { gold: Math.round((def?.gold || 0) * k), hearts: Math.round((def?.hearts || 0) * k), exp: Math.round((def?.exp || 0) * k) };
}

/** 일차·레벨로 결정되는 2개: 기본 1개 + 날마다 돌아가는 갈래 1개 (같은 날 다시 뽑아도 동일) */
export function rollQuests(level, day, previous = null, features = {}) {
  const pool = QUEST_POOL.filter((q) => q.tier === questTier(level, day, features) && questAvailable(q, features));
  const index = Math.max(0, Math.floor(day || 1) - 1);
  const omitted = index % EXTRA_BRANCHES.length;
  const branches = ["core", EXTRA_BRANCHES[(index + 1) % EXTRA_BRANCHES.length]];
  return branches.map((branch) => {
    const options = pool.filter((quest) => quest.branch === branch);
    const rotation = branch === "core" ? index : Math.floor(index / EXTRA_BRANCHES.length) + omitted;
    const def = options[rotation % options.length];
    const q = { id: def.id, claimed: false };
    if (!previous) return q;
    if (def.id === "s_rev1500" || def.id === "g_rev4000") {
      const baseline = Math.max(def.tier === 1 ? 250 : 700, sales(previous.inc));
      q.goal = Math.min(def.goal, Math.ceil(baseline * 1.15 / 10) * 10);
    }
    if (def.id === "s_lost2") {
      q.minGuests = Math.max(5, Math.min(25, Math.ceil(previous.guests * 0.85)));
      q.maxLost = Math.max(2, Math.floor(previous.lost * 0.75));
    }
    return q;
  });
}

function titleFor(def, quest) {
  if (quest.goal) return `하루 매출 ${quest.goal.toLocaleString("ko-KR")}G`;
  if (quest.minGuests) return `이탈 손님 ${quest.maxLost}명 이하 (입장 손님 ${quest.minGuests}명 이상)`;
  return def.title;
}

/** UI용: 정의 + 진행도 */
export function listQuests(state) {
  return (state.quests || []).map((q) => {
    const def = questDef(q.id);
    if (!def) return null;
    const goal = q.goal ?? def.goal;
    const cur = def.kind === "count" ? Math.min(goal, Math.floor(def.read(state.ledger) || 0)) : null;
    return {
      ...def, ...questReward(def), goal, title: titleFor(def, q), claimed: q.claimed,
      progress: cur, ready: def.kind === "count" && !q.claimed && cur >= goal,
    };
  }).filter(Boolean);
}

/** 정산 미리보기용: 마감 판정과 이미 달성한 미수령 보상 */
export function judgeCloseQuests(state, preview) {
  return (state.quests || []).map((q) => {
    const def = questDef(q.id);
    if (!def || q.claimed) return null;
    const count = def.kind === "count";
    if (count && (def.read(state.ledger) || 0) < (q.goal ?? def.goal)) return null;
    return { id: def.id, title: titleFor(def, q), ok: count || Boolean(def.check(preview, q, state.ledger)), ...questReward(def) };
  }).filter(Boolean);
}
