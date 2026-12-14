// 12-11 점검 「3. 게임 엔진」 + 2-12 수정 회귀 테스트
import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../public/tycoon-engine.mjs";
import * as S from "../public/tycoon-staffmgmt.mjs";
import * as EC from "../public/tycoon-economy.mjs";
import * as A from "../public/tycoon-achievements.mjs";
import * as R from "../public/tycoon-rank-floor.mjs";
import * as EV from "../public/tycoon-events.mjs";
import * as RV from "../public/tycoon-rival.mjs";
import * as PF from "../public/tycoon-pathfind.mjs";
import { normalizeV3, serializeSave } from "../public/tycoon-save.mjs";

function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function withRandom(fn, rnd) {
  const real = Math.random;
  Math.random = rnd;
  try { return fn(); } finally { Math.random = real; }
}
function staffed({ shift = "night" } = {}) {
  const s = E.createCleanState({ dayPhase: "prep" });
  s.level = 20; s.day = 20; s.gold = 100000;
  E.hireOrUpgradeStaff(s, "cat_server");
  assert.ok(S.setShift(s, "cat_server", shift).ok);
  return s;
}

test("일급 회피: 짧은 교대로 문을 열고 영업 중에 풀타임으로 늘리면 차액을 바로 낸다", () => {
  const full = staffed({ shift: "full" });
  const fullWage = EC.openingCosts(full).wage;
  const s = staffed({ shift: "night" });
  const g0 = s.gold;
  assert.equal(S.setShift(s, "cat_server", "night").charged, undefined, "영업 준비 중 변경은 무료");
  assert.equal(s.gold, g0);
  E.startBusinessDay(s);
  const paidAtOpen = s.ledger.exp.wage;
  assert.ok(paidAtOpen < fullWage);
  const g1 = s.gold;
  const r = S.setShift(s, "cat_server", "full");
  assert.ok(r.ok);
  assert.equal(r.charged, fullWage - paidAtOpen);
  assert.equal(s.gold, g1 - r.charged);
  assert.equal(s.ledger.exp.wage, fullWage, "하루 일급 합계 = 풀타임 일급");
  assert.equal(E.computeDaySummary(s).remainingExpenses, 0, "차액은 paidLive 에 올라 마감 때 또 빠지지 않는다");
  // 줄였다 다시 늘려도 이미 낸 몫은 또 받지 않고, 줄일 때 환불도 없다
  const g2 = s.gold;
  assert.ok(S.setShift(s, "cat_server", "night").ok);
  assert.equal(S.setShift(s, "cat_server", "full").charged, undefined);
  assert.equal(s.gold, g2);
});

test("일급 회피: 블록을 하나씩 갈아 끼워도 일한 블록만큼 낸다 · 골드가 모자라면 되돌린다", () => {
  const s = staffed({ shift: "full" });
  for (const b of S.SHIFT_BLOCKS) if (b.id !== "morning") S.toggleShiftBlock(s, "cat_server", b.id);
  assert.deepEqual(S.shiftBlocks(s, "cat_server"), ["morning"]);
  E.startBusinessDay(s);
  const paid = s.ledger.exp.wage;
  s.minutes = 12 * 60 + 5;
  const add = S.toggleShiftBlock(s, "cat_server", "lunch");
  assert.ok(add.ok && add.charged > 0, "점심 블록 추가분");
  assert.ok(S.toggleShiftBlock(s, "cat_server", "morning").ok); // 오전을 빼도 환불 없음
  assert.equal(s.ledger.exp.wage, paid + add.charged);
  // 이미 지난 시간대(오전)를 다시 켜는 것은 일할 수 없는 시간이라 받지 않는다
  assert.equal(S.toggleShiftBlock(s, "cat_server", "morning").charged, undefined);
  // 골드 부족: 편성이 그대로 남고 reason "gold"
  s.gold = 0;
  const before = JSON.stringify(S.staffRecord(s, "cat_server"));
  const no = S.setShift(s, "cat_server", "full");
  assert.equal(no.ok, false);
  assert.equal(no.reason, "gold");
  assert.ok(no.cost > 0);
  assert.equal(JSON.stringify(S.staffRecord(s, "cat_server")), before);
  assert.equal(s.gold, 0);
});

