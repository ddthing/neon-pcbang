import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCleanState, completeDay, findNearestInteractable, STAIRS_POINT } from "../public/tycoon-engine.mjs";
import {
  RANK_FLOOR_ZONES, RANK_FLOOR_BY_ID, ensureRankFloor, isRankFloorOpen, canBuildRankZone, buildRankZone,
  isRankZoneActive, stepRankFloor, rankFloorDailyUpkeep, rankFloorSpawnMult, isTournamentDay, closeRankFloor, TOURNAMENT_EVERY,
  rankSeatCount, standSeatCount, rankExpandInfo, expandRankZone, STAND_TICKET, F3_ECON, STAND_ROW_SEATS, ARENA_STANDS,
} from "../public/tycoon-rank-floor.mjs";
import { switchFloor, nextFloor, ensureFloors } from "../public/tycoon-floors.mjs";
import { computeFixedCosts } from "../public/tycoon-economy.mjs";
import { migrateSave, serializeSave } from "../public/tycoon-save.mjs";
import { RANK_ZONE_PROPOSALS } from "../public/tycoon-rank-art.mjs";

const rank = (s, id) => { s.meta.shopRank = { id, reached: { [id]: s.day || 1 } }; };
const fixed = (v) => () => v;

test("3층: 제미나이 제안 수치(등급·좌석·비용·배율)를 그대로 쓰고, 구역은 3층 안에 겹치지 않는다", () => {
  assert.equal(RANK_FLOOR_ZONES.length, 2);
  for (const p of RANK_ZONE_PROPOSALS) {
    const z = RANK_FLOOR_BY_ID[p.id];
    assert.equal(z.reqTier, p.rankTier);
    assert.equal(z.cost, p.suggestedCost);
    assert.equal(z.baseSeats ?? z.seats.length, p.suggestedSeats, "처음 여는 자리 수는 제안값");
    assert.equal(z.mult, p.hourlyMultProposal);
    assert.equal(z.rect.w, p.tileW * 16);
    assert.equal(z.rect.h, p.tileH * 16);
    for (const s of z.seats) {
      assert.ok(s.x > z.rect.x && s.x < z.rect.x + z.rect.w && s.y > z.rect.y && s.y < z.rect.y + z.rect.h, `${p.id} seat inside`);
    }
  }
  const [a, b] = RANK_FLOOR_ZONES.map((z) => z.rect);
  assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x, "두 구역 가로로 떨어져 있음");
  for (const r of [a, b]) assert.ok(r.x >= 0 && r.x + r.w <= 800 && r.y >= 48 && r.y + r.h <= 560);
  // 계단 자리는 비워 둔다
  for (const r of [a, b]) assert.ok(!(STAIRS_POINT.x >= r.x && STAIRS_POINT.x <= r.x + r.w && STAIRS_POINT.y >= r.y && STAIRS_POINT.y <= r.y + r.h));
});

test("3층: 지역 대표부터 계단이 열리고, 아레나는 전국구에만 지을 수 있다", () => {
  const s = createCleanState();
  s.gold = 50_000;
  assert.equal(isRankFloorOpen(s), false);
  assert.equal(switchFloor(s, 3).ok, false);
  assert.equal(canBuildRankZone(s, "streaming_studio").reason, "rank");
  rank(s, "landmark");
  assert.equal(isRankFloorOpen(s), true);
  assert.equal(canBuildRankZone(s, "esports_arena").reason, "rank");
  const gold = s.gold;
  assert.equal(buildRankZone(s, "streaming_studio").ok, true);
  assert.equal(s.gold, gold - RANK_FLOOR_BY_ID.streaming_studio.cost);
  assert.equal(canBuildRankZone(s, "streaming_studio").reason, "already");
  rank(s, "national");
  assert.equal(buildRankZone(s, "esports_arena").ok, true);
  // 층 버튼: 2층이 닫혀 있으면 1층 ↔ 3층
  assert.equal(nextFloor(s), 3);
  assert.equal(switchFloor(s, 3).ok, true);
  assert.equal(s.activeFloor, 3);
  assert.equal(nextFloor(s), 1);
  // 3층에서는 계단만 상호작용, 1층 업무는 멈춘다
  s.boss.x = STAIRS_POINT.x; s.boss.y = STAIRS_POINT.y;
  assert.equal(findNearestInteractable(s)?.kind, "stairs");
  assert.equal(findNearestInteractable(s)?.toFloor, 1);
  // 등급이 내려가면 3층에 있다가도 1층으로, 구역은 쉼(유지비 없음)
  rank(s, "hotspot");
  ensureFloors(s);
  assert.equal(s.activeFloor, 1);
  assert.equal(isRankZoneActive(s, "streaming_studio"), false);
  assert.equal(rankFloorDailyUpkeep(s), 0);
});

