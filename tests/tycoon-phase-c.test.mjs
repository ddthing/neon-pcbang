import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BALANCE } from "../public/tycoon-balance.mjs";
import {
  KITCHEN_ANCHOR, COUNTER_CHECKOUT_POINT, FUSEBOX_POINT, STAIRS_POINT,
  CUSTOMER_PERSONAS, TOWN_CHARACTERS, FLOOR2_FACILITIES, FLOOR2_UNLOCK_COST,
  createCleanState, getSeatDef, spawnCustomerAt, stepSimulation,
  hasAutoCheckout, buyAutoKiosk, resolveCounterCheckout,
  assignBossTask, hireOrUpgradeStaff,
  isFloor2Unlocked, unlockFloor2, upgradeFloor2Facility, switchFloor, collectFloor2Revenue,
} from "../public/tycoon-engine.mjs";
import { triggerCrisisEvent, chooseEvent, eventEffects, EVENT_DEFS, restoreBlackout } from "../public/tycoon-events.mjs";
import { isAbsent } from "../public/tycoon-staffmgmt.mjs";
import { featureUnlocked } from "../public/tycoon-pricing.mjs";
import { snackOpsUnlocked } from "../public/tycoon-snackbar.mjs";
import { serializeSave, migrateSave } from "../public/tycoon-save.mjs";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");

test("Phase C: early unlock pacing brings pricing to Lv.2 and snackOps to Lv.3", () => {
  assert.equal(BALANCE.unlockLevel.pricing, 2);
  assert.equal(BALANCE.unlockLevel.snackOps, 3);
  assert.equal(BALANCE.unlockLevel.staffMgmt, 4);
  assert.equal(BALANCE.unlockLevel.floor2, 5);
  assert.equal(BALANCE.unlockLevel.night, 6);

  const s = createCleanState();
  assert.equal(featureUnlocked(s, "pricing"), false);
  s.level = 2;
  assert.equal(featureUnlocked(s, "pricing"), false, "레벨이 닿아도 2일째 전에는 닫혀 있다");
  s.day = 2;
  assert.equal(featureUnlocked(s, "pricing"), true);
  assert.equal(snackOpsUnlocked(s), false);
  s.level = 3;
  assert.equal(snackOpsUnlocked(s), false);
  s.day = 3;
  assert.equal(snackOpsUnlocked(s), true);
});

test("Phase C: manual counter checkout on Lv.1 -> kiosk/manager upgrades switch to auto checkout", () => {
  const s = createCleanState();
  s.gold = 600;
  s.ledger.openPaid = true; // 오늘 운영비는 이미 낸 것으로
  assert.equal(hasAutoCheckout(s), false);

  const seat = getSeatDef("st-0");
  const c = spawnCustomerAt(s, seat);
  c.state = "sitting";
  c.x = seat.x;
  c.y = seat.y;
  c.stayDuration = 20;
  c.elapsed = 19.95;
  c.needChecked = true;

  const goldBefore = s.gold;
  // 이용 종료 -> 자동 입금되지 않고 카운터로 걸어가 계산 대기
  stepSimulation(s, 0.1);
  assert.equal(s.gold, goldBefore, "manual mode must NOT auto-credit gold immediately");
  assert.equal(c.state, "checkout_walk");

  // 카운터 도착까지 진행
  for (let i = 0; i < 60; i++) {
    stepSimulation(s, 0.1);
    if (c.state === "checkout_wait") break;
  }
  assert.equal(c.state, "checkout_wait");
  assert.equal(s.counterQueue.length, 1);

  // 사장님이 카운터로 이동해 수동 정산 처리
  assert.equal(assignBossTask(s, { kind: "checkout" }).ok, true);
  for (let i = 0; i < 30; i++) {
    stepSimulation(s, 0.1);
    if (s.counterQueue.length === 0) break;
  }
  assert.equal(s.counterQueue.length, 0);
  assert.ok(s.gold > goldBefore, "manual counter checkout credits PC fee");
  assert.equal(c.state, "leaving");

  // 무인 결제 키오스크 구매 시 자동 정산 전환
  assert.equal(buyAutoKiosk(s).ok, true);
  assert.equal(hasAutoCheckout(s), true);
});

