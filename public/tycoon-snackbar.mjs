// 타이쿤 v3 Phase 2 — 매점 운영: 재고 모드(자동 발주 vs 수동 대량 선구매), 일일 트렌드, 세트 메뉴.
import { BALANCE } from "./tycoon-balance.mjs";
import { RECIPES } from "./tycoon-engine.mjs";
import { cogsRate, freshLedger } from "./tycoon-economy.mjs";
import { masteryOrderMult, LIMITED_ORDER_WEIGHT } from "./tycoon-menu.mjs";

const K = () => BALANCE.snack;

export const MENU_PRICE_RANGE = Object.freeze({ min: 0.8, max: 1.2, step: 0.05 });
export const CROWD_PRICE_SENSITIVITY = Object.freeze({ student: 1.4, univ: 1.2, owl: 0.9, worker: 0.7 });

export const RECIPE_CATEGORY = {
  cup_ramen: "noodle", jjagyechi: "noodle", chicken_mayo: "noodle", night_ramen: "noodle",
  iced_tea: "drink", eolbaksa: "drink", ashatchu: "drink", energy_drink: "drink", iced_americano: "drink",
  bungeoppang: "dessert", seasonal_special: "dessert", winter_hotteok: "dessert",
  summer_bingsu: "dessert", winter_odeng: "noodle", cheer_chicken: "noodle", cheer_ade: "drink",
  spring_strawberry_latte: "drink", spring_egg_sandwich: "dessert",
  summer_bibim_ramen: "noodle",
  autumn_goguma: "dessert", autumn_hoppang: "dessert",
  heat_naengmyeon: "noodle", heat_sikhye: "drink",
  exam_toast: "noodle", monsoon_jeon: "noodle", heat_hwachae: "drink", yearend_platter: "noodle", newyear_tteokguk: "noodle", xmas_cake: "dessert", dongji_patjuk: "noodle", boreum_ogokbap: "noodle",
  hidden_jjapaguri: "noodle", hidden_cheese_bomb: "noodle", hidden_buldak_coolpis: "noodle", hidden_egg_ramen: "noodle",
};
export const CATEGORY_LABELS = { noodle: "면·밥", drink: "음료", dessert: "디저트 (당일 폐기)" };

export const SET_MENUS = [
  { id: "set_ramen_tea", name: "라면 + 아이스티", a: "cup_ramen", b: "iced_tea" },
  { id: "set_jjagye_energy", name: "짜계치 + 얼박사", a: "jjagyechi", b: "eolbaksa" },
  { id: "set_bungeo_coffee", name: "붕어빵 + 아샷추", a: "bungeoppang", b: "ashatchu" },
  { id: "set_hotteok_americano", name: "호떡·붕어빵 + 아아", a: "winter_hotteok", b: "iced_americano" },
];

export function freshSnack() {
  return { mode: "auto", stock: { noodle: 0, drink: 0, dessert: 0 }, sets: [], trends: null, waste: 0, priceMult: {} };
}

function roundedMenuPrice(mult) {
  const { min, max, step } = MENU_PRICE_RANGE;
  const clamped = Math.max(min, Math.min(max, mult));
  return Number((Math.round((clamped + Number.EPSILON) / step) * step).toFixed(2));
}

/** 구세이브에는 레시피별 기본 배율을 채운다. */
export function ensureSnackPricing(state) {
  const snack = state.snack ??= freshSnack();
  if (!snack.priceMult || typeof snack.priceMult !== "object" || Array.isArray(snack.priceMult)) {
    snack.priceMult = {};
  }
  for (const { id } of RECIPES) snack.priceMult[id] = menuPriceMult(state, id);
  return snack.priceMult;
}

export function setMenuPrice(state, recipeId, mult) {
  if (!RECIPES.some((recipe) => recipe.id === recipeId) || !Number.isFinite(mult)) return { ok: false };
  const rounded = roundedMenuPrice(mult);
  ensureSnackPricing(state)[recipeId] = rounded;
  return { ok: true, mult: rounded };
}

export function menuPriceMult(state, recipeId) {
  const mult = state.snack?.priceMult?.[recipeId];
  return Number.isFinite(mult) ? roundedMenuPrice(mult) : 1;
}

export function effectiveMenuPrice(state, recipeId, basePrice) {
  return Math.round(basePrice * menuPriceMult(state, recipeId));
}

