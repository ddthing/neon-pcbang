// 타이쿤 v3 Phase 2 & C — 돌발/고난도 위기 이벤트:
// 단체 예약, 진상 손님, 회선 장애, 폭염, 위생 점검, 신작 출시 + 고난도 위기 3종(알바 무단결근, 대규모 패치 러시, 정전 배전반).
// 하루 최대 1개(신작 출시는 별도). 선택 시간 안에 고르지 않으면 기본값으로 처리.
import { BALANCE } from "./tycoon-balance.mjs";
import { ZONES, SEASONS, STAFF_TYPES, shopRankTier, spawnCustomerAt, evictZoneCustomers, activeZoneSeats, zoneSeatSlots } from "./tycoon-engine.mjs";
import { hasPerk } from "./tycoon-achievements.mjs";
import { staffRecord, refundAbsentWage } from "./tycoon-staffmgmt.mjs";
import { weekdayOf } from "./tycoon-weekly.mjs";
import { startRelease, activeRelease, gameDef, pickReleaseGame, bumpSat as bumpSatWhy } from "./tycoon-market.mjs";
import { RIVAL, respondPriceWar, rivalNewsText } from "./tycoon-rival.mjs";

const E = () => BALANCE.events;

function staffName(id) {
  return STAFF_TYPES.find((s) => s.id === id)?.name || "알바생";
}

export const EVENT_DEFS = {
  booking: {
    title: "단체 예약 문의",
    text: (ev) => `${zoneName(ev.zoneId)} ${zoneSeats(ev.zoneId)}석을 19시에 통째로 쓰고 싶대요. 18시부터 자리를 비워 두면 보너스 ${E().booking.bonus}G.`,
    choices: [["accept", "예약 받기"], ["decline", "정중히 거절"]], fallback: "decline",
  },
  rude: {
    title: "진상 손님 등장",
    text: (ev) => `${zoneName(ev.zoneId)}에서 손님이 큰소리로 항의 중이에요.`,
    choices: [
      ["refund", `환불해 주기 (−${BALANCE.events.rude.refund}G)`],
      ["evict", "원격 강제종료·퇴장 처리"],
      ["warn", "경고하기 (50% 소란)"],
      ["ignore", "무시하기"],
    ],
    fallback: "ignore",
  },
  outage: {
    title: "인터넷 회선 장애",
    text: (ev) => `${ev.minutes}분 동안 PC 요금을 받을 수 없어요. 그동안 손님 만족도가 계속 떨어져요.`,
    choices: [["apology", `사과 쿠폰 돌리기 (−${BALANCE.events.outage.apology}G)`], ["none", "그냥 기다리기"]], fallback: "none",
  },
  heatwave: { title: "폭염 경보", text: () => "오늘은 전기세가 1.4배, 시원한 음료 주문이 2배로 늘어요.", choices: [], fallback: null },
  inspection: {
    title: "위생 점검 예고",
    text: () => `15시에 구청 위생 점검이 와요. 치우지 않은 빈자리가 ${BALANCE.events.inspection.dirtyLimit}석 이상이면 벌금 ${BALANCE.events.inspection.fine}G.`,
    choices: [], fallback: null,
  },
  release: {
    title: "신작 게임 출시!",
    text: (ev, state) => {
      const g = gameDef(activeRelease(state)?.game);
      const what = g ? `기대작 '${g.name}'(${g.genre}) 출시! 권장 사양은 PC Lv.${g.minTier}. ` : "";
      return `${what}${BALANCE.events.release.days}일 동안 손님이 1.5배로 몰려요. 사양이 모자란 자리는 렉으로 불만이 쌓이고, PC 고장도 1.5배.`;
    },
    choices: [], fallback: null,
  },
  // ── v4 경쟁 PC방 ────────────────────────────────────────
  rival_news: {
    title: "길 건너 소식",
    text: (ev) => rivalNewsText(ev),
    choices: [], fallback: null,
  },
  rival_pricewar: {
    title: "경쟁점의 가격 전쟁!",
    text: (ev) => `'${ev.rivalName || "경쟁 PC방"}'이(가) ${RIVAL.priceWar.days}일간 요금을 30% 내렸어요. 어떻게 대응할까요?`,
    choices: [
      ["match", `맞불 할인 (내 요금 −${Math.round((1 - RIVAL.priceWar.matchFee) * 100)}%)`],
      ["coupon", `서비스 쿠폰 돌리기 (−${RIVAL.priceWar.couponCost}G)`],
      ["hold", "버티기 (품질로 승부)"],
    ],
    fallback: "hold",
  },
  // ── Phase C 고난도 위기 이벤트 3종 ──────────────────────
  absent_staff: {
    title: "알바 무단결근",
    decideWindowMin: 210,
    text: (ev) => `${staffName(ev.staffId)} 직원이 연락도 없이 안 나왔어요. 오늘은 직접 메우거나 대타를 불러야 해요.`,
    choices: [["manual", "사장이 직접 땜빵"], ["sub", `급구 대타 호출 (−${BALANCE.events.absent_staff.subCost}G)`]],
    fallback: "manual",
  },
  patch_rush: {
    title: "대규모 패치 러시",
    text: () => "인기 게임 대규모 패치 날이라 손님이 1.8배 몰려요. 대신 PC가 달아올라서 블루스크린이 2.2배 잦아져요.",
    choices: [["push", "열나도 풀가동"], ["cool", `임시 쿨링팬 빌리기 (−${BALANCE.events.patch_rush.coolCost}G)`]],
    fallback: "push",
  },
  blackout: {
    title: "매장 정전",
    text: () => "갑자기 전기가 나갔어요. 오른쪽 위 벽 두꺼비집에 가서 스위치를 올려요. 수리 다람쥐가 출근해 있으면 대신 올려 줘요.",
    choices: [],
    fallback: null,
  },
};

