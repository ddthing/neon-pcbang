// 꾸미기 파츠 판매·장착 (3D 원본은 tycoon-cosmetic-parts.mjs, 제미나이)
// 산 파츠 = state.meta.unlocks.cosmetics (업적 코스메틱과 같은 목록, 새 매장에도 유지)
// 장착 파츠 = state.meta.cosmeticParts (파츠 id 배열, 부위당 1개). 렌더러는 이 배열을 읽기만 한다.
// 순수 ESM (브라우저·Node 테스트 공용, 시스템 이모지 금지)
import { COSMETIC_PARTS_CATALOG, COSMETIC_PART_BY_ID, isPartCompatibleWithSpecies, normalizeCosmeticPartIds } from "./tycoon-cosmetic-parts.mjs";
import { recordOutsideCash } from "./tycoon-economy.mjs";

export const PART_SLOT_LABEL = { head: "머리", face: "얼굴", neck: "목", back: "등", tail: "꼬리", ear: "귀", body: "몸" };

export function partPrice(partOrId) {
  const part = typeof partOrId === "string" ? COSMETIC_PART_BY_ID.get(partOrId) : partOrId;
  return part ? Math.max(0, Math.round(Number(part.suggestedCost) || 0)) : 0;
}

/** 이 종족이 쓸 수 있는 파츠 (공용 먼저, 그다음 종족 전용). 한정 파츠는 팔지 않는다 */
export function partsForSpecies(species) {
  const list = COSMETIC_PARTS_CATALOG.filter((p) => !p.limited && isPartCompatibleWithSpecies(p, species));
  return [...list.filter((p) => !p.species), ...list.filter((p) => p.species)];
}

/** 다른 종족 전용이라 지금 목록에 안 보이는 파츠 수 (뮤즈 검수 12-07: 10개만 보이는 이유 안내) */
export function hiddenSpeciesPartCount(species) {
  return COSMETIC_PARTS_CATALOG.filter((p) => !p.limited && p.species && !isPartCompatibleWithSpecies(p, species)).length;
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
  const part = COSMETIC_PART_BY_ID.get(id);
  if (!part || part.limited) return { ok: false, reason: "invalid" };
  if (ownsPart(state, id)) return { ok: false, reason: "owned" };
  if (!isPartCompatibleWithSpecies(part, species)) return { ok: false, reason: "species" };
  const price = partPrice(part);
  if ((state.gold || 0) < price) return { ok: false, reason: "gold" };
  state.gold -= price;
  recordOutsideCash(state, "꾸미기 파츠", -price);
  if (!state.meta.unlocks) state.meta.unlocks = {};
  if (!Array.isArray(state.meta.unlocks.cosmetics)) state.meta.unlocks.cosmetics = [];
  state.meta.unlocks.cosmetics.push(id);
  setEquipped(state, withPart(equippedParts(state), id));
  return { ok: true, price };
}