export function menuWalkoutChance(state, crowdId, recipeId) {
  const markup = Math.max(0, menuPriceMult(state, recipeId) - 1);
  const sensitivity = Object.hasOwn(CROWD_PRICE_SENSITIVITY, crowdId) ? CROWD_PRICE_SENSITIVITY[crowdId] : 1;
  return Math.min(0.45, markup * 1.6 * sensitivity);
}

/** 수량과 수익을 기록한다. 매출 반영은 서빙 처리에서 한다. */
export function recordMenuSale(state, recipeId, amount, { bySet = false } = {}) {
  if (!RECIPES.some((recipe) => recipe.id === recipeId) || !Number.isFinite(amount) || amount < 0) return null;
  const ledger = state.ledger ??= freshLedger();
  const sales = ledger.menuSales ??= {};
  const entry = sales[recipeId] ??= { qty: 0, rev: 0, bySet: 0 };
  entry.qty += 1;
  entry.rev += amount;
  if (bySet) entry.bySet += 1;
  return entry;
}

/** item별 bySet은 세트 판매 건수다. 반환 데이터는 장부와 독립적이다. */
export function menuSalesSummary(state) {
  const items = Object.entries(state.ledger?.menuSales || {})
    .map(([recipeId, entry]) => ({ recipeId, qty: entry.qty, rev: entry.rev, bySet: entry.bySet }))
    .sort((a, b) => b.rev - a.rev || b.qty - a.qty || a.recipeId.localeCompare(b.recipeId));
  const totals = { qty: 0, rev: 0, bySet: 0 };
  for (const entry of items) {
    totals.qty += entry.qty;
    totals.rev += entry.rev;
    totals.bySet += entry.bySet;
  }
  return { items, totals };
}

export const snackOpsUnlocked = (state) => (state.level || 1) >= BALANCE.unlockLevel.snackOps;

export function setStockMode(state, mode) {
  if (mode !== "auto" && mode !== "bulk") return { ok: false };
  if (mode === "bulk" && !snackOpsUnlocked(state)) return { ok: false, reason: "level" };
  state.snack.mode = mode;
  return { ok: true };
}

/** 재고는 '자동 발주 원가 기준 G어치' 단위. 재고 1G어치를 사는 실제 가격 */
export function bulkPriceRate() {
  return K().bulkPriceRate;
}

/** 대략 몇 인분인지 (UI 표시용): 보유 레시피 평균 원가로 나눔 */
export function stockServings(state, cat) {
  const ids = Object.keys(state.recipes || {}).filter((id) => state.recipes[id] > 0 && RECIPE_CATEGORY[id] === cat);
  if (!ids.length) return 0;
  const avg = ids.reduce((a, id) => {
    const r = RECIPES.find((x) => x.id === id);
    return a + (r ? r.basePrice * cogsRate(state, id) : 10);
  }, 0) / ids.length;
  return Math.floor((state.snack?.stock?.[cat] || 0) / Math.max(1, avg));
}

/** 대량 선구매: spend G 를 내고 spend / 0.7 G어치 재고 확보 (선지불 → 매점 원가로 기록) */
export function buyStock(state, cat, spend) {
  if (state?.dayPhase === "closing") return { ok: false, reason: "settling" }; // 정산 대기 중 구매 금지 (12-09: 화면 잔고는 고정비 차감 전이라 쓰면 확정 때 폐업)
  if (state.snack.mode !== "bulk") return { ok: false, reason: "mode" };
  const g = Math.max(0, Math.floor(spend));
  if (!g || !(cat in state.snack.stock)) return { ok: false };
  if (state.gold < g) return { ok: false, reason: "gold" };
  state.gold -= g;
  state.ledger.exp.cogs += g;
  state.ledger.paidLive += g;
  const value = Math.round(g / K().bulkPriceRate);
  state.snack.stock[cat] += value;
  return { ok: true, cost: g, value };
}

/**
 * 주문 1건의 원가. 자동 발주 = 판매가 × 원가율 (즉시 결제)
 * 대량 모드 = 같은 원가만큼 재고에서 차감(이미 선지불), 모자라면 부족분을 긴급 보충 (원가율 55%).
 * 반환값만큼 호출자가 즉시 차감한다.
 */