function zoneName(id) { return ZONES.find((z) => z.id === id)?.name || "매장"; }
function zoneSeats(id) { return ZONES.find((z) => z.id === id)?.seats.length || 0; }

export function freshEventsMeta() {
  return { releaseSeason: -1, releaseUntil: 0, resolved: 0, lastPowerDay: 0 };
}

export const RELEASE_NOTICE_DAYS = 2;
const weekIdx = (d) => Math.floor((Math.max(1, d) - 1) / 7);
/** day 이후(당일 포함) 가장 가까운 신작 출시일 = 계절 둘째 날 */
export function nextReleaseDay(day) {
  return day + ((((1 - (day - 1)) % 7) + 7) % 7);
}
/** 예고된 신작 { day, game, dday } 또는 null (출시 당일 이후엔 null) */
export function releaseNotice(state) {
  const n = state.eventsMeta?.releaseNext;
  if (!n || !gameDef(n.game) || n.day <= state.day) return null;
  return { ...n, dday: n.day - state.day };
}

const randHour = (rand, a, b) => (a + Math.floor(rand() * (b - a + 1))) * 60;

function outageMinutes(state) {
  const o = E().outage;
  let m = state.licenses?.backupLine ? o.backupMinutes : (state.staffHired?.tech_squirrel || 0) >= 2 ? o.squirrelMinutes : o.minutes;
  if (hasPerk(state, "redundant")) m = Math.round(m / 2);
  return m;
}

/**
 * 결근 이벤트가 가리키는 알바의 관리 키. ev.staffId 는 종류 id 라서, 같은 종류 첫째를 내보낸 뒤에는
 * 남은 알바의 키(uid)와 달라 결근이 아무에게도 안 걸렸다. 그 종류의 실제 로스터 한 명을 고르고 ev.staffKey 에 고정한다.
 */
function absentKey(state, ev) {
  if (ev.staffKey) return ev.staffKey;
  const list = (state.staffRoster || []).filter((r) => r.type === ev.staffId);
  const entry = list.find((r) => (r.mgmtKey || r.type) === ev.staffId) || list[0];
  ev.staffKey = entry ? (entry.mgmtKey || entry.type) : ev.staffId;
  return ev.staffKey;
}

function hiredStaffIds(state) {
  return Object.entries(state.staffHired || {}).filter(([, lv]) => lv > 0).map(([id]) => id);
}