test("특성: 오늘 운영비를 깎아 준 특성은 영업 중에 뺄 수 없다 (reason applied)", () => {
  const s = E.createCleanState({ dayPhase: "prep" });
  s.gold = 5000;
  s.meta.perks.points = 3;
  for (const id of ["lease", "chef"]) { assert.ok(A.unlockPerk(s, id).ok); assert.ok(A.equipPerk(s, id).ok); }
  assert.ok(A.unequipPerk(s, "lease").ok, "영업 준비 중에는 자유");
  assert.ok(A.equipPerk(s, "lease").ok);
  E.startBusinessDay(s);
  assert.deepEqual(s.ledger.open.costPerks, ["lease"]);
  assert.deepEqual(A.unequipPerk(s, "lease"), { ok: false, reason: "applied" });
  assert.ok(A.hasPerk(s, "lease"));
  assert.ok(A.unequipPerk(s, "chef").ok, "운영비와 무관한 특성은 그대로");
  s.ledger = EC.freshLedger(s.gold); s.dayPhase = "prep"; // 다음 날 준비
  assert.ok(A.unequipPerk(s, "lease").ok);
});

test("3층 아레나: 매대 인건비·재료비가 마감 때 한 번 더 빠지지 않고, 영업 중 골드는 정수다", () => {
  withRandom(() => {
    const s = E.createCleanState();
    const top = A.SHOP_RANKS[A.SHOP_RANKS.length - 1];
    s.meta.shopRank = { id: top.id, reached: { [top.id]: 1 } };
    s.gold = 1e6; s.day = 7; s.level = 30; s.dayPhase = "prep";
    for (const z of R.RANK_FLOOR_ZONES) R.buildRankZone(s, z.id);
    for (const st of R.ARENA_STALLS) R.unlockStall(s, st.id);
    E.startBusinessDay(s);
    let now = 0, res, n = 0, frac = 0;
    do {
      now += 250; res = E.stepSimulation(s, 0.25, now);
      if (!Number.isInteger(s.gold)) frac += 1;
      for (const [id, ss] of Object.entries(s.seatStates)) if (ss.need || (ss.dirty && !ss.occupantId)) E.resolveSeatAction(s, id, { byStaff: false, now, cookQuality: "good" });
      if (s.counterQueue?.length) E.resolveCounterCheckout(s, { byStaff: false });
      if (s.blackout) E.restoreBlackout(s);
      s.events.length = 0; n += 1;
    } while (!res.endOfDay && n < 200000);
    const f3 = s.floors[3];
    assert.ok(f3.todayStallWage > 1 && f3.todayStall > 1, "매대가 돈 날이어야 한다");
    assert.equal(frac, 0, "틱마다 골드가 정수");
    const sm = E.computeDaySummary(s);
    assert.equal(sm.remainingExpenses, 0);
    assert.equal(sm.ledgerTrailTotal, s.gold);
    // 장부 금액은 실제 합계와 흐름마다 1G 안쪽 (자투리는 f3.carry 에 남아 다음 날로 간다)
    assert.ok(Math.abs(f3.todayStallWage - s.ledger.exp.wage + s.ledger.open.wage) < 1);
    for (const v of Object.values(f3.carry)) assert.ok(v >= 0 && v < 1);
  }, mulberry32(3));
});

test("같은 종류 알바 2명: 첫째가 결근이어도 근무 중인 둘째의 작업을 인식한다", () => {
  const s = E.createCleanState({ dayPhase: "prep" });
  s.gold = 1e6; s.level = 40;
  for (const z of E.ZONES) E.unlockZone(s, z.id); // 추가 고용 한도
  E.hireOrUpgradeStaff(s, "tech_squirrel");
  assert.ok(E.hireAdditionalStaff(s, "tech_squirrel").ok);
  S.staffRecord(s, "tech_squirrel").offDay = s.day;
  const seat = E.getUnlockedSeats(s)[0];
  s.seatStates[seat.id] = { ...(s.seatStates[seat.id] || {}), need: "repair", occupantId: null };
  const second = s.staffEntities.find((e) => (e.mgmtKey || e.type) !== "tech_squirrel");
  second.targetSeatId = seat.id;
  assert.equal(E.isRepairActivelyAssigned(s, seat.id), true);
  assert.equal(E.staffHandlingSeat(s, seat.id, "repair"), "tech_squirrel");
  // 결근한 첫째가 가는 중이면 인식하지 않는다
  second.targetSeatId = null;
  s.staffEntities.find((e) => (e.mgmtKey || e.type) === "tech_squirrel").targetSeatId = seat.id;
  assert.equal(E.isRepairActivelyAssigned(s, seat.id), false);
});

