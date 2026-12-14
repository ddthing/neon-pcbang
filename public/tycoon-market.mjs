// 타이쿤 v4 — 손님이 "왜" 오는가: 하러 온 게임, 손님층, 시간대, 상권, 유행 차트, 구역 전용석.
// 기존 시스템(PC 등급·소음·요금·구역)에 원인을 붙이는 모듈이다. 순수 모듈 — DOM 없음.
// 엔진과 서로 import 하지만 최상위에서는 상대 모듈 값을 쓰지 않는다.
import { ZONES, RECIPES, getSeatDef, isRecipeAvailable } from "./tycoon-engine.mjs";
import { hasPerk } from "./tycoon-achievements.mjs";
import { BALANCE } from "./tycoon-balance.mjs";
import { computeNoise } from "./tycoon-noise.mjs";
import { patchWeight } from "./tycoon-pcdesk.mjs";
import { pickRegularMenu } from "./tycoon-menu.mjs";

/**
 * 게임 장르. minTier = 쾌적하게 돌리는 데 필요한 PC 등급.
 * loud = 보이스챗으로 시끄러움(구역 소음 방출 ↑, 본인은 소음에 둔감)
 * quiet = 조용해야 함(소음에 예민)
 */
export const GAMES = [
  // 축 12 연상 인기게임 9종 (12-08 사용자 확정) + 인강·과제. 실제 게임명·로고 없이 「이름 + 장르 + 대표 색」으로만 구분한다.
  { id: "aos", name: "협곡의 전설", genre: "MOBA", icon: "crown", minTier: 1, stay: 1.0, order: 1.0, fee: 1.0, loud: true, zones: ["guild", "island", "starter"] },
  { id: "fps", name: "오버가드", genre: "영웅 FPS", icon: "bolt", minTier: 2, stay: 0.95, order: 0.9, fee: 1.05, loud: true, zones: ["guild", "island", "vip"] },
  { id: "tac", name: "발로 포인트", genre: "전술 FPS", icon: "eye", minTier: 2, stay: 1.0, order: 0.9, fee: 1.05, quiet: true, zones: ["solo", "vip", "guild"] },
  { id: "br", name: "치킨 대소동", genre: "배틀로얄", icon: "drumstick", minTier: 3, stay: 1.1, order: 1.1, fee: 1.15, tip: 1.3, loud: true, zones: ["island", "vip"] },
  { id: "arpg", name: "던전 격투가", genre: "액션 RPG", icon: "hammer", minTier: 2, stay: 1.25, order: 1.2, fee: 1.05, zones: ["solo", "island", "vip"] },
  { id: "mmo", name: "단풍 이야기", genre: "2D RPG", icon: "autumn", minTier: 1, stay: 1.3, order: 1.0, fee: 1.0, zones: ["solo", "couple"] },
  { id: "rts", name: "스타 배틀", genre: "RTS", icon: "star", minTier: 1, stay: 1.0, order: 1.0, fee: 1.0, quiet: true, zones: ["solo", "starter"] },
  { id: "soccer", name: "킥오프 온라인", genre: "축구", icon: "party", minTier: 1, stay: 0.8, order: 1.0, fee: 1.0, zones: ["starter", "couple", "island"] },
  { id: "kart", name: "질주 카트", genre: "레이싱", icon: "ff", minTier: 1, stay: 0.75, order: 0.9, fee: 1.0, zones: ["couple", "starter"] },
  { id: "study", name: "인강·과제", genre: "스터디", icon: "quest", minTier: 1, stay: 1.15, order: 0.8, fee: 1.0, quiet: true, zones: ["solo", "starter"] },
];
/** 축 12: 아레나 대회·e스포츠 리그의 기본 종목 */
export const LEAGUE_GAME = "aos";

/** 단골 도감: 가장 많이 한 게임에 붙는 별명 (3번 이상 와서 같은 게임을 2번 이상 했을 때) */
export const GAME_MASTER = Object.freeze({
  aos: "협곡 장인", fps: "오버가드 영웅", tac: "발로 명사수", br: "치킨 사냥꾼", arpg: "던전 고수",
  mmo: "단풍 고인물", rts: "스타 원로", soccer: "킥오프 감독", kart: "카트 레이서", study: "인강 모범생",
});
export const MAIN_GAME = Object.freeze({ minVisits: 3, minPlays: 2 });

