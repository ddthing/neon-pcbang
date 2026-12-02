import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  createCleanState, stepSimulation, completeDay, spawnCustomerAt, isPeakTime, startNewStore, ZONES,
} from "../public/tycoon-engine.mjs";
import { BALANCE } from "../public/tycoon-balance.mjs";
import { computeFixedCosts, previewBooks, applyBooks } from "../public/tycoon-economy.mjs";
import { feeMult, spawnRateMult } from "../public/tycoon-pricing.mjs";
import { chooseEvent, stepEvents, EVENT_DEFS } from "../public/tycoon-events.mjs";
import { migrateSave, serializeSave } from "../public/tycoon-save.mjs";
import { PERKS } from "../public/tycoon-achievements.mjs";
import {
  GAMES, CROWDS, DAY_PARTS, DISTRICTS, CURFEW_MINUTES, FIT, TREND, gameDef, dayPartAt, partRate, crowdWeights,
  rollArrival, seatAffinity, seatFit, setZoneTheme, rollTrend, startRelease, trendWeight, isHotGame,
  bumpSat, whyList, topGripe, satLossSummary, missedSummary, marketOvernight, zoneEmitMult, noiseSensitivity,
} from "../public/tycoon-market.mjs";
import {
  RIVAL, rivalOvernight, rivalSpawnMult, marketShare, rivalInfo, respondPriceWar, rivalMatch, rivalNewsText,
} from "../public/tycoon-rival.mjs";
import { mulberry32 } from "../scripts/sim-balance.mjs";

const root = new URL("../", import.meta.url);
const seq = (...vals) => { let i = 0; return () => vals[Math.min(i++, vals.length - 1)]; };
const equip = (s, id) => { s.meta.perks.unlocked.push(id); s.perksEquipped.push(id); };
const starterSeat = () => ({ ...ZONES[0].seats[0], zoneId: "starter" });

test("market: day parts cover the whole day, peak = lunch rush and evening peak", () => {
  for (let h = 9; h < 30; h += 0.5) assert.ok(DAY_PARTS.some((p) => h >= p.from && h < p.to), `hour ${h}`);
  assert.equal(dayPartAt(12 * 60 + 30).id, "lunch");
  assert.equal(dayPartAt(17 * 60).id, "school");
  assert.equal(isPeakTime(13 * 60), true);
  assert.equal(isPeakTime(20 * 60), true);
  assert.equal(isPeakTime(15 * 60), false);
  // 주택가 평균 유입 배율이 v3(오프피크 1 / 피크 1.77, 평균 1.26)와 비슷해야 한다
  const mean = DAY_PARTS.filter((p) => p.to <= 24).reduce((a, p) => a + p.rate * (p.to - p.from), 0) / 15;
  assert.ok(mean > 1.15 && mean < 1.4, `mean rate ${mean}`);
});

test("market: district changes who comes when, and the rent", () => {
  const home = createCleanState();
  const academy = createCleanState({ district: "academy" });
  const office = createCleanState({ district: "office" });
  assert.equal(academy.market.district, "academy");
  assert.ok(partRate(academy, 17 * 60) > partRate(home, 17 * 60), "academy school rush is stronger");
  assert.ok(partRate(academy, 23 * 60) < partRate(home, 23 * 60), "academy is dead after curfew");
  const w = Object.fromEntries(crowdWeights(office, 13 * 60));
  assert.ok(w.worker > w.student * 5, "office lunch = workers");
  for (const s of [home, academy, office]) { s.day = 10; s.econ.openDay = null; }
  assert.ok(computeFixedCosts(office).rent > computeFixedCosts(home).rent);
  assert.ok(computeFixedCosts(academy).rent < computeFixedCosts(home).rent);
  assert.equal(createCleanState({ district: "nope" }).market.district, "home", "unknown district falls back");
  assert.equal(DISTRICTS.length, 4);
});

