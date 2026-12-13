import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCleanState } from "../public/tycoon-engine.mjs";
import {
  ESPORTS, ensureEsports, foundTeam, recruit, closeEsportsDay, nextOpponent, rivalId, headToHead, LEAGUE_TEAMS,
} from "../public/tycoon-esports.mjs";
import { migrateSave, serializeSave } from "../public/tycoon-save.mjs";

const rank = (s, id) => { s.meta.shopRank = { id, reached: { [id]: s.day || 1 } }; };
let seed = 3;
const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const teamOf5 = () => {
  const s = createCleanState();
  s.gold = 50_000;
  rank(s, "landmark");
  foundTeam(s, rng);
  for (let i = 0; i < 5; i++) recruit(s, "scout", null, rng);
  return s;
};

test("라이벌: 상대 전적에서 가장 밀리는 같은 리그 팀, 없으면 없음", () => {
  const s = teamOf5();
  const [a, b, c] = LEAGUE_TEAMS[0];
  assert.equal(rivalId(s), null);
  s.esports.h2h = { [a.id]: { w: 1, l: 1 }, [b.id]: { w: 0, l: 2 }, [c.id]: { w: 0, l: 1 }, nope: { w: 0, l: 9 } };
  ensureEsports(s);
  assert.equal(s.esports.h2h.nope, undefined, "없는 팀 id는 버림");
  assert.equal(rivalId(s), b.id);
  s.esports.tier = 1;
  assert.equal(rivalId(s), null, "다른 리그 팀은 라이벌이 아님");
  const back = migrateSave(JSON.parse(serializeSave(s))).state;
  assert.deepEqual(headToHead(back, b.id), { w: 0, l: 2 });
});

test("라이벌전: 이기면 상금 ×1.5, 전적을 따라잡으면 복수 성공", () => {
  const s = teamOf5();
  s.day = 7;
  const opp = nextOpponent(s);
  s.esports.h2h = { [opp]: { w: 0, l: 1 } };
  s.esports.players.forEach((p) => { p.skill = 99; });
  const rec = closeEsportsDay(s, () => 0.01);
  assert.equal(rec.rival, true);
  assert.equal(rec.win, true);
  assert.equal(rec.prize, Math.round(ESPORTS.tiers[0].prize * ESPORTS.rival.prize));
  assert.deepEqual(rec.h2h, { w: 1, l: 1 });
  assert.equal(rec.revenge, true);
  assert.equal(rivalId(s), null);
});

test("시상식: 시즌 마지막 경기에 시즌 MVP·승격/잔류/강등/우승이 기록된다", () => {
  const s = teamOf5();
  s.esports.players.forEach((p) => { p.skill = 99; });
  let rec;
  for (let k = 1; k <= ESPORTS.season; k++) { s.day = 7 * k; rec = closeEsportsDay(s, () => 0.01); }
  assert.equal(rec.seasonMove, "up");
  assert.equal(rec.seasonWins, ESPORTS.season);
  assert.ok(rec.seasonMvp);
  const p = s.esports.players.find((x) => x.id === rec.seasonMvp.id);
  assert.equal(p.seasonMvps, 1);
  assert.ok(rec.seasonMvp.n >= 1);
  // 잔류: 2승 2패
  const t = teamOf5();
  const seq = [0.01, 0.01, 0.99, 0.99];
  for (let k = 1; k <= ESPORTS.season; k++) { t.day = 7 * k; const v = seq[k - 1]; t.esports.players.forEach((x) => { x.skill = v < 0.5 ? 99 : 1; }); rec = closeEsportsDay(t, () => v); }
  assert.equal(rec.seasonMove, "stay");
});

test("화면: 다음 상대 라이벌 표시, 중계 라이벌전·복수 성공·시상식", () => {
  const src = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(src, /rivalId\(state\) === oppId/);
  assert.match(src, /라이벌전/);
  assert.match(src, /복수 성공!/);
  assert.match(src, /function seasonCeremony\(e, rec\)/);
  const css = readFileSync(new URL("../public/tycoon-v2.css", import.meta.url), "utf8");
  const blk = css.slice(css.indexOf("/* 라이벌·시즌 시상식"), css.indexOf("/* 경기 결과 카드"));
  assert.doesNotMatch(blk, /infinite|alternate/);
});