/** 새 영업일 시작 시 호출 */
export function rollDailyEvent(state, rand = Math.random) {
  state.event = null;
  state.blackout = false;
  const meta = state.eventsMeta || (state.eventsMeta = freshEventsMeta());
  // 신작 출시 예고 (축 12, 사용자 확정 2일 전): 출시일 이틀 전부터 준비 화면 배너 한 줄. 게임은 예고 때 미리 뽑아 둔다
  const rd = nextReleaseDay(state.day);
  const ahead = rd - state.day;
  if (ahead > 0 && ahead <= RELEASE_NOTICE_DAYS && rd >= E().fromDay && meta.releaseNext?.day !== rd) {
    const t = state.market?.trend;
    // 출시일이 다음 주면 그 주 유행 = 이번 주 상승세
    const hot = weekIdx(rd) === weekIdx(state.day) ? t?.hot : t?.rising;
    meta.releaseNext = { day: rd, game: pickReleaseGame(state, rand, hot) };
  }
  // 신작 출시: 각 계절 둘째 날, 계절당 1회
  if ((state.day - 1) % 7 === 1 && meta.releaseSeason !== state.day && state.day >= E().fromDay) {
    meta.releaseSeason = state.day;
    meta.releaseUntil = state.day + E().release.days - 1;
    const planned = meta.releaseNext?.day === state.day ? meta.releaseNext.game : null;
    startRelease(state, meta.releaseUntil, rand, planned); // 유행 차트에 신작을 올린다 (예고한 그 게임)
    meta.releaseNext = null;
  }
  if (state.day < E().fromDay) return null;

  const unlocked = state.unlockedZones || ["starter"];
  const bookingZone = unlocked.includes("guild") ? "guild" : unlocked.includes("island") ? "island" : null;
  const summer = SEASONS[state.seasonIndex % SEASONS.length]?.id === "summer";
  const hired = hiredStaffIds(state);
  const c = E().chance;
  // 회선 장애·정전은 한 번 겪으면 며칠 쉰다 (뮤즈 12-07: 4일 중 3일 정전 → 평점이 눌림). 빠진 만큼은 「아무 일 없는 날」
  const powerRest = meta.lastPowerDay > 0 && state.day - meta.lastPowerDay <= (E().powerRestDays || 0);
  const table = [
    ["inspection", c.inspection, () => ({ at: 9 * 60 })],
    ["rude", c.rude, () => ({ at: randHour(rand, 11, 20) })],
    ["outage", powerRest ? 0 : c.outage, () => ({ at: randHour(rand, 12, 19), minutes: outageMinutes(state) })],
    ...(bookingZone ? [["booking", c.booking, () => ({ at: 10 * 60, zoneId: bookingZone })]] : []),
    ...(summer ? [["heatwave", c.heatwave, () => ({ at: 9 * 60 })]] : []),
    ["patch_rush", c.patch_rush, () => ({ at: 10 * 60 })],
    ["blackout", powerRest ? 0 : c.blackout, () => ({ at: randHour(rand, 13, 20) })],
    ...(hired.length ? [["absent_staff", c.absent_staff, () => ({ at: 9 * 60, staffId: hired[Math.floor(rand() * hired.length)] })]] : []),
  ];
  let r = rand();
  for (const [id, p, mk] of table) {
    if (r < p) {
      state.event = { id, day: state.day, status: "scheduled", choice: null, seen: false, ...mk() };
      if (id === "outage" || id === "blackout") meta.lastPowerDay = state.day;
      return state.event;
    }
    r -= p;
  }
  return null;
}

/** 위기 이벤트 즉시 발동 (시뮬레이션/테스트/디버그 공용) */
export function triggerCrisisEvent(state, id, opts = {}) {
  if (!EVENT_DEFS[id]) return { ok: false, reason: "invalid" };
  const def = EVENT_DEFS[id];
  const at = opts.at ?? state.minutes;
  const extra = {};
  if (id === "absent_staff") {
    const hired = hiredStaffIds(state);
    extra.staffId = opts.staffId || hired[0] || "cat_server";
    const rec = staffRecord(state, absentKey(state, extra));
    rec.offDay = state.day;
  }
  if (id === "blackout") {
    state.blackout = true;
  }
  // 강제로 낸 정전·회선 장애도 「며칠 쉼」을 시작한다 (뮤즈 12-07: 24일차 정전 뒤 27일차 재발)
  if (id === "outage" || id === "blackout") {
    const meta = state.eventsMeta || (state.eventsMeta = freshEventsMeta());
    meta.lastPowerDay = state.day;
  }
  state.event = {
    id,
    day: state.day,
    status: def.choices.length ? "prompt" : "active",
    at,
    deadline: def.choices.length ? at + (def.decideWindowMin ?? E().decideWindowMin) : null,
    choice: null,
    seen: false,
    ...extra,
  };
  pushCard(state, state.event);
  return { ok: true, event: state.event };
}

// 칭호 「진상 킬러」: 진상 손님을 환불·퇴장·타이르기로 풀어낸 횟수 (못 본 척·타이르기 실패는 안 센다)
function noteRudeSolved(state) {
  if (state.meta?.stats) state.meta.stats.rudeSolved = (state.meta.stats.rudeSolved || 0) + 1;
}

/**
 * 배전반(두꺼비집) 복구 -> 정전 해제.
 * how: "minigame"(스위치 맞추기 성공, 인기도 보너스) · "quick"(그냥 올리기, 보너스 없음) · "staff"(기술자 알바, 보너스 없음).
 * 12-11 노션 「정전 복구 미니게임」: 하면 보너스, 안 하면 손해 없음. 칭호 「정전 극복자」는 어느 쪽이든 센다.
 */
