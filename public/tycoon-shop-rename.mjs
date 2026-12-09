// 가게 이름 바꾸기 (축 14-7 이름변경권, 2026-12-08 사용자 확정: 가게 이름만 유료, e스포츠 이름은 계속 무료)
// 능력치·수익에 영향 없는 편의 소모품 = 남는 G를 흡수하는 골드 싱크.
// 첫 변경은 무료, 두 번째부터 유료. 횟수는 계정(meta)에 남아 자발적 폐업 뒤에도 이어진다.
import { recordOutsideCash, buyGuard } from "./tycoon-economy.mjs";

export const SHOP_RENAME = Object.freeze({
  // 가격(12-08 사용자 확정: 계단식): 무료 → 500 → 1,000 → 2,000G, 그 뒤로는 2,000G.
  // 첫 유료 500G = 보통 플레이 시뮬(sim-balance long-mid 60일, 시드 7·11) 중반(20~40일차) 보유 골드 650~1,550G,
  // 꾸미기 파츠 320~1,180G 사이의 하루치 벌이. 자주 바꿀수록 올라 후반에 쌓인 G를 흡수한다.
  steps: Object.freeze([0, 500, 1000, 2000]),
  maxLen: 14,
});

/** 개업 카드와 같은 글자 규칙 (한글·영문·숫자·공백·_·-·!·가운뎃점) */
export const SHOP_NAME_RE = /^[\p{L}\p{N} _·\-!]*$/u;

/** 지금까지 바꾼 횟수 */
export function shopRenameCount(state) {
  const n = Number(state?.meta?.shopRenames);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

/** n번째(0부터) 변경 가격 */
export function shopRenameCostAt(n) {
  const steps = SHOP_RENAME.steps;
  return steps[Math.min(Math.max(0, n), steps.length - 1)];
}

/** 다음 변경 가격 (첫 변경은 0) */
export function shopRenameCost(state) {
  return shopRenameCostAt(shopRenameCount(state));
}

/** 이름 검사: { ok, name } 또는 { ok: false, reason: empty|chars|long|same } */
export function checkShopName(raw, current = "") {
  const value = String(raw ?? "");
  const name = value.trim().replace(/\s+/g, " ");
  if (!name) return { ok: false, reason: "empty" };
  if (!SHOP_NAME_RE.test(value)) return { ok: false, reason: "chars" };
  if (name.length > SHOP_RENAME.maxLen) return { ok: false, reason: "long" };
  if (name === String(current || "").trim()) return { ok: false, reason: "same" };
  return { ok: true, name };
}

export const SHOP_RENAME_ERROR_TEXT = Object.freeze({
  empty: "새 가게 이름을 적어 주세요",
  chars: "<, >, @ 같은 특수문자는 쓸 수 없어요",
  long: `${SHOP_RENAME.maxLen}자까지 쓸 수 있어요`,
  same: "지금 이름과 같아요",
  gold: "골드가 모자라요",
});

/** 가게 이름 바꾸기. 성공하면 { ok, name, cost } */
export function renameShop(state, raw) {
  if (state?.dayPhase === "closing") return { ok: false, reason: "settling" }; // 정산 대기 중 구매 금지 (12-09: 화면 잔고는 고정비 차감 전이라 쓰면 확정 때 폐업)
  const c = checkShopName(raw, state?.shopName);
  if (!c.ok) return c;
  const cost = shopRenameCost(state);
  if ((state.gold || 0) < cost) return { ok: false, reason: "gold", cost };
  { const guard = buyGuard(state, cost); if (guard) return guard; }
  if (cost > 0) {
    state.gold -= cost;
    recordOutsideCash(state, "가게 이름 변경", -cost);
  }
  if (!state.meta) state.meta = {};
  state.meta.shopRenames = shopRenameCount(state) + 1;
  state.shopName = c.name;
  state.recent = { ...(state.recent || {}), rename: { id: c.name, day: state.day || 1 } }; // 축 14-3 단골 대사 「간판 바뀌었네요」
  return { ok: true, name: c.name, cost };
}
