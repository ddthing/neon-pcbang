// 2호점 (docs/second-shop-plan.md). 순수 모듈: DOM 없음.
// 사장님 기록(골드·달력·업적·칭호·e스포츠 팀)은 하나, 가게(구역·가구·알바·경쟁점·세금)는 가게마다 따로.
// 지금 하는 가게는 state 전체, 비워 둔 가게는 state.branches 에 한 덩어리로 들어간다.
// 비워 둔 가게는 시간이 멈춘다: 돌아올 때 그 가게의 날짜 칸을 비운 날수만큼 미뤄 떠날 때 모습 그대로 잇는다.
// 돈은 그동안 매일 최근 7일 평균 순이익의 일부를 번다 (마이너스는 0).
// 엔진과 서로 import 하지만 최상위에서는 상대 모듈 값을 쓰지 않는다.
import { createCleanState, ZONES } from "./tycoon-engine.mjs";
import { shopRankDef } from "./tycoon-achievements.mjs";
import { freshLedger, INCOME_KEYS, EXPENSE_KEYS } from "./tycoon-economy.mjs";

export const BRANCH = Object.freeze({
  max: 4, // 가게 수 상한 (1호점 포함). 상권이 4곳이라 상권마다 하나
  // 개업 자금: [2호점, 3호점, 4호점]. 시뮬레이션으로 맞춘 값 (docs/second-shop-plan.md 14절)
  openCosts: [25_000, 60_000, 120_000],
  openCost: 25_000, // 2호점 (옛 이름, 화면·테스트 호환)
  // 비워 둔 가게 하루 수입 = 최근 7일 평균 순이익 × 비율. 가게 수(전체)별로 [2곳, 3곳, 4곳]
  awayRates: [0.6, 0.6, 0.6],
  awayRate: 0.6, // 2곳일 때 (옛 이름)
  avgDays: 7,
  minRankTier: 2, // 「동네 명소」
});

/** 다음 가게 개업 자금 (지금 가게 수 기준) */
export function nextOpenCost(state) {
  const i = Math.max(0, Math.min(BRANCH.openCosts.length - 1, shopCount(state) - 1));
  return BRANCH.openCosts[i];
}
/** 가게가 n곳일 때 비워 둔 가게 한 곳의 수입 비율 */
export function awayRateFor(n) {
  const i = Math.max(0, Math.min(BRANCH.awayRates.length - 1, (n || 2) - 2));
  return BRANCH.awayRates[i];
}

/** 사장님 몫: 가게를 옮겨도 따라다닌다. 나머지 칸은 전부 가게 몫 */
export const OWNER_KEYS = Object.freeze([
  "version", "ownerName", "avatar", "bossSkin", "equippedTitle", "gold", "level", "exp",
  "day", "seasonIndex", "minutes", "dayPhase", "speed", "meta", "perksEquipped", "esports",
  "quests", "weekly", "newYear", "kdays", "relaxed", "guide", "events", "branches", "activeBranch",
  // 하루 횟수 제한은 사장님 한 명 기준 (가게를 옮겨 다니며 두 배로 쓰지 않게, 검수 8)
  "ads", "lab",
]);
/** meta 안에서 가게 몫인 칸 (가게 등급은 가게마다) */
export const SHOP_META_KEYS = Object.freeze(["shopRank"]);
/** 영업이 끝난 뒤엔 비어 있어야 하는 칸 (비워 둘 때 버린다) */
const TRANSIENT_KEYS = ["customers", "counterQueue", "events", "scenario"];

