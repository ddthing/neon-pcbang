// 멀티 맵 층간 확장 구조 (1층 PC방 <-> 2층 복합 놀이공간: 가챠샵·인형뽑기·오락실·코인노래방)
// 순수 ESM (브라우저 런타임 & Node 단위 테스트 공용, 시스템 이모지 금지)

import { BALANCE } from "./tycoon-balance.mjs";
import { recordOutsideCash, buyGuard } from "./tycoon-economy.mjs";
import { isRankFloorOpen, ensureRankFloor } from "./tycoon-rank-floor.mjs";

export const STAIRS_POINT = { x: 240, y: 468 };
export const FUSEBOX_POINT = { x: 600, y: 62 };
export const FLOOR2_UNLOCK_COST = 1200;

export const FLOORS = [
  { id: 1, name: "1층 PC방", desc: "6구역 63석 PC방 & 매점 오픈키친" },
  { id: 2, name: "2층 복합 놀이공간", desc: "가챠샵 · 인형뽑기 · 오락실 · 코인노래방" },
];

export const FLOOR2_FACILITIES = [
  {
    id: "gacha",
    name: "가챠샵",
    subtitle: "캡슐 토이존",
    cost: 360,
    stepCost: 260,
    maxLv: 3,
    revenuePerHour: 22,
    heartsPerCycle: 2,
    upkeep: 18,
    accent: "#f4c2d7",
    floorColor: "#fdeef4",
    rect: { x: 40, y: 74, w: 320, h: 176 },
    desc: "알록달록 파스텔 캡슐 뽑기 머신. 인기도도 오르고 동전이 꾸준히 쌓여요",
  },
  {
    id: "claw",
    name: "인형뽑기 존",
    subtitle: "플러시 크레인",
    cost: 480,
    stepCost: 340,
    maxLv: 3,
    revenuePerHour: 30,
    heartsPerCycle: 2,
    upkeep: 24,
    accent: "#bfe3c8",
    floorColor: "#ecf7ef",
    rect: { x: 440, y: 74, w: 320, h: 176 },
    desc: "귀여운 동물 인형이 가득한 크레인 게임기 존",
  },
  {
    id: "arcade",
    name: "레트로 오락실",
    subtitle: "아케이드 캐비닛",
    cost: 650,
    stepCost: 440,
    maxLv: 3,
    revenuePerHour: 42,
    heartsPerCycle: 3,
    upkeep: 32,
    accent: "#ffe082",
    floorColor: "#fdf6df",
    rect: { x: 40, y: 296, w: 320, h: 176 },
    desc: "추억의 리듬·격투 오락기. 회전이 빨라 수익이 좋아요",
  },
  {
    id: "karaoke",
    name: "코인노래방",
    subtitle: "방음 파스텔 부스",
    cost: 850,
    stepCost: 560,
    maxLv: 3,
    revenuePerHour: 56,
    heartsPerCycle: 4,
    upkeep: 42,
    accent: "#e2d6f5",
    floorColor: "#f2ecfa",
    rect: { x: 440, y: 296, w: 320, h: 176 },
    desc: "미러볼이 도는 코인노래방 부스. 2층에서 제일 잘 벌어요",
  },
];

export function freshFloors() {
  return {
    2: {
      unlocked: false,
      facilities: { gacha: 0, claw: 0, arcade: 0, karaoke: 0 },
      pendingGold: 0,
      revenueAcc: 0,
      guests: [],
    },
  };
}

export function ensureFloors(state) {
  if (!state.floors || typeof state.floors !== "object") state.floors = freshFloors();
  if (!state.floors[2]) state.floors[2] = freshFloors()[2];
  const f2 = state.floors[2];
  f2.unlocked = Boolean(f2.unlocked);
  f2.facilities = { gacha: 0, claw: 0, arcade: 0, karaoke: 0, ...(f2.facilities || {}) };
  if (typeof f2.pendingGold !== "number" || !Number.isFinite(f2.pendingGold)) f2.pendingGold = 0;
  if (typeof f2.revenueAcc !== "number" || !Number.isFinite(f2.revenueAcc)) f2.revenueAcc = 0;
  if (!Array.isArray(f2.guests)) f2.guests = [];
  if (state.activeFloor !== 1 && state.activeFloor !== 2 && state.activeFloor !== 3) state.activeFloor = 1;
  if (state.activeFloor === 2 && !f2.unlocked) state.activeFloor = 1;
  ensureRankFloor(state);
  if (state.activeFloor === 3 && !isRankFloorOpen(state)) state.activeFloor = 1;
  return f2;
}

export function isFloor2Unlocked(state) {
  return Boolean(state?.floors?.[2]?.unlocked);
}

export function floor2LevelRequired() {
  return BALANCE.unlockLevel.floor2 || 5;
}

