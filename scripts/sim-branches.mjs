#!/usr/bin/env node
// 가게 여러 곳(2~4호점) 밸런스 시뮬레이터 (docs/second-shop-plan.md 14절).
//   node scripts/sim-branches.mjs [days=240] [seeds=6] [play=full|mid]
// 하루 흐름은 scripts/sim-balance.mjs 의 runLong 과 같고, 가게를 옮길 수 있게 state 를 바꿔 끼운다.
// 시뮬레이션은 단골 조건을 못 채우므로 「동네 명소」는 1호점은 30일, 새 가게는 구역 3곳과 그 가게 누적 매출 15,000G를 채운 날 올려 둔다.
import {
  createCleanState, stepSimulation, resolveSeatAction, completeDay, claimQuest,
  unlockZone, hireOrUpgradeStaff, ZONES, STAFF_TYPES,
  resolveCounterCheckout, restoreBlackout, upgradeZonePcs, pcUpgradeCost, serviceZonePcs, zoneServiceCost,
} from "../public/tycoon-engine.mjs";
import { EVENT_DEFS, chooseEvent } from "../public/tycoon-events.mjs";
import { canStartCampaign, startCampaign, campaignCost } from "../public/tycoon-rival.mjs";
import { listQuests } from "../public/tycoon-quests.mjs";
import { wearRatio } from "../public/tycoon-scaling.mjs";
import { BRANCH, canOpenBranch, openBranch, switchBranch, branchesOf, ownerTotalEarned, usedDistricts, shopCount } from "../public/tycoon-branches.mjs";
import { mulberry32 } from "./sim-balance.mjs";
import { pathToFileURL } from "node:url";

const DISTRICTS = ["home", "campus", "academy", "office"];

/**
 * policy: one (가게 하나) | stay (새 가게로 옮겨 거기 머묾) | hop (연 뒤로 하루마다 다음 가게로)
 * maxShops: 이 플레이가 열 가게 수 (2 = 지금 규칙)
 */