test("해고: 관리 기록을 지우고, 결근 이벤트는 남은 알바(uid 키)에게 걸린다", () => {
  const s = E.createCleanState({ dayPhase: "prep" });
  s.gold = 1e6; s.level = 40;
  for (const z of E.ZONES) E.unlockZone(s, z.id); // 추가 고용 한도
  E.hireOrUpgradeStaff(s, "tech_squirrel");
  E.hireAdditionalStaff(s, "tech_squirrel");
  const first = s.staffRoster.find((r) => (r.mgmtKey || r.type) === "tech_squirrel");
  Object.assign(S.staffRecord(s, "tech_squirrel"), { fatigue: 90, xp: 999, trait: "fast" });
  assert.ok(E.fireStaff(s, first.uid).ok);
  assert.equal(s.staffMgmt.tech_squirrel, undefined);
  const left = s.staffRoster[0].mgmtKey;
  assert.notEqual(left, "tech_squirrel");
  const wage0 = EC.openingCosts(s).wage;
  assert.ok(EV.triggerCrisisEvent(s, "absent_staff", { staffId: "tech_squirrel" }).ok !== false);
  assert.equal(s.event.staffKey, left);
  assert.equal(S.isAbsent(s, left), true);
  assert.ok(EC.openingCosts(s).wage < wage0);
  s.ledger.openPaid = true; // 대타 비용은 영업 중 지출
  EV.chooseEvent(s, "sub");
  assert.equal(S.isAbsent(s, left), false, "대타를 부르면 그 알바가 정상 근무");
  // 다시 뽑은 새 알바는 예전 기록을 물려받지 않는다
  const s2 = E.createCleanState({ dayPhase: "prep" });
  s2.gold = 1e6; s2.level = 40;
  E.hireOrUpgradeStaff(s2, "cat_server");
  Object.assign(S.staffRecord(s2, "cat_server"), { fatigue: 90, xp: 999, trait: "charm" });
  E.fireStaff(s2, s2.staffRoster[0].uid);
  s2.day += 1; s2.staffFiredToday = {};
  assert.ok(E.hireOrUpgradeStaff(s2, "cat_server").ok);
  const rec = S.staffRecord(s2, s2.staffRoster[0].mgmtKey);
  assert.deepEqual([rec.fatigue, rec.xp, rec.trait], [0, 0, null]);
});

test("경쟁점: 3일 캠페인은 3번 판정에 반영된다 (날짜가 넘어가기 전 점유율)", () => {
  withRandom(() => {
    const s = E.createCleanState();
    s.gold = 50000; s.day = 20;
    s.rival = { ...RV.freshRival(1), status: "open", level: 1, name: "x", style: "budget", tier: 1, rep: 3, price: 1, openDay: 5, nextMoveDay: 999, announceDay: 1 };
    RV.ensureRival(s);
    const base = RV.marketShare(s);
    assert.ok(RV.startCampaign(s).ok);
    const boosted = RV.marketShare(s);
    assert.ok(boosted > base * 1.05);
    const shares = [];
    for (let i = 0; i < 4; i++) {
      const today = RV.marketShare(s);
      assert.equal(E.completeDay(s).closure, false);
      shares.push([today, s.rival.lastShare]);
    }
    for (const [today, used] of shares) assert.equal(used, today, "판정 점유율 = 그날 영업 중 점유율");
    const hi = shares.filter(([, used]) => used > shares[3][1] * 1.05).length;
    assert.equal(hi, 3, "캠페인 3일이 모두 반영");
    // 직접 부르는 옛 방식(인자 없음)은 그대로 지금 점유율을 쓴다
    s.day += 1; RV.rivalOvernight(s, () => 0.99);
    assert.equal(s.rival.lastShare, RV.marketShare(s));
  }, () => 0.99);
});