/** 퇴장할 때 그 주민이 한 게임을 센다 (state.friendships[townId].games — 이미 저장되는 칸) */
export function recordGuestGame(state, c) {
  if (!c?.townId || !gameDef(c.game)) return;
  const fs = state.friendships || (state.friendships = {});
  const f = fs[c.townId] || (fs[c.townId] = { hearts: 1, talkedDay: 0, giftedDay: 0 });
  const g = f.games && typeof f.games === "object" ? f.games : (f.games = {});
  g[c.game] = Math.min(999, (g[c.game] || 0) + 1);
}

/** 주민의 주력 게임 { game, title } 또는 null */
export function mainGameOf(state, townId) {
  const g = state.friendships?.[townId]?.games;
  if (!g) return null;
  let best = null, total = 0;
  for (const [id, n] of Object.entries(g)) {
    const gid = migrateGameId(id);
    if (!gameDef(gid)) continue;
    total += n;
    if (!best || n > best.n) best = { id: gid, n };
  }
  if (!best || total < MAIN_GAME.minVisits || best.n < MAIN_GAME.minPlays) return null;
  return { game: best.id, title: GAME_MASTER[best.id] };
}

/** 지금 매장에서 게임별로 몇 명이 하고 있는지 (많은 순) */
export function playingNow(customers) {
  const n = new Map();
  for (const c of customers || []) if (c.state === "sitting" && gameDef(c.game)) n.set(c.game, (n.get(c.game) || 0) + 1);
  return [...n.entries()].sort((a, b) => b[1] - a[1]).map(([id, count]) => ({ id, count, name: gameDef(id).name }));
}

/** 축 12 이전 저장의 게임 id → 지금 게임 (블록 마을 → 킥오프 온라인, 네온 시티 2099 → 치킨 대소동) */
export const LEGACY_GAME = Object.freeze({ block: "soccer", open: "br" });
export const migrateGameId = (id) => (id && LEGACY_GAME[id]) || id;
const GAME_MAP = new Map(GAMES.map((g) => [g.id, g]));
export const gameDef = (id) => GAME_MAP.get(id) || null;

/** 손님층. games = 장르 선호 가중치 */
export const CROWDS = {
  // 게임 9종으로 바뀌어도 저사양(Lv.1) 게임 비중은 축 12 전과 비슷하게 (학생 약 75% · 대학생 55% · 직장인 48% · 밤샘 32%)
  // → PC 업그레이드 압박과 경쟁점 밸런스(tests/tycoon-v4-followups 50일 시뮬)를 그대로 둔다
  student: { id: "student", label: "하교한 학생", stay: 0.9, order: 1.1, tip: 0.6, budget: true, curfew: true,
    games: { aos: 3, soccer: 2.5, kart: 2, fps: 1.5, br: 1, tac: 0.8, arpg: 0.8, mmo: 0.6, rts: 0.2, study: 0.6 } },
  univ: { id: "univ", label: "대학생", stay: 1.1, order: 1.0, tip: 0.9, budget: true,
    games: { aos: 2.5, tac: 2, fps: 1.5, soccer: 1, br: 1.2, arpg: 1, mmo: 0.5, kart: 1, rts: 0.4, study: 2 } },
  worker: { id: "worker", label: "직장인", stay: 0.85, order: 1.1, tip: 1.5,
    games: { fps: 2.5, rts: 2, br: 1.5, aos: 1.5, tac: 1.2, arpg: 1, mmo: 0.8, soccer: 0.6, kart: 0.6, study: 0.3 } },
  owl: { id: "owl", label: "밤샘 게이머", stay: 1.35, order: 1.25, tip: 1.1,
    games: { arpg: 3, br: 2.5, mmo: 1.5, fps: 1.5, tac: 1.5, aos: 1.2, rts: 0.5, soccer: 0.2, kart: 0.2, study: 0.4 } },
};

/** 주민 캐릭터가 어느 손님층으로 주로 오는지 (없으면 아무 층) */
export const TOWN_CROWD = {
  "town:minji": ["student"], "town:mochi": ["student", "univ"], "town:ruby": ["univ", "owl"],
  "town:coco": ["owl"], "town:bambi": ["worker", "univ"], "town:jihoon": ["worker", "owl"],
  "town:yujin": ["univ"], "town:siwoo": ["worker"], "town:taeyang": ["worker"], "town:yerin": ["student", "univ"],
  "town:haru": ["student", "univ"], "town:sora": ["univ", "worker"], "town:doyun": ["univ", "owl"], "town:seoa": ["worker", "owl"],
};

