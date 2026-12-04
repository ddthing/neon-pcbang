// 첫날 안내 (③ 첫 시작 안내 · docs/tycoon-next-upgrades.md)
//
// 개업 카드에서 새 매장을 열 때만 시작한다 (`startGuide`). 기존 세이브·재개업 매장에는 `state.guide`가 없어서 나타나지 않는다.
// 꼭 거쳐야 하는 단계는 「영업 시작」과 「첫 정산」 둘뿐이다. 주문·청소·가구 옮기기는 해 보면 체크되는 선택 단계라서,
// 정산 뒤에도 남은 선택 단계를 이어서 하거나 안내를 마칠 수 있다.
//
// 보상은 직접 해 본 활동에만 붙고 상태에서 다시 계산해 한 번만 지급한다 (`done[id]`가 이미 있으면 건너뜀).
// 보상 금액 합계 30G = 주문·청소를 직접 처리한 첫날 총수입(시드 80회 368~714G)의 4~8%,
// 실제 화면에서 반쯤만 손댄 첫날(수입 152G)의 20%. 30% 예산 안이다.
// 방치 플레이(첫날 수입 45~125G)는 주문·청소 단계를 하지 않으니 골드 보상도 받지 않는다.

import { ledgerIncome } from "./tycoon-economy.mjs";

export const GUIDE_STEPS = Object.freeze([
  { id: "open", required: true, title: "영업 시작", hint: "「영업 시작」을 누르면 첫 손님이 들어와요." },
  { id: "order", title: "주문 처리", hint: "손님 머리 위 주문 말풍선을 누르면 사장님이 만들어 가져다줘요.", gold: 20 },
  { id: "clean", title: "빈자리 청소", hint: "손님이 떠난 자리의 빗자루 말풍선을 누르면 그 구역을 치워요.", gold: 10 },
  { id: "decor", title: "가구 옮기기", hint: "「배치」 → 「꾸미기」에서 러그나 화분을 마음에 드는 곳으로 옮겨 보세요.", hearts: 5 },
  { id: "settle", required: true, title: "첫 정산", hint: "오늘 장부를 훑어보고 「정산 확정」을 누르면 첫날이 끝나요." },
]);

const furnitureSig = (state) => (state.placedFurniture || [])
  .map((f) => `${f.uid}:${f.tx}:${f.ty}:${f.rot || 0}`).sort().join("|");

/** 개업 카드로 새 매장을 열 때 호출 */
export function startGuide(state) {
  state.guide = {
    v: 1,
    day: state.day || 1,
    days0: state.meta?.stats?.days || 0,
    served0: state.stats?.served || 0,
    cleaned0: state.stats?.cleaned || 0,
    furniture0: furnitureSig(state),
    done: {},
    skipped: false,
    finished: false,
  };
  return state.guide;
}

/** 저장에서 읽은 값이 망가졌으면 안내를 끈다 (없으면 그대로 없음 = 기존 세이브엔 안 뜸) */
export function normalizeGuide(raw) {
  if (!raw || typeof raw !== "object") return undefined;
  const done = {};
  if (raw.done && typeof raw.done === "object") for (const s of GUIDE_STEPS) if (raw.done[s.id]) done[s.id] = Number(raw.done[s.id]) || 1;
  return {
    v: 1,
    day: Math.max(1, Math.floor(Number(raw.day) || 1)),
    days0: Math.max(0, Math.floor(Number(raw.days0) || 0)),
    served0: Math.max(0, Math.floor(Number(raw.served0) || 0)),
    cleaned0: Math.max(0, Math.floor(Number(raw.cleaned0) || 0)),
    furniture0: typeof raw.furniture0 === "string" ? raw.furniture0 : "",
    done,
    skipped: Boolean(raw.skipped),
    finished: Boolean(raw.finished),
  };
}

export const guideActive = (state) => Boolean(state?.guide && !state.guide.skipped && !state.guide.finished);

function stepMet(state, g, id) {
  switch (id) {
    case "open": return state.dayPhase !== "prep" || state.day > g.day;
    case "order": return (state.stats?.served || 0) > g.served0;
    case "clean": return (state.stats?.cleaned || 0) > g.cleaned0;
    case "decor": return furnitureSig(state) !== g.furniture0;
    case "settle": return state.day > g.day || (state.meta?.stats?.days || 0) > g.days0;
    default: return false;
  }
}

function pushEvent(state, ev) {
  if (!Array.isArray(state.events)) state.events = [];
  state.events.push({ id: "ev-" + (++state.nextUid), ...ev });
}

