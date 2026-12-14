// 타이쿤 v3 Phase 2 — 구역 소음 전파와 만족도 패널티.
//   느끼는 소음(z) = Σ(o≠z) 방출(o) × 점유율(o) × 감쇠(d) × (1 − 흡수(o→z))
//   감쇠(d) = max(0, 1 − d / falloffPx), d = 두 구역 사각형 사이 최단거리
//   흡수(o→z) = min(cap, 두 구역 중심을 잇는 선분과 겹치는 파티션들의 흡수 합)
import { BALANCE } from "./tycoon-balance.mjs";
import { ZONES, TILE, FURNITURE_CATALOG, getSeatDef, activeZoneSeats } from "./tycoon-engine.mjs";
import { hasPerk } from "./tycoon-achievements.mjs";
import { noiseSensitivity, zoneEmitMult, bumpSat } from "./tycoon-market.mjs";
import { floorEmitMult } from "./tycoon-interior.mjs";
import { furnitureFootprint } from "./tycoon-pathfind.mjs";
import { josa } from "./tycoon-ko.mjs";

const N = () => BALANCE.noise;
let furnitureById = null;
function getFurnitureDef(itemId) {
  if (!furnitureById) {
    furnitureById = new Map();
    for (const x of FURNITURE_CATALOG) furnitureById.set(x.id, x);
  }
  return furnitureById.get(itemId);
}
const PARTITION_ZONES_CACHE = new WeakMap();

export const NOISE_ESCALATION = Object.freeze({ warningMinutes: 20, complaintMinutes: 60, complaintSat: -4 });

export function rectDistance(a, b) {
  const dx = Math.max(0, a.x - (b.x + b.w), b.x - (a.x + a.w));
  const dy = Math.max(0, a.y - (b.y + b.h), b.y - (a.y + a.h));
  return Math.hypot(dx, dy);
}

const center = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });

/** 선분 p0→p1 이 사각형과 만나는지 (Liang–Barsky) */
export function segmentHitsRect(p0, p1, r) {
  let t0 = 0, t1 = 1;
  const dx = p1.x - p0.x, dy = p1.y - p0.y;
  const clip = (p, q) => {
    if (p === 0) return q >= 0;
    const t = q / p;
    if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
    else { if (t < t0) return false; if (t < t1) t1 = t; }
    return true;
  };
  return clip(-dx, p0.x - r.x) && clip(dx, r.x + r.w - p0.x) && clip(-dy, p0.y - r.y) && clip(dy, r.y + r.h - p0.y) && t0 <= t1;
}

function furnitureRect(f) {
  const def = getFurnitureDef(f.itemId);
  const { w, h } = furnitureFootprint(def, f.rot);
  return { x: f.tx * TILE, y: f.ty * TILE, w: w * TILE, h: h * TILE, def };
}

export function zoneContaining(px, py) {
  return ZONES.find((z) => px >= z.rect.x && px < z.rect.x + z.rect.w && py >= z.rect.y && py < z.rect.y + z.rect.h)?.id || null;
}

/** 파티션이 놓인 구역 (알바 동선 우회 판정용) */
export function zonesWithPartitions(state) {
  const list = state?.placedFurniture || [];
  let sig = "";
  for (let i = 0; i < list.length; i++) {
    const f = list[i];
    const def = getFurnitureDef(f.itemId);
    if (def?.absorb) sig += `${f.itemId}:${f.tx},${f.ty},${f.rot || 0};`;
  }
  const cached = state && typeof state === "object" ? PARTITION_ZONES_CACHE.get(state) : null;
  if (cached && cached.sig === sig) return cached.set;
  const set = new Set();
  if (sig) {
    for (let i = 0; i < list.length; i++) {
      const r = furnitureRect(list[i]);
      if (!r.def?.absorb) continue;
      for (const z of ZONES) {
        if (rectDistance(r, z.rect) === 0) set.add(z.id);
      }
    }
  }
  if (state && typeof state === "object") PARTITION_ZONES_CACHE.set(state, { sig, set });
  return set;
}

const ZONE_SHORT = { starter: "스타터", guild: "길드", couple: "커플존", solo: "1인 부스", island: "아일랜드", vip: "VIP" };

/**
 * 파티션을 (tx, ty, rot)에 놓으면 어느 구역 사이의 소음 길목을 막는지. 꾸미기 모드 안내용.
 * 소음은 두 구역 중심을 잇는 선분 위에 있는 파티션만 흡수한다. 시끄러운 쪽이 있는 짝만, 막는 양이 큰 순서.
 * → [{ from, to, label, absorb }]  (흡수 가구가 아니거나 길목이 아니면 빈 배열)
 */