export function canUnlockFloor2(state) {
  if (!state || isFloor2Unlocked(state)) return { ok: false, reason: "already" };
  if ((state.level || 1) < floor2LevelRequired()) return { ok: false, reason: "level" };
  if ((state.gold || 0) < FLOOR2_UNLOCK_COST) return { ok: false, reason: "gold" };
  return { ok: true };
}

export function facilityUpgradeCost(def, currentLv = 0) {
  return def.cost + currentLv * def.stepCost;
}

export function floor2DailyUpkeep(state) {
  const f2 = state?.floors?.[2];
  if (!f2?.unlocked) return 0;
  let total = 0;
  for (const def of FLOOR2_FACILITIES) {
    const lv = f2.facilities?.[def.id] || 0;
    if (lv > 0) total += def.upkeep * lv;
  }
  return total;
}

/** 2층 복합 놀이공간 개방 (가챠샵 Lv.1 기본 포함) */
export function unlockFloor2(state) {
  if (state?.dayPhase === "closing") return { ok: false, reason: "settling" }; // 정산 대기 중 구매 금지 (12-09: 화면 잔고는 고정비 차감 전이라 쓰면 확정 때 폐업)
  const check = canUnlockFloor2(state);
  if (!check.ok) return check;
  { const guard = buyGuard(state, FLOOR2_UNLOCK_COST); if (guard) return guard; }
  const f2 = ensureFloors(state);
  state.gold -= FLOOR2_UNLOCK_COST;
  recordOutsideCash(state, "2층 개방", -FLOOR2_UNLOCK_COST);
  f2.unlocked = true;
  if (!f2.facilities.gacha) f2.facilities.gacha = 1;
  state.hearts += 20;
  state.exp += 80;
  if (!state.events) state.events = [];
  state.events.push({
    id: "ev-f2-unlock-" + (++state.nextUid),
    kind: "level",
    icon: "party",
    x: 400,
    y: 220,
    text: "2층 복합 놀이공간 오픈!",
    sound: "level",
    fx: "unlock",
  });
  return { ok: true };
}

/** 2층 시설 설치/업그레이드 (Lv.0 -> Lv.3) */
export function upgradeFloor2Facility(state, facilityId) {
  if (state?.dayPhase === "closing") return { ok: false, reason: "settling" }; // 정산 대기 중 구매 금지 (12-09: 화면 잔고는 고정비 차감 전이라 쓰면 확정 때 폐업)
  const f2 = ensureFloors(state);
  if (!f2.unlocked) return { ok: false, reason: "locked" };
  const def = FLOOR2_FACILITIES.find((f) => f.id === facilityId);
  if (!def) return { ok: false, reason: "invalid" };
  const lv = f2.facilities[facilityId] || 0;
  if (lv >= def.maxLv) return { ok: false, reason: "max" };
  const cost = facilityUpgradeCost(def, lv);
  if (state.gold < cost) return { ok: false, reason: "gold" };
  { const guard = buyGuard(state, cost); if (guard) return guard; }
  state.gold -= cost;
  recordOutsideCash(state, "2층 시설", -cost);
  f2.facilities[facilityId] = lv + 1;
  state.hearts += 6;
  state.exp += 28;
  if (!state.events) state.events = [];
  state.events.push({
    id: "ev-f2-fac-" + (++state.nextUid),
    kind: "level",
    icon: "star",
    x: def.rect.x + def.rect.w / 2,
    y: def.rect.y + def.rect.h / 2,
    text: `${def.name} Lv.${lv + 1}!`,
    sound: "level",
    fx: "unlock",
  });
  return { ok: true, level: lv + 1, cost };
}

/** 갈 수 있는 층 목록 (1층은 항상, 2층은 개방 후, 3층은 지역 대표 이상) */
export function availableFloors(state) {
  const out = [1];
  if (isFloor2Unlocked(state)) out.push(2);
  if (isRankFloorOpen(state)) out.push(3);
  return out;
}

/** 층 버튼: 지금 층 다음으로 갈 수 있는 층 */
export function nextFloor(state) {
  const list = availableFloors(state);
  const i = list.indexOf(state.activeFloor || 1);
  return list[(i + 1) % list.length];
}

export const FLOOR_LABEL = { 1: "1F PC방", 2: "2F 놀이공간", 3: "3F 프로층" };

/** 층 이동 (1층 PC방 · 2층 놀이공간 · 3층 등급 전용층) */
export function switchFloor(state, targetFloor) {
  const f2 = ensureFloors(state);
  const next = targetFloor === 2 || targetFloor === 3 ? targetFloor : 1;
  if (next === 2 && !f2.unlocked) return { ok: false, reason: "locked" };
  if (next === 3 && !isRankFloorOpen(state)) return { ok: false, reason: "locked" };
  state.activeFloor = next;
  if (state.boss) {
    state.boss.x = STAIRS_POINT.x + 26;
    state.boss.y = STAIRS_POINT.y;
    state.boss.targetX = state.boss.x;
    state.boss.targetY = state.boss.y;
    state.boss.path = [];
    state.boss.task = null;
  }
  return { ok: true, floor: next };
}

