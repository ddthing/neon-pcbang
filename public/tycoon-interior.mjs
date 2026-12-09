// 바닥·벽지 상점: 새 매장은 수수한 흰 바닥·흰 벽에서 시작하고, 구역마다 바닥재를, 매장 전체에 벽지를 사서 꾸민다.
// 순수 모듈 (DOM 없음). 엔진과 서로 import 하지만 최상위에서는 엔진 값을 쓰지 않는다 (ZONES 는 호출 시점에 읽음).
import { ZONES, TILE, GRID_COLS, GRID_ROWS, COUNTER_BOX } from "./tycoon-engine.mjs";
import { recordOutsideCash, buyGuard } from "./tycoon-economy.mjs";
import { shopRankDef } from "./tycoon-achievements.mjs";

/**
 * 바닥재. price = 150칸(구역 하나쯤) 기준 시공비 — 실제 값은 칸 수에 비례 (floorPrice).
 * decor = 인테리어 점수 (매장 전체는 칸 수 가중 평균으로 반영). emitMult = 그 구역 소음 방출 배율.
 */
export const FLOOR_STYLES = [
  { id: "plain", name: "기본 흰 타일", price: 0, decor: 0, desc: "처음 들어올 때 깔려 있던 수수한 타일" },
  { id: "pastel", name: "파스텔 체크", price: 200, decor: 6, desc: "구역 색에 맞춘 말랑한 체크 타일" },
  // 모던·무난 계열 (사용자 피드백 2026-12-05: 무늬가 요란하지 않은 마감재)
  { id: "concrete", name: "폴리싱 콘크리트", price: 300, decor: 8, desc: "무늬 없이 매끈한 연회색 바닥 · 모던" },
  { id: "wood", name: "원목 마루", price: 450, decor: 10, desc: "엇갈려 깐 따뜻한 원목 마루" },
  { id: "oak_wide", name: "라이트 오크", price: 650, decor: 13, desc: "결이 차분한 밝은 오크 와이드 마루 · 모던" },
  { id: "carpet", name: "폭신 카펫", price: 900, decor: 16, emitMult: 0.85, desc: "발소리를 먹는 카펫 · 그 구역 소음 −15%" },
  { id: "greige_tile", name: "그레이지 타일", price: 1100, decor: 19, desc: "따뜻한 회베이지 대형 타일 · 모던" },
  { id: "herringbone", name: "헤링본 마루", price: 1400, decor: 22, desc: "V자로 엮은 카페풍 마루" },
  { id: "terrazzo", name: "테라조 타일", price: 2500, decor: 30, desc: "알록달록 조각이 박힌 돌 타일" },
  { id: "marble", name: "대리석", price: 4000, decor: 40, desc: "결이 흐르는 큰 대리석 판" },
  // 프리미엄 (축 13, 12-08 사용자 확정: 1차 3종 · 가격 B). 색만 다른 게 아니라 입체·조명 반응이 다르다
  { id: "rgb_tile", name: "RGB 게이밍 네온 타일", price: 2500, decor: 34, premium: "rgb", desc: "라벤더 슬레이트 타일 · 네온 줄이 밤에 빛나요" },
  { id: "checker_plate", name: "로프트 콘크리트", price: 2500, decor: 34, premium: "industrial", desc: "큰 콘크리트 판 모서리에 리벳이 박힌 로프트 바닥" },
  { id: "daecheong", name: "꿀색 대청마루", price: 2500, decor: 34, premium: "hanok", desc: "꿀색 마루널 사이로 귀틀이 지나가는 한옥 마루" },
];

