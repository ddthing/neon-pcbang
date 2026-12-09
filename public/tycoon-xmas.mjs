// 크리스마스 시즌 (노션 「크리스마스 시즌 콘텐츠」, 12-09 사용자 지시). 모델은 제미나이, 규칙은 클로드.
//   · 기간: 해마다 실제 12/18 ~ 12/31 (한국 시각) — 서버 공동 목표(크리스마스 케이크)와 같은 기간, 제야의 종으로 이어진다.
//   · 시즌 한정 원칙: 팔지 않는다. 기간 안에 게임 속 하루 영업을 마감할 때마다 선물 하나 (파츠 6 + 데코 5 = 11개, 정해진 순서).
//     실제 날짜가 아니라 영업일로 세므로 매일 접속할 필요가 없다 (한 번에 몰아서 받아도 된다 · 연속 출석 압박 없음).
//   · 이미 가진 것은 건너뛰고 다음 것을 준다 (다음 해 같은 기간에 다시 열리면 못 받은 것만).
// 순수 ESM (브라우저·Node 테스트 공용, 시스템 이모지 금지). 엔진을 import 하지 않는다.
import { kstDateKey } from "./tycoon-coop.mjs";
import { COSMETIC_PART_BY_ID } from "./tycoon-cosmetic-parts.mjs";

export const XMAS = Object.freeze({ fromMD: "12-18", toMD: "12-31" });

/** 데코 가구 5종 (무료 · 1개씩 · 선물로만 해금). 3D 모델은 tycoon-furniture-models.mjs */
export const XMAS_FURNITURE = [
  { id: "xmas_tree", name: "크리스마스 트리", decor: 18, w: 2, h: 2, desc: "파스텔 오너먼트와 꼬마전구를 두른 4단 트리. 발치에 선물 상자 둘" },
  { id: "xmas_snowman", name: "눈사람 장식", decor: 12, w: 1, h: 1, desc: "자두색 실크햇에 당근 코, 줄무늬 목도리를 두른 2단 눈사람" },
  { id: "xmas_gift_pile", name: "선물 더미", decor: 8, w: 1, h: 1, desc: "리본을 묶은 파스텔 선물 상자 다섯 개를 쌓은 더미" },
  { id: "xmas_wreath_stand", name: "리스 이젤", decor: 10, w: 1, h: 1, desc: "나무 이젤에 세운 상록 리스와 코랄 리본" },
  { id: "xmas_garland_arch", name: "전구 아치", decor: 14, w: 2, h: 1, desc: "상록 기둥 사이로 꼬마전구가 반짝이는 아치" },
].map((f) => ({
  ...f, category: "prop", cost: 0, reward: true, limit: 1, xmas: true,
  stats: [`데코 +${f.decor}`, "크리스마스 한정"],
}));
export const XMAS_FURNITURE_HEIGHT = Object.freeze({
  xmas_tree: 2.4, xmas_snowman: 1.32, xmas_gift_pile: 0.84, xmas_wreath_stand: 1.5, xmas_garland_arch: 2.05,
});

/** 받는 순서: 첫날 트리 → 눈사람 세트 → 루돌프 세트 사이사이에 데코 */
export const XMAS_GIFTS = Object.freeze([
  { kind: "furniture", id: "xmas_tree" },
  { kind: "part", id: "cp_xmas_carrot_nose" },
  { kind: "part", id: "cp_xmas_snowman_hat" },
  { kind: "furniture", id: "xmas_snowman" },
  { kind: "part", id: "cp_xmas_snowman_suit" },
  { kind: "furniture", id: "xmas_gift_pile" },
  { kind: "part", id: "cp_xmas_rudolph_nose" },
  { kind: "part", id: "cp_xmas_antler_band" },
  { kind: "furniture", id: "xmas_wreath_stand" },
  { kind: "part", id: "cp_xmas_rudolph_suit" },
  { kind: "furniture", id: "xmas_garland_arch" },
]);

export function xmasGiftName(g) {
  if (g.kind === "part") return COSMETIC_PART_BY_ID.get(g.id)?.name || g.id;
  return XMAS_FURNITURE.find((f) => f.id === g.id)?.name || g.id;
}

/** 지금(실제 시각, 한국 날짜)이 크리스마스 시즌이면 그 해, 아니면 0 */
export function xmasSeasonYear(now = Date.now()) {
  const key = kstDateKey(now);
  const md = key.slice(5);
  return md >= XMAS.fromMD && md <= XMAS.toMD ? Number(key.slice(0, 4)) : 0;
}

function owns(state, g) {
  const u = state.meta?.unlocks || {};
  return (g.kind === "part" ? u.cosmetics : u.furniture)?.includes(g.id) || false;
}

/** 아직 못 받은 선물 수 (시즌 카드·안내용) */
export function xmasGiftsLeft(state) {
  return XMAS_GIFTS.filter((g) => !owns(state, g)).length;
}

/**
 * 영업 마감(completeDay) 때 부른다. 시즌이면 못 받은 다음 선물 하나를 준다. 준 것 { kind, id, name, left } 또는 null.
 * state.meta.unlocks 에 바로 넣으므로 저장 스키마는 그대로 (cosmetics·furniture 목록).
 */
export function grantXmasDayGift(state, now = Date.now()) {
  if (!xmasSeasonYear(now)) return null;
  const u = state.meta?.unlocks;
  if (!u) return null;
  if (!Array.isArray(u.cosmetics)) u.cosmetics = [];
  if (!Array.isArray(u.furniture)) u.furniture = [];
  const g = XMAS_GIFTS.find((x) => !owns(state, x));
  if (!g) return null;
  (g.kind === "part" ? u.cosmetics : u.furniture).push(g.id);
  return { kind: g.kind, id: g.id, name: xmasGiftName(g), left: xmasGiftsLeft(state) };
}
