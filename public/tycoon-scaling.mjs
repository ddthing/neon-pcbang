// 장기 유저 스케일링 (컨텐츠 확장 축 1 보강, 2026-12-07 사용자 승인)
// 가게 등급이 오를수록 난이도와 보상을 함께 올린다. 벌금형 소진은 없다 — 골드는 정비(새 장비 보너스)로만 나간다.
//   손님 증가(용량 압박) = 등급 보너스 spawnMult (tycoon-achievements SHOP_RANKS, 기존)
//   손님 기대치 = 입장 만족도 −N (원인 「높아진 기대치」) · 대신 객단가(요금) +x%
//   시설 노후화 = 구역별 이용 횟수만큼 낡아 고장 확률 상승 → 「장비 정비」로 새것처럼 + 「새로 정비한 장비」 만족 보너스
//   고정비 = 임대료 ×(등급 배율)
//   경쟁점 = 매력 ×(등급 배율)
// 순수 ESM (브라우저·Node 공용, 시스템 이모지 금지)
import { shopRankDef } from "./tycoon-achievements.mjs";

export const SCALING = Object.freeze({
  // 등급 단계 0(골목) ~ 4(전국구). 동네 가게(1)는 4일차쯤 오르므로 압박은 동네 명소(2)부터
  // (80일 장기 시뮬: 1단계부터 걸면 절반 플레이 매장이 더 일찍 문을 닫았다)
  expectSat: [0, 0, -2, -3, -5],
  // 12-07 뮤즈 실측 반영: 임대료는 고정비라 손이 느린 가게일수록 아프다(보통 플레이 8곳 중 5곳 폐업).
  // 그래서 임대료 인상은 작게, 대신 오른 등급값은 요금(객단가)으로 돌려준다.
  // 보통 플레이(75% 대응·알바 고용) 명소 구간 영업 이익 약 450G/일 (scripts/sim-balance.mjs long-mid)
  feeMult: [1, 1, 1.25, 1.28, 1.32], // 12-07 뮤즈 재검수: 명소 +15%로는 보통 플레이 384G/일(목표 450~500) → +25%
  // 12-07 후반 빠듯함 검토(사용자 요청): 보통 플레이가 지역 대표 628·전국구 437G/일로 떨어지고 3곳 중 1곳 폐업
  // → 임대료 1.3/1.5 → 1.2/1.3, 경쟁점 매력 1.08/1.12 → 1.03/1.05 (+ 경쟁점 평판은 밀릴 때만 상승, tycoon-rival)
  // 결과(runLong mid 3시드): 명소 930 · 지역 대표 940 · 전국구 1,210G/일, 폐업 0 / 완벽 1,500 · 2,630 · 3,210
  rentMult: [1, 1, 1.1, 1.2, 1.3],
  rivalMult: [1, 1, 1.0, 1.03, 1.05],
  wear: {
    // 한 번 이용(퇴장)마다 쌓이는 노후도. 동네 명소(2단계)부터 낡는다
    perSession: [0, 0, 0.5, 0.65, 0.8],
    full: 120,          // 이만큼 쌓이면 최대로 낡음
    bsMaxMult: 1.5,     // 최대로 낡으면 고장 확률 ×1.5
    freshBelow: 0.2,    // 노후도 20% 미만 = 「새로 정비한 장비」
    freshSat: 2,
    costPerSeat: [18, 30, 45], // PC 등급(Lv.1~3)별 좌석당 정비비
    minWearToService: 0.1,
  },
});

const clampTier = (t) => Math.max(0, Math.min(4, Math.floor(Number(t) || 0)));

export function rankTierOf(state) {
  return clampTier(shopRankDef(state?.meta?.shopRank?.id).tier);
}

const at = (list, state) => list[rankTierOf(state)] ?? 1;

export const rankExpectSat = (state) => at(SCALING.expectSat, state);
export const rankFeeMult = (state) => at(SCALING.feeMult, state);
export const rankRentMult = (state) => at(SCALING.rentMult, state);
export const rankRivalMult = (state) => at(SCALING.rivalMult, state);

/** 구역 노후도 0..1 */
export function wearRatio(state, zoneId) {
  const v = Number(state?.pcWear?.[zoneId]) || 0;
  return Math.max(0, Math.min(1, v / SCALING.wear.full));
}

/** 손님 한 명이 이용을 마칠 때 */
export function addWear(state, zoneId) {
  const per = SCALING.wear.perSession[rankTierOf(state)] || 0;
  if (!per || !zoneId) return;
  if (!state.pcWear || typeof state.pcWear !== "object") state.pcWear = {};
  state.pcWear[zoneId] = Math.min(SCALING.wear.full, (Number(state.pcWear[zoneId]) || 0) + per);
}

export function wearBluescreenMult(state, zoneId) {
  return 1 + (SCALING.wear.bsMaxMult - 1) * wearRatio(state, zoneId);
}

/** 갓 정비한 장비 (낡기 시작하는 등급부터 — 그 전엔 노후화가 없으니 보너스도 없다) */
export function isFreshGear(state, zoneId) {
  return (SCALING.wear.perSession[rankTierOf(state)] || 0) > 0 && wearRatio(state, zoneId) < SCALING.wear.freshBelow;
}

export function serviceCost(state, zoneId, seatCount) {
  const tier = Math.max(1, Math.min(3, state?.zonePcTier?.[zoneId] || 1));
  return Math.round(SCALING.wear.costPerSeat[tier - 1] * Math.max(1, seatCount) * Math.max(0.25, wearRatio(state, zoneId)));
}

export function canService(state, zoneId) {
  return wearRatio(state, zoneId) >= SCALING.wear.minWearToService;
}

/** 노후도를 0으로. 골드 차감은 호출하는 쪽(엔진)이 장부에 기록한다 */
export function resetWear(state, zoneId) {
  if (!state.pcWear || typeof state.pcWear !== "object") state.pcWear = {};
  state.pcWear[zoneId] = 0;
}

export function wearLabel(ratio) {
  return ratio < SCALING.wear.freshBelow ? "새 장비" : ratio < 0.5 ? "조금 낡음" : ratio < 0.8 ? "낡음" : "많이 낡음";
}

/** 등급 카드용 요약 */
export function scalingSummary(state) {
  const t = rankTierOf(state);
  return {
    tier: t,
    expectSat: SCALING.expectSat[t],
    feePct: Math.round((SCALING.feeMult[t] - 1) * 100),
    rentPct: Math.round((SCALING.rentMult[t] - 1) * 100),
    rivalPct: Math.round((SCALING.rivalMult[t] - 1) * 100),
    wears: (SCALING.wear.perSession[t] || 0) > 0,
  };
}
