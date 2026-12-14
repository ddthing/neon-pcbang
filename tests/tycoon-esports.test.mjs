import test from "node:test";
import assert from "node:assert/strict";
import { createCleanState, completeDay } from "../public/tycoon-engine.mjs";
import {
  ESPORTS, ensureEsports, isEsportsOpen, canFoundTeam, foundTeam, canRecruit, recruit, releasePlayer,
  esportsDailySalary, teamPower, closeEsportsDay, isLeagueDay, esportsSpawnMult, winChance,
} from "../public/tycoon-esports.mjs";
import { computeFixedCosts } from "../public/tycoon-economy.mjs";
import { migrateSave, serializeSave } from "../public/tycoon-save.mjs";

const rank = (s, id) => { s.meta.shopRank = { id, reached: { [id]: s.day || 1 } }; };
let seed = 1;
const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const fixed = (v) => () => v;

const teamOf5 = () => {
  const s = createCleanState();
  s.gold = 50_000;
  rank(s, "landmark");
  foundTeam(s, rng);
  for (let i = 0; i < 5; i++) recruit(s, i < 2 ? "youth" : "scout", null, rng);
  return s;
};

test("e스포츠: 지역 대표부터 창단, 선수는 5명까지, 영입·방출", () => {
  const s = createCleanState();
  s.gold = 50_000;
  rank(s, "hotspot");
  assert.equal(isEsportsOpen(s), false);
  assert.equal(canFoundTeam(s).reason, "rank");
  rank(s, "landmark");
  const g0 = s.gold;
  assert.equal(foundTeam(s, rng).ok, true);
  assert.equal(s.gold, g0 - ESPORTS.foundCost);
  assert.equal(canFoundTeam(s).reason, "already");
  for (let i = 0; i < 5; i++) assert.equal(recruit(s, "youth", null, rng).ok, true);
  assert.equal(canRecruit(s, "scout").reason, "full");
  const id = s.esports.players[0].id;
  assert.equal(releasePlayer(s, id).ok, true);
  assert.equal(s.esports.players.length, 4);
  assert.equal(teamPower(s), 0, "5명이 안 되면 전력 0 (부전패)");
});

test("e스포츠: 연봉은 정산 인건비에 잡히고, 매일 훈련으로 잠재력까지 자란다", () => {
  const s = teamOf5();
  s.econ.openDay = 1; s.day = 3;
  const sal = esportsDailySalary(s);
  assert.ok(sal > 0);
  const withTeam = computeFixedCosts(s).wage;
  s.esports.founded = false;
  assert.equal(Math.round(withTeam - computeFixedCosts(s).wage), Math.round(sal * computeFixedCosts(s).grace.fixed) || sal);
  s.esports.founded = true;
  const before = s.esports.players.map((p) => p.skill);
  s.day = 4;
  closeEsportsDay(s, fixed(0.99));
  closeEsportsDay(s, fixed(0.99)); // 같은 날 두 번 불러도 한 번만
  s.esports.players.forEach((p, i) => {
    assert.ok(p.skill > before[i] && p.skill <= p.potential);
  });
  const once = s.esports.players.map((p) => p.skill);
  for (let d = 5; d < 28; d++) { s.day = d; closeEsportsDay(s, fixed(0.99)); } // 시즌 끝(나이 하락) 전까지
  s.esports.players.forEach((p, i) => assert.ok(p.skill >= once[i] && p.skill <= p.potential + 1e-9));
});

