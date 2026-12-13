// 12-13 사용자 「PC방 특징이 약해, 거의 식당 같아」: ① 시간 충전·연장 ② PC 문제 여러 종류(고치는 곳이 다름)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  createCleanState, spawnCustomerAt, getSeatDef, stepSimulation, assignBossTask, resolveExtend, resolveSeatAction,
  COUNTER_CHECKOUT_POINT,
} from "../public/tycoon-engine.mjs";
import { EXTEND, PC_ISSUES, issueDef, pickIssue, extendChance } from "../public/tycoon-pcdesk.mjs";

const ui = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
const renderer = readFileSync(new URL("../public/tycoon-renderer.js", import.meta.url), "utf8");

/** 자리에 앉은 손님 한 명 (다른 주문·고장·연장 질문은 끔) */
function seated(seatId = "st-0") {
  const s = createCleanState();
  s.dayPhase = "open";
  const seat = getSeatDef(seatId);
  const c = spawnCustomerAt(s, seat);
  Object.assign(c, { state: "sitting", x: seat.x, y: seat.y, stayDuration: 20, elapsed: 5, needChecked: true, extendAsked: true });
  s.boss.x = 420; s.boss.y = 486;
  return { s, seat, c, ss: s.seatStates[seat.id] };
}
const nearCounter = (s) => Math.hypot(COUNTER_CHECKOUT_POINT.x - s.boss.x, COUNTER_CHECKOUT_POINT.y - s.boss.y) <= 30;

test("PC 문제 5종: 고치는 곳이 자리·카운터 원격·예비품 셋으로 나뉘고, 옛 저장(종류 없음)은 블루스크린", () => {
  assert.deepEqual(PC_ISSUES.map((d) => d.id), ["bluescreen", "lag", "patch", "login", "headset"]);
  assert.deepEqual([...new Set(PC_ISSUES.map((d) => d.route))].sort(), ["counter", "fetch", "seat"]);
  assert.equal(issueDef(undefined).id, "bluescreen");
  assert.equal(issueDef("nope").id, "bluescreen");
  assert.equal(pickIssue(0), "bluescreen");
  assert.equal(pickIssue(0.999), "headset");
  const seen = new Set();
  for (let i = 0; i < 100; i++) seen.add(pickIssue(i / 100));
  assert.equal(seen.size, 5);
});

test("시간 충전: 체류의 35%만큼 더 머물고, 다시 출출해질 수 있으며, 요금은 퇴장 때 쓴 만큼", () => {
  const { s, c, ss } = seated();
  ss.need = "extend";
  const before = c.stayDuration;
  const res = resolveExtend(s, "st-0");
  assert.equal(res.ok, true);
  assert.equal(ss.need, null);
  assert.ok(Math.abs(c.stayDuration - before * (1 + EXTEND.addRatio)) < 1e-9);
  assert.equal(c.needChecked, false, "한 번 더 주문·고장 판정");
  assert.equal(c.extendRoll, true);
  assert.equal(s.ledger.extended, 1);
  assert.equal(resolveExtend(s, "st-0").ok, false, "두 번은 안 됨");
  // 단골·오래 머무는 손님은 더 자주 연장한다 (상한 70%)
  assert.ok(extendChance({ regular: true }) > extendChance());
  assert.ok(extendChance({ crowdStay: 9, gameStay: 9, regular: true }) <= 0.7);
});

test("시간 충전은 카운터에서: 사장님이 카운터로 가는 동안 손님이 기다리고, 도착하면 충전된다", () => {
  const { s, c, ss } = seated();
  ss.need = "extend";
  const act = assignBossTask(s, { kind: "extend", seatId: "st-0" });
  assert.equal(act.ok, true);
  assert.equal(act.route, "counter");
  const elapsed = c.elapsed;
  for (let i = 0; i < 200 && ss.need === "extend"; i++) {
    stepSimulation(s, 0.1);
    if (ss.need === "extend") assert.equal(c.elapsed, elapsed, "가는 동안 손님 시간이 흐르지 않음");
  }
  assert.equal(ss.need, null);
  assert.equal(s.ledger.extended, 1);
  assert.ok(nearCounter(s), "카운터에서 충전");
  assert.equal(assignBossTask(s, { kind: "extend", seatId: "st-0" }).ok, false, "연장 요청이 없으면 못 맡음");
});

test("키오스크가 있으면 손님이 스스로 충전한다", () => {
  const { s, ss } = seated();
  s.upgrades = { ...(s.upgrades || {}), autoKiosk: true };
  ss.need = "extend";
  for (let i = 0; i < 40 && ss.need === "extend"; i++) stepSimulation(s, 0.1);
  assert.equal(ss.need, null);
  assert.equal(s.ledger.extended, 1);
});

