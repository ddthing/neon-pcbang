// 사과 선물 (12-14 사용자 「서버 오류로 접속이 안 됐던 것 사과의 의미로 사과 모자랑 옷 세트」).
// 기간 안에 접속한 가게는 한입 사과 모자와 사과탕후루 옷을 한 번 받는다. 따로 기록을 두지 않고
// 파츠를 가졌는지로 판단한다(산 파츠·받은 파츠 목록 meta.unlocks.cosmetics 는 새 매장에도 남는다).
// 순수 ESM (브라우저·Node 테스트 공용, 시스템 이모지 금지). 엔진과 서로 import 하지 않는다.

export const SORRY_GIFT = Object.freeze({
  parts: Object.freeze(["cp_sorry_apple_hat", "cp_sorry_tanghulu_suit"]),
  // 이 시각(한국 2027-01-01 00:00) 전까지 접속하면 받는다
  untilMs: Date.UTC(2026, 11, 31, 15, 0, 0),
});

/** 기간 안이고 아직 못 받았으면 파츠를 넣고 받은 id 목록을 돌려준다 (없으면 빈 배열) */
export function claimSorryGift(state, now = Date.now()) {
  if (!(now < SORRY_GIFT.untilMs)) return [];
  const owned = state?.meta?.unlocks?.cosmetics;
  if (!Array.isArray(owned)) return [];
  const got = SORRY_GIFT.parts.filter((id) => !owned.includes(id));
  for (const id of got) owned.push(id);
  return got;
}