test("3층: 손님이 앉으면 요금이 PC 매출로 들어오고, 유지비는 정산 관리비에 잡힌다", () => {
  const s = createCleanState();
  s.gold = 50_000;
  rank(s, "national");
  buildRankZone(s, "streaming_studio");
  buildRankZone(s, "esports_arena");
  s.day = 3; // 대회 날 아님
  s.minutes = 19 * 60;
  const pc0 = s.ledger.inc.pc || 0;
  stepRankFloor(s, 1, { rng: fixed(0) }); // rng 0 → 빈 자리마다 바로 착석
  const f3 = s.floors[3];
  assert.equal(f3.seats.streaming_studio.filter((x) => x.left > 0).length, 4);
  assert.equal(f3.seats.esports_arena.filter((x) => x.left > 0).length, 5, "평일 아레나는 한 팀(5석)만");
  const before = s.gold;
  stepRankFloor(s, 60, { rng: fixed(0.99) });
  // 평일 아레나는 연습석이라 대관료 F3_ECON.practiceFee 배, 관객은 입장료 + 응원 간식
  const expect = 4 * RANK_FLOOR_BY_ID.streaming_studio.hourly + 5 * RANK_FLOOR_BY_ID.esports_arena.hourly * F3_ECON.practiceFee;
  const ticketMax = standSeatCount(s) * (STAND_TICKET + F3_ECON.snack);
  const got = s.gold - before;
  assert.ok(got >= expect - 1 && got <= expect + ticketMax + 1, `1시간 요금 ${expect} + 관객 입장료(최대 ${ticketMax}) → ${got}`);
  assert.ok(s.floors[3].crowd > 0, "저녁이면 관람석에 관객이 앉는다");
  assert.ok((s.ledger.inc.pc || 0) - pc0 > expect - 1);
  assert.ok((s.ledger.inc.snack || 0) > 0, "관객 응원 간식은 매점 매출");
  assert.ok(rankFloorSpawnMult(s) > 1.05, "방송 중이면 1층 손님 +6%");
  s.econ.openDay = 1; s.day = 3; // 개업 유예(첫 2일) 지난 날
  const base = computeFixedCosts(s).maint;
  const upkeep = RANK_FLOOR_BY_ID.streaming_studio.upkeep + RANK_FLOOR_BY_ID.esports_arena.upkeep;
  assert.equal(rankFloorDailyUpkeep(s), upkeep);
  const saved = s.floors[3].built;
  s.floors[3].built = {};
  assert.equal(base - computeFixedCosts(s).maint, Math.round(upkeep * computeFixedCosts(s).grace.fixed), "정산 관리비에 3층 유지비 포함");
  s.floors[3].built = saved;
  // 마감하면 3층 손님은 모두 돌아간다
  completeDay(s, { nextPhase: "prep" });
  assert.equal(s.floors[3].seats.streaming_studio.every((x) => !(x.left > 0)), true);
  assert.ok(s.floors[3].lastEarned > 0);
});

test("3층: 7일마다 대회 날 저녁에는 아레나 10석이 다 차고 1층 손님도 는다", () => {
  const s = createCleanState();
  s.gold = 50_000;
  rank(s, "national");
  buildRankZone(s, "esports_arena");
  s.day = TOURNAMENT_EVERY * 2;
  assert.equal(isTournamentDay(s), true);
  s.minutes = 12 * 60;
  stepRankFloor(s, 1, { rng: fixed(0.999) });
  assert.equal(s.floors[3].seats.esports_arena.filter((x) => x.left > 0).length, 0, "대회는 저녁에만");
  s.minutes = 18 * 60;
  stepRankFloor(s, 1, { rng: fixed(0.999) });
  assert.equal(s.floors[3].seats.esports_arena.filter((x) => x.left > 0).length, 10);
  assert.ok(rankFloorSpawnMult(s) >= 1.12);
  closeRankFloor(s);
  closeRankFloor(s);
  assert.equal(s.floors[3].matches, 1, "같은 날 두 번 닫아도 대회는 한 번");
});