test("원격으로 고치는 문제(패치·로그인)는 카운터에서 끝나고 자리까지 가지 않는다", () => {
  for (const kind of ["patch", "login"]) {
    const { s, ss } = seated();
    ss.need = "repair"; ss.repairKind = kind;
    const act = assignBossTask(s, { kind: "repair", seatId: "st-0" });
    assert.equal(act.ok, true);
    assert.equal(act.route, "counter");
    for (let i = 0; i < 200 && ss.need === "repair"; i++) stepSimulation(s, 0.1);
    assert.equal(ss.need, null, kind);
    assert.equal(ss.repairKind, null);
    assert.ok(nearCounter(s), `${kind}: 카운터에서 고침`);
    assert.equal(s.ledger.repaired, 1);
  }
});

test("헤드셋 고장: 카운터에서 예비 헤드셋을 챙겨 자리로 가져가야 고쳐진다", () => {
  const { s, seat, ss } = seated();
  ss.need = "repair"; ss.repairKind = "headset";
  assert.equal(assignBossTask(s, { kind: "repair", seatId: "st-0" }).route, "fetch");
  let carried = false;
  for (let i = 0; i < 400 && ss.need === "repair"; i++) {
    stepSimulation(s, 0.1);
    if (s.boss.carryingItem === "headset") carried = true;
  }
  assert.ok(carried, "예비 헤드셋을 들었음");
  assert.equal(ss.need, null);
  assert.ok(Math.hypot(seat.x - s.boss.x, Math.min(536, seat.y + 12) - s.boss.y) <= 30, "자리에서 건넴");
  assert.equal(s.boss.carryingItem, null);
});

test("자리에서 고치는 문제(블루스크린·렉)는 예전처럼, 알바(byStaff)는 종류와 상관없이 자리에서 고친다", () => {
  const { s, ss } = seated();
  ss.need = "repair"; ss.repairKind = "lag";
  assert.equal(assignBossTask(s, { kind: "repair", seatId: "st-0" }).route, undefined);
  const b = seated();
  b.ss.need = "repair"; b.ss.repairKind = "login";
  assert.equal(resolveSeatAction(b.s, "st-0", { byStaff: true }).ok, true);
  assert.equal(b.ss.repairKind, null);
});

test("UI: 말풍선은 문제 이름·아이콘·「연장?」(초읽기·붉은 경고 없음), 할 일 칩 「충전 n」, 키보드로도 카운터를 거친다", () => {
  assert.match(renderer, /caption = issue\.label;/);
  assert.match(renderer, /caption = "연장\?";/);
  assert.doesNotMatch(readFileSync(new URL("../public/tycoon-engine.mjs", import.meta.url), "utf8"), /text: "연장 놓침"/);
  assert.match(renderer, /bb\.icon \|\| BUBBLE_ICON\[bb\.kind\]/);
  assert.match(ui, /\{ id: "extend", cls: "is-lavender", ico: "alarm", label: \(t\) => `충전 \$\{t\.extendCount\}`/);
  assert.match(ui, /ss\?\.need === "extend" \? "extend"/);
  assert.match(ui, /issueDef\(ssT\?\.repairKind\)\.route === "seat"/);
});

test("진단: 알바 없이 손님을 4명 이상 놓치면 알바를 권하고, 알바가 있으면 권하지 않는다", async () => {
  const { createCleanState, completeDay } = await import("../public/tycoon-engine.mjs");
  for (const hired of [false, true]) {
    const s = createCleanState();
    if (hired) s.staffHired.cat_server = 1;
    s.ledger.lostBy.order = 3; s.ledger.lostBy.dirty = 1;
    const out = completeDay(s);
    const tip = out.summary.diagnostics.some((t) => t.includes("알바를 들이면"));
    assert.equal(tip, !hired);
  }
});

test("초반 주문 완화: 1~5일 ×0.7, 6~7일 ×0.85, 8일부터 그대로 (12-13 사용자 2안)", async () => {
  const { BALANCE } = await import("../public/tycoon-balance.mjs");
  assert.deepEqual({ ...BALANCE.earlyOrderEase }, { untilDay: 5, mult: 0.7, rampUntil: 7, rampMult: 0.85 });
  const engineSrc = readFileSync(new URL("../public/tycoon-engine.mjs", import.meta.url), "utf8");
  assert.match(engineSrc, /const early = dayNo <= ease\.untilDay \? ease\.mult : dayNo <= ease\.rampUntil \? ease\.rampMult : 1;/);
  assert.match(engineSrc, /const orderChance = again \* early \* Math\.min\(0\.8,/);
});