export function orderCost(state, recipeId, price) {
  const need = Math.round(price * cogsRate(state, recipeId));
  if (state.snack?.mode !== "bulk") return { cost: need, emergency: false };
  const cat = RECIPE_CATEGORY[recipeId] || "noodle";
  const have = state.snack.stock[cat] || 0;
  if (have >= need) {
    state.snack.stock[cat] = have - need;
    return { cost: 0, emergency: false };
  }
  state.snack.stock[cat] = 0;
  state.ledger.stockouts += 1;
  const shortRatio = (need - have) / Math.max(1, need);
  return { cost: Math.round(price * K().emergencyRate * shortRatio), emergency: true };
}

/** 매일 아침 트렌드 (Lv8 이상): 2개 상승, 1개 하락 */
export function rollTrends(state, rand = Math.random) {
  if (!snackOpsUnlocked(state)) { state.snack.trends = null; return null; }
  const owned = RECIPES.filter((r) => (state.recipes?.[r.id] || 0) > 0).map((r) => r.id);
  const pool = [...owned];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  state.snack.trends = { day: state.day, up: pool.slice(0, Math.min(2, pool.length)), down: pool.slice(2, 3) };
  return state.snack.trends;
}

/** 주문 메뉴 가중치 */
export function recipeWeight(state, recipeId, { heatwave = false, budgetSnacks = false } = {}) {
  let w = 1;
  const t = state.snack?.trends;
  if (t && t.day === state.day) {
    if (t.up.includes(recipeId)) w *= K().trendUp;
    if (t.down.includes(recipeId)) w *= K().trendDown;
  }
  if (heatwave && RECIPE_CATEGORY[recipeId] === "drink") w *= K().heatwaveDrink;
  if (budgetSnacks && (recipeId === "cup_ramen" || recipeId === "iced_tea")) w *= 1.6;
  const seasonIdx = (state.seasonIndex || 0) % 4;
  if (recipeId === "winter_hotteok" && seasonIdx === 3) w *= 1.35;
  if (recipeId === "energy_drink" && (state.minutes || 0) >= 19 * 60) w *= 1.35;
  if (recipeId === "iced_americano" && (state.minutes || 0) >= 10 * 60 && (state.minutes || 0) < 17 * 60) w *= 1.3;
  if (RECIPES.find((r) => r.id === recipeId)?.limited) w *= LIMITED_ORDER_WEIGHT;
  w *= masteryOrderMult(state, recipeId);
  return w;
}

export function pickRecipe(state, owned, opts = {}, rand = Math.random) {
  if (!owned.length) return "cup_ramen";
  const ws = owned.map((id) => recipeWeight(state, id, opts));
  let r = rand() * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < owned.length; i++) { r -= ws[i]; if (r <= 0) return owned[i]; }
  return owned[owned.length - 1];
}

export function toggleSet(state, setId) {
  if (!snackOpsUnlocked(state)) return { ok: false, reason: "level" };
  const def = SET_MENUS.find((s) => s.id === setId);
  if (!def) return { ok: false };
  const i = state.snack.sets.indexOf(setId);
  if (i >= 0) { state.snack.sets.splice(i, 1); return { ok: true, on: false }; }
  if (!(state.recipes?.[def.a] > 0 && state.recipes?.[def.b] > 0)) return { ok: false, reason: "recipe" };
  if (state.snack.sets.length >= K().maxSets) return { ok: false, reason: "slots" };
  state.snack.sets.push(setId);
  return { ok: true, on: true };
}

/** 세트 첫 메뉴를 서빙한 뒤 이어서 주문할 메뉴 (없으면 null) */
export function setFollowUp(state, recipeId, rand = Math.random) {
  for (const id of state.snack?.sets || []) {
    const def = SET_MENUS.find((s) => s.id === id);
    if (def?.a === recipeId && rand() < K().setFollowChance) return def.b;
  }
  return null;
}

/** 정산 때: 디저트 재고 폐기 */
export function snackOvernight(state) {
  const servings = state.snack ? stockServings(state, "dessert") : 0;
  const value = state.snack?.stock?.dessert || 0;
  const wasted = Math.round(value * K().bulkPriceRate); // 실제로 지불했던 금액
  if (state.snack) {
    state.snack.stock.dessert = 0;
    state.snack.waste = wasted;
  }
  return { wastedUnits: servings, wasted };
}
