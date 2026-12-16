// 선택형 보상형 광고(H-1 ~ H-4): 비현금 보상 6종, 1일 6회 · 5분 쿨다운 · 정산 연동 감면권, Mock + AdinPlay 어댑터.
// 직접 골드(G) 지급이나 강제/자동 팝업은 일절 두지 않는다.
import { AVATAR_WARDROBE, isCosmeticUnlocked } from "./tycoon-wardrobe.mjs";

/**
 * 혜택 화면 노출 스위치. 12-08 광고 심사 전이라 숨겼다가, 12-15 사용자 「서로 게임 홍보 영상」으로 다시 켠다.
 * 광고 회사 대신 다른 게임 홍보 영상(tycoon-promo.mjs)을 틀고, 끝까지 보면 혜택을 준다.
 */
export const ADS_ENABLED = true;

export const AD_LIMITS = {
  maxPerDay: 3, // 12-15 사용자: 하루 6번에서 3번으로 (숙제처럼 느껴지지 않게)
  cooldownMs: 5 * 60_000,
  interestWaiverCap: 50,
  wageWaiverCap: 150,
  logMax: 30,
};

export const AD_REWARDS = [
  { id: "guest_boost", name: "손님 유입 부스트", desc: "오늘 영업 손님 유입 +20%", icon: "sparkle", maxPerDay: 1 },
  { id: "instant_clean", name: "매장 즉시 청소", desc: "지금 지저분한 자리를 한 번에 치워요", icon: "broom", maxPerDay: 2 },
  { id: "wage_waiver", name: "알바 급여 지원", desc: "오늘 낸 알바 일급을 최대 150G 돌려받아요", icon: "staff", maxPerDay: 1, ledgerOnly: true },
  { id: "cook_boost", name: "조리 집중 버프", desc: "오늘 직접 조리하면 PERFECT와 GOOD 구간이 넓어져요", icon: "bowl", maxPerDay: 1 },
  { id: "cosmetic_box", name: "깜짝 코스메틱 상자", desc: "아직 없는 액세서리 하나를 받아요. 다 모았다면 칭호를 줘요", icon: "gift", maxPerDay: 1 },
];

export function adRewardDef(id) {
  return AD_REWARDS.find((r) => r.id === id) || null;
}

export function freshAdState(day = 1) {
  return {
    day,
    todayCount: 0,
    byIdToday: {},
    lastWatchedAt: 0,
    buffs: {
      guestBoostDay: 0,
      cookBoostDay: 0,
      interestWaiverDay: 0,
      wageWaiverDay: 0,
    },
    log: [],
  };
}

export function ensureAdState(state) {
  const base = freshAdState(state?.day || 1);
  if (!state) return base;
  if (!state.ads || typeof state.ads !== "object") {
    state.ads = base;
    return state.ads;
  }
  const ads = state.ads;
  if (!Number.isFinite(ads.day)) ads.day = base.day;
  ads.todayCount = Math.max(0, Math.floor(Number(ads.todayCount) || 0));
  if (!ads.byIdToday || typeof ads.byIdToday !== "object") ads.byIdToday = {};
  ads.lastWatchedAt = Math.max(0, Number(ads.lastWatchedAt) || 0);
  if (!ads.buffs || typeof ads.buffs !== "object") {
    ads.buffs = { ...base.buffs };
  } else {
    for (const k of Object.keys(base.buffs)) {
      if (!Number.isFinite(ads.buffs[k])) ads.buffs[k] = 0;
    }
  }
  if (!Array.isArray(ads.log)) ads.log = [];
  else if (ads.log.length > AD_LIMITS.logMax) ads.log = ads.log.slice(-AD_LIMITS.logMax);
  return ads;
}

export function resetDailyAdBuffs(state) {
  const ads = ensureAdState(state);
  const curDay = state?.day || ads.day || 1;
  if (ads.day !== curDay) {
    ads.day = curDay;
    ads.todayCount = 0;
    ads.byIdToday = {};
  }
  return ads;
}

export function getRemainingCooldownMs(state, now = Date.now()) {
  const ads = ensureAdState(state);
  if (!ads.lastWatchedAt || ads.lastWatchedAt <= 0) return 0;
  return Math.max(0, ads.lastWatchedAt + AD_LIMITS.cooldownMs - now);
}