export function restoreBlackout(state, { how = "minigame", x, y } = {}) {
  if (!state.blackout) return { ok: false };
  state.blackout = false;
  if (state.meta?.stats) state.meta.stats.blackoutFixed = (state.meta.stats.blackoutFixed || 0) + 1; // 칭호 「정전 극복자」
  const bonusHearts = how === "minigame" ? (E().blackout.rewardHearts || 6) : 0;
  state.hearts += bonusHearts;
  if (state.event?.id === "blackout" && state.event.day === state.day && state.event.status !== "done") {
    done(state, state.event, "blackout_fixed");
    pushCard(state, state.event);
  }
  if (!state.events) state.events = [];
  state.events.push({
    id: "ev-blackout-fixed-" + (++state.nextUid),
    kind: "level",
    icon: "bolt",
    x: x ?? (state.boss?.x || 600),
    y: (y ?? (state.boss?.y || 62)) - 16,
    text: how === "staff" ? "수리 다람쥐가 두꺼비집을 올렸어요"
      : bonusHearts ? `전기가 다시 들어왔어요! 인기도 +${bonusHearts}` : "전기가 다시 들어왔어요",
    sound: "level",
    fx: "clean",
  });
  return { ok: true, hearts: bonusHearts, how };
}

// ── 달력 이벤트 (방학·대회 시즌·날씨) ───────────────────────
// (state.day, state.seasonIndex) 만으로 정해지는 결정적 효과. 난수 상태를 쓰지 않는다.
// 효과 키: spawnMult(손님 유입), stayMult(체류), drinkMult(음료 선호), noodleMult(면류 선호),
// powerMult(전기세 — 달력·날씨 값은 운영비에 쓰지 않는다: 12-11 안내 문구에서도 뺌. 운영비에 드는 것은 폭염 이벤트뿐), bluescreenMult(고장), crowdMult(손님층별 유입 배율)
const NEUTRAL_FX = () => ({
  spawnMult: 1, stayMult: 1, drinkMult: 1, noodleMult: 1, powerMult: 1, bluescreenMult: 1, crowdMult: {}, zoneFee: {},
});

export const CALENDAR_EVENTS = {
  vacation: {
    kind: "season", title: "방학 시즌", icon: "party",
    desc: "학생 손님이 낮부터 몰려요. 체류 시간도 길어져요.",
    seasons: ["summer", "winter"],
    names: { summer: "여름방학", winter: "겨울방학" },
    fx: { spawnMult: 1.15, stayMult: 1.1, crowdMult: { student: 1.4, univ: 1.15 } },
  },
  esports_season: {
    kind: "season", title: "지역 e스포츠 대회 시즌", icon: "joystick",
    desc: "대회 주간이라 손님이 오래 머물고 PC가 쉴 틈이 없어요.",
    seasons: ["spring", "autumn"], fromDayInSeason: 4,
    names: { spring: "봄 길모퉁이 리그", autumn: "가을 지역 e스포츠 대회" },
    short: { spring: "봄 리그", autumn: "가을 대회" },
    fx: { spawnMult: 1.1, stayMult: 1.15, powerMult: 1.05, bluescreenMult: 1.1, drinkMult: 1.15, crowdMult: { univ: 1.2, owl: 1.15 } },
  },
  // ── 축 10-4 계절 시즌 (동네 명소부터 · 전부 보너스 · 계절 안의 3~4일 구간) ──
  exam_week: {
    kind: "season", theme: true, minRankTier: 2, title: "시험 기간", icon: "quest",
    desc: "대학생이 몰리고 조용한 1인 부스가 인기예요.",
    seasons: ["spring", "autumn"], toDayInSeason: 2,
    fx: { crowdMult: { univ: 1.25 }, zoneFee: { solo: 1.1 } },
  },
  monsoon_week: {
    kind: "season", theme: true, minRankTier: 2, title: "장마 주간", icon: "drop",
    desc: "비를 피해 들어온 손님이 오래 머물고 라면을 찾아요.",
    seasons: ["summer"], toDayInSeason: 2,
    fx: { stayMult: 1.15, noodleMult: 1.3 },
  },
  heat_week: {
    kind: "season", theme: true, minRankTier: 2, title: "폭염 주간", icon: "summer",
    desc: "시원한 가게로 손님이 모이고 음료가 잘 팔려요.",
    seasons: ["summer"], fromDayInSeason: 3,
    fx: { spawnMult: 1.05, drinkMult: 1.3 },
  },
  yearend_week: {
    kind: "season", theme: true, minRankTier: 2, title: "연말 시즌", icon: "party",
    desc: "모임 손님이 늘고 커플존·길드존이 인기예요.",
    seasons: ["winter"], fromDayInSeason: 3,
    fx: { spawnMult: 1.1, crowdMult: { worker: 1.25 }, zoneFee: { couple: 1.1, guild: 1.1 } },
  },
  sunny_day: { kind: "weather", title: "맑음", icon: "spring", desc: "평범하게 맑은 날.", fx: {} },
  hot_day: {
    kind: "weather", title: "무더위", icon: "summer", desc: "시원한 음료가 잘 팔려요.",
    fx: { drinkMult: 1.3, powerMult: 1.1 },
  },
  rainy_day: {
    kind: "weather", title: "비", icon: "drop", desc: "지나가던 손님은 줄지만 들어온 손님은 오래 머물러요. 라면이 당기는 날.",
    fx: { spawnMult: 0.9, stayMult: 1.2, noodleMult: 1.5, drinkMult: 0.9 },
  },
  snowy_day: {
    kind: "weather", title: "눈", icon: "winter", desc: "추워서 손님은 적어도 한번 오면 오래 있어요. 따뜻한 면이 잘 나가요.",
    fx: { spawnMult: 0.85, stayMult: 1.25, noodleMult: 1.6, drinkMult: 0.85, powerMult: 1.15 },
  },
};