/** 하루의 시간대. rate = 유입 배율(기본 대비), peak = 피크 타임(VIP 주문↑·피크 업적) */
export const DAY_PARTS = [
  { id: "morning", from: 9, to: 12, name: "한산한 오전", rate: 0.75, peak: false, crowd: { univ: 3, owl: 1.5, worker: 1, student: 0.2 } },
  { id: "lunch", from: 12, to: 14, name: "점심 러시", rate: 1.75, peak: true, crowd: { worker: 4, univ: 2, student: 0.3, owl: 0.3 } },
  { id: "afternoon", from: 14, to: 16, name: "나른한 오후", rate: 0.9, peak: false, crowd: { univ: 3, worker: 1, student: 1, owl: 0.5 } },
  { id: "school", from: 16, to: 19, name: "하교 러시", rate: 1.5, peak: false, crowd: { student: 5, univ: 1.5, worker: 0.5, owl: 0.3 } },
  { id: "evening", from: 19, to: 22, name: "퇴근 피크", rate: 1.75, peak: true, crowd: { worker: 3.5, univ: 2, student: 1.5, owl: 1 } },
  { id: "late", from: 22, to: 24, name: "심야 전", rate: 0.85, peak: false, crowd: { owl: 3, univ: 2, worker: 1.5, student: 0 } },
  { id: "night", from: 24, to: 30, name: "심야 영업", rate: 1.0, peak: false, crowd: { owl: 5, univ: 1, worker: 0.5, student: 0 } },
];

/** 청소년 귀가 시각 (게임 분) */
export const CURFEW_MINUTES = 22 * 60;

export function dayPartAt(minutes) {
  const h = minutes / 60;
  return DAY_PARTS.find((p) => h >= p.from && h < p.to) || DAY_PARTS[0];
}

/** 상권. 새 매장을 열 때 고른다. part = 시간대 유입 보정, crowd = 손님층 보정 */
export const DISTRICTS = [
  { id: "home", name: "주택가", desc: "손님층이 고르게 오는 무난한 동네", rent: 1, tip: 1, crowd: {}, part: {} },
  { id: "academy", name: "학원가", desc: "하교 시간에 붐비고 밤 10시 뒤엔 손님이 줄어요. 임대료 −15%", rent: 0.85, tip: 0.9,
    crowd: { student: 2.4 }, part: { school: 1.4, late: 0.45, morning: 0.7, night: 0.5 } },
  { id: "campus", name: "대학가", desc: "오전과 심야에도 손님이 오고, 공부하러 오는 손님이 많아요. 점심과 하교 때는 약해요", rent: 1, tip: 0.95,
    crowd: { univ: 2.4, owl: 1.4 }, part: { morning: 1.5, afternoon: 1.3, late: 1.4, lunch: 0.85, school: 0.75, night: 1.3 } },
  // 오피스가: 50일 장기 시뮬(완벽 플레이, 3시드) 평균 잔고가 주택가보다 30% 낮아(39k vs 56k) 고를 이유가 없던 상권.
  // 정체성(점심·퇴근 피크, 한산한 오후)은 그대로 두고 피크를 키우고 임대료를 낮춰 53k 로 맞췄다.
  { id: "office", name: "오피스가", desc: "점심과 퇴근 때 몰리고 팁이 후해요. 오후는 한산하고 임대료 +10%", rent: 1.1, tip: 1.3,
    crowd: { worker: 2.4 }, part: { lunch: 1.55, evening: 1.45, afternoon: 0.6, school: 0.65, morning: 0.8 } },
];
export const districtDef = (id) => DISTRICTS.find((d) => d.id === id) || DISTRICTS[0];
export const districtOf = (state) => districtDef(state?.market?.district);