/** 날짜 칸: 이름이 day/until 이거나 ...Day/...Until 로 끝나는 정수 */
const SHIFT_KEY = /^(day|until)$|Day$|Until$/;
/** 기록(지나간 날의 장부·연표)은 미루지 않는다. 화면에 「n일차」로 보이는 지난 기록이라서 */
const SHIFT_SKIP = new Set(["econ.history", "occasions.timeline", "occasions.done", "ledger", "stats", "tax.history", "tax.filed", "awards.history", "awards.pending"]); // 시상 기록은 지난 날짜라 옮기지 않는다 (12-18 점검)
/** 이름 규칙에 안 걸리는 날짜 칸 (검수 9) */
const SHIFT_EXTRA = new Set(["eventsMeta.releaseSeason", "stories.active.from"]); // 이야기 시작일 (12-18 점검)
/** 값이 { id: 날짜 } 표인 칸: 이름이 Until/Day 로 끝나는 객체 (예: marketing.cooldownUntil[광고 id]) */
const SHIFT_MAP = /Until$|Day$/;
/** 비워 둔 가게 하루 수입에 넣는 칸: 영업 수입과 영업 비용만 (미션 보상·이벤트·이자·대출은 빼서, 검수 5) */
/** 모듈 순환(economy 를 먼저 불러올 때)에도 안 터지게 처음 쓸 때 센다 */
let awayCols = null;
const awayIdx = () => (awayCols ??= {
  i: ["pc", "snack", "floor2", "tip"].map((k) => INCOME_KEYS.indexOf(k)),
  e: ["rent", "power", "maint", "wage", "cogs"].map((k) => EXPENSE_KEYS.indexOf(k)),
});
/** 사장님 한 명에게 한 번만 있는 기념일 (누적 손님은 사장님 통계, 첫 단골도 사장님의 단골) */
const OWNER_ANNIV = /^(guests|regular):/;

const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
const BRANCH_ID = /^b[1-9]$/;

export function branchesOf(state) {
  return Array.isArray(state?.branches) ? state.branches : [];
}
export const activeBranchId = (state) => (BRANCH_ID.test(state?.activeBranch || "") ? state.activeBranch : "b1");
export const shopCount = (state) => 1 + branchesOf(state).length;

/** 랭킹에 올리는 사장님 누적 매출: 모든 가게 합 + 닫은 가게가 벌었던 돈(meta.closedEarned) */
export function ownerTotalEarned(state) {
  const closed = Number(state?.meta?.closedEarned) || 0;
  return branchesOf(state).reduce((sum, b) => sum + (Number(b.shop?.totalEarned) || 0), (Number(state?.totalEarned) || 0) + closed);
}

/**
 * 가게 상태의 날짜 칸을 n일 미룬다 (비워 둔 동안 멈춰 있던 가게를 오늘로 데려올 때).
 * 미룬 칸의 경로 목록을 돌려준다 (테스트가 새로 생긴 날짜 칸을 알아채게).
 */
export function shiftShopDays(shop, n) {
  const moved = [];
  if (!isObj(shop) || !Number.isInteger(n) || n === 0) return moved;
  const walk = (node, path) => {
    if (SHIFT_SKIP.has(path)) return;
    if (Array.isArray(node)) { node.forEach((x) => walk(x, `${path}[]`)); return; }
    if (!isObj(node)) return;
    for (const [k, v] of Object.entries(node)) {
      const p = path ? `${path}.${k}` : k;
      if ((SHIFT_KEY.test(k) || SHIFT_EXTRA.has(p)) && Number.isInteger(v) && v >= 1) { node[k] = v + n; moved.push(p); }
      else if (SHIFT_MAP.test(k) && isObj(v) && Object.values(v).every((x) => Number.isFinite(x))) {
        for (const [id, x] of Object.entries(v)) if (Number.isInteger(x) && x >= 1) { v[id] = x + n; moved.push(`${p}{}`); }
      } else if (v && typeof v === "object") walk(v, p);
    }
  };
  walk(shop, "");
  return moved;
}

/** state 에서 가게 몫만 떼어 낸다 (비워 둘 가게) */
export function shopPart(state) {
  const shop = {};
  for (const [k, v] of Object.entries(state)) {
    if (OWNER_KEYS.includes(k) || TRANSIENT_KEYS.includes(k)) continue;
    shop[k] = v;
  }
  shop.customers = [];
  shop.counterQueue = [];
  shop.shopMeta = {};
  for (const k of SHOP_META_KEYS) if (state.meta?.[k] !== undefined) shop.shopMeta[k] = state.meta[k];
  return JSON.parse(JSON.stringify(shop));
}

/** 가게 몫과 사장님 몫을 합쳐 지금 하는 가게 state 로 */
function joinShop(owner, shop) {
  const { shopMeta, ...rest } = shop;
  const meta = { ...(owner.meta || {}) };
  for (const k of SHOP_META_KEYS) {
    if (shopMeta && shopMeta[k] !== undefined) meta[k] = shopMeta[k];
    else delete meta[k];
  }
  return { ...rest, ...owner, meta };
}

