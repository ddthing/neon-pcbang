#!/usr/bin/env node
// 타이쿤 v3 헤드리스 밸런스 시뮬레이터.
//   node scripts/sim-balance.mjs [policy=all] [days=7] [seed=7]
// policy: perfect | average | idle | overhire | all
// 출력: 일별 손익. tests/tycoon-balance.test.mjs 가 같은 runPolicy 로 합격선을 검사한다.
import {
  createCleanState, stepSimulation, resolveSeatAction, completeDay, claimQuest,
  unlockZone, hireOrUpgradeStaff, placeFurniture, ZONES, STAFF_TYPES,
  resolveCounterCheckout, restoreBlackout, upgradeZonePcs, pcUpgradeCost,
  seatExpansionInfo, expandZoneSeats, RECIPES, serviceZonePcs, zoneServiceCost, maxGuests,
} from "../public/tycoon-engine.mjs";
import { EVENT_DEFS, chooseEvent } from "../public/tycoon-events.mjs";
import { RANK_FLOOR_ZONES, canBuildRankZone, buildRankZone, canExpandRankZone, expandRankZone } from "../public/tycoon-rank-floor.mjs";
import { rivalInfo, canStartCampaign, startCampaign, campaignCost } from "../public/tycoon-rival.mjs";
import { unlockPerk, equipPerk, hasPerk } from "../public/tycoon-achievements.mjs";
import { listQuests } from "../public/tycoon-quests.mjs";
import { takeLoan, canTakeLoan } from "../public/tycoon-economy.mjs";
import { wearRatio } from "../public/tycoon-scaling.mjs";
import { pathToFileURL } from "node:url";

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// handle: 주문·수리를 처리할 확률 (못 본 건 손님이 떠나면 사라짐) · delay: 반응 시간(실초)
// cleanDelay: 빈 자리를 치우기까지 걸리는 시간 (null = 안 치움)
const POLICIES = {
  // 모든 니즈를 2초 안에 직접 처리, PERFECT 조리, 여유 자금으로 다음 구역 확장
  perfect: { handle: 1, delay: 2, cleanDelay: 2, quality: "perfect", expand: true },
  // 주문·수리는 절반만 6초 뒤에, 청소는 10초 뒤에. GOOD 조리, 확장은 보수적
  average: { handle: 0.5, delay: 6, cleanDelay: 10, quality: "good", expand: true, buffer: 600 },
  // 아무것도 하지 않음
  idle: { handle: 0, delay: 0, cleanDelay: null, quality: "good", expand: false },
  // 완벽 플레이 + 돈이 생기는 대로 알바 4종 고용
  overhire: { handle: 1, delay: 2, cleanDelay: 2, quality: "perfect", expand: false, hireAll: true },
};

/** 현실적 플레이(초보자): 75% 대응·5초 반응·6초 청소·GOOD 조리, 초반 알바/레시피 투자 */
export function runRealistic({ days = 7, seed = 7, dt = 0.1 } = {}) {
  const origRandom = Math.random;
  Math.random = mulberry32(seed);
  try {
    const s = createCleanState();
    const rows = [];
    let now = 0;
    const seen = new Map();
    for (let d = 0; d < days; d++) {
      let res;
      do {
        now += dt * 1000;
        res = stepSimulation(s, dt, now);
        const t = now / 1000;
        for (const [id, ss] of Object.entries(s.seatStates)) {
          const kind = ss.need || (ss.dirty && !ss.occupantId ? "clean" : null);
          if (!kind) continue;
          const key = `${id}:${kind}:${ss.occupantId || "-"}`;
          const isClean = kind === "clean";
          if (!seen.has(key)) seen.set(key, { t, act: isClean || Math.random() < 0.75 });
          const e = seen.get(key);
          if (e.act && t - e.t >= (isClean ? 6 : 5)) {
            resolveSeatAction(s, id, { byStaff: false, now, cookQuality: "good" });
            seen.delete(key);
          }
        }
        if (s.counterQueue?.length > 0) resolveCounterCheckout(s, { byStaff: false });
        if (s.blackout) restoreBlackout(s);
        for (const q of listQuests(s)) if (q.ready) claimQuest(s, q.id);
        s.events.length = 0;
      } while (!res.endOfDay);

      const out = completeDay(s);
      if (!s.staffHired.cat_server && s.gold >= 500) hireOrUpgradeStaff(s, "cat_server");
      const next = ZONES.find((z) => !s.unlockedZones.includes(z.id));
      if (next && s.gold >= next.cost + 450) unlockZone(s, next.id);
      const sm = out.summary;
      rows.push({
        day: sm.day, guests: sm.guests, lost: sm.lost, sat: sm.avgSat,
        inc: Math.round(sm.incTotal), exp: Math.round(sm.expTotal), rent: sm.exp.rent, net: Math.round(sm.net),
        gold: s.gold, zones: s.unlockedZones.length, lv: s.level,
      });
      s.events.length = 0;
      if (out.closure) { rows.push({ day: "폐업", gold: s.gold }); break; }
    }
    return { rows, state: s };
  } finally {
    Math.random = origRandom;
  }
}