test("Phase C: unified Move -> Cook -> Serve loop moves boss to kitchen, emits openCook, then carries dish to seat", () => {
  const s = createCleanState();
  const seat = getSeatDef("st-1");
  const c = spawnCustomerAt(s, seat);
  c.state = "sitting";
  c.x = seat.x;
  c.y = seat.y;
  c.needChecked = true;
  s.seatStates[seat.id].need = "order";
  s.seatStates[seat.id].recipeId = "cup_ramen";

  // 멀리 떨어진 위치에서 주문 클릭 -> 매점 조리대(KITCHEN_ANCHOR)로 이동
  s.boss.x = 240;
  s.boss.y = 380;
  assert.equal(assignBossTask(s, { kind: "cook_order", seatId: seat.id }).ok, true);

  let openedCook = false;
  for (let i = 0; i < 60; i++) {
    stepSimulation(s, 0.1);
    if (s.events.some((ev) => ev.kind === "openCook" && ev.seatId === seat.id)) {
      openedCook = true;
      break;
    }
  }
  assert.equal(openedCook, true, "boss arrives at kitchen and triggers openCook");
  assert.ok(Math.hypot(s.boss.x - KITCHEN_ANCHOR.x, s.boss.y - KITCHEN_ANCHOR.y) <= 34);

  // 조리 완료 후 음식 들고 손님 자리로 배달
  assert.equal(assignBossTask(s, { kind: "deliver_order", seatId: seat.id, cookQuality: "perfect" }).ok, true);
  assert.equal(s.boss.carryingRecipeId, "cup_ramen");

  for (let i = 0; i < 60; i++) {
    stepSimulation(s, 0.1);
    if (s.seatStates[seat.id].need === null) break;
  }
  assert.equal(s.seatStates[seat.id].need, null, "dish delivered on arrival at seat");
  assert.equal(s.boss.carryingRecipeId, null);
  assert.equal(s.ledger.served, 1);
  assert.equal(s.ledger.perfect, 1);
});