/** 2층 누적 동전 수익 직접 수거 (2층에서 직접 수거 시 +20% 보너스!) */
export function collectFloor2Revenue(state, { bonus = true } = {}) {
  const f2 = ensureFloors(state);
  const raw = Math.floor(f2.pendingGold || 0);
  if (raw <= 0) return { ok: false, gold: 0 };
  const gold = bonus ? Math.round(raw * 1.2) : raw;
  f2.pendingGold = Math.max(0, f2.pendingGold - raw);
  state.gold += gold;
  state.totalEarned += gold;
  if (state.meta?.stats) state.meta.stats.earned += gold;
  if (state.ledger?.inc) state.ledger.inc.floor2 = (state.ledger.inc.floor2 || 0) + gold;
  if (!state.events) state.events = [];
  state.events.push({
    id: "ev-f2-col-" + (++state.nextUid),
    kind: "gold",
    icon: "gold",
    x: state.boss?.x || 400,
    y: (state.boss?.y || 260) - 26,
    text: `+${gold}G (2층 수거)`,
    sound: "coin",
    fx: "coin",
  });
  return { ok: true, gold };
}

const F2_AVATARS = ["010545", "300545", "7009a3", "100350", "800899", "942899"];

/** 영업 중 2층 복합 공간 수익 및 구경 손님 시뮬레이션 */
export function stepFloor2(state, effDt, gameMin) {
  const f2 = ensureFloors(state);
  if (!f2.unlocked) return;

  const activeFacs = FLOOR2_FACILITIES.filter((d) => (f2.facilities[d.id] || 0) > 0);
  if (!activeFacs.length) return;

  // 정전 중에는 2층 기계도 일시 중단
  if (state.blackout) return;

  let hourlyTotal = 0;
  for (const def of activeFacs) {
    const lv = f2.facilities[def.id] || 0;
    hourlyTotal += def.revenuePerHour * (1 + (lv - 1) * 0.45);
  }
  const earned = hourlyTotal * (gameMin / 60);
  f2.pendingGold = (f2.pendingGold || 0) + earned;
  f2.revenueAcc = (f2.revenueAcc || 0) + earned;

  // 자동 정산 흐름: 일정 금액(60G) 쌓이면 절반은 자동 입금, 절반은 직접 수거 보너스 박스로 누적
  if (f2.revenueAcc >= 60) {
    const autoPay = 30;
    f2.revenueAcc -= 60;
    f2.pendingGold = Math.max(0, f2.pendingGold - autoPay);
    state.gold += autoPay;
    state.totalEarned += autoPay;
    if (state.meta?.stats) state.meta.stats.earned += autoPay;
    if (state.ledger?.inc) state.ledger.inc.floor2 = (state.ledger.inc.floor2 || 0) + autoPay;
    state.hearts += 1;
    if (!state.events) state.events = [];
    state.events.push({
      id: "ev-f2-auto-" + (++state.nextUid),
      kind: "gold",
      icon: "gold",
      auto: true,
      x: 400,
      y: 260,
      text: `+${autoPay}G`,
      sound: "coin",
    });
  }

  // 2층 구경/이용 손님 AI (최대 6명)
  const targetGuests = Math.min(6, activeFacs.length * 2);
  while (f2.guests.length < targetGuests) {
    const pick = activeFacs[f2.guests.length % activeFacs.length];
    f2.guests.push({
      id: "f2g-" + (++state.nextUid),
      avatar: F2_AVATARS[(f2.guests.length + state.day) % F2_AVATARS.length],
      x: STAIRS_POINT.x + 28,
      y: STAIRS_POINT.y,
      tx: pick.rect.x + 48 + Math.random() * (pick.rect.w - 96),
      ty: pick.rect.y + 56 + Math.random() * (pick.rect.h - 88),
      dir: "right",
      wait: 0,
    });
  }
  for (const g of f2.guests) {
    const dx = g.tx - g.x;
    const dy = g.ty - g.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= 3) {
      g.wait += effDt;
      if (g.wait >= 3.5) {
        g.wait = 0;
        const pick = activeFacs[Math.floor(Math.random() * activeFacs.length)];
        g.tx = pick.rect.x + 48 + Math.random() * (pick.rect.w - 96);
        g.ty = pick.rect.y + 56 + Math.random() * (pick.rect.h - 88);
      }
    } else {
      const step = Math.min(dist, 56 * effDt);
      g.x += (dx / dist) * step;
      g.y += (dy / dist) * step;
      g.dir = Math.abs(dy) > Math.abs(dx) * 1.1 ? (dy < 0 ? "up" : "down") : (dx < 0 ? "left" : "right");
    }
  }
}