/**
 * 지금 열린 구역 사이의 소음 길목 선분 (두 구역 중심을 잇는 선). 꾸미기 모드에서 파티션 놓을 자리를 보여 줄 때 쓴다.
 * → [{ from(시끄러운 쪽), to(조용한 쪽), label, weight, a:{x,y}, b:{x,y} }]  weight 큰 순
 */
export function noisePathSegments(state) {
  const cfg = N();
  const unlocked = ZONES.filter((z) => (state?.unlockedZones || ["starter"]).includes(z.id));
  const out = [];
  for (let i = 0; i < unlocked.length; i++) {
    for (let j = i + 1; j < unlocked.length; j++) {
      const a = unlocked[i], b = unlocked[j];
      const ea = cfg.emit[a.id] || 0, eb = cfg.emit[b.id] || 0;
      if (!ea && !eb) continue;
      const fall = Math.max(0, 1 - rectDistance(a.rect, b.rect) / cfg.falloffPx);
      if (!fall) continue;
      // 조용한 쪽(허용치가 낮은 쪽)을 "지키는" 구역으로 보여 준다
      const [quiet, loud] = (cfg.tol[a.id] || 3) <= (cfg.tol[b.id] || 3) ? [a, b] : [b, a];
      out.push({
        from: loud.id, to: quiet.id,
        label: `${josa(ZONE_SHORT[quiet.id] || quiet.id, "와/과")} ${ZONE_SHORT[loud.id] || loud.id} 사이`,
        weight: Math.max(ea, eb) * fall,
        a: center(a.rect), b: center(b.rect),
      });
    }
  }
  return out.sort((x, y) => y.weight - x.weight);
}

export function partitionPaths(state, itemId, tx, ty, rot = 0) {
  const def = getFurnitureDef(itemId);
  if (!def?.absorb) return [];
  const { w, h } = furnitureFootprint(def, rot);
  const r = { x: tx * TILE, y: ty * TILE, w: w * TILE, h: h * TILE };
  return noisePathSegments(state)
    .filter((seg) => segmentHitsRect(seg.a, seg.b, r))
    .map(({ from, to, label, weight }) => ({ from, to, label, weight, absorb: def.absorb }));
}

/** 구역의 소음 성질 (해금 전 카드에도 보여 준다) → { emit, tol } */
export function zoneNoiseProfile(zoneId) {
  const cfg = N();
  return { emit: cfg.emit[zoneId] || 0, tol: cfg.tol[zoneId] || 3 };
}

/** 구역별 착석 손님 목록 */
function seatedByZone(state) {
  const out = {};
  for (const c of state.customers || []) {
    if (c.state !== "sitting") continue;
    const zid = getSeatDef(c.seatId)?.zoneId;
    if (zid) (out[zid] || (out[zid] = [])).push(c);
  }
  return out;
}

/**
 * 구역별 소음 상태. { [zoneId]: { emit, felt, tol, excess, sources: [{from, amount}] } }
 * 해금된 구역만 계산한다.
 */
