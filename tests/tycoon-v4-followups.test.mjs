// v4 후속 (docs/tycoon-v4-market.md 8장): 경쟁점 난이도 곡선 · 파티션 이득 · 코드 정리 · 첫 안내 · 3D 경쟁점/모니터 색
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BALANCE } from "../public/tycoon-balance.mjs";
import { GAMES } from "../public/tycoon-market.mjs";
import { RIVAL, dailyPressure, rivalOvernight, rivalInfo } from "../public/tycoon-rival.mjs";
import { createCleanState } from "../public/tycoon-engine.mjs";
import { GAME_SCREEN } from "../public/tycoon-renderer.js";
import { runLong, summarizeLong } from "../scripts/sim-balance.mjs";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const seq = (...vals) => { let i = 0; return () => vals[Math.min(i++, vals.length - 1)]; };

test("cleanup: e스포츠 성지 reads its numbers from BALANCE, and the dead spawn.peak is gone", () => {
  const market = read("public/tycoon-market.mjs");
  for (const k of ["hotWeight", "hotFee", "otherFee"]) assert.match(market, new RegExp(`BALANCE\\.builds\\.esports\\.${k}`));
  assert.ok(!/hasPerk\(state, "esports"\) \? 1\.5/.test(market), "no hard-coded 1.5");
  assert.equal(BALANCE.spawn.peak, undefined);
});

test("rival: the lead grows in proportion to share — a narrow edge still wins, slowly", () => {
  assert.equal(dailyPressure(RIVAL.winShare), 1);
  assert.equal(dailyPressure(0.9), 1);
  assert.equal(dailyPressure(RIVAL.loseShare), 0);
  assert.ok(Math.abs(dailyPressure((RIVAL.winShare + RIVAL.loseShare) / 2) - 0.5) < 1e-9);
  assert.equal(dailyPressure(0.1), -1);

  const s = createCleanState();
  s.day = 8; rivalOvernight(s, seq(0));
  s.day = 10; rivalOvernight(s, seq(0));
  s.rival.nextMoveDay = 999;
  s.rival.pressure = 2;
  s.day = 11; rivalOvernight(s, seq(0.99));
  const info = rivalInfo(s);
  assert.equal(typeof info.dailyPressure, "number");
  assert.ok(info.dailyPressure >= -1 && info.dailyPressure <= 1);
});

test("rival: a shop far ahead (≥ counterShare) makes the rival strike back sooner", () => {
  const s = createCleanState();
  s.day = 8; rivalOvernight(s, seq(0));
  s.day = 10; rivalOvernight(s, seq(0));
  s.zonePcTier.starter = 3; s.stats.served = 200; s.hearts = 400; s.rival.rep = 1.2;
  s.rival.nextMoveDay = 30;
  s.day = 11; rivalOvernight(s, seq(0.99));
  assert.equal(s.rival.nextMoveDay, 12, "counter-move pulled to tomorrow");
});

test("long run (50 days): skill decides the rival fight — full play wins fast, half play wins late or not at all", () => {
  const full = summarizeLong(runLong({ days: 50, seed: 7, play: "full" }).rows);
  assert.equal(full.closedStore, false);
  const r1 = full.rivals[0];
  assert.ok(r1 && r1.closeDay && r1.closeDay - r1.openDay >= 6 && r1.closeDay - r1.openDay <= 10, `full #1 ${JSON.stringify(r1)}`);
  assert.ok(full.beaten >= 2, "a well-run shop also beats the 2nd chain");

  // 절반 플레이는 50일 안에 시드에 따라 20%쯤 폐업한다(main도 같음, 12-14 시드 90개 실측). 이 테스트는 경쟁점 싸움을 보는 것이라
  // 살아남는 시드를 쓴다. 12-14 미션 2개로 바꾸며 난수 순서가 달라져 시드 11이 46일에 폐업 쪽으로 넘어가 시드 17로 옮김
  const half = summarizeLong(runLong({ days: 50, seed: 17, play: "half" }).rows);
  assert.equal(half.closedStore, false);
  // 1호점까지 걸린 날: 한 시드는 9~11일 사이에서 흔들려(main 기준 시드 9 = 9일) 시드 5개의 중앙값으로 본다
  const halfDays = [7, 9, 11, 13, 15].map((seed) => {
    const r = summarizeLong(runLong({ days: 30, seed, play: "half" }).rows).rivals[0];
    return r?.closeDay ? r.closeDay - r.openDay : 99;
  }).sort((a, b) => a - b);
  // 12-09 운영비 선불 개편 뒤 시드 10개 실측: 완벽 6~7일, 절반 9~13일(둘은 30일 안에 못 이김)
  assert.ok(halfDays[2] >= 9 && halfDays[2] > r1.closeDay - r1.openDay + 1, `half #1 takes clearly longer (median of 5 seeds): ${halfDays.join(",")}`);
  // 2호점: 절반 플레이는 못 이기거나, 이겨도 완벽 플레이보다 확실히 오래 걸린다 (끈기 있게 버티면 결국 이길 수는 있다)
  const f2 = full.rivals[1], h2 = half.rivals[1];
  if (h2?.closeDay) assert.ok(h2.closeDay - h2.openDay >= (f2.closeDay - f2.openDay) + 5, `half #2 ${JSON.stringify(h2)} vs full #2 ${JSON.stringify(f2)}`);
});

