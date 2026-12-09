// 꾸미기 파츠 판매·장착 (3D 원본은 tycoon-cosmetic-parts.mjs, 제미나이)
// 산 파츠 = state.meta.unlocks.cosmetics (업적 코스메틱과 같은 목록, 새 매장에도 유지)
// 장착 파츠 = state.meta.cosmeticParts (파츠 id 배열, 부위당 1개). 렌더러는 이 배열을 읽기만 한다.
// 순수 ESM (브라우저·Node 테스트 공용, 시스템 이모지 금지)
import { COSMETIC_PARTS_CATALOG, COSMETIC_PART_BY_ID, isPartCompatibleWithSpecies, normalizeCosmeticPartIds } from "./tycoon-cosmetic-parts.mjs";
import { recordOutsideCash, buyGuard } from "./tycoon-economy.mjs";

export const PART_SLOT_LABEL = { head: "머리", face: "얼굴", neck: "목", back: "등", tail: "꼬리", ear: "귀", body: "몸" };

export function partPrice(partOrId) {
  const part = typeof partOrId === "string" ? COSMETIC_PART_BY_ID.get(partOrId) : partOrId;
  return part ? Math.max(0, Math.round(Number(part.suggestedCost) || 0)) : 0;
}

/** 이 종족이 쓸 수 있는 파츠 (공용 먼저, 그다음 종족 전용). 한정 파츠는 팔지 않는다 (state 를 주면 받은 한정 파츠 포함) */
export function partsForSpecies(species, state = null) {
  // 한정 파츠(신년 등)는 받은 것만 목록에 보인다
  const list = COSMETIC_PARTS_CATALOG.filter((p) => (!p.limited || (state && ownsPart(state, p.id))) && isPartCompatibleWithSpecies(p, species));
  return [...list.filter((p) => !p.species), ...list.filter((p) => p.species)];
}

/** 다른 종족 전용이라 지금 목록에 안 보이는 파츠 수 (뮤즈 검수 12-07: 10개만 보이는 이유 안내) */
export function hiddenSpeciesPartCount(species, tab = null) {
  return COSMETIC_PARTS_CATALOG.filter((p) => !p.limited && p.species && !isPartCompatibleWithSpecies(p, species)
    && (!tab || (p.slot === "head" ? "headset" : "accessory") === tab)).length;
}

export function ownsPart(state, id) {
  return Boolean(COSMETIC_PART_BY_ID.get(id) && state?.meta?.unlocks?.cosmetics?.includes(id));
}

/** 장착 중인 파츠 (저장값 정리 + 산 것만 + 부위당 1개) */
export function equippedParts(state) {
  const raw = normalizeCosmeticPartIds(state?.meta?.cosmeticParts);
  const out = [];
  const slots = new Set();
  for (const id of raw) {
    const part = COSMETIC_PART_BY_ID.get(id);
    if (!ownsPart(state, id) || slots.has(part.slot)) continue;
    slots.add(part.slot);
    out.push(id);
  }
  return out;
}

function setEquipped(state, ids) {
  if (!state.meta) return;
  state.meta.cosmeticParts = ids;
}

/** 같은 부위 파츠를 빼고 끼운다. 미리보기(안 산 파츠)에도 쓴다 */
export function withPart(ids, id) {
  const part = COSMETIC_PART_BY_ID.get(id);
  if (!part) return ids.slice();
  return [...ids.filter((x) => COSMETIC_PART_BY_ID.get(x)?.slot !== part.slot), id];
}

export function equipCosmeticPart(state, id, species) {
  const part = COSMETIC_PART_BY_ID.get(id);
  if (!part) return { ok: false, reason: "invalid" };
  if (!ownsPart(state, id)) return { ok: false, reason: "not-owned" };
  if (!isPartCompatibleWithSpecies(part, species)) return { ok: false, reason: "species" };
  setEquipped(state, withPart(equippedParts(state), id));
  return { ok: true };
}