test("market: guests arrive for a game; unplayable ones walk past and are counted as missed demand", () => {
  const s = createCleanState();
  s.minutes = 20 * 60;
  const rand = mulberry32(3);
  const seen = {};
  for (let i = 0; i < 400; i++) { const p = rollArrival(s, rand); seen[p.game] = (seen[p.game] || 0) + 1; assert.ok(CROWDS[p.crowd]); }
  const missed = missedSummary(s);
  assert.ok(missed.total > 20, `missed ${missed.total}`);
  assert.ok(missed.top.game.minTier >= 2);
  const highSpec = Object.entries(seen).filter(([id]) => gameDef(id).minTier > 1).reduce((a, [, n]) => a + n, 0);
  assert.ok(highSpec < 400 * 0.35, "most high-spec guests do not enter a Lv.1 shop");

  // PC를 올리면 더 이상 놓치지 않는다
  const t = createCleanState();
  t.minutes = 20 * 60;
  t.zonePcTier.starter = 3;
  for (let i = 0; i < 200; i++) rollArrival(t, rand);
  assert.equal(missedSummary(t).total, 0);
  marketOvernight(s);
  assert.equal(missedSummary(s).total, 0, "missed demand resets overnight");
});

test("market: seat fit — spec gap hurts and breaks more, dedicated seats pay more", () => {
  const s = createCleanState();
  s.level = 5;
  const low = seatFit(s, "starter", "open"); // Lv.3 게임을 Lv.1 PC에서
  assert.equal(low.specGap, 2);
  assert.deepEqual(low.sat.find(([k]) => k === "spec"), ["spec", FIT.specSatPerGap * 2]);
  assert.ok(low.bluescreen > 1);
  assert.equal(low.fee, 1, "no premium when the game lags");

  s.zonePcTier.starter = 3;
  const ok = seatFit(s, "starter", "open");
  assert.equal(ok.specGap, 0);
  assert.ok(ok.fee > 1 && ok.sat.some(([k, v]) => k === "spec" && v > 0));

  assert.ok(setZoneTheme(s, "starter", "aos").ok);
  const themed = seatFit(s, "starter", "aos");
  assert.ok(themed.sat.some(([k, v]) => k === "theme" && v === FIT.themeSat));
  assert.ok(themed.fee >= FIT.themeFee);
  assert.ok(seatFit(s, "starter", "kart").sat.some(([k, v]) => k === "theme" && v < 0), "wrong game on a dedicated seat");
  assert.ok(seatAffinity(s, "starter", "aos") > seatAffinity(s, "starter", "kart") * 3, "dedicated seats attract their game");
  assert.ok(setZoneTheme(s, "starter", null).ok);
  assert.equal(s.market.zoneTheme.starter, undefined);
  s.level = 1;
  assert.equal(setZoneTheme(s, "starter", "aos").reason, "level");
});

test("market: weekly chart — this week's rising game is next week's hit; releases top the chart", () => {
  const s = createCleanState();
  assert.equal(gameDef(s.market.trend.hot).minTier, 1, "first week only low-spec games trend");
  const rising = s.market.trend.rising;
  assert.equal(trendWeight(s, s.market.trend.hot), TREND.hot);
  s.day = 8;
  assert.equal(marketOvernight(s).trendChanged, true);
  assert.equal(s.market.trend.hot, rising);
  s.day = 9;
  assert.equal(marketOvernight(s).trendChanged, false);
  const g = startRelease(s, 11);
  assert.ok(g.minTier >= 2);
  assert.ok(isHotGame(s, g.id));
  assert.ok(trendWeight(s, g.id) >= TREND.release);
  s.day = 12;
  marketOvernight(s);
  assert.equal(s.market.trend.release, null, "release ends");
});