export function canWatchAd(state, rewardId, now = Date.now(), ctx = {}) {
  const def = adRewardDef(rewardId);
  if (!def) return { ok: false, reason: "invalid" };
  const ads = ensureAdState(state);
  const curDay = state?.day || 1;
  const sameDay = ads.day === curDay;
  const todayCount = sameDay ? ads.todayCount : 0;
  const byId = sameDay ? (ads.byIdToday[rewardId] || 0) : 0;

  if (todayCount >= AD_LIMITS.maxPerDay) return { ok: false, reason: "daily_limit" };
  if (byId >= def.maxPerDay) return { ok: false, reason: "reward_limit" };
  const remainMs = getRemainingCooldownMs(state, now);
  if (remainMs > 0) return { ok: false, reason: "cooldown", remainMs };

  if (rewardId === "interest_waiver" && ctx.hasInterest === false) return { ok: false, reason: "no_interest" };
  if (rewardId === "wage_waiver" && ctx.hasWage === false) return { ok: false, reason: "no_wage" };
  return { ok: true, def };
}

export function recordAdEvent(state, evt) {
  const ads = ensureAdState(state);
  ads.log.push({ day: state?.day || 1, at: Date.now(), ...evt });
  if (ads.log.length > AD_LIMITS.logMax) {
    ads.log = ads.log.slice(-AD_LIMITS.logMax);
  }
  return ads.log;
}

export function applyAdReward(state, rewardId, now = Date.now(), opts = {}) {
  const ads = resetDailyAdBuffs(state);
  const chk = opts.force ? { ok: true, def: adRewardDef(rewardId) } : canWatchAd(state, rewardId, now, opts.ctx || {});
  if (!chk.ok || !chk.def) return { ok: false, reason: chk.reason || "invalid" };

  let detail = chk.def.desc;
  let rewardData = {};

  switch (rewardId) {
    case "guest_boost":
      ads.buffs.guestBoostDay = state.day;
      detail = "오늘은 손님이 20% 더 빨리 들어와요";
      break;
    case "cook_boost":
      ads.buffs.cookBoostDay = state.day;
      detail = "오늘은 조리 PERFECT와 GOOD 구간이 넓어져요";
      break;
    case "interest_waiver":
      ads.buffs.interestWaiverDay = state.day;
      detail = `오늘 마이너스 이자를 최대 ${AD_LIMITS.interestWaiverCap}G까지 깎아 줘요`;
      break;
    case "wage_waiver":
      ads.buffs.wageWaiverDay = state.day;
      detail = `오늘 알바 급여를 최대 ${AD_LIMITS.wageWaiverCap}G까지 대신 내 줘요`;
      break;
    case "instant_clean": {
      let cleaned = 0;
      for (const ss of Object.values(state.seatStates || {})) {
        if (ss && ss.dirty) {
          ss.dirty = false;
          ss.dirtyAt = null;
          cleaned += 1;
        }
      }
      rewardData = { cleaned };
      detail = cleaned > 0 ? `지저분한 자리 ${cleaned}곳을 싹 치웠어요` : "치울 자리가 없어요. 이미 다 깨끗해요";
      break;
    }
    case "cosmetic_box": {
      state.meta = state.meta || {};
      state.meta.unlocks = state.meta.unlocks || {};
      if (!Array.isArray(state.meta.unlocks.cosmetics)) state.meta.unlocks.cosmetics = [];
      if (!Array.isArray(state.meta.unlocks.titles)) state.meta.unlocks.titles = [];
      const lockedAcc = AVATAR_WARDROBE.accessories.find((a) => a.cosmeticId && !isCosmeticUnlocked(state, a));
      if (lockedAcc) {
        if (!state.meta.unlocks.cosmetics.includes(lockedAcc.cosmeticId)) {
          state.meta.unlocks.cosmetics.push(lockedAcc.cosmeticId);
        }
        rewardData = { cosmeticId: lockedAcc.cosmeticId };
        detail = `새 코스메틱이 생겼어요: '${lockedAcc.name}'`;
      } else if (!state.meta.unlocks.titles.includes("럭키 박스 오너")) {
        state.meta.unlocks.titles.push("럭키 박스 오너");
        rewardData = { titleId: "럭키 박스 오너" };
        detail = "새 칭호 '럭키 박스 오너'를 얻었어요";
      } else {
        state.hearts = (state.hearts || 0) + 10;
        rewardData = { hearts: 10 };
        detail = "코스메틱을 다 모아서 인기도 +10을 받았어요";
      }
      break;
    }
  }

  ads.todayCount += 1;
  ads.byIdToday[rewardId] = (ads.byIdToday[rewardId] || 0) + 1;
  ads.lastWatchedAt = now;
  recordAdEvent(state, { id: rewardId, ok: true, at: now });
  return { ok: true, reward: chk.def, detail, rewardData };
}