test("e스포츠: 7일마다 리그 경기, 4경기 시즌 성적으로 승강·프로 우승 배너", () => {
  const s = teamOf5();
  s.day = 7;
  assert.equal(isLeagueDay(s), true);
  for (const p of s.esports.players) { p.skill = 99; p.potential = 99; }
  const gold = s.gold;
  const rec = closeEsportsDay(s, fixed(0.01));
  assert.equal(rec.win, true);
  assert.equal(rec.w, 2);
  assert.ok(s.gold > gold, "상금");
  assert.ok(esportsSpawnMult(s) === 1, "이긴 당일은 아직");
  s.day = 8;
  assert.ok(esportsSpawnMult(s) > 1.04, "이긴 다음 날 손님 +5%");
  // 한 시즌 전승 → 세미프로 승격 (배너는 프로에서만)
  for (const d of [14, 21, 28]) { s.day = d; closeEsportsDay(s, fixed(0.01)); }
  assert.equal(s.esports.tier, 1);
  assert.equal(s.esports.banners, 0);
  for (const d of [35, 42, 49, 56]) { s.day = d; closeEsportsDay(s, fixed(0.01)); }
  assert.equal(s.esports.tier, 2);
  for (const d of [63, 70, 77, 84]) { s.day = d; closeEsportsDay(s, fixed(0.01)); }
  assert.equal(s.esports.banners, 1, "프로 리그 3승 이상 → 우승 배너");
  // 전패 시즌 → 강등
  for (const p of s.esports.players) p.skill = 1;
  for (const d of [91, 98, 105, 112]) { s.day = d; closeEsportsDay(s, fixed(0.99)); }
  assert.equal(s.esports.tier, 1);
  assert.ok(winChance(80, 74) > 0.5 && winChance(60, 74) < 0.2);
});

test("e스포츠: 단골 중에 숨은 재능이 나타나 3일 안에 영입할 수 있다", () => {
  const s = teamOf5();
  releasePlayer(s, s.esports.players[0].id);
  s.meta.unlocks.regulars = ["town:minji"];
  s.day = 5;
  closeEsportsDay(s, fixed(0.01));
  assert.equal(s.esports.talents.length, 1);
  assert.equal(s.esports.talents[0].name, "민지");
  assert.equal(recruit(s, "talent", s.esports.talents[0].id, rng).ok, true);
  assert.equal(s.esports.players.at(-1).origin, "talent");
  assert.equal(s.esports.talents.length, 0);
});

test("e스포츠: 저장·불러오기에서 팀이 남고, 옛 저장도 빈 팀으로 채워진다", () => {
  const s = teamOf5();
  const back = migrateSave(JSON.parse(serializeSave(s))).state;
  assert.equal(back.esports.founded, true);
  assert.equal(back.esports.players.length, 5);
  const old = JSON.parse(serializeSave(createCleanState()));
  delete old.esports;
  const m = migrateSave(old).state;
  assert.equal(ensureEsports(m).founded, false);
  // 정산 흐름에서도 깨지지 않는다
  s.day = 7;
  completeDay(s, { nextPhase: "prep" });
  assert.equal(s.esports.history.length, 1);
});