test("진상 손님 퇴장: 이미 계산하러 간 손님의 요금은 사라지지 않는다", () => {
  const s = E.createCleanState();
  const seat = E.getUnlockedSeats(s)[0];
  const mk = (id, state, extra = {}) => ({ id, seatId: seat.id, state, x: 440, y: 460, sat: 70, path: [], name: id, ...extra });
  s.customers.push(mk("c-wait", "checkout_wait", { pendingCheckout: { fee: 50, sat: 70, tier: 1, waitSec: 0, maxWaitSec: 20 } }));
  s.customers.push(mk("c-new", "sitting"));
  s.seatStates[seat.id] = { ...(s.seatStates[seat.id] || {}), occupantId: "c-new" };
  s.counterQueue = [{ customerId: "c-wait", name: "c-wait", fee: 50, waitSec: 0, maxWaitSec: 20 }];
  const r = E.evictZoneCustomers(s, seat.zoneId);
  assert.equal(r.evicted, 1);
  const waiting = s.customers.find((c) => c.id === "c-wait");
  assert.equal(waiting.state, "checkout_wait");
  assert.equal(waiting.pendingCheckout.fee, 50);
  const g = s.gold;
  assert.equal(E.resolveCounterCheckout(s, { byStaff: false }).gold, 50);
  assert.equal(s.gold - g >= 50, true);
});

test("가구 배치: 입구에서 좌석으로 가는 길을 새로 끊는 배치는 거절한다 (이미 끊긴 배치는 그대로 플레이)", () => {
  const s = E.createCleanState({ dayPhase: "prep" });
  s.gold = 1e7; s.level = 60;
  const seat = E.getUnlockedSeats(s)[0];
  const items = E.FURNITURE_CATALOG.filter((f) => E.isFurnitureUnlocked(s, f) && PF.blocksFurnitureWalk(f) && (f.w || 1) === 1 && (f.h || 1) === 1 && !f.limit);
  assert.ok(items.length > 0);
  const seatTile = PF.worldToTile(seat.x, seat.y);
  const reachesSeat = () => PF.reachableTiles(E.getStateNavGrid(s), E.ENTRANCE.x, E.ENTRANCE.y)[seatTile.ty * 50 + seatTile.tx] === 1;
  assert.ok(reachesSeat());
  // 지금 경로 위의 칸을 좌석 쪽부터 계속 막아 본다: 돌아갈 길이 없어지는 순간의 배치는 거절돼야 한다
  let refused = null, placed = 0;
  for (let iter = 0; iter < 400 && !refused; iter++) {
    const path = PF.findPath(E.getStateNavGrid(s), E.ENTRANCE.x, E.ENTRANCE.y, seat.x, seat.y);
    const tiles = [];
    let prev = { x: E.ENTRANCE.x, y: E.ENTRANCE.y };
    for (const w of path) {
      const d = Math.hypot(w.x - prev.x, w.y - prev.y) || 1;
      for (let t = 0; t <= d; t += 8) tiles.push(PF.worldToTile(prev.x + (w.x - prev.x) * t / d, prev.y + (w.y - prev.y) * t / d));
      prev = w;
    }
    let progressed = false;
    for (const t of tiles.reverse()) {
      if (E.furniturePlacementIssue(s, items[0].id, t.tx, t.ty)) continue;
      const res = E.placeFurniture(s, items[0].id, t.tx, t.ty);
      if (res.ok) { placed += 1; progressed = true; break; }
      if (res.issue === "route") { refused = { tx: t.tx, ty: t.ty, res }; break; }
    }
    if (!progressed && !refused) break;
  }
  assert.ok(placed > 0);
  assert.ok(refused, "길을 끊는 칸이 한 번은 나와야 한다");
  assert.equal(refused.res.reason, "blocked");
  assert.ok(reachesSeat(), "거절했으니 길은 살아 있다");
  assert.equal(E.furnitureCutsRoute(s, items[0].id, refused.tx, refused.ty), true);
  // 옮기기도 같은 검사를 거친다 (옮겨서 길이 끊기면 거절, 아니면 길이 살아 있다)
  const any = s.placedFurniture.at(-1);
  const home = { tx: any.tx, ty: any.ty };
  const mv = E.moveFurniture(s, any.uid, refused.tx, refused.ty);
  assert.ok(mv.ok ? reachesSeat() : mv.reason === "blocked");
  if (mv.ok) Object.assign(any, home); // 원래 자리로 (아래 검사는 처음 배치 그대로 본다)
  // 이미 길이 끊긴 채 저장된 가게(옛 세이브): 그 뒤 배치는 「새로 끊는」 것이 아니므로 막지 않는다
  s.placedFurniture.push({ uid: "old-block", itemId: items[0].id, tx: refused.tx, ty: refused.ty, rot: 0 });
  assert.equal(reachesSeat(), false);
  let ok = false;
  for (let ty = 5; ty < 30 && !ok; ty++) for (let tx = 3; tx < 46 && !ok; tx++) {
    if (!E.furniturePlacementIssue(s, items[0].id, tx, ty)) ok = E.placeFurniture(s, items[0].id, tx, ty).ok;
  }
  assert.ok(ok);
});