/**
 * 상태를 보고 새로 해낸 단계를 체크하고 보상을 준다. 몇 번을 불러도 단계마다 한 번만 지급.
 * @returns {string[]} 이번에 새로 체크된 단계 id
 */
export function updateGuide(state) {
  if (!guideActive(state)) return [];
  const g = state.guide;
  const fresh = [];
  for (const s of GUIDE_STEPS) {
    if (g.done[s.id] || !stepMet(state, g, s.id)) continue;
    g.done[s.id] = state.day || 1;
    fresh.push(s.id);
    if (s.gold) {
      state.gold += s.gold;
      ledgerIncome(state, "quest", s.gold);
      state.totalEarned = (state.totalEarned || 0) + s.gold;
      if (state.meta?.stats) state.meta.stats.earned = (state.meta.stats.earned || 0) + s.gold;
    }
    if (s.hearts) state.hearts = (state.hearts || 0) + s.hearts;
    const reward = s.gold ? ` +${s.gold}G` : s.hearts ? ` 하트 +${s.hearts}` : "";
    pushEvent(state, { kind: s.gold ? "gold" : "heart", icon: "check", x: 400, y: 200, text: `안내 완료: ${s.title}${reward}`, sound: "coin" });
  }
  if (GUIDE_STEPS.every((s) => g.done[s.id])) {
    g.finished = true;
    pushEvent(state, { kind: "heart", icon: "party", x: 400, y: 170, text: "첫날 안내 완료!", sound: "level" });
  }
  return fresh;
}

export function skipGuide(state) {
  if (!state?.guide) return false;
  state.guide.skipped = true;
  return true;
}

const hasOrder = (state) => Object.values(state.seatStates || {}).some((ss) => ss?.occupantId && ss.need === "order");
const hasDirty = (state) => Object.values(state.seatStates || {}).some((ss) => ss?.dirty && !ss.occupantId);

/**
 * 지금 보여 줄 안내 한 줄과 가리킬 곳.
 * target: "open-btn" | "order" | "clean" | "decor" | "ledger" | null (그냥 영업을 이어 가면 되는 때)
 */
export function guideFocus(state, { ledgerOpen = false } = {}) {
  if (!guideActive(state)) return null;
  const g = state.guide;
  const total = GUIDE_STEPS.length;
  const doneCount = GUIDE_STEPS.filter((s) => g.done[s.id]).length;
  const step = (id) => GUIDE_STEPS.find((s) => s.id === id);
  const pick = (id, target) => ({ step: step(id), target, doneCount, total });
  if (!g.done.open) return pick("open", "open-btn");
  if (ledgerOpen && !g.done.settle) return pick("settle", "ledger");
  if (state.dayPhase === "open" || g.done.settle) {
    const task = state.boss?.task;
    if (!g.done.order) {
      if (task?.kind === "cook_order") return { step: { ...step("order"), hint: "조리가 시작됐어요. 게이지를 맞춰 음식을 완성해 주세요!" }, target: null, doneCount, total };
      if (task?.kind === "deliver_order") return { step: { ...step("order"), hint: "완성된 음식을 들고 손님 자리로 가고 있어요." }, target: null, doneCount, total };
      if (hasOrder(state)) return pick("order", "order");
    }
    if (!g.done.clean && hasDirty(state)) return pick("clean", "clean");
    if (g.done.settle && !g.done.decor) return pick("decor", "decor");
    if (g.done.settle && state.dayPhase === "prep" && (!g.done.order || !g.done.clean)) {
      const need = !g.done.order ? "주문 처리" : "빈자리 청소";
      return { step: { id: "next-open", title: `${need} 이어하기`, hint: `「영업 시작」을 누르고 다음 날 손님에게 ${need}를 해 보세요.` }, target: "open-btn", doneCount, total };
    }
    // 첫 주문 전에는 손님 맞이에 집중 (꾸미기는 시간을 멈추니 첫 손님이 오는 동안엔 권하지 않는다)
    if (!g.done.order) return { step: { ...step("order"), hint: "곧 손님이 와요. 머리 위에 주문 말풍선이 뜨면 눌러서 직접 처리해 보세요." }, target: null, doneCount, total };
    if (!g.done.decor) return pick("decor", "decor");
  }
  if (g.done.settle && !g.done.clean) return pick("clean", null);
  return { step: { ...step("settle"), hint: "마감 시간까지 손님을 맞아 보세요. 마감하면 장부가 떠요." }, target: null, doneCount, total };
}
