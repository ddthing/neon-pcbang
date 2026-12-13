import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { hasBatchim, josa, pickJosa } from "../public/tycoon-ko.mjs";
import { findPath, isWalkablePixel, worldToTile } from "../public/tycoon-pathfind.mjs";
import {
  ZONES, ENTRANCE, KITCHEN_ANCHOR,
  createCleanState, getStateNavGrid, getSeatDef, spawnCustomerAt,
  assignBossMove, assignBossTask, isRepairActivelyAssigned,
  hireOrUpgradeStaff, stepSimulation, talkToNpc,
} from "../public/tycoon-engine.mjs";
import { serializeSave, migrateSave } from "../public/tycoon-save.mjs";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");

// ── 1. 한국어 조사 유틸 ─────────────────────────────────
test("Phase A: Korean josa utility handles batchim, non-batchim, rieul, digits, and punctuation", () => {
  assert.equal(hasBatchim("메뉴"), false);
  assert.equal(hasBatchim("요금제"), false);
  assert.equal(hasBatchim("모찌"), false);
  assert.equal(hasBatchim("민지"), false);
  assert.equal(hasBatchim("지훈"), true);
  assert.equal(hasBatchim("라면"), true);
  assert.equal(hasBatchim("PC방"), true);
  assert.equal(hasBatchim("재고 선구매·트렌드·세트 메뉴"), false);

  assert.equal(josa("메뉴", "은/는"), "메뉴는");
  assert.equal(josa("요금제", "은/는"), "요금제는");
  assert.equal(josa("심야 영업", "은/는"), "심야 영업은");
  assert.equal(josa("모찌", "와/과"), "모찌와");
  assert.equal(josa("지훈", "와/과"), "지훈과");
  assert.equal(josa("손님", "이/가"), "손님이");
  assert.equal(josa("알바", "이/가"), "알바가");
  assert.equal(josa("컵라면", "을/를"), "컵라면을");
  assert.equal(josa("아이스티", "을/를"), "아이스티를");
  assert.equal(josa("서울", "으로/로"), "서울로");
  assert.equal(josa("부산", "으로/로"), "부산으로");
  assert.equal(pickJosa("Lv.3", "은/는"), "은");
  assert.equal(pickJosa("Lv.2", "은/는"), "는");
});

test("Phase A: zero hardcoded 은(는)/와(과)/을(를)/이(가) strings left in tycoon runtime", () => {
  const re = /\(는\)|\(가\)|\(를\)|\(과\)|\(로\)/;
  for (const file of ["public/tycoon-v2.js", "public/tycoon-engine.mjs", "public/app.js", "app/cafe.html"]) {
    assert.equal(re.test(read(file)), false, `${file} must not contain raw (는)/(과)/(를) templates`);
  }
});

// ── 2. A* 그리드 길찾기 ─────────────────────────────────
test("Phase A: A* pathfinding routes around locked zone fences and reaches all 31 seats when unlocked", () => {
  const state = createCleanState();
  // starter 만 해금된 상태에서 잠긴 guild 구역(218..378, 216..376) 중앙을 가로질러 좌측 복도(x=208, y=280)에서 스타터(x=464, y=280)로 이동
  const grid = getStateNavGrid(state);
  const guildCenter = { x: 298, y: 296 };
  assert.equal(isWalkablePixel(grid, guildCenter.x, guildCenter.y), false, "locked guild zone interior must be blocked");

  const path = findPath(grid, 208, 280, 464, 280);
  assert.ok(path.length >= 2, "detour path must have multiple waypoints");
  const guildRect = ZONES.find((z) => z.id === "guild").rect;
  for (const wp of path) {
    const insideLocked = wp.x > guildRect.x + 8 && wp.x < guildRect.x + guildRect.w - 8
      && wp.y > guildRect.y + 8 && wp.y < guildRect.y + guildRect.h - 8;
    assert.equal(insideLocked, false, `waypoint (${wp.x},${wp.y}) must not pass through locked guild fence`);
  }

  // 모든 6개 구역 해금 시 31석 모두 출입구·키친에서 도달 가능해야 함
  state.unlockedZones = ZONES.map((z) => z.id);
  const fullGrid = getStateNavGrid(state);
  for (const z of ZONES) {
    for (const s of z.seats) {
      const fromEnt = findPath(fullGrid, ENTRANCE.x, ENTRANCE.y, s.x, s.y);
      const last = fromEnt[fromEnt.length - 1];
      assert.ok(Math.hypot(last.x - s.x, last.y - s.y) <= 20, `seat ${s.id} reachable from entrance`);
      const fromKit = findPath(fullGrid, KITCHEN_ANCHOR.x, KITCHEN_ANCHOR.y, s.x, s.y);
      const lastK = fromKit[fromKit.length - 1];
      assert.ok(Math.hypot(lastK.x - s.x, lastK.y - s.y) <= 20, `seat ${s.id} reachable from kitchen`);
    }
  }
});