/** 유행 가중치 */
export const TREND = { hot: 2.2, rising: 1.5, cold: 0.5, release: 3.0, weekDays: 7 };
export const SUDDEN_TREND = Object.freeze({ firstWeekday: 4, lastWeekday: 6, chance: 0.3, weight: 3.2 });
/** 사양·전용석·유행이 만족도와 요금에 주는 영향 */
export const FIT = {
  specSatPerGap: -9, specOkSat: 4, specBluescreenPerGap: 0.5,
  hotSat: 3,
  themeSat: 5, themeMissSat: -3, themeFee: 1.1, themeWeight: 3, themeMissWeight: 0.35,
  likedZoneWeight: 1.8, specOkWeight: 1.4, specLowWeight: 0.6,
  turnAwayChance: 0.6,
  // 개업 직후(임대료 유예 기간)엔 한 등급 모자란 게임 손님도 대부분 다른 데로 간다 — 1일차엔 PC를 올릴 돈이 없어
  // "렉 걸려…"가 손님의 40%까지 쌓이던 문제 (scripts 실측). 두 등급 이상 모자라면 언제나 돌아간다.
  openingTurnAway: 0.9, openingDays: 2,
  emitBase: 0.95, loudEmit: 0.25, quietEmit: -0.35, loudSens: 0.6, quietSens: 1.6,
  themeUnlockLevel: 2,
};

export function freshMarket(district = "home") {
  return {
    district: districtDef(district).id,
    trend: null,          // { week, hot, rising, cold, release: { game, until } | null }
    zoneTheme: {},        // zoneId -> gameId (전용석)
    missed: {},           // 오늘 사양을 보고 돌아간 손님 수 (게임별)
    curfewDay: 0,         // 청소년 귀가 안내를 띄운 날
    trendShift: null,     // { game, day, week } — 당일에만 추가로 붐이 일어난 게임
    trendShiftWeek: -1,   // 지난 급변 기록 (같은 주에는 한 번만)
    trendShiftAttemptDay: 0,
  };
}

export function ensureMarket(state) {
  const base = freshMarket(state?.market?.district);
  const m = state.market || {};
  state.market = { ...base, ...m, zoneTheme: { ...(m.zoneTheme || {}) }, missed: { ...(m.missed || {}) } };
  migrateMarketGames(state.market);
  if (!state.market.trend) rollTrend(state);
  return state.market;
}

/** 축 12 이전 저장: 유행 차트·전용석·놓친 손님·급변의 옛 게임 id 를 바꾼다 (없는 id 면 그대로 두지 않고 지운다) */
function migrateMarketGames(m) {
  const fix = (id) => { const n = migrateGameId(id); return gameDef(n) ? n : null; };
  const t = m.trend;
  if (t) {
    for (const k of ["hot", "rising", "cold"]) if (t[k] != null) t[k] = fix(t[k]) || GAMES[0].id;
    if (t.release?.game) t.release = fix(t.release.game) ? { ...t.release, game: fix(t.release.game) } : null;
  }
  for (const [z, g] of Object.entries(m.zoneTheme)) { const n = fix(g); if (n) m.zoneTheme[z] = n; else delete m.zoneTheme[z]; }
  for (const [g, n] of Object.entries(m.missed)) {
    const id = fix(g);
    if (id !== g) { delete m.missed[g]; if (id) m.missed[id] = (m.missed[id] || 0) + n; }
  }
  if (m.trendShift?.game) { const n = fix(m.trendShift.game); m.trendShift = n ? { ...m.trendShift, game: n } : null; }
}

const weekOf = (day) => Math.floor((Math.max(1, day) - 1) / TREND.weekDays);

/**
 * 주간 유행 차트. 지난주 '상승세'가 이번 주 '유행'이 된다 → 미리 PC를 준비할 수 있다.
 * 첫 주는 저사양 게임만 유행한다 (6석 Lv.1 매장이 감당 가능).
 */
export function rollTrend(state, rand = Math.random) {
  const m = state.market || (state.market = freshMarket());
  const week = weekOf(state.day || 1);
  const prev = m.trend;
  if (prev && prev.week === week) return prev;
  const ids = GAMES.map((g) => g.id);
  const pick = (exclude, pool = ids) => {
    const list = pool.filter((id) => !exclude.includes(id));
    return list[Math.floor(rand() * list.length)] || pool[0];
  };
  const easy = GAMES.filter((g) => g.minTier === 1).map((g) => g.id);
  const hot = prev?.rising || pick([], easy);
  const rising = pick([hot], week === 0 ? GAMES.filter((g) => g.minTier <= 2).map((g) => g.id) : ids);
  const cold = pick([hot, rising]);
  m.trend = { week, hot, rising, cold, release: prev?.release || null };
  return m.trend;
}