/** 벽지 (매장 전체 한 번에). */
export const WALL_STYLES = [
  { id: "plain", name: "기본 흰 벽", price: 0, decor: 0, desc: "아무것도 안 바른 흰 벽" },
  { id: "greige", name: "웜 그레이지 페인트", price: 200, decor: 4, desc: "차분한 회베이지 단색 벽 · 모던" },
  { id: "pastel", name: "라벤더 페인트", price: 300, decor: 5, desc: "연보라 벽 + 분홍 웨인스코팅" },
  { id: "white_wood", name: "화이트 & 우드", price: 500, decor: 8, desc: "무늬 없는 흰 벽 + 원목 걸레받이 · 모던" },
  { id: "stripe", name: "캔디 스트라이프", price: 700, decor: 10, desc: "민트·크림 세로 줄무늬" },
  { id: "microcement", name: "마이크로시멘트", price: 1000, decor: 13, desc: "은은한 회색 미장 벽 · 모던" },
  { id: "dots", name: "물방울 벽지", price: 1200, decor: 14, desc: "버터색 물방울이 콕콕" },
  { id: "panel", name: "원목 패널", price: 2000, decor: 20, desc: "허리 위까지 올라오는 원목 판넬" },
  { id: "stars", name: "별빛 벽지", price: 3200, decor: 28, desc: "보랏빛 밤하늘에 반짝이는 별" },
  { id: "rgb_panel", name: "RGB 게이밍 패널", price: 3000, decor: 26, premium: "rgb", desc: "라벤더 흡음 패널 + LED 띠 · 밤에 빛나요" },
  { id: "brick", name: "테라코타 벽돌", price: 3000, decor: 26, premium: "industrial", desc: "분홍빛 테라코타 벽돌 + 철제 하단" },
  { id: "hanok_lattice", name: "창살 한지 벽", price: 3000, decor: 26, premium: "hanok", desc: "한지 위로 가는 띠살이 짜인 벽" },
];

/** 구역 조명 (축 13 1단계, 12-08 사용자 동의): 구역마다 하나, 밤(18시 이후) 분위기가 바뀐다. 수치 효과는 인테리어 점수만 */
export const LIGHT_STYLES = [
  { id: "none", name: "기본 천장등", price: 0, decor: 0, desc: "처음부터 달린 밋밋한 천장등" },
  { id: "warm", name: "따뜻한 전구", price: 300, decor: 3, desc: "노란 전구색 펜던트 · 밤에 포근해짐" },
  { id: "iron", name: "철제 펜던트", price: 600, decor: 6, premium: "industrial", desc: "넓은 철갓 펜던트 · 밤에 아래만 환하게" },
  { id: "hanji", name: "한지 등", price: 600, decor: 6, premium: "hanok", desc: "나무 틀 한지 등 · 밤에 은은하게" },
  { id: "rgb", name: "RGB 게이밍 조명", price: 800, decor: 8, premium: "rgb", desc: "색이 바뀌는 링 조명 · 밤에 화려하게" },
];

/** 프리미엄 세트: 벽 + 어느 구역 하나의 바닥·조명을 같은 라인으로 맞추면 인테리어 점수 + (덤 수준) */
export const PREMIUM_SETS = [
  { id: "rgb", name: "RGB 게이밍", wall: "rgb_panel", floor: "rgb_tile", light: "rgb", minTier: 2, rankName: "동네 명소" },
  { id: "industrial", name: "인더스트리얼", wall: "brick", floor: "checker_plate", light: "iron", minTier: 1, rankName: "동네 가게" },
  { id: "hanok", name: "한옥 모던", wall: "hanok_lattice", floor: "daecheong", light: "hanji", minTier: 1, rankName: "동네 가게" },
];
export const SET_BONUS = 5;
const setDef = (id) => PREMIUM_SETS.find((x) => x.id === id);

/** 프리미엄 라인 해금 (13-6): 인더스트리얼·한옥 = 동네 가게, RGB 게이밍 = 동네 명소. 기본·기존 마감은 항상 */
export function styleUnlocked(state, def) {
  if (!def?.premium) return true;
  return (shopRankDef(state?.meta?.shopRank?.id).tier || 0) >= (setDef(def.premium)?.minTier || 0);
}
export function styleLockText(def) {
  const st = def?.premium ? setDef(def.premium) : null;
  return st ? `「${st.rankName}」 등급에 열려요` : "";
}

const floorDef = (id) => FLOOR_STYLES.find((f) => f.id === id);
const lightDef = (id) => LIGHT_STYLES.find((l) => l.id === id);
const wallDef = (id) => WALL_STYLES.find((w) => w.id === id);

export const LOBBY = "lobby";
const rectTiles = (r) => Math.round((r.w / TILE) * (r.h / TILE));
let lobbyTilesMemo = 0;
/** 로비 = 매장 바닥(뒷벽 아래 3줄부터) 중 구역·매점이 아닌 칸 */
function lobbyTiles() {
  if (lobbyTilesMemo) return lobbyTilesMemo;
  const plates = [...ZONES.map((z) => z.rect), COUNTER_BOX];
  let n = 0;
  for (let ty = 3; ty < GRID_ROWS; ty++) {
    for (let tx = 0; tx < GRID_COLS; tx++) {
      const px = tx * TILE + 8, py = ty * TILE + 8;
      if (!plates.some((r) => px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h)) n++;
    }
  }
  lobbyTilesMemo = n;
  return n;
}