/** 사장님 몫 (깊은 복사: 새 state 가 넘겨준 state 와 칸을 나눠 쓰지 않게, 검수 12) */
function ownerPart(state) {
  const owner = {};
  for (const k of OWNER_KEYS) if (state[k] !== undefined && k !== "branches") owner[k] = state[k];
  return JSON.parse(JSON.stringify(owner));
}

/** 가게 등급 승급 보상을 받은 등급 (사장님 몫 meta.rankRewarded). 지금 가게에서 오른 등급을 채워 넣는다 (검수 4) */
function noteRankRewards(state) {
  if (!state.meta) return;
  const got = isObj(state.meta.rankRewarded) ? state.meta.rankRewarded : (state.meta.rankRewarded = {});
  for (const [id, d] of Object.entries(state.meta.shopRank?.reached || {})) if (got[id] == null) got[id] = Number.isInteger(d) ? d : 0;
}

/** 사장님 한 명에게 한 번인 기념일(누적 손님·첫 단골)을 다른 가게 기념일 기록에도 「지난 것」으로 (검수 3) */
function carryOwnerAnniversaries(fromOcc, toOcc) {
  if (!isObj(toOcc)) return;
  if (!isObj(toOcc.done)) toOcc.done = {};
  for (const [k, d] of Object.entries(isObj(fromOcc?.done) ? fromOcc.done : {})) {
    if (OWNER_ANNIV.test(k) && d != null && toOcc.done[k] == null) toOcc.done[k] = 0;
  }
  if (Array.isArray(toOcc.queue)) toOcc.queue = toOcc.queue.filter((k) => toOcc.done[k] == null);
}

/** 가게가 「동네 명소」에 한 번이라도 올랐는가 (지금 가게는 meta.shopRank, 비워 둔 가게는 shopMeta.shopRank) */
const rankReached = (rank) => Object.keys(isObj(rank?.reached) ? rank.reached : {}).concat(rank?.id || [])
  .some((id) => (shopRankDef(id).tier || 0) >= BRANCH.minRankTier);
const allZones = (zones) => ZONES.every((z) => (zones || []).includes(z.id));

/** 다음 가게를 낼 수 있는가. 이미 연 가게가 모두 「동네 명소」에 오르고 1층 구역을 다 열어야 한다 */
export function canOpenBranch(state) {
  if (!state || state.scenario) return { ok: false, reason: "scenario" };
  if (shopCount(state) >= BRANCH.max) return { ok: false, reason: "max" };
  if ((shopRankDef(state.meta?.shopRank?.id).tier || 0) < BRANCH.minRankTier) return { ok: false, reason: "rank" };
  if (!allZones(state.unlockedZones)) return { ok: false, reason: "zones" };
  for (const b of branchesOf(state)) {
    if (!rankReached(b.shop?.shopMeta?.shopRank)) return { ok: false, reason: "branchRank", id: b.id };
    if (!allZones(b.shop?.unlockedZones)) return { ok: false, reason: "branchZones", id: b.id };
  }
  if (state.dayPhase !== "prep") return { ok: false, reason: "phase" };
  if ((state.gold || 0) < nextOpenCost(state)) return { ok: false, reason: "gold" };
  return { ok: true };
}

/** 이미 가게가 있는 상권 id 목록 */
export function usedDistricts(state) {
  return [state?.market?.district || "home", ...branchesOf(state).map((b) => b.shop?.market?.district || "home")];
}

/**
 * 2호점 내기. 새 가게는 비워 둔 가게로 들어가고, 옮겨 가는 건 switchBranch 로 따로 한다.
 * district = 1호점과 다른 상권 id
 */