test("3층: 대회는 대회 날 17~23시에만 열린다 (관람객·전광판 연출 기준)", async () => {
  const { isMatchLive } = await import("../public/tycoon-rank-floor.mjs");
  const s = createCleanState();
  s.gold = 50_000;
  rank(s, "national");
  buildRankZone(s, "esports_arena");
  s.day = TOURNAMENT_EVERY;
  for (const [h, live] of [[16, false], [17, true], [22, true], [23, false]]) {
    s.minutes = h * 60;
    assert.equal(isMatchLive(s), live, `${h}시`);
  }
  s.day = TOURNAMENT_EVERY + 1;
  s.minutes = 18 * 60;
  assert.equal(isMatchLive(s), false, "대회 날이 아니면 없음");
});

test("3층: 저장·불러오기에서 지은 구역이 남는다", () => {
  const s = createCleanState();
  s.gold = 50_000;
  rank(s, "landmark");
  buildRankZone(s, "streaming_studio");
  const back = migrateSave(JSON.parse(serializeSave(s))).state;
  assert.equal(back.floors[3].built.streaming_studio, true);
  assert.equal(back.floors[3].built.esports_arena, false);
  // 3층이 없던 옛 저장도 문제없이 채워진다
  const old = JSON.parse(serializeSave(createCleanState()));
  delete old.floors[3];
  const m = migrateSave(old).state;
  assert.deepEqual(Object.keys(ensureRankFloor(m).built).sort(), ["esports_arena", "streaming_studio"]);
});