export function computeNoise(state) {
  const cfg = N();
  const unlocked = ZONES.filter((z) => (state.unlockedZones || ["starter"]).includes(z.id));
  const seated = seatedByZone(state);
  const furniture = (state.placedFurniture || []).map(furnitureRect);
  const partitions = furniture.filter((f) => f.def?.absorb);
  const panels = furniture.filter((f) => f.def?.id === "sound_panel");
  const whiteNoise = furniture.filter((f) => f.def?.id === "white_noise");
  const quiet = hasPerk(state, "quiet") ? cfg.quietPerkMult : 1;
  const tournament = state.pricing?.promo?.kind === "tournament" && state.pricing.promo.day === state.day;

  const emit = {};
  for (const z of unlocked) {
    let base = cfg.emit[z.id] || 0;
    for (const p of panels) {
      if (rectDistance(p, z.rect) <= cfg.panelRadiusPx) { base = Math.max(0, base - cfg.panelEmitCut); break; }
    }
    const here = seated[z.id] || [];
    const n = here.length;
    // 보이스챗 게임(AOS·FPS) 손님이 많으면 더 시끄럽고, 스터디·싱글 게임 손님이 많으면 조용하다
    let e = base * (n / activeZoneSeats(state, z).length) * zoneEmitMult(here) * floorEmitMult(state, z.id);
    if (z.id === "guild" && n >= cfg.crowdMin) e *= cfg.crowdMult;
    if (tournament && BALANCE.pricing.tournament.zones.includes(z.id)) e *= BALANCE.pricing.tournament.noiseMult;
    emit[z.id] = e * quiet;
  }

  const out = {};
  for (const z of unlocked) {
    let tol = cfg.tol[z.id] || 3;
    if (whiteNoise.some((w) => rectDistance(w, z.rect) === 0)) tol += cfg.whiteNoiseTol;
    let felt = 0;
    const sources = [];
    for (const o of unlocked) {
      if (o.id === z.id || !emit[o.id]) continue;
      const d = rectDistance(o.rect, z.rect);
      const fall = Math.max(0, 1 - d / cfg.falloffPx);
      if (!fall) continue;
      const a = center(o.rect), b = center(z.rect);
      let absorb = 0;
      for (const p of partitions) if (segmentHitsRect(a, b, p)) absorb += p.def.absorb;
      const amount = emit[o.id] * fall * (1 - Math.min(cfg.absorbCap, absorb));
      if (amount > 0.01) sources.push({ from: o.id, amount: Math.round(amount * 100) / 100 });
      felt += amount;
    }
    out[z.id] = { emit: emit[z.id], felt, tol, excess: Math.max(0, felt - tol), sources };
  }
  return out;
}

/** stepSimulation 에서 호출: 소음 초과 구역 손님 만족도 감소 + 불만 집계 */
export function applyNoise(state, gameMin, clampSat) {
  const noise = computeNoise(state);
  const cfg = N();
  const premium = hasPerk(state, "premium") ? BALANCE.builds.premium.noiseSens : 1;
  for (const c of state.customers || []) {
    if (c.state !== "sitting") continue;
    const z = ZONES.find((zz) => zz.id === getSeatDef(c.seatId)?.zoneId);
    const n = z && noise[z.id];
    if (!n || n.excess <= 0) continue;
    const sens = noiseSensitivity(c) * premium;
    bumpSat(state, c, "noise", -n.excess * cfg.satPerHourPerExcess * sens * (gameMin / 60));
    if (!c.noiseHit && n.excess >= cfg.complaintExcess) {
      c.noiseHit = true;
      state.ledger.noiseComplaints += 1;
      state.ledger.noiseByZone[z.id] = (state.ledger.noiseByZone[z.id] || 0) + 1;
    }
  }
  return noise;
}

/**
 * 소음 틱마다 한 번 호출한다. computeNoise 결과를 넘겨서 재계산을 피할 수 있다.
 * targets는 2단계에 새로 들어선 구역과 소음 발원 구역에 앉아 있는 손님이다.
 * apply가 true면 새 민원의 만족도 변동을 이 호출에서 한 번 적용한다.
 */
export function noiseEscalation(state, { gameMin = 1, noise = computeNoise(state), apply = false } = {}) {
  const day = state.day || 1;
  const previous = state.noiseEscalation?.day === day ? state.noiseEscalation.zones : {};
  const minutes = Number.isFinite(gameMin) && gameMin > 0 ? gameMin : 0;
  const zones = {};
  const affectedZones = new Set();
  let warningLevel = 0;
  for (const [zoneId, reading] of Object.entries(noise)) {
    const old = previous?.[zoneId];
    const excessMinutes = reading.excess > 0 ? (old?.excessMinutes || 0) + minutes : 0;
    const level = excessMinutes >= NOISE_ESCALATION.complaintMinutes ? 2
      : excessMinutes >= NOISE_ESCALATION.warningMinutes ? 1 : 0;
    zones[zoneId] = { excessMinutes, warningLevel: level };
    warningLevel = Math.max(warningLevel, level);
    if (level === 2 && old?.warningLevel !== 2) {
      affectedZones.add(zoneId);
      for (const source of reading.sources || []) affectedZones.add(source.from);
    }
  }
  state.noiseEscalation = { day, zones };
  const targets = [];
  for (const customer of state.customers || []) {
    if (customer.state !== "sitting") continue;
    const zoneId = getSeatDef(customer.seatId)?.zoneId;
    if (!affectedZones.has(zoneId)) continue;
    const delta = NOISE_ESCALATION.complaintSat;
    targets.push({ customerId: customer.id, zoneId, delta });
    if (apply) bumpSat(state, customer, "noiseComplaint", delta);
  }
  return { warningLevel, zones, targets };
}