test("3D: every game has a monitor colour, the rival building follows its state, the guild table has no X-shaped partitions", () => {
  for (const g of GAMES) {
    assert.ok(GAME_SCREEN[g.id]?.screen && GAME_SCREEN[g.id]?.ui, g.id);
  }
  const src = read("public/tycoon-renderer.js");
  assert.match(src, /function rivalBuilding\(b, rv, night, day\)/);
  for (const status of ['"announced"', '"closed"']) assert.ok(src.includes(`rv.status === ${status}`), status);
  assert.match(src, /rivalKey = rv && !rv\.disabled/);
  assert.match(src, /round: zone\.id === "guild"/, "guild seats are drawn as round-table seats");
  assert.match(src, /function pcSeatModel[\s\S]*?if \(!o\.round\) \{[\s\S]*?파티션/, "round-table seats skip the partition");
  assert.match(src, /const seatGuest = new Map\(\)/, "seat→guest lookup reuses one Map (no per-frame allocation)");
  assert.match(read("public/tycoon-v2.js"), /GAME_SCREEN\[g\.id\]/, "briefing shows the colour legend");
});

test("rival campaign: spend gold for a few days of appeal, priced by rival level, with a cooldown", async () => {
  const { startCampaign, canStartCampaign, campaignCost, marketShare } = await import("../public/tycoon-rival.mjs");
  const s = createCleanState();
  assert.equal(canStartCampaign(s).reason, "none", "no rival yet");
  s.day = 8; rivalOvernight(s, seq(0));
  s.day = 10; rivalOvernight(s, seq(0));
  s.gold = 0;
  assert.equal(canStartCampaign(s).reason, "gold");
  s.gold = 10_000;
  const before = marketShare(s);
  const cost = campaignCost(s);
  assert.equal(cost, RIVAL.campaign.baseCost + RIVAL.campaign.perLevel * s.rival.level);
  const res = startCampaign(s);
  assert.ok(res.ok);
  assert.equal(s.gold, 10_000 - cost);
  assert.ok(marketShare(s) > before, "campaign raises my share");
  assert.equal(canStartCampaign(s).reason, "active");
  s.day = res.until + 1;
  assert.equal(canStartCampaign(s).reason, "cooldown");
  s.day = res.until + RIVAL.campaign.cooldown + 1;
  assert.ok(canStartCampaign(s).ok);
  assert.match(read("public/tycoon-v2.js"), /startCampaign\(state\)/, "the rival card has a campaign button");
});

test("long run (80 days): a maxed shop can beat the 3rd chain with campaigns (no impossible wall)", () => {
  const s = summarizeLong(runLong({ days: 80, seed: 7, play: "full" }).rows);
  const r3 = s.rivals.find((r) => r.level === 3);
  assert.ok(r3?.closeDay, `3rd chain beaten: ${JSON.stringify(s.rivals)}`);
  assert.ok(r3.closeDay - r3.openDay >= 8, "but it is a real fight");
});

test("fair opening: a game two tiers above the shop always turns away; in the opening days one tier short mostly does too", async () => {
  const { rollArrival, FIT, GAMES: G } = await import("../public/tycoon-market.mjs");
  const pickGame = () => {
    const s = createCleanState();
    s.econ.openDay = 1; s.day = 1;
    return s;
  };
  // Lv.3 게임(치킨 대소동) 손님은 Lv.1 매장에선 판정 난수와 상관없이 항상 돌아간다 → 놓친 손님으로만 집계
  const s = pickGame();
  for (let i = 0; i < 200; i++) rollArrival(s, Math.random);
  assert.ok(s.market.missed.br > 0, "some Lv.3 guests showed up and were counted as missed");
  assert.equal(FIT.openingDays, 2);
  assert.ok(FIT.openingTurnAway > FIT.turnAwayChance);
  // 첫날 앉는 손님 중 Lv.3 게임 손님은 없다
  const seated = [];
  for (let i = 0; i < 300; i++) seated.push(rollArrival(pickGame(), Math.random).game);
  assert.ok(!seated.includes("br"), "no Lv.3-game guest sits in a Lv.1 shop");
  assert.ok(G.some((g) => g.id === "br" && g.minTier === 3));
});

test("first-time hints: each new v4 system explains itself once, saved in meta.hints", () => {
  const ui = read("public/tycoon-v2.js");
  for (const id of ["open", "spec", "missed", "trend", "noise", "theme", "rival"]) assert.ok(ui.includes(`id: "${id}"`), id);
  assert.match(ui, /id: "open", icon: "play", phase: "prep"/, "day-1 prep card points at 영업 시작");
  assert.match(ui, /classList\.toggle\("is-nudge"/, "영업 시작 pulses until the first day");
  assert.match(ui, /meta\.hints\[hint\.id\] = state\.day/);
  assert.match(ui, /checkCoachHints\(\);/);
  assert.match(read("public/tycoon-v2.css"), /\.tv2-coach\s*\{/);
});
