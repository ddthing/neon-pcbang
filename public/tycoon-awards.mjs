// 올해의 동네 PC방 시상식 (12-14 개선 계획 ②, docs/tycoon-improve-plan.md).
// 게임 속 1년 = 계절 네 바퀴 = 28일. 28일째 마감 때 한 해 기록으로 네 부문을 동, 은, 금으로 매긴다.
// 다른 유저와 겨루지 않고 내 가게 기록만 본다. 못 받아도 벌칙은 없다. 골드 보상은 없다(사용자 12-14: 돈이 남는 문제를 키우지 않게).
// 금상이 하나라도 있으면 다음 1년 동안 손님이 조금 더 온다(BONUS_SPAWN).
// 쉬는 날은 기록에 넣지 않지만, 28일째가 쉬는 날이어도 시상식은 그날 마감에 연다.
// 순수 모듈: 엔진이 하루 마감 때 부른다. 화면(시상식 카드, 경영 탭 칸)은 tycoon-v2.js, 문구는 사용자 승인(12-14).

import { regularIds } from "./tycoon-achievements.mjs";

export const AWARDS = Object.freeze({
  yearDays: 28,
  bonusSpawn: 1.03,
  keepHistory: 10,
  minDays: 14,        // 한 해 기록이 이보다 짧으면 시상하지 않는다
  // 부문별 동, 은, 금 문턱 (값이 이 이상이면 그 메달). 56일 모의 16판 x 세 플레이 방식으로 맞춤 (12-14):
  //   만족도 full 77 / mid 74 / half 64, 손님 지킴 full 99% / mid 97% / half 68%, 점유율 full 75~86% / mid 70~80% / half 54~80%.
  //   매출 성장과 흑자일 비율은 누구나 금이라 뺐다.
  tiers: Object.freeze({
    sat: [62, 70, 76],          // 한 해 평균 만족도
    keep: [0.8, 0.93, 0.99],    // 손님 지킴: 1 - 놓친 손님 / 온 손님
    share: [0.55, 0.68, 0.8],   // 경쟁점이 있던 날 평균 점유율 (이겨서 문 닫게 한 뒤는 100%)
    regulars: [1, 3, 5],        // 연말 단골 수
  }),
});

export const AWARD_CATS = Object.freeze(["sat", "keep", "share", "regulars"]);

// 시상식 트로피 (기념 가구, 문구 사용자 승인 12-14): 해마다 그해 가장 좋은 메달 하나를 받고, 같은 등급은 받은 개수만큼 놓는다.
// 모델은 제미나이 19차(tycoon-furniture-models.mjs award_*). 돈으로 못 사고 무료.
export const AWARD_TROPHY_IDS = Object.freeze({ 3: "award_gold", 2: "award_silver", 1: "award_bronze" });
export const AWARD_FURNITURE = Object.freeze([
  { id: "award_gold", tier: 3, name: "금상 트로피", decor: 12, desc: "동네 PC방 시상식에서 받은 금상 트로피예요. 한 해 동안 애쓴 보람이 담겨 있어요" },
  { id: "award_silver", tier: 2, name: "은상 트로피", decor: 10, desc: "동네 PC방 시상식에서 받은 은상 트로피예요. 손님들도 한 번씩 들여다봐요" },
  { id: "award_bronze", tier: 1, name: "동상 상패", decor: 8, desc: "동네 PC방 시상식에서 받은 상패예요. 꾸준히 꾸려 온 한 해가 담겨 있어요" },
].map((t) => Object.freeze({
  id: t.id, name: t.name, category: "prop", cost: 0, decor: t.decor, w: 1, h: 1,
  reward: true, award: t.tier, stats: [`데코 +${t.decor}`, "기념 한정"], desc: t.desc,
})));

/** 받은 트로피 개수 = 그 가구를 놓을 수 있는 개수. 기념 액자처럼 가게를 새로 차려도 남게 meta 에 둔다 (교차 리뷰 12-14) */
export function awardTrophyCount(state, itemId) {
  return Math.max(0, Math.floor(Number(state?.meta?.awardTrophies?.[itemId]) || 0));
}

/** meta.awardTrophies 정리. 예전 테스트 서버 저장의 awards.trophies 는 여기로 옮긴다 */
function ensureTrophies(state, legacy) {
  state.meta ||= {};
  const src = { ...(legacy && typeof legacy === "object" && !Array.isArray(legacy) ? legacy : {}) };
  const cur = state.meta.awardTrophies;
  if (cur && typeof cur === "object" && !Array.isArray(cur)) for (const [k, v] of Object.entries(cur)) src[k] = Math.max(num(src[k]), num(v));
  const out = {};
  for (const id of Object.values(AWARD_TROPHY_IDS)) { const n = Math.floor(num(src[id])); if (n > 0) out[id] = n; }
  state.meta.awardTrophies = out;
}

const freshYear = () => ({ days: 0, satSum: 0, satDays: 0, shareSum: 0, shareDays: 0, guests: 0, lost: 0 });

export function freshAwards() {
  return { year: 1, cur: freshYear(), bonusYear: 0, history: [], pending: null };
}

const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);

