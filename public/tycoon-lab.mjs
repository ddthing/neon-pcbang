// 매점 확장 ③ — 숨은 레시피 실험실 (사용자 확정 12-07).
// 재료 칩 2~3개(같은 재료 두 번 가능)를 골라 「실험 조리」: 한 번 30G, 하루 3번.
// 맞는 조합이면 숨은 레시피 해금(Lv.1, 사장님 기록 meta.unlocks.recipes 라 새 가게에도 남음),
// 아니면 「오늘의 실험작」으로 싸게 팔려 15G가 돌아온다(피로도 금지: 실패가 억울하지 않게).
// 엔진을 import 하지 않는다(레시피 정의는 tycoon-engine.mjs RECIPES 의 secret + hidden).
import { recordOutsideCash, buyGuard } from "./tycoon-economy.mjs";

export const LAB = Object.freeze({ cost: 30, perDay: 3, failRefund: 15, minPick: 2, maxPick: 3 });

export const LAB_INGREDIENTS = [
  { id: "ramen", name: "라면", icon: "bowl" },
  { id: "jjajang", name: "짜장 라면", icon: "bowl" },
  { id: "spicy", name: "매운 라면", icon: "fire" },
  { id: "cheese", name: "치즈", icon: "plate" },
  { id: "egg", name: "삶은 계란", icon: "pudding" },
  { id: "seaweed", name: "김가루", icon: "sparkle" },
  { id: "yogurt", name: "유산균 음료", icon: "tea" },
];

/** 숨은 레시피: 재료 조합(순서 무관) → 레시피 id. hint 는 아직 못 찾은 레시피에 보여 준다 */
export const HIDDEN_RECIPES = [
  { id: "hidden_jjapaguri", combo: ["jjajang", "spicy"], hint: "검은 면과 빨간 면이 만나면?" },
  { id: "hidden_cheese_bomb", combo: ["ramen", "cheese", "cheese"], hint: "라면에 치즈를 아낌없이" },
  { id: "hidden_buldak_coolpis", combo: ["spicy", "yogurt"], hint: "매운 걸 먹고 나면 새콤한 게 당겨요" },
  { id: "hidden_egg_ramen", combo: ["ramen", "egg", "seaweed"], hint: "라면에 고소한 토핑 두 가지" },
];

const INGREDIENT_IDS = new Set(LAB_INGREDIENTS.map((i) => i.id));
const keyOf = (picks) => [...picks].sort().join("+");

function labOf(state) {
  const raw = state.lab && typeof state.lab === "object" && !Array.isArray(state.lab) ? state.lab : {};
  const day = state.day | 0;
  const lab = { day: raw.day | 0, tries: Math.max(0, Math.min(LAB.perDay, raw.tries | 0)) };
  if (lab.day !== day) { lab.day = day; lab.tries = 0; }
  state.lab = lab;
  return lab;
}

export function isHiddenFound(state, id) {
  return Boolean(state.meta?.unlocks?.recipes?.includes(id));
}

export function labTriesLeft(state) {
  return LAB.perDay - labOf(state).tries;
}

/** 실험 가능 여부: ok 또는 reason(pick·tries·gold) */
export function canExperiment(state, picks) {
  if (!Array.isArray(picks) || picks.length < LAB.minPick || picks.length > LAB.maxPick || !picks.every((p) => INGREDIENT_IDS.has(p))) {
    return { ok: false, reason: "pick" };
  }
  if (labTriesLeft(state) <= 0) return { ok: false, reason: "tries" };
  if ((state.gold || 0) < LAB.cost) return { ok: false, reason: "gold" };
  return { ok: true };
}

/** 실험 조리. 결과: { ok, found?: id, known?: id, close?: boolean, refund? } */
export function runExperiment(state, picks) {
  if (state?.dayPhase === "closing") return { ok: false, reason: "settling" }; // 정산 대기 중 구매 금지 (12-09: 화면 잔고는 고정비 차감 전이라 쓰면 확정 때 폐업)
  const chk = canExperiment(state, picks);
  if (!chk.ok) return chk;
  { const guard = buyGuard(state, LAB.cost); if (guard) return guard; }
  const lab = labOf(state);
  lab.tries += 1;
  state.gold -= LAB.cost;
  recordOutsideCash(state, "숨은 레시피 실험", -LAB.cost);
  const hit = HIDDEN_RECIPES.find((h) => keyOf(h.combo) === keyOf(picks));
  if (hit && !isHiddenFound(state, hit.id)) {
    const m = state.meta ??= {};
    const u = m.unlocks ??= {};
    if (!Array.isArray(u.recipes)) u.recipes = [];
    u.recipes.push(hit.id);
    if (state.recipes && !state.recipes[hit.id]) state.recipes[hit.id] = 1;
    return { ok: true, found: hit.id };
  }
  state.gold += LAB.failRefund;
  recordOutsideCash(state, "오늘의 실험작 판매", LAB.failRefund);
  if (hit) return { ok: true, known: hit.id, refund: LAB.failRefund };
  return { ok: true, close: nearMiss(state, picks), refund: LAB.failRefund };
}

/** 못 찾은 레시피 재료 중 2개 이상을 맞혔으면 「거의 다 왔어요」 */
function nearMiss(state, picks) {
  for (const h of HIDDEN_RECIPES) {
    if (isHiddenFound(state, h.id)) continue;
    const pool = [...h.combo];
    let n = 0;
    for (const p of picks) { const i = pool.indexOf(p); if (i >= 0) { pool.splice(i, 1); n++; } }
    if (n >= 2) return true;
  }
  return false;
}