test("3층 화면: 렌더러가 제미나이 모델로 그리고, 손님은 의자에 앉아 있다", () => {
  const src = readFileSync(new URL("../public/tycoon-renderer.js", import.meta.url), "utf8");
  assert.match(src, /function floor3Static\(b, state, night\)/);
  assert.match(src, /drawRankZoneModel\(b, z\.id, bounds, \{ night, decorOnly: studio \}\)/);
  assert.match(src, /drawRankZoneConstruction\(b, z\.id, bounds, pick\)/);
  assert.match(src, /"sit", t \+ i \* 0\.6 \+ zi/);
  // 디자인 보강 (12-07 사용자 「둘 다 해 줘」): 칸막이·입구 아치·안내 러그·별빛 벽·전용 바닥·움직임
  assert.match(src, /zoneFence\(b, r, spec\.accent, night\)/);
  // 12-07 「가는 길 말고 자리를 늘려」: 안내 러그 대신 방송 부스·관람석
  assert.doesNotMatch(src, /F3_RUG_PATH/);
  assert.match(src, /if \(i < open\) studioPod\(/);
  // 제미나이 관람석 모델(12-07)로 교체 + 3층 소품 배치
  assert.match(src, /drawArenaStands\(b, \{ openRows: standSeatCount\(state\) \/ STAND_ROW_SEATS, night \}\)/);
  assert.match(src, /for \(const \[id, x, y, ry\] of F3_PROPS\) drawRankFloorProp\(/);
  assert.match(src, /drawRankFloorProp\(b, "bleachers"/);
  assert.match(src, /state\.activeFloor === 3 \? "stars" : wallOf\(state\)/);
  assert.match(src, /return F3_FLOOR;/);
  assert.match(src, /f3Motion\(b, state, now, t\);/);
  assert.match(src, /const match = isMatchLive\(state\);/);
  const ui = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(ui, /function confirmRankZoneBuild\(/, "3층 공사도 두 번 눌러야");
  assert.match(ui, /function confirmRankExpand\(/, "증설도 두 번 눌러야");
});

test("3층 증설: 스튜디오 방송 부스 4→8, 아레나 관람석 8→32, 영업 중엔 안 되고 유지비가 붙는다", () => {
  const s = createCleanState();
  s.gold = 100_000;
  rank(s, "national");
  buildRankZone(s, "streaming_studio");
  buildRankZone(s, "esports_arena");
  assert.equal(rankSeatCount(s, "streaming_studio"), 4);
  assert.equal(standSeatCount(s), STAND_ROW_SEATS);
  assert.equal(ARENA_STANDS.length, 32);
  const up0 = rankFloorDailyUpkeep(s);
  s.dayPhase = "open";
  assert.equal(expandRankZone(s, "streaming_studio").ok, false, "영업 중엔 공사 불가");
  s.dayPhase = "prep";
  for (let i = 0; i < 2; i++) assert.equal(expandRankZone(s, "streaming_studio").ok, true);
  assert.equal(rankSeatCount(s, "streaming_studio"), 8);
  assert.equal(rankExpandInfo(s, "streaming_studio").maxed, true);
  assert.equal(expandRankZone(s, "streaming_studio").ok, false);
  for (let i = 0; i < 3; i++) assert.equal(expandRankZone(s, "esports_arena").ok, true);
  assert.equal(standSeatCount(s), 32);
  const z = RANK_FLOOR_BY_ID;
  assert.equal(rankFloorDailyUpkeep(s) - up0, 2 * z.streaming_studio.expand.upkeep + 3 * z.esports_arena.expand.upkeep);
  // 8부스 모두 손님이 앉는다
  s.day = 3; s.minutes = 19 * 60; s.dayPhase = "open";
  stepRankFloor(s, 1, { rng: fixed(0) });
  assert.equal(s.floors[3].seats.streaming_studio.filter((x) => x.left > 0).length, 8);
  // 저장해도 증설은 남는다
  const back = migrateSave(JSON.parse(serializeSave(s))).state;
  assert.equal(rankSeatCount(back, "streaming_studio"), 8);
  assert.equal(standSeatCount(back), 32);
});

test("3층 밸런스: 평일엔 돈이 나가고 대회 날 크게 번다, 팀이 강할수록 주간 이익이 크다 (12-07 사용자 확정)", async () => {
  const E = await import("../public/tycoon-esports.mjs");
  let seed = 991;
  const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const week = (tier, off) => {
    const s = createCleanState(); s.gold = 1e7; rank(s, "national"); s.dayPhase = "prep";
    buildRankZone(s, "streaming_studio"); buildRankZone(s, "esports_arena");
    for (let k = 0; k < 6; k++) { expandRankZone(s, "streaming_studio"); expandRankZone(s, "esports_arena"); }
    E.foundTeam(s, rng, "mint");
    for (let i = 0; i < 5; i++) E.recruit(s, "scout", null, rng);
    const wd = [], md = [];
    for (let d = 1; d <= 28; d++) {
      s.esports.tier = tier;
      const pw = E.ESPORTS.tiers[tier].opp + off - E.gearPower(s) - 3;
      for (const p of s.esports.players) { p.skill = pw; p.potential = pw; }
      s.day = d; s.dayPhase = "open";
      let e = 0; const o0 = s.ledger.inc.other || 0, n0 = s.ledger.inc.snack || 0;
      for (let m = 600; m < 1440; m += 5) { s.minutes = m; e += stepRankFloor(s, 5, { rng }); }
      closeRankFloor(s); E.closeEsportsDay(s, rng);
      const net = e + (s.ledger.inc.snack - n0) + (s.ledger.inc.other - o0) - rankFloorDailyUpkeep(s) - E.esportsDailySalary(s);
      (d % 7 === 0 ? md : wd).push(net);
    }
    const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    return { wd: avg(wd), md: avg(md), wk: avg(wd) * 6 + avg(md) };
  };
  const ama = week(0, 0), pro = week(2, 8);
  assert.ok(ama.wd < -50 && ama.wd > -400, `평일 소모 ${Math.round(ama.wd)}`);
  assert.ok(pro.wd < -50 && pro.wd > -400, `평일 소모 ${Math.round(pro.wd)}`);
  assert.ok(pro.md > 2000 && pro.md < 4500, `프로 대회 날 ${Math.round(pro.md)}`);
  assert.ok(pro.wk > ama.wk + 600, `팀이 강할수록 주간 이익 ${Math.round(ama.wk)} → ${Math.round(pro.wk)}`);
  assert.ok(pro.wk < 3000, "3층이 돈의 중심이 되지 않게");
});