/** 신작 출시 이벤트와 연결: 고사양 신작이 며칠간 차트를 휩쓴다 */
export function startRelease(state, untilDay, rand = Math.random, gameId = null) {
  const m = ensureMarket(state);
  const game = gameDef(gameId) || gameDef(pickReleaseGame(state, rand, m.trend.hot));
  m.trend.release = { game: game.id, until: untilDay };
  return game;
}

/** 신작으로 나올 게임: 고사양(Lv.2 이상) 중 그 주 유행 게임이 아닌 것 (예고할 때 미리 뽑아 둔다) */
export function pickReleaseGame(state, rand = Math.random, hotId = null) {
  const pool = GAMES.filter((g) => g.minTier >= 2 && g.id !== hotId);
  return (pool[Math.floor(rand() * pool.length)] || GAMES[1]).id;
}

export function activeRelease(state) {
  const r = state.market?.trend?.release;
  return r && r.until >= (state.day || 1) ? r : null;
}

export function activeTrendShift(state) {
  const shift = state.market?.trendShift;
  return shift?.day === (state.day || 1) && gameDef(shift.game) ? shift : null;
}

/** 4–6일차에 하루 한 번 시도한다. 정규 주간 차트는 유지하며 붐은 주당 하루만 적용한다. */
export function triggerSuddenTrendShift(state, rand = Math.random) {
  const day = state.day || 1;
  const week = weekOf(day);
  const weekday = (day - 1) % TREND.weekDays + 1;
  if (weekday < SUDDEN_TREND.firstWeekday || weekday > SUDDEN_TREND.lastWeekday) return null;
  const m = state.market ??= freshMarket();
  if (m.trendShiftWeek === week || m.trendShiftAttemptDay === day) return null;
  m.trendShiftAttemptDay = day;
  if (rand() >= SUDDEN_TREND.chance) return null;
  const trend = rollTrend(state, rand);
  const tier = bestTier(state);
  const release = activeRelease(state)?.game;
  const pool = GAMES.filter((game) => game.minTier <= tier && game.id !== trend.hot && game.id !== release);
  const game = pool[Math.floor(rand() * pool.length)] || pool[0];
  if (!game) return null;
  m.trendShiftWeek = week;
  m.trendShift = { game: game.id, day, week };
  return m.trendShift;
}

/** 오늘 이 게임의 인기 배율 */
export function trendWeight(state, gameId) {
  return baseTrendWeight(state, gameId) * patchWeight(state, gameId); // 패치 데이에 받아 두면 그 게임 손님이 몰린다
}
function baseTrendWeight(state, gameId) {
  const t = state.market?.trend;
  if (!t) return 1;
  const released = activeRelease(state)?.game === gameId;
  if (activeTrendShift(state)?.game === gameId) return SUDDEN_TREND.weight;
  let w = 1;
  if (t.hot === gameId) w *= TREND.hot * (hasPerk(state, "esports") ? BALANCE.builds.esports.hotWeight : 1);
  else if (t.rising === gameId) w *= TREND.rising;
  else if (t.cold === gameId && !released) w *= TREND.cold; // 신작이 나오면 한물간 장르도 다시 뜬다
  if (released) w *= TREND.release;
  return w;
}

export const isHotGame = (state, gameId) => Boolean(gameId) && (
  state.market?.trend?.hot === gameId || activeRelease(state)?.game === gameId || activeTrendShift(state)?.game === gameId
);

function weightedPick(entries, rand) {
  let total = 0;
  for (const [, w] of entries) total += w;
  if (total <= 0) return entries[0]?.[0] ?? null;
  let r = rand() * total;
  for (const [id, w] of entries) { r -= w; if (r <= 0) return id; }
  return entries[entries.length - 1][0];
}

/** 지금 시간대·상권 기준 손님층 가중치 */
export function crowdWeights(state, minutes = state.minutes) {
  const part = dayPartAt(minutes);
  const dist = districtOf(state);
  // 심야 정액 요금판(가구 21차): 22시 이후 밤샘 게이머 가중치 ×1.3, 1개만 효과
  const PI = BALANCE.pcbangItems;
  const owlBoost = minutes / 60 >= PI.nightBoardFromHour && (state?.placedFurniture || []).some((f) => f.itemId === "night_pass_board") ? PI.nightBoardOwlMult : 1;
  return Object.keys(CROWDS).map((id) => [id, (part.crowd[id] || 0) * (dist.crowd[id] || 1) * (id === "owl" ? owlBoost : 1)]);
}