export function openBranch(state, { shopName, district } = {}) {
  const can = canOpenBranch(state);
  if (!can.ok) return can;
  if (!district || usedDistricts(state).includes(district)) return { ok: false, reason: "district" };
  const cost = nextOpenCost(state);
  const fresh = createCleanState({
    shopName: String(shopName || `${state.shopName} ${shopCount(state) + 1}호점`).slice(0, 14),
    ownerName: state.ownerName, avatar: state.avatar, bossSkin: state.bossSkin,
    dayPhase: "prep", district, relaxed: Boolean(state.relaxed),
  });
  const shop = shopPart(fresh);
  // 새 가게는 1일차 기준으로 만들어졌다: 오늘로 미룬다 (개업일·경쟁점 일정이 오늘부터 시작)
  shiftShopDays(shop, (state.day || 1) - 1);
  shop.shopMeta = { shopRank: { id: "alley", reached: { alley: state.day || 1 } } };
  // 기념일: 개업 n일은 이 가게 개업일부터 센다(openDay). 누적 손님·첫 단골은 사장님 몫이라 이미 지난 건 다시 주지 않는다
  const occ = isObj(shop.occasions) ? shop.occasions : (shop.occasions = {});
  occ.openDay = state.day || 1;
  occ.done = {};
  const guests = state.meta?.stats?.guests || 0;
  for (const k of Object.keys(isObj(state.occasions?.done) ? state.occasions.done : {})) if (OWNER_ANNIV.test(k)) occ.done[k] = 0;
  for (const n of [1000, 5000, 10000]) if (guests >= n) occ.done[`guests:${n}`] = 0;
  occ.done["regular:365"] = 0; // 첫 단골 1주년은 1호점이 맡는다
  occ.queue = [];
  // 1호점도 개업 n일을 자기 날수로 센다: 비워 둔 동안 openDay 가 같이 미뤄져야 기념일을 잃지 않는다 (재검수 1)
  if (isObj(state.occasions) && !Number.isInteger(state.occasions.openDay)) state.occasions.openDay = 1;
  noteRankRewards(state);
  const used = new Set([activeBranchId(state), ...branchesOf(state).map((b) => b.id)]);
  let n = 1;
  while (used.has(`b${n}`)) n += 1;
  const id = `b${n}`;
  state.gold -= cost;
  if (!state.activeBranch) state.activeBranch = "b1";
  state.branches = [...branchesOf(state), { id, shop, openedDay: state.day || 1, awayDays: 0, awayEarned: 0 }];
  return { ok: true, id };
}

/**
 * 가게 옮기기 (준비 시간에만). 새 state 를 돌려준다 (넘겨준 state 는 그대로).
 * away = 갈 가게가 비어 있던 동안의 정산 { days, earned }
 */
export function switchBranch(state, toId) {
  if (!state || state.scenario) return { ok: false, reason: "scenario" };
  if (state.dayPhase !== "prep") return { ok: false, reason: "phase" };
  const list = branchesOf(state);
  const target = list.find((b) => b.id === toId);
  if (!target || !isObj(target.shop)) return { ok: false, reason: "missing" };
  const fromId = activeBranchId(state);
  const owner = ownerPart(state);
  const leaving = { id: fromId, shop: shopPart(state), openedDay: state.branchOpened || 1, awayDays: 0, awayEarned: 0 };
  const shop = JSON.parse(JSON.stringify(target.shop));
  shiftShopDays(shop, target.awayDays || 0);
  carryOwnerAnniversaries(state.occasions, shop.occasions);
  const next = joinShop(owner, shop);
  next.customers = [];
  next.counterQueue = [];
  next.events = [];
  next.ledger = freshLedger(next.gold); // 오늘 장부는 옮긴 뒤 잔고로 새로 (검수 6)
  // 떠나는 가게에서 오른 등급도 보상 받은 것으로 (넘겨준 state 는 건드리지 않고 새 state 에만, 재검수 7)
  next.meta.rankRewarded = { ...(isObj(state.meta?.rankRewarded) ? state.meta.rankRewarded : {}) };
  for (const [id, d] of Object.entries(state.meta?.shopRank?.reached || {})) if (next.meta.rankRewarded[id] == null) next.meta.rankRewarded[id] = Number.isInteger(d) ? d : 0;
  next.branches = [...list.filter((b) => b.id !== toId), leaving].sort((a, b) => a.id.localeCompare(b.id));
  next.activeBranch = toId;
  next.branchOpened = target.openedDay || 1; // 이름이 Day 로 끝나면 날짜 미루기에 걸린다
  return { ok: true, state: next, away: { days: target.awayDays || 0, earned: target.awayEarned || 0 } };
}