/** 바닥을 바꿀 수 있는 곳: 로비 + 구역들 */
export function interiorAreas() {
  return [{ id: LOBBY, name: "로비·복도", tiles: lobbyTiles() }, ...ZONES.map((z) => ({ id: z.id, name: z.name, tiles: rectTiles(z.rect) }))];
}
const areaTiles = (areaId) => (areaId === LOBBY ? lobbyTiles() : rectTiles(ZONES.find((z) => z.id === areaId)?.rect || { w: 0, h: 0 }));

/** 넓을수록 비싸다: 시공비 = price × 칸/150 (10G 단위, 최소 0.6배) */
export function floorPrice(styleId, areaId) {
  const def = floorDef(styleId);
  if (!def || !def.price) return 0;
  const k = Math.max(0.6, areaTiles(areaId) / 150);
  return Math.round((def.price * k) / 10) * 10;
}
export function wallPrice(styleId) {
  return wallDef(styleId)?.price || 0;
}
export function lightPrice(styleId) {
  return lightDef(styleId)?.price || 0;
}
/** 조명을 달 수 있는 곳: 구역만 (로비 제외) */
export function lightAreas() {
  return interiorAreas().filter((a) => a.id !== LOBBY);
}

/** 새 매장: 전부 기본 흰 타일 · 흰 벽 */
export function freshInterior() {
  return { floors: {}, wall: "plain", lights: {} };
}
/** 이 기능 전에 시작한 매장: 지금까지 보던 모습 그대로 (로비 따뜻한 체크 · 구역 파스텔 · 라벤더 벽) */
export function legacyInterior() {
  const floors = { [LOBBY]: "pastel" };
  for (const z of ZONES) floors[z.id] = "pastel";
  return { floors, wall: "pastel", lights: {} };
}
/** 세이브 정리: 모르는 값은 버린다. 필드가 아예 없으면 예전 매장 */
export function normalizeInterior(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return legacyInterior();
  const out = freshInterior();
  const ids = new Set(interiorAreas().map((a) => a.id));
  for (const [k, v] of Object.entries(raw.floors || {})) if (ids.has(k) && floorDef(v)) out.floors[k] = v;
  if (wallDef(raw.wall)) out.wall = raw.wall;
  const zoneIds = new Set(lightAreas().map((a) => a.id));
  for (const [k, v] of Object.entries(raw.lights && typeof raw.lights === "object" ? raw.lights : {})) if (zoneIds.has(k) && lightDef(v) && v !== "none") out.lights[k] = v;
  return out;
}

export function floorOf(state, areaId) {
  const v = state?.interior?.floors?.[areaId];
  return floorDef(v) ? v : "plain";
}
export function wallOf(state) {
  return wallDef(state?.interior?.wall) ? state.interior.wall : "plain";
}
export function lightOf(state, areaId) {
  const v = state?.interior?.lights?.[areaId];
  return lightDef(v) ? v : "none";
}
/** 소음 방출 배율 (카펫 깐 구역) */
export function floorEmitMult(state, zoneId) {
  return floorDef(floorOf(state, zoneId))?.emitMult || 1;
}

/** 인테리어 점수: 바닥(로비 + 연 구역의 칸 수 가중 평균) + 벽지 */
export function interiorDecor(state) {
  const open = new Set(state?.unlockedZones || ["starter"]);
  let sum = 0, tiles = 0;
  for (const a of interiorAreas()) {
    if (a.id !== LOBBY && !open.has(a.id)) continue;
    sum += (floorDef(floorOf(state, a.id))?.decor || 0) * a.tiles;
    tiles += a.tiles;
  }
  // 조명: 연 구역의 조명 점수 평균 (구역마다 달아야 전부 받는다)
  const zones = lightAreas().filter((a) => open.has(a.id));
  const light = zones.length ? zones.reduce((t, a) => t + (lightDef(lightOf(state, a.id))?.decor || 0), 0) / zones.length : 0;
  return Math.round(tiles ? sum / tiles : 0) + (wallDef(wallOf(state))?.decor || 0) + Math.round(light) + (completedSet(state) ? SET_BONUS : 0);
}

