import test from "node:test";
import assert from "node:assert/strict";
import {
  AVATAR_WARDROBE, normalizeAvatarCode, encodeAvatarCode, isCosmeticUnlocked,
} from "../public/tycoon-wardrobe.mjs";
import {
  TITLES, titleDef, rewardLabel, getAchievement, evaluateAchievements,
  grantEarlyTester,
} from "../public/tycoon-achievements.mjs";
import { createCleanState, equipTitle, startNewStore } from "../public/tycoon-engine.mjs";
import { serializeSave, migrateSave } from "../public/tycoon-save.mjs";
import { lookForAvatar } from "../public/tycoon-renderer.js";
import { OFFICIAL_LAUNCH_MS } from "../public/tycoon-achievements.mjs";
/** 정식 오픈 전 시각에서 돌린다 (얼리 테스터 칭호는 오픈 뒤에는 생기지 않는다) */
function beforeLaunch(fn) {
  const real = Date.now;
  Date.now = () => OFFICIAL_LAUNCH_MS - 60_000;
  try { return fn(); } finally { Date.now = real; }
}

test("S4-1: 11종 종족 × 악세사리 0..15 아바타 코드 왕복 및 3D 외형 변환 무결성", () => {
  assert.equal(AVATAR_WARDROBE.skins.length, 11);
  assert.equal(AVATAR_WARDROBE.accessories.length, 16);
  for (let s = 0; s < AVATAR_WARDROBE.skins.length; s++) {
    for (let a = 0; a < AVATAR_WARDROBE.accessories.length; a++) {
      const cfg = {
        skin: s,
        hair: s === 0 ? 2 : 0,
        hairColor: 1,
        outfit: (s + a) % AVATAR_WARDROBE.outfits.length,
        headset: a % AVATAR_WARDROBE.headsets.length,
        accessory: a,
        pattern: a % AVATAR_WARDROBE.patterns.length,
        expression: a % AVATAR_WARDROBE.expressions.length,
      };
      const code = encodeAvatarCode(cfg);
      const parsed = normalizeAvatarCode(code);
      assert.equal(parsed.skin, s);
      assert.equal(parsed.accessory, a);
      const look = lookForAvatar(code, "boss", false);
      assert.equal(look.accessory, a);
      assert.ok(look.fur);
      assert.ok(look.outfit);
    }
  }
});

test("S4-2: 업적 달성 시 기존 보상 유지 + 연동 코스메틱 4종 해금", () => {
  const s = createCleanState();
  for (const id of [12, 13, 14, 15]) {
    assert.equal(isCosmeticUnlocked(s, AVATAR_WARDROBE.accessories[id]), false);
  }
  for (const id of [0, 1, 2, 11]) {
    assert.equal(isCosmeticUnlocked(s, AVATAR_WARDROBE.accessories[id]), true);
  }

  // M-02 (라면 장인) -> induction + gold_apron
  s.meta.stats.served = 300;
  // M-04 (풀 하우스) -> perk + red_carpet + vip_uniform
  s.unlockedZones = ["starter", "solo", "couple", "guild", "island", "vip"];
  evaluateAchievements(s, { trigger: "tick" });
  assert.ok(s.meta.unlocks.furniture.includes("induction"));
  assert.ok(s.meta.unlocks.furniture.includes("red_carpet"));
  assert.ok(s.meta.perks.points >= 1);
  assert.equal(isCosmeticUnlocked(s, AVATAR_WARDROBE.accessories[13]), true);
  assert.equal(isCosmeticUnlocked(s, AVATAR_WARDROBE.accessories[15]), true);

  // C-02 (별점 맛집) & C-08 (심야의 제왕)
  evaluateAchievements(s, {
    trigger: "dayClose",
    summary: { avgSat: 92, incTotal: 3200, nightInc: 1100, lostBy: { repair: 0 }, noiseComplaints: 0, net: 1000 },
  });
  assert.equal(isCosmeticUnlocked(s, AVATAR_WARDROBE.accessories[12]), true);
  assert.equal(isCosmeticUnlocked(s, AVATAR_WARDROBE.accessories[14]), true);
  assert.ok(s.meta.unlocks.titles.includes("심야의 제왕"));
  assert.ok(rewardLabel(getAchievement("M-02").reward).includes("PC방 알바 앞치마"));
});

test("S4-3: 3등급 칭호 장착 검증 및 세이브·새 매장 이월 보존", () => beforeLaunch(() => {
  const s = createCleanState();
  assert.equal(s.equippedTitle, "초보 사장님");
  assert.ok(s.meta.unlocks.titles.includes("초보 사장님"));
  // 얼리 테스터는 서버가 베타 참여를 확인해 줄 때만 받는다
  assert.ok(!s.meta.unlocks.titles.includes("얼리 테스터"));
  assert.equal(equipTitle(s, "얼리 테스터").ok, false);
  assert.equal(equipTitle(s, "길모퉁이 재벌").ok, false);

  assert.equal(grantEarlyTester(s), true);
  assert.equal(s.equippedTitle, "얼리 테스터");
  assert.equal(equipTitle(s, "얼리 테스터").ok, true);

  // 전설 칭호 해금 후 장착
  s.meta.stats.earned = 100_000;
  evaluateAchievements(s, { trigger: "tick" });
  assert.equal(titleDef("길모퉁이 재벌").tier, "legendary");
  assert.equal(equipTitle(s, "길모퉁이 재벌").ok, true);

  const raw = JSON.parse(serializeSave(s));
  const { state: restored } = migrateSave(raw);
  assert.equal(restored.equippedTitle, "길모퉁이 재벌");

  const nextStore = startNewStore(restored);
  assert.equal(nextStore.equippedTitle, "길모퉁이 재벌");
  assert.ok(TITLES.some((t) => t.tier === "rare"));
}));
