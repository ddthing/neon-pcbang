// 한국 특화 날짜 이벤트 (축 10 보강). 게임 속 날짜가 아니라 실제 달력(기기 현지 시각)에 맞추고, 해마다 같은 날짜에 다시 열린다.
// 전부 자동 연출형: 챙기지 않아도 손해가 없고 챙기면 보너스만 붙는다. 제야의 종·신년은 tycoon-newyear.mjs.
//   · 동지(12/21~12/23): 팥죽 한정 메뉴. 팥죽을 팔 때마다 그날(게임 하루) PC 고장 확률이 조금 줄어든다 (액운 방지).
// 수치는 사용자 확정(2026-12-07). 순수 ESM (브라우저·Node 테스트 공용, 시스템 이모지 금지). 엔진과 서로 import 하지 않는다.

export const KDAYS = {
  dongji: {
    id: "dongji", title: "동지", month: 12, fromDay: 21, toDay: 23,
    recipeId: "dongji_patjuk", price: 56,
    wardPerBowl: 0.02, // 팥죽 1그릇마다 그날 PC 고장 확률 -2%
    wardMax: 0.2, //      하루 최대 -20% (10그릇)
    desc: "팥죽을 팔 때마다 그날 PC 고장이 조금 줄어요. 안 팔아도 손해는 없어요.",
  },
};

const two = (n) => String(n).padStart(2, "0");

/** 실제 시각에 열려 있는 날짜 이벤트 id ("" = 없음) */
export function kdayActive(now = Date.now()) {
  const d = new Date(now);
  const m = d.getMonth() + 1, day = d.getDate();
  for (const k of Object.values(KDAYS)) if (m === k.month && day >= k.fromDay && day <= k.toDay) return k.id;
  return "";
}

export function ensureKdays(state) {
  const k = state.kdays;
  if (!k || typeof k !== "object" || Array.isArray(k)) state.kdays = { active: "", until: "", wardDay: 0, bowls: 0 };
  else {
    if (typeof k.active !== "string") k.active = "";
    if (typeof k.until !== "string") k.until = "";
    k.wardDay = Number.isFinite(k.wardDay) ? k.wardDay : 0;
    k.bowls = Number.isFinite(k.bowls) && k.bowls > 0 ? Math.floor(k.bowls) : 0;
  }
  return state.kdays;
}

let cacheKey = -1, cacheId = "", cacheUntil = "";
/** 실제 시각에 맞춰 열린 이벤트를 갱신한다 (엔진이 매 틱 부른다 — 분 단위로만 다시 계산) */
export function syncKdays(state, now = Date.now()) {
  const k = ensureKdays(state);
  const key = Math.floor(now / 60000);
  if (key !== cacheKey) {
    cacheKey = key;
    cacheId = kdayActive(now);
    const def = KDAYS[cacheId];
    cacheUntil = def ? `${def.month}월 ${def.toDay}일까지` : "";
  }
  k.active = cacheId;
  k.until = cacheUntil;
  return k;
}

/** 한정 메뉴가 지금 열려 있는지 (RECIPES 의 limited.real 값) */
export function kdayMenuOpen(state, id) {
  return Boolean(id && state?.kdays?.active === id);
}

/** 오늘(게임 하루) 판 팥죽 그릇 수 */
export function dongjiBowls(state) {
  const k = state?.kdays;
  return k && k.active === "dongji" && k.wardDay === (state.day || 1) ? k.bowls : 0;
}

/** 팥죽 한 그릇 판매 기록 (동지 기간에만 센다) */
export function recordDongjiBowl(state, recipeId) {
  const k = state?.kdays;
  if (!k || k.active !== "dongji" || recipeId !== KDAYS.dongji.recipeId) return 0;
  const day = state.day || 1;
  if (k.wardDay !== day) { k.wardDay = day; k.bowls = 0; }
  k.bowls += 1;
  return k.bowls;
}

/** 액운 방지: 오늘 PC 고장 확률 감소율 (0 ~ wardMax) */
export function dongjiWard(state) {
  const D = KDAYS.dongji;
  return Math.min(D.wardMax, dongjiBowls(state) * D.wardPerBowl);
}

/** PC 고장 확률에 곱하는 배율 (평소 1) */
export function kdayBluescreenMult(state) {
  return 1 - dongjiWard(state);
}

/** 상단 배너 한 줄. 평소엔 null */
export function kdayBanner(state) {
  const k = state?.kdays;
  if (!k || !k.active) return null;
  if (k.active === "dongji") {
    const pct = Math.round(dongjiWard(state) * 100);
    return { kind: "dongji", strong: "동지", text: pct ? `팥죽 · PC 고장 -${pct}%` : "팥죽 한정 판매" };
  }
  return null;
}
