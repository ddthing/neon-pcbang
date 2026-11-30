import test from "node:test";
import assert from "node:assert/strict";
import {
  RECIPES, getCookingSpec, evaluateCookingGauge, evaluateCookingSequence,
  createCleanState, unlockZone, placeFurniture, removeFurniture, upgradeZonePcs,
  unlockOrUpgradeRecipe, hireOrUpgradeStaff, resolveSeatAction, stepSimulation,
  computeDaySummary, completeDay, talkToNpc, giftNpc, computeDecorScore, computeReputation, getUnlockedSeats,
} from "../public/tycoon-engine.mjs";
import { tycoonApi, memberHash } from "../lib/cafe-tycoon.mjs";

function makeMemoryDb() {
  const saves = new Map();
  return {
    saves,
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
                });
              } else if (/DELETE FROM cafe_tycoon_saves/i.test(sql)) {
                saves.delete(vals[0]);
              }
              return { meta: { changes: 1 } };
            },
            async first() {
              return saves.get(vals[0]) || null;
            },
            async all() {
              return { results: [...saves.values()].sort((a, b) => b.total_earned - a.total_earned) };
            },
          };
        },
      };
    },
  };
}

test("tycoon-v2 engine: clean state starts with 6 seats, 200G, unlocks zones, places rugs & upgrades PCs", () => {
  const s = createCleanState({ shopName: "별빛 PC방", ownerName: "루비" });
  assert.equal(s.gold, 200);
  assert.equal(getUnlockedSeats(s).length, 6);

  // Cannot immediately unlock solo (900G) with starting 200G
  assert.equal(unlockZone(s, "solo").ok, false);

  // Unlock 1인 집중 부스 after earning funds (1050G - 900G -> 150G remaining, 10 seats total)
  s.gold = 1050;
  const zRes = unlockZone(s, "solo");
  assert.equal(zRes.ok, true);
  assert.equal(s.gold, 150);
  assert.equal(getUnlockedSeats(s).length, 10);

  // Place a Bear Rug on open floor corridor (tx: 24, ty: 20)
  const pRes = placeFurniture(s, "bear_rug", 24, 20);
  assert.equal(pRes.ok, true);
  assert.equal(s.gold, 90);
  assert.ok(computeDecorScore(s) >= 20);
  assert.ok(computeReputation(s) >= 2.5);

  // Remove furniture refunds 60%
  const rem = removeFurniture(s, pRes.entry.uid);
  assert.equal(rem.ok, true);
  assert.equal(rem.refund, 36);
  assert.equal(s.gold, 126);

  // Upgrade starter PCs after funding (450G)
  s.gold = 500;
  const uRes = upgradeZonePcs(s, "starter");
  assert.equal(uRes.ok, true);
  assert.equal(s.zonePcTier.starter, 2);
  assert.equal(s.gold, 50);
});

test("tycoon-v2 engine: customer lifecycle, neglect penalty, daily upkeep, walking staff & 4-season day rollover", () => {
  const s = createCleanState();
  s.gold = 1200;
  assert.equal(unlockOrUpgradeRecipe(s, "jjagyechi").ok, true);
  assert.equal(hireOrUpgradeStaff(s, "cat_server").ok, true);
  assert.equal(s.staffEntities.length, 1);

  // Force a sitting customer with an order and verify action income
  s.seatStates["st-0"] = { occupantId: "cust-1", need: "order", recipeId: "jjagyechi", vip: true, dirty: false, progress: 0.5 };
  const prevGold = s.gold;
  const act = resolveSeatAction(s, "st-0", { byStaff: false, now: 1000 });
  assert.equal(act.ok, true);
  assert.ok(s.gold > prevGold);
  assert.equal(s.quests[0].progress, 1);

  // Neglected customer checkout pays 40% seat fee and lowers hearts by 3
  const neg = createCleanState();
  neg.minutes = 10 * 60;
  neg.seatStates["st-0"] = { occupantId: "cust-neg", need: "order", recipeId: "cup_ramen", vip: false, dirty: false, progress: 0.99 };
  neg.customers.push({
    id: "cust-neg", townId: "town:minji", name: "민지", role: "학생", avatar: "010545", lines: [],
    seatId: "st-0", state: "sitting", x: 464, y: 234, dir: "down", stayDuration: 10, elapsed: 9.95, needChecked: true,
  });
  const beforeGold = neg.gold;
  const beforeHearts = neg.hearts;
  stepSimulation(neg, 0.1, 3000);
  // Base starter seat fee = 18 * 1.0 = 18 -> 40% neglected = 7G
  assert.equal(neg.gold - beforeGold, 7);
  assert.equal(neg.hearts - beforeHearts, -3);

  // Daily summary includes operating upkeep (starter lv1: 45 + 20 = 65G) & deducts staffWage + upkeep on completeDay
  const sumCheck = computeDaySummary(s);
  assert.equal(sumCheck.upkeep, 65);
  assert.equal(sumCheck.staffWage, 75);
  const goldBeforeDay = s.gold;
  completeDay(s);
  assert.equal(s.gold, Math.max(0, goldBeforeDay + sumCheck.decorBonus - sumCheck.staffWage - sumCheck.upkeep));

  // Talk & gift town NPC increases friendship hearts
  assert.equal(talkToNpc(s, "town:ruby").hearts, 2);
  assert.equal(giftNpc(s, "town:ruby").hearts, 3);

  // Simulate steps without throwing
  for (let i = 0; i < 40; i++) stepSimulation(s, 0.2, 2000 + i * 200);
  assert.ok(s.customers.length > 0);

  // Advance 6 more days (total 7 days) -> rolls from spring (0) to summer (1)
  for (let d = 0; d < 6; d++) completeDay(s);
  assert.equal(s.day, 8);
  assert.equal(s.seasonIndex, 1);
});

test("tycoon-v2 cooking minigame: 3 cook modes grade accurately and scale order rewards", () => {
  for (const r of RECIPES) {
    assert.ok(["timing", "pour", "sequence"].includes(r.cookMode), `valid cookMode for ${r.id}`);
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
      stateJson: JSON.stringify({ gold: 950 }),
    }),
  });
  const saveRes = await tycoonApi(saveReq, db, 1000);
  const saveBody = await saveRes.json();
  assert.equal(saveBody.ok, true);
  assert.equal(saveBody.rankings.length, 1);
  assert.equal(saveBody.rankings[0].shop_name, "코지 PC방");

  const getReq = new Request(`https://motoongpc.com/api/tycoon?member=${member}`, { method: "GET" });
  const getBody = await (await tycoonApi(getReq, db, 1001)).json();
  assert.equal(getBody.save.gold, 950);

  const resetReq = new Request("https://motoongpc.com/api/tycoon", {
    method: "POST",
    body: JSON.stringify({ member, action: "reset" }),
  });
  const resetBody = await (await tycoonApi(resetReq, db, 1002)).json();
  assert.equal(resetBody.ok, true);
  assert.equal(resetBody.reset, true);
  assert.equal(db.saves.has(await memberHash(member)), false);
});
