// 3층 등급 전용층: 지역 대표에 열리는 스트리머 스튜디오존, 전국구에 열리는 e스포츠 아레나
// 모델·색은 제미나이 원본(tycoon-rank-art.mjs RANK_ZONE_PROPOSALS)을 그대로 쓰고, 여기서는 규칙만 정한다.
// 1층은 6구역이 꽉 차 있어서 계단으로 올라가는 별도 층에 둔다. 손님은 3층 좌석에 앉아 있다가 시간이 되면 돌아가고,
// 요금은 1층 PC 요금(ledger.inc.pc)으로 잡는다. 순수 ESM (브라우저·Node 테스트 공용, 이모지 금지)

import { BALANCE } from "./tycoon-balance.mjs";
import { RANK_ZONE_PROPOSALS } from "./tycoon-rank-art.mjs";
import { shopRankDef } from "./tycoon-achievements.mjs";
import { recordOutsideCash, buyGuard } from "./tycoon-economy.mjs";
import { FINALS, finalsWatching } from "./tycoon-kdays.mjs";

const TILE = 16;
const BASE_RATE = BALANCE.zoneHourlyRate.starter;

/**
 * 손님이 앉는 자리 (구역 가운데 기준 타일 좌표). 스튜디오는 4열×2줄 = 8부스:
 * 처음 4부스는 가운데 두 열, 증설하면 왼쪽 열 → 오른쪽 열 순서로 2부스씩 (부스 모델은 렌더러 studioPod).
 */
