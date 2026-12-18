// 컨텐츠 확장 축 3 — 기간 한정 메뉴(달력 이벤트 연동)와 메뉴 숙련도(누적 판매로 성장, 단골 선호와 연결).
// 엔진과 서로 import 하지만 최상위에서는 상대 모듈 값을 쓰지 않는다.
import { calendarEventsForDay, CALENDAR_EVENTS } from "./tycoon-events.mjs";
import { coopMenuOpen } from "./tycoon-coop.mjs";

// ── 기간 한정 메뉴 ─────────────────────────────────────────
// RECIPES 의 limited: { event?, season?, label? } — 그 달력 이벤트(날씨 포함)·계절이 열린 날에만 주문·강화할 수 있다.
// event 없이 season 만 있으면 그 계절 내내 연다. label 이 있으면 이름표에 그대로 쓴다.
// 한 번 해금한 레벨은 남아서, 다음 시즌에 다시 열리면 그대로 판다.

// 축 14-5 복각: 실제 달력 날짜에만 여는 메뉴는 그날을 놓치면 1년을 기다려야 해서 메뉴 도감을 못 채울 수 있다.
// 아직 한 번도 못 판 사장님에게는 게임 속 그 계절(REAL_RERUN)에도 연다. 한 번 팔면 다시 실제 날짜에만 연다.
// 12-15 사용자: 크리스마스 케이크(coop)는 복각하지 않는다. 공동 목표 기간(12/18~12/31)에만 판다.
export const REAL_RERUN = Object.freeze({ newyear: "winter", daeboreum: "winter", dongji: "winter" });
const SEASON_KO = { spring: "봄", summer: "여름", autumn: "가을", winter: "겨울" };
/** 복각 계절 이름 ("겨울") 또는 "" */
export function realRerunSeason(def) {
  const s = REAL_RERUN[def?.limited?.real];
  return s ? SEASON_KO[s] : "";
}
function realRerunOpen(state, def) {
  const season = REAL_RERUN[def.limited.real];
  if (!season || menuMastery(state, def.id).qty > 0) return false;
  return calendarEventsForDay(state).seasonId === season;
}

/** 지금 열려 있는 한정 메뉴인지 (now: 공동 목표 기간을 볼 실제 시각, 테스트에서 고정용) */
export function limitedActive(state, def, now = Date.now()) {
  const lim = def?.limited;
  if (!lim) return true;
  if (lim.real === "newyear" && (Boolean(state?.newYear?.week) || state?.kdays?.active === "seol")) return true; // 설 연휴에도 떡국 // 실제 달력 1/1~1/7 (tycoon-newyear.mjs)
  if (lim.real === "coop" && coopMenuOpen(def.id, now)) return true; // 서버 공동 목표 기간 (tycoon-coop.mjs, 실제 달력 KST)
  if (lim.real && state?.kdays?.active === lim.real) return true; // 실제 달력 날짜 이벤트 (tycoon-kdays.mjs)
  if (lim.real) return realRerunOpen(state, def);
  if (lim.event === "esports_season" && state?.kdays?.active === "finals") return true; // 협곡 결승 날엔 응원 메뉴도 판다
  const cal = calendarEventsForDay(state);
  if (lim.event && !cal.active.includes(lim.event)) return false;
  return !lim.season || lim.season === cal.seasonId;
}

/** 한정 메뉴 이름표: "여름방학 한정" */
export function limitedLabel(def) {
  const lim = def?.limited;
  if (!lim) return "";
  if (lim.label) return `${lim.label} 한정`;
  const ev = CALENDAR_EVENTS[lim.event];
  const name = (lim.season && (ev?.short?.[lim.season] || ev?.names?.[lim.season])) || ev?.title || "기간";
  return `${name} 한정`;
}

/** 한정 메뉴는 열린 기간에 손님들이 더 찾는다 */
export const LIMITED_ORDER_WEIGHT = 1.6;

// ── 메뉴 숙련도 ───────────────────────────────────────────
// 같은 메뉴를 누적으로 팔수록 단계가 오른다 (매장을 새로 열어도 사장님 기록으로 남는다: state.meta.menuMastery).
export const MENU_MASTERY = [
  { lv: 0, qty: 0, label: "새 메뉴" },
  { lv: 1, qty: 30, label: "익숙한 메뉴" },
  { lv: 2, qty: 100, label: "단골 메뉴" },
  { lv: 3, qty: 250, label: "간판 메뉴" },
  { lv: 4, qty: 500, label: "전설의 메뉴" },
];
export const MENU_MASTERY_MAX = MENU_MASTERY.length - 1;
/** 단계당 주문 가중치 +8% (입소문) */
export const MASTERY_ORDER_PER_LV = 0.08;
/** 이 단계 이상 메뉴를 단골에게 내면 만족도 + (단골이 아는 맛) */
export const MASTERY_REGULAR_LV = 2;
export const MASTERY_REGULAR_SAT = 3;

function masteryStore(state) {
  if (!state.meta) state.meta = {};
  const m = state.meta.menuMastery;
  if (!m || typeof m !== "object" || Array.isArray(m)) state.meta.menuMastery = {};
  return state.meta.menuMastery;
}

function lvForQty(qty) {
  let lv = 0;
  for (const s of MENU_MASTERY) if (qty >= s.qty) lv = s.lv;
  return lv;
}

export function menuMastery(state, recipeId) {
  const raw = Number(state?.meta?.menuMastery?.[recipeId]);
  const qty = Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 0;
  const lv = lvForQty(qty);
  const next = MENU_MASTERY[lv + 1] || null;
  const cur = MENU_MASTERY[lv];
  return {
    qty, lv, label: cur.label,
    nextQty: next ? next.qty : null,
    progressPct: next ? Math.min(100, Math.round(((qty - cur.qty) / (next.qty - cur.qty)) * 100)) : 100,
  };
}

/** 판매 1건 기록. 단계가 오르면 { leveledUp, lv, label } */
export function recordMenuMastery(state, recipeId) {
  const store = masteryStore(state);
  const before = menuMastery(state, recipeId).lv;
  store[recipeId] = (menuMastery(state, recipeId).qty || 0) + 1;
  const after = menuMastery(state, recipeId);
  return { leveledUp: after.lv > before, lv: after.lv, label: after.label };
}

/** 주문 가중치 배율 (숙련도 입소문) */
export function masteryOrderMult(state, recipeId) {
  return 1 + MASTERY_ORDER_PER_LV * menuMastery(state, recipeId).lv;
}

/** 단골의 "먹고 싶은 메뉴" 요청: 절반은 가장 잘 키운 메뉴를 고른다 */
export function pickRegularMenu(state, recipeIds, rand = Math.random) {
  if (!recipeIds.length) return null;
  if (rand() < 0.5) {
    let best = null;
    let bestLv = 0;
    for (const id of recipeIds) {
      const lv = menuMastery(state, id).lv;
      if (lv > bestLv) { best = id; bestLv = lv; }
    }
    if (best) return best;
  }
  return recipeIds[Math.floor(rand() * recipeIds.length)] || recipeIds[0];
}
