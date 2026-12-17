// 「다음 추천」 카드 (화면 정리 4단계, docs/ui-refresh-plan.md 2절, 사용자 승인 12-14)
//
// 영업 준비 중, 아래 카드 자리가 비었을 때 「지금 바로 할 수 있는 일」 한 가지만 보여 준다.
// - 고르는 순서는 「다음 목표」(tycoon-guide.mjs MID_TERM_MILESTONES)와 같은 흐름: 다음 구역 열기 → 제일 낮은 구역 PC 올리기 → 첫 알바 채용.
//   12-17: 그 앞에 무인 결제 키오스크. 초반에 사장님 손이 가장 많이 가는 일이 계산대 결제라서(모의 분당 6번, 할 일의 절반),
//   처음 하는 사람이 꾸미기 목록 맨 아래 키오스크를 못 찾고 바쁘다고 느꼈다 (사용자 「처음 시작하는 사람은 너무 바쁘다고 해」, 1안 승인).
// - 지금 골드에서 다음 영업 시작 비용(openingCosts)을 남기고도 살 수 있는 것만. 추천을 따르다 빚지지 않게.
// - 살 수 있는 게 없으면 null (「모아 보세요」 같은 재촉 없음, AGENTS.md 차분한 UI 원칙).
// - 닫으면 그날은 다시 안 뜬다 (state.meta.hints.recoDay = 그날 일차).
// 순수 모듈: state 를 읽기만 한다.

import { BALANCE } from "./tycoon-balance.mjs";
import { ZONES, STAFF_TYPES, pcUpgradeCost, activeZoneSeats, hasAutoCheckout } from "./tycoon-engine.mjs";
import { openingCosts, computeFixedCosts } from "./tycoon-economy.mjs";

const fmt = (n) => Math.round(n).toLocaleString("ko-KR");

/** 오늘 추천을 닫았는지 */
export const recoDismissed = (state) => state?.meta?.hints?.recoDay === (state?.day || 1);

/** 추천 닫기: 다음 날까지 안 뜬다 */
export function dismissReco(state) {
  if (!state.meta) state.meta = {};
  if (!state.meta.hints) state.meta.hints = {};
  state.meta.hints.recoDay = state.day || 1;
}

/** 후보 셋 (살 수 있는지와 상관없이 순서대로) */
export function recoCandidates(state) {
  const out = [];
  if (!hasAutoCheckout(state)) {
    out.push({
      id: "kiosk", kind: "kiosk", tab: "build", focus: "kiosk", cost: BALANCE.autoKioskCost || 450,
      title: "무인 결제 키오스크 들이기",
      line: "손님이 나갈 때 계산대를 누르지 않아도 요금이 알아서 정산돼요.",
    });
  }
  const unlocked = state.unlockedZones || ["starter"];
  const nextZone = ZONES.find(({ id }) => id !== "starter" && !unlocked.includes(id));
  if (nextZone) {
    const seats = activeZoneSeats(state, nextZone).length;
    const rentNow = computeFixedCosts(state).rent;
    const rentAfter = computeFixedCosts({ ...state, unlockedZones: [...unlocked, nextZone.id] }).rent;
    out.push({
      id: `zone:${nextZone.id}`, kind: "zone", tab: "build", cost: nextZone.cost,
      title: `${nextZone.name} 열기`,
      line: `좌석이 ${seats}석 늘어요. 임대료는 하루 ${fmt(rentAfter - rentNow)} G 더 나가요.`,
    });
  }
  const opened = ZONES.filter(({ id }) => unlocked.includes(id));
  const low = opened
    .map((z) => ({ z, tier: Math.max(1, Math.min(3, state.zonePcTier?.[z.id] || 1)) }))
    .filter(({ tier }) => tier < 3)
    .sort((a, b) => a.tier - b.tier)[0];
  if (low) {
    const mult = BALANCE.pcTierFeeMult;
    const pct = Math.round((mult[low.tier] / mult[low.tier - 1] - 1) * 100);
    out.push({
      id: `pc:${low.z.id}:${low.tier + 1}`, kind: "pc", tab: "build", cost: pcUpgradeCost(low.z, low.tier),
      title: `${low.z.name} PC Lv.${low.tier + 1}로 올리기`,
      line: `이 구역 PC 요금이 ${pct}% 올라요.`,
    });
  }
  const staffed = state.staffRoster?.length || Object.values(state.staffHired || {}).some((lv) => lv > 0);
  if (!staffed) {
    const first = STAFF_TYPES[0];
    out.push({
      id: `staff:${first.id}`, kind: "staff", tab: "staff", cost: first.baseCost,
      title: `${first.name} 채용`,
      line: `${first.desc}. 일당은 ${fmt(first.wage)} G예요.`,
    });
  }
  return out;
}

/** 지금 보여 줄 추천 하나, 없으면 null */
export function nextRecommendation(state, { guideOn = false } = {}) {
  if (!state || guideOn || state.dayPhase !== "prep" || state.closure || state.scenario) return null;
  if (recoDismissed(state)) return null;
  const budget = (state.gold || 0) - openingCosts(state).total;
  return recoCandidates(state).find((c) => c.cost <= budget) || null;
}
