import test from "node:test";
import assert from "node:assert/strict";
import {
  RECIPES, getCookingSpec, evaluateCookingGauge, evaluateCookingSequence,
  createCleanState, unlockZone, placeFurniture, removeFurniture, upgradeZonePcs,
  unlockOrUpgradeRecipe, hireOrUpgradeStaff, resolveSeatAction, stepSimulation,
  computeDaySummary, completeDay, talkToNpc, giftNpc, computeDecorScore, computeReputation, getUnlockedSeats, ZONES,
} from "../public/tycoon-engine.mjs";
import { BALANCE } from "../public/tycoon-balance.mjs";
import { tycoonApi, memberHash } from "../lib/cafe-tycoon.mjs";

function makeMemoryDb() {
  const saves = new Map();
  const rateLimits = new Map();
  return {
    saves,
    rateLimits,
    async batch(stmts) { return Promise.all(stmts.map((s) => s.run())); },
    prepare(sql) {
      return {
        bind(...vals) {
          return {
            async run() {
              if (/INSERT INTO cafe_tycoon_saves/i.test(sql)) {
                saves.set(vals[0], {
                  member_id: vals[0], shop_name: vals[1], owner_name: vals[2], avatar: vals[3],
                  level: vals[4], gold: vals[5], hearts: vals[6], day: vals[7], season: vals[8],
                  reputation: vals[9], total_earned: vals[10], state_json: vals[11], updated_at: vals[12],
                  save_version: vals[13] ?? 3, equipped_title: vals[14] ?? "",
                });
              } else if (/DELETE FROM cafe_tycoon_saves/i.test(sql)) {
                saves.delete(vals[0]);
              } else if (/DELETE FROM cafe_tycoon_rate_limits/i.test(sql)) {
                for (const [k, row] of rateLimits) if (row.reset_at < vals[0]) rateLimits.delete(k);
              } else if (/INSERT INTO cafe_tycoon_rate_limits/i.test(sql)) {
                const [id, until, now] = vals;
                const row = rateLimits.get(id);
                if (!row || row.reset_at < now) rateLimits.set(id, { count: 1, reset_at: until });
                else row.count += 1;
              }
              return { meta: { changes: 1 } };
            },
            async first() {
              if (/FROM cafe_tycoon_rate_limits/i.test(sql)) return rateLimits.get(vals[0]) || null;
              if (/FROM cafe_tycoon_meta/i.test(sql)) return null;
              return saves.get(vals[0]) || null;
            },
            async all() {
              if (/FROM cafe_tycoon_saves WHERE save_version >= 3/i.test(sql)) {
                return { results: [...saves.values()].filter((r) => (r.save_version ?? 0) >= 3).sort((a, b) => b.total_earned - a.total_earned || b.level - a.level).slice(0, 10) };
              }
              return { results: [...saves.values()].sort((a, b) => b.total_earned - a.total_earned) };
            },
          };
        },
      };
    },
  };
}

test("tycoon engine: clean state starts with 6 seats, 300G, unlocks zones, places rugs & upgrades PCs", () => {
  const s = createCleanState({ shopName: "별빛 PC방", ownerName: "루비" });
  assert.equal(s.gold, 300);
  assert.equal(s.version, 3);
  assert.equal(getUnlockedSeats(s).length, 6);

  // 첫 해금은 계산대 옆 길드 원형 테이블 (BALANCE.zoneCost.guild) — 시작 300G로는 못 연다
  assert.equal(ZONES[1].id, "guild");
  assert.equal(unlockZone(s, "guild").ok, false);

  // 길드 해금 (1050G - zone.cost -> remaining, 6 + 5 = 11 seats)
  s.gold = 1050;
  const zRes = unlockZone(s, "guild");
  assert.equal(zRes.ok, true);
  assert.equal(s.gold, 1050 - ZONES[1].cost);
  assert.equal(getUnlockedSeats(s).length, 11);

  // Place a Bear Rug on open floor corridor (tx: 24, ty: 20)
  const beforeRug = s.gold;
  const pRes = placeFurniture(s, "bear_rug", 24, 20);
  assert.equal(pRes.ok, true);
  assert.equal(s.gold, beforeRug - 60);
  assert.ok(computeDecorScore(s) >= 20);
  assert.ok(computeReputation(s) >= 2.5);

  // Remove furniture refunds 60%
  const rem = removeFurniture(s, pRes.entry.uid);
  assert.equal(rem.ok, true);
  assert.equal(rem.refund, 36);
  assert.equal(s.gold, beforeRug - 60 + 36);

  // Upgrade starter PCs after funding (v3: 400G)
  s.gold = 500;
  const uRes = upgradeZonePcs(s, "starter");
  assert.equal(uRes.ok, true);
  assert.equal(s.zonePcTier.starter, 2);
  assert.equal(s.gold, 100);
});

