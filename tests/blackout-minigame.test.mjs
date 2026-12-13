// 12-11 노션 「정전 복구 미니게임」: 두꺼비집 스위치 맞추기 + 그냥 올리기 + 수리 다람쥐 자동 복구
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  FUSEBOX_POINT, createCleanState, stepSimulation, assignBossTask, hireOrUpgradeStaff,
} from "../public/tycoon-engine.mjs";
import { triggerCrisisEvent, restoreBlackout } from "../public/tycoon-events.mjs";
import { onShift, isAbsent } from "../public/tycoon-staffmgmt.mjs";

const ui = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");

function blackoutState() {
  const s = createCleanState();
  assert.equal(triggerCrisisEvent(s, "blackout").ok, true);
  assert.equal(s.blackout, true);
  return s;
}

test("미니게임 성공만 인기도 보너스, 그냥 올리기·다람쥐는 보너스 없음 (칭호 횟수는 모두 셈)", () => {
  for (const [how, bonus] of [["minigame", 6], ["quick", 0], ["staff", 0]]) {
    const s = blackoutState();
    const h = s.hearts;
    const res = restoreBlackout(s, { how });
    assert.equal(res.ok, true, how);
    assert.equal(s.blackout, false);
    assert.equal(s.hearts - h, bonus, how);
    assert.equal(s.meta.stats.blackoutFixed, 1, how);
    assert.equal(s.event.result, "blackout_fixed");
  }
  // 예전 호출(인자 없음)은 그대로 보너스
  const s = blackoutState();
  const h = s.hearts;
  restoreBlackout(s);
  assert.equal(s.hearts - h, 6);
});

test("사장님이 두꺼비집에 도착하면 미니게임 창을 열고, 도착만으로 올리지 않는다", () => {
  const s = blackoutState();
  assert.equal(assignBossTask(s, { kind: "fusebox" }).ok, true);
  let opened = false;
  for (let i = 0; i < 120 && !opened; i++) {
    stepSimulation(s, 0.1);
    opened = (s.events || []).some((e) => e.kind === "openFusebox");
  }
  assert.equal(opened, true);
  assert.equal(s.blackout, true);
});

test("출근한 수리 다람쥐가 두꺼비집까지 걸어가서 올린다 (보너스 없음)", () => {
  const s = blackoutState();
  s.gold = 99999;
  assert.equal(hireOrUpgradeStaff(s, "tech_squirrel").ok, true);
  s.dayPhase = "open";
  const tech = s.staffEntities.find((e) => e.type === "tech_squirrel");
  assert.ok(tech);
  assert.ok(onShift(s, "tech_squirrel") && !isAbsent(s, "tech_squirrel"), "다람쥐가 근무 중이어야 함");
  const h = s.hearts;
  const start = Math.hypot(FUSEBOX_POINT.x - tech.x, FUSEBOX_POINT.y - tech.y);
  for (let i = 0; i < 600 && s.blackout; i++) stepSimulation(s, 0.1);
  assert.equal(s.blackout, false, "다람쥐가 올림");
  assert.ok(start > 40, "멀리서 걸어왔음");
  assert.ok(Math.hypot(FUSEBOX_POINT.x - tech.x, FUSEBOX_POINT.y - tech.y) <= 40, "두꺼비집 앞에서 올림");
  assert.ok(s.hearts - h < 6, "미니게임 보너스는 없음");
  assert.equal(s.meta.stats.blackoutFixed, 1);
});

test("UI: 손전등 찾기 (스위치 6개 중 3개 내려감)·그냥 올리기 5초·열려 있는 동안 영업 시간 멈춤", () => {
  assert.match(ui, /const FUSE_SLOTS = 6;/);
  assert.match(ui, /const FUSE_DOWN = 3;/);
  assert.match(ui, /const FUSE_QUICK_SEC = 5;/);
  assert.match(ui, /\(fuseSession && !fuseSession\.done\)/, "isAutoPaused 에 들어감");
  assert.match(ui, /if \(ev\.kind === "openFusebox"\) \{\s*startFuseMinigame\(\);/);
  assert.match(ui, /if \(target\.dist <= 44\) return startFuseMinigame\(\);/);
  // 잘못 누르면 그 스위치만 내려가고 나머지는 그대로
  const press = ui.slice(ui.indexOf("function pressFuse(i)"), ui.indexOf("function startFuseQuick()"));
  assert.match(press, /fs\.on\[i\] = false/);
  assert.doesNotMatch(press, /fill\(false\)/);
  assert.match(press, /fs\.on\.every\(Boolean\)\) finishFuse\("minigame"\)/);
  assert.match(ui, /restoreBlackout\(state, \{ how \}\)/);
  // 손전등: 누르거나 끄는 곳·키보드 초점을 따라 비춘다, 함은 끌어도 화면이 밀리지 않는다
  assert.match(ui, /box\.addEventListener\("pointermove", aim\)/);
  assert.match(ui, /box\.addEventListener\("focusin"/);
  const css = readFileSync(new URL("../public/tycoon-v2.css", import.meta.url), "utf8");
  assert.match(css, /\.tv2-fuse-box \{[^}]*touch-action: none/);
  assert.match(css, /\.tv2-fuse-dark \{[^}]*radial-gradient\(circle \d+px at var\(--lx\) var\(--ly\)/);
});
