// 타이쿤 v3 Phase 2 — 구역별 요금 배율, 수요 탄력성, 일일 프로모션(해피아워·대회 응원전), 심야 영업.
import { BALANCE } from "./tycoon-balance.mjs";
import { freshLedger, recordOutsideCash, buyGuard } from "./tycoon-economy.mjs";
import { ZONES, activeZoneSeats, totalSeatExpansions } from "./tycoon-engine.mjs";
import { hasPerk } from "./tycoon-achievements.mjs";
import { rivalSpawnMult, rivalMatch, RIVAL } from "./tycoon-rival.mjs";

const P = () => BALANCE.pricing;

export const MARKETING_ACTIONS = Object.freeze({
  sns: Object.freeze({
    id: "sns", name: "SNS 홍보", cost: 70, durationDays: 2, cooldownDays: 2,
    spawnBoost: 1.18, crowdBonus: Object.freeze({ univ: 1.3, owl: 1.15 }),
  }),
  coupon: Object.freeze({
    id: "coupon", name: "할인·서비스 쿠폰", cost: 90, durationDays: 1, cooldownDays: 2,
    spawnBoost: 1.28, crowdBonus: Object.freeze({ student: 1.4, univ: 1.25 }),
  }),
  flyer: Object.freeze({
    id: "flyer", name: "동네 전단지", cost: 50, durationDays: 2, cooldownDays: 3,
    spawnBoost: 1.12, crowdBonus: Object.freeze({ worker: 1.3, student: 1.15 }),
  }),
});

export function ensureMarketing(state) {
  const marketing = state.marketing ??= { active: null, cooldownUntil: {} };
  marketing.active ??= null;
  marketing.cooldownUntil ??= {};
  return marketing;
}

function activeMarketing(state) {
  const active = state.marketing?.active;
  if (!active || !(state.day >= active.startDay && state.day < active.untilDay)) return null;
  return Object.hasOwn(MARKETING_ACTIONS, active.id) ? MARKETING_ACTIONS[active.id] : null;
}

/** untilDay와 cooldownUntil은 캠페인 효과가 끝나는 날과 재시작할 수 있는 첫날이다. */
export function launchMarketing(state, actionId) {
  if (state?.dayPhase === "closing") return { ok: false, reason: "settling" }; // 정산 대기 중 구매 금지 (12-09: 화면 잔고는 고정비 차감 전이라 쓰면 확정 때 폐업)
  if (!Object.hasOwn(MARKETING_ACTIONS, actionId)) return { ok: false, reason: "invalid" };
  if (activeMarketing(state)) return { ok: false, reason: "active" };
  if (state.day < (state.marketing?.cooldownUntil?.[actionId] || 0)) return { ok: false, reason: "cooldown" };
  const action = MARKETING_ACTIONS[actionId];
  if (!Number.isFinite(state.gold) || state.gold < action.cost) return { ok: false, reason: "gold" };
  { const guard = buyGuard(state, action.cost); if (guard) return guard; }

  const marketing = ensureMarketing(state);
  const untilDay = state.day + action.durationDays;
  const cooldownUntil = untilDay + action.cooldownDays;
  marketing.active = { id: actionId, startDay: state.day, untilDay };
  marketing.cooldownUntil[actionId] = cooldownUntil;
  state.ledger ??= freshLedger();
  state.gold -= action.cost;
  recordOutsideCash(state, action.name, -action.cost);
  return { ok: true, cost: action.cost, untilDay, cooldownUntil };
}

export function marketingEffects(state) {
  const action = activeMarketing(state);
  return {
    spawnMult: action?.spawnBoost ?? 1,
    crowdMult: { student: 1, univ: 1, owl: 1, worker: 1, ...action?.crowdBonus },
  };
}

export function freshPricing() {
  return {
    mult: { starter: 1, solo: 1, couple: 1, guild: 1, island: 1, vip: 1 },
    promo: null,       // { kind: "happy", hour, day } | { kind: "tournament", day }
    night: false,      // 오늘 심야 영업 (라이선스 필요)
    nightPass: false,  // 심야 정액권
  };
}

export function freshLicenses() {
  return { night: false, backupLine: false };
}

export const featureUnlocked = (state, key) => (state.level || 1) >= BALANCE.unlockLevel[key];

const round1 = (v) => Math.round(v * 10) / 10;

export function setZonePrice(state, zoneId, mult) {
  if (!featureUnlocked(state, "pricing")) return { ok: false, reason: "level" };
  if (!ZONES.some((z) => z.id === zoneId)) return { ok: false };
  const v = round1(Math.max(P().multMin, Math.min(P().multMax, mult)));
  state.pricing.mult[zoneId] = v;
  return { ok: true, mult: v };
}