/** 완성한 프리미엄 세트 (벽 + 연 구역 하나의 바닥·조명이 같은 라인) — 없으면 null */
export function completedSet(state) {
  const st = setDef(wallDef(wallOf(state))?.premium);
  if (!st) return null;
  const open = new Set(state?.unlockedZones || ["starter"]);
  return lightAreas().some((a) => open.has(a.id) && floorOf(state, a.id) === st.floor && lightOf(state, a.id) === st.light) ? st : null;
}

// 구역 해금·PC 업그레이드처럼 투자 구매 (일일 지출 장부와 별개로 골드에서 바로 빠진다)
const spend = (state, cost, label = "인테리어") => {
  state.gold -= cost;
  recordOutsideCash(state, label, -cost);
};

/** 바닥 시공: 구역은 열려 있어야 한다. 같은 바닥이면 아무것도 안 함, 기본 흰 타일로 되돌리기는 무료 */
export function buyFloor(state, areaId, styleId) {
  if (state?.dayPhase === "closing") return { ok: false, reason: "settling" }; // 정산 대기 중 구매 금지 (12-09: 화면 잔고는 고정비 차감 전이라 쓰면 확정 때 폐업)
  const def = floorDef(styleId);
  const area = interiorAreas().find((a) => a.id === areaId);
  if (!def || !area) return { ok: false, reason: "invalid" };
  if (areaId !== LOBBY && !(state.unlockedZones || []).includes(areaId)) return { ok: false, reason: "locked" };
  if (floorOf(state, areaId) === styleId) return { ok: false, reason: "same" };
  if (!styleUnlocked(state, def)) return { ok: false, reason: "rank" };
  const cost = floorPrice(styleId, areaId);
  if (state.gold < cost) return { ok: false, reason: "gold", cost };
  { const guard = buyGuard(state, cost); if (guard) return guard; }
  spend(state, cost, "바닥 시공");
  if (!state.interior) state.interior = freshInterior();
  state.interior.floors = { ...state.interior.floors, [areaId]: styleId };
  return { ok: true, cost, area, style: def };
}

export function buyWallpaper(state, styleId) {
  if (state?.dayPhase === "closing") return { ok: false, reason: "settling" }; // 정산 대기 중 구매 금지 (12-09: 화면 잔고는 고정비 차감 전이라 쓰면 확정 때 폐업)
  const def = wallDef(styleId);
  if (!def) return { ok: false, reason: "invalid" };
  if (wallOf(state) === styleId) return { ok: false, reason: "same" };
  if (!styleUnlocked(state, def)) return { ok: false, reason: "rank" };
  const cost = wallPrice(styleId);
  if (state.gold < cost) return { ok: false, reason: "gold", cost };
  { const guard = buyGuard(state, cost); if (guard) return guard; }
  spend(state, cost, "벽지 시공");
  if (!state.interior) state.interior = freshInterior();
  state.interior.wall = styleId;
  return { ok: true, cost, style: def };
}

/** 구역 조명 달기: 구역은 열려 있어야 한다. 기본 천장등으로 되돌리기는 무료 */
export function buyLight(state, areaId, styleId) {
  if (state?.dayPhase === "closing") return { ok: false, reason: "settling" }; // 정산 대기 중 구매 금지 (12-09: 화면 잔고는 고정비 차감 전이라 쓰면 확정 때 폐업)
  const def = lightDef(styleId);
  const area = lightAreas().find((a) => a.id === areaId);
  if (!def || !area) return { ok: false, reason: "invalid" };
  if (!(state.unlockedZones || []).includes(areaId)) return { ok: false, reason: "locked" };
  if (lightOf(state, areaId) === styleId) return { ok: false, reason: "same" };
  if (!styleUnlocked(state, def)) return { ok: false, reason: "rank" };
  const cost = def.price;
  if (state.gold < cost) return { ok: false, reason: "gold", cost };
  { const guard = buyGuard(state, cost); if (guard) return guard; }
  if (cost) spend(state, cost, "조명 시공");
  if (!state.interior) state.interior = freshInterior();
  const lights = { ...(state.interior.lights || {}) };
  if (styleId === "none") delete lights[areaId];
  else lights[areaId] = styleId;
  state.interior.lights = lights;
  return { ok: true, cost, area, style: def };
}