/** 지금 유입 배율 (시간대 × 상권) */
export function partRate(state, minutes = state.minutes) {
  const part = dayPartAt(minutes);
  return part.rate * (districtOf(state).part[part.id] || 1);
}

/** 해금된 구역 중 최고 PC 등급 */
export function bestTier(state) {
  let t = 1;
  for (const id of state.unlockedZones || ["starter"]) t = Math.max(t, state.zonePcTier?.[id] || 1);
  return Math.min(3, t);
}

/**
 * 입장할 손님의 프로필(손님층 + 하러 온 게임)을 정한다.
 * 매장 최고 사양으로도 못 돌리는 게임이면 일정 확률로 간판만 보고 돌아가고(놓친 수요로 집계),
 * 그 자리는 다른 게임 손님이 채운다 → 유입량은 그대로, "무엇을 놓쳤는지"만 남는다.
 */
export function rollArrival(state, rand = Math.random) {
  const m = ensureMarket(state);
  const crowdId = weightedPick(crowdWeights(state), rand) || "univ";
  const crowd = CROWDS[crowdId];
  const entries = GAMES.map((g) => [g.id, (crowd.games[g.id] || 0.2) * trendWeight(state, g.id)]);
  let gameId = weightedPick(entries, rand);
  const top = bestTier(state);
  const gap = gameDef(gameId).minTier - top;
  const opening = state.econ?.openDay != null && (state.day || 1) - state.econ.openDay < FIT.openingDays;
  const chance = gap >= 2 ? 1 : opening ? FIT.openingTurnAway : FIT.turnAwayChance;
  if (gap > 0 && rand() < chance) {
    m.missed[gameId] = (m.missed[gameId] || 0) + 1;
    const ok = entries.filter(([id]) => gameDef(id).minTier <= top);
    gameId = weightedPick(ok.length ? ok : entries, rand);
  }
  return { crowd: crowdId, game: gameId };
}

/** 이 손님이 이 구역 좌석을 고를 가중치 (요금 수요 배율과 곱해 쓴다) */
export function seatAffinity(state, zoneId, gameId) {
  const g = gameDef(gameId);
  if (!g) return 1;
  let w = g.zones.includes(zoneId) ? FIT.likedZoneWeight : 1;
  const tier = state.zonePcTier?.[zoneId] || 1;
  w *= tier >= g.minTier ? FIT.specOkWeight : FIT.specLowWeight;
  const theme = state.market?.zoneTheme?.[zoneId];
  if (theme) w *= theme === gameId ? FIT.themeWeight : FIT.themeMissWeight;
  return w;
}

/**
 * 자리에 앉는 순간의 궁합. 반환: { sat: [[key, delta]...], specGap, fee, bluescreen }
 * 엔진이 만족도 원인과 요금 배율로 적용한다.
 */
export function seatFit(state, zoneId, gameId) {
  const g = gameDef(gameId);
  const out = { sat: [], specGap: 0, fee: 1, bluescreen: 1 };
  if (!g) return out;
  const tier = state.zonePcTier?.[zoneId] || 1;
  const gap = Math.max(0, g.minTier - tier);
  out.specGap = gap;
  if (gap > 0) {
    out.sat.push(["spec", FIT.specSatPerGap * gap]);
    out.bluescreen = 1 + FIT.specBluescreenPerGap * gap;
  } else {
    if (g.minTier >= 2) out.sat.push(["spec", FIT.specOkSat]);
    out.fee *= g.fee || 1;
  }
  if (isHotGame(state, gameId)) {
    out.sat.push(["trend", FIT.hotSat]);
    if (hasPerk(state, "esports")) out.fee *= BALANCE.builds.esports.hotFee;
  } else if (hasPerk(state, "esports")) {
    out.fee *= BALANCE.builds.esports.otherFee;
  }
  const theme = state.market?.zoneTheme?.[zoneId];
  if (theme) {
    if (theme === gameId) { out.sat.push(["theme", FIT.themeSat]); out.fee *= FIT.themeFee; }
    else out.sat.push(["theme", FIT.themeMissSat]);
  }
  return out;
}

