// 12-13 사용자 「패치 데이 만들어」: 가끔 아침에 유행 게임 대규모 패치 → 오픈 준비 중 카운터에서 받아 두면 손님이 몰린다.
// 안 받아도 벌점은 작게(그 게임 손님 일부 「패치 대기」), 10:30이면 저절로, 수리 다람쥐가 있으면 문 열 때 알아서.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCleanState, spawnCustomerAt, getSeatDef, stepSimulation, assignBossTask, startBusinessDay, completeDay } from "../public/tycoon-engine.mjs";
import { PATCH_DAY, rollPatchDay, activePatch, patchPending, patchSitIssue } from "../public/tycoon-pcdesk.mjs";
import { trendWeight } from "../public/tycoon-market.mjs";

const ui = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");

function patchState(phase = "prep") {
  const s = createCleanState({ dayPhase: phase });
  s.market.patch = { day: s.day, game: s.market.trend.hot, done: false, early: false, by: null };
  return s;
}

test("패치 날짜: 4일차부터, 5일 이상 간격, 날짜로 정해져 누구에게나 같다", () => {
  const roll = () => { const m = {}; const out = []; for (let d = 1; d <= 90; d++) if (rollPatchDay(m, d, "aos")) out.push(d); return out; };
  const days = roll();
  assert.deepEqual(days, roll());
  assert.ok(days[0] >= PATCH_DAY.firstDay);
  for (let i = 1; i < days.length; i++) assert.ok(days[i] - days[i - 1] >= PATCH_DAY.minGap);
  assert.ok(days.length >= 8 && days.length <= 18, `90일에 ${days.length}번`);
});

test("완료 정산 뒤 패치 날이면 알림이 뜨고 결과에 실린다", () => {
  const s = createCleanState();
  let found = null;
  for (let i = 0; i < 12 && !found; i++) found = completeDay(s, { nextPhase: "prep" }).patchDay;
  assert.ok(found);
  assert.equal(activePatch(s)?.game, found.game);
  assert.ok(s.events.some((e) => String(e.toast || "").includes("대규모 패치")));
});

test("오픈 준비 중 사장님이 카운터에 가면 전 좌석 패치 → 그 게임 인기 ×1.35, 인기도", () => {
  const s = patchState("prep");
  const game = activePatch(s).game;
  const w0 = trendWeight(s, game);
  const h0 = s.hearts;
  assert.equal(assignBossTask(s, { kind: "patchday" }).ok, true);
  let now = 0;
  for (let i = 0; i < 400 && patchPending(s); i++) { now += 100; stepSimulation(s, 0.1, now); }
  const p = activePatch(s);
  assert.equal(p.done, true);
  assert.equal(p.early, true);
  assert.equal(p.by, "boss");
  assert.ok(Math.abs(trendWeight(s, game) - w0 * PATCH_DAY.weight) < 1e-9);
  assert.ok(s.hearts > h0);
  assert.equal(assignBossTask(s, { kind: "patchday" }).ok, false);
});

test("안 받고 열면: 그 게임 손님 일부만 「패치 대기」, 다른 게임 손님은 그대로, 10:30에 저절로 끝", () => {
  const s = patchState("open");
  const game = activePatch(s).game;
  let hit = 0, n = 0;
  for (let i = 0; i < 200; i++) if (patchSitIssue(s, { id: `c${i}`, game })) hit++, n++; else n++;
  assert.ok(hit / n > 0.3 && hit / n < 0.6, `${hit}/${n}`);
  assert.equal(patchSitIssue(s, { id: "c1", game: game === "aos" ? "rts" : "aos" }), false);
  // 실제 자리: 해시가 걸리는 손님을 앉힌다
  const seat = getSeatDef("st-0");
  const c = spawnCustomerAt(s, seat);
  c.game = game;
  for (let k = 0; !patchSitIssue(s, c) && k < 50; k++) c.id = `${c.id}x`;
  Object.assign(c, { state: "sitting", x: seat.x, y: seat.y, stayDuration: 40, elapsed: 1, needChecked: true, extendAsked: true });
  s.seatStates[seat.id].occupantId = c.id;
  stepSimulation(s, 0.1, 100);
  assert.equal(s.seatStates[seat.id].need, "repair");
  assert.equal(s.seatStates[seat.id].repairKind, "patch");
  s.minutes = PATCH_DAY.autoAt;
  stepSimulation(s, 0.1, 200);
  assert.equal(activePatch(s).done, true);
  assert.equal(activePatch(s).by, "auto");
});

test("수리 다람쥐가 있으면 문 열 때 알아서 받는다", () => {
  const s = patchState("prep");
  s.staffHired.tech_squirrel = 1;
  startBusinessDay(s);
  assert.equal(activePatch(s).by, "staff");
});

test("UI: 오픈 준비 중에도 「패치 받기」 칩만 보인다", () => {
  assert.match(ui, /\{ id: "patch", cls: "is-lavender", ico: "gear", prep: true, label: \(t\) => `\$\{gameDef\(t\.patch\.game\)\?\.name \|\| "게임"\} 패치 받기`/);
  assert.match(ui, /if \(hol \|\| \(prep && !patchPending\(state\) && !canTakeHoliday\(state\)\) \|\| state\.closure/);
  assert.match(ui, /const n = prep && !kind\.prep \? 0 : shown >= 3 \? 0 : kind\.count\(snap\);/);
});
