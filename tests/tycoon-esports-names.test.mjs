import test from "node:test";
import assert from "node:assert/strict";
import { createCleanState } from "../public/tycoon-engine.mjs";
import {
  ESPORTS, foundTeam, recruit, closeEsportsDay, LEAGUE_TEAMS, LEAGUE_STARS, leagueTeamName, leagueStarName,
  nextOpponent, renameEsports, resetEsportsNames, hasRenamedEsports, openStove, oppLabel,
} from "../public/tycoon-esports.mjs";
import { checkName } from "../public/tycoon-names.mjs";
import { migrateSave, serializeSave } from "../public/tycoon-save.mjs";
import { teamSnapshot } from "../lib/cafe-esports-battle.mjs";

let seed = 7;
const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

const team = () => {
  const s = createCleanState();
  s.gold = 80_000;
  s.meta.shopRank = { id: "landmark", reached: { landmark: 1 } };
  foundTeam(s, rng);
  for (let i = 0; i < 5; i++) recruit(s, "scout", null, rng);
  return s;
};

test("리그 이름: 프로 리그는 사용자 확정 연상 목록 10팀·11선수, 실제 팀명·선수명은 없다", () => {
  const pro = LEAGUE_TEAMS[2].map((t) => t.name);
  assert.deepEqual(pro, ["레드 왕조", "골드 젠", "이글스 게이밍", "롤러코스터 게이밍", "블루 드래곤", "타이거즈 게이밍", "매운맛 포스", "초록 사자", "피어리스", "쌍화 게이밍"]);
  assert.equal(LEAGUE_STARS.length, 11);
  const all = [...LEAGUE_TEAMS.flat().map((t) => t.name), ...LEAGUE_STARS.map((p) => p.name)].join(" ");
  for (const real of ["T1", "젠지", "Gen.G", "한화", "KT", "DRX", "디플러스", "농심", "브리온", "광동", "페이커", "쵸비", "구마유시", "케리아", "제우스", "룰러", "데프트", "피넛", "캐니언", "쇼메이커"]) {
    assert.ok(!all.includes(real), real);
  }
  // 번개 PC존(경쟁점)과 헷갈리는 「번개 게이밍」은 없다
  assert.ok(!LEAGUE_TEAMS.flat().some((t) => t.name.startsWith("번개")));
  for (const p of LEAGUE_STARS) assert.ok(LEAGUE_TEAMS[2].some((t) => t.id === p.team), p.id);
});

test("이름 검사: 글자 수·쓸 수 있는 글자·금칙어", () => {
  assert.deepEqual(checkName("  레드   왕조 "), { ok: true, name: "레드 왕조" });
  assert.equal(checkName("").reason, "empty");
  assert.equal(checkName("가".repeat(13)).reason, "long");
  assert.equal(checkName("<b>팀</b>").reason, "chars");
  assert.equal(checkName("씨 발 팀").reason, "bad");
  assert.equal(checkName("Fuck team").reason, "bad");
  assert.equal(checkName("팀-1 !_·").ok, true);
});

test("이름 바꾸기: 우리 팀·우리 선수·리그 팀·리그 선수, 중복 허용, 기본 이름으로 되돌리기", () => {
  const s = team();
  const e = s.esports;
  const orig = e.name;
  const p0 = e.players[0];
  const pName = p0.name;
  assert.equal(hasRenamedEsports(s), false);
  assert.equal(renameEsports(s, "team", null, "우리 동네 최강").ok, true);
  assert.equal(renameEsports(s, "player", p0.id, "알파카").ok, true); // 리그 선수와 같은 이름도 허용
  assert.equal(renameEsports(s, "league", "pro_red", "빨간 왕국").ok, true);
  assert.equal(renameEsports(s, "star", "st_god", "골목의 신").ok, true);
  assert.equal(renameEsports(s, "league", "pro_gold", "빨간 왕국").ok, true); // 중복 기본 허용
  assert.equal(renameEsports(s, "league", "nope", "팀").ok, false);
  assert.equal(renameEsports(s, "team", null, "병신팀").reason, "bad");
  assert.equal(e.name, "우리 동네 최강");
  assert.equal(p0.name, "알파카");
  assert.equal(leagueTeamName(s, "pro_red"), "빨간 왕국");
  assert.equal(leagueStarName(s, "st_god"), "골목의 신");
  // 저장·불러오기 뒤에도 그대로
  const back = migrateSave(JSON.parse(serializeSave(s))).state;
  assert.equal(back.esports.name, "우리 동네 최강");
  assert.equal(back.esports.players[0].name, "알파카");
  assert.equal(leagueTeamName(back, "pro_red"), "빨간 왕국");
  assert.equal(leagueStarName(back, "st_god"), "골목의 신");
  assert.equal(hasRenamedEsports(back), true);
  // 되돌리기
  resetEsportsNames(s);
  assert.equal(e.name, orig);
  assert.equal(p0.name, pName);
  assert.equal(leagueTeamName(s, "pro_red"), "레드 왕조");
  assert.equal(leagueStarName(s, "st_god"), "협곡의 신");
  assert.equal(hasRenamedEsports(s), false);
});

test("바꾼 이름이 경기 결과·다음 상대·이적 제안·유저 배틀 스냅샷에 반영된다", () => {
  const s = team();
  const e = s.esports;
  e.tier = 2;
  for (const t of LEAGUE_TEAMS[2]) renameEsports(s, "league", t.id, `바뀐${t.id.slice(4, 8)}`);
  renameEsports(s, "star", "st_god", "골목의 신");
  const oppId = nextOpponent(s);
  assert.ok(LEAGUE_TEAMS[2].some((t) => t.id === oppId));
  s.day = 7;
  s.events = [];
  const rec = closeEsportsDay(s, rng);
  assert.equal(rec.oppId, oppId);
  assert.equal(rec.opp, leagueTeamName(s, oppId));
  assert.ok(s.events.some((ev) => ev.text.includes(leagueTeamName(s, oppId))));
  if (oppId === "pro_red") assert.ok(s.events.some((ev) => ev.text.includes("골목의 신")));
  // 경기 뒤 이름을 또 바꿔도 기록 표시(oppLabel)는 지금 이름
  renameEsports(s, "league", oppId, "또 바뀐 팀");
  assert.equal(oppLabel(s, rec), "또 바뀐 팀");
  // 이적 제안 팀
  for (const p of e.players) { p.skill = 95; p.joinedDay = -100; }
  e.season = { no: 2, played: 4, wins: 3 };
  const st = openStove(s, rng);
  for (const o of st.offers) assert.ok(o.teamId && oppLabel(s, o) === leagueTeamName(s, o.teamId));
  // 유저 배틀 스냅샷: 바꾼 팀 이름 그대로, 금칙어 섞인 이름은 서버가 막는다
  renameEsports(s, "team", null, "골목 최강");
  s.day = 40;
  assert.equal(teamSnapshot(JSON.stringify(s), 40)?.team, "골목 최강");
  const bad = JSON.parse(JSON.stringify(s));
  bad.esports.name = "개새끼들";
  assert.equal(teamSnapshot(JSON.stringify(bad), 40)?.team, "e스포츠 팀");
});

test("다음 상대는 시즌·경기 순서로 정해지고 지금 리그 안에서 돈다", () => {
  const s = team();
  const seen = new Set();
  for (let played = 0; played < ESPORTS.season; played++) {
    s.esports.season.played = played;
    seen.add(nextOpponent(s));
  }
  assert.equal(seen.size, ESPORTS.season);
  for (const id of seen) assert.ok(LEAGUE_TEAMS[0].some((t) => t.id === id));
});
