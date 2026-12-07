// 3층 등급 전용층: 지역 대표에 열리는 스트리머 스튜디오존, 전국구에 열리는 e스포츠 아레나
// 모델·색은 제미나이 원본(tycoon-rank-art.mjs RANK_ZONE_PROPOSALS)을 그대로 쓰고, 여기서는 규칙만 정한다.
// 1층은 6구역이 꽉 차 있어서 계단으로 올라가는 별도 층에 둔다. 손님은 3층 좌석에 앉아 있다가 시간이 되면 돌아가고,
// 요금은 1층 PC 요금(ledger.inc.pc)으로 잡는다. 순수 ESM (브라우저·Node 테스트 공용, 이모지 금지)

import { BALANCE } from "./tycoon-balance.mjs";
import { RANK_ZONE_PROPOSALS } from "./tycoon-rank-art.mjs";
import { shopRankDef } from "./tycoon-achievements.mjs";
import { recordOutsideCash } from "./tycoon-economy.mjs";

const TILE = 16;
const BASE_RATE = BALANCE.zoneHourlyRate.starter;

/** 손님이 앉는 자리 (구역 가운데 기준 타일 좌표, 제미나이 모델의 의자 위치와 맞춤) */
function studioSeats(w, h) {
  const out = [];
  for (const dz of [-h * 0.16, h * 0.18]) {
    for (const dx of [-w * 0.22, w * 0.22]) out.push({ dx, dz: dz + 0.62, dir: "up", seatY: 0.2 });
  }
  return out;
}
function arenaSeats(w, h) {
  const stD = h * 0.66;
  const out = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      out.push({ dx: side * 4.55, dz: -stD * 0.28 + i * ((stD * 0.56) / 4), dir: side < 0 ? "right" : "left", seatY: 0.36, team: side < 0 ? 0 : 1 });
    }
  }
  return out;
}

const RULES = {
  streaming_studio: {
    rect: { x: 48, y: 96, w: 256, h: 192 },
    upkeep: 320,
    // 방송 한 번 = 1시간 반~2시간 반. 빈 자리는 한산한 시간 기준 평균 3시간쯤 뒤 새 스트리머
    stayMin: [90, 150],
    gapMin: 180,
    perk: "방송을 보고 1층 손님 +6%",
    spawnBoost: 0.06,
  },
  esports_arena: {
    rect: { x: 384, y: 80, w: 352, h: 224 },
    upkeep: 700,
    // 평일은 팀 연습(5석만), 7일마다 대회 날 저녁(17~23시)에 10석이 꽉 찬다
    stayMin: [120, 180],
    gapMin: 240,
    perk: "7일마다 대회 날: 저녁 10석 만석, 1층 손님 +12%",
    spawnBoost: 0.12,
  },
};

export const RANK_FLOOR_ZONES = RANK_ZONE_PROPOSALS.map((p) => {
  const r = RULES[p.id];
  const seats = (p.id === "esports_arena" ? arenaSeats : studioSeats)(p.tileW, p.tileH).slice(0, p.suggestedSeats);
  return {
    id: p.id,
    name: p.name,
    reqTier: p.rankTier,
    rankName: p.rankName,
    cost: p.suggestedCost,
    mult: p.hourlyMultProposal,
    hourly: Math.round(BASE_RATE * p.hourlyMultProposal),
    upkeep: r.upkeep,
    desc: p.desc,
    perk: r.perk,
    spawnBoost: r.spawnBoost,
    stayMin: r.stayMin,
    gapMin: r.gapMin,
    tileW: p.tileW,
    tileH: p.tileH,
    rect: r.rect,
    seats: seats.map((s, i) => ({
      ...s,
      idx: i,
      x: r.rect.x + r.rect.w / 2 + s.dx * TILE,
      y: r.rect.y + r.rect.h / 2 + s.dz * TILE,
    })),
  };
});

export const RANK_FLOOR_BY_ID = Object.fromEntries(RANK_FLOOR_ZONES.map((z) => [z.id, z]));
export const RANK_FLOOR_MIN_TIER = Math.min(...RANK_FLOOR_ZONES.map((z) => z.reqTier));
export const TOURNAMENT_EVERY = 7;
const TOURNEY_FEE = 1.3;
const MATCH_HOURS = [17, 23];

const AVATARS = ["010545", "300545", "7009a3", "100350", "800899", "942899", "500620", "200410"];

function tierOf(state) {
  return shopRankDef(state?.meta?.shopRank?.id).tier || 0;
}