/** 계절별 기본 보너스 (SEASONS.bonusDesc 와 같은 방향의 약한 보정) */
export const SEASON_CALENDAR_BONUS = {
  spring: { label: "벚꽃 나들이", fx: { spawnMult: 1.05 } },
  summer: { label: "시원한 바캉스", fx: { drinkMult: 1.2 } },
  autumn: { label: "단풍 캠핑", fx: { stayMult: 1.05 } },
  winter: { label: "포근한 겨울", fx: { stayMult: 1.1, noodleMult: 1.15 } },
};

/** 계절별 날씨 확률표(%) — 순서대로 누적 판정 */
const WEATHER_TABLE = {
  spring: [["rainy_day", 25], ["sunny_day", 75]],
  summer: [["rainy_day", 30], ["hot_day", 40], ["sunny_day", 30]],
  autumn: [["rainy_day", 20], ["sunny_day", 80]],
  winter: [["snowy_day", 35], ["sunny_day", 65]],
};

/** 날짜 → [0,100) 결정적 해시 */
function dayRoll(day, salt = 0) {
  let h = Math.imul((day | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(salt + 1, 0xc2b2ae35);
  h ^= h >>> 13;
  h = Math.imul(h, 0x27d4eb2d);
  h ^= h >>> 15;
  return (h >>> 0) % 100;
}

// 달력 판정·효과는 (날짜, 계절, 가게 등급)만으로 정해진다. 엔진이 매 틱 여러 번 묻기 때문에 결과를 기억해 둔다.
// 돌려주는 객체는 공유되므로 호출한 쪽에서 고치지 않는다 (읽기 전용).
const calDayCache = new Map(), calFxCache = new Map();
const CAL_CACHE_MAX = 96;
const calKey = (state) => `${state?.day | 0}|${state?.seasonIndex | 0}|${state?.meta ? state.meta.shopRank?.id ?? "" : "~"}`;
function calRemember(cache, key, value) {
  if (cache.size >= CAL_CACHE_MAX) cache.clear();
  cache.set(key, value);
  return value;
}

/** 오늘의 달력 판정: 계절·날씨·활성 이벤트 목록 (읽기 전용 — 같은 날엔 같은 객체를 돌려준다) */
export function calendarEventsForDay(state) {
  const key = calKey(state);
  return calDayCache.get(key) || calRemember(calDayCache, key, computeCalendarEventsForDay(state));
}
function computeCalendarEventsForDay(state) {
  const day = Math.max(1, state?.day | 0 || 1);
  const season = SEASONS[((state?.seasonIndex | 0) % SEASONS.length + SEASONS.length) % SEASONS.length];
  const seasonId = season?.id || "spring";
  const dayInSeason = (day - 1) % 7; // 계절은 7일 주기로 넘어간다
  const table = WEATHER_TABLE[seasonId] || WEATHER_TABLE.spring;
  let r = dayRoll(day, 1);
  let weather = "sunny_day";
  for (const [id, p] of table) {
    if (r < p) { weather = id; break; }
    r -= p;
  }
  const active = [];
  for (const [id, def] of Object.entries(CALENDAR_EVENTS)) {
    if (def.kind !== "season") continue;
    if (!def.seasons.includes(seasonId)) continue;
    if (def.fromDayInSeason != null && dayInSeason < def.fromDayInSeason) continue;
    if (def.toDayInSeason != null && dayInSeason > def.toDayInSeason) continue;
    // 계절 시즌 테마는 가게 등급이 올라야 열린다 (등급 정보가 없는 가상 날짜 = 장기 평균 계산에서는 빠져서 순수 보너스가 된다)
    if (def.minRankTier != null && (!state?.meta || shopRankTier(state) < def.minRankTier)) continue;
    active.push(id);
  }
  active.push(weather);
  return {
    day,
    seasonId,
    dayInSeason,
    seasonBonus: { id: seasonId, ...(SEASON_CALENDAR_BONUS[seasonId] || { label: "", fx: {} }) },
    weekday: weekdayOf(day).id,
    weather,
    active,
  };
}

function mergeFx(into, fx) {
  for (const k of ["spawnMult", "stayMult", "drinkMult", "noodleMult", "powerMult", "bluescreenMult"]) {
    if (fx[k] != null) into[k] *= fx[k];
  }
  for (const [crowd, m] of Object.entries(fx.crowdMult || {})) {
    into.crowdMult[crowd] = (into.crowdMult[crowd] ?? 1) * m;
  }
  for (const [zone, m] of Object.entries(fx.zoneFee || {})) {
    into.zoneFee[zone] = (into.zoneFee[zone] ?? 1) * m;
  }
}

const round3 = (x) => Math.round(x * 1000) / 1000;

/** 계절에 맞춘 이벤트 이름 (예: 방학 시즌 → 여름방학 / 겨울방학) */
export function calendarEventName(id, seasonId, { short = false } = {}) {
  const def = CALENDAR_EVENTS[id];
  return (short && def?.short?.[seasonId]) || def?.names?.[seasonId] || def?.title || "";
}

/**
 * 오늘부터 n일 달력 (계절은 7일마다 넘어간다 — 엔진 completeDay 와 같은 규칙).
 * 각 날: { day, offset, seasonId, weather, events: [{ id, name, icon }], starts: [이 날 새로 시작하는 이벤트 id] }
 * (뮤즈 4차 검수: 방학·대회 같은 이름 붙은 이벤트가 안 보임 — 브리핑 주간 달력·시계 태그·시작 안내용)
 */
export function calendarAhead(state, n = 7) {
  const day0 = Math.max(1, state?.day | 0 || 1);
  const si0 = state?.seasonIndex | 0;
  const week0 = Math.floor((day0 - 1) / 7);
  const out = [];
  let prev = null;
  for (let k = -1; k < n; k++) {
    const day = day0 + k;
    if (day < 1) continue;
    const seasonIndex = si0 + Math.floor((day - 1) / 7) - week0;
    const cal = calendarEventsForDay({ day, seasonIndex, meta: state?.meta });
    const named = cal.active.filter((id) => CALENDAR_EVENTS[id]?.kind === "season");
    if (k >= 0) {
      out.push({
        day, offset: k, seasonId: cal.seasonId, weather: cal.weather, weekday: weekdayOf(day),
        events: named.map((id) => ({ id, name: calendarEventName(id, cal.seasonId), short: calendarEventName(id, cal.seasonId, { short: true }), icon: CALENDAR_EVENTS[id].icon })),
        starts: named.filter((id) => !prev || !prev.includes(id)),
      });
    }
    prev = named;
  }
  return out;
}

/** 달력·날씨 효과 합성 결과. 엔진은 이 배율을 기존 효과에 곱해서 쓴다. (읽기 전용 — 같은 날엔 같은 객체) */
export function calendarEffects(state) {
  const key = calKey(state);
  return calFxCache.get(key) || calRemember(calFxCache, key, computeCalendarEffects(state));
}
function computeCalendarEffects(state) {
  const cal = calendarEventsForDay(state);
  const fx = NEUTRAL_FX();
  mergeFx(fx, cal.seasonBonus.fx || {});
  for (const id of cal.active) mergeFx(fx, CALENDAR_EVENTS[id].fx);
  const wd = weekdayOf(cal.day);
  mergeFx(fx, wd.fx); // 요일 이벤트 (축 5)
  for (const k of ["spawnMult", "stayMult", "drinkMult", "noodleMult", "powerMult", "bluescreenMult"]) fx[k] = round3(fx[k]);
  for (const k of Object.keys(fx.crowdMult)) fx.crowdMult[k] = round3(fx.crowdMult[k]);
  return {
    ...fx,
    weather: cal.weather,
    seasonId: cal.seasonId,
    active: cal.active,
    labels: cal.active.map((id) => CALENDAR_EVENTS[id].title),
    weekday: wd.id,
  };
}

export function isReleaseActive(state) {
  return (state.eventsMeta?.releaseUntil || 0) >= state.day && (state.eventsMeta?.releaseSeason || -1) <= state.day;
}

/** 시뮬레이션에 주는 효과 */
export function eventEffects(state) {
  const ev = state.event && state.event.day === state.day ? state.event : null;
  const fx = { powerMult: 1, heatwave: false, spawnMult: 1, bluescreenMult: 1, outage: false, outageSatPerHour: 0, reservedZone: null, blackout: Boolean(state.blackout) };
  // 달력·날씨 효과는 기존 돌발 이벤트 배율과 섞지 않고 별도 키로 싣는다.
  // (엔진 연결 시 fx.calendar.* 를 위 배율에 곱한다 — Agent E 통합 단계)
  fx.calendar = calendarEffects(state);
  if (isReleaseActive(state)) { fx.spawnMult *= E().release.spawnMult; fx.bluescreenMult *= E().release.bluescreenMult; }
  if (state.blackout) {
    fx.outage = true;
    fx.outageSatPerHour = Math.max(fx.outageSatPerHour, E().blackout.satPerHour);
  }
  if (!ev) return fx;
  if (ev.id === "heatwave") { fx.powerMult *= E().heatwave.powerMult; fx.heatwave = true; }
  if (ev.id === "outage" && ev.status !== "scheduled" && state.minutes < ev.at + ev.minutes) {
    fx.outage = true;
    fx.outageSatPerHour = Math.max(fx.outageSatPerHour, ev.choice === "apology" ? 0 : E().outage.satPerHour);
  }
  if (ev.id === "booking" && ev.choice === "accept" && ev.status === "active" && state.minutes >= E().booking.reserveFrom) {
    fx.reservedZone = ev.zoneId;
  }
  if (ev.id === "patch_rush" && ev.status !== "scheduled") {
    fx.spawnMult *= E().patch_rush.spawnMult;
    fx.bluescreenMult *= ev.choice === "cool" ? E().patch_rush.coolBluescreenMult : E().patch_rush.bluescreenMult;
  }
  return fx;
}

function zoneCustomers(state, zoneId) {
  const z = ZONES.find((x) => x.id === zoneId);
  if (!z) return [];
  const ids = new Set(zoneSeatSlots(z).map((s) => s.id));
  return (state.customers || []).filter((c) => c.state === "sitting" && ids.has(c.seatId));
}

function bumpSat(state, zoneId, delta) {
  for (const c of zoneCustomers(state, zoneId)) bumpSatWhy(state, c, "event", delta);
}

function pushCard(state, ev) {
  if (!state.events) state.events = [];
  state.events.push({ id: "ev-event-" + ev.id + "-" + state.day + "-" + ev.status, kind: "eventCard", eventId: ev.id, sound: "tap" });
}

function done(state, ev, result) {
  ev.status = "done";
  ev.result = result;
  ev.seen = false; // 결과 카드를 한 번 보여줌
  state.eventsMeta.resolved += 1;
}

/** 플레이어 선택 */
export function chooseEvent(state, choiceId, rand = Math.random) {
  const ev = state.event;
  if (!ev || ev.status !== "prompt") return { ok: false };
  const def = EVENT_DEFS[ev.id];
  if (!def.choices.some(([id]) => id === choiceId)) return { ok: false };
  ev.choice = choiceId;
  const L = state.ledger;
  if (ev.id === "booking") {
    if (choiceId === "accept") ev.status = "active";
    else done(state, ev, "declined");
  } else if (ev.id === "rude") {
    const R = E().rude;
    if (choiceId === "refund") {
      state.gold -= R.refund; L.exp.event += R.refund; L.paidLive += R.refund;
      done(state, ev, "refunded");
      noteRudeSolved(state);
    } else if (choiceId === "evict") {
      noteRudeSolved(state); // 퇴장 처리 안에서 칭호를 판정하므로 먼저 센다
      evictZoneCustomers(state, ev.zoneId);
      done(state, ev, "evicted");
    } else if (choiceId === "warn") {
      const calm = rand() < 0.5;
      if (!calm) bumpSat(state, ev.zoneId, R.warnFailSat);
      done(state, ev, calm ? "calmed" : "riot");
      if (calm) noteRudeSolved(state);
    } else {
      bumpSat(state, ev.zoneId, R.ignoreSat);
      done(state, ev, "ignored");
    }
  } else if (ev.id === "outage") {
    if (choiceId === "apology") {
      const a = E().outage.apology;
      state.gold -= a; L.exp.event += a; L.paidLive += a;
    }
    ev.status = "active";
  } else if (ev.id === "absent_staff") {
    const rec = staffRecord(state, absentKey(state, ev));
    if (choiceId === "sub") {
      const cost = E().absent_staff.subCost;
      state.gold -= cost; L.exp.event += cost; L.paidLive += cost;
      rec.offDay = 0; // 대타 투입으로 정상 근무
      done(state, ev, "sub_hired");
    } else {
      rec.offDay = state.day; // 오늘 무단결근 유지 (사장 직접 땜빵)
      done(state, ev, "manual_cover");
    }
  } else if (ev.id === "patch_rush") {
    if (choiceId === "cool") {
      const cost = E().patch_rush.coolCost;
      state.gold -= cost; L.exp.event += cost; L.paidLive += cost;
    }
    ev.status = "active";
  } else if (ev.id === "rival_pricewar") {
    done(state, ev, respondPriceWar(state, choiceId));
  }
  return { ok: true, result: ev.result || null };
}

/** 정보 카드 닫기 */
export function dismissEvent(state) {
  if (state.event) state.event.seen = true;
}

/** stepSimulation 에서 매 틱 호출 */
export function stepEvents(state, rand = Math.random) {
  const ev = state.event;
  if (!ev || ev.day !== state.day || ev.status === "done") return;
  const m = state.minutes;
  const def = EVENT_DEFS[ev.id];
  if (ev.status === "scheduled" && m >= ev.at) {
    if (ev.id === "absent_staff" && ev.staffId) {
      const key = absentKey(state, ev);
      staffRecord(state, key).offDay = state.day;
      refundAbsentWage(state, key);
    }
    if (ev.id === "blackout") {
      state.blackout = true;
    }
    if (def.choices.length) {
      ev.status = "prompt";
      ev.deadline = ev.at + (def.decideWindowMin ?? E().decideWindowMin);
      if (ev.id === "rude") {
        const busy = ZONES.filter((z) => (state.unlockedZones || []).includes(z.id) && zoneCustomers(state, z.id).length);
        ev.zoneId = (busy[Math.floor(rand() * busy.length)] || ZONES[0]).id;
      }
    } else {
      ev.status = "active";
    }
    pushCard(state, ev);
    return;
  }
  if (ev.status === "prompt" && m >= ev.deadline) {
    chooseEvent(state, def.fallback, rand);
    return;
  }
  if (ev.status !== "active") return;

  if (ev.id === "outage" && m >= ev.at + ev.minutes) done(state, ev, "restored");
  if (ev.id === "inspection" && m >= E().inspection.at) {
    const I = E().inspection;
    const dirty = ZONES.filter((z) => (state.unlockedZones || []).includes(z.id)).flatMap((z) => activeZoneSeats(state, z))
      .filter((s) => state.seatStates[s.id]?.dirty && !state.seatStates[s.id]?.occupantId).length;
    if (dirty >= I.dirtyLimit) {
      state.gold -= I.fine; state.ledger.exp.event += I.fine; state.ledger.paidLive += I.fine;
      done(state, ev, `fined:${dirty}`);
    } else {
      state.hearts += I.cleanHearts;
      done(state, ev, "passed");
    }
    pushCard(state, ev);
  }
  if (ev.id === "booking" && m >= E().booking.at) {
    const B = E().booking;
    const zone = ZONES.find((z) => z.id === ev.zoneId);
    const free = zone && zone.seats.every((s) => !state.seatStates[s.id]?.occupantId && !state.seatStates[s.id]?.dirty);
    if (free) {
      for (const s of zone.seats) spawnCustomerAt(state, { ...s, zoneId: zone.id }, { sat: B.sat, group: true });
      state.gold += B.bonus; state.totalEarned += B.bonus; state.meta.stats.earned += B.bonus;
      state.ledger.inc.other += B.bonus;
      state.hearts += B.hearts;
      done(state, ev, "success");
    } else {
      state.hearts += B.failHearts;
      done(state, ev, "failed");
    }
    pushCard(state, ev);
  }
}

export const EVENT_RESULT_TEXT = {
  declined: "예약을 거절했어요.",
  refunded: "환불해 드리고 조용히 마무리됐어요.",
  evicted: "원격으로 강제종료해서 소란을 정리했어요.",
  calmed: "경고가 먹혔어요. 매장이 다시 조용해졌어요.",
  riot: "경고했더니 더 소란스러워져 주변 손님 만족도가 크게 떨어졌어요.",
  ignored: "무시했더니 주변 손님들이 불편해했어요.",
  restored: "회선이 복구됐어요.",
  passed: "위생 점검 통과! 인기도가 올랐어요.",
  success: "단체 손님 입장! 예약 보너스를 받았어요.",
  failed: "예약석이 비어 있지 않아 단체 손님이 돌아갔어요. 인기도가 떨어졌어요.",
  manual_cover: "오늘은 알바 없이 직접 뛰어요. 일급은 아꼈어요.",
  sub_hired: "급하게 부른 대타 알바가 왔어요.",
  blackout_fixed: "두꺼비집을 올려서 전기가 다시 들어왔어요.",
  rival_match: "맞불 할인 시작. 가격 전쟁이 끝날 때까지 요금을 덜 받고 손님을 지켜요.",
  rival_coupon: "서비스 쿠폰을 돌렸어요. 가격 전쟁 동안 손님이 덜 빠지고 만족도가 조금 올라요.",
  rival_hold: "가격은 그대로 두고 평점과 PC 사양으로 버텨요. 손님이 조금 빠질 수 있어요.",
};

export function eventResultText(ev) {
  if (!ev?.result) return "";
  if (ev.result.startsWith("fined:")) return `안 치운 자리가 ${ev.result.split(":")[1]}석 있어 벌금 ${E().inspection.fine}G를 냈어요.`;
  return EVENT_RESULT_TEXT[ev.result] || "";
}
