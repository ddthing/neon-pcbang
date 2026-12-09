import test from "node:test";
import assert from "node:assert/strict";
import {
  AD_LIMITS, AD_REWARDS, canWatchAd, applyAdReward, recordAdEvent, requestRewardedAd,
} from "../public/tycoon-ads.mjs";
import {
  createCleanState, completeDay, getCookingSpecFor, hireAdditionalStaff,
} from "../public/tycoon-engine.mjs";
import { spawnRateMult } from "../public/tycoon-pricing.mjs";
import { previewBooks } from "../public/tycoon-economy.mjs";
import { serializeSave, migrateSave, SAVE_SOFT_LIMIT } from "../public/tycoon-save.mjs";

test("S5-1: 비현금 광고 보상 6종 효과 및 직접 골드 미지급 검증", () => {
  const s = createCleanState({ dayPhase: "open" });
  const baseGold = s.gold;

  // 1) guest_boost: 손님 유입 1.2배, 현금 변동 0
  const baseSpawn = spawnRateMult(s, s.unlockedZones);
  let t = 1_000_000;
  let r = applyAdReward(s, "guest_boost", t);
  assert.equal(r.ok, true);
  assert.equal(s.gold, baseGold);
  assert.ok(Math.abs(spawnRateMult(s, s.unlockedZones) - baseSpawn * 1.2) < 1e-6);

  // 2) cook_boost: 조리 구간 확대
  t += AD_LIMITS.cooldownMs;
  const specBefore = getCookingSpecFor(s, "cup_ramen");
  r = applyAdReward(s, "cook_boost", t);
  assert.equal(r.ok, true);
  assert.equal(s.gold, baseGold);
  const specAfter = getCookingSpecFor(s, "cup_ramen");
  assert.ok(specAfter.perfectRange[0] < specBefore.perfectRange[0]);
  assert.ok(specAfter.goodRange[1] > specBefore.goodRange[1]);

  // 3) instant_clean: 더러운 좌석 즉시 정리
  s.seatStates["st-1"] = { occupantId: null, need: null, dirty: true, dirtyAt: s.minutes };
  s.seatStates["st-2"] = { occupantId: null, need: null, dirty: true, dirtyAt: s.minutes };
  t += AD_LIMITS.cooldownMs;
  r = applyAdReward(s, "instant_clean", t);
  assert.equal(r.ok, true);
  assert.equal(s.gold, baseGold);
  assert.equal(s.seatStates["st-1"].dirty, false);
  assert.equal(s.seatStates["st-2"].dirty, false);

  // 4) cosmetic_box: 미해금 코스메틱 순차 해금 -> 전부 보유 시 칭호 해금 (현금 0)
  t += AD_LIMITS.cooldownMs;
  r = applyAdReward(s, "cosmetic_box", t);
  assert.equal(r.ok, true);
  assert.equal(s.gold, baseGold);
  assert.equal(s.meta.unlocks.cosmetics.length, 1);

  // 나머지 3종 강제 해금 후 상자 열면 '럭키 박스 오너' 칭호 획득
  s.meta.unlocks.cosmetics.push("gold_apron", "rgb_visor", "vip_uniform");
  r = applyAdReward(s, "cosmetic_box", t, { force: true });
  assert.equal(r.ok, true);
  assert.ok(s.meta.unlocks.titles.includes("럭키 박스 오너"));
  assert.equal(s.gold, baseGold);
});

