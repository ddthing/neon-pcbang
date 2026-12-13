import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCleanState, spawnCustomerAt } from "../public/tycoon-engine.mjs";
import { ESPORTS, ensureEsports, foundTeam, recruit, closeEsportsDay, nextOpponent, fanChance, esportsSpawnMult } from "../public/tycoon-esports.mjs";
import { SAT_REASONS } from "../public/tycoon-market.mjs";
import { migrateSave, serializeSave } from "../public/tycoon-save.mjs";

const rank = (s, id) => { s.meta.shopRank = { id, reached: { [id]: s.day || 1 } }; };
let seed = 9;
const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const teamOf5 = () => {
  const s = createCleanState();
  s.gold = 50_000;
  rank(s, "landmark");
  foundTeam(s, rng);
  for (let i = 0; i < 5; i++) recruit(s, "scout", null, rng);
  return s;
};
const F = ESPORTS.fans;

test("팬: 2:0 승리는 더 늘고, 라이벌전 승리는 두 배, 지면 조금 준다", () => {
  const s = teamOf5();
  s.esports.players.forEach((p) => { p.skill = 99; });
  s.day = 7;
  let rec = closeEsportsDay(s, () => 0.01);
  assert.equal(rec.fans, F.win + F.sweep);
  assert.equal(s.esports.fans, F.win + F.sweep);
  const t = teamOf5();
  t.esports.players.forEach((p) => { p.skill = 99; });
  t.day = 7;
  t.esports.h2h = { [nextOpponent(t)]: { w: 0, l: 1 } };
  rec = closeEsportsDay(t, () => 0.01);
  assert.equal(rec.fans, (F.win + F.sweep) * F.rivalMult);
  const u = teamOf5();
  u.esports.fans = 5;
  u.esports.players.forEach((p) => { p.skill = 1; });
  u.day = 7;
  rec = closeEsportsDay(u, () => 0.99);
  assert.equal(rec.fans, -5, "0 아래로는 안 내려감");
  assert.equal(u.esports.fans, 0);
});

test("팬: 저장에 남고, 손님 중 팬 비율·손님 수 보너스는 상한이 있다", () => {
  const s = teamOf5();
  s.esports.fans = 99999;
  ensureEsports(s);
  assert.equal(s.esports.fans, F.max);
  assert.equal(fanChance(s), F.shareMax);
  const back = migrateSave(JSON.parse(serializeSave(s))).state;
  assert.equal(ensureEsports(back).fans, F.max);
  s.esports.banners = 0;
  assert.ok(esportsSpawnMult(s) <= 1 + F.spawnMax + 1e-9);
  s.esports.fans = 0;
  assert.equal(fanChance(s), 0);
});

test("팬 손님: 팬이면 c.fan + 만족도 원인 「응원하는 팀」, 팬이 없으면 난수를 쓰지 않는다", () => {
  assert.equal(SAT_REASONS.fan, "응원하는 팀");
  const s = teamOf5();
  s.esports.fans = F.max;
  const seat = { id: "s1", zoneId: "starter" };
  const orig = Math.random;
  try {
    Math.random = () => 0;
    const c = spawnCustomerAt(s, seat);
    assert.equal(c?.fan ?? s.customers.at(-1)?.fan, true);
  } finally { Math.random = orig; }
  const src = readFileSync(new URL("../public/tycoon-engine.mjs", import.meta.url), "utf8");
  assert.match(src, /if \(fc > 0 && Math\.random\(\) < fc\) c\.fan = true;/);
  const r = readFileSync(new URL("../public/tycoon-renderer.js", import.meta.url), "utf8");
  assert.match(r, /c\.fan \? lookForFan\(c\.avatar, fanColor\)/);
});