test("market: every satisfaction change is recorded with its reason", () => {
  const s = createCleanState();
  const c = spawnCustomerAt(s, starterSeat(), { sat: 70, profile: { crowd: "univ", game: "aos" } });
  assert.equal(c.game, "aos");
  assert.equal(c.crowd, "univ");
  bumpSat(s, c, "noise", -12.4);
  bumpSat(s, c, "cook", 10);
  bumpSat(s, c, "spec", -9);
  assert.equal(Math.round(c.sat), 59);
  assert.deepEqual(whyList(c).map((r) => r.key), ["noise", "cook", "spec"]);
  assert.equal(topGripe(c), "noise");
  assert.ok(Math.abs(s.ledger.satWhy.noise + 12.4) < 1e-9);
  // 상한·하한에 걸린 만큼만 기록
  bumpSat(s, c, "cook", 500);
  assert.equal(c.sat, 100);
  assert.ok(Math.abs(c.why.cook - 51.4) < 1e-9);
  bumpSat(s, c, "noise", -20);
  assert.equal(satLossSummary(s.ledger)[0].key, "noise");
  const sum = previewBooks(s);
  assert.ok(sum.satLoss.some((r) => r.key === "noise"));
});

test("market: loud games raise a zone's noise, quiet-game guests feel it more", () => {
  const mk = (game) => ({ game });
  assert.ok(zoneEmitMult([mk("aos"), mk("fps")]) > 1.1);
  assert.ok(zoneEmitMult([mk("study"), mk("open")]) < 0.7);
  assert.equal(zoneEmitMult([mk(null), mk(undefined)]), 1, "guests without a game keep the zone baseline");
  assert.equal(zoneEmitMult([]), 1);
  assert.ok(noiseSensitivity(mk("study")) > noiseSensitivity(mk("block")));
  assert.ok(noiseSensitivity(mk("block")) > noiseSensitivity(mk("aos")));
});

test("market: students go home at 10pm and pay for what they used", () => {
  const s = createCleanState();
  s.minutes = CURFEW_MINUTES - 5;
  const c = spawnCustomerAt(s, starterSeat(), { sat: 70, profile: { crowd: "student", game: "aos" } });
  c.state = "sitting";
  c.x = starterSeat().x; c.y = starterSeat().y;
  c.stayDuration = 999;
  let now = 0;
  for (let i = 0; i < 40 && s.minutes < CURFEW_MINUTES + 20; i++) { now += 500; stepSimulation(s, 0.5, now); }
  assert.ok(s.minutes >= CURFEW_MINUTES);
  assert.ok(c.stayDuration < 999, "stay is cut short at curfew");
  assert.equal(s.market.curfewDay, s.day);
  assert.ok(s.events.some((e) => /청소년/.test(e.text || "")));
});

test("rival: announced after a week, opens two days later, and only ever takes guests", () => {
  const s = createCleanState();
  assert.equal(rivalSpawnMult(s), 1);
  for (s.day = 2; s.day < 8; s.day++) assert.equal(rivalOvernight(s), null);
  s.day = 8;
  const ev = rivalOvernight(s, seq(0));
  assert.equal(ev.id, "rival_news");
  assert.equal(ev.kind, "announce");
  assert.equal(s.rival.status, "announced");
  assert.equal(rivalSpawnMult(s), 1, "no effect while under construction");
  assert.match(rivalNewsText(ev), /입점/);
  s.day = 10;
  assert.equal(rivalOvernight(s, seq(0)).kind, "open");
  assert.equal(s.rival.promo.kind, "opening");
  const share = marketShare(s);
  assert.ok(share > 0.3 && share < 0.6, `opening-week share ${share}`);
  const mult = rivalSpawnMult(s);
  assert.ok(mult < 1 && mult >= RIVAL.shareFloor);
  // 사양을 올리면 점유율이 오른다
  s.zonePcTier.starter = 3;
  assert.ok(marketShare(s) > share);
  // 느긋 모드는 덜 뺏긴다
  s.zonePcTier.starter = 1;
  s.relaxed = true;
  assert.ok(rivalSpawnMult(s) >= RIVAL.shareFloorRelaxed);
  assert.equal(rivalInfo(s).status, "open");
  // 비활성화하면 아무 일도 없다
  s.rival.disabled = true;
  assert.equal(rivalSpawnMult(s), 1);
  assert.equal(rivalInfo(s), null);
});

