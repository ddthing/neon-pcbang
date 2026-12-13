// 협곡 챔피언십 결승 단체 관람 (한국 특화 날짜 이벤트, 사용자 확정 12-08):
// 11월 첫째 토요일 · 3일 전 예고 · 아레나 만석·매대 2배·중계 1.5배 / 아레나 없으면 유입 +10% · 한국 팀 진출 70%
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCleanState } from "../public/tycoon-engine.mjs";
import {
  FINALS, FINALS_OVERSEAS, finalsDay, finalsMatch, finalsTeams, finalsNotice, kdayActive, syncKdays, kdayEffects,
  stepFinals, finalsWatching, drainKdays, kdayBanner,
} from "../public/tycoon-kdays.mjs";
import { limitedActive } from "../public/tycoon-menu.mjs";
import { RECIPES } from "../public/tycoon-engine.mjs";

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
// 날짜 이벤트는 한국 시각 기준이다 (기기 시간대와 무관하게 같은 결과)
const at = (y, m, d, h = 12) => Date.UTC(y, m - 1, d, h - 9);

test("날짜: 11월 첫째 토요일 하루, 3일 전부터 예고", () => {
  assert.equal(FINALS.month, 11);
  for (const y of [2026, 2027, 2028, 2029, 2030]) {
    const d = finalsDay(y);
    assert.ok(d >= 1 && d <= 7);
    assert.equal(new Date(y, 10, d).getDay(), 6, `${y}년 토요일`);
    assert.equal(kdayActive(at(y, 11, d)), "finals");
    assert.notEqual(kdayActive(at(y, 11, d + 7)), "finals");
  }
  assert.equal(finalsDay(2027), 6);
  assert.deepEqual(finalsNotice(at(2027, 11, 3)), { dday: 3, day: 6 });
  assert.equal(finalsNotice(at(2027, 11, 5)).dday, 1);
  assert.equal(finalsNotice(at(2027, 11, 2)), null, "4일 전엔 아직");
  assert.equal(finalsNotice(at(2027, 11, 6)), null, "당일은 예고가 아니라 이벤트");
  assert.match(read("public/tycoon-v2.js"), /const fn = finalsNotice\(Date\.now\(\)\);/, "준비 화면 예고 한 줄");
});

test("대진: 해마다 고정, 한국 팀 진출 약 70%, 해외끼리는 겹치지 않음, 실존 팀명 없음", () => {
  assert.deepEqual(finalsMatch(2027), finalsMatch(2027));
  let korea = 0;
  for (let y = 2000; y < 3000; y++) {
    const m = finalsMatch(y);
    if (m.korea) korea++;
    const t = finalsTeams(m, ["레드 왕조", "골드 젠"]);
    assert.notEqual(t.home, t.away);
    assert.equal(t.koreaWon, m.korea && m.homeWins);
  }
  assert.ok(korea > 640 && korea < 760, `한국 팀 진출 ${korea}/1000`);
  for (const bad of ["T1", "젠지", "G2", "Fnatic", "징동", "웨이보", "Team Liquid"]) assert.ok(!FINALS_OVERSEAS.some((n) => n.includes(bad)), bad);
});

function finalsState(y = 2027) {
  const s = createCleanState();
  syncKdays(s, at(y, 11, finalsDay(y)));
  s.dayPhase = "open";
  return s;
}

test("결승 날: 아레나 없으면 유입 +10%, 응원 메뉴 판매, 배너 한 줄", () => {
  const s = finalsState();
  assert.equal(s.kdays.active, "finals");
  assert.equal(kdayEffects(s, { arena: false }).spawnMult, FINALS.spawnNoArena);
  assert.equal(kdayEffects(s, { arena: true }).spawnMult, 1, "아레나가 있으면 아레나에서 번다");
  const chicken = RECIPES.find((r) => r.id === "cheer_chicken");
  assert.ok(limitedActive(s, chicken));
  assert.deepEqual(kdayBanner(s), { kind: "finals", strong: "협곡 결승", text: "오늘 저녁 다 같이 봐요" });
  const off = createCleanState();
  syncKdays(off, at(2027, 11, 20));
  assert.equal(kdayEffects(off, { arena: false }).spawnMult, 1);
});

test("관람: 17~23시에만, 시작 때 한 번 응원(한국 팀이면 인기도 +30), 끝나면 한 번 결과", () => {
  let y = 2027;
  while (!finalsMatch(y).korea || !finalsMatch(y).homeWins) y++;
  const s = finalsState(y);
  s.minutes = 16 * 60;
  assert.equal(finalsWatching(s), false);
  assert.equal(stepFinals(s), null);
  s.customers = [{ state: "sitting", x: 10, y: 20 }, { state: "entering", x: 0, y: 0 }];
  s.minutes = 17 * 60 + 5;
  assert.equal(finalsWatching(s), true);
  const h0 = s.hearts || 0;
  assert.equal(stepFinals(s), "start");
  assert.equal(s.hearts, h0 + FINALS.cheerHearts);
  assert.equal(s.events.filter((e) => String(e.id).startsWith("ev-finals-cheer")).length, 1, "앉은 손님만 환호");
  assert.equal(stepFinals(s), null, "한 번만");
  s.minutes = 23 * 60 + 1;
  assert.equal(stepFinals(s), "result");
  assert.equal(s.hearts, h0 + FINALS.cheerHearts + FINALS.winHearts);
  assert.equal(stepFinals(s), null);
  s.minutes = 17 * 60 + 5;
  assert.equal(stepFinals(s), null, "게임 하루가 또 지나도 그해엔 다시 안 함");
  const q = drainKdays(s).map((e) => e.kind);
  assert.deepEqual(q, ["finals-start", "finals-result"]);
});

test("아레나: 관람 중 만석·매대 2배, 해설 중계 1.5배, 입구 큰 스크린", () => {
  const rf = read("public/tycoon-rank-floor.mjs");
  assert.match(rf, /if \(finalsWatching\(state\)\) return 1;/);
  assert.match(rf, /\(watch \? FINALS\.arenaStall : 1\)/);
  assert.equal(FINALS.arenaStall, 2);
  assert.equal(FINALS.caster, 1.5);
  assert.match(read("public/tycoon-esports.mjs"), /state\.kdays\?\.active === "finals" \? FINALS\.caster : 1/);
  const r = read("public/tycoon-renderer.js");
  assert.match(r, /themeId === "finals"/);
  assert.match(r, /"협곡 결승 단체 관람"/);
});
