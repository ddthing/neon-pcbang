import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCleanState } from "../public/tycoon-engine.mjs";
import { ensureEsports, foundTeam, recruit, releasePlayer, closeEsportsDay } from "../public/tycoon-esports.mjs";
import { migrateSave, serializeSave } from "../public/tycoon-save.mjs";

const rank = (s, id) => { s.meta.shopRank = { id, reached: { [id]: s.day || 1 } }; };
let seed = 5;
const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const teamOf5 = () => {
  const s = createCleanState();
  s.gold = 50_000;
  rank(s, "landmark");
  foundTeam(s, rng);
  for (let i = 0; i < 5; i++) recruit(s, "scout", null, rng);
  return s;
};

test("중계: 경기 알림에 승패·점수·시즌 결과를 쓰지 않는다 (중계에서 공개)", () => {
  for (let k = 0; k < 8; k++) {
    const s = teamOf5();
    s.esports.season.played = 3; // 이번 경기로 시즌이 끝나는 경우까지
    s.day = 7;
    s.events = [];
    const rec = closeEsportsDay(s, rng);
    const texts = s.events.map((ev) => ev.text).join(" / ");
    assert.doesNotMatch(texts, /승리|패배|\d:\d|시즌 \d+ 종료|우승|상금/, texts);
    const ev = s.events.find((x) => x.esportsMatch);
    assert.equal(ev.esportsMatch, rec.day);
    assert.ok(rec.seasonEnd, "시즌 결과는 기록에 남아 중계 끝에 보인다");
  }
});

test("중계: 부전패는 중계 없이 바로 알린다", () => {
  const s = teamOf5();
  releasePlayer(s, s.esports.players[0].id);
  s.day = 7;
  s.events = [];
  closeEsportsDay(s, rng);
  assert.ok(s.events.some((ev) => /부전패/.test(ev.text)));
  assert.ok(!s.events.some((ev) => ev.esportsMatch));
});

test("중계: 본 경기 표시 — 새 팀은 0, 옛 저장은 지난 경기를 본 것으로, 저장에 남는다", () => {
  const s = teamOf5();
  assert.equal(s.esports.seenMatchDay, 0);
  s.day = 7;
  closeEsportsDay(s, rng);
  ensureEsports(s);
  assert.equal(s.esports.seenMatchDay, 0, "경기가 끝나도 아직 안 본 것");
  s.esports.seenMatchDay = 7;
  const back = migrateSave(JSON.parse(serializeSave(s))).state;
  assert.equal(ensureEsports(back).seenMatchDay, 7);
  const old = teamOf5();
  old.day = 7;
  closeEsportsDay(old, rng);
  delete old.esports.seenMatchDay;
  assert.equal(ensureEsports(old).seenMatchDay, 7, "옛 저장은 지난 경기를 다시 틀지 않음");
});

test("중계 화면: 건너뛰기·Esc, 흔들림 줄이기면 바로 결과, 반복 없음", () => {
  const src = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  const fn = src.slice(src.indexOf("function openEsportsCast"), src.indexOf("/** 경기 결과 카드: 점수판"));
  const css0 = readFileSync(new URL("../public/tycoon-v2.css", import.meta.url), "utf8");
  assert.match(css0, /\.tv2-cast-stage \{[^}]*height: 150px/, "가운데 칸 높이 고정");
  assert.match(fn, /건너뛰기/);
  assert.match(fn, /Escape/);
  assert.match(fn, /tv2-reduce-fx[\s\S]{0,120}prefers-reduced-motion[\s\S]{0,40}showResult\(\); return;/);
  // 아래로 길어지지 않고 쪽을 넘긴다: 경기 → 결과 → (시즌 끝이면) 시상식, 버튼 한 자리
  assert.match(fn, /stage\.replaceChildren\(page\)/);
  assert.match(fn, /rec\.seasonMove \? "다음" : "확인"/);
  assert.doesNotMatch(fn, /panel\.scrollTo/);
  assert.doesNotMatch(fn, /setInterval/);
  assert.match(src, /newest\.day > e\.seenMatchDay/);
  assert.match(src, /ev\.esportsMatch[\s\S]{0,200}openSheet\("esports"\)/);
  const css = readFileSync(new URL("../public/tycoon-v2.css", import.meta.url), "utf8");
  const blk = css.slice(css.indexOf("/* 리그 중계 화면"), css.indexOf("/* 경기 결과 카드"));
  assert.doesNotMatch(blk, /infinite|alternate/);
  assert.match(blk, /html\.tv2-reduce-fx \.tv2-cast/);
});