test("rival: holding the lead for six days closes them down — reward, monopoly, then a tougher chain", () => {
  const s = createCleanState();
  s.day = 8; rivalOvernight(s, seq(0));
  s.day = 10; rivalOvernight(s, seq(0));
  s.zonePcTier.starter = 3;
  s.stats.served = 200; s.hearts = 400; // 평점을 끌어올린다
  s.rival.rep = 1.5;
  s.rival.nextMoveDay = 999;
  const gold = s.gold, hearts = s.hearts, points = s.meta.perks.points;
  let closed = null;
  for (let d = 11; d < 20 && !closed; d++) {
    s.day = d;
    const ev = rivalOvernight(s, seq(0.99));
    if (ev?.kind === "closed") closed = ev;
  }
  assert.ok(closed, `pressure ${s.rival.pressure}, share ${marketShare(s)}`);
  assert.equal(s.rival.status, "closed");
  assert.equal(s.rival.defeated, 1);
  assert.equal(s.gold, gold + RIVAL.reward.gold);
  assert.equal(s.hearts, hearts + RIVAL.reward.hearts);
  assert.equal(s.meta.perks.points, points + 1, "first win grants a perk point");
  assert.equal(s.meta.stats.rivalsBeaten, 1);
  assert.equal(rivalSpawnMult(s), RIVAL.monopolyMult);
  s.day = s.rival.announceDay;
  assert.equal(rivalOvernight(s, seq(0)).kind, "announce");
  assert.equal(s.rival.level, 2);
  assert.ok(s.rival.tier >= 2);
  // 새 매장을 열어도 이긴 횟수는 이어진다
  assert.equal(startNewStore(s, {}).rival.defeated, 1);
});

test("rival: price war is an event with three real answers", () => {
  const mk = () => {
    const s = createCleanState();
    s.day = 8; rivalOvernight(s, seq(0));
    s.day = 10; rivalOvernight(s, seq(0));
    s.day = 14;
    s.rival.nextMoveDay = 14;
    const ev = rivalOvernight(s, seq(0, 0.1)); // roll < 0.45 → 가격 전쟁
    assert.equal(ev.id, "rival_pricewar");
    s.minutes = 9 * 60;
    stepEvents(s);
    assert.equal(s.event.status, "prompt");
    return s;
  };
  assert.equal(EVENT_DEFS.rival_pricewar.choices.length, 3);

  const hold = mk();
  const base = marketShare(hold);
  assert.equal(chooseEvent(hold, "hold").result, "rival_hold");
  assert.equal(feeMult(hold, "starter"), 1);

  const match = mk();
  chooseEvent(match, "match");
  assert.ok(rivalMatch(match, "price"));
  assert.equal(feeMult(match, "starter"), RIVAL.priceWar.matchFee);
  assert.ok(marketShare(match) > base + 0.05, "matching wins the share back");

  const coupon = mk();
  const gold = coupon.gold;
  chooseEvent(coupon, "coupon");
  assert.equal(coupon.gold, gold - RIVAL.priceWar.couponCost);
  assert.equal(coupon.ledger.exp.event, RIVAL.priceWar.couponCost);
  assert.ok(marketShare(coupon) > base);
  assert.ok(marketShare(coupon) < marketShare(match));
  const c = spawnCustomerAt(coupon, starterSeat(), { profile: { crowd: "univ", game: "aos" } });
  assert.ok(c.why.coupon > 0);

  // 시간 초과 = 버티기
  const late = mk();
  late.minutes = late.event.deadline + 1;
  stepEvents(late);
  assert.equal(late.event.result, "rival_hold");
  assert.equal(respondPriceWar(createCleanState(), "nope"), "rival_hold");
});

