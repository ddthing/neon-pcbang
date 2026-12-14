// 쉬는 날 (12-13 사용자 「주변 상가로 PC방 휴일을 만들어서 힐링하는 날」).
// 일요일(7일마다) 오픈 준비 중에 「오늘은 쉬기」를 고를 수 있다. 안 골라도 손해·재촉 없음.
// 쉬는 날엔 문을 열지 않으니 운영비(임대료·일급·대출 상환)도 없고, 연속 흑자 기록도 끊기지 않는다(장부에 하루를 남기지 않음).
// 동네 가게 2곳을 들르면 그때그때 사장님 옷차림 그대로 「휴일 앨범」 사진이 남는다(가게를 새로 열어도 meta에 남음).
// 순수 모듈 — DOM 없음.
import { weekdayOf } from "./tycoon-weekly.mjs";
import { COSMETIC_PART_BY_ID } from "./tycoon-cosmetic-parts.mjs";

/** 목욕탕 한정 아이템: 처음 들르면 받고, 목욕탕 사진은 이걸 쓴 모습으로 남는다 (12-14 사용자 승인) */
export const BATH_TOWEL = "cp_bath_sheep_towel";
export const BATH_ROBE = "cp_bath_robe";

export const HOLIDAY = Object.freeze({ weekday: "sun", visits: 2, albumMax: 60 });

/** lot = 렌더러 STREET.lots 의 건물 id (카메라가 그 건물로 다가간다) */
export const HOLIDAY_PLACES = Object.freeze([
  { id: "bathhouse", name: "동네 목욕탕", lot: "apt1", icon: "drop", line: "뜨끈한 사우나에서 양머리 수건 쓰고 식혜 한 잔" },
  { id: "bakery", name: "동네 빵집", lot: "farBakery", icon: "plate", line: "갓 구운 소금빵 냄새에 발이 멈췄어요" },
  { id: "cafe", name: "크림 카페", lot: "cafe", icon: "coffee", line: "창가 자리에서 아무 생각 없이 한참" },
]);
const PLACE_BY_ID = Object.fromEntries(HOLIDAY_PLACES.map((p) => [p.id, p]));
export const placeDef = (id) => PLACE_BY_ID[id] || null;

function hol(state) {
  const m = state.meta || (state.meta = {});
  if (!m.holiday || typeof m.holiday !== "object") m.holiday = { today: null, album: [] };
  if (!Array.isArray(m.holiday.album)) m.holiday.album = [];
  return m.holiday;
}

export const isHolidayWeekday = (day) => weekdayOf(day).id === HOLIDAY.weekday;

/** 오늘 쉬기를 고를 수 있나: 일요일, 아직 문을 안 열었고(오픈 준비), 시나리오·폐업이 아님 */
export function canTakeHoliday(state) {
  if (!state || state.closure || state.scenario || state.dayPhase !== "prep") return false;
  if (state.ledger?.openPaid) return false;
  if (!isHolidayWeekday(state.day || 1)) return false;
  return !onHoliday(state);
}

export function onHoliday(state) {
  const t = state?.meta?.holiday?.today;
  return Boolean(t && t.day === (state.day || 1));
}

export function startHoliday(state) {
  if (!canTakeHoliday(state)) return { ok: false };
  hol(state).today = { day: state.day || 1, visited: [] };
  return { ok: true };
}

export function holidayToday(state) {
  return onHoliday(state) ? state.meta.holiday.today : null;
}

/** 남은 들를 곳 (이미 간 곳·횟수를 다 쓴 날은 빈 목록) */
export function placesLeft(state) {
  const t = holidayToday(state);
  if (!t || t.visited.length >= HOLIDAY.visits) return [];
  return HOLIDAY_PLACES.filter((p) => !t.visited.includes(p.id));
}

/** 들르기. look = { avatar, catBoss, parts } (그날 옷차림 그대로 사진에 남긴다) */
export function visitPlace(state, placeId, look = {}) {
  const t = holidayToday(state);
  const p = placeDef(placeId);
  if (!t || !p || !placesLeft(state).some((x) => x.id === placeId)) return { ok: false };
  t.visited.push(placeId);
  let parts = Array.isArray(look.parts) ? [...look.parts] : [];
  let gotTowel = false;
  if (placeId === "bathhouse") {
    // 머리에 쓴 것 대신 양머리 수건, 몸에 입은 옷 대신 목욕 가운 (목도리·소품은 그대로)
    const swap = { head: BATH_TOWEL, body: BATH_ROBE };
    parts = [...parts.filter((id) => !swap[COSMETIC_PART_BY_ID.get(id)?.slot]), BATH_TOWEL, BATH_ROBE];
    if (state.meta && !Array.isArray(state.meta.unlocks?.cosmetics)) state.meta.unlocks = { ...(state.meta.unlocks || {}), cosmetics: [] };
    const owned = state.meta?.unlocks?.cosmetics;
    for (const id of [BATH_TOWEL, BATH_ROBE]) {
      if (owned && !owned.includes(id)) { owned.push(id); gotTowel = true; }
    }
  }
  const photo = {
    day: t.day, place: placeId,
    avatar: look.avatar || null, catBoss: Boolean(look.catBoss), parts,
  };
  const album = hol(state).album;
  album.push(photo);
  if (album.length > HOLIDAY.albumMax) album.splice(0, album.length - HOLIDAY.albumMax);
  return { ok: true, photo, left: placesLeft(state).length, gotTowel };
}

/** 쉬는 날 끝 (UI가 이어서 completeDay(state, { holiday: true })) */
export function finishHoliday(state) {
  const t = holidayToday(state);
  if (!t) return null;
  state.meta.holiday.today = null;
  return t;
}

export function holidayAlbum(state) {
  return [...(state?.meta?.holiday?.album || [])];
}