export function runPolicy(name, { days = 7, seed = 7, dt = 0.1, loan = false } = {}) {
  const p = POLICIES[name];
  const origRandom = Math.random;
  Math.random = mulberry32(seed);
  try {
    const s = createCleanState();
    const rows = [];
    let now = 0;
    const seen = new Map(); // seatId:need -> { t, act }
    for (let d = 0; d < days; d++) {
      let res;
      do {
        now += dt * 1000;
        res = stepSimulation(s, dt, now);
        const t = now / 1000;
        for (const [id, ss] of Object.entries(s.seatStates)) {
          const kind = ss.need || (ss.dirty && !ss.occupantId ? "clean" : null);
          if (!kind) continue;
          const key = `${id}:${kind}:${ss.occupantId || "-"}`;
          const isClean = kind === "clean";
          if (!seen.has(key)) seen.set(key, { t, act: isClean ? p.cleanDelay != null : Math.random() < p.handle });
          const e = seen.get(key);
          if (e.act && t - e.t >= (isClean ? p.cleanDelay : p.delay)) {
            resolveSeatAction(s, id, { byStaff: false, now, cookQuality: p.quality });
            seen.delete(key);
          }
        }
        if (p.handle > 0) {
          if (s.counterQueue?.length > 0) resolveCounterCheckout(s, { byStaff: false });
          if (s.blackout) restoreBlackout(s);
        }
        for (const q of listQuests(s)) if (q.ready) claimQuest(s, q.id);
        if (p.hireAll) for (const st of STAFF_TYPES) if (!s.staffHired[st.id] && s.gold >= st.baseCost) hireOrUpgradeStaff(s, st.id);
        s.events.length = 0;
      } while (!res.endOfDay);

      if (p.expand) {
        const next = ZONES.find((z) => !s.unlockedZones.includes(z.id));
        if (next && s.gold >= next.cost + (p.buffer || 300)) unlockZone(s, next.id);
      }
      const out = completeDay(s);
      const sm = out.summary;
      rows.push({
        day: sm.day, guests: sm.guests, lost: sm.lost, sat: sm.avgSat,
        inc: Math.round(sm.incTotal), exp: Math.round(sm.expTotal), rent: sm.exp.rent, net: Math.round(sm.net),
        gold: s.gold, zones: s.unlockedZones.length, lv: s.level,
      });
      if (loan && canTakeLoan(s)) takeLoan(s);
      s.events.length = 0;
      if (out.closure) { rows.push({ day: "폐업", gold: s.gold }); break; }
    }
    return { rows, state: s };
  } finally {
    Math.random = origRandom;
  }
}

/**
 * 장기 시뮬레이션 (v4 경쟁점·유행·PC 업그레이드 곡선 확인용).
 * play: "full" = 완벽 처리 + 확장 + PC 업그레이드 + 가격 전쟁 맞불 / "half" = 절반만 처리 + 보수적 투자 + 버티기
 *       "mid" = 보통 플레이 (75% 처리·5초 반응 + 알바 고용) — 실제 테스터 손놀림에 가깝다
 * 반환 rows: 날짜별 잔고·구역·평균 PC 등급·경쟁점 상태·점유율·우위 일수
 */
