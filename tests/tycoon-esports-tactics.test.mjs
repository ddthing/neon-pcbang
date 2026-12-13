import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCleanState } from "../public/tycoon-engine.mjs";
import {
  TACTICS, OPP_STYLES, LEAGUE_TEAMS, ensureEsports, foundTeam, recruit, closeEsportsDay, nextOpponent,
  oppStyle, oppStyleOnDay, tacticDelta, setTactic,
} from "../public/tycoon-esports.mjs";
import { migrateSave, serializeSave } from "../public/tycoon-save.mjs";

const rank = (s, id) => { s.meta.shopRank = { id, reached: { [id]: s.day || 1 } }; };
let seed = 11;
const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const teamOf5 = () => {
  const s = createCleanState();
  s.gold = 50_000;
  rank(s, "landmark");
  foundTeam(s, rng);
  for (let i = 0; i < 5; i++) recruit(s, "scout", null, rng);
  return s;
};

test("작전: 셋 다 상대 스타일 하나에 +2, 하나에 −1, 균형은 늘 0 (가위바위보)", () => {
  for (const t of TACTICS) {
    const ds = OPP_STYLES.map((st) => tacticDelta(t.id, st.id));
    if (t.id === "balance") assert.deepEqual(ds, [0, 0, 0]);
    else assert.deepEqual([...ds].sort(), [-1, 0, 2]);
  }
  for (const st of OPP_STYLES) {
    assert.equal(TACTICS.filter((t) => tacticDelta(t.id, st.id) === 2).length, 1, `${st.id}를 이기는 작전은 하나`);
  }
});

test("작전: 리그 팀 스타일은 고르게 퍼져 있고, 가끔 바뀌는 날은 날짜로 정해진다", () => {
  const all = LEAGUE_TEAMS.flat().map((t) => oppStyle(t.id));
  for (const st of OPP_STYLES) assert.ok(all.includes(st.id));
  const id = LEAGUE_TEAMS[0][0].id;
  let switched = 0;
  for (let d = 7; d <= 7 * 200; d += 7) {
    assert.equal(oppStyleOnDay(id, d), oppStyleOnDay(id, d), "같은 날은 같은 스타일");
    if (oppStyleOnDay(id, d) !== oppStyle(id)) switched++;
  }
  assert.ok(switched > 20 && switched < 90, `바뀐 경기 ${switched}/200`);
});

test("작전: 기본은 균형, 고른 작전은 저장에 남고, 맞는 작전이면 이긴 세트가 늘어난다", () => {
  const s = teamOf5();
  assert.equal(s.esports.tactic, "balance");
  assert.equal(setTactic(s, "nope").ok, false);
  assert.equal(setTactic(s, "rush").ok, true);
  const back = migrateSave(JSON.parse(serializeSave(s))).state;
  assert.equal(ensureEsports(back).tactic, "rush");
  // 맞는 작전 vs 엇갈린 작전: 같은 난수로 여러 경기
  const run = (pick) => {
    let wins = 0;
    for (let k = 0; k < 120; k++) {
      const t = teamOf5();
      t.esports.players.forEach((p) => { p.skill = 40; p.trait = "grinder"; });
      t.day = 7 * (k + 1);
      t.esports.dayDone = 0;
      const style = oppStyleOnDay(nextOpponent(t), t.day);
      setTactic(t, TACTICS.find((x) => tacticDelta(x.id, style) === pick).id);
      let i = k * 3;
      const r = closeEsportsDay(t, () => [0.3, 0.5, 0.6, 0.45, 0.55][i++ % 5]);
      wins += r.sets.filter((x) => x.win).length;
      assert.equal(r.tDelta, pick);
    }
    return wins;
  };
  assert.ok(run(2) > run(-1));
});

test("작전: 결과 카드에 작전·상대 스타일, 화면에 작전 칩", () => {
  const s = teamOf5();
  s.day = 7;
  setTactic(s, "counter");
  const rec = closeEsportsDay(s, rng);
  assert.equal(rec.tactic, "counter");
  assert.ok(OPP_STYLES.some((x) => x.id === rec.style));
  assert.equal(rec.tDelta, tacticDelta("counter", rec.style));
  const src = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(src, /function tacticSection\(e, style\)/);
  assert.match(src, /setTactic\(state, t\.id\)/);
  // 작전 타일 간격 (12-13 사용자 「버튼이 딱 붙어 있다」): 맞대결 그림과 타일 사이·타일끼리 띄움, 좁은 폰은 2칸×2줄
  const css = readFileSync(new URL("../public/tycoon-v2.css", import.meta.url), "utf8");
  assert.match(css, /\.tv2-esp-tactic \{[^}]*gap: 12px/);
  assert.match(css, /\.tv2-esp-tactic-row \{[^}]*gap: 10px/);
  assert.match(css, /max-width: 360px\) \{ \.tv2-esp-tactic-row \{ grid-template-columns: repeat\(2, 1fr\)/);
});