test("tycoon engine: customer lifecycle, bluescreen refund, P&L costs, walking staff & 4-season day rollover", () => {
  const s = createCleanState();
  s.gold = 1200;
  assert.equal(unlockOrUpgradeRecipe(s, "jjagyechi").ok, true);
  assert.equal(hireOrUpgradeStaff(s, "cat_server").ok, true);
  assert.equal(s.staffEntities.length, 1);

  // Order income goes to the ledger as snack revenue, ingredient cost is charged live
  s.seatStates["st-0"] = { occupantId: "cust-1", need: "order", recipeId: "jjagyechi", vip: true, dirty: false, progress: 0.5 };
  const prevGold = s.gold;
  const act = resolveSeatAction(s, "st-0", { byStaff: false, now: 1000 });
  assert.equal(act.ok, true);
  assert.equal(s.ledger.inc.snack, act.gold);
  assert.equal(s.ledger.exp.cogs, act.cogs);
  assert.equal(s.gold - prevGold, act.gold - act.cogs + act.tip);
  assert.equal(s.ledger.served, 1);

  // Unrepaired bluescreen at checkout refunds the PC fee and counts as a lost guest
  const neg = createCleanState();
  neg.ledger.openPaid = true; // 오늘 운영비는 이미 낸 것으로
  neg.minutes = 10 * 60;
  neg.seatStates["st-0"] = { occupantId: "cust-neg", need: "repair", recipeId: null, vip: false, dirty: false, progress: 0.99 };
  neg.customers.push({
    id: "cust-neg", townId: "town:minji", name: "민지", role: "학생", avatar: "010545", lines: [], sat: 30,
    seatId: "st-0", state: "sitting", x: 464, y: 234, dir: "down", stayDuration: 10, elapsed: 9.95, needChecked: true,
  });
  const beforeGold = neg.gold;
  const beforeHearts = neg.hearts;
  stepSimulation(neg, 0.1, 3000);
  assert.equal(neg.gold - beforeGold, 0);
  assert.equal(neg.hearts - beforeHearts, -3);
  assert.equal(neg.ledger.lostBy.repair, 1);

  // A served guest pays the hourly fee: 10G/h × (20s × 4.6 / 60)h ≈ 15G (auto checkout via kiosk)
  const ok = createCleanState();
  ok.upgrades.autoKiosk = true;
  ok.minutes = 10 * 60;
  ok.seatStates["st-1"] = { occupantId: "cust-ok", need: null, dirty: false, progress: 0.99 };
  ok.customers.push({
    id: "cust-ok", townId: "town:ruby", name: "루비", role: "", avatar: "300545", lines: [], sat: 70,
    seatId: "st-1", state: "sitting", x: 536, y: 234, dir: "down", stayDuration: 20, elapsed: 19.99, needChecked: true,
  });
  stepSimulation(ok, 0.1, 3000);
  assert.equal(ok.ledger.inc.pc, 15);

  // Day 1: rent waived (grace), wages & PC upkeep charged at close
  const sumCheck = computeDaySummary(s);
  assert.equal(sumCheck.exp.rent, 0);
  assert.equal(sumCheck.exp.wage, BALANCE.wage.cat_server);
  assert.equal(sumCheck.exp.maint, 18);
  const goldBeforeDay = s.gold;
  const closed = completeDay(s);
  assert.equal(closed.closure, false);
  assert.equal(s.gold, goldBeforeDay + sumCheck.questGold - (sumCheck.expTotal - sumCheck.exp.cogs));
  assert.equal(s.econ.history.length, 1);

  // Talk & gift town NPC increases friendship hearts
  assert.equal(talkToNpc(s, "town:ruby").hearts, 2);
  assert.equal(giftNpc(s, "town:ruby").hearts, 3);

  // Simulate steps without throwing
  for (let i = 0; i < 40; i++) stepSimulation(s, 0.2, 2000 + i * 200);
  assert.ok(s.customers.length > 0);

  // Advance 6 more days (total 7 days) -> rolls from spring (0) to summer (1)
  s.gold = 100_000; // keep clear of the v3 debt limit while only checking the calendar
  for (let d = 0; d < 6; d++) completeDay(s);
  assert.equal(s.day, 8);
  assert.equal(s.seasonIndex, 1);
});