export function runLong({ days = 40, seed = 7, play = "full", district = "home", perk = null, dt = 0.1, expandSeats = false, rankZones = false, rankAt = null, pcCap = 3, init = null, hire = true, afterDay = null } = {}) {
  const full = play === "full";
  const mid = play === "mid"; // 보통 플레이: 75% 대응·5초 반응 (뮤즈 실측에 가까운 손놀림)
  const origRandom = Math.random;
  Math.random = mulberry32(seed);
  try {
    const s = createCleanState({ district });
    if (perk) { s.meta.perks.points += 1; unlockPerk(s, perk); equipPerk(s, perk); } // 운영 방식 특성 비교용
    if (init) init(s); // 시나리오 시작 조건 (축 14-2: 시작 골드·규칙)
    const rows = [];
    let now = 0;
    const seen = new Map();
    for (let d = 0; d < days; d++) {
      let res;
      do {
        now += dt * 1000;
        res = stepSimulation(s, dt, now);
        const t = now / 1000;
        for (const [id, ss] of Object.entries(s.seatStates)) {
          const kind = ss.need || (ss.dirty && !ss.occupantId ? "clean" : null);
          if (!kind) continue;
          const key = `${id}:${kind}:${ss.occupantId || "-"}`;
          if (!seen.has(key)) seen.set(key, { t, act: kind === "clean" || full || Math.random() < (mid ? 0.75 : 0.5) });
          const e = seen.get(key);
          if (e.act && t - e.t >= (full ? 2 : mid ? 5 : 6)) { resolveSeatAction(s, id, { byStaff: false, now, cookQuality: full ? "perfect" : "good" }); seen.delete(key); }
        }
        if (s.counterQueue?.length > 0) resolveCounterCheckout(s, { byStaff: false });
        if (s.blackout) restoreBlackout(s);
        if (s.event?.status === "prompt") {
          const def = EVENT_DEFS[s.event.id];
          const pick = s.event.id === "rival_pricewar" ? (full ? "match" : "hold") : def?.fallback;
          if (pick) chooseEvent(s, pick);
        }
        for (const q of listQuests(s)) if (q.ready) claimQuest(s, q.id);
        s.events.length = 0;
      } while (!res.endOfDay);

      const evId = s.event?.day === s.day && s.event.status !== "scheduled" ? s.event.id : null;
      const dayRank = s.meta?.shopRank?.id;
      const out = completeDay(s);
      // 정산 뒤(다음 날 오픈 준비 시간) 투자: 다음 구역 확장 → 좌석이 많은 구역부터 PC 업그레이드
      const buffer = full ? 400 : mid ? 600 : 900;
      const next = ZONES.find((z) => !s.unlockedZones.includes(z.id));
      if (next && s.gold >= next.cost + buffer) unlockZone(s, next.id);
      // 보통 플레이는 손이 모자라니 돈이 모이면 알바를 한 명씩 들인다 (실제 테스터처럼)
      if (mid && hire) for (const st of STAFF_TYPES) if (!s.staffHired[st.id] && s.gold >= st.baseCost + buffer) { hireOrUpgradeStaff(s, st.id); break; }
      const open = ZONES.filter((z) => s.unlockedZones.includes(z.id)).sort((a, b) => b.seats.length - a.seats.length);
      for (const z of open) {
        const tier = s.zonePcTier[z.id] || 1;
        if (tier < Math.min(3, pcCap) && s.gold >= pcUpgradeCost(z, tier) + buffer) upgradeZonePcs(s, z.id); // pcCap: PC를 안 올리는 플레이(뮤즈 검수 가게)
      }
      // 장비 정비(장기 스케일링): 많이 낡은 구역부터 (완벽: 노후 50% / 절반: 80%)
      for (const z of open) {
        if (wearRatio(s, z.id) >= (full ? 0.5 : 0.8) && s.gold >= zoneServiceCost(s, z.id) + buffer) serviceZonePcs(s, z.id);
      }
      // 좌석 증설 (옵션): 구역을 다 연 뒤, 싼 것부터 하루 1번
      if (expandSeats && !next) {
        const offers = open.map((z) => ({ z, info: seatExpansionInfo(s, z.id) })).filter((o) => o.info && !o.info.maxed).sort((a, b) => a.info.cost - b.info.cost);
        if (offers[0] && s.gold >= offers[0].info.cost + buffer) expandZoneSeats(s, offers[0].z.id);
      }
      // 측정용: 단골 조건을 못 채우는 시뮬이라 정해진 날에 등급을 강제로 올린다 (rankAt: { landmark: 40, national: 60 })
      if (rankAt) {
        for (const [id, d] of Object.entries(rankAt)) {
          if (s.day >= d && !s.meta.shopRank.reached?.[id]) s.meta.shopRank = { id, reached: { ...s.meta.shopRank.reached, [id]: s.day } };
        }
      }
      // 3층 등급 전용층 (옵션): 등급이 되면 스튜디오·아레나 짓기
      if (rankZones && !next) {
        for (const z of RANK_FLOOR_ZONES) if (canBuildRankZone(s, z.id).ok && s.gold >= z.cost + buffer) buildRankZone(s, z.id);
        // 증설 (방송 부스 · 관람석): 여유가 있을 때 하루 한 칸씩
        for (const z of RANK_FLOOR_ZONES) if (canExpandRankZone(s, z.id).ok && s.gold >= z.expand.cost + buffer) { expandRankZone(s, z.id); break; }
      }
      // 남는 골드로 경쟁점 상대 홍보 캠페인 (완벽: 여유 1,500G 이상 / 절반: 4,000G 이상일 때만)
      if (canStartCampaign(s).ok && s.gold >= campaignCost(s) + (full ? 1500 : 4000)) startCampaign(s);
      const info = rivalInfo(s);
      const seats = open.reduce((a, z) => a + z.seats.length, 0) || 1;
      rows.push({
        day: out.summary.day, net: Math.round(out.summary.net), gold: s.gold, zones: s.unlockedZones.length,
        tier: Number((open.reduce((a, z) => a + (s.zonePcTier[z.id] || 1) * z.seats.length, 0) / seats).toFixed(2)),
        rival: info ? `${info.status}${info.level ? "#" + info.level : ""}` : "-",
        share: info?.status === "open" ? Math.round(info.share * 100) : null,
        pressure: info?.status === "open" ? info.pressure : null, beaten: info?.defeated || 0,
        rank: s.meta?.shopRank?.id, dayRank, ev: evId,
        guests: out.summary.guests, lost: out.summary.lost, rent: out.summary.exp.rent,
        refund: Math.round(out.summary.repairRefundGold || 0), fullTurned: out.summary.fullTurned || 0,
        cap: maxGuests(s), seats, inc: out.summary.inc, exp: out.summary.exp,
        f3: s.floors?.[3]?.lastEarned ?? null,
        sat7: (() => { const h = (s.econ?.history || []).slice(-7).filter((x) => x.sat != null); return h.length ? Math.round(h.reduce((a, x) => a + x.sat, 0) / h.length) : null; })(),
      });
      s.events.length = 0;
      if (afterDay) afterDay(s, rows[rows.length - 1], out); // 시나리오 판정·사금융 같은 측정용 훅
      if (out.closure) { rows.push({ day: "폐업", gold: s.gold }); break; }
    }
    return { rows, state: s };
  } finally {
    Math.random = origRandom;
  }
}