export const themeUnlocked = (state) => (state.level || 1) >= FIT.themeUnlockLevel;

/** 구역 전용석 지정 (null = 해제) */
export function setZoneTheme(state, zoneId, gameId) {
  if (!themeUnlocked(state)) return { ok: false, reason: "level" };
  if (!ZONES.some((z) => z.id === zoneId)) return { ok: false };
  const m = ensureMarket(state);
  if (!gameId) { delete m.zoneTheme[zoneId]; return { ok: true, theme: null }; }
  if (!gameDef(gameId)) return { ok: false };
  m.zoneTheme[zoneId] = gameId;
  return { ok: true, theme: gameId };
}

/** 소음: 손님 한 명의 민감도 */
export function noiseSensitivity(c) {
  const g = gameDef(c?.game);
  if (!g) return 1;
  return g.quiet ? FIT.quietSens : g.loud ? FIT.loudSens : 1;
}

/** 소음: 구역에 앉은 손님 구성에 따른 방출 배율 */
export function zoneEmitMult(customersInZone) {
  const n = customersInZone.length;
  if (!n) return 1;
  // 게임을 아는 손님만 보정한다 (게임 정보가 없는 손님 = 구역 기본 소음 그대로)
  let sum = 0;
  for (const c of customersInZone) {
    const g = gameDef(c.game);
    if (!g) continue;
    sum += FIT.emitBase - 1 + (g.loud ? FIT.loudEmit : g.quiet ? FIT.quietEmit : 0);
  }
  return Math.max(0.4, 1 + sum / n);
}

/** 정산·브리핑용: 오늘 놓친 수요 합계와 가장 큰 게임 */
export function missedSummary(state) {
  const entries = Object.entries(state.market?.missed || {}).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  return { total: entries.reduce((a, [, n]) => a + n, 0), top: entries[0] ? { game: gameDef(entries[0][0]), count: entries[0][1] } : null, entries };
}

/** 하루가 넘어갈 때: 놓친 수요 초기화, 주가 바뀌면 유행 갱신 */
export function marketOvernight(state, rand = Math.random) {
  const m = ensureMarket(state);
  m.missed = {};
  if (m.trend?.release && m.trend.release.until < state.day) m.trend.release = null;
  const trendShiftEnded = Boolean(m.trendShift && m.trendShift.day < state.day);
  if (trendShiftEnded) m.trendShift = null;
  const before = m.trend?.week;
  rollTrend(state, rand);
  return { trendChanged: before !== m.trend.week, trend: m.trend, trendShiftEnded };
}

export const REGULAR_REQUESTS = Object.freeze([
  { id: "zone", title: "선호 구역", successSat: 8, missSat: -5 },
  { id: "menu", title: "즐겨 찾는 메뉴", successSat: 8, missSat: -5 },
  { id: "quiet", title: "조용한 자리", successSat: 7, missSat: -5 },
]);

/** 단골 손님 한 번의 방문에 한 번만 판정하고 customer.regularRequest에 저장한다. */
export function rollRegularRequest(state, customer, rand = Math.random) {
  if (!customer?.regular) return null;
  if (customer.regularRequest !== undefined) return customer.regularRequest;
  if (rand() >= 0.35) return (customer.regularRequest = null);

  const unlocked = state.unlockedZones || ["starter"];
  const zones = ZONES.filter((zone) => unlocked.includes(zone.id));
  const preferred = gameDef(customer.game)?.zones || [];
  const matchingZones = zones.filter((zone) => preferred.includes(zone.id));
  const recipes = RECIPES.filter((recipe) => state.recipes?.[recipe.id] > 0 && isRecipeAvailable(state, recipe));
  const pool = REGULAR_REQUESTS.filter(({ id }) =>
    id === "quiet" || (id === "zone" && zones.length > 1) || (id === "menu" && recipes.length > 0));
  const pick = (options) => options[Math.floor(rand() * options.length)] || options[0];
  const def = pick(pool);
  const request = { id: def.id, title: def.title, status: "pending" };
  if (def.id === "zone") {
    const zone = pick(matchingZones.length ? matchingZones : zones);
    request.zoneId = zone.id;
    request.title = `${zone.name}에 앉고 싶어요`;
  } else if (def.id === "menu") {
    const recipe = recipes.find((r) => r.id === pickRegularMenu(state, recipes.map((x) => x.id), rand)) || pick(recipes);
    request.recipeId = recipe.id;
    request.title = `먹고 싶은 메뉴는 ${recipe.name}`;
  }
  customer.regularRequest = request;
  return request;
}