/** 하루 1회 프로모션 예약. 해피아워는 아직 지나지 않은 시각만 */
export function setPromo(state, kind, hour = null) {
  if (!featureUnlocked(state, "pricing")) return { ok: false, reason: "level" };
  if (state.pricing.promo?.day === state.day) return { ok: false, reason: "today" };
  if (kind === "happy") {
    const h = Math.round(Number(hour));
    if (!(h >= 10 && h <= 22) || h * 60 <= state.minutes) return { ok: false, reason: "hour" };
    state.pricing.promo = { kind, hour: h, day: state.day };
  } else if (kind === "tournament") {
    state.pricing.promo = { kind, day: state.day };
  } else return { ok: false };
  return { ok: true };
}

export function isHappyHour(state) {
  const p = state.pricing?.promo;
  return Boolean(p && p.kind === "happy" && p.day === state.day && Math.floor(state.minutes / 60) === p.hour);
}

export function isNight(state) {
  return state.minutes >= 24 * 60;
}

export function dayEndMinutes(state) {
  return state.pricing?.night && state.licenses?.night ? BALANCE.night.endMinutes : 24 * 60;
}

export function buyNightLicense(state) {
  if (state?.dayPhase === "closing") return { ok: false, reason: "settling" }; // 정산 대기 중 구매 금지 (12-09: 화면 잔고는 고정비 차감 전이라 쓰면 확정 때 폐업)
  if (!featureUnlocked(state, "night")) return { ok: false, reason: "level" };
  if (state.licenses.night) return { ok: false, reason: "already" };
  if (state.gold < BALANCE.night.license) return { ok: false, reason: "gold" };
  { const guard = buyGuard(state, BALANCE.night.license); if (guard) return guard; }
  state.gold -= BALANCE.night.license;
  recordOutsideCash(state, "심야 영업 허가", -BALANCE.night.license);
  state.licenses.night = true;
  return { ok: true };
}

export function setNightOps(state, on, pass = state.pricing.nightPass) {
  if (on && !state.licenses.night) return { ok: false, reason: "license" };
  if (isNight(state)) return { ok: false, reason: "running" };
  state.pricing.night = Boolean(on);
  state.pricing.nightPass = Boolean(on && pass);
  return { ok: true };
}

/** 구역 수요 배율: (1 / 요금배율)^탄력성 */
export function zoneDemand(state, zoneId) {
  const m = state.pricing?.mult?.[zoneId] || 1;
  const e = P().elasticity[zoneId] ?? 1;
  return Math.pow(1 / m, e);
}

/** 손님 유입 속도 배율 (스폰 간격을 이 값으로 나눈다) */
export function spawnRateMult(state, unlockedZoneIds, extra = 1) {
  let wSum = 0, seats = 0;
  for (const z of ZONES) {
    if (!unlockedZoneIds.includes(z.id)) continue;
    const n = activeZoneSeats(state, z).length;
    wSum += zoneDemand(state, z.id) * n;
    seats += n;
  }
  let mult = seats ? wSum / seats : 1;
  // 좌석 증설: 매장이 커 보이고 빈자리가 많아 손님이 더 들른다
  mult *= 1 + BALANCE.seatExpansion.spawnPerStep * totalSeatExpansions(state);
  if (isHappyHour(state)) mult *= P().happy.spawnMult;
  if (isNight(state)) {
    const n = BALANCE.night;
    mult *= n.spawnMult * (state.pricing.nightPass ? n.passSpawnMult : 1) * (hasPerk(state, "nightowl") ? n.nightowlMult : 1);
  }
  // v4: 경쟁점 점유율, 플레이 방식 특성
  mult *= rivalSpawnMult(state);
  if (state.minutes >= 18 * 60) {
    const neonCount = (state.placedFurniture || []).filter((f) => f.itemId === "neon_sign").length;
    if (neonCount > 0) mult *= 1 + Math.min(0.2, neonCount * 0.1);
  }
  if (hasPerk(state, "premium")) mult *= BALANCE.builds.premium.spawn;
  if (hasPerk(state, "turnover")) mult *= BALANCE.builds.turnover.spawn;
  if (state.ads?.buffs?.guestBoostDay === state.day) mult *= 1.2;
  mult *= marketingEffects(state).spawnMult;
  return mult * extra;
}

/** 손님 입장 시점에 정해지는 요금 조건 */
export function arrivalTerms(state) {
  return {
    happy: isHappyHour(state),
    night: isNight(state),
    pass: isNight(state) && Boolean(state.pricing?.nightPass),
  };
}

/** 시간당 요금 배율 (구역 배율 × 프로모션 × 정액권) */
export function feeMult(state, zoneId, c = {}) {
  let m = state.pricing?.mult?.[zoneId] || 1;
  if (c.happy) m *= P().happy.feeMult;
  const p = state.pricing?.promo;
  if (p?.kind === "tournament" && p.day === state.day && P().tournament.zones.includes(zoneId)) m *= P().tournament.feeMult;
  if (c.pass) m *= BALANCE.night.passFeeMult;
  if (hasPerk(state, "ramenhouse")) m *= BALANCE.builds.ramenhouse.fee;
  if (hasPerk(state, "premium")) m *= BALANCE.builds.premium.fee;
  if (rivalMatch(state, "price")) m *= RIVAL.priceWar.matchFee; // 맞불 할인 중
  return m;
}