/** 장기 결과 요약: 경쟁점 n호점 오픈일·폐업일, 최종 잔고 */
export function summarizeLong(rows) {
  const out = { finalGold: rows.at(-1)?.gold, beaten: rows.at(-1)?.beaten || 0, closedStore: rows.some((r) => r.day === "폐업"), rivals: [] };
  let prev = "";
  for (const r of rows) {
    if (typeof r.rival !== "string") continue;
    const [status, lv] = r.rival.split("#");
    if (status === "open" && !prev.startsWith("open")) out.rivals.push({ level: Number(lv), openDay: r.day, closeDay: null, minShare: r.share });
    const cur = out.rivals.at(-1);
    if (cur && status === "open") cur.minShare = Math.min(cur.minShare ?? 100, r.share ?? 100);
    if (cur && status === "closed" && prev.startsWith("open")) cur.closeDay = r.day;
    prev = r.rival;
  }
  return out;
}

/** 파티션 배치 위치: 1인 부스↔길드, 1인 부스↔아일랜드 사이 통로 (구역 중심선 위) */
export const PARTITION_SPOTS = [[13, 14], [12, 14], [13, 9]];

/**
 * 소음 시나리오: 스타터+1인 부스+길드+아일랜드를 연 상태에서 완벽 플레이 N일.
 * withPartitions 면 방음 파티션 3개를 깔고 시작 (유지비·동선 페널티 포함).
 */