function studioSeats(w, h) {
  const rows = [-h * 0.16, h * 0.18];
  const cols = [[-1.8, 1.8], [-5.4], [5.4]];
  const out = [];
  // 0~3 = 가운데 두 열, 4~5 = 왼쪽 열, 6~7 = 오른쪽 열
  for (const group of cols) for (const dx of group) for (const dz of rows) out.push({ dx, dz: dz + 0.62, deskDz: dz, dir: "up", seatY: 0.2 });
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

/**
 * 아레나 관람석: 아레나 앞 계단식 4단 (단마다 8석, 가운데 통로 x560). 앞단부터 연다.
 * 월드 px 좌표. 단 높이는 rowH (뒤로 갈수록 높아짐), 관객은 아레나(위쪽)를 본다.
 */
export const ARENA_STANDS = (() => {
  const xs = [424, 456, 488, 520, 600, 632, 664, 696];
  const ys = [344, 384, 424, 464];
  const out = [];
  ys.forEach((y, row) => xs.forEach((x) => out.push({ x, y, row, rowH: row * 0.22 })));
  return out;
})();
export const STAND_ROW_SEATS = 8;

const RULES = {
  streaming_studio: {
    rect: { x: 48, y: 96, w: 256, h: 192 },
    upkeep: 320,
    // 방송 한 번 = 1시간 반~2시간 반. 빈 자리는 한산한 시간 기준 평균 3시간쯤 뒤 새 스트리머
    stayMin: [90, 150],
    gapMin: 180,
    perk: "방송을 보고 1층 손님 +6%",
    spawnBoost: 0.06,
    // 방송 부스 증설: 2부스씩 2번 (4 → 8부스)
    expand: { label: "방송 부스", step: 2, max: 2, cost: 2000, upkeep: 80 },
  },
  esports_arena: {
    rect: { x: 384, y: 80, w: 352, h: 224 },
    upkeep: 450,
    // 평일은 팀 연습(5석만), 7일마다 대회 날 저녁(17~23시)에 10석이 꽉 찬다
    stayMin: [120, 180],
    gapMin: 240,
    perk: "7일마다 대회 날: 저녁 10석 만석, 1층 손님 +12%",
    spawnBoost: 0.12,
    // 관람석 증설: 한 단(8석)씩 3번 (8 → 32석). 관객은 입장료를 낸다
    expand: { label: "관람석", step: STAND_ROW_SEATS, max: 3, cost: 1500, upkeep: 110 },
  },
};

export const RANK_FLOOR_ZONES = RANK_ZONE_PROPOSALS.map((p) => {
  const r = RULES[p.id];
  // 스튜디오는 증설분까지 자리를 만들어 두고 baseSeats 만큼만 연다
  const seats = p.id === "esports_arena" ? arenaSeats(p.tileW, p.tileH).slice(0, p.suggestedSeats) : studioSeats(p.tileW, p.tileH);
  return {
    id: p.id,
    name: p.name,
    reqTier: p.rankTier,
    rankName: p.rankName,
    cost: p.suggestedCost,
    mult: p.hourlyMultProposal,
    hourly: Math.round(BASE_RATE * p.hourlyMultProposal),
    upkeep: r.upkeep,
    baseSeats: p.suggestedSeats,
    expand: r.expand,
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
/**
 * 3층 밸런스 (사용자 확정 12-07 「평소엔 돈이 나가고 대회 날 크게 버는 층」, 장기전 남는 돈 소진처):
 * 평일 연습석은 대관료 절반, 대회 날 선수석은 낮게 받고, 대회 날 돈은 관객(입장료·응원 간식·굿즈)에서 나온다.
 */
export const F3_ECON = {
  practiceFee: 0.35,   // 평일 아레나 연습석 요금 배율
  tourneyFee: 0.3,     // 대회 선수석 요금 배율
  snack: 0.5,         // 관객 1명 시간당 응원 간식 (평소)
  snackMatch: 2,      // 경기 중
  merchBase: 0.25,     // 경기 중 관객 1명 시간당 굿즈: 기본 + 리그 단계마다 + 우승 배너마다(최대 4)
  merchTier: 2.5,
  merchBanner: 0.25,
  stallCogs: 0.7,      // 아레나 매대 재료비 (매출의 70%)
  // 매대 알바 인건비: 경기 중 매대 하나당 시간당 (관람석이 꽉 찬 32석 기준, 관람석 수에 비례).
  // 12-07 실측: 관객 +%·굿즈 +%도 결국 돈이라 매대 순이익 +85G 위에 굿즈·입장료가 +200G 더 붙음 → 인건비로 되돌림
  stallWage: 7.5,
};

/**
 * 아레나 매대 응원 메뉴 (12-07 사용자 확정 「중장기 유저가 돈을 쓰는 컨텐츠, 너무 잘 벌면 안 됨」):
 * 조리 없이 경기 중 3층 관객이 자동으로 사 먹는다. 재료비를 빼면 거의 본전이라 해금비는 사실상 소진처이고,
 * 돌아오는 건 관객 수(경기 중)·굿즈 매출 같은 돈 말고의 보너스다. 평소엔 팔지 않는다(재료비만 나가는 함정 방지).
 * rate = 경기 중 관객 1명·1시간 매출(G), crowd = 경기 중 관객 +비율
 */
export const ARENA_STALLS = [
  { id: "popcorn", name: "팝콘", icon: "pudding", cost: 600, rate: 0.3, crowd: 0.05 },
  { id: "hotdog", name: "응원 핫도그", icon: "drumstick", cost: 900, rate: 0.4, crowd: 0.05 },
  { id: "nuggets", name: "너겟 박스", icon: "plate", cost: 1200, rate: 0.5, crowd: 0.05, needExpand: 1 },
  { id: "team_drink", name: "팀 컬러 음료", icon: "tea", cost: 800, rate: 0.3, merch: 0.05, needTeam: true },
];
export const ARENA_STALL_BY_ID = Object.fromEntries(ARENA_STALLS.map((x) => [x.id, x]));
const TOURNEY_FEE = F3_ECON.tourneyFee;
const MATCH_HOURS = [17, 23];
/** 관객 한 명 시간당 입장료 (등급 요금 배율이 곱해짐) */
export const STAND_TICKET = 3;

const AVATARS = ["010545", "300545", "7009a3", "100350", "800899", "942899", "500620", "200410"];

function tierOf(state) {
  return shopRankDef(state?.meta?.shopRank?.id).tier || 0;
}

export function freshRankFloor() {
  return { built: {}, seats: {}, expand: {}, crowd: 0, streamed: 0, matches: 0 };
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
  if (!f3.expand || typeof f3.expand !== "object") f3.expand = {};
  for (const z of RANK_FLOOR_ZONES) {
    const lv = Math.floor(Number(f3.expand[z.id]) || 0);
    f3.expand[z.id] = Math.max(0, Math.min(z.expand.max, lv));
  }
  f3.crowd = Math.max(0, Number(f3.crowd) || 0);
  if (!f3.stalls || typeof f3.stalls !== "object") f3.stalls = {};
  for (const st of ARENA_STALLS) f3.stalls[st.id] = Boolean(f3.stalls[st.id]);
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
  if (state?.dayPhase === "closing") return { ok: false, reason: "settling" }; // 정산 대기 중 구매 금지 (12-09: 화면 잔고는 고정비 차감 전이라 쓰면 확정 때 폐업)
  const chk = canBuildRankZone(state, id);
  if (!chk.ok) return chk;
  { const guard = buyGuard(state, RANK_FLOOR_BY_ID[id].cost); if (guard) return guard; }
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

export function rankExpandLevel(state, id) {
  return Math.max(0, Math.floor(Number(state?.floors?.[3]?.expand?.[id]) || 0));
}

/** 지금 손님을 받는 부스 수 (스튜디오 4 + 증설 2씩, 아레나 선수석은 10 고정) */
export function rankSeatCount(state, id) {
  const z = RANK_FLOOR_BY_ID[id];
  if (!z) return 0;
  return id === "streaming_studio" ? Math.min(z.seats.length, z.baseSeats + rankExpandLevel(state, id) * z.expand.step) : z.seats.length;
}

/** 아레나 관람석 수 (기본 한 단 8석 + 증설) */
export function standSeatCount(state) {
  return Math.min(ARENA_STANDS.length, STAND_ROW_SEATS * (1 + rankExpandLevel(state, "esports_arena")));
}

export function rankExpandInfo(state, id) {
  const z = RANK_FLOOR_BY_ID[id];
  if (!z) return null;
  const lv = rankExpandLevel(state, id);
  return { ...z.expand, level: lv, maxed: lv >= z.expand.max, cost: z.expand.cost };
}

export function canExpandRankZone(state, id) {
  const info = rankExpandInfo(state, id);
  if (!info) return { ok: false, reason: "invalid" };
  if (!isRankZoneActive(state, id)) return { ok: false, reason: "locked" };
  if (info.maxed) return { ok: false, reason: "max" };
  if (state.dayPhase === "open") return { ok: false, reason: "open" }; // 공사는 영업 준비 중에만
  if ((state.gold || 0) < info.cost) return { ok: false, reason: "gold" };
  return { ok: true };
}

/** 스튜디오 방송 부스 +2 · 아레나 관람석 +8 */
export function expandRankZone(state, id) {
  if (state?.dayPhase === "closing") return { ok: false, reason: "settling" }; // 정산 대기 중 구매 금지 (12-09: 화면 잔고는 고정비 차감 전이라 쓰면 확정 때 폐업)
  const chk = canExpandRankZone(state, id);
  if (!chk.ok) return chk;
  { const guard = buyGuard(state, rankExpandInfo(state, id).cost); if (guard) return guard; }
  const z = RANK_FLOOR_BY_ID[id];
  const f3 = ensureRankFloor(state);
  state.gold -= z.expand.cost;
  recordOutsideCash(state, `${z.name} ${z.expand.label} 증설`, -z.expand.cost);
  f3.expand[id] = (f3.expand[id] || 0) + 1;
  state.exp = (state.exp || 0) + 60;
  if (!state.events) state.events = [];
  const now = id === "streaming_studio" ? `${rankSeatCount(state, id)}부스` : `${standSeatCount(state)}석`;
  state.events.push({
    id: "ev-f3-exp-" + (++state.nextUid),
    kind: "level", icon: "star",
    x: z.rect.x + z.rect.w / 2, y: z.rect.y + z.rect.h,
    text: `${z.expand.label} 증설! (${now})`, sound: "level", fx: "unlock",
  });
  return { ok: true, level: f3.expand[id], cost: z.expand.cost };
}

/** 하루 유지비 (정산서 관리비에 더함, 증설분 포함) */
export function rankFloorDailyUpkeep(state) {
  let total = 0;
  for (const z of RANK_FLOOR_ZONES) if (isRankZoneActive(state, z.id)) total += z.upkeep + rankExpandLevel(state, z.id) * z.expand.upkeep;
  return total;
}

/** 관객이 차는 비율 (대회 중 90%, 평소 저녁 30% · 오후 15% · 오전 5%) */
function crowdShare(state, hour) {
  if (finalsWatching(state)) return 1; // 협곡 결승 단체 관람: 만석
  if (isMatchLive(state)) return 0.9;
  if (isTournamentDay(state)) return 0.35;
  if (hour >= 18 || hour < 2) return 0.3;
  if (hour >= 13) return 0.15;
  return 0.05;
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
    const open = z.id === "esports_arena" ? (zoneTourney ? seats.length : 5) : rankSeatCount(state, z.id);
    const rate = z.hourly * feeMult * (zoneTourney ? TOURNEY_FEE : z.id === "esports_arena" ? F3_ECON.practiceFee : 1);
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
    // 아레나 관객: 관람석 수 × 시간대 비율로 서서히 차고 빠지며 입장료를 낸다
    if (z.id === "esports_arena") {
      const watch = finalsWatching(state); // 협곡 결승 단체 관람 (실제 11월 첫째 토요일 저녁)
      const live = isMatchLive(state) || watch;
      const seatsN = standSeatCount(state);
      const target = Math.min(seatsN, seatsN * crowdShare(state, hour) * (live ? 1 + stallCrowdBonus(state) : 1));
      f3.crowd += (target - f3.crowd) * Math.min(1, gameMin * 0.08);
      earned += f3.crowd * STAND_TICKET * feeMult * (gameMin / 60);
      // 관객 매출: 응원 간식(매점 매출)·우리 팀 굿즈(경기 중, 리그·우승이 높을수록)
      const snack = f3.crowd * (live ? F3_ECON.snackMatch : F3_ECON.snack) * (gameMin / 60);
      const team = state.esports;
      const merch = live && team?.founded
        ? f3.crowd * (F3_ECON.merchBase + (team.tier || 0) * F3_ECON.merchTier + Math.min(4, team.banners || 0) * F3_ECON.merchBanner) * (gameMin / 60) * (1 + stallMerchBonus(state))
        : 0;
      // 아레나 매대: 경기 중에만, 매출은 매점 매출 · 재료비는 원가
      const stallRev = live ? f3.crowd * stallRate(state) * (gameMin / 60) * (watch ? FINALS.arenaStall : 1) : 0;
      const stallWage = live ? activeStalls(state).length * F3_ECON.stallWage * (seatsN / ARENA_STANDS.length) * (gameMin / 60) : 0;
      if (stallWage > 0) {
        state.gold -= stallWage;
        if (state.ledger?.exp) state.ledger.exp.wage = (state.ledger.exp.wage || 0) + stallWage;
        f3.todayStallWage = (f3.todayStallWage || 0) + stallWage;
      }
      if (stallRev > 0) {
        const cogs = stallRev * F3_ECON.stallCogs;
        state.gold += stallRev - cogs;
        state.totalEarned = (state.totalEarned || 0) + stallRev;
        if (state.meta?.stats) state.meta.stats.earned = (state.meta.stats.earned || 0) + stallRev;
        if (state.ledger?.inc) state.ledger.inc.snack = (state.ledger.inc.snack || 0) + stallRev;
        if (state.ledger?.exp) state.ledger.exp.cogs = (state.ledger.exp.cogs || 0) + cogs;
        f3.todayStall = (f3.todayStall || 0) + stallRev;
      }
      if (snack + merch > 0) {
        state.gold += snack + merch;
        state.totalEarned = (state.totalEarned || 0) + snack + merch;
        if (state.meta?.stats) state.meta.stats.earned = (state.meta.stats.earned || 0) + snack + merch;
        if (state.ledger?.inc) {
          state.ledger.inc.snack = (state.ledger.inc.snack || 0) + snack;
          state.ledger.inc.other = (state.ledger.inc.other || 0) + merch;
        }
        f3.todaySnack = (f3.todaySnack || 0) + snack;
        f3.todayMerch = (f3.todayMerch || 0) + merch;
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
    f3.lastSnack = Math.round(f3.todaySnack || 0);
    f3.lastMerch = Math.round(f3.todayMerch || 0);
    f3.lastStall = Math.round(f3.todayStall || 0);
    f3.lastStallWage = Math.round(f3.todayStallWage || 0);
  } else f3.lastEarned = (f3.lastEarned || 0) + today;
  f3.todayEarned = 0;
  f3.todayBy = {};
  f3.todaySnack = 0;
  f3.todayMerch = 0;
  f3.todayStall = 0;
  f3.todayStallWage = 0;
  f3.crowd = 0;
  for (const id of Object.keys(f3.seats || {})) {
    for (const s of f3.seats[id]) { s.left = 0; s.avatar = null; s.wait = 0; }
  }
  return today;
}

/** 지금 관람석에 앉은 관객 수 */
export function standCrowd(state) {
  return Math.min(standSeatCount(state), Math.round(state?.floors?.[3]?.crowd || 0));
}

/** 지금 앉아 있는 3층 손님 수 */
export function rankFloorOccupancy(state, id) {
  const seats = state?.floors?.[3]?.seats?.[id] || [];
  let n = 0;
  for (const s of seats) if (s.left > 0) n += 1;
  return n;
}

// ── 아레나 매대 응원 메뉴 ──────────────────────────────────

export function isStallOn(state, id) {
  return Boolean(state?.floors?.[3]?.stalls?.[id]);
}

/** 해금했고 지금 조건(관람석 증설·팀 창단)도 맞는 매대 */
function activeStalls(state) {
  if (!isRankZoneActive(state, "esports_arena")) return [];
  return ARENA_STALLS.filter((st) => isStallOn(state, st.id)
    && (!st.needExpand || rankExpandLevel(state, "esports_arena") >= st.needExpand)
    && (!st.needTeam || state.esports?.founded));
}

export function stallRate(state) {
  return activeStalls(state).reduce((a, st) => a + st.rate, 0);
}

export function stallCrowdBonus(state) {
  return activeStalls(state).reduce((a, st) => a + (st.crowd || 0), 0);
}

export function stallMerchBonus(state) {
  return activeStalls(state).reduce((a, st) => a + (st.merch || 0), 0);
}

export function canUnlockStall(state, id) {
  const st = ARENA_STALL_BY_ID[id];
  if (!st) return { ok: false, reason: "invalid" };
  if (!isRankZoneBuilt(state, "esports_arena")) return { ok: false, reason: "arena" };
  if (isStallOn(state, id)) return { ok: false, reason: "already" };
  if (st.needExpand && rankExpandLevel(state, "esports_arena") < st.needExpand) return { ok: false, reason: "expand" };
  if (st.needTeam && !state.esports?.founded) return { ok: false, reason: "team" };
  if ((state.gold || 0) < st.cost) return { ok: false, reason: "gold" };
  return { ok: true, cost: st.cost };
}

export function unlockStall(state, id) {
  if (state?.dayPhase === "closing") return { ok: false, reason: "settling" }; // 정산 대기 중 구매 금지 (12-09: 화면 잔고는 고정비 차감 전이라 쓰면 확정 때 폐업)
  const chk = canUnlockStall(state, id);
  if (!chk.ok) return chk;
  { const guard = buyGuard(state, chk.cost); if (guard) return guard; }
  const st = ARENA_STALL_BY_ID[id];
  const f3 = ensureRankFloor(state);
  state.gold -= st.cost;
  recordOutsideCash(state, `아레나 매대 ${st.name}`, -st.cost);
  f3.stalls[id] = true;
  return { ok: true };
}