test("builds: play-style perks trade one thing for another", () => {
  for (const id of ["ramenhouse", "premium", "turnover", "esports"]) assert.ok(PERKS.find((p) => p.id === id)?.build, id);
  const base = createCleanState();
  const z = ["starter"];
  const ramen = createCleanState(); equip(ramen, "ramenhouse");
  assert.equal(feeMult(ramen, "starter"), BALANCE.builds.ramenhouse.fee);
  const prem = createCleanState(); equip(prem, "premium");
  assert.equal(feeMult(prem, "starter"), BALANCE.builds.premium.fee);
  assert.ok(spawnRateMult(prem, z) < spawnRateMult(base, z));
  const turn = createCleanState(); equip(turn, "turnover");
  assert.ok(spawnRateMult(turn, z) > spawnRateMult(base, z));
  const origRandom = Math.random;
  Math.random = () => 0.5;
  try {
    const p = { crowd: "univ", game: "block" };
    const a = spawnCustomerAt(base, starterSeat(), { profile: p });
    const b = spawnCustomerAt(turn, starterSeat(), { profile: p });
    // 박리다매 체류 배율은 BALANCE 에서 읽는다 (0.7 → 0.8 로 조정됨, 2026-12-02 특성 밸런스)
    assert.ok(Math.abs(b.stayDuration - a.stayDuration * BALANCE.builds.turnover.stay) < 1e-6);
    assert.ok(BALANCE.builds.turnover.stay < 1);
  } finally { Math.random = origRandom; }
  const es = createCleanState(); equip(es, "esports");
  assert.ok(trendWeight(es, es.market.trend.hot) > trendWeight(base, base.market.trend.hot));
  assert.ok(seatFit(es, "starter", es.market.trend.hot).fee > 1.2);
  const other = GAMES.find((g) => g.minTier === 1 && g.id !== es.market.trend.hot).id;
  assert.ok(seatFit(es, "starter", other).fee < 1);
});

test("relaxed mode: debt never closes the shop", () => {
  const hard = createCleanState();
  hard.gold = -900;
  assert.equal(previewBooks(hard).closure, true);
  const s = createCleanState({ relaxed: true });
  s.gold = -900;
  const sum = previewBooks(s);
  assert.equal(sum.closure, false);
  assert.equal(applyBooks(s, sum).closure, false);
  assert.ok(s.gold > BALANCE.debtLimit);
  const out = completeDay(s);
  assert.equal(out.closure, false);
  assert.equal(s.closure, null);
  assert.equal(startNewStore(s, {}).relaxed, true, "the mode carries to the next store");
});

test("save: v4 fields survive a round trip and old saves get defaults", () => {
  const s = createCleanState({ district: "campus", relaxed: true });
  s.level = 5;
  setZoneTheme(s, "starter", "study");
  const c = spawnCustomerAt(s, starterSeat(), { profile: { crowd: "univ", game: "study" } });
  bumpSat(s, c, "noise", -3.33333);
  const back = migrateSave(JSON.parse(serializeSave(s))).state;
  assert.equal(back.market.district, "campus");
  assert.equal(back.market.zoneTheme.starter, "study");
  assert.equal(back.relaxed, true);
  assert.equal(back.customers[0].game, "study");
  assert.equal(back.customers[0].why.noise, -3, "reasons are stored as integers");
  assert.equal(back.rival.status, "none");

  const raw = JSON.parse(serializeSave(s));
  delete raw.market; delete raw.rival; delete raw.relaxed;
  raw.day = 30;
  for (const cu of raw.customers) { delete cu.game; delete cu.crowd; delete cu.why; }
  const old = migrateSave(raw).state;
  assert.equal(old.market.district, "home");
  assert.ok(old.market.trend);
  assert.equal(old.relaxed, false);
  assert.equal(old.rival.announceDay, 30 + RIVAL.announceAfterDays, "old saves get a week before the rival shows up");
  let now = 0;
  for (let i = 0; i < 50; i++) { now += 200; stepSimulation(old, 0.2, now); } // 게임 정보 없는 손님도 문제없이 돈다
});

test("v4 modules contain no system emoji", () => {
  const pictographic = /\p{Extended_Pictographic}/u;
  for (const f of ["tycoon-market.mjs", "tycoon-rival.mjs"]) {
    assert.equal(pictographic.test(readFileSync(new URL(`public/${f}`, root), "utf8")), false, f);
  }
});