/** 저장에서 읽은 값 정리 (없거나 망가졌으면 새로). 같은 객체를 그 자리에서 고친다(여러 번 불러도 안전) */
export function ensureAwards(state) {
  if (!state) return null;
  let a = state.awards;
  if (!a || typeof a !== "object" || Array.isArray(a)) { state.awards = freshAwards(); ensureTrophies(state); return state.awards; }
  if (!a.cur || typeof a.cur !== "object") a.cur = freshYear();
  const keys = Object.keys(freshYear());
  for (const k of Object.keys(a.cur)) if (!keys.includes(k)) delete a.cur[k];
  for (const k of keys) a.cur[k] = num(a.cur[k]);
  a.year = Math.max(1, Math.floor(num(a.year, 1)));
  a.bonusYear = Math.max(0, Math.floor(num(a.bonusYear)));
  if (!Array.isArray(a.history)) a.history = [];
  a.history = a.history.filter((h) => h && typeof h === "object").slice(-AWARDS.keepHistory);
  if (!a.pending || typeof a.pending !== "object") a.pending = null;
  ensureTrophies(state, a.trophies);
  delete a.trophies;
  return a;
}

/** 값 → 메달 (0 없음, 1 동, 2 은, 3 금). 값이 없으면(그해 경쟁점이 없었음 등) null */
export function medalFor(cat, value) {
  if (value == null || !Number.isFinite(value)) return null;
  const t = AWARDS.tiers[cat];
  return value >= t[2] ? 3 : value >= t[1] ? 2 : value >= t[0] ? 1 : 0;
}

/** 지금까지 한 해 기록으로 부문 값 (시상식 미리보기에도 쓴다) */
export function awardValues(state) {
  const a = ensureAwards(state);
  const c = a.cur;
  const sat = c.satDays ? c.satSum / c.satDays : null;
  const share = c.shareDays ? c.shareSum / c.shareDays : null;
  const keep = c.guests ? Math.max(0, 1 - c.lost / c.guests) : null;
  return { sat, keep, share, regulars: regularIds(state).size };
}

/** 올해 몇째 날인지 (1~28) */
export function awardDayOfYear(state) {
  return (((state?.day || 1) - 1) % AWARDS.yearDays) + 1;
}

/**
 * 하루 마감 때 엔진이 부른다 (state.day 를 올리기 전). holiday 면 기록은 안 넣고 시상식 판정만 본다.
 * rivalShare: 오늘 경쟁점 점유율(0~1) 또는 null(경쟁점 없음). 이겨서 문 닫게 한 뒤는 엔진이 1 을 넘긴다.
 * 반환: 시상식이 열렸으면 결과 { year, medals, values, golds }, 아니면 null.
 */
export function awardsDayClose(state, summary, { holiday = false, rivalShare = null } = {}) {
  if (!state || state.scenario) return null;
  const a = ensureAwards(state);
  const c = a.cur;
  const dayOfYear = awardDayOfYear(state);
  if (!holiday) {
    c.days += 1;
    if (Number.isFinite(summary?.avgSat)) { c.satSum += summary.avgSat; c.satDays += 1; }
    c.guests += num(summary?.guests); c.lost += num(summary?.lost);
    if (rivalShare != null && Number.isFinite(rivalShare)) { c.shareSum += Math.max(0, Math.min(1, rivalShare)); c.shareDays += 1; }
  }
  if (dayOfYear !== AWARDS.yearDays) return null;
  // 기록이 반년(14일)도 안 되는 해는 시상하지 않고 조용히 넘긴다: 시상식이 생기기 전 저장은 한 해 중간에서 시작한다 (교차 리뷰 12-14)
  if (c.days < AWARDS.minDays) { a.year += 1; a.cur = freshYear(); return null; }
  return judgeAwards(state);
}

/** 지금까지 쌓인 한 해 기록으로 시상하고 다음 해로 넘긴다 (awardsDayClose 와 테스트 서버 검수 시드가 부른다) */
export function judgeAwards(state) {
  const a = ensureAwards(state);
  const values = awardValues(state);
  const medals = {};
  for (const cat of AWARD_CATS) medals[cat] = medalFor(cat, values[cat]);
  const golds = AWARD_CATS.filter((cat) => medals[cat] === 3).length;
  // 그해 가장 좋은 메달의 트로피 하나 (메달이 없으면 없음)
  const best = Math.max(0, ...AWARD_CATS.map((cat) => medals[cat] || 0));
  const trophy = AWARD_TROPHY_IDS[best] || null;
  if (trophy) {
    ensureTrophies(state);
    state.meta.awardTrophies[trophy] = awardTrophyCount(state, trophy) + 1;
    state.meta.unlocks ||= {};
    if (!Array.isArray(state.meta.unlocks.furniture)) state.meta.unlocks.furniture = [];
    if (!state.meta.unlocks.furniture.includes(trophy)) state.meta.unlocks.furniture.push(trophy);
  }
  const result = { year: a.year, day: state.day, medals, values, golds, trophy };
  a.history.push(result);
  if (a.history.length > AWARDS.keepHistory) a.history.splice(0, a.history.length - AWARDS.keepHistory);
  a.pending = result; // 화면이 시상식 카드를 보여 주고 비운다
  a.bonusYear = golds > 0 ? a.year + 1 : 0;
  a.year += 1;
  a.cur = freshYear();
  return result;
}

/** 작년에 금상을 받았으면 올해 손님 배율 */
export function awardsSpawnMult(state) {
  const a = state?.awards;
  return a && a.bonusYear && a.bonusYear === a.year ? AWARDS.bonusSpawn : 1;
}