/** 장부 한 줄의 영업 이익 (영업 수입 − 영업 비용). 칸별 기록이 없는 옛 줄은 순이익 */
function operatingNet(h) {
  if (!Array.isArray(h?.i) || !Array.isArray(h?.e)) return Number(h?.net) || 0;
  const sum = (arr, idx) => idx.reduce((a, i) => a + (Number(arr[i]) || 0), 0);
  const c = awayIdx();
  return sum(h.i, c.i) - sum(h.e, c.e);
}

/** 비워 둔 가게 하루 수입 (최근 7일 평균 영업 이익 × awayRate, 마이너스면 0) */
export function awayDailyIncome(shop, shops = 2) {
  const hist = (shop?.econ?.history || []).slice(-BRANCH.avgDays);
  if (!hist.length) return 0;
  const avg = hist.reduce((a, h) => a + operatingNet(h), 0) / hist.length;
  return Math.max(0, Math.round(avg * awayRateFor(shops)));
}

/**
 * 하루 마감 때 (completeDay) 비워 둔 가게 정산. 쉬는 날은 두 가게 모두 쉬므로 수입이 없다.
 * 돌려주는 값: 오늘 번 합계
 */
export function settleAwayBranches(state, { holiday = false } = {}) {
  let total = 0;
  for (const b of branchesOf(state)) {
    if (!isObj(b.shop)) continue;
    b.awayDays = (b.awayDays || 0) + 1;
    if (holiday) continue;
    const inc = awayDailyIncome(b.shop, shopCount(state));
    if (!inc) continue;
    b.awayEarned = (b.awayEarned || 0) + inc;
    b.shop.totalEarned = (Number(b.shop.totalEarned) || 0) + inc;
    total += inc;
  }
  if (total) {
    state.gold += total;
    // 업적, 칭호, 1호점 등급이 보는 사장님 누적 매출에도 넣는다 (랭킹 매출과 같게, 사용자 결정 12-18)
    if (state.meta?.stats) state.meta.stats.earned = (Number(state.meta.stats.earned) || 0) + total;
  }
  return total;
}

/**
 * 지금 가게를 닫는다 (폐업). 다른 가게가 있으면 그 가게로 옮겨 가고 지금 가게는 지운다.
 * 다른 가게가 없으면 { ok: false } (지금처럼 새 매장으로).
 */
export function closeActiveBranch(state) {
  const list = branchesOf(state);
  if (!list.length) return { ok: false, reason: "last" };
  const prep = { ...state, dayPhase: "prep", scenario: undefined };
  const moved = switchBranch(prep, list[0].id);
  if (!moved.ok) return moved;
  moved.state.branches = moved.state.branches.filter((b) => b.id !== activeBranchId(state));
  // 닫은 가게가 번 돈은 사장님 누적 매출에 남긴다 (랭킹이 새 매장으로 착각하지 않게, 재검수 2)
  const m = moved.state.meta;
  m.closedEarned = (Number(m.closedEarned) || 0) + Math.max(0, Number(state.totalEarned) || 0);
  return moved;
}

/** 불러온 저장의 branches 칸을 안전하게 (모양이 깨진 항목은 버린다) */
export function normalizeBranches(state) {
  if (state.activeBranch !== undefined && !BRANCH_ID.test(state.activeBranch || "")) {
    // 깨진 값이면 비워 둔 가게와 겹치지 않는 번호로 (b1 을 덮어 진짜 b1 가게를 버리지 않게, 재검수 7)
    const taken = new Set(branchesOf(state).map((b) => b?.id));
    let n = 1;
    while (taken.has(`b${n}`)) n += 1;
    state.activeBranch = `b${n}`;
  }
  const seen = new Set([activeBranchId(state)]);
  state.branches = branchesOf(state).filter((b) => {
    if (!isObj(b) || !BRANCH_ID.test(b.id || "") || seen.has(b.id) || !isObj(b.shop)) return false;
    seen.add(b.id);
    b.awayDays = Number.isInteger(b.awayDays) && b.awayDays >= 0 ? b.awayDays : 0;
    b.awayEarned = Number.isFinite(b.awayEarned) && b.awayEarned >= 0 ? Math.round(b.awayEarned) : 0;
    b.openedDay = Number.isInteger(b.openedDay) && b.openedDay >= 1 ? b.openedDay : 1;
    return true;
  }).slice(0, BRANCH.max - 1);
  if (!state.branches.length && !state.activeBranch) delete state.branches;
  return state;
}
