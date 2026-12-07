// 매점 경기 응원 메뉴 (12-07 사용자 확정 「중장기 유저가 돈을 쓰는 컨텐츠, 너무 잘 벌면 안 됨」)
// 아레나 매대 4종: 조리 없이 경기 중 관객이 자동 구매, 재료비 70% → 거의 본전. 선수단 회식: 이긴 날 쏘는 선택지.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCleanState } from "../public/tycoon-engine.mjs";
import * as F from "../public/tycoon-rank-floor.mjs";
import * as E from "../public/tycoon-esports.mjs";

const mk = (seed0) => { let seed = seed0; return () => (seed = (seed * 16807) % 2147483647) / 2147483647; };

function arenaShop({ stalls = [], expand = 3, team = true } = {}) {
  const rng = mk(7);
  const s = createCleanState();
  s.gold = 1e7;
  s.meta.shopRank = { id: "national", reached: { national: 1 } };
  s.dayPhase = "prep";
  F.buildRankZone(s, "esports_arena");
  for (let k = 0; k < expand; k++) F.expandRankZone(s, "esports_arena");
  if (team) { E.foundTeam(s, rng, "mint"); for (let i = 0; i < 5; i++) E.recruit(s, "scout", null, rng); }
  for (const id of stalls) assert.equal(F.unlockStall(s, id).ok, true, id);
  return { s, rng };
}

/** 대회 날 하루: 매대 매출, 매대 순이익(매출 − 재료비), 최대 관객 */
function matchDay(s, rng, day = 7) {
  s.day = day; s.dayPhase = "open";
  const g0 = s.gold, c0 = s.ledger.exp.cogs || 0;
  let peak = 0;
  for (let m = 600; m < 1440; m += 5) { s.minutes = m; F.stepRankFloor(s, 5, { rng }); peak = Math.max(peak, s.floors[3].crowd); }
  F.closeRankFloor(s);
  return { stall: s.floors[3].lastStall, cogs: (s.ledger.exp.cogs || 0) - c0, peak, gold: s.gold - g0 };
}

test("아레나 매대: 조건(아레나·증설·팀)과 해금비, 한 번만", () => {
  const { s } = arenaShop({ expand: 0, team: false });
  assert.equal(F.canUnlockStall(s, "nuggets").reason, "expand");
  assert.equal(F.canUnlockStall(s, "team_drink").reason, "team");
  const g0 = s.gold;
  assert.equal(F.unlockStall(s, "popcorn").ok, true);
  assert.equal(s.gold, g0 - 600);
  assert.equal(F.canUnlockStall(s, "popcorn").reason, "already");
  const none = createCleanState();
  assert.equal(F.canUnlockStall(none, "popcorn").reason, "arena");
  assert.deepEqual(F.ARENA_STALLS.map((x) => x.cost), [600, 900, 1200, 800]);
});

test("아레나 매대 밸런스: 경기 중에만 팔고 재료비 70% → 4종 다 해도 1주 순이익 150G 미만 (해금비 3,500G 회수 20주+), 관객은 는다", () => {
  const all = ["popcorn", "hotdog", "nuggets", "team_drink"];
  const base = arenaShop();
  const off = matchDay(base.s, base.rng);
  const on = arenaShop({ stalls: all });
  const r = matchDay(on.s, on.rng);
  assert.equal(off.stall, 0);
  assert.ok(r.stall > 150, `매대 매출 ${r.stall}`);
  assert.ok(Math.abs(r.cogs - r.stall * 0.7) < 2, "재료비 70%");
  const net = r.stall - r.cogs;
  assert.ok(net > 20 && net < 150, `대회 날 매대 순이익 ${Math.round(net)}`);
  assert.ok(3500 / net > 20, "해금비는 사실상 소진처");
  assert.ok(r.peak > off.peak, `관객 ${off.peak.toFixed(1)} → ${r.peak.toFixed(1)}`);
  // 평소 날엔 매대가 안 판다 (재료비만 나가는 함정 없음)
  const wk = matchDay(on.s, on.rng, 8);
  assert.equal(wk.stall, 0);
  assert.equal(wk.cogs, 0);
  // 저장·불러오기
  const f3 = F.ensureRankFloor({ floors: { 3: { stalls: { popcorn: true, bogus: true } } } });
  assert.equal(f3.stalls.popcorn, true);
  assert.equal(f3.stalls.hotdog, false);
});

test("선수단 회식: 이긴 날만 제안, 쏘면 다음 경기 전력 +2 한 번, 안 쏘면 다음 경기 전에 사라짐", () => {
  const { s } = arenaShop();
  for (const p of s.esports.players) { p.skill = 99; p.potential = 99; }
  s.day = 7;
  E.closeEsportsDay(s, () => 0.01);
  assert.ok(s.esports.feast, "이긴 날 회식 제안");
  assert.equal(s.esports.feast.cost, E.ESPORTS.feast.cost[0]);
  const p0 = E.teamPower(s);
  const g0 = s.gold;
  assert.equal(E.buyFeast(s).ok, true);
  assert.equal(s.gold, g0 - 150);
  assert.equal(E.teamPower(s), p0 + 2);
  assert.equal(E.canBuyFeast(s).reason, "none", "한 번만");
  s.day = 14;
  const rec = E.closeEsportsDay(s, () => 0.01);
  assert.equal(rec.fed, true);
  assert.equal(E.teamPower(s), p0, "다음 경기 뒤엔 사라짐");
  // 지면 제안 없음, 안 쏜 제안은 다음 경기 전에 사라짐
  assert.ok(s.esports.feast);
  for (const p of s.esports.players) p.skill = 1;
  s.day = 21;
  E.closeEsportsDay(s, () => 0.99);
  assert.equal(s.esports.feast, null);
});

test("아레나 매대 주간 효과(굿즈·입장료 포함): 어느 리그든 손해 없고, 프로 꽉 찬 관람석에서도 주 +200G 미만", () => {
  const all = ["popcorn", "hotdog", "nuggets", "team_drink"];
  const week = (stalls, tier) => {
    const { s, rng } = arenaShop({ stalls });
    s.esports.tier = tier;
    const g0 = s.gold;
    for (let d = 1; d <= 28; d++) { s.day = d; s.dayPhase = "open"; for (let m = 600; m < 1440; m += 5) { s.minutes = m; F.stepRankFloor(s, 5, { rng }); } F.closeRankFloor(s); }
    return (s.gold - g0) / 4;
  };
  for (const tier of [0, 2]) {
    const d = week(all, tier) - week([], tier); // 해금비는 측정 전에 냄 → 운영 효과만
    assert.ok(d >= 0 && d < 200, `리그 ${tier}: 주 ${Math.round(d)}G`);
  }
});

test("응원 메뉴 화면: 아레나 카드에 매대 4종, e스포츠 카드에 회식 쏘기, 응원 에이드는 팀 색 컵", () => {
  const ui = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(ui, /if \(built && !isStudio\) card\.append\(stallGrid\(\)\);/);
  assert.match(ui, /회식 쏘기 \(−\$\{fmtG\(e\.feast\.cost\)\}\)/);
  assert.match(ui, /rec\.id === "cheer_ade" && state\.esports\?\.founded/);
});
