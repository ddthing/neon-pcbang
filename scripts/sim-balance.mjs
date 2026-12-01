#!/usr/bin/env node
// 타이쿤 v3 헤드리스 밸런스 시뮬레이터.
//   node scripts/sim-balance.mjs [policy=all] [days=7] [seed=7]
// policy: perfect | average | idle | overhire | all
// 출력: 일별 손익. tests/tycoon-balance.test.mjs 가 같은 runPolicy 로 합격선을 검사한다.
import {
  createCleanState, stepSimulation, resolveSeatAction, completeDay, claimQuest,
  unlockZone, hireOrUpgradeStaff, ZONES, STAFF_TYPES,
} from "../public/tycoon-engine.mjs";
import { listQuests } from "../public/tycoon-quests.mjs";
import { takeLoan, canTakeLoan } from "../public/tycoon-economy.mjs";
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

const isMain = Boolean(process.argv[1]) && pathToFileURL(process.argv[1]).href === import.meta.url;
if (isMain) {
  const [policy = "all", days = "7", seed = "7"] = process.argv.slice(2);
  const names = policy === "all" ? Object.keys(POLICIES) : [policy];
  for (const n of names) {
    console.log(`\n■ ${n}`);
    console.table(runPolicy(n, { days: Number(days), seed: Number(seed) }).rows);
  }
}