test("Phase A: clicking inside a blocked area snaps boss path to nearest walkable perimeter tile", () => {
  const state = createCleanState();
  const res = assignBossMove(state, 520, 488); // inside COUNTER_BOX
  assert.equal(res.ok, true);
  const grid = getStateNavGrid(state);
  const t = worldToTile(state.boss.targetX, state.boss.targetY);
  assert.equal(isWalkablePixel(grid, t.tx * 16 + 8, t.ty * 16 + 8), true, "boss snapped target must be walkable");
});

// ── 3. 블루스크린 수리 타이머 일시정지 & 도보 수리/청소 완료 ──
test("Phase A: dispatching boss to a bluescreen pauses customer timeout and repairs on arrival", () => {
  const state = createCleanState();
  state.unlockedZones.push("vip");
  const seat = getSeatDef("vp-0");
  const c = spawnCustomerAt(state, seat);
  c.state = "sitting";
  c.x = seat.x;
  c.y = seat.y;
  c.stayDuration = 20;
  c.elapsed = 19.5; // 거의 퇴장 직전!
  c.needChecked = true;
  c.extendAsked = true; // 이 테스트는 수리만 본다 (12-13 시간 충전 질문은 끔)
  c.sat = 35;
  state.seatStates[seat.id].need = "repair";

  // 사장님은 멀리 카운터 쪽(420, 486)에 있음 -> 수리 지시
  const assigned = assignBossTask(state, { kind: "repair", seatId: seat.id });
  assert.equal(assigned.ok, true);
  assert.equal(state.seatStates[seat.id].repairLockedBy, "boss");
  assert.equal(isRepairActivelyAssigned(state, seat.id), true);

  // 여러 스텝 시뮬레이션: 사장님이 걸어가는 동안 손님이 타임아웃으로 튕기면 안 됨!
  for (let i = 0; i < 60; i++) {
    stepSimulation(state, 0.1);
    if (state.seatStates[seat.id].need === null) break;
  }

  assert.equal(state.seatStates[seat.id].need, null, "boss walked via A* and completed repair");
  assert.equal(state.ledger.repaired, 1);
  assert.equal(state.ledger.lostBy.repair, 0, "must NOT fail/refund mid-walk");
  assert.equal(state.boss.task, null);
});

test("Phase A: tech_squirrel dispatch also pauses bluescreen timeout until repair finishes", () => {
  const state = createCleanState();
  state.gold = 2000;
  state.unlockedZones.push("solo");
  hireOrUpgradeStaff(state, "tech_squirrel");
  const seat = getSeatDef("so-0");
  const c = spawnCustomerAt(state, seat);
  c.state = "sitting";
  c.x = seat.x;
  c.y = seat.y;
  c.stayDuration = 20;
  c.elapsed = 19.7;
  c.needChecked = true;
  state.seatStates[seat.id].need = "repair";

  // 다람쥐가 매점(432, 492)에서 1인 부스(48, 120)까지 걸어가 수리 완료할 때까지
  for (let i = 0; i < 160; i++) {
    stepSimulation(state, 0.1);
    if (state.seatStates[seat.id].need === null) break;
  }

  assert.equal(state.seatStates[seat.id].need, null, "tech_squirrel reached far seat and repaired it");
  assert.equal(state.ledger.repaired, 1);
  assert.equal(state.ledger.lostBy.repair, 0, "squirrel dispatch must pause repair timeout");
});

// ── 4. 대화 1일 1회 제한 & 백드롭/하트 UI 구조 ──────────
test("Phase A: talkToNpc grants friendship once per day and backdrop/ESC/heart UI markup is wired", () => {
  const state = createCleanState();
  const first = talkToNpc(state, "town:mochi");
  assert.equal(first.firstToday, true);
  assert.equal(first.hearts, 2);
  const second = talkToNpc(state, "town:mochi");
  assert.equal(second.firstToday, false);
  assert.equal(second.hearts, 2);

  // 세이브 직렬화 시 임시 A* path는 제거되어 크기가 비대해지지 않음
  assignBossMove(state, 100, 100);
  const raw = JSON.parse(serializeSave(state));
  assert.equal(raw.boss.path, undefined);
  const restored = migrateSave(raw);
  assert.ok(Array.isArray(restored.state.boss.path));

  // HTML/CSS/JS에 백드롭, ESC, 대화 완료 비활성화, 하트 버튼이 존재
  const html = read("app/cafe.html");
  assert.match(html, /id="tv2-backdrop"/);
  assert.match(html, /<button[^>]+id="tv2-dlg-hearts"/);
  const js = read("public/tycoon-v2.js");
  assert.match(js, /talkBtn.disabled = talkedToday;/); // 대화 완료는 버튼 비활성 + aria-label (버튼 글자는 고정, 12-08)
  assert.match(js, /tv2-backdrop/);
  assert.match(js, /e\.key === "Escape"/);
});
