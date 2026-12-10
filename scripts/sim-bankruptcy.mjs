#!/usr/bin/env node
// 파산 원인 점검 시뮬 (12-10, 노션 「파산 원인 밸런스 점검」 — 확장 서두름·대출 사용별 폐업 시점·원인).
//   node scripts/sim-bankruptcy.mjs <저장소 경로> <hands: mid|half> <expand: rush|normal|slow> <loan: auto|none> [days=60] [seedFrom=1] [seedTo=10]
// hands: mid = 75% 대응·5초, half = 50% 대응·6초 / expand: 다음 구역을 살 때 남길 여유 rush 0G · normal 600G · slow 1500G(10일차부터)
// 출력: 시드별 JSON (폐업일·2~7일차 잔고·첫 마이너스 날·대출일·구역 구매일·마지막 6일 손익). 저장소 경로를 바꿔 수치 변형본과 비교한다.
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const [repoArg = ".", hands = "mid", expand = "normal", loanMode = "auto", daysArg = "60", s0 = "1", s1 = "10"] = process.argv.slice(2);
const repo = pathToFileURL(resolve(repoArg)).href;
const E = await import(`${repo}/public/tycoon-engine.mjs`);
const EC = await import(`${repo}/public/tycoon-economy.mjs`);
const EV = await import(`${repo}/public/tycoon-events.mjs`);
const Q = await import(`${repo}/public/tycoon-quests.mjs`);
const S = await import(`${repo}/scripts/sim-balance.mjs`);
const { wearRatio } = await import(`${repo}/public/tycoon-scaling.mjs`);
const H = { mid: { p: 0.75, d: 5, q: "good" }, half: { p: 0.5, d: 6, q: "good" } }[hands];
const BUF = { rush: 0, normal: 600, slow: 1500 }[expand];
const days = Number(daysArg);
const out = [];
for (let seed = Number(s0); seed <= Number(s1); seed++) {
  const orig = Math.random; Math.random = S.mulberry32(seed);
  const s = E.createCleanState();
  const rec = { hands, expand, loanMode, seed, closeDay: null, g: {}, loanDay: null, buys: [], last: [], firstNeg: null };
  let now = 0; const seen = new Map();
  try {
    for (let d = 0; d < days; d++) {
      let res;
      do {
        now += 100; res = E.stepSimulation(s, 0.1, now); const t = now / 1000;
        for (const [id, ss] of Object.entries(s.seatStates)) {
          const kind = ss.need || (ss.dirty && !ss.occupantId ? "clean" : null);
          if (!kind) continue;
          const key = `${id}:${kind}:${ss.occupantId || "-"}`;
          if (!seen.has(key)) seen.set(key, { t, act: kind === "clean" || Math.random() < H.p });
          const e = seen.get(key);
          if (e.act && t - e.t >= H.d) { E.resolveSeatAction(s, id, { byStaff: false, now, cookQuality: H.q }); seen.delete(key); }
        }
        if (s.counterQueue?.length > 0) E.resolveCounterCheckout(s, { byStaff: false });
        if (s.blackout) E.restoreBlackout(s);
        if (s.event?.status === "prompt") { const def = EV.EVENT_DEFS[s.event.id]; const pick = s.event.id === "rival_pricewar" ? "hold" : def?.fallback; if (pick) EV.chooseEvent(s, pick); }
        for (const q of Q.listQuests(s)) if (q.ready) E.claimQuest(s, q.id);
        s.events.length = 0;
      } while (!res.endOfDay);
      const ev = s.event?.day === s.day && s.event.status !== "scheduled" ? s.event.id : null;
      const o = E.completeDay(s);
      const sm = o.summary;
      rec.last.push({ day: sm.day, inc: Math.round(sm.incTotal), exp: Math.round(sm.expTotal), net: Math.round(sm.net), gold: s.gold, rent: sm.exp.rent, power: sm.exp.power, maint: sm.exp.maint, wage: sm.exp.wage, loan: sm.exp.loan, event: sm.exp.event, ev, zones: s.unlockedZones.length, guests: sm.guests, lost: sm.lost, sat: sm.avgSat });
      if (rec.last.length > 6) rec.last.shift();
      if ([2, 3, 4, 5, 6, 7].includes(sm.day)) rec.g[sm.day] = s.gold;
      if (s.gold < 0 && rec.firstNeg == null) rec.firstNeg = sm.day;
      if (o.closure) { rec.closeDay = sm.day; break; }
      if (loanMode === "auto" && EC.canTakeLoan(s)) { EC.takeLoan(s); rec.loanDay = sm.day; }
      // 투자 (runLong mid 와 같은 순서, 여유 자금만 BUF)
      const slowOk = expand !== "slow" || s.day >= 10;
      const next = E.ZONES.find((z) => !s.unlockedZones.includes(z.id));
      if (slowOk && next && s.gold >= next.cost + BUF && E.unlockZone(s, next.id)?.ok !== false) rec.buys.push(`${s.day}:${next.id}`);
      for (const st of E.STAFF_TYPES) if (!s.staffHired[st.id] && s.gold >= st.baseCost + Math.max(BUF, 300)) { E.hireOrUpgradeStaff(s, st.id); break; }
      const open = E.ZONES.filter((z) => s.unlockedZones.includes(z.id)).sort((a, b) => b.seats.length - a.seats.length);
      for (const z of open) { const tier = s.zonePcTier[z.id] || 1; if (tier < 3 && s.gold >= E.pcUpgradeCost(z, tier) + BUF) E.upgradeZonePcs(s, z.id); }
      for (const z of open) if (wearRatio(s, z.id) >= 0.8 && s.gold >= E.zoneServiceCost(s, z.id) + BUF) E.serviceZonePcs(s, z.id);
      s.events.length = 0;
    }
  } finally { Math.random = orig; }
  rec.finalGold = s.gold; rec.zones = s.unlockedZones.length;
  out.push(rec);
}
console.log(JSON.stringify(out));