test("세이브 보정: 깨진 숫자·타입은 기본값으로 되살리고 고아 직원 기록은 버린다", () => {
  const s = E.createCleanState();
  s.gold = 1234;
  const good = JSON.parse(serializeSave(s));
  const broken = normalizeV3({ ...good, gold: null, hearts: -50, level: "x", exp: null, day: null, minutes: "540", unlockedZones: null, customers: {}, zonePcTier: null, friendships: 3, floors: { 2: "x" } });
  for (const k of ["gold", "hearts", "level", "exp", "day", "minutes"]) assert.ok(Number.isFinite(broken[k]), k);
  assert.equal(broken.hearts, 0);
  assert.ok(broken.level >= 1 && broken.day >= 1);
  assert.deepEqual(broken.unlockedZones, ["starter"]);
  assert.deepEqual(broken.customers, []);
  E.stepSimulation(broken, 0.25, 250);
  E.completeDay(broken);
  assert.ok(Number.isFinite(broken.gold));
  // 정상 값은 그대로
  const kept = normalizeV3({ ...good, gold: -120.5, level: 7, day: 12, unlockedZones: ["starter", "couple", "nope"] });
  assert.deepEqual([kept.gold, kept.level, kept.day], [-120.5, 7, 12]);
  assert.deepEqual(kept.unlockedZones, ["starter", "couple"]);
  // 고아 직원 기록
  const withOrphan = normalizeV3({ ...good, staffMgmt: { ...good.staffMgmt, "stf-gone-9": { fatigue: 50, shift: "full", trait: null, offDay: null, xp: 3, lv: 0 } } });
  assert.equal(withOrphan.staffMgmt["stf-gone-9"], undefined);
  assert.ok(withOrphan.staffMgmt.cat_server);
});

test("인기도는 0 아래로 내려가지 않는다", () => {
  const s = E.createCleanState();
  s.hearts = 1;
  const seat = E.getUnlockedSeats(s)[0];
  s.customers.push({ id: "c1", seatId: seat.id, state: "checkout_wait", x: 440, y: 460, sat: 5, path: [], name: "c1", pendingCheckout: { fee: 10, sat: 5, tier: 1, waitSec: 0, maxWaitSec: 20 } });
  E.resolveCounterCheckout(s, { byStaff: false }); // 불만 손님: 인기도 −3
  assert.equal(s.hearts, 0);
});

test("길찾기: 탐색 배열을 돌려 써도 결과가 같다", () => {
  const s = E.createCleanState();
  const g = E.getStateNavGrid(s);
  const seats = E.getUnlockedSeats(s);
  const first = seats.map((st) => JSON.stringify(PF.findPath(g, E.ENTRANCE.x, E.ENTRANCE.y, st.x, st.y)));
  const again = seats.map((st) => JSON.stringify(PF.findPath(g, E.ENTRANCE.x, E.ENTRANCE.y, st.x, st.y)));
  assert.deepEqual(again, first);
  assert.ok(first.every((p) => JSON.parse(p).length >= 1));
});