export function runNoiseScenario({ withPartitions, days = 5, seed = 7, dt = 0.1 } = {}) {
  const origRandom = Math.random;
  Math.random = mulberry32(seed);
  try {
    const s = createCleanState();
    s.level = 20;
    s.day = 10;
    s.econ.openDay = null;
    s.unlockedZones = ["starter", "solo", "guild", "island"];
    // 후반 매장답게 PC 를 올려 둔다 (Lv.1 그대로면 v4 의 고사양 게임 손님이 전부 돌아가 소음 비교가 왜곡된다)
    for (const z of s.unlockedZones) s.zonePcTier[z] = 2;
    s.zonePcTier.solo = 3;
    s.gold = 50_000;
    s.rival.disabled = true; // 경쟁점 변수를 빼고 소음만 비교
    // 가게 등급 승급 날이 두 경우에서 달라지면 손님 유입이 갈린다 → 승급이 더 없는 등급으로 고정 (전국구는 영업 80일 필요)
    s.meta.shopRank = { id: "landmark", reached: { landmark: s.day } };
    // 메뉴 숙련도 단계가 오르는 날도 두 경우에서 갈리지 않게 모두 최고 단계로 고정
    s.meta.menuMastery = Object.fromEntries(RECIPES.map((r) => [r.id, 1e6]));
    for (let i = 0; i < 3; i++) hireOrUpgradeStaff(s, "dog_manager"); // 바쁜 후반 매장 (동시 손님 +3)
    if (withPartitions) {
      for (const [tx, ty] of PARTITION_SPOTS) {
        const r = placeFurniture(s, "partition", tx, ty);
        if (!r.ok) throw new Error(`partition blocked at ${tx},${ty}: ${r.reason}`);
      }
    }
    let now = 0, net = 0, complaints = 0, satSolo = [], guests = 0;
    for (let d = 0; d < days; d++) {
      let res;
      do {
        now += dt * 1000;
        res = stepSimulation(s, dt, now);
        for (const [id, ss] of Object.entries(s.seatStates)) {
          if (ss.need || (ss.dirty && !ss.occupantId)) resolveSeatAction(s, id, { byStaff: false, now, cookQuality: "good" });
        }
        for (const c of s.customers) if (c.seatId.startsWith("so-") && c.state === "sitting" && c.elapsed > c.stayDuration * 0.95) satSolo.push(c.sat);
        s.events.length = 0;
        s.pcWear = {}; // 장비 노후도(장기 스케일링)도 고정 — 두 경우의 고장 난수 흐름이 갈리지 않게
      } while (!res.endOfDay);
      if (s.event) s.event = null; // 이벤트 변수를 빼고 소음만 비교
      const out = completeDay(s);
      s.event = null; // 밤사이 뽑힌 내일의 돌발 이벤트도 뺀다 (두 경우의 난수 흐름이 달라 한쪽에만 생긴다)
      net += out.summary.net;
      complaints += out.summary.noiseComplaints;
      guests += out.summary.guests;
      s.gold = 50_000;
    }
    const avgSolo = satSolo.length ? Math.round(satSolo.reduce((a, b) => a + b, 0) / satSolo.length) : null;
    return { net: Math.round(net), complaints, guests, avgSoloSat: avgSolo };
  } finally {
    Math.random = origRandom;
  }
}

const isMain =Boolean(process.argv[1]) && pathToFileURL(process.argv[1]).href === import.meta.url;
if (isMain) {
  const [policy = "all", days = "7", seed = "7"] = process.argv.slice(2);
  if (policy === "long" || policy === "long-half" || policy === "long-mid") {
    // node scripts/sim-balance.mjs long 40 7 [district]
    const district = process.argv[5] || "home";
    const { rows } = runLong({ days: Number(days), seed: Number(seed), play: policy === "long" ? "full" : policy === "long-mid" ? "mid" : "half", district });
    console.table(rows.map(({ inc, exp, ...r }) => r));
    console.log(summarizeLong(rows));
    process.exit(0);
  }
  if (policy === "noise") {
    console.table([
      { case: "파티션 없음", ...runNoiseScenario({ withPartitions: false, days: Number(days), seed: Number(seed) }) },
      { case: "파티션 3개", ...runNoiseScenario({ withPartitions: true, days: Number(days), seed: Number(seed) }) },
    ]);
    process.exit(0);
  }
  if (policy === "realistic") {
    console.log("\n■ realistic");
    console.table(runRealistic({ days: Number(days), seed: Number(seed) }).rows);
    process.exit(0);
  }
  const names = policy === "all" ? Object.keys(POLICIES) : [policy];
  for (const n of names) {
    console.log(`\n■ ${n}`);
    console.table(runPolicy(n, { days: Number(days), seed: Number(seed) }).rows);
  }
}