test("tycoon-v2 cooking minigame: 3 cook modes grade accurately and scale order rewards", () => {
  for (const r of RECIPES) {
    assert.ok(["timing", "pour", "sequence", "fry"].includes(r.cookMode), `valid cookMode for ${r.id}`);
  }
  const ramen = getCookingSpec("cup_ramen");
  assert.equal(evaluateCookingGauge(50, ramen), "perfect");
  assert.equal(evaluateCookingGauge(35, ramen), "good");
  assert.equal(evaluateCookingGauge(10, ramen), "miss");

  const tea = getCookingSpec("iced_tea");
  assert.equal(evaluateCookingGauge(78, tea), "perfect");
  assert.equal(evaluateCookingGauge(60, tea), "good");
  assert.equal(evaluateCookingGauge(98, tea), "miss");

  assert.equal(evaluateCookingSequence({ completed: true, mistakes: 0, remainingSec: 1.5, timeLimit: 3.6 }), "perfect");
  assert.equal(evaluateCookingSequence({ completed: true, mistakes: 1, remainingSec: 1.5, timeLimit: 3.6 }), "good");
  assert.equal(evaluateCookingSequence({ completed: false, mistakes: 2, remainingSec: 1.0, timeLimit: 3.6 }), "miss");

  const runOrder = (cookQuality, byStaff = false) => {
    const st = createCleanState();
    st.minutes = 10 * 60; // non-peak
    st.seatStates["st-0"] = { occupantId: "c1", need: "order", recipeId: "cup_ramen", vip: false, dirty: false, progress: 0.5 };
    const h0 = st.hearts;
    const res = resolveSeatAction(st, "st-0", { byStaff, now: 1000, cookQuality });
    return { res, heartGain: st.hearts - h0 };
  };

  const perf = runOrder("perfect");
  const good = runOrder("good");
  const miss = runOrder("miss");
  const staff = runOrder("perfect", true);

  // cup_ramen basePrice = 24 -> perfect 34, good 24, miss 14
  assert.equal(perf.res.gold, 34);
  assert.equal(good.res.gold, 24);
  assert.equal(miss.res.gold, 14);
  assert.equal(staff.res.gold, 24);
  assert.equal(perf.heartGain, 7);
  assert.equal(good.heartGain, 4);
  assert.equal(miss.heartGain, 3);
});

test("cafe-tycoon API: saves, returns leaderboard rankings, and cleanly resets member save", async () => {
  const db = makeMemoryDb();
  const member = "12345678-1234-4234-8234-1234567890ab";

  const saveReq = new Request("https://motoongpc.com/api/tycoon", {
    method: "POST",
    body: JSON.stringify({
      member,
      action: "save",
      shopName: "코지 PC방",
      ownerName: "서연",
      avatar: "300545",
      level: 3,
      gold: 950,
      hearts: 88,
      day: 4,
      season: "summer",
      reputation: 4.2,
      totalEarned: 2400,
      stateJson: JSON.stringify({ version: 3, gold: 950, day: 4, level: 3, totalEarned: 2400 }),
    }),
  });
  const saveRes = await tycoonApi(saveReq, db, 1000);
  const saveBody = await saveRes.json();
  assert.equal(saveBody.ok, true);
  assert.equal(saveBody.saved.shopName, "코지 PC방");
  assert.equal(saveBody.rankings, undefined);

  const rankReq = new Request("https://motoongpc.com/api/tycoon", { method: "POST", body: JSON.stringify({ member, action: "rankings" }) });
  const rankBody = await (await tycoonApi(rankReq, db, 1001)).json();
  assert.equal(rankBody.rankings.length, 1);
  assert.equal(rankBody.rankings[0].shop_name, "코지 PC방");
  assert.equal(rankBody.rankings[0].isMine, true);
  assert.equal("member_id" in rankBody.rankings[0], false);
  assert.equal("store_id" in rankBody.rankings[0], false);

  const getReq = new Request("https://motoongpc.com/api/tycoon", { method: "POST", body: JSON.stringify({ member, action: "load" }) });
  const getBody = await (await tycoonApi(getReq, db, 1001)).json();
  assert.equal(getBody.save.gold, 950);
  assert.equal(getBody.rankings.length, 1);
  assert.equal(getBody.rankings[0].isMine, true);
  assert.equal("member_id" in getBody.rankings[0], false);

  const resetReq = new Request("https://motoongpc.com/api/tycoon", {
    method: "POST",
    body: JSON.stringify({ member, action: "reset" }),
  });
  const resetBody = await (await tycoonApi(resetReq, db, 1002)).json();
  assert.equal(resetBody.ok, true);
  assert.equal(resetBody.reset, true);
  assert.equal(db.saves.has(await memberHash(member)), false);
});