/**
 * 착석(구역·소음), 주문 서빙({ recipeId }), 또는 방문 종료(false) 때 판정한다.
 * 호출자가 이미 충족 여부를 판단했다면 boolean을 전달할 수 있다.
 */
export function resolveRegularRequest(state, customer, seat, fulfilled) {
  const request = customer?.regularRequest;
  if (request?.status !== "pending") return null;
  const def = REGULAR_REQUESTS.find(({ id }) => id === request.id);
  if (!def) return null;
  let ok = fulfilled;
  if (typeof ok !== "boolean") {
    if (request.id === "menu") {
      if (!fulfilled?.recipeId) return null;
      ok = fulfilled.recipeId === request.recipeId;
    } else {
      if (!seat) return null;
      const zoneId = seat.zoneId || getSeatDef(seat.id)?.zoneId;
      if (!zoneId) return null;
      if (request.id === "zone") ok = zoneId === request.zoneId;
      else {
        const noise = computeNoise(state)[zoneId];
        if (!noise) return null;
        ok = noise.excess === 0;
      }
    }
  }
  request.status = ok ? "fulfilled" : "missed";
  bumpSat(state, customer, "regularRequest", ok ? def.successSat : def.missSat);
  return { request, fulfilled: ok };
}

// ── 만족도 원인 ────────────────────────────────────────────
export const SAT_REASONS = {
  decor: "인테리어", regular: "단골", spec: "PC 사양", theme: "전용석", trend: "유행 게임",
  noise: "소음", order: "주문 대기", repair: "고장 방치", cook: "음식", set: "세트 메뉴",
  outage: "회선·정전", checkout: "계산 대기", event: "소란", coupon: "서비스 쿠폰",
  price: "매점 가격", regularRequest: "단골 특별 요청", noiseComplaint: "소음 민원", mastery: "단골이 아는 맛",
  expect: "높아진 기대치", fresh: "새로 정비한 장비", fan: "응원하는 팀", extend: "시간 연장",
};
/** 손님 머리 위에 띄우는 한마디 (가장 큰 불만) */
export const SAT_GRIPES = {
  spec: "렉 걸려…", noise: "시끄러워!", order: "배고파…", repair: "PC 먹통!", theme: "자리가 안 맞아",
  outage: "인터넷이…", checkout: "계산 좀요", event: "소란스러워", cook: "맛이 좀…",
  price: "가격이 부담돼요", regularRequest: "부탁한 것과 달라요", noiseComplaint: "옆 구역이 시끄러워요",
};

/** 만족도 변경 + 원인 기록 (손님별 c.why, 하루 합계 ledger.satWhy) */
export function bumpSat(state, c, key, delta) {
  if (!c || !delta) return;
  const before = c.sat ?? 70;
  c.sat = Math.max(0, Math.min(100, before + delta));
  const applied = c.sat - before;
  if (!applied) return;
  if (!c.why) c.why = {};
  c.why[key] = (c.why[key] || 0) + applied;
  const L = state?.ledger;
  if (L) {
    if (!L.satWhy) L.satWhy = {};
    L.satWhy[key] = (L.satWhy[key] || 0) + applied;
  }
}

/** 손님의 원인 목록: 영향 큰 순, 1 미만은 버림 */
export function whyList(c) {
  return Object.entries(c?.why || {})
    .map(([key, v]) => ({ key, label: SAT_REASONS[key] || key, delta: Math.round(v) }))
    .filter((r) => r.delta !== 0)
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
}

/** 가장 큰 불만 원인 키 (없으면 null) */
export function topGripe(c) {
  let worst = null;
  for (const [key, v] of Object.entries(c?.why || {})) {
    if (v <= -3 && (!worst || v < worst[1])) worst = [key, v];
  }
  return worst ? worst[0] : null;
}

/** 하루 합계에서 만족도를 가장 깎은 원인들 */
export function satLossSummary(ledger) {
  return Object.entries(ledger?.satWhy || {})
    .filter(([, v]) => v <= -8)
    .map(([key, v]) => ({ key, label: SAT_REASONS[key] || key, delta: Math.round(v) }))
    .sort((a, b) => a.delta - b.delta);
}