export function runBranches({ days = 240, seed = 3, play = "full", policy = "stay", maxShops = 4 } = {}) {
  const full = play === "full";
  const origRandom = Math.random;
  Math.random = mulberry32(seed);
  try {
    let s = createCleanState({ district: "home" });
    const opened = [];
    const exp = {}; const inc = {}; let away = 0;
    const tr = { net: 0, away: 0, invest: 0, other: 0, days: 0, rivalOpen: 0, events: 0 }; // 가게를 다 연 뒤만 (차이 원인 보기)
    let now = 0;
    const seen = new Map();
    for (let d = 0; d < days; d++) {
      let res;
      do {
        now += 100;
        res = stepSimulation(s, 0.1, now);
        const t = now / 1000;
        for (const [id, ss] of Object.entries(s.seatStates)) {
          const kind = ss.need || (ss.dirty && !ss.occupantId ? "clean" : null);
          if (!kind) continue;
          const key = `${id}:${kind}:${ss.occupantId || "-"}`;
          if (!seen.has(key)) seen.set(key, { t, act: kind === "clean" || full || Math.random() < 0.75 });
          const e = seen.get(key);
          if (e.act && t - e.t >= (full ? 2 : 5)) { resolveSeatAction(s, id, { byStaff: false, now, cookQuality: full ? "perfect" : "good" }); seen.delete(key); }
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
      const awayBefore = branchesOf(s).reduce((a, b) => a + (b.awayEarned || 0), 0);
      const goldBefore = s.gold;
      const allOpen = opened.length >= maxShops - 1 || policy === "one";
      const out = completeDay(s);
      for (const [k, v] of Object.entries(out.summary.exp || {})) exp[k] = (exp[k] || 0) + (Number(v) || 0);
      for (const [k, v] of Object.entries(out.summary.inc || {})) inc[k] = (inc[k] || 0) + (Number(v) || 0);
      const awayToday = branchesOf(s).reduce((a, b) => a + (b.awayEarned || 0), 0) - awayBefore;
      away += awayToday;
      if (allOpen) {
        tr.days += 1; tr.net += out.summary.net || 0; tr.away += awayToday;
        tr.other += (s.gold - goldBefore) - awayToday; // 마감 정산이 잔고에 준 영향 (세금, 대출 등 포함)
        tr.events += Number(out.summary.exp?.event) || 0;
        tr.tax = (tr.tax || 0) - ((s.ledger?.outsideLog || []).find((x) => x.label === "세금 납부")?.amt || 0);
        if (s.rival?.status === "open") tr.rivalOpen += 1;
      }
      s.events.length = 0;
      if (out.closure) break;
      seen.clear();

      // 등급 (측정용): 단골 조건 대신
      const isFirst = (s.activeBranch || "b1") === "b1";
      const rk = s.meta.shopRank;
      // 새 가게는 자기 매출로 센다 (12-18 사용자 결정 「가게별로 세기」): 이 가게 누적 매출 15,000G도 채워야 한다. OLDRANK=1 이면 예전 기준
      const ownEarnedOk = process.env.OLDRANK === "1" || (Number(s.totalEarned) || 0) >= 15000;
      if ((rk.reached?.hotspot == null) && ((isFirst && s.day >= 30) || (!isFirst && s.unlockedZones.length >= 3 && ownEarnedOk))) {
        s.meta.shopRank = { id: "hotspot", reached: { ...rk.reached, hotspot: s.day } };
      }

      s.dayPhase = "prep"; // 가게 열기·옮기기는 준비 시간에만 (시뮬은 바로 다음 날을 연다)
      // 다음 가게: 조건이 되면 열고(stay 는 그리로 옮긴다), 돈만 모자라면 큰 투자를 쉰다
      let saving = false;
      if (policy !== "one" && shopCount(s) < maxShops) {
        const can = canOpenBranch(s);
        if (can.ok) {
          const district = DISTRICTS.find((x) => !usedDistricts(s).includes(x));
          const r = openBranch(s, { district });
          if (r.ok) {
            opened.push(s.day);
            const sw = switchBranch(s, r.id);
            if (sw.ok) s = sw.state;
          }
        } else if (can.reason === "gold") saving = true;
        else if (can.reason === "branchZones" || can.reason === "branchRank") {
          // 덜 자란 가게로 가서 키운다
          const sw = switchBranch(s, can.id);
          if (sw.ok) s = sw.state;
        }
      }
      // settle: 다 연 뒤 덜 꾸민 가게(PC 등급)를 한 번씩 들러 마저 키우고, 1호점으로 돌아가 머문다
      if (policy === "settle" && opened.length >= maxShops - 1) {
        const done = (shop) => ZONES.every((z) => (shop.unlockedZones || []).includes(z.id) && (shop.zonePcTier?.[z.id] || 1) >= 3);
        if (done(s)) {
          const todo = branchesOf(s).find((b) => !done(b.shop));
          const to = todo ? todo.id : ((s.activeBranch || "b1") !== "b1" ? "b1" : null);
          if (to) { const sw = switchBranch(s, to); if (sw.ok) s = sw.state; }
        }
      }
      if (policy === "hop" && shopCount(s) > 1 && opened.length >= maxShops - 1) {
        const ids = [s.activeBranch || "b1", ...branchesOf(s).map((b) => b.id)].sort();
        const next = ids[(ids.indexOf(s.activeBranch || "b1") + 1) % ids.length];
        const sw = switchBranch(s, next);
        if (sw.ok) s = sw.state;
      }

      s.dayPhase = "open";
      const goldInvest = s.gold;
      // 투자 (runLong 과 같은 순서)
      const buffer = full ? 400 : 600;
      const nextZone = ZONES.find((z) => !s.unlockedZones.includes(z.id));
      if (nextZone && s.gold >= nextZone.cost + buffer) unlockZone(s, nextZone.id);
      if (!full) for (const st of STAFF_TYPES) if (!s.staffHired[st.id] && s.gold >= st.baseCost + buffer) { hireOrUpgradeStaff(s, st.id); break; }
      if (saving) continue;
      const open = ZONES.filter((z) => s.unlockedZones.includes(z.id)).sort((a, b) => b.seats.length - a.seats.length);
      for (const z of open) {
        const tier = s.zonePcTier[z.id] || 1;
        if (tier < 3 && s.gold >= pcUpgradeCost(z, tier) + buffer) upgradeZonePcs(s, z.id);
      }
      for (const z of open) if (wearRatio(s, z.id) >= (full ? 0.5 : 0.8) && s.gold >= zoneServiceCost(s, z.id) + buffer) serviceZonePcs(s, z.id);
      if (canStartCampaign(s).ok && s.gold >= campaignCost(s) + (full ? 1500 : 4000)) startCampaign(s);
      if (opened.length >= maxShops - 1 || policy === "one") tr.invest += goldInvest - s.gold;
    }
    const taxes = [s, ...branchesOf(s).map((b) => b.shop)].map((x) => ({ paid: x.tax?.paidTotal || 0, filings: x.tax?.filings || 0, cur: x.tax?.cur, bill: x.tax?.bill ? { week: x.tax.bill.week, dueDay: x.tax.bill.dueDay, rate: x.tax.bill.rate, net: x.tax.bill.net } : null, day: x.day }));
    return { gold: s.gold, earned: ownerTotalEarned(s), opened, shops: shopCount(s), day: s.day, size: JSON.stringify(s).length, exp, inc, away, tr, taxes };
  } finally {
    Math.random = origRandom;
  }
}

const isMain = Boolean(process.argv[1]) && pathToFileURL(process.argv[1]).href === import.meta.url;
if (isMain) {
  const [days = 240, seeds = 6, play = "full"] = process.argv.slice(2);
  // 값 바꿔 보기: COSTS=25000,50000,90000 RATES=0.6,0.5,0.4 node scripts/sim-branches.mjs
  if (process.env.COSTS) process.env.COSTS.split(",").forEach((v, i) => { BRANCH.openCosts[i] = Number(v); });
  if (process.env.RATES) process.env.RATES.split(",").forEach((v, i) => { BRANCH.awayRates[i] = Number(v); });
  const only = process.env.ONLY ? process.env.ONLY.split(",").map(Number) : null;
  const avg = (xs) => Math.round(xs.reduce((a, b) => a + b, 0) / xs.length);
  const runs = [
    ["가게 하나", { policy: "one" }],
    ["2곳까지 (지금)", { policy: "stay", maxShops: 2 }],
    ["4곳, 진득하게", { policy: "stay", maxShops: 4 }],
    ["4곳, 매일 오가기", { policy: "hop", maxShops: 4 }],
    ["4곳, 다 키우고 1호점", { policy: "settle", maxShops: 4 }],
    ["2곳, 매일 오가기", { policy: "hop", maxShops: 2 }],
    ["2곳, 다 키우고 1호점", { policy: "settle", maxShops: 2 }],
  ];
  console.log(`play=${play} days=${days} seeds=${seeds} openCosts=${BRANCH.openCosts} awayRates=${BRANCH.awayRates}`);
  for (const [k, [name, opt]] of runs.entries()) {
    if (only && !only.includes(k)) continue;
    const rs = [];
    for (let i = 1; i <= Number(seeds); i++) rs.push(runBranches({ days: Number(days), seed: i, play, ...opt }));
    const openDays = [1, 2, 3].map((k) => rs.map((r) => r.opened[k - 1]).filter(Boolean));
    console.log(name.padEnd(14), "잔고", avg(rs.map((r) => r.gold)), "누적", avg(rs.map((r) => r.earned)),
      "가게", rs.map((r) => r.shops).join(""),
      "여는 날", openDays.map((xs) => xs.length ? `${Math.min(...xs)}~${Math.max(...xs)}` : "-").join(" / "),
      "저장 KB", Math.round(Math.max(...rs.map((r) => r.size)) / 1024));
  }
}
