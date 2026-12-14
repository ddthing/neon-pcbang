// 기능 해금 판정 한 곳 (12-14 개선 계획 ①, docs/tycoon-improve-plan.md).
// 매장 레벨(BALANCE.unlockLevel)과 영업 일차(BALANCE.unlockDay)를 둘 다 채워야 열린다.
// 이미 열려서 해금 안내를 받은 기능(meta.unlockSeen 의 안내 id)은 날짜가 모자라도 그대로 열어 둔다.
// 순수 모듈: BALANCE 만 읽는다 (해금 안내 모듈과 서로 import 하지 않게 안내 id 만 여기 둔다).

import { BALANCE } from "./tycoon-balance.mjs";

/** 기능 키 → 해금 안내 id (tycoon-unlock-guide.mjs UNLOCK_GUIDES). 저장에 남는 id 라 바꾸지 않는다 */
export const FEATURE_GUIDE_ID = Object.freeze({
  pricing: "lv-pricing", snackOps: "lv-snackops", staffMgmt: "lv-staffmgmt",
  floor2: "lv-floor2", night: "lv-night", missions: "lv-missions", missionsGold: "lv-missions-gold",
});

/** 미션 단계는 BALANCE.unlockLevel 에 없어서 여기서 레벨을 정한다 (questTier 와 같은 값) */
const EXTRA_LEVEL = { missions: 5, missionsGold: 10 };

export const unlockLevelOf = (key) => BALANCE.unlockLevel?.[key] ?? EXTRA_LEVEL[key] ?? 99;
export const unlockDayOf = (key) => BALANCE.unlockDay?.[key] ?? 1;

/**
 * 날짜 규칙 표시. 이 값이 없는 저장은 날짜 규칙이 생기기 전 가게라서, 그때 레벨로 이미 열려 있던 기능을
 * meta.unlockKeep 에 남겨 계속 열어 둔다 (쓰던 심야 영업·요금제·교대가 하루아침에 잠기지 않게).
 * 새 가게(createCleanState)는 처음부터 표시를 달고 시작해 이 예외를 받지 않는다.
 */
export const UNLOCK_DAY_RULE = 1;

/** 저장을 읽을 때(migrateSave) 한 번: 날짜 규칙 전 가게면 레벨로 열려 있던 기능을 남긴다. 값도 정리한다 */
export function grandfatherUnlocks(state) {
  const m = state?.meta;
  if (!m || typeof m !== "object") return;
  const keep = new Set((Array.isArray(m.unlockKeep) ? m.unlockKeep : []).filter((k) => k in FEATURE_GUIDE_ID));
  if (m.unlockDayRule !== UNLOCK_DAY_RULE) {
    for (const key of Object.keys(FEATURE_GUIDE_ID)) if ((state.level || 1) >= unlockLevelOf(key)) keep.add(key);
    m.unlockDayRule = UNLOCK_DAY_RULE;
  }
  if (keep.size) m.unlockKeep = [...keep];
  else delete m.unlockKeep;
}

/** 예전에 열린 적이 있어서(해금 안내 기록, 날짜 규칙 전 가게) 날짜 조건을 건너뛰는지 */
function openedBefore(state, key) {
  const m = state?.meta;
  if (Array.isArray(m?.unlockKeep) && m.unlockKeep.includes(key)) return true;
  const seen = m?.unlockSeen;
  const id = FEATURE_GUIDE_ID[key];
  return Boolean(id && seen && typeof seen === "object" && Object.prototype.hasOwnProperty.call(seen, id));
}

/** 이 기능을 지금 쓸 수 있는지 */
export function featureOpen(state, key) {
  if ((state?.level || 1) < unlockLevelOf(key)) return false;
  return (state?.day || 1) >= unlockDayOf(key) || openedBefore(state, key);
}

/**
 * 왜 잠겨 있는지: null(열림) | { reason: "level", level } | { reason: "day", day }.
 * 레벨이 모자라면 레벨을 먼저 알려 준다.
 */
export function featureLock(state, key) {
  if (featureOpen(state, key)) return null;
  const level = unlockLevelOf(key);
  if ((state?.level || 1) < level) return { reason: "level", level };
  return { reason: "day", day: unlockDayOf(key) };
}
