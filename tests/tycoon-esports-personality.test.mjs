import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCleanState } from "../public/tycoon-engine.mjs";
import {
  ROLES, TRAITS, ensureEsports, foundTeam, recruit, releasePlayer, closeEsportsDay, traitBoosts,
} from "../public/tycoon-esports.mjs";
import { migrateSave, serializeSave } from "../public/tycoon-save.mjs";

const rank = (s, id) => { s.meta.shopRank = { id, reached: { [id]: s.day || 1 } }; };
let seed = 7;
const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

const teamOf5 = () => {
  const s = createCleanState();
  s.gold = 50_000;
  rank(s, "landmark");
  foundTeam(s, rng);
  for (let i = 0; i < 5; i++) recruit(s, "scout", null, rng);
  return s;
};

test("선수 개성: 영입하면 비어 있는 포지션이 겹치지 않게 채워지고 성향이 붙는다", () => {
  const s = teamOf5();
  const roles = s.esports.players.map((p) => p.role);
  assert.deepEqual([...roles].sort(), ROLES.map((r) => r.id).sort());
  for (const p of s.esports.players) assert.ok(TRAITS.some((t) => t.id === p.trait));
  // 한 명을 내보내고 새로 뽑으면 그 빈자리를 받는다
  const gone = s.esports.players[2];
  releasePlayer(s, gone.id);
  const r = recruit(s, "youth", null, rng);
  assert.equal(r.player.role, gone.role);
});

test("선수 개성: 옛 저장(포지션·성향 없음)은 불러올 때 채워지고, 다시 불러도 그대로", () => {
  const s = teamOf5();
  for (const p of s.esports.players) { delete p.role; delete p.trait; }
  ensureEsports(s);
  const first = s.esports.players.map((p) => `${p.role}/${p.trait}`);
  assert.equal(new Set(s.esports.players.map((p) => p.role)).size, 5);
  const again = migrateSave(JSON.parse(serializeSave(s))).state;
  ensureEsports(again);
  assert.deepEqual(again.esports.players.map((p) => `${p.role}/${p.trait}`), first);
});

test("선수 개성: 성향은 세트 상황에 따라 전력 ±1", () => {
  const s = teamOf5();
  s.day = 10;
  const set = (trait) => s.esports.players.forEach((p, i) => { p.trait = i === 0 ? trait : "grinder"; });
  set("clutch");
  assert.equal(traitBoosts(s, 1, 0, 0, false).total, 0);
  assert.equal(traitBoosts(s, 3, 1, 1, false).total, 1);
  set("nervous");
  assert.equal(traitBoosts(s, 1, 0, 0, false).total, -1);
  assert.equal(traitBoosts(s, 2, 1, 0, false).total, 1);
  set("comeback");
  assert.equal(traitBoosts(s, 2, 0, 1, false).total, 1);
  assert.equal(traitBoosts(s, 2, 1, 0, false).total, 0);
  set("mood");
  assert.equal(traitBoosts(s, 1, 0, 0, true).total, 1);
  set("loyal");
  s.esports.players[0].joinedDay = 1;
  assert.equal(traitBoosts(s, 1, 0, 0, false).total, 0);
  s.day = 60;
  assert.equal(traitBoosts(s, 1, 0, 0, false).total, 1);
});

test("선수 개성: 연습벌레는 훈련으로 더 많이 큰다", () => {
  const s = teamOf5();
  const [a, b] = s.esports.players;
  for (const p of [a, b]) { p.origin = "scout"; p.skill = 40; p.potential = 80; }
  a.trait = "grinder"; b.trait = "clutch";
  s.day = 3;
  closeEsportsDay(s, () => 0.99);
  assert.ok(a.skill - 40 > (b.skill - 40) * 1.15);
});

test("경기 결과 카드: 세트별 한 줄과 MVP가 기록에 남는다", () => {
  const s = teamOf5();
  s.day = 7;
  const rec = closeEsportsDay(s, rng);
  assert.ok(rec);
  assert.equal(rec.sets.length, rec.w + rec.l);
  assert.equal(rec.sets.filter((x) => x.win).length, rec.w);
  for (const st of rec.sets) assert.ok(typeof st.line === "string" && st.line.length > 4 && st.line.length <= 48);
  for (const st of rec.sets) if (!String(st.tag || "").startsWith("tactic")) assert.ok(s.esports.players.some((p) => p.id === st.pid), "세트 장면에 얼굴을 그릴 선수");
  assert.ok(s.esports.players.some((p) => p.id === rec.mvp.id));
  // 저장해도 남는다
  const again = migrateSave(JSON.parse(serializeSave(s))).state;
  assert.deepEqual(ensureEsports(again).history.at(-1).sets, rec.sets);
});

test("경기 결과 카드: 부전패는 세트·MVP 없이", () => {
  const s = teamOf5();
  releasePlayer(s, s.esports.players[0].id);
  s.day = 7;
  const rec = closeEsportsDay(s, rng);
  assert.equal(rec.forfeit, true);
  assert.deepEqual(rec.sets, []);
  assert.equal(rec.mvp, null);
});

test("화면: 시즌 점을 누르면 결과 카드, 선수 줄에 포지션·성향 칩", () => {
  const src = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(src, /function matchResultCard\(e, rec, reveal = false\)/);
  assert.match(src, /esportsMatchView = esportsMatchView === g\.day \? 0 : g\.day/);
  assert.match(src, /tv2-esp-tag is-role/);
  assert.match(src, /function espFace\(e, p, px = 30\)/, "결과 카드·MVP에 선수 얼굴");
  assert.match(src, /function tacticSection[\s\S]{0,1200}tv2-esp-duel/, "작전은 맞대결 그림으로");
  const css = readFileSync(new URL("../public/tycoon-v2.css", import.meta.url), "utf8");
  const block = css.slice(css.indexOf("/* 경기 결과 카드"), css.indexOf(".tv2-esp-tag.is-role"));
  assert.doesNotMatch(block, /animation|infinite/, "결과 카드 기본 모양엔 움직임 없음");
  // 연출은 막 펼칠 때·막 골랐을 때 한 번만, 흔들림 줄이기·움직임 줄이기면 끈다
  const fx = css.slice(css.indexOf("/* e스포츠 연출"), css.indexOf("/* 경기 결과 카드"));
  assert.ok(fx.length > 100);
  assert.doesNotMatch(fx, /infinite|alternate/);
  for (const m of fx.matchAll(/animation: tv2-esp-[\w-]+ ([\d.]+)s/g)) assert.ok(Number(m[1]) <= 0.4 || m[0].includes("ring") || m[0].includes("confetti"), m[0]);
  assert.match(fx, /html\.tv2-reduce-fx[^{]*\{ animation: none !important; \}/);
  assert.match(fx, /prefers-reduced-motion: reduce/);
  assert.match(src, /esportsRevealDay = 0;/, "다시 그릴 때 반복하지 않음");
});