test("S5-2: 정산 감면권 상한 (이자 최대 50G · 알바 급여 최대 150G) 및 조건부 자격 검증", () => {
  const s = createCleanState({ dayPhase: "prep" }); // 고용은 정산 대기 전에 (12-09 정산 대기 중 구매 금지)
  s.day = 5;
  s.ads.day = 5;
  s.gold = 5000;
  s.unlockedZones.push("solo", "couple");
  assert.equal(hireAdditionalStaff(s, "cat_server").ok, true);
  assert.equal(hireAdditionalStaff(s, "tech_squirrel").ok, true);
  assert.equal(hireAdditionalStaff(s, "bear_cleaner").ok, true);
  assert.equal(hireAdditionalStaff(s, "cat_server").ok, true);
  s.gold = -1500; // 큰 마이너스 잔고로 이자 발생
  s.dayPhase = "closing";

  assert.equal(canWatchAd(s, "interest_waiver", 10_000, { hasInterest: false }).reason, "no_interest");
  assert.equal(canWatchAd(s, "wage_waiver", 10_000, { hasWage: false }).reason, "no_wage");

  const before = previewBooks(s, []);
  assert.ok(before.exp.interest > 0 && before.exp.interest <= 50);
  assert.ok(before.exp.wage > 150);

  let now = 500_000;
  assert.equal(applyAdReward(s, "wage_waiver", now, { ctx: { hasWage: true } }).ok, true);
  const mid = previewBooks(s, []);
  assert.equal(mid.wageWaiverAmt, 150);
  assert.equal(before.exp.wage - mid.exp.wage, 150);

  now += AD_LIMITS.cooldownMs;
  assert.equal(applyAdReward(s, "interest_waiver", now, { ctx: { hasInterest: true } }).ok, true);
  const after = previewBooks(s, []);
  const expectedInterestWaiver = Math.min(50, mid.exp.interest);
  assert.equal(after.interestWaiverAmt, expectedInterestWaiver);
  assert.equal(mid.exp.interest - after.exp.interest, expectedInterestWaiver);
  assert.equal(after.projectedGold - mid.projectedGold, expectedInterestWaiver);
});

test("S5-3: 5분 쿨다운 · 1일 6회 · 항목별 한도 · 중단 무보상 · AdinPlay 어댑터 · 세이브 크기", async () => {
  const s = createCleanState({ dayPhase: "open" });
  let t = 1_000_000;
  assert.equal(applyAdReward(s, "guest_boost", t).ok, true);
  // 5분 미경과 시 쿨다운 차단
  const cd = canWatchAd(s, "cook_boost", t + 60_000);
  assert.equal(cd.ok, false);
  assert.equal(cd.reason, "cooldown");

  // 쿨다운 후 같은 항목 재시청 시 항목별 한도(1회) 차단
  t += AD_LIMITS.cooldownMs;
  assert.equal(canWatchAd(s, "guest_boost", t).reason, "reward_limit");

  // 일일 6회 채우기
  const ids = ["cook_boost", "instant_clean", "instant_clean", "cosmetic_box", "wage_waiver"];
  for (const id of ids) {
    assert.equal(applyAdReward(s, id, t).ok, true, id);
    t += AD_LIMITS.cooldownMs;
  }
  assert.equal(s.ads.todayCount, 6);
  assert.equal(canWatchAd(s, "interest_waiver", t, { hasInterest: true }).reason, "daily_limit");

  // 다음 날 정산 시 일일 횟수·버프 초기화
  completeDay(s);
  assert.equal(canWatchAd(s, "guest_boost", t + AD_LIMITS.cooldownMs).ok, true);

  // 모의 광고 중간 중단 시 보상 없음
  let completed = false;
  let failedReason = null;
  requestRewardedAd({
    rewardId: "guest_boost",
    onShowMock: ({ cancel }) => cancel(),
    onComplete: () => { completed = true; },
    onFail: (reason) => { failedReason = reason; },
  });
  assert.equal(completed, false);
  assert.equal(failedReason, "cancelled");

  // AdinPlay 런타임 어댑터 분기 검증
  const prevAip = globalThis.aiptag;
  try {
    let aipDone = false;
    globalThis.aiptag = {
      cmd: { player: { push: (fn) => fn() } },
      adplayer: { startRewardedVideo: async () => true },
    };
    requestRewardedAd({
      rewardId: "cook_boost",
      onShowMock: () => { assert.fail("AdinPlay 활성 시 mock 으로 떨어지면 안 됨"); },
      onComplete: ({ provider }) => { aipDone = provider === "adinplay"; },
    });
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(aipDone, true);
  } finally {
    globalThis.aiptag = prevAip;
  }

  // 텔레메트리 로그 30건 상한 + 세이브 직렬화 크기 한도 이내
  for (let i = 0; i < 40; i++) recordAdEvent(s, { id: "guest_boost", ok: true });
  assert.equal(s.ads.log.length, AD_LIMITS.logMax);
  const raw = serializeSave(s);
  assert.ok(raw.length < SAVE_SOFT_LIMIT);
  const { state: loaded } = migrateSave(JSON.parse(raw));
  assert.equal(loaded.ads.log.length, AD_LIMITS.logMax);
  assert.equal(AD_REWARDS.length, 6);
});
