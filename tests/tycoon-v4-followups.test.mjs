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

  const half = summarizeLong(runLong({ days: 50, seed: 11, play: "half" }).rows);
  assert.equal(half.closedStore, false);
  const h1 = half.rivals[0];
  assert.ok(h1 && h1.closeDay && h1.closeDay - h1.openDay >= 10, `half #1 takes clearly longer: ${JSON.stringify(h1)}`);
  assert.ok(half.beaten <= 1, "half play does not also sweep the 2nd chain");
});

test("3D: every game has a monitor colour, the rival building follows its state, the guild table has no X-shaped partitions", () => {
  for (const g of GAMES) {
    assert.ok(GAME_SCREEN[g.id]?.screen && GAME_SCREEN[g.id]?.ui, g.id);
  }
  const src = read("public/tycoon-renderer.js");
  assert.match(src, /function rivalBuilding\(b, rv, night, day\)/);
  for (const status of ['"announced"', '"closed"']) assert.ok(src.includes(`rv.status === ${status}`), status);
  assert.match(src, /rivalKey = rv && !rv\.disabled/);
  assert.match(src, /if \(zone\.id !== "guild"\) \{\s*const pt = L\.partition;/);
  assert.match(src, /const seatGuest = new Map\(\)/, "seat→guest lookup reuses one Map (no per-frame allocation)");
  assert.match(read("public/tycoon-v2.js"), /GAME_SCREEN\[g\.id\]/, "briefing shows the colour legend");
});

test("first-time hints: each new v4 system explains itself once, saved in meta.hints", () => {
  const ui = read("public/tycoon-v2.js");
  for (const id of ["spec", "missed", "trend", "noise", "theme", "rival"]) assert.ok(ui.includes(`id: "${id}"`), id);
  assert.match(ui, /meta\.hints\[hint\.id\] = state\.day/);
  assert.match(ui, /checkCoachHints\(\);/);
  assert.match(read("public/tycoon-v2.css"), /\.tv2-coach\s*\{/);
});