export function freshRankFloor() {
  return { built: {}, seats: {}, streamed: 0, matches: 0 };
}

export function ensureRankFloor(state) {
  if (!state.floors || typeof state.floors !== "object") state.floors = {};
  let f3 = state.floors[3];
  if (!f3 || typeof f3 !== "object") f3 = state.floors[3] = freshRankFloor();
  if (!f3.built || typeof f3.built !== "object") f3.built = {};
  if (!f3.seats || typeof f3.seats !== "object") f3.seats = {};
  for (const z of RANK_FLOOR_ZONES) {
    f3.built[z.id] = Boolean(f3.built[z.id]);
    const arr = Array.isArray(f3.seats[z.id]) ? f3.seats[z.id] : [];
    f3.seats[z.id] = z.seats.map((_, i) => {
      const s = arr[i];
      return s && typeof s === "object" && Number.isFinite(s.left) && s.left > 0
        ? { avatar: String(s.avatar || AVATARS[i % AVATARS.length]), left: s.left }
        : { avatar: null, left: 0, wait: Number.isFinite(s?.wait) ? s.wait : 0 };
    });
  }
  f3.streamed = Number(f3.streamed) || 0;
  f3.matches = Number(f3.matches) || 0;
  return f3;
}

/** 3층 계단을 쓸 수 있는가 (지역 대표 이상) */
export function isRankFloorOpen(state) {
  return tierOf(state) >= RANK_FLOOR_MIN_TIER;
}

export function isRankZoneBuilt(state, id) {
  return Boolean(state?.floors?.[3]?.built?.[id]);
}

/** 등급이 내려가면 지어 둔 구역도 손님을 받지 않는다 (유지비도 쉼) */
export function isRankZoneActive(state, id) {
  const z = RANK_FLOOR_BY_ID[id];
  return Boolean(z && isRankZoneBuilt(state, id) && tierOf(state) >= z.reqTier);
}

export function canBuildRankZone(state, id) {
  const z = RANK_FLOOR_BY_ID[id];
  if (!z) return { ok: false, reason: "invalid" };
  if (isRankZoneBuilt(state, id)) return { ok: false, reason: "already" };
  if (tierOf(state) < z.reqTier) return { ok: false, reason: "rank" };
  if ((state.gold || 0) < z.cost) return { ok: false, reason: "gold" };
  return { ok: true };
}

export function buildRankZone(state, id) {
  const chk = canBuildRankZone(state, id);
  if (!chk.ok) return chk;
  const z = RANK_FLOOR_BY_ID[id];
  const f3 = ensureRankFloor(state);
  state.gold -= z.cost;
  recordOutsideCash(state, z.name, -z.cost);
  f3.built[id] = true;
  state.exp = (state.exp || 0) + 160;
  state.hearts = (state.hearts || 0) + 30;
  if (!state.events) state.events = [];
  state.events.push({
    id: "ev-f3-build-" + (++state.nextUid),
    kind: "level", icon: "party",
    x: z.rect.x + z.rect.w / 2, y: z.rect.y + z.rect.h / 2,
    text: `${z.name} 오픈!`, sound: "level", fx: "unlock",
  });
  return { ok: true, cost: z.cost };
}

export function isTournamentDay(state) {
  return isRankZoneActive(state, "esports_arena") && (state.day || 1) % TOURNAMENT_EVERY === 0;
}

/** 대회가 지금 열리고 있는가 (대회 날 17~23시) */
export function isMatchLive(state) {
  const hour = Math.floor((state?.minutes || 0) / 60) % 24;
  return isTournamentDay(state) && hour >= MATCH_HOURS[0] && hour < MATCH_HOURS[1];
}

/** 하루 유지비 (정산서 관리비에 더함) */
export function rankFloorDailyUpkeep(state) {
  let total = 0;
  for (const z of RANK_FLOOR_ZONES) if (isRankZoneActive(state, z.id)) total += z.upkeep;
  return total;
}

/** 1층 손님 유입 배율 (방송 중인 스트리머가 있으면 +6%, 대회 날 +12%) */
export function rankFloorSpawnMult(state) {
  let m = 1;
  const f3 = state?.floors?.[3];
  if (!f3) return m;
  if (isRankZoneActive(state, "streaming_studio") && (f3.seats.streaming_studio || []).some((s) => s.left > 0)) {
    m *= 1 + RANK_FLOOR_BY_ID.streaming_studio.spawnBoost;
  }
  if (isTournamentDay(state)) m *= 1 + RANK_FLOOR_BY_ID.esports_arena.spawnBoost;
  return m;
}