export function unequipCosmeticPart(state, id) {
  setEquipped(state, equippedParts(state).filter((x) => x !== id));
  return { ok: true };
}

/** 골드로 사고 바로 장착한다 */
export function buyCosmeticPart(state, id, species) {
  if (state?.dayPhase === "closing") return { ok: false, reason: "settling" }; // 정산 대기 중 구매 금지 (12-09: 화면 잔고는 고정비 차감 전이라 쓰면 확정 때 폐업)
  const part = COSMETIC_PART_BY_ID.get(id);
  if (!part || part.limited) return { ok: false, reason: "invalid" };
  if (ownsPart(state, id)) return { ok: false, reason: "owned" };
  if (!isPartCompatibleWithSpecies(part, species)) return { ok: false, reason: "species" };
  const price = partPrice(part);
  if ((state.gold || 0) < price) return { ok: false, reason: "gold" };
  { const guard = buyGuard(state, price); if (guard) return guard; }
  state.gold -= price;
  recordOutsideCash(state, "꾸미기 파츠", -price);
  if (!state.meta.unlocks) state.meta.unlocks = {};
  if (!Array.isArray(state.meta.unlocks.cosmetics)) state.meta.unlocks.cosmetics = [];
  state.meta.unlocks.cosmetics.push(id);
  setEquipped(state, withPart(equippedParts(state), id));
  return { ok: true, price };
}

// ── 드레스룸 탭 통합 (12-07 사용자 요청): 파츠는 「모자」·「악세사리」 탭에 섞이고, 같은 자리는 하나만 낀다 ──

/** 기존 악세사리(아바타 코드 6번째 칸) 번호 → 파츠와 겹치는 자리. 없는 번호(마이크·텀블러 등 손에 드는 것)는 안 겹친다 */
export const ACCESSORY_PART_SLOT = Object.freeze({
  1: "face", 2: "face", 3: "neck", 4: "neck", 5: "back", 6: "back", 8: "back",
  10: "back", 11: "face", 12: "face", 13: "body", 14: "face", 15: "body",
});

/** 파츠가 들어갈 드레스룸 탭: 머리 → 모자, 나머지(얼굴·목·등·몸·귀·꼬리) → 악세사리 */
export function partTab(partOrId) {
  const part = typeof partOrId === "string" ? COSMETIC_PART_BY_ID.get(partOrId) : partOrId;
  return part?.slot === "head" ? "headset" : "accessory";
}

/** 이 자리에 낀 파츠를 뺀다 (모자·악세사리를 고를 때) */
export function clearPartsInSlot(state, slot) {
  if (!slot) return;
  setEquipped(state, equippedParts(state).filter((id) => COSMETIC_PART_BY_ID.get(id)?.slot !== slot));
}

/**
 * 파츠를 끼면 같은 자리의 모자·악세사리를 벗긴 아바타 설정을 돌려준다 (원본은 건드리지 않음).
 * 머리 파츠는 모자와, 얼굴·목·등·몸 파츠는 같은 자리 악세사리와 겹치므로 그쪽을 벗긴다.
 */
export function wardrobeWithoutConflict(cfg, partOrId) {
  const part = typeof partOrId === "string" ? COSMETIC_PART_BY_ID.get(partOrId) : partOrId;
  const out = { ...cfg };
  if (!part) return out;
  if (part.slot === "head") out.headset = 0;
  if (ACCESSORY_PART_SLOT[out.accessory || 0] === part.slot) out.accessory = 0;
  return out;
}

/** 낀 파츠와 겹치는 모자·악세사리를 벗긴 설정 (예전 저장처럼 둘 다 끼고 있으면 파츠를 우선) */
export function resolveWardrobeConflicts(cfg, partIds) {
  let out = { ...cfg };
  for (const id of partIds || []) out = wardrobeWithoutConflict(out, id);
  return out;
}