/** 유튜브 보상형 광고에 넘기는 보상 종류 id (사용자 정보 없이 읽을 수 있는 고정 문자열, 종류마다 하나) */
export function youtubeRewardId(rewardId) {
  return `pcbang-${String(rewardId).replace(/_/g, "-")}`;
}

/**
 * 보상형 광고 재생 요청:
 * - 유튜브 플레이어블 버전이면 유튜브 보상형 광고 (위 youtubeRewardId)
 * - AdinPlay SDK(window.aiptag.cmd.player + adplayer.startRewardedVideo)가 활성화되어 있으면 실제 광고 호출
 * - 심사 중이거나 미연동 환경이면 모의 보상형 광고 미리보기(onShowMock) 호출
 * - 중단(cancelled) · 차단(adblock) 시 onComplete 를 호출하지 않으므로 보상이 절대 지급되지 않는다.
 */
export function requestRewardedAd({ rewardId, onShowMock, onComplete, onFail } = {}) {
  const reward = adRewardDef(rewardId);
  if (!reward) {
    onFail?.("invalid");
    return;
  }

  // 유튜브 플레이어블 버전: 유튜브 보상형 광고 (ytgame.ads.requestRewardedAd, 보상 종류마다 고정 id). 끝까지 봐야 true
  const yt = typeof globalThis !== "undefined" && globalThis.__PLAYABLES__ ? globalThis.ytgame : null;
  if (yt?.ads && typeof yt.ads.requestRewardedAd === "function") {
    let settled = false;
    const finish = (ok, reason = null) => {
      if (settled) return;
      settled = true;
      if (ok) onComplete?.({ provider: "youtube", reward });
      else onFail?.(reason || "unavailable");
    };
    try {
      Promise.resolve(yt.ads.requestRewardedAd(youtubeRewardId(rewardId)))
        .then((earned) => finish(earned === true, earned === true ? null : "cancelled"))
        .catch(() => finish(false, "unavailable"));
    } catch {
      finish(false, "unavailable");
    }
    return;
  }
  if (typeof globalThis !== "undefined" && globalThis.__PLAYABLES__) {
    onFail?.("unavailable"); // 유튜브 버전에서는 다른 광고나 홍보 영상(바깥 주소)을 틀지 않는다
    return;
  }

  const aipPush = typeof globalThis !== "undefined" ? globalThis.aiptag?.cmd?.player?.push : null;
  if (typeof aipPush === "function" && globalThis.__ADINPLAY_CONFIG__?.forceMock !== true) {
    let settled = false;
    const finish = (ok, reason = null) => {
      if (settled) return;
      settled = true;
      if (ok) onComplete?.({ provider: "adinplay", reward });
      else onFail?.(reason || "adblock");
    };
    const timer = setTimeout(() => finish(false, "timeout"), 8000);
    try {
      globalThis.aiptag.cmd.player.push(() => {
        const player = globalThis.aiptag?.adplayer;
        if (player && typeof player.startRewardedVideo === "function") {
          Promise.resolve(player.startRewardedVideo({ rewardId }))
            .then((res) => {
              clearTimeout(timer);
              finish(res !== false, res === false ? "cancelled" : null);
            })
            .catch(() => {
              clearTimeout(timer);
              finish(false, "adblock");
            });
        } else {
          clearTimeout(timer);
          finish(false, "unavailable");
        }
      });
    } catch {
      clearTimeout(timer);
      finish(false, "adblock");
    }
    return;
  }

  if (typeof onShowMock === "function") {
    let settled = false;
    onShowMock({
      reward,
      complete: () => {
        if (settled) return;
        settled = true;
        onComplete?.({ provider: "mock", reward });
      },
      cancel: () => {
        if (settled) return;
        settled = true;
        onFail?.("cancelled");
      },
    });
    return;
  }

  onFail?.("unavailable");
}