test("Phase C: customer personas cover all 3 archetypes and snack bar props are consolidated beside counter", () => {
  assert.deepEqual(Object.keys(CUSTOMER_PERSONAS).sort(), ["budget_student", "party_snacker", "pro_gamer"]);
  for (const t of TOWN_CHARACTERS) {
    assert.ok(CUSTOMER_PERSONAS[t.persona], `${t.name} must have a valid persona`);
  }
  const renderer = read("public/tycoon-renderer.js");
  // 12-06 배치 정리: 진열대 2개 · 전자레인지 · 정수기는 매점 먹자리 아래 외벽 「셀프 코너」로 한 줄 (충돌 상자 snack_self)
  const lounge = renderer.slice(renderer.indexOf("function snackLounge("), renderer.indexOf("function pendantLamp("));
  assert.match(lounge, /drawFixture\(b, "snack_shelf", SX\(664\), wz/);
  assert.match(lounge, /drawFixture\(b, "snack_shelf", SX\(696\), wz/);
  assert.match(lounge, /drawFixture\(b, "snack_microwave", SX\(730\), wz/);
  assert.match(lounge, /drawFixture\(b, "snack_water", SX\(766\), wz/);
});

test("Phase C: 3 crisis events (absent_staff, patch_rush, blackout + fusebox physical recovery)", () => {
  assert.ok(EVENT_DEFS.absent_staff && EVENT_DEFS.patch_rush && EVENT_DEFS.blackout);

  // 1) 알바 무단결근
  const s1 = createCleanState();
  s1.gold = 1000;
  hireOrUpgradeStaff(s1, "cat_server");
  assert.equal(triggerCrisisEvent(s1, "absent_staff", { staffId: "cat_server" }).ok, true);
  assert.equal(isAbsent(s1, "cat_server"), true);
  assert.equal(chooseEvent(s1, "sub").ok, true);
  assert.equal(isAbsent(s1, "cat_server"), false, "hiring substitute restores shift");

  // 2) 대규모 패치 러시
  const s2 = createCleanState();
  s2.gold = 500;
  assert.equal(triggerCrisisEvent(s2, "patch_rush").ok, true);
  assert.equal(eventEffects(s2).spawnMult, 1.8);
  assert.equal(eventEffects(s2).bluescreenMult, 2.2);
  assert.equal(chooseEvent(s2, "cool").ok, true);
  assert.equal(eventEffects(s2).bluescreenMult, 1.2, "cooling fans cut overheating bluescreens");

  // 3) 정전 위기 -> 배전반(FUSEBOX_POINT)으로 물리 이동해 복구
  const s3 = createCleanState();
  assert.equal(triggerCrisisEvent(s3, "blackout").ok, true);
  assert.equal(s3.blackout, true);
  assert.equal(eventEffects(s3).outage, true);
  assert.equal(assignBossTask(s3, { kind: "fusebox" }).ok, true);
  // 12-11: 도착하면 두꺼비집 미니게임을 여는 이벤트가 나온다 (복구는 미니게임·그냥 올리기에서)
  let opened = false;
  for (let i = 0; i < 80 && !opened; i++) {
    stepSimulation(s3, 0.1);
    opened = (s3.events || []).some((e) => e.kind === "openFusebox");
  }
  assert.equal(opened, true, "boss walked to fusebox and opened the switch minigame");
  assert.equal(s3.blackout, true, "도착만으로는 아직 안 올라감");
  assert.ok(Math.hypot(s3.boss.x - FUSEBOX_POINT.x, s3.boss.y - FUSEBOX_POINT.y) <= 32);
  assert.equal(restoreBlackout(s3, { how: "minigame" }).ok, true);
  assert.equal(s3.blackout, false);
  assert.equal(s3.event.result, "blackout_fixed");
});

test("Phase C: Floor 1 <-> Floor 2 multi-map expansion, 4 facilities, P&L revenue, and save compatibility", () => {
  const s = createCleanState();
  assert.equal(isFloor2Unlocked(s), false);
  assert.equal(unlockFloor2(s).reason, "level");

  s.level = 5;
  s.gold = 5000;
  assert.equal(unlockFloor2(s).ok, false, "2층은 9일째부터");
  s.day = 9;
  assert.equal(unlockFloor2(s).ok, true);
  assert.equal(isFloor2Unlocked(s), true);
  assert.equal(s.floors[2].facilities.gacha, 1, "gacha Lv.1 included on Floor 2 unlock");

  // 나머지 3개 시설(인형뽑기, 오락실, 코인노래방) 설치
  for (const fac of FLOOR2_FACILITIES) {
    if (fac.id === "gacha") continue;
    assert.equal(upgradeFloor2Facility(s, fac.id).ok, true);
  }
  assert.equal(switchFloor(s, 2).ok, true);
  assert.equal(s.activeFloor, 2);

  // 영업 시뮬레이션으로 2층 수익 및 구경 손님 생성
  for (let i = 0; i < 40; i++) stepSimulation(s, 0.1);
  assert.ok(s.floors[2].guests.length > 0, "Floor 2 guests stroll between facilities");
  assert.ok(s.floors[2].pendingGold > 0 || s.ledger.inc.floor2 > 0, "Floor 2 generates revenue");

  // 2층 직접 수거 (+20% 보너스) 및 P&L floor2 기록
  s.floors[2].pendingGold = 50;
  const col = collectFloor2Revenue(s, { bonus: true });
  assert.equal(col.ok, true);
  assert.equal(col.gold, 60);
  assert.ok(s.ledger.inc.floor2 >= 60);

  // 1층 복귀 및 세이브 직렬화/복원 호환성
  assert.equal(switchFloor(s, 1).ok, true);
  const raw = JSON.parse(serializeSave(s));
  assert.equal(raw.floors[2].guests.length, 0, "transient Floor 2 guests stripped on save");
  const restored = migrateSave(raw).state;
  assert.equal(restored.floors[2].unlocked, true);
  assert.equal(restored.floors[2].facilities.karaoke, 1);

  // 구 v3 세이브(Phase C 필드 없음)도 안전하게 기본값 보정
  delete raw.upgrades;
  delete raw.counterQueue;
  delete raw.blackout;
  delete raw.floors;
  delete raw.activeFloor;
  const legacyRestored = migrateSave(raw).state;
  assert.equal(legacyRestored.upgrades.autoKiosk, false);
  assert.equal(legacyRestored.activeFloor, 1);
  assert.equal(legacyRestored.floors[2].unlocked, false);
});