/** 시간대별 자리 찰 확률 (오전 한산, 저녁 붐빔) */
function hourDemand(hour) {
  if (hour >= 18 || hour < 2) return 1;
  if (hour >= 13) return 0.75;
  return 0.45;
}

/**
 * 영업 중 3층 진행: 빈 자리 채우기 → 손님 시간 줄이기 → 요금 적립.
 * rng 는 테스트에서 고정값을 넣을 수 있게 받는다.
 */
export function stepRankFloor(state, gameMin, { feeMult = 1, rng = Math.random } = {}) {
  if (!isRankFloorOpen(state) || gameMin <= 0) return 0;
  const f3 = ensureRankFloor(state);
  if (state.blackout) return 0;
  const hour = Math.floor((state.minutes || 0) / 60) % 24;
  const demand = hourDemand(hour);
  const tourney = isTournamentDay(state);
  let earned = 0;
  for (const z of RANK_FLOOR_ZONES) {
    if (!isRankZoneActive(state, z.id)) continue;
    const seats = f3.seats[z.id];
    // 대회는 저녁 17~23시
    const zoneTourney = tourney && z.id === "esports_arena" && hour >= MATCH_HOURS[0] && hour < MATCH_HOURS[1];
    // 아레나 평일은 한 팀(5석)씩 연습, 대회 날은 10석 모두
    const open = z.id === "esports_arena" && !zoneTourney ? 5 : seats.length;
    const rate = z.hourly * feeMult * (zoneTourney ? TOURNEY_FEE : 1);
    const before = earned;
    for (let i = 0; i < seats.length; i++) {
      const s = seats[i];
      if (s.left > 0) {
        const used = Math.min(s.left, gameMin);
        s.left -= used;
        earned += rate * (used / 60);
        if (s.left <= 0) { s.left = 0; s.avatar = null; s.wait = 0; }
        continue;
      }
      if (i >= open) continue;
      s.wait = (s.wait || 0) + gameMin;
      // 평균 gapMin 분마다 한 명 (시간대 수요 반영). 대회 날은 바로 찬다
      const p = zoneTourney ? 1 : Math.min(1, (gameMin / z.gapMin) * demand);
      if (rng() < p) {
        const [lo, hi] = z.stayMin;
        s.left = lo + Math.floor(rng() * (hi - lo + 1));
        s.avatar = AVATARS[Math.floor(rng() * AVATARS.length)];
        s.wait = 0;
        if (z.id === "streaming_studio") f3.streamed += 1;
      }
    }
    if (!f3.todayBy) f3.todayBy = {};
    f3.todayBy[z.id] = (f3.todayBy[z.id] || 0) + (earned - before);
  }
  if (earned > 0) {
    state.gold += earned;
    state.totalEarned = (state.totalEarned || 0) + earned;
    if (state.meta?.stats) state.meta.stats.earned = (state.meta.stats.earned || 0) + earned;
    if (state.ledger?.inc) state.ledger.inc.pc = (state.ledger.inc.pc || 0) + earned;
    f3.todayEarned = (f3.todayEarned || 0) + earned;
  }
  return earned;
}

/** 마감 때 3층 손님을 모두 돌려보내고 오늘 수입을 돌려준다 */
export function closeRankFloor(state) {
  const f3 = state?.floors?.[3];
  if (!f3) return 0;
  const today = Math.round(f3.todayEarned || 0);
  // 영업 종료 버튼(closeShop)과 정산(completeDay) 둘 다 부르므로 하루 한 번만 센다
  if (f3.closedDay !== state.day) {
    f3.closedDay = state.day;
    if (isTournamentDay(state)) f3.matches = (f3.matches || 0) + 1;
    f3.lastEarned = today;
    f3.lastBy = Object.fromEntries(Object.entries(f3.todayBy || {}).map(([k, v]) => [k, Math.round(v)]));
  } else f3.lastEarned = (f3.lastEarned || 0) + today;
  f3.todayEarned = 0;
  f3.todayBy = {};
  for (const id of Object.keys(f3.seats || {})) {
    for (const s of f3.seats[id]) { s.left = 0; s.avatar = null; s.wait = 0; }
  }
  return today;
}

/** 지금 앉아 있는 3층 손님 수 */
export function rankFloorOccupancy(state, id) {
  const seats = state?.floors?.[3]?.seats?.[id] || [];
  let n = 0;
  for (const s of seats) if (s.left > 0) n += 1;
  return n;
}