test("e스포츠 화면: 경영 탭이 아니라 게시판 탭 안 「e스포츠 팀」, 선수는 알바처럼 얼굴이 보인다", async () => {
  const { readFileSync } = await import("node:fs");
  const html = readFileSync(new URL("../app/cafe.html", import.meta.url), "utf8");
  assert.match(html, /data-tab="board" data-group="board achv esports"/);
  const ui = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(ui, /activeTab === "esports"\) \{\s+title\.textContent = "e스포츠 상주 팀";\s+renderEsportsCard\(body\);/);
  assert.doesNotMatch(ui, /renderRivalCard\(body\);\s+renderEsportsCard\(body\);/, "경영 탭에서는 뺀다");
  assert.match(ui, /paintChibi\(cvs, p\.avatar, \{ role: "customer"/);
});

test("e스포츠 장비·유니폼: 장비 단계마다 전력 +1, 유니폼 색 저장, 우승하면 무늬", async () => {
  const { buyGear, gearInfo, gearPower, setTeamColor, teamPattern, TEAM_COLORS } = await import("../public/tycoon-esports.mjs");
  const s = teamOf5();
  const p0 = teamPower(s);
  for (let i = 0; i < 3; i++) assert.equal(buyGear(s, "keyboard").ok, true);
  assert.equal(gearInfo(s, "keyboard").maxed, true);
  assert.equal(buyGear(s, "keyboard").ok, false);
  assert.equal(buyGear(s, "chair").ok, true);
  assert.equal(gearPower(s), 4);
  assert.ok(Math.abs(teamPower(s) - p0 - 4) < 1e-9);
  assert.equal(setTeamColor(s, "mint").ok, true);
  assert.equal(setTeamColor(s, "nope").ok, false);
  assert.equal(TEAM_COLORS.length >= 6, true);
  assert.equal(teamPattern(s.esports), 0);
  s.esports.banners = 1;
  assert.equal(teamPattern(s.esports), 1);
  const back = migrateSave(JSON.parse(serializeSave(s))).state;
  assert.equal(back.esports.color, "mint");
  assert.equal(back.esports.gear.keyboard, 3);
  // 대회 중 아레나 앞 5석은 우리 팀 유니폼, 명소 이상 PC Lv.1 경고가 브리핑에 있다
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../public/tycoon-renderer.js", import.meta.url), "utf8");
  assert.match(src, /lookForPlayer\(player\.avatar, team\.color, teamPattern\(team\)\)/);
  const ui = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(ui, /function lowPcWarning\(\)/);
});

test("화면 시각화: 브리핑·등급·경쟁점·구역·메뉴·알바 설명이 줄글 대신 칩", async () => {
  const { readFileSync } = await import("node:fs");
  const ui = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.doesNotMatch(ui, /업그레이드 시 요금 ×/);
  assert.doesNotMatch(ui, /추가 고용 시 \+50%\/\+100%\)<\/p>/);
  assert.doesNotMatch(ui, /`등급 혜택: /);
  assert.doesNotMatch(ui, /`손님 흐름: \$\{dist\.desc\}`/);
  assert.match(ui, /tv2-rival-pips/);
  assert.match(ui, /tv2-share-tick/);
  assert.match(ui, /function splitDescStats\(desc\)/);
});

test("아레나 우리 팀 5석: 산 장비·팀 깃발을 그리고, 장비·색·배너가 바뀌면 다시 그린다", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../public/tycoon-renderer.js", import.meta.url), "utf8");
  assert.match(src, /function arenaTeamKit\(b, state, bounds, night\)/);
  assert.match(src, /drawTeamGear\(b, "chair", gear\.chair \|\| 0, chairX, sz, Math\.PI \/ 2/);
  assert.match(src, /drawTeamBanner\(b, chairX, bounds\.cz - stD \* 0\.44, 0, \{ color, banners: team\.banners/);
  assert.match(src, /if \(z\.id === "esports_arena"\) arenaTeamKit\(b, state, bounds, night\);/);
  assert.match(src, /f3Key \+= `e\$\{e\.color\}/);
});

test("3층: 아레나 오른쪽 리그 상대 팀 장비·깃발(우리 색과 다름), 계단에서 스튜디오·아레나로 가는 카펫", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../public/tycoon-renderer.js", import.meta.url), "utf8");
  assert.match(src, /export function opponentTeamColor\(team\)/);
  assert.match(src, /drawTeamGear\(b, "chair", oppLv, oChairX, sz, -Math\.PI \/ 2/);
  assert.match(src, /const F3_RUNNERS = \[/);
  assert.match(src, /stairs\(b, 1\);\s+f3Runners\(b, state\);/);
  // 상대 색 함수는 렌더러 모듈 밖에서도 같은 규칙: 우리 색과 겹치지 않는다
  const { TEAM_COLORS } = await import("../public/tycoon-esports.mjs");
  const fn = src.match(/export function opponentTeamColor\(team\) \{([\s\S]*?)\n\}/)[1];
  const opponentTeamColor = new Function("TEAM_COLORS", "team", fn);
  for (const c of TEAM_COLORS) for (let no = 1; no < 6; no++) for (let tier = 0; tier < 3; tier++) {
    assert.notEqual(opponentTeamColor(TEAM_COLORS, { color: c.id, season: { no }, tier }).id, c.id);
  }
});

test("3층 팬 라운지·벽 장식: 제미나이 소품을 왼쪽 아래와 벽에 놓는다", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../public/tycoon-renderer.js", import.meta.url), "utf8");
  for (const id of ["signature_wall", "fan_snack_bar", "merch_stall", "highlight_tv"]) assert.match(src, new RegExp(`\\["${id}", `));
  for (const id of ["pennant_string", "tourney_poster", "sponsor_banner", "neon_strip"]) assert.match(src, new RegExp(`drawRankFloorProp\\(b, "${id}"`));
  assert.match(src, /for \(const \[id, x, y, ry\] of F3_LOUNGE\) drawRankFloorProp/);
});

test("스토브리그: 시즌이 끝나면 다음 리그 날까지 재계약·FA·전지훈련(하나), 연봉은 계약 때 고정", async () => {
  const E = await import("../public/tycoon-esports.mjs");
  const s = teamOf5();
  const youth = s.esports.players[0];
  const sal0 = youth.salary;
  // 시즌 중에는 실력이 커도 연봉이 그대로 (계약 연봉)
  for (let d = 2; d < 28; d++) { s.day = d; E.closeEsportsDay(s, fixed(0.99)); }
  assert.ok(youth.skill > youth.signedSkill + 10, "유스는 한 시즌에 많이 큰다");
  assert.equal(youth.salary, sal0);
  assert.equal(E.isStoveOpen(s), false);
  s.day = 28;
  E.closeEsportsDay(s, fixed(0.99)); // 4번째 경기 → 시즌 종료
  assert.equal(s.esports.season.no, 2);
  s.day = 29;
  assert.equal(E.isStoveOpen(s), true);
  assert.equal(E.stoveDaysLeft(s), 6);
  const st = s.esports.stove;
  const r = st.resign.find((x) => x.id === youth.id);
  assert.ok(r && r.star && r.ask > r.from, "많이 큰 유스는 연봉 인상 요구(+15%)");
  assert.equal(r.ask, Math.round(E.salaryFor(youth.skill) * E.ESPORTS.stove.starPremium));
  assert.deepEqual(st.fa.map((f) => f.kind), ["veteran", "prospect", "value", "transfer"]);
  // 명단이 꽉 차면 FA 못 데려옴 → 보내고 영입
  assert.equal(E.canSignFreeAgent(s, st.fa[0].id).reason, "full");
  assert.equal(E.letPlayerGo(s, youth.id).ok, true);
  assert.equal(s.esports.players.length, 4);
  const g0 = s.gold, fee = st.fa[0].fee;
  assert.equal(E.signFreeAgent(s, st.fa[0].id).ok, true);
  assert.equal(s.gold, g0 - fee);
  assert.equal(s.esports.players.at(-1).origin, "fa");
  // 전지훈련은 하나만
  const p0 = E.teamPower(s);
  assert.equal(E.runCamp(s, "synergy").ok, true);
  assert.equal(E.teamPower(s), p0 + 2);
  assert.equal(E.canRunCamp(s, "skill").reason, "done");
  // 저장·불러오기에도 스토브리그가 남는다
  const back = migrateSave(JSON.parse(serializeSave(s))).state;
  assert.equal(ensureEsports(back).stove.fa.length, 3);
  assert.equal(back.esports.stove.camp, "synergy");
  // 다음 리그 날: 남은 재계약은 자동, 스토브리그 닫히고 경기
  const pending = s.esports.stove.resign.map((x) => [x.id, x.ask]);
  s.day = 35;
  const rec = E.closeEsportsDay(s, fixed(0.99));
  assert.ok(rec, "새 시즌 첫 경기");
  assert.equal(s.esports.stove, null);
  for (const [id, ask] of pending) assert.equal(s.esports.players.find((p) => p.id === id).salary, ask);
  assert.equal(E.campPower(s), 2, "호흡 캠프는 그 시즌 동안");
  for (const d of [42, 49, 56]) { s.day = d; E.closeEsportsDay(s, fixed(0.99)); }
  assert.equal(E.campPower(s), 0, "다음 시즌엔 사라짐");
  // 화면
  const { readFileSync } = await import("node:fs");
  const ui = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(ui, /if \(isStoveOpen\(state\)\) card\.append\(stoveSection\(e\)\);/);
});

test("스토브리그: 옛 저장 선수는 지금 실력 기준 연봉으로 계약된다", async () => {
  const E = await import("../public/tycoon-esports.mjs");
  const s = createCleanState();
  s.esports = { founded: true, players: [{ id: "p1", name: "a", skill: 50, potential: 70 }] };
  const e = E.ensureEsports(s);
  assert.equal(e.players[0].salary, E.salaryFor(50));
  assert.equal(e.players[0].signedSkill, 50);
  assert.equal(e.stove, null);
});

test("나이·이적·은퇴: 시즌마다 한 살, 28세부터 하락, 은퇴하면 코치·해설, 잘하는 선수엔 이적 제안", async () => {
  const E = await import("../public/tycoon-esports.mjs");
  const s = teamOf5();
  let [a, b, c] = s.esports.players;
  assert.ok(s.esports.players.every((p) => p.age >= 16 && p.age <= 25 && p.retireAge >= 30 && p.retireAge <= 32));
  a.age = 29; a.retireAge = 30; a.skill = 80; a.peak = 90; a.potential = 85;   // 이번 시즌 끝에 은퇴
  b.age = 28; b.retireAge = 32; b.skill = 70; b.potential = 80;                // 29세: 하락 (29−27)×2 = −4
  c.age = 20; c.skill = 95; c.potential = 96; c.joinedDay = -60; // 두 시즌 넘게 뛴 선수만 제안                                  // 상대(40)보다 훨씬 강함 → 이적 제안
  s.day = 28;
  s.esports.season.played = 3;
  E.closeEsportsDay(s, fixed(0.99));
  const st = s.esports.stove;
  const byId = (id) => s.esports.players.find((p) => p.id === id);
  b = byId(b.id); c = byId(c.id);
  assert.equal(s.esports.players.length, 4, "은퇴한 선수는 명단에서 빠진다");
  assert.equal(st.retired[0].id, a.id);
  assert.equal(b.age, 29);
  assert.ok(Math.abs(b.skill - (70 + 0 - 4)) < 3 && b.potential === b.skill, "하락기엔 실력이 줄고 더 안 큰다");
  assert.ok(st.offers.some((o) => o.id === c.id), "잘하는 어린 선수에게 이적 제안");
  // 해설로 남기면 다음 경기부터 중계 수입, 연봉에 해설 몫
  const sal0 = E.esportsDailySalary(s);
  assert.equal(E.assignRetired(s, a.id, "caster").ok, true);
  assert.equal(s.esports.caster.peak, 90);
  assert.equal(E.esportsDailySalary(s), sal0 + E.ESPORTS.staff.caster.salary);
  assert.equal(E.casterIncome(s), 80 + 90 * 2);
  // 이적 수락: 이적료 들어오고 선수는 떠남
  const o = st.offers.find((x) => x.id === c.id);
  const g0 = s.gold;
  assert.equal(E.acceptOffer(s, c.id).ok, true);
  assert.equal(s.gold, g0 + o.fee);
  assert.ok(!s.esports.players.some((p) => p.id === c.id));
  assert.ok(!st.resign.some((r) => r.id === c.id));
  // 코치: 훈련 속도 + (최대 30%)
  s.esports.coach = { name: "x", avatar: "010545", peak: 75, since: 1 };
  assert.equal(E.coachTrainBonus(s), 0.25);
  s.esports.coach.peak = 99;
  assert.equal(E.coachTrainBonus(s), 0.3);
  // 저장·불러오기
  const back = migrateSave(JSON.parse(serializeSave(s))).state;
  assert.equal(ensureEsports(back).caster.name, a.name);
  assert.equal(back.esports.coach.peak, 99);
  // 다음 경기: 선수 5명 채우고 중계 수입 받기
  E.signFreeAgent(s, st.fa[0].id); E.signFreeAgent(s, st.fa[1].id);
  s.day = 35;
  const rec = E.closeEsportsDay(s, fixed(0.99));
  assert.equal(rec.cast, 260);
  // 옛 저장 선수도 나이가 생긴다
  s.esports.players[0] = { id: "old1", name: "old", skill: 40, potential: 60 };
  const m = ensureEsports(s).players[0];
  assert.ok(m.age >= 20 && m.age <= 24 && m.retireAge >= 30);
});

test("이적 제안은 두 시즌 넘게 뛴 선수만, 보내거나 방출한 선수의 제안·재계약은 지워진다", async () => {
  const E = await import("../public/tycoon-esports.mjs");
  const s = teamOf5();
  for (const p of s.esports.players) { p.skill = 90; p.potential = 95; p.age = 20; }
  s.esports.players[0].joinedDay = -60;
  s.day = 28; s.esports.season.played = 3;
  E.closeEsportsDay(s, fixed(0.1));
  const st = s.esports.stove;
  assert.deepEqual(st.offers.map((o) => o.id), [s.esports.players[0].id], "새로 온 선수는 제안 없음");
  s.day = 29;
  const id = s.esports.players[0].id;
  st.resign.push({ id, from: 1, ask: 2, star: false });
  assert.equal(E.letPlayerGo(s, id).ok, true);
  assert.equal(s.esports.stove.offers.length, 0);
  assert.ok(!s.esports.stove.resign.some((r) => r.id === id));
});
