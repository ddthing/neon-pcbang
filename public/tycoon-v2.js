// 길모퉁이 PC방 타이쿤 v2 — Interactive Controller, Free-Pan Camera, Bottom Sheets, Cloud Save & Reset
import { AVATAR_WARDROBE, normalizeAvatarCode, encodeAvatarCode, isCosmeticUnlocked } from "./tycoon-wardrobe.mjs";
import {
  PART_SLOT_LABEL, partPrice, partsForSpecies, hiddenSpeciesPartCount, ownsPart, equippedParts, withPart, equipCosmeticPart, unequipCosmeticPart, buyCosmeticPart,
  ACCESSORY_PART_SLOT, partTab, clearPartsInSlot, wardrobeWithoutConflict, resolveWardrobeConflicts,
} from "./tycoon-cosmetic-shop.mjs";
import { SHOP_RENAME, SHOP_RENAME_ERROR_TEXT, shopRenameCost, shopRenameCostAt, shopRenameCount, renameShop } from "./tycoon-shop-rename.mjs";
import {
  WORLD_W, WORLD_H, TILE, COUNTER_BOX, KITCHEN_ANCHOR, ZONES, FURNITURE_CATALOG, RECIPES, STAFF_TYPES, SEASONS, COOK_QUALITY,
  pcUpgradeCost, recipeUpgradeCost, recipeSellPrice, getCookingSpecFor, evaluateCookingGauge, evaluateCookingSequence, evaluateCookingFry,
  createCleanState, expForLevel, unlockZone, furniturePlacementIssue, furnitureCutsRoute, placeFurniture, moveFurniture, removeFurniture, furnitureRefund,
  upgradeZonePcs, upgradeAllPlan, upgradeAllZonePcs, serviceZonePcs, serviceAllPlan, serviceAllZonePcs, zoneServiceCost, unlockOrUpgradeRecipe, hireOrUpgradeStaff, resolveSeatAction, claimQuest, claimWeeklyQuest, claimAttendance,
  STAFF_MULTI_MULT, maxStaffCount, staffRosterOf, hireAdditionalStaff, upgradeStaffInstance, staffInstanceDailyWage, staffFireSeverance, fireStaff, ensureStaffRoster,
  talkToNpc, giftNpc, stepSimulation, bossSkin, DEFAULT_AVATAR, computeDaySummary, completeDay, advanceStory, newYearBell, makeNewYearWish, crackBureom, giveSebae, sebaeStaff, townCharacter, computeDecorScore, computeReputation, reputationFactors, isPeakTime,
  isFurnitureUnlocked, furnitureLimit, staffDailyWage, startNewStore, closeStoreVoluntarily, beginDaySettlement, isRecipeAvailable,
  assignBossMove, assignBossTask, assignZoneClean, staffHandlingSeat, bossHoldsSeat, startBusinessDay, moveBossByVector, findNearestInteractable, findPlacedFurnitureAt,
  CUSTOMER_PERSONAS, FLOOR2_FACILITIES, FLOOR2_UNLOCK_COST,
  hasAutoCheckout, buyAutoKiosk, resolveCounterCheckout,
  isFloor2Unlocked, canUnlockFloor2, unlockFloor2, upgradeFloor2Facility, switchFloor, collectFloor2Revenue, restoreBlackout,
  expandZoneSeats, seatExpansionInfo, activeZoneSeats, zoneSeatSlots, getSeatDef,
  buyBackupLine, equipTitle, calendarNow,
  shopRankTier,
} from "./tycoon-engine.mjs";
import { furnitureRotation } from "./tycoon-pathfind.mjs";
import { facilityUpgradeCost, floor2LevelRequired, availableFloors, nextFloor, FLOOR_LABEL } from "./tycoon-floors.mjs";
import {
  RANK_FLOOR_ZONES, RANK_FLOOR_BY_ID, TOURNAMENT_EVERY, canBuildRankZone, buildRankZone, isRankZoneBuilt, isRankZoneActive,
  isRankFloorOpen, isTournamentDay, isMatchLive, rankFloorSpawnMult, rankExpandInfo, expandRankZone, rankSeatCount, standSeatCount,
  ARENA_STALLS, isStallOn, canUnlockStall, unlockStall,
} from "./tycoon-rank-floor.mjs";
import {
  ESPORTS, ensureEsports, isEsportsOpen, canFoundTeam, foundTeam, canRecruit, recruit, recruitCost, releasePlayer,
  esportsDailySalary, playerSalary, teamPower, winChance, daysToMatch, esportsSpawnMult,
  isStoveOpen, stoveDaysLeft, resignPlayer, letPlayerGo, canSignFreeAgent, signFreeAgent, faKindDef,
  campCost, canRunCamp, runCamp, campPower,
  acceptOffer, declineOffer, assignRetired, coachTrainBonus, casterIncome, applyBattleReward,
  canBuyFeast, buyFeast,
  LEAGUE_TEAMS, LEAGUE_STARS, leagueTeamName, leagueStarName, leagueTeamAce, nextOpponent, oppLabel,
  renameEsports, hasRenamedEsports, resetEsportsNames,
  TEAM_COLORS, setTeamColor, teamPattern, gearInfo, canBuyGear, buyGear, gearPower,
  ROLE_BY_ID, TRAIT_BY_ID, rivalId, headToHead, TACTICS, TACTIC_BY_ID, OPP_STYLE_BY_ID, oppStyle, tacticDelta, setTactic,
} from "./tycoon-esports.mjs";
import { NAME_MAX, NAME_ERROR_TEXT } from "./tycoon-names.mjs";
import { AUDIO_PREFS_KEY, DEFAULT_PREFS, normalizeAudioPrefs, pickBgm, sfxDef, sfxPitch, sfxAllowed, effectFor } from "./tycoon-audio.mjs";
import { playSfxDef, scheduleBgmStep } from "./tycoon-synth.mjs";
import { josa, pickJosa } from "./tycoon-ko.mjs";
import { listWeekly, weekdayOf } from "./tycoon-weekly.mjs";
import {
  TAX, TAX_DEDUCTIONS, ensureTax, taxSummary, billAmount, taxSeasonName, toggleDeduction, acceptEvasion, declineEvasion,
  canHireOctopus, hireOctopus, fileTax,
} from "./tycoon-tax.mjs";
import { LAB, LAB_INGREDIENTS, HIDDEN_RECIPES, isHiddenFound, labTriesLeft, canExperiment, runExperiment } from "./tycoon-lab.mjs";
import { dexSummary, dexEntries } from "./tycoon-collection.mjs";
import { chatterLine } from "./tycoon-chatter.mjs";
import { searchScore, searchItems, loadPins, togglePin, savePins } from "./tycoon-search.mjs";
import {
  SCENARIOS, SHARK, SHARK_TEXT, scenarioDef, isScenarioUnlocked, applyScenarioSetup, scenarioRule, scenarioProgressText,
  canTakeShark, canRescue, rescueScenario, recordScenarioResult,
} from "./tycoon-scenarios.mjs";
import { limitedActive, limitedLabel, menuMastery, MASTERY_ORDER_PER_LV, MASTERY_REGULAR_LV, MASTERY_REGULAR_SAT } from "./tycoon-menu.mjs";
import { BALANCE } from "./tycoon-balance.mjs";
import { MINIGAME_ART } from "./tycoon-minigame-art.mjs";
import { issueDef, activePatch, patchPending } from "./tycoon-pcdesk.mjs";
import {
  INCOME_KEYS, EXPENSE_KEYS, INCOME_LABELS, EXPENSE_LABELS, cogsRate, canTakeLoan, takeLoan, computeFixedCosts, openingDue, openingCosts, openingCostChange, OPENING_COST_KEYS, debtLimitFor,
  periodTrend,
} from "./tycoon-economy.mjs";
import {
  ACHIEVEMENTS, PERKS, TITLES, titleDef, titleLadderProgress, titleCondition, getAchievement, achievementProgress, achievementSummary, rewardLabel, unlockPerk, unlockablePerkCount, newPerkPointCount, markPerkPointsSeen, equipPerk, unequipPerk, perkSlots, evaluateAchievements,
  shopRankSummary, shopRankBonus, ownerNameBesideTitle, SHOP_RANKS,
  grantEarlyTester, grantBetaGraduate, EARLY_TESTER_TITLE, grantSeasonAwards,
} from "./tycoon-achievements.mjs";
import { listQuests } from "./tycoon-quests.mjs";
import { furnitureUpkeepTotal, takeShark, ownerLoanUsed } from "./tycoon-economy.mjs";
import { computeNoise, partitionPaths, noisePathSegments, zoneNoiseProfile } from "./tycoon-noise.mjs";
import { scalingSummary, wearRatio, wearLabel, canService, wearBluescreenMult, rankFeeMult } from "./tycoon-scaling.mjs";
import {
  featureUnlocked, setZonePrice, setPromo, buyNightLicense, setNightOps, zoneDemand, dayEndMinutes,
  MARKETING_ACTIONS, launchMarketing, ensureMarketing,
} from "./tycoon-pricing.mjs";
import {
  SHIFTS, SHIFT_BLOCKS, NIGHT_WAGE_MULT, shiftBlocks, toggleShiftBlock, wageFactor as staffWageFactor, TRAITS, staffRecord, isAbsent, setShift, trainStaff, trainCost, staffProficiency,
} from "./tycoon-staffmgmt.mjs";
import {
  CATEGORY_LABELS, SET_MENUS, snackOpsUnlocked, setStockMode, buyStock, stockServings, toggleSet,
  MENU_PRICE_RANGE, menuPriceMult, setMenuPrice, menuSalesSummary,
} from "./tycoon-snackbar.mjs";
import { STORY, storyForecast, storyScene, storyShelf, specialRegular } from "./tycoon-stories.mjs";
import { normalizeCoopView, claimCoopStages, coopDaysLeft } from "./tycoon-coop.mjs";
import { NEWYEAR, NEWYEAR_GREETINGS, zodiacOf, syncNewYear, newYearPhase, newYearBanner, drainNewYear } from "./tycoon-newyear.mjs";
import { claimSorryGift } from "./tycoon-sorry-gift.mjs";
import { KDAYS, SEOL, BOREUM, NATIONAL, FINALS, finalsWatching, crackDue, syncKdays, kdayBanner, dongjiBowls, dongjiWard, drainKdays, sebaeDue, finalsMatch, finalsTeams, finalsNotice } from "./tycoon-kdays.mjs";
import { OCCASIONS, occasionForecast, occasionTimeline, visitChecklist, chooseAnnivSale, anniversaryDef } from "./tycoon-occasions.mjs";
import { EVENT_DEFS, CALENDAR_EVENTS, calendarAhead, calendarEventName, chooseEvent, dismissEvent, eventResultText, isReleaseActive, triggerCrisisEvent, releaseNotice } from "./tycoon-events.mjs";
import { migrateSave, serializeSave } from "./tycoon-save.mjs";
import { ownerTotalEarned, BRANCH, canOpenBranch, openBranch, switchBranch, branchesOf, shopCount, activeBranchId, awayDailyIncome, nextOpenCost, usedDistricts } from "./tycoon-branches.mjs";
import { saveSig, isOwnSave } from "./tycoon-save-sig.mjs";
import {
  CLOUD_STATE_LIMIT, parseCloudSave, cloudDecision, shouldResetLocalForServer, effectiveResetAt,
  cleanLinkCode, formatLinkCode, formatRemain, linkErrorText,
  linkRemainMs, shouldYieldTab, isTabStale, mergeSaveOpts, dormantNoticeDue,
} from "./tycoon-cloud.mjs";
import {
  GAMES, CROWDS, DISTRICTS, DAY_PARTS, FIT, TREND, SAT_REASONS, gameDef, dayPartAt, districtOf, partRate, crowdWeights,
  activeRelease, setZoneTheme, themeUnlocked, missedSummary, whyList, activeTrendShift, mainGameOf, playingNow, LEAGUE_GAME,
} from "./tycoon-market.mjs";
import { RIVAL, rivalInfo, startCampaign, rivalSpawnMult, openRivalNow } from "./tycoon-rival.mjs";
import {
  ADS_ENABLED, AD_LIMITS, AD_REWARDS, ensureAdState, getRemainingCooldownMs, canWatchAd, applyAdReward, recordAdEvent, requestRewardedAd,
} from "./tycoon-ads.mjs";
import { PROMO_EMBED_ORIGIN, playerCommand, promoOpen, pickPromo, promoEmbedUrl, readPlayerMessage, createWatchTracker } from "./tycoon-promo.mjs";
import { GUIDE_STEPS, startGuide, updateGuide, skipGuide, guideActive, guideFocus, nextMilestoneGoal } from "./tycoon-guide.mjs";
import { nextRecommendation, dismissReco } from "./tycoon-recommend.mjs";
import { pendingUnlockGuides, markUnlockSeen, seenUnlockGuides } from "./tycoon-unlock-guide.mjs";
import { featureOpen, featureLock, unlockLevelOf } from "./tycoon-unlocks.mjs";
import { AWARDS, AWARD_CATS, awardsSpawnMult } from "./tycoon-awards.mjs";
import {
  FLOOR_STYLES, WALL_STYLES, interiorAreas, floorPrice, wallPrice, floorOf, wallOf, interiorDecor, buyFloor, buyWallpaper,
  LIGHT_STYLES, PREMIUM_SETS, SET_BONUS, lightPrice, lightOf, buyLight, completedSet, styleUnlocked, styleLockText,
} from "./tycoon-interior.mjs";
import {
  createTycoonRenderer, createChibiPreview, createFurniturePreview, renderFurnitureDataUrl,
  lookForStaff, lookForPlayer, GAME_SCREEN, drawBodyPattern, drawCuteFace, STREET, sceneToWorld,
} from "./tycoon-renderer.js";
import { HOLIDAY, HOLIDAY_PLACES, placeDef, canTakeHoliday, startHoliday, onHoliday, placesLeft, visitPlace, finishHoliday, holidayAlbum } from "./tycoon-holiday.mjs";
import { HOLIDAY_ART } from "./tycoon-holiday-art.mjs";
import { iconEl, iconSVG, setIconLabel, hydrateIcons, hasIcon } from "./ui-icons.mjs";
// 메뉴 그림: 메뉴 전용 그림(food_<메뉴 id>, ui-icons.mjs)이 있으면 그것, 없으면 조리 아이콘
const menuIcon = (rec) => (hasIcon(`food_${rec.id}`) ? `food_${rec.id}` : rec.cookIcon || "bowl");
import {
  FEEDBACK_CATEGORIES,
  FEEDBACK_MAX_LENGTH,
  cleanFeedbackContent,
  validateFeedbackDraft,
  feedbackErrorText,
} from "./tycoon-feedback.mjs";

const QUALITY_ICON = { perfect: "sparkle", good: "check", miss: "poof" };
const TOTAL_SEAT_SLOTS = ZONES.reduce((count, zone) => count + zoneSeatSlots(zone).length, 0);
/** 구역 카드 소음 칩: 내보내는 소음·견디는 소음 (해금 전에도 보이게 — 뮤즈 재검수 12-07: 1인 부스 허용 소음 수치가 안 보임) */
function zoneNoiseChips(zoneId) {
  const { emit, tol } = zoneNoiseProfile(zoneId);
  const emitWord = emit <= 0 ? "조용함" : emit <= 2 ? "약함" : emit <= 4 ? "보통" : "시끄러움";
  const tolWord = tol <= 2 ? "예민함" : tol <= 3 ? "보통" : "잘 견딤";
  // 글 칩 두 개 대신 6칸 눈금 두 줄 (사용자 12-08 「긴 설명을 시각화」). 내는 소음이 이웃 구역의 견딤보다 크면 시끄럽다
  const bar = (n, cls) => `<span class="tv2-meter ${cls}" aria-hidden="true">${Array.from({ length: 6 }, (_, i) => `<i${i < n ? ' class="on"' : ""}></i>`).join("")}</span>`;
  return `<div class="tv2-noise-meters" role="img" aria-label="내는 소음 ${emit} ${emitWord}, 견디는 소음 ${tol} ${tolWord}">`
    + `<span class="tv2-noise-row"><b>내는 소음</b>${bar(emit, "is-emit")}<em>${emitWord}</em></span>`
    + `<span class="tv2-noise-row"><b>견디는 소음</b>${bar(tol, "is-tol")}<em>${tolWord}</em></span></div>`;
}

/** 숫자 칩 (글 설명 대신 그림·수치로 — 사용자 피드백 12-07: 줄글이 많다). cls: is-up / is-down / is-key */
function statChip(text, cls = "", icon = "") {
  return `<span class="tv2-stat-chip tv2-fact ${cls}">${icon ? iconSVG(icon, 1) : ""}${text}</span>`;
}
/** "설명 (시간당 10G · 임대료 160G/일)" → [설명, ["시간당 10G", "임대료 160G/일"]] */
function splitDescStats(desc) {
  const d = String(desc || "");
  const m = /^(.*?)\s*\(([^()]*)\)\s*$/.exec(d);
  if (m) return [m[1], m[2].split(/\s*·\s*/).filter(Boolean)];
  // 12-14 문장형 「설명. 시간당 10G, 임대료는 하루 160G」: 마지막 문장이 숫자 항목을 쉼표로 이은 꼴이면 칩으로
  const s = /^(.*\S)\.\s+([^.]+)$/.exec(d);
  const parts = s ? s[2].split(/\s*,\s*/).filter(Boolean) : [];
  return parts.length && parts.every((x) => /\d/.test(x)) ? [s[1], parts] : [d, []];
}

/** 알바 카드: 설명 한 줄 + 효과·일급 칩. 「a · b · c」 꼴 설명은 통째로 칩이 된다 */
function staffFactsHTML(st) {
  // 「a · b」 또는 12-14 문장형 「a, b. c」처럼 짧은 항목을 이은 설명은 칩으로
  const items = st.desc.split(/\s*(?:·|,|\.\s)\s*/).map((x) => x.replace(/[.!]$/, "")).filter(Boolean);
  const listy = items.length > 1 && items.every((x) => x.length <= 14);
  const perks = listy ? items.map((x) => statChip(x, "is-up")).join("") : "";
  const extra = st.id === "dog_manager" ? "" : statChip("2번째 +50%", "is-down") + statChip("3번째 +100%", "is-down");
  return `${listy ? "" : `<p>${st.desc}</p>`}<div class="tv2-stat-row">${perks}${statChip(`일급 ${st.wage}G`, "", "gold")}${extra}</div>`;
}

const FURNITURE_ISSUES = {
  bounds: "배치 구역 밖", counter: "매점·주방 설비와 겹침", seat: "좌석과 겹침",
  "locked-zone": "구역 개방 후 배치할 수 있어요",
  furniture: "기존 가구와 겹침", occupied: "사람이 있는 자리",
  fixture: "매점·주방 설비와 겹침",
  route: "손님이 지나갈 길이 막혀요",
};

const feedbackUi = { category: "suggestion", text: "", sending: false, error: "", done: false, backTab: "settings" };

async function submitFeedbackPost(category, content, memberToken) {
  const checked = validateFeedbackDraft({ category, content });
  if (!checked.ok) return { ok: false, error: feedbackErrorText(checked.error) };
  try {
    const res = await fetch("./api/feedback", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category: checked.category,
        content: checked.content,
        memberId: typeof memberToken === "string" ? memberToken : "",
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const code = data?.error || (res.status === 401 ? "invite_required" : res.status === 429 ? "rate_limited" : "unknown");
      return { ok: false, error: feedbackErrorText(code, data?.retryAfterSec) };
    }
    return { ok: true, id: data?.id || "" };
  } catch {
    return { ok: false, error: feedbackErrorText("network_error") };
  }
}

// 테스트 서버 모드: true 면 접속할 때마다 모든 플레이 기록을 지우고 저장하지 않는다.
// v4 부터 false — 며칠에 걸친 유행·경쟁점 흐름이 이어지도록 진행을 저장한다.
const TEST_SERVER_NO_SAVE = false;
// 유튜브 플레이어블 버전 (scripts/build-playables.mjs 가 만든 묶음, public/playables.js 가 켠다): 우리 서버에 아무것도 보내지 않는
// 혼자 하는 게임. 저장은 그대로 localStorage 로 쓰고, playables.js 가 그 내용을 유튜브 저장(ytgame.game.saveData)으로 옮긴다
const PLAYABLES = Boolean(globalThis.__PLAYABLES__);
const NO_CLOUD = TEST_SERVER_NO_SAVE || PLAYABLES;

const CLEAN_FLAG = "gilmotungi-tycoon-v2-clean";
const SAVE_KEY = "gilmotungi-tycoon-v2-save";
const BACKUP_KEY = "gilmotungi-tycoon-v2-save.bak";
// 축 14-2 시나리오 판은 본편 저장과 다른 칸에 둔다 (실패해도 본편에 영향 없음)
const SCENARIO_KEY = "gilmotungi-tycoon-v2-scenario";
const MEMBER_KEY = "gilmotungi-tycoon-v2-member";
// 얼리 테스터 증표: 베타 참여 확인용 무작위 ID와 확인 표시. 데이터 초기화(clearAllPlayRecords)에도 지우지 않는다
const EARLY_PROOF_KEY = "gilmotungi-early-proof";
const EARLY_FLAG_KEY = "gilmotungi-early-tester";
const SFX_KEY = "gilmotungi-tycoon-v2-sfx";
const BGM_KEY = "gilmotungi-tycoon-v2-bgm";
const RESET_AT_KEY = "gilmotungi-tycoon-v2-reset-at";
const SERVER_RESET_AT_KEY = "gilmotungi-tycoon-v2-server-reset-at";
const SERVER_RESET_NOTICE_KEY = "gilmotungi-tycoon-v2-beta-reset-notice";
const VERSION_SEEN_KEY = "gilmotungi-tycoon-v2-ver";
const NOTES_SEEN_KEY = "gilmotungi-tycoon-v2-notes-seen";
// 이 기기가 마지막으로 확인한 서버 저장 시각(서버 시계). 다른 기기가 더 진행했는지 가리는 기준
const CLOUD_AT_KEY = "gilmotungi-tycoon-v2-cloud-at";
const OWN_SIGS_KEY = "gilmotungi-tycoon-v2-own-sigs"; // 이 기기가 서버로 보낸 최근 저장 지문 (응답을 못 받은 저장을 알아보는 용도)
// 다른 기기의 가게를 불러오기 직전, 이 기기에 있던 가게의 1회 백업
const PRELINK_KEY = "gilmotungi-tycoon-v2-save.prelink";
// 읽지 못한(깨진) 저장 원문의 1회 백업. 이미 있으면 덮어쓰지 않는다
const CORRUPT_KEY = "gilmotungi-tycoon-v2-save.corrupt";
// 같은 브라우저의 어느 창이 지금 저장하는 주인인지 ({ id, at }). 두 창이 서로 덮어쓰는 것을 막는다
const TAB_OWNER_KEY = "gilmotungi-tycoon-v2-tab";
const TAB_ID = (() => {
  try { return crypto.randomUUID(); } catch { return `t${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`; }
})();
let tabOwnerClaimed = false;
// 이 창이 마지막으로 읽거나 쓴 본 저장 원문 (뒤로·앞으로 캐시에서 되살아났을 때 그사이 바뀌었는지 비교)
let lastLocalRaw = null;
// 부팅 때 저장이 있었지만 읽지 못했다 → 새 유저처럼 넘기지 않고 안내한다
let localSaveCorrupt = false;
// localStorage 쓰기가 연달아 실패한 횟수와, 2번째에 한 번 부르는 알림
let saveFailStreak = 0;
let onSaveFail = null;
// 다른 가게로 바꾸고 새로고침하는 사이에 옛 가게가 다시 저장되지 않게 막는다
let localSaveFrozen = false;

const fmtG = (n) => `${Math.round(n).toLocaleString("ko-KR")} G`;
const signedG = (n) => `${n >= 0 ? "+" : "−"}${Math.abs(Math.round(n)).toLocaleString("ko-KR")} G`;
/** 나가는 돈 표시: 언제나 − 를 붙인다 (12-10 사용자 「돈 소비하는건 무조건 -」). 0 은 부호 없이 */
const spentG = (n) => (Math.round(n) ? `−${fmtG(Math.abs(n))}` : fmtG(0));
function localDateStr(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
/** 특성 교체는 오픈 준비 중 또는 개점 준비 시간(09:00–10:00)에만 */
const canSwapPerks = (s) => s.dayPhase === "prep" || s.minutes < 10 * 60;

function clearAllPlayRecords() {
  try {
    const keys = [
      SAVE_KEY, BACKUP_KEY, CLEAN_FLAG, MEMBER_KEY, CLOUD_AT_KEY, OWN_SIGS_KEY, PRELINK_KEY, RESET_AT_KEY,
      SCENARIO_KEY, CORRUPT_KEY, // 시나리오 판·깨진 저장 백업도 「모든 기록」에 든다
      "neon-cafe-tycoon-v1", "neon-cafe-avatar-v2", "neon-cafe-nickname",
      "neon-cafe-onboarded-v2", "corner-cafe-member", "neon-cafe-mute",
      "neon-cafe-mute-all", "neon-cafe-focus", "corner-cafe-best",
      "neon-pcbang-arcade-best", "neon-pcbang-tetris-best", "neon-pcbang-merge-best", "neon-pcbang-pvp-wins",
    ];
    for (const k of keys) localStorage.removeItem(k);
    sessionStorage.clear();
  } catch {}
}

function resetLegacyClientStorage() {
  if (TEST_SERVER_NO_SAVE) {
    clearAllPlayRecords();
    return true;
  }
  try {
    if (localStorage.getItem(CLEAN_FLAG) === "1") return false;
    // 이미 유효한 타이쿤 v2/v3/v4 저장이 있으면 지우지 않고 CLEAN_FLAG 만 복구
    if (localStorage.getItem(SAVE_KEY)) {
      localStorage.setItem(CLEAN_FLAG, "1");
      return false;
    }
    const legacyKeys = [
      "neon-cafe-tycoon-v1", "neon-cafe-avatar-v2", "neon-cafe-nickname",
      "neon-cafe-onboarded-v2", "corner-cafe-member", "neon-cafe-mute",
      "neon-cafe-mute-all", "neon-cafe-focus", "corner-cafe-best",
    ];
    for (const k of legacyKeys) localStorage.removeItem(k);
    sessionStorage.clear();
    localStorage.setItem(CLEAN_FLAG, "1");
    return true;
  } catch {
    return false;
  }
}

function ensureEarlyProof() {
  try {
    let id = localStorage.getItem(EARLY_PROOF_KEY);
    if (!id || !/^[0-9a-f-]{36}$/i.test(id)) {
      id = crypto.randomUUID();
      localStorage.setItem(EARLY_PROOF_KEY, id);
    }
    return id;
  } catch {
    return null;
  }
}

/** 서버가 이번 접속에서 베타 참여자(「개업 공신」)라고 확인해 줬는가. 개업 카드로 새 가게를 열 때도 칭호를 이어 준다 */
let betaGraduateConfirmed = false;
const BETA_GRADUATE_TOAST = "정식 오픈까지 함께해 줘서 고마워요. 「개업 공신」 칭호를 드려요";

function earlyTesterKnown() {
  try { return localStorage.getItem(EARLY_FLAG_KEY) === "1"; } catch { return false; }
}

function ensureMemberId() {
  if (TEST_SERVER_NO_SAVE) return crypto.randomUUID();
  try {
    let id = localStorage.getItem(MEMBER_KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(MEMBER_KEY, id);
    }
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

/** v2 세이브는 v3로 마이그레이션 (원본은 .bak 에 1회 백업). 테스트 서버 모드에선 항상 초기화 */
function loadLocalSave() {
  if (TEST_SERVER_NO_SAVE) return null;
  let raw = null;
  try {
    raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    lastLocalRaw = raw;
    const res = migrateSave(JSON.parse(raw));
    if (!res) { keepCorruptSave(raw); return null; }
    if (res.migratedFrom && !localStorage.getItem(BACKUP_KEY)) localStorage.setItem(BACKUP_KEY, raw);
    return res.state;
  } catch {
    if (raw) keepCorruptSave(raw);
    return null;
  }
}

/** 읽지 못한 저장 원문을 따로 남긴다 (곧 새 저장이 덮어쓰기 전에). 백업 칸은 하나, 먼저 남긴 것을 지킨다 */
function keepCorruptSave(raw) {
  localSaveCorrupt = true;
  try {
    if (!localStorage.getItem(CORRUPT_KEY)) localStorage.setItem(CORRUPT_KEY, raw);
  } catch {}
}

function readCloudAt() {
  try {
    const n = Number(localStorage.getItem(CLOUD_AT_KEY));
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}

function readOwnSigs() {
  try {
    const list = JSON.parse(localStorage.getItem(OWN_SIGS_KEY) || "[]");
    return Array.isArray(list) ? list.filter((x) => typeof x === "string").slice(0, 4) : [];
  } catch {
    return [];
  }
}
/** 보내기 직전에 적는다 — 응답을 못 받아도 남아 있어야 한다 */
function noteOwnSig(sig) {
  if (!sig) return readOwnSigs();
  const list = [sig, ...readOwnSigs().filter((x) => x !== sig)].slice(0, 4);
  try { localStorage.setItem(OWN_SIGS_KEY, JSON.stringify(list)); } catch {}
  return list;
}

function writeCloudAt(n) {
  try {
    if (Number.isFinite(n)) localStorage.setItem(CLOUD_AT_KEY, String(n));
    else localStorage.removeItem(CLOUD_AT_KEY);
  } catch {}
}

function readResetAt() {
  try {
    const n = Number(localStorage.getItem(RESET_AT_KEY));
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}

function writeResetAt(n) {
  try {
    if (Number.isFinite(n) && n > 0) localStorage.setItem(RESET_AT_KEY, String(n));
    else localStorage.removeItem(RESET_AT_KEY);
  } catch {}
}

function readServerResetAt() {
  try {
    const n = Number(localStorage.getItem(SERVER_RESET_AT_KEY));
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}

function writeServerResetAt(n) {
  try {
    if (Number.isFinite(n) && n > 0) localStorage.setItem(SERVER_RESET_AT_KEY, String(n));
    else localStorage.removeItem(SERVER_RESET_AT_KEY);
  } catch {}
}

function consumeServerResetNotice() {
  try {
    const v = localStorage.getItem(SERVER_RESET_NOTICE_KEY);
    if (!v) return false;
    localStorage.removeItem(SERVER_RESET_NOTICE_KEY);
    return true;
  } catch {
    return false;
  }
}

/**
 * 서버에서 받은 가게로 이 기기를 바꾸고 새로고침한다 (렌더러·엔진을 깨끗하게 다시 띄우는 가장 안전한 방법).
 * member 를 주면 기기 ID도 그 가게의 것으로 바꾼다 = 두 기기가 같은 가게를 쓴다.
 * 쓸 수 없는 저장("{}" 등)이면 아무것도 바꾸지 않고 false.
 */
function adoptCloudSave(save, member = null) {
  const next = parseCloudSave(save);
  if (!next) return false;
  let prev = null;
  let wrote = false;
  try {
    prev = localStorage.getItem(SAVE_KEY);
    if (prev) localStorage.setItem(PRELINK_KEY, prev);
    // 큰 저장을 먼저 쓴다. 여기서 실패하면 기기 ID는 아직 옛 것이라 「옛 가게 + 새 기기 ID」로 섞이지 않는다
    localStorage.setItem(SAVE_KEY, serializeSave(next));
    wrote = true;
    if (member) localStorage.setItem(MEMBER_KEY, member);
    localStorage.setItem(CLOUD_AT_KEY, String(save.updated_at));
    localStorage.removeItem(RESET_AT_KEY); // 받아 온 가게에 예전 초기화 시각 표시가 남지 않게
    localStorage.setItem(CLEAN_FLAG, "1");
  } catch {
    // 중간에 실패하면 저장을 원래대로 돌려 반쯤 바뀐 상태를 남기지 않는다
    if (wrote) {
      try {
        if (prev) localStorage.setItem(SAVE_KEY, prev);
        else localStorage.removeItem(SAVE_KEY);
      } catch {}
    }
    return false;
  }
  localSaveFrozen = true;
  location.reload();
  return true;
}

/** 검수 시드를 받는 호스트 (tycoon-staging-seed.mjs isSeedHost 와 같아야 한다 — 테스트가 지킨다) */
function isStagingSeedHost(h) {
  return String(h || "").startsWith("neon-pcbang-staging.") || h === "localhost" || h === "127.0.0.1";
}

function persistLocalSave(state) {
  if (TEST_SERVER_NO_SAVE || localSaveFrozen) return;
  let raw;
  try { raw = serializeSave(state); } catch { return; }
  // 멈춰 있어 바뀐 게 없으면 다시 쓰지 않는다 (8초마다 큰 저장을 통째로 쓰던 것, 12-18 점검)
  if (!state?.scenario && tabOwnerClaimed && raw === lastLocalRaw) return;
  try {
    localStorage.setItem(CLEAN_FLAG, "1");
    // 처음 저장할 때 「이 창이 주인」이라고 적는다 → 먼저 열려 있던 다른 창은 물러난다
    if (!tabOwnerClaimed) {
      localStorage.setItem(TAB_OWNER_KEY, JSON.stringify({ id: TAB_ID, at: Date.now() }));
      tabOwnerClaimed = true;
    }
    localStorage.setItem(state?.scenario ? SCENARIO_KEY : SAVE_KEY, raw);
    if (!state?.scenario) lastLocalRaw = raw;
    saveFailStreak = 0;
  } catch {
    // 용량 부족·사생활 보호 모드 등: 두 번 연달아 실패하면 한 번만 알린다
    saveFailStreak += 1;
    if (saveFailStreak === 2) onSaveFail?.();
  }
}

const NAME_VALID_RE = /^[\p{L}\p{N} _·\-!]*$/u;

const ACCESSORY_ICONS = [
  "none_slot", "acc_glasses", "acc_shades", "acc_scarf", "acc_bow", "acc_bag",
  "acc_pack", "acc_mic", "acc_cape", "coffee", "acc_wings", "sparkle",
  "acc_shades", "acc_bow", "sparkle", "crown",
];
const HEADSET_ICONS = {
  headset: "hat_headset", catphone: "hat_catphone", beret: "hat_beret", flower: "spring",
  sleepcap: "moon", chefhat: "hat_chef", strawhat: "hat_straw", safari: "hat_straw",
  beanie: "hat_beanie", earmuffs: "hat_headset", witch: "hat_witch", santa: "hat_santa",
  bucket: "hat_straw", rainhood: "hat_beanie", crown: "crown",
};
function accPresetIcon(preset) {
  if (preset.headset > 0) return HEADSET_ICONS[AVATAR_WARDROBE.headsets[preset.headset]?.kind] || "hat_beret";
  return ACCESSORY_ICONS[preset.accessory] || "none_slot";
}

/**
 * 캐릭터 옵션 줄 가운데 칸: 옵션 이름 글자 대신 보이는 견본(색 / 실제 몸 무늬 / 표정 / 아이콘) + 「n / N」.
 * 미리보기가 곧 결과라 이름은 화면에 안 쓰고 스크린리더용 aria-label 과 title(마우스 오버)로만 남긴다.
 * visual: { kind: "color", color } | { kind: "pattern", pat, color } | { kind: "expression", expr, color } | { kind: "icon", icon, empty? } | null
 */
function optionVisual(titleText, labelText, index, total, visual = null) {
  const box = document.createElement("span");
  box.className = "tv2-ob-visual";
  box.setAttribute("role", "status");
  box.setAttribute("aria-label", `${titleText}: ${labelText}`);
  box.title = labelText;
  if (visual?.kind === "color") {
    const sw = document.createElement("i");
    sw.className = "tv2-ob-swatch";
    sw.style.background = visual.color;
    box.append(sw);
  } else if (visual?.kind === "pattern") {
    const c = document.createElement("canvas");
    c.className = "tv2-ob-swatch is-pattern";
    c.width = 64; c.height = 40;
    const ctx = c.getContext("2d");
    if (ctx) {
      ctx.fillStyle = visual.color;
      ctx.fillRect(0, 0, 64, 40);
      // 몸 정면 부분(텍스처 가운데)을 견본 크기로 보여 준다 — 3D 몸통에 감기는 바로 그 무늬
      ctx.save();
      ctx.translate(-32, -32);
      ctx.scale(0.5, 0.5);
      drawBodyPattern(ctx, 256, 256, visual.pat, { base: false });
      ctx.restore();
      if (!visual.pat) { ctx.strokeStyle = "rgba(35,33,31,0.35)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(8, 32); ctx.lineTo(56, 8); ctx.stroke(); }
    }
    box.append(c);
  } else if (visual?.kind === "expression") {
    const c = document.createElement("canvas");
    c.className = "tv2-ob-swatch is-face";
    c.width = 64; c.height = 44;
    const ctx = c.getContext("2d");
    if (ctx) {
      ctx.fillStyle = visual.color || "#f7ecee";
      ctx.fillRect(0, 0, 64, 44);
      ctx.save();
      ctx.translate(32, 22);
      ctx.scale(0.82, 0.62);
      ctx.translate(-128, -124);
      drawCuteFace(ctx, 256, 256, {
        lineColor: "#4a3a48",
        noseColor: "#ee9bb5",
        blushRgba: "242, 166, 179",
        blushAlpha: 0.62,
        style: "cute",
        expression: visual.expr || "cute",
      });
      ctx.restore();
    }
    box.append(c);
  } else if (visual?.kind === "icon") {
    const sw = document.createElement("span");
    sw.className = `tv2-ob-swatch is-icon${visual.empty ? " is-empty" : ""}`;
    sw.append(iconEl(visual.icon, 1.15));
    box.append(sw);
  }
  const count = document.createElement("small");
  count.className = "tv2-ob-count";
  count.textContent = `${index + 1} / ${total}`;
  box.append(count);
  return box;
}

const HEAD_PRESETS = [
  // 드레스룸·개업 카드 표기는 동물 이름만 (「○○ 귀」 표기 금지 · 사용자 피드백 2026-12-05)
  { label: "토끼", skin: 3, hair: 0 },
  { label: "고양이", skin: 1, hair: 0 },
  { label: "곰", skin: 2, hair: 0 },
  { label: "강아지", skin: 7, hair: 0 },
  { label: "다람쥐", skin: 8, hair: 0 },
  { label: "쥐", skin: 4, hair: 0 },
  { label: "기린", skin: 5, hair: 0 },
  { label: "여우", skin: 6, hair: 0 },
  { label: "펭귄", skin: 9, hair: 0 },
  { label: "돌고래", skin: 10, hair: 0 },
  { label: "사람 (내추럴 숏컷)", skin: 0, hair: 0 },
  { label: "사람 (포근 단발뱅)", skin: 0, hair: 1 },
  { label: "사람 (롱 웨이브)", skin: 0, hair: 2 },
  { label: "사람 (트윈 만두머리)", skin: 0, hair: 3 },
  { label: "사람 (삐죽 숏컷)", skin: 0, hair: 4 },
  { label: "사람 (코지 비니)", skin: 0, hair: 5 },
  { label: "사람 (리본 반묶음)", skin: 0, hair: 6 },
  { label: "사람 (하이 포니테일)", skin: 0, hair: 7 },
  { label: "사람 (히메 롱 스트레이트)", skin: 0, hair: 8 },
  { label: "사람 (똥머리)", skin: 0, hair: 9 },
  { label: "사람 (양갈래 땋기)", skin: 0, hair: 10 },
  { label: "사람 (뽀글 아프로)", skin: 0, hair: 11 },
  { label: "사람 (트윈테일)", skin: 0, hair: 12 },
  { label: "사람 (울프 레이어드)", skin: 0, hair: 13 },
];

const ACC_PRESETS = [
  { label: "착용 안 함", headset: 0, accessory: 0 },
  { label: "동글 안경", headset: 0, accessory: 1 },
  { label: "선글라스", headset: 0, accessory: 2 },
  { label: "나비넥타이와 리본", headset: 0, accessory: 4 },
  { label: "포근 겨울 목도리", headset: 0, accessory: 3 },
  { label: "게이밍 헤드셋", headset: 1, accessory: 0 },
  { label: "고양이귀 헤드폰", headset: 2, accessory: 0 },
  { label: "아기자기 베레모", headset: 3, accessory: 0 },
  { label: "봄날 꽃 화관", headset: 4, accessory: 0 },
  { label: "꼬마 셰프 모자", headset: 6, accessory: 0 },
  { label: "아이돌 미니 왕관", headset: 15, accessory: 0 },
  { label: "할로윈 마녀모자", headset: 11, accessory: 0 },
  { label: "산타 모자", headset: 12, accessory: 0 },
  { label: "모험가 배낭", headset: 0, accessory: 6 },
  { label: "꿈나라 요정 날개", headset: 0, accessory: 10 },
];

const CHIBI_URL_CACHE = new Map();
const CHIBI_URL_CACHE_MAX = 400;
let CHIBI_CACHE_CANVAS = null;
let CHIBI_CACHE_PREV = null;

function chibiCacheKey(code, { role = "boss", catBoss = false, dir = "down", framing = "full", w = 96, h = 128, cosmeticParts = null, itemOnly = null } = {}) {
  return `${code || DEFAULT_AVATAR}|${role}|${catBoss ? 1 : 0}|${dir}|${framing}|${w}x${h}|${(cosmeticParts || []).join(",")}|${itemOnly || ""}`;
}

/** 아바타 코드+포즈별 3D 치비 스냅샷을 1회만 렌더하고 Data URL로 캐시한다. */
function getCachedChibiDataUrl(code, { role = "boss", catBoss = false, dir = "down", framing = "full", w = 96, h = 128, cosmeticParts = null, itemOnly = null } = {}) {
  const safeCode = code || DEFAULT_AVATAR;
  const key = chibiCacheKey(code, { role, catBoss, dir, framing, w, h, cosmeticParts, itemOnly });
  const hit = CHIBI_URL_CACHE.get(key);
  if (hit) return hit;
  if (typeof document === "undefined") return "";
  if (!CHIBI_CACHE_CANVAS) {
    CHIBI_CACHE_CANVAS = document.createElement("canvas");
    CHIBI_CACHE_CANVAS.width = w;
    CHIBI_CACHE_CANVAS.height = h;
    CHIBI_CACHE_PREV = createChibiPreview(CHIBI_CACHE_CANVAS);
  } else if (CHIBI_CACHE_CANVAS.width !== w || CHIBI_CACHE_CANVAS.height !== h) {
    CHIBI_CACHE_CANVAS.width = w;
    CHIBI_CACHE_CANVAS.height = h;
  }
  CHIBI_CACHE_PREV.render(safeCode, { role, catBoss, dir, pose: "idle", framing, cosmeticParts, itemOnly });
  const url = CHIBI_CACHE_CANVAS.toDataURL("image/png");
  // 종족·옷을 여러 번 바꾸면 조합마다 새 그림이 쌓인다 → 오래된 것부터 버린다 (한 장 약 10KB)
  if (CHIBI_URL_CACHE.size >= CHIBI_URL_CACHE_MAX) CHIBI_URL_CACHE.delete(CHIBI_URL_CACHE.keys().next().value);
  CHIBI_URL_CACHE.set(key, url);
  return url;
}

// 드레스룸 썸네일 나눠 그리기 (12-10 사용자 「아이템이 계속 늘어날 텐데 무거워져서 끊기면 안 돼」).
// 썸네일 한 장 = 3D 렌더 + PNG 읽기(헤드리스 실측 약 3~9ms). 탭을 열 때 전부 한 번에 그리면 파츠 수에 비례해
// 화면이 멈췄다(악세사리 23장 202ms). 캐시에 있으면 바로, 없으면 탭을 연 순간엔 앞쪽 몇 장(CHIBI_THUMB_SYNC_MS)만
// 그리고 나머지는 다음 프레임들에 한 프레임 CHIBI_THUMB_FRAME_MS 씩 나눠 채운다. 시트를 다시 그려 떨어진 칸은 건너뛴다.
const CHIBI_THUMB_SYNC_MS = 12;
const CHIBI_THUMB_FRAME_MS = 6;
const chibiThumbQueue = [];
let chibiThumbBurstEnd = 0;
let chibiThumbPumping = false;
function putChibiImg(thumb, url) {
  const img = document.createElement("img");
  img.className = "tv2-dr-preview-img";
  img.src = url;
  img.alt = "";
  thumb.replaceChildren(img);
}
function pumpChibiThumbs() {
  const end = performance.now() + CHIBI_THUMB_FRAME_MS;
  while (chibiThumbQueue.length && performance.now() < end) {
    const job = chibiThumbQueue.shift();
    if (!job.thumb.isConnected) continue;
    const url = getCachedChibiDataUrl(job.code, job.opts);
    if (url) putChibiImg(job.thumb, url);
  }
  if (chibiThumbQueue.length) requestAnimationFrame(pumpChibiThumbs);
  else chibiThumbPumping = false;
}
/** 썸네일 칸에 3D 미리보기를 넣는다(캐시·즉시·나눠 그리기). 그리기 전엔 칸에 있던 글자·아이콘이 보인다. */
function fillChibiThumb(thumb, code, opts) {
  if (typeof document === "undefined") return;
  const now = performance.now();
  if (!chibiThumbBurstEnd) {
    chibiThumbBurstEnd = now + CHIBI_THUMB_SYNC_MS;
    queueMicrotask(() => { chibiThumbBurstEnd = 0; });
  }
  if (now < chibiThumbBurstEnd || CHIBI_URL_CACHE.has(chibiCacheKey(code, opts))) {
    const url = getCachedChibiDataUrl(code, opts);
    if (url) putChibiImg(thumb, url);
    return;
  }
  chibiThumbQueue.push({ thumb, code, opts });
  if (!chibiThumbPumping) { chibiThumbPumping = true; requestAnimationFrame(pumpChibiThumbs); }
}

// 가구 썸네일도 드레스룸처럼 나눠 굽는다 (12-11 검수 5-6: 가게 시트를 처음 열 때 59장을 한 번에 구워 0.3~1초 멈췄다).
// 한 번 구운 그림은 렌더러가 캐시하므로 바로 넣고, 처음이면 같은 크기의 빈 그림을 먼저 두었다가(칸 크기가 안 바뀌게) 프레임마다 조금씩 채운다.
const furnThumbBaked = new Set();
const furnThumbQueue = [];
let furnThumbBurstEnd = 0;
let furnThumbPumping = false;
const furnThumbBlank = (w, h) => `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'/%3E`;
function bakeFurnThumb(job) {
  const url = renderFurnitureDataUrl(job.itemId, { seasonIndex: job.seasonIndex, w: job.w, h: job.h });
  furnThumbBaked.add(job.key);
  if (url) job.img.src = url;
}
function pumpFurnThumbs() {
  const end = performance.now() + CHIBI_THUMB_FRAME_MS;
  while (furnThumbQueue.length && performance.now() < end) {
    const job = furnThumbQueue.shift();
    if (job.img.isConnected) bakeFurnThumb(job);
  }
  if (furnThumbQueue.length) requestAnimationFrame(pumpFurnThumbs);
  else furnThumbPumping = false;
}
/** 가구 썸네일 <img>: 구운 적 있으면 바로, 없으면 빈 그림 → 다음 프레임들에 채움. 시트를 다시 그려 떨어진 칸은 건너뛴다 */
function furnThumbImg(itemId, seasonIndex, w, h) {
  const img = document.createElement("img");
  img.alt = "";
  if (typeof renderFurnitureDataUrl !== "function") return img;
  const job = { img, itemId, seasonIndex, w, h, key: `${itemId}|${seasonIndex}|${w}x${h}` };
  const now = performance.now();
  if (!furnThumbBurstEnd) {
    furnThumbBurstEnd = now + CHIBI_THUMB_SYNC_MS;
    queueMicrotask(() => { furnThumbBurstEnd = 0; });
  }
  if (furnThumbBaked.has(job.key) || now < furnThumbBurstEnd) { bakeFurnThumb(job); return img; }
  img.src = furnThumbBlank(w, h);
  furnThumbQueue.push(job);
  if (!furnThumbPumping) { furnThumbPumping = true; requestAnimationFrame(pumpFurnThumbs); }
  return img;
}

/** 정면에서 잘 안 보여 뒷모습으로 미리보기하는 꾸미기 파츠 부위 */
const PART_BACK_SLOTS = new Set(["back", "tail"]);
/** 손에 드는 악세사리 번호 (마이크·텀블러): 자리 없이 몸통 확대로 찍는다 */
const HAND_ACCESSORIES = new Set([7, 9]);
/**
 * 드레스룸 썸네일 구도: 작은 것은 확대해서 잘 보이게 (사용자 피드백 12-07).
 * 얼굴(안경 등) = 상반신, 목·몸·등·손(목도리·앞치마·배낭·마이크 등) = 몸통 확대, 나머지(모자·귀·꼬리) = 전신
 */
function thumbFraming(slot, accessoryIdx = -1) {
  if (slot === "face") return "bust";
  if (slot === "neck" || slot === "body" || slot === "back" || HAND_ACCESSORIES.has(accessoryIdx)) return "body";
  return "full";
}

function createFallbackRenderer() {
  const noop = () => {};
  return {
    isFallback: true,
    camera: { zoom: 1, fitZoom: 1, canPan: false },
    resetSmartCamera: noop,
    setCameraMode: noop,
    getCameraInfo: () => ({ canPan: false, zoom: 1, fitZoom: 1, maxZoom: 5, minZoom: 0.6, followBoss: true }),
    panBy: noop,
    rotateBy: noop,
    stepZoom: noop,
    zoomAt: noop,
    endZoomGesture: noop,
    centerOn: noop,
    saveCamera: () => noop,
    spawnFloat: noop,
    spawnKioskCoin: noop,
    screenToWorld: () => ({ wx: WORLD_W / 2, wy: WORLD_H / 2 }),
    worldToScreen: () => ({ sx: 0, sy: 0, on: false }),
    render: noop,
    hitTest: () => null,
    spawnFx: noop,
    preloadFx: noop,
    queueBossPose: noop,
    drawBossPortrait: () => false,
    dispose: noop,
    getLayerStats: () => ({ frames: 0, drawCalls: 0, triangles: 0, fallback: true }),
  };
}

function initTycoonV2() {
  const canvas = document.getElementById("tycoon-v2-canvas");
  if (!canvas) return;
  document.body.classList.add("tycoon-v2-mode");
  const rootEl = document.getElementById("tycoon-v2-root");
  if (PLAYABLES) {
    // 유튜브 버전: 게시판 탭은 업적부터 (서버 랭킹이 없다)
    document.documentElement.classList.add("is-playables");
    const boardTab = document.querySelector('.tv2-dock [data-tab="board"]');
    if (boardTab) { boardTab.dataset.tab = "achv"; boardTab.dataset.group = "achv esports"; }
  }
  const setPregame = (flag) => { rootEl?.classList.toggle("is-pregame", Boolean(flag)); };

  const didResetLegacy = resetLegacyClientStorage();
  const memberId = ensureMemberId();
  const earlyProof = NO_CLOUD ? null : ensureEarlyProof();
  let sfxOn = true;
  try { sfxOn = localStorage.getItem(SFX_KEY) !== "0"; } catch {}

  const loaded = didResetLegacy ? null : loadLocalSave();
  let state = loaded || createCleanState({ dayPhase: "prep" });
  const needsOnboarding = !loaded;
  setPregame(needsOnboarding);
  if (earlyTesterKnown()) grantEarlyTester(state);
  if (loaded) persistLocalSave(state); // 마이그레이션 결과를 즉시 저장
  // 테스트 서버 전용 검수 시드: ?seed=landmark. 운영 호스트에서는 파일을 불러오지도 않는다(워커도 404)
  if (typeof location !== "undefined" && isStagingSeedHost(location.hostname) && /[?&]seed=/.test(location.search || "") && !state.scenario) {
    import("./tycoon-staging-seed.mjs").then((m) => {
      const seedId = m.seedFromSearch(location.search);
      if (seedId && m.applyStagingSeed(state, seedId).ok) { persistLocalSave(state); renderHud(); if (seedId === "awards") setTimeout(() => showAwards(), 800); }
    }).catch(() => {});
  }
  let achvFilter = "all";
  let showNoise = false;
  let hideBadges = false;
  let reopenOnboardingAfterSheet = false;

  hydrateIcons(rootEl || document);
  const forceWebglFail = typeof location !== "undefined" && /[?&]force_webgl_fail=1\b/.test(location.search || "");
  const fallbackBanner = document.getElementById("tv2-webgl-fallback");
  const setWebglBanner = (show) => { if (fallbackBanner) fallbackBanner.hidden = !show; };
  function bootRenderer() {
    try {
      if (forceWebglFail) throw new Error("forced_webgl_fail");
      const r = createTycoonRenderer(canvas, {
        onContextLost: () => setWebglBanner(true),
        onContextRestored: () => setWebglBanner(false),
      });
      r.resetSmartCamera();
      setWebglBanner(false);
      return r;
    } catch {
      setWebglBanner(true);
      return createFallbackRenderer();
    }
  }
  let renderer = bootRenderer();

  document.getElementById("tv2-webgl-retry")?.addEventListener("click", () => {
    // 그래픽 컨텍스트 유실 중엔 같은 캔버스에서 새로 만들 수 없다: 지우면 자동 복구 신호를 듣는 곳이 없어진다
    if (renderer.isContextLost?.()) { spawnToast("3D 화면을 복구하는 중이에요. 잠시만 기다려 주세요", "sparkle"); return; }
    try { renderer.dispose?.(); } catch {}
    renderer = bootRenderer();
    if (!renderer.isFallback) spawnToast("3D 화면을 다시 불러왔어요", "sparkle");
  });
  document.getElementById("tv2-webgl-settings")?.addEventListener("click", () => {
    openSheet("settings");
  });

  // ── 3D 로우폴리 치비 초상화 (HUD · 옷장 · 온보딩 · 대화창 · 직원 카드) ──
  // HUD 초상화 프리뷰를 상시 유지해 공유 오프스크린 WebGL 렌더러가 살아 있게 하고, 나머지는 그릴 때만 잠깐 만든다.
  const previewDpr = () => Math.min(window.devicePixelRatio || 1, 1.5);
  function fitPreviewCanvas(cvs, fallbackW, fallbackH) {
    const r = cvs.getBoundingClientRect();
    const w = Math.max(16, Math.round((r.width || fallbackW) * previewDpr()));
    const h = Math.max(16, Math.round((r.height || fallbackH) * previewDpr()));
    if (cvs.width !== w) cvs.width = w;
    if (cvs.height !== h) cvs.height = h;
  }
  function paintChibi(cvs, code, opts, fallbackW = 64, fallbackH = 64) {
    if (!cvs) return;
    try {
      fitPreviewCanvas(cvs, fallbackW, fallbackH);
      const p = createChibiPreview(cvs);
      p.render(code, opts);
      p.dispose();
    } catch {}
  }
  let hudChibi = null;
  let hudChibiKey = "";
  let hudPortraitSize = 0;
  function renderHudPortrait() {
    const cvs = document.getElementById("tv2-portrait");
    if (!cvs) return;
    const catBoss = bossSkin(state) === "cat";
    // 12-09 사용자: HUD 얼굴에도 낀 꾸미기 파츠를 그린다 (바꾸면 다시 그리게 키에 포함)
    const parts = equippedParts(state);
    const key = `${state.avatar}|${catBoss}|${hudPortraitSize}|${parts.join(",")}`;
    if (key === hudChibiKey) return;
    hudChibiKey = key;
    try {
      hudChibi = hudChibi || createChibiPreview(cvs);
      fitPreviewCanvas(cvs, 52, 52);
      hudPortraitSize = cvs.width;
      hudChibiKey = `${state.avatar}|${catBoss}|${hudPortraitSize}|${parts.join(",")}`;
      hudChibi.render(state.avatar, { role: "boss", catBoss, dir: "down", pose: "idle", framing: "bust", cosmeticParts: parts });
    } catch {}
  }
  /** 옷장·온보딩 미리보기: 느린 숨쉬기(약 12fps). 캔버스가 문서에서 빠지면 스스로 멈춘다 */
  let idleChibi = null;
  function startIdleChibi(cvs, getArgs, w, h) {
    idleChibi?.stop();
    if (!cvs) return;
    let preview = null;
    try { fitPreviewCanvas(cvs, w, h); preview = createChibiPreview(cvs); } catch { return; }
    const t0 = performance.now();
    const draw = () => {
      const [code, opts] = getArgs();
      try { preview.render(code, { ...opts, t: (performance.now() - t0) / 1000 }); } catch {}
    };
    const handle = {
      draw,
      stop() { clearInterval(timer); preview?.dispose(); preview = null; if (idleChibi === handle) idleChibi = null; },
    };
    const timer = setInterval(() => {
      if (!cvs.isConnected || cvs.closest("[hidden]")) { handle.stop(); return; }
      if (!document.hidden) draw();
    }, 1000 / 12);
    draw();
    idleChibi = handle;
    return handle;
  }
  let rafId = 0;
  window.addEventListener("resize", () => { hudPortraitSize = 0; hudChibiKey = ""; });
  window.addEventListener("pagehide", (e) => {
    if (!e.persisted) {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      idleChibi?.stop();
      hudChibi?.dispose();
      hudChibi = null;
    }
  });
  // 페이지를 완전히 떠날 때 WebGL 리소스 해제 (bfcache 로 보관되는 경우는 유지)
  window.addEventListener("pagehide", (e) => { if (!e.persisted) renderer.dispose?.(); });

  let activeTab = null;
  let decoration = null;
  let activeNpc = null;
  // 대화 창에 띄운 마지막 대답. 손님 상태 객체에 적으면 저장 데이터에 섞이므로 화면 쪽에만 둔다
  const npcReply = new WeakMap();
  // 1층이 아닌 층(2층 놀이공간·3층 프로층)에서는 1층 전용 기능(꾸미기·가구 배치·손님 말풍선)을 쉰다
  const upstairs = () => (state.activeFloor || 1) !== 1;
  const FLOOR_TOAST = { 1: "1층 PC방", 2: "2층 복합 놀이공간", 3: "3층 프로층" };
  const STAND_ROW_SEATS_UI = 8;
  let wardrobeCfg = normalizeAvatarCode(state.avatar, 0);
  let wardrobeDir = "down";
  let dressroomCat = "outfit";
  let partPreviewId = null; // 꾸미기 파츠 탭에서 눌러 본 파츠 (안 산 것도 미리보기)
  let audioCtx = null;
  let ledgerOpen = false;
  /** 알림 없이 들어온 업적 (이벤트 id). 업적 화면을 열면 비운다. 저장 안 함 */
  const recordFresh = new Set();
  const achvFresh = new Map(); // 새로 달성한 업적 id → 업적 화면에 처음 보인 시각(아직 못 봤으면 null). 빛이 끝나면 지움, 저장 안 함
  let ledgerReceiptOpen = false; // 정산 영수증 항목별 내역을 펼쳤는지 (창을 새로 열 때마다 접힌 채 시작)
  let cookSession = null;
  let cookSessionSeq = 0;
  let fuseSession = null; // 정전 두꺼비집 스위치 맞추기 (12-11 노션)
  let cloudRankings = [];
  // 시즌제 랭킹 (서버 season: { key, endsAt, rankings, awards }) — 명예의 전당 기본 화면은 이번 시즌
  let cloudSeason = null;
  let rankView = "season";
  /** 서버가 알려 준 지난 시즌 순위로 시즌 칭호 지급 (처음 받을 때만 알림) */
  function takeSeason(season) {
    if (!season || typeof season !== "object" || !Array.isArray(season.rankings)) return;
    cloudSeason = season;
    if (rootEl?.classList.contains("is-pregame")) return;
    const fresh = grantSeasonAwards(state, season.awards);
    if (!fresh.length) return;
    persistLocalSave(state);
    renderHud();
    const best = fresh.reduce((a, b) => (b.rank < a.rank ? b : a));
    spawnToast(`지난 시즌 ${best.rank}위! 「${best.title}」 칭호는 옷장에서 달 수 있어요`, "crown");
  }
  // 서버 공동 목표 (축 14-8): 서버가 준 게이지 한 줄. 도달 구간 보상은 처음 볼 때 한 번 (무임승차 허용)
  let cloudCoop = null;
  function takeCoop(raw) {
    cloudCoop = normalizeCoopView(raw);
    if (!cloudCoop || rootEl?.classList.contains("is-pregame")) return;
    const fresh = claimCoopStages(state, cloudCoop);
    if (!fresh.length) return;
    persistLocalSave(state);
    renderHud();
    const top = fresh[fresh.length - 1];
    const hearts = fresh.reduce((a, s) => a + s.hearts, 0);
    spawnToast(top.title
      ? `공동 목표 100% 달성! 인기도 +${hearts} · 「${top.title}」 칭호는 옷장에서 달 수 있어요`
      : `공동 목표 ${top.pct}% 달성! 다 같이 받은 인기도 +${hearts}`, top.title ? "crown" : "party");
  }
  let lastRankingFetch = 0;
  let rankingFetchInFlight = null;
  /** 랭킹 행이 내 가게인지: 서버가 준 isMine(우선) 또는 store_id/이름으로 판단한다. */
  function isMyRankRow(rk) {
    if (!rk) return false;
    if (typeof rk.isMine === "boolean") return rk.isMine;
    if (rk.store_id && state?.storeId) return rk.store_id === state.storeId;
    return rk.shop_name === state?.shopName && rk.owner_name === state?.ownerName;
  }
  async function refreshCloudRankings(force = false) {
    if (NO_CLOUD || localSaveFrozen) return cloudRankings;
    const now = Date.now();
    if (!force && now - lastRankingFetch < 30_000) return cloudRankings;
    if (rankingFetchInFlight) return rankingFetchInFlight;
    rankingFetchInFlight = tycoonPost({ action: "rankings" }).then(({ ok, data }) => {
      if (ok && Array.isArray(data.rankings)) {
        lastRankingFetch = Date.now();
        cloudRankings = data.rankings;
        takeSeason(data.season);
        takeCoop(data.coop);
        if (activeTab === "stats" || activeTab === "board") {
          // 순위가 늦게 도착해 다시 그려도 보던 위치는 그대로 둔다
          const sb = document.getElementById("tv2-sheet-body");
          const top = sb?.scrollTop || 0;
          renderSheet();
          if (sb) sb.scrollTop = top;
        }
      }
      return cloudRankings;
    }).finally(() => {
      rankingFetchInFlight = null;
    });
    return rankingFetchInFlight;
  }
  // 기기 연결: 서버 시각 기준, 다른 기기가 더 진행했는지, 설정 시트의 연결 화면 상태
  let cloudAt = readCloudAt();
  let knownServerResetAt = readServerResetAt();
  let cloudNewer = false;
  // 운영자가 관리자 화면에서 이 가게를 예전 시점으로 되돌림 → 「이 기기 걸로 계속」을 숨기고 불러오기만 (서버도 거절한다)
  let cloudRestored = false;
  let lastPeek = 0;
  let syncEpoch = 0;
  let linkUi = { code: "", gotAt: 0, input: "", msg: "", busy: false, armed: false, timer: 0 };

  let lastChime = -Infinity;
  // 사운드 설정: 볼륨(효과음·배경음)과 흔들림·번쩍임 줄이기. 켜기/끄기는 예전 키(SFX_KEY·BGM_KEY) 그대로
  let audioPrefs = DEFAULT_PREFS;
  try {
    const saved = localStorage.getItem(AUDIO_PREFS_KEY);
    // 저장값이 없으면 기기의 「동작 줄이기」 설정을 따른다
    audioPrefs = normalizeAudioPrefs(saved ? JSON.parse(saved) : { reduceFx: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches });
  } catch {}
  const saveAudioPrefs = () => { try { localStorage.setItem(AUDIO_PREFS_KEY, JSON.stringify(audioPrefs)); } catch {} };
  const sfxLast = {};
  let sfxBus = null;
  /** 효과음 공용 출력 (볼륨 슬라이더가 여기를 조절) */
  function sfxOut() {
    if (!audioCtx) return null;
    if (!sfxBus || sfxBus.context !== audioCtx) {
      sfxBus = audioCtx.createGain();
      sfxBus.connect(audioCtx.destination);
    }
    sfxBus.gain.value = audioPrefs.sfxVol;
    return sfxBus;
  }
  /**
   * 오디오 컨텍스트를 쓸 수 있는 상태로 만든다. 모바일(iOS 사파리)은 화면 잠금·전화·다른 앱 소리 뒤에
   * 상태가 "interrupted" 가 되어 "suspended" 만 깨우던 예전 코드로는 영영 무음이 됐다 (사용자 제보 12-06: 며칠 영업하면 소리 꺼짐).
   * 닫힌 컨텍스트는 새로 만든다. running 이면 true.
   */
  function ensureAudio() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return false;
    if (audioCtx?.state === "closed") { audioCtx = null; bgm.out = null; bgm.lp = null; sfxBus = null; }
    audioCtx = audioCtx || new Ctx();
    if (audioCtx.state !== "running") audioCtx.resume().catch(() => {});
    return audioCtx.state === "running";
  }
  /** 효과음 (tycoon-audio.mjs SFX). 자주 나는 소리는 간격 제한·음높이 흔들기로 반복 피로를 줄인다 */
  function playChime(kind) {
    if (!sfxOn || audioPrefs.sfxVol <= 0 || navigator.userActivation?.hasBeenActive === false) return;
    try {
      if (!ensureAudio()) {
        audioCtx?.resume().then(() => {
          if (audioCtx?.state === "running") playChime(kind);
        }).catch(() => {});
        return;
      }
      const now = performance.now();
      if (!sfxAllowed(kind, now, sfxLast)) return;
      lastChime = now;
      playSfxDef(audioCtx, sfxOut(), sfxDef(kind), sfxPitch(kind));
    } catch {}
  }

  // ── 배경 음악: 에셋 없이 WebAudio로 합성 (tycoon-audio.mjs BGM_THEMES — 시간대 4곡 × 계절 음색 + 이벤트 6곡) ──
  // 기본 꺼짐, 설정에서 켠다. 곡이 바뀌면 마디 경계에서 살짝 줄였다가 다시 키운다(페이드)
  let bgmOn = false;
  try { bgmOn = localStorage.getItem(BGM_KEY) === "1"; } catch {}
  const bgm = { timer: 0, step: 0, next: 0, out: null, lp: null, id: "", pick: null };
  const BGM_LEVEL = 0.35;
  function currentBgm() {
    try {
      const ny = newYearPhase();
      return pickBgm(state, { bellNight: Boolean(ny.eve), finals: finalsWatching(state), matchLive: isMatchLive(state) });
    } catch {
      return pickBgm(null);
    }
  }
  function bgmTick() {
    if (!audioCtx || !bgm.out) return;
    while (bgm.next < audioCtx.currentTime + 0.25) {
      if (bgm.step % 8 === 0) { // 마디 경계에서만 곡을 바꾼다
        const p = currentBgm();
        const key = `${p.id}|${p.season}`;
        if (key !== bgm.id) {
          if (bgm.id) { // 페이드: 반 마디 동안 줄였다가 새 곡으로 다시 키운다
            bgm.out.gain.setTargetAtTime(0.0001, bgm.next - 0.4, 0.12);
            bgm.out.gain.setTargetAtTime(BGM_LEVEL * audioPrefs.bgmVol, bgm.next + 0.05, 0.5);
          }
          if (bgm.pick?.id !== p.id) bgm.step = 0;
          bgm.id = key;
          bgm.pick = p;
          if (bgm.lp) bgm.lp.frequency.setTargetAtTime(p.tone.cutoff, audioCtx.currentTime, 0.5);
        }
      }
      // 한 스텝 소리는 tycoon-synth.mjs (소리 작업대와 같은 코드)
      const stepLen = scheduleBgmStep(audioCtx, bgm.out, bgm.pick, bgm.step, bgm.next);
      bgm.step += 1;
      bgm.next += stepLen;
    }
  }
  function startBgm() {
    if (!bgmOn || bgm.timer || document.hidden || navigator.userActivation?.hasBeenActive === false) return;
    try {
      ensureAudio();
      if (!audioCtx) return;
      if (!bgm.out) {
        bgm.lp = audioCtx.createBiquadFilter();
        bgm.lp.type = "lowpass";
        bgm.lp.frequency.value = 1800;
        bgm.out = audioCtx.createGain();
        bgm.out.gain.value = 0.0001;
        bgm.out.connect(bgm.lp);
        bgm.lp.connect(audioCtx.destination);
      }
      bgm.out.gain.setTargetAtTime(BGM_LEVEL * audioPrefs.bgmVol, audioCtx.currentTime, 0.6);
      bgm.next = audioCtx.currentTime + 0.1;
      bgm.id = "";
      bgm.pick = currentBgm();
      bgm.step = 0;
      bgm.timer = setInterval(bgmTick, 120);
    } catch {}
  }
  function stopBgm() {
    if (bgm.timer) clearInterval(bgm.timer);
    bgm.timer = 0;
    if (audioCtx && bgm.out) bgm.out.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.15);
  }
  function setBgmVolume(v) {
    audioPrefs = { ...audioPrefs, bgmVol: v };
    saveAudioPrefs();
    if (audioCtx && bgm.out && bgm.timer) bgm.out.gain.setTargetAtTime(BGM_LEVEL * v, audioCtx.currentTime, 0.2);
  }
  // 손가락이 닿을 때마다 멈춘 오디오를 깨운다 (모바일은 사용자 동작 안에서만 resume 이 허용된다)
  document.addEventListener("pointerdown", () => { if (sfxOn || bgmOn) ensureAudio(); startBgm(); }, { passive: true });
  document.addEventListener("visibilitychange", () => (document.hidden ? stopBgm() : startBgm()));

  /**
   * 행동이 끝나는 순간의 반응 묶음: 소리 + 반짝임 (+ 큰 사건이면 화면 가장자리 빛·살짝 흔들림).
   * 등급은 효과음 종류로 정한다(tycoon-audio.mjs SFX.tier). 연출만 — 계산은 건드리지 않는다
   */
  function feedback(kind, wx, wy, { fx = null, sound = true } = {}) {
    if (sound) playChime(kind);
    const e = effectFor(kind, { reduceFx: audioPrefs.reduceFx });
    const tag = fx || (e.tier === "light" ? null : e.fx);
    if (tag && wx != null && wy != null) renderer.spawnFx(tag, wx, wy);
    if (e.flash) flashEdge();
    if (e.shake) renderer.shake?.(e.shake);
  }
  function flashEdge() {
    const layer = document.getElementById("tv2-fx-layer");
    if (!layer) return;
    layer.querySelector(".tv2-edge-glow")?.remove();
    const el = mk("div", "tv2-edge-glow");
    el.setAttribute("aria-hidden", "true");
    layer.append(el);
    setTimeout(() => el.remove(), 1300);
  }
  document.documentElement.classList.toggle("tv2-reduce-fx", audioPrefs.reduceFx);

  /** 골드가 모자라 잠긴 버튼에 이유를 붙인다 (뮤즈 QA5 하: 비활성 버튼에 사유 없음) */
  function goldShort(btn, cost) {
    if (!btn || !(state.gold < cost) || !btn.disabled || btn.dataset.reason) return btn;
    const short = Math.ceil(cost - Math.max(0, state.gold));
    btn.dataset.reason = "gold";
    btn.title = `골드 ${short.toLocaleString("ko-KR")}G 부족`;
    // 버튼 안에 글자를 덧붙이지 않는다: 글자가 길어져 버튼이 두 줄로 꺾이고 크기가 바뀐다 (사용자 12-08). 툴팁·스크린리더로만
    btn.setAttribute("aria-label", `${btn.textContent.trim()}, 골드 ${short.toLocaleString("ko-KR")}G 부족`);
    return btn;
  }

  /** 월드 위치의 플로팅 텍스트 (캔버스 레이어: 좌석별 레인, 0.4초 안의 수입 합산). "level" 은 화면 토스트 */
  function spawnFloat(wx, wy, text, kind = "gold", icon = null) {
    if (kind === "level") { spawnToast(text, icon || "sparkle"); return; }
    renderer.spawnFloat(text, wx, wy, { kind, icon: icon || (kind === "heart" ? "heart" : null) });
  }

  /** 레벨업 연출: 가운데 배너 + 새로 열린 기능 (뮤즈 QA5 하: 레벨이 조용히 오름) */
  const LEVEL_UNLOCK_LABELS = { pricing: "매점 가격 조정", snackOps: "매점 운영 (재고와 원가)", staffMgmt: "알바 교대와 교육", floor2: "2층 놀이공간 확장", night: "심야 영업" };
  // 12-14 해금 일정: 레벨이 닿아도 일차가 모자라면 아직 안 열리므로 배너에 넣지 않는다 (그날이 오면 해금 안내 카드가 알린다)
  function levelUnlocksAt(lv) {
    const out = Object.entries(BALANCE.unlockLevel || {}).filter(([k, at]) => at === lv && featureOpen(state, k)).map(([k]) => LEVEL_UNLOCK_LABELS[k] || k);
    if (lv === 5 && featureOpen(state, "missions")) out.push("실버 미션 (보상 ↑)");
    if (lv === 10 && featureOpen(state, "missionsGold")) out.push("골드 미션 (보상 ↑)");
    return out;
  }
  /**
   * 중요 팝업은 한 번에 하나만 — 정산서·공지·장부가 떠 있으면 레벨업 배너는 그 창을 닫은 뒤 띄운다
   * (뮤즈 재검수 12-06: 레벨업 팝업이 정산서 위에 겹침). renderHud 에서 대기분을 꺼낸다.
   */
  let pendingLevelUp = 0;
  const levelUpBlocked = () => { try { return Boolean(state.closure || noticeOpen || ledgerOpen); } catch { return Boolean(state.closure); } };
  const pendingLegendTitles = [];
  // 선물 상자 카드가 떠 있는 동안(열기 전·연 뒤 모두) 다른 축하 카드는 그 뒤로 미룬다 (선물이 덮여 사라지지 않게)
  const giftWaiting = () => Boolean(document.querySelector("#tv2-fx-layer .tv2-levelup.is-gift:not(.is-leaving)"));
  function flushPendingLevelUp() {
    if (levelUpBlocked() || giftWaiting()) return;
    // 정산서·공지에 가려 못 띄운 전설 칭호 축하부터 (하루 마감 때 받는 칭호가 많다)
    if (pendingLegendTitles.length && !document.querySelector("#tv2-fx-layer .tv2-levelup")) { showLegendTitle(pendingLegendTitles.shift()); return; }
    if (!pendingLevelUp) return;
    const lv = pendingLevelUp;
    pendingLevelUp = 0;
    showLevelUp(lv);
  }
  function showLevelUp(lv) {
    if (levelUpBlocked() || giftWaiting()) { pendingLevelUp = Math.max(pendingLevelUp, lv); return; }
    const layer = document.getElementById("tv2-fx-layer");
    if (!layer) return;
    layer.querySelector(".tv2-levelup")?.remove();
    const el = document.createElement("div");
    el.className = "tv2-levelup";
    el.setAttribute("role", "status");
    el.append(mk("small", null, "LEVEL UP"), mk("strong", "tv2-levelup-num", `Lv.${lv}`));
    const unlocks = levelUnlocksAt(lv);
    if (unlocks.length) {
      const ul = document.createElement("ul");
      for (const u of unlocks) ul.append(mk("li", null, `${u}${pickJosa(u.replace(/\s*\([^)]*\)$/, ""), "이/가")} 열렸어요`));
      el.append(ul);
    }
    el.addEventListener("click", () => el.remove());
    layer.append(el);
    // 놓치지 않게 오래 둔다 (뮤즈 재검수: 수 초 만에 사라짐). 눌러서 바로 닫을 수 있다
    const ms = unlocks.length ? 6000 : 4200;
    el.style.setProperty("--levelup-ms", `${ms}ms`);
    setTimeout(() => el.remove(), ms);
    const badge = document.getElementById("tv2-level");
    if (badge) {
      badge.classList.remove("is-levelup");
      void badge.offsetWidth;
      badge.classList.add("is-levelup");
    }
  }

  /** 전설 칭호 획득 축하 (일반·희귀는 토스트만). 레벨업 카드 모양을 금색 테두리로 재사용 */
  function showLegendTitle(name) {
    // name 이 객체면 같은 카드 틀을 쓰는 다른 축하 (가게 기념일 등): { kicker, title, lines, chime }
    const card = typeof name === "string" ? { kicker: "전설 칭호", title: name, lines: ["꾸미기에서 달 수 있어요"], chime: "title", theme: "legend", icon: "crown" } : name;
    if (levelUpBlocked() || giftWaiting()) { if (!pendingLegendTitles.includes(name)) pendingLegendTitles.push(name); return; }
    const layer = document.getElementById("tv2-fx-layer");
    if (!layer) return;
    layer.querySelector(".tv2-levelup")?.remove();
    const el = document.createElement("div");
    el.className = "tv2-levelup is-legend";
    el.setAttribute("role", "status");
    if (card.gift) { showGiftCard(layer, el, card); return; }
    el.append(mk("small", null, card.kicker), mk("strong", "tv2-levelup-num", card.title), mk("ul", null, ""));
    for (const line of card.lines || []) el.querySelector("ul").append(mk("li", null, line));
    themeEventCard(el, card);
    if (card.chime) feedback(card.chime);
    el.addEventListener("click", () => el.remove());
    el.style.setProperty("--levelup-ms", "5200ms");
    layer.append(el);
    setTimeout(() => el.remove(), 5200);
    if (state.boss) renderer.spawnFx("unlock", state.boss.x, state.boss.y);
  }

  /**
   * 행사 카드 테마 (사용자 12-08 「시즈널 이벤트 팝업창들이 평범하지 않아?」): 행사마다 위쪽 무늬 띠·바탕·테두리·
   * 선물 상자 색과 둥근 문장(아이콘)이 다르다. 색만 바꾸고 움직임은 더하지 않는다 (tycoon-v2.css 「행사 카드 테마」).
   */
  function themeEventCard(el, card) {
    if (!card.theme) return;
    el.dataset.theme = card.theme;
    if (card.flag) {
      const flag = mk("span", "tv2-ev-flag");
      flag.setAttribute("role", "img");
      flag.setAttribute("aria-label", "태극기");
      flag.innerHTML = taegukgiSVG();
      el.prepend(flag);
    } else if (card.icon) {
      const emblem = mk("span", "tv2-ev-emblem");
      emblem.setAttribute("aria-hidden", "true");
      emblem.append(iconEl(card.icon, 1));
      el.prepend(emblem);
    }
  }

  /**
   * 태극기 (국기법 시행령 비율: 가로:세로 3:2, 태극 지름 = 세로의 1/2, 괘 길이 = 지름의 1/2, 막대 두께 = 지름의 1/12,
   * 괘와 태극 사이 = 지름의 1/4). 태극과 괘는 깃면 대각선을 따라 기울어 있다. 건(☰) 왼위 · 곤(☷) 오른아래 · 감(☵) 오른위 · 리(☲) 왼아래.
   */
  function taegukgiSVG() {
    const D = 24, r = D / 2, t = D / 12, g = D / 24, len = D / 2;
    const ang = (Math.atan2(2, 3) * 180) / Math.PI; // 깃면 대각선 기울기
    const inner = r + D / 4;
    // kinds: 1 = 이어진 막대, 0 = 끊어진 막대 (태극에서 먼 쪽부터)
    const tri = (rot, dir, kinds) => {
      let bars = "";
      kinds.forEach((solid, i) => {
        const x = dir > 0 ? inner + i * (t + g) : -(inner + i * (t + g)) - t;
        if (solid) bars += `<rect x="${x}" y="${-len / 2}" width="${t}" height="${len}"/>`;
        else bars += `<rect x="${x}" y="${-len / 2}" width="${t}" height="${len / 2 - g / 2}"/><rect x="${x}" y="${g / 2}" width="${t}" height="${len / 2 - g / 2}"/>`;
      });
      return `<g transform="rotate(${rot.toFixed(3)})">${bars}</g>`;
    };
    return `<svg viewBox="-36 -24 72 48" xmlns="http://www.w3.org/2000/svg"><rect x="-36" y="-24" width="72" height="48" fill="#fff"/>`
      + `<g transform="rotate(${ang.toFixed(3)})"><circle r="${r}" fill="#0047a0"/>`
      + `<path fill="#cd2e3a" d="M${-r} 0A${r} ${r} 0 0 1 ${r} 0A${r / 2} ${r / 2} 0 0 0 0 0A${r / 2} ${r / 2} 0 0 1 ${-r} 0Z"/></g>`
      + `<g fill="#000">${tri(ang, -1, [1, 1, 1])}${tri(ang, 1, [0, 0, 0])}${tri(-ang, 1, [0, 1, 0])}${tri(-ang, -1, [1, 0, 1])}</g></svg>`;
  }

  /**
   * 리본을 풀고 여는 선물 상자 (Lucian UX/UI Prompt #342 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#342).
   * 새해·설·가게 기념일·국경일 선물 카드. 닫힌 상자로 떠서 눌러야 열린다(저절로 움직이지 않음).
   * 열면 리본이 풀리고 뚜껑이 0.35초 한 번 올라가며 받은 것이 보이고, 4초 뒤(또는 한 번 더 누르면) 닫힌다.
   * 빛줄기·반짝이 흩날림·다시 포장하기는 넣지 않는다. 선물 자체는 엔진이 이미 지급했고 이 카드는 보여 주기만 한다.
   */
  function showGiftCard(layer, el, card) {
    el.classList.add("is-gift");
    const box = mk("button", "tv2-gift");
    box.type = "button";
    box.setAttribute("aria-label", `${card.title} 열어 보기`);
    box.append(mk("i", "tv2-gift-body"), mk("i", "tv2-gift-lid"), mk("i", "tv2-gift-ribbon"));
    const hint = mk("span", "tv2-gift-hint", "눌러서 열어 보세요");
    const list = mk("ul", null, "");
    list.hidden = true;
    for (const line of card.lines || []) list.append(mk("li", null, line));
    el.append(mk("small", null, card.kicker), mk("strong", "tv2-levelup-num", card.title), box, hint, list);
    themeEventCard(el, card);
    let closeTimer = 0;
    const close = () => {
      clearTimeout(closeTimer);
      if (!el.isConnected) return;
      el.classList.add("is-leaving");
      setTimeout(() => { el.remove(); flushPendingLevelUp(); }, 220);
    };
    el.addEventListener("click", () => {
      if (el.classList.contains("is-open")) { close(); return; }
      el.classList.add("is-open");
      box.setAttribute("aria-label", `${card.title} 열림`);
      hint.remove();
      list.hidden = false;
      if (card.chime) feedback(card.chime);
      if (state.boss) renderer.spawnFx("unlock", state.boss.x, state.boss.y);
      closeTimer = setTimeout(close, 4200);
    });
    playChime("tap");
    layer.append(el);
  }

  /**
   * 화면 상단 중앙 토스트 (레벨업·업적·안내).
   * Lucian UX/UI Prompt #070 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#070
   * 차분한 UI 원칙(AGENTS.md)으로 줄여 옮김: 최대 2개. 새 알림이 앞에 서고, 이전 알림은 뒤로 얇게 겹쳐 기다린다
   * (글자는 숨김 → 화면을 덜 가린다). 앞 알림만 시간이 줄고, 누르고 있거나 마우스를 올린 동안은 멈춘다.
   * 누르거나 옆으로 밀면 닫힌다. 같은 문구가 또 오면 새로 쌓지 않고 시간만 새로 준다. 진행 막대·스피너·튕김은 뺐다.
   */
  const toasts = []; // 0 = 앞
  const TOAST_LEAVE_MS = 220;
  // 긴 안내는 읽을 시간을 더 준다 (2.8초 ~ 6초 — 뮤즈 재검수: 판매·레벨업 토스트를 놓치기 쉬움)
  const toastMs = (text) => Math.min(6000, Math.max(2800, String(text).length * 110));
  function toastRun(t) {
    clearTimeout(t.timer);
    t.timer = 0;
    if (toasts[0] !== t || t.held) return;
    t.started = performance.now();
    t.timer = setTimeout(() => dismissToast(t), t.left);
  }
  function toastHold(t, on) {
    if (on === t.held) return;
    t.held = on;
    if (on && t.timer) { clearTimeout(t.timer); t.timer = 0; t.left = Math.max(0, t.left - (performance.now() - t.started)); }
    if (!on) { t.left = Math.max(t.left, 1200); toastRun(t); }
  }
  function toastLayout() {
    toasts.forEach((t, i) => {
      t.el.classList.toggle("is-back", i > 0);
      t.el.setAttribute("aria-hidden", String(i > 0));
    });
  }
  function dismissToast(t, dir = 0) {
    const i = toasts.indexOf(t);
    if (i < 0) return;
    toasts.splice(i, 1);
    clearTimeout(t.timer);
    if (dir) t.el.style.setProperty("--dx", `${dir * 140}px`);
    t.el.classList.add("is-leave");
    setTimeout(() => t.el.remove(), TOAST_LEAVE_MS);
    toastLayout();
    // 뒤에서 기다리던 알림이 앞으로 나오면, 그때부터 읽을 시간을 센다
    if (toasts[0]) { toasts[0].left = Math.max(toasts[0].left, 1500); toastRun(toasts[0]); }
  }
  /**
   * 알림은 상단 HUD(가게 정보·시계 줄)와 그 아래 알약(미션·피크·행사)을 가리지 않게 그 밑에 띄운다
   * (12-10 사용자 제보: 모바일에서 시계·속도 버튼을 덮고, 어두운 버튼과 겹쳐 잘 안 보였다).
   * HUD 가 숨겨져 있으면(보기 모드) CSS 기본 위치를 쓴다.
   */
  function placeToastStack(stack) {
    let bottom = 0;
    for (const el of document.querySelectorAll(".tv2-topbar, #tv2-quests.is-collapsed, #tv2-peak, #tv2-occasion")) {
      if (el.hidden) continue;
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && r.bottom < window.innerHeight * 0.5) bottom = Math.max(bottom, r.bottom);
    }
    stack.style.top = bottom > 0 ? `${Math.round(bottom + 8)}px` : "";
  }

  function spawnToast(text, icon = "sparkle", opts = {}) {
    const layer = document.getElementById("tv2-fx-layer");
    if (!layer) return;
    let stack = layer.querySelector(".tv2-toast-stack");
    if (!stack) {
      stack = document.createElement("div");
      stack.className = "tv2-toast-stack";
      stack.setAttribute("role", "status");
      stack.setAttribute("aria-live", "polite");
      layer.append(stack);
    }
    placeToastStack(stack);
    const ms = toastMs(text);
    const same = toasts.find((t) => t.text === String(text));
    if (same) { same.left = ms; toastRun(same); return; }
    while (toasts.length >= 2) dismissToast(toasts[toasts.length - 1]);
    const el = document.createElement("span");
    el.className = "tv2-float is-toast is-enter";
    el.dataset.kind = "level";
    setIconLabel(el, icon, text, 1);
    stack.append(el);
    const t = { el, text: String(text), left: ms, timer: 0, started: 0, held: false };
    const prev = toasts[0];
    toasts.unshift(t);
    if (prev) { clearTimeout(prev.timer); prev.timer = 0; } // 뒤로 간 알림은 시간이 멈춘다
    toastLayout();
    void el.offsetWidth;
    el.classList.remove("is-enter");
    toastRun(t);
    // 누르면 닫고, 옆으로 60px 넘게 밀면 그쪽으로 닫는다. 누르고 있는 동안은 시간이 멈춘다
    let down = false, sx = 0, dx = 0;
    el.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") toastHold(t, true); });
    el.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && !down) toastHold(t, false); });
    el.addEventListener("pointerdown", (e) => {
      if (toasts[0] !== t) return;
      down = true; sx = e.clientX; dx = 0;
      el.setPointerCapture?.(e.pointerId);
      el.classList.add("is-drag");
      toastHold(t, true);
    });
    el.addEventListener("pointermove", (e) => {
      if (!down) return;
      dx = e.clientX - sx;
      el.style.setProperty("--dx", `${dx}px`);
    });
    const end = (e) => {
      if (!down) return;
      down = false;
      el.classList.remove("is-drag");
      if (Math.abs(dx) > 60) { dismissToast(t, dx > 0 ? 1 : -1); return; }
      el.style.setProperty("--dx", "0px");
      if (e.type === "pointerup" && Math.abs(dx) < 6) { dismissToast(t); opts.onTap?.(); return; }
      toastHold(t, false);
    };
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
  }

  /**
   * v4 새 시스템 첫 안내(코치 카드). 처음 겪는 순간에 한 번만, 독 위에 짧게 띄운다.
   * 본 안내는 state.meta.hints 에 기록 → 저장과 함께 남고, 새 매장을 열어도 다시 안 뜬다.
   */
  // 휴식 오락기 미니게임 (id = app/cafe.html 의 게임 <dialog> id, app.js gameLoaders 키)
  const ARCADE_GAMES = [
    { id: "tetris", name: "모퉁이 블록 드롭", desc: "홀드·고스트 정통 블록 쌓기", icon: "build" },
    { id: "merge", name: "2048", desc: "같은 숫자를 밀어서 합치기", icon: "star" },
    { id: "arcade", name: "모퉁이 벽돌깨기 DX", desc: "멀티볼·와이드 아이템", icon: "joystick" },
    { id: "acidrain", name: "코지 빗방울 산성비", desc: "떨어지는 단어 타자 디펜스", icon: "drop" },
    { id: "bungeoppang", name: "길모퉁이 붕어빵 포차", desc: "황금빛일 때 꺼내는 굽기 게임", icon: "fish" },
    { id: "snack-tycoon", name: "알바냥의 매점 러시", desc: "주문 레시피 스피드 조리", icon: "bowl" },
    { id: "solitaire", name: "코지 솔리테어", desc: "클론다이크 1·3장 뽑기", icon: "heart" },
    { id: "mines", name: "지뢰찾기", desc: "초급·중급·고급", icon: "bolt" },
    { id: "sudoku", name: "스도쿠", desc: "쉬움·보통·어려움", icon: "quest" },
    { id: "knit", name: "뜨개 실풀기", desc: "겹친 색실을 같은 실타래로", icon: "sparkle" },
    { id: "pvp", name: "모퉁이 대국장", desc: "알바냥 AI와 오목·알까기", icon: "dice" },
  ];
  const arcadeGameOpen = () => ARCADE_GAMES.some((g) => document.getElementById(g.id)?.open);

  const COACH_HINTS = [
    {
      id: "open", icon: "play", phase: "prep",
      when: (s) => s.day <= 1 && !(s.meta?.stats?.days > 0),
      title: "첫 영업을 시작해 볼까요?",
      text: () => "오픈 준비 중엔 시계가 멈춰 있어요. 「영업 시작」을 누르면 첫 손님이 와요. 손님 머리 위에 주문·청소·수리 말풍선이 뜨면 눌러 주세요. 사장님이 처리하러 가요.",
      action: { label: () => { const d = openDue(); return d > 0 ? `영업 시작 −${fmtG(d)}` : "영업 시작"; }, run: () => document.getElementById("tv2-open-shop-btn")?.click() },
    },
    {
      id: "spec", icon: "bolt", tab: "build",
      when: (s) => (s.customers || []).some((c) => c.state === "sitting" && (c.why?.spec || 0) <= -5),
      title: "「렉 걸려…」 손님이 있어요",
      text: () => "손님마다 하러 온 게임이 있고, 게임마다 필요한 PC 사양이 달라요. 사양이 모자란 자리에 앉으면 만족도가 깎여요. 배치 탭에서 PC를 올리면 그 손님층을 제대로 받을 수 있어요.",
    },
    {
      id: "missed", icon: "warn", tab: "stats",
      when: (s) => missedSummary(s).total >= 3,
      title: "간판만 보고 돌아간 손님",
      text: (s) => { const m = missedSummary(s); return `오늘 ${m.total}명이 PC 사양 때문에 들어오지 않았어요${m.top ? ` (가장 많이: ${m.top.game.name}, Lv.${m.top.game.minTier} 필요)` : ""}. 경영 탭 브리핑에서 무엇을 놓쳤는지 볼 수 있어요.`; },
    },
    {
      id: "trend", icon: "fire", tab: "stats",
      when: (s) => (s.market?.trend?.week || 0) >= 1,
      title: "이번 주 유행이 바뀌었어요",
      text: (s) => { const t = s.market.trend; return `이번 주 유행: ${gameDef(t.hot)?.name || "-"} · 다음 주 유력: ${gameDef(t.rising)?.name || "-"}. 상승세인 게임이 다음 주 유행이 되니까 PC 사양을 미리 맞춰 두세요.`; },
    },
    {
      id: "noise", icon: "sound", tab: "build",
      when: (s) => (s.customers || []).some((c) => (c.why?.noise || 0) <= -5),
      title: "「시끄러워!」 소음 불만",
      text: () => "협곡의 전설·오버가드·치킨 대소동처럼 시끄러운 게임 손님 옆에선 조용한 게임 손님이 괴로워해요. 구역 사이에 방음 파티션을 두거나 구역 전용석으로 손님을 나눠 보세요.",
    },
    {
      id: "theme", icon: "pin", phase: "prep", tab: "build",
      when: (s) => themeUnlocked(s),
      title: "구역 전용석이 열렸어요",
      text: () => "배치 탭의 구역 카드에서 그 구역을 특정 게임 전용으로 지정할 수 있어요. 맞는 손님은 몰려오고 요금을 더 내지만, 다른 게임 손님은 꺼려요.",
    },
    {
      id: "rival", icon: "crown", tab: "stats",
      when: (s) => s.rival?.status === "open",
      title: "길 건너 경쟁 PC방",
      text: () => `평점·요금·PC 사양으로 손님을 나눠 가져요. 점유율 ${Math.round(RIVAL.winShare * 100)}% 이상이면 하루에 우위 +1, 근소한 우세는 조금씩 쌓여요. 경영 탭에서 매일 볼 수 있어요.`,
    },
  ];
  let coachEl = null;
  let coachTimer = null;
  let coachDeferUntil = 0;
  function checkCoachHints() {
    if (performance.now() < coachDeferUntil) return;
    if (decoration || coachEl || (state.dayPhase !== "open" && state.dayPhase !== "prep")) return;
    if (state.dayPhase === "open" && isAutoPausedSafe()) return;
    if (document.getElementById("tv2-onboarding")?.hidden === false) return; // 온보딩 중엔 띄우지 않는다
    if (tourEl) return; // 화면 둘러보기 중에도 쉰다
    if (unlockEl) return; // 해금 안내 카드가 떠 있으면 그 뒤로
    // 시트·요리·대화·정산이 열려 있으면 그 뒤에 가려진 채 사라지므로 닫힐 때까지 미룬다
    if (activeTab || activeNpc || cookSession || noticeOpen || ledgerOpen) return;
    if (eventCardShown()) return; // 아래 카드 자리는 하나: 돌발 이벤트가 먼저
    const meta = state.meta;
    if (!meta) return;
    meta.hints = meta.hints || {};
    // 첫날 안내가 진행 중이면 코치 카드는 쉰다 (영업 시작 안내가 겹치고, 카드가 안내 칩·말풍선을 가린다)
    if (guideActive(state)) return;
    const hint = COACH_HINTS.find((h) => !meta.hints[h.id] && (h.phase || "open") === state.dayPhase && h.when(state));
    if (!hint) return;
    meta.hints[hint.id] = state.day;
    persistLocalSave(state);
    const root = document.getElementById("tycoon-v2-root");
    if (!root) return;
    closeReco(); // 아래 카드 자리는 하나: 안내가 먼저, 추천은 그 뒤
    coachEl = document.createElement("aside");
    coachEl.className = "tv2-card tv2-coach";
    coachEl.dataset.hint = hint.id;
    coachEl.setAttribute("role", "status");
    const head = document.createElement("div");
    head.className = "tv2-coach-head";
    head.append(iconEl(hint.icon, 1), Object.assign(document.createElement("strong"), { textContent: hint.title }));
    const body = Object.assign(document.createElement("p"), { textContent: hint.text(state) });
    const actions = document.createElement("div");
    actions.className = "tv2-coach-actions";
    const actionLabel = typeof hint.action?.label === "function" ? hint.action.label() : hint.action?.label;
    const label = actionLabel || (hint.tab === "build" ? "배치 탭 열기" : "경영 탭 열기");
    const open = Object.assign(document.createElement("button"), { type: "button", className: "tv2-btn tv2-cta", textContent: label });
    const ok = Object.assign(document.createElement("button"), { type: "button", className: "tv2-btn", textContent: "알겠어요" });
    const close = () => { clearTimeout(coachTimer); coachEl?.remove(); coachEl = null; };
    open.addEventListener("click", () => { close(); if (hint.action) hint.action.run(); else openSheet(hint.tab); });
    ok.addEventListener("click", close);
    actions.append(open, ok);
    coachEl.append(head, body, actions);
    root.append(coachEl);
    coachTimer = setTimeout(close, 14000);
  }
  const isAutoPausedSafe = () => { try { return isAutoPaused(); } catch { return false; } };

  /**
   * 해금 안내 (tycoon-unlock-guide.mjs, 노션 「[PC방] 해금 안내 시스템」 12-10). 기능·행사가 열리면 그 기능만 카드 한 장.
   * 영업 흐름을 끊지 않게 영업 준비 중에만, 다른 창·축하 카드가 없을 때 하나씩 띄운다. 「확인」·「열어 보기」·「모두 건너뛰기」를
   * 눌러야 본 것으로 남는다(저절로 사라지지 않음). 지나간 안내는 설정 「해금 안내 모아보기」.
   * 차분한 UI 원칙: 나타날 때 코치 카드와 같은 0.22초 한 번, 반복 움직임 없음.
   */
  let unlockEl = null;
  let unlockMore = false;
  let unlockShown = 0; // 이번 묶음에서 이미 넘긴 장 수 (「2/6」 표시용, 다 보면 0)
  function closeUnlockCard() { unlockEl?.remove(); unlockEl = null; unlockMore = false; }
  function checkUnlockGuides() {
    if (unlockEl || coachEl || tourEl || decoration) return;
    if (state.dayPhase !== "prep" || state.scenario) return;
    if (rootEl?.classList.contains("is-pregame")) return;
    if (document.getElementById("tv2-onboarding")?.hidden === false) return;
    if (activeTab || activeNpc || cookSession || noticeOpen || ledgerOpen || state.closure) return;
    if (guideActive(state)) return;
    if (document.querySelector("#tv2-fx-layer .tv2-levelup")) return; // 레벨업·축하 카드가 먼저
    if (eventCardShown()) return; // 아래 카드 자리는 하나: 돌발 이벤트·신작 소식이 먼저
    const list = pendingUnlockGuides(state);
    if (!list.length) { unlockShown = 0; return; }
    showUnlockCard(list);
  }
  function showUnlockCard(list) {
    const root = document.getElementById("tycoon-v2-root");
    if (!root) return;
    const { key, guide } = list[0];
    closeReco();
    const done = (keys) => { markUnlockSeen(state, keys); persistLocalSave(state); closeUnlockCard(); };
    unlockEl = document.createElement("aside");
    unlockEl.className = "tv2-card tv2-coach tv2-unlock";
    unlockEl.setAttribute("role", "dialog");
    unlockEl.setAttribute("aria-label", `새로 열림: ${guide.title}`);
    const head = mk("div", "tv2-coach-head");
    head.append(iconEl(guide.icon, 1), mk("strong", null, guide.title), mk("small", "tv2-unlock-count", unlockShown + list.length > 1 ? `새로 열림 ${unlockShown + 1}/${unlockShown + list.length}` : "새로 열림"));
    const line = mk("p", null, guide.line);
    const more = mk("ul", "tv2-unlock-more");
    for (const t of guide.detail || []) more.append(mk("li", null, t));
    more.hidden = !unlockMore;
    const actions = mk("div", "tv2-coach-actions");
    // 건너뛰기는 늘 둔다(스펙): 남은 안내까지 모두 본 것으로 (모아보기에서 다시 볼 수 있다)
    const skip = mkBtn("건너뛰기", "tv2-unlock-skip", () => { unlockShown = 0; done(list.map((x) => x.key)); });
    skip.setAttribute("aria-label", list.length > 1 ? `남은 안내 ${list.length}개 모두 건너뛰기` : "건너뛰기");
    actions.append(skip);
    if (guide.detail?.length) {
      const toggle = mkBtn(unlockMore ? "접기" : "자세히", "", () => {
        unlockMore = !unlockMore;
        more.hidden = !unlockMore;
        toggle.textContent = unlockMore ? "접기" : "자세히";
        toggle.setAttribute("aria-expanded", String(unlockMore));
      });
      toggle.setAttribute("aria-expanded", String(unlockMore));
      actions.append(toggle);
    }
    if (guide.tab) actions.append(mkBtn("열어 보기", "", () => { unlockShown += 1; done(key); openSheet(guide.tab); }));
    const ok = mkBtn("확인", "tv2-cta", () => { unlockShown += 1; done(key); checkUnlockGuides(); });
    actions.append(ok);
    unlockEl.append(head, line, more, actions);
    root.append(unlockEl);
  }

  /**
   * 「다음 추천」 카드 (화면 정리 4단계, 사용자 승인 12-14, tycoon-recommend.mjs).
   * 영업 준비 중, 아래 카드 자리가 비었을 때만. 버튼은 바로 사지 않고 그 시트를 연다. ×를 누르면 다음 날까지 안 뜬다.
   * 차분한 UI 원칙: 나타날 때 코치 카드와 같은 0.22초 한 번, 반복 움직임 없음.
   */
  let recoEl = null;
  function closeReco() { recoEl?.remove(); recoEl = null; }
  function checkReco() {
    const blocked = Boolean(unlockEl || coachEl || tourEl || decoration || activeTab || activeNpc || cookSession || noticeOpen || ledgerOpen)
      || rootEl?.classList.contains("is-pregame") || document.getElementById("tv2-onboarding")?.hidden === false
      || Boolean(document.querySelector("#tv2-fx-layer .tv2-levelup")) || eventCardShown();
    const reco = blocked ? null : nextRecommendation(state, { guideOn: guideActive(state) });
    if (!reco) { if (recoEl && !blocked) closeReco(); return; }
    if (recoEl?.dataset.reco === reco.id) return;
    closeReco();
    const root = document.getElementById("tycoon-v2-root");
    if (!root) return;
    recoEl = document.createElement("aside");
    recoEl.className = "tv2-card tv2-coach tv2-reco";
    recoEl.dataset.reco = reco.id;
    recoEl.setAttribute("role", "status");
    const head = mk("div", "tv2-coach-head");
    const x = mkBtn("×", "tv2-reco-close", () => { dismissReco(state); persistLocalSave(state); closeReco(); });
    x.setAttribute("aria-label", "오늘은 그만 보기");
    // 해금 안내 카드와 같은 머리: 제목, 오른쪽에 작은 「다음 추천」과 ×
    head.append(mk("strong", "tv2-reco-title", reco.title), mk("small", "tv2-reco-kicker", "다음 추천"), x);
    const line = mk("p", null, reco.line);
    const foot = mk("div", "tv2-coach-actions tv2-reco-foot");
    foot.append(mk("span", "tv2-reco-cost mono", fmtG(reco.cost)), mkBtn("보러 가기", "", () => {
      closeReco();
      if (reco.focus === "kiosk") shopCategory = "zone"; // 키오스크 카드는 배치 시트 「구역」 칸 아래에 있다
      openSheet(reco.tab);
      // 키오스크처럼 시트 아래쪽에 있는 것은 그 카드까지 바로 내려 준다 (부드럽게 굴리지 않고 한 번에)
      if (reco.focus) requestAnimationFrame(() => document.querySelector(`[data-reco-target="${reco.focus}"]`)?.scrollIntoView({ block: "center" }));
    }));
    recoEl.append(head, line, foot);
    root.append(recoEl);
  }

  /**
   * 첫날 화면 둘러보기 — 개업 직후 한 번, 설정에서 다시 보기.
   * Lucian UX/UI Prompt #197 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#197
   * 차분한 UI 원칙(AGENTS.md)으로 줄여 옮김: 맥박처럼 뛰는 테두리·넘쳤다 멈추는 이동·글자 떠오름은 뺐다.
   * 단계마다 구멍과 말풍선이 0.3초 한 번 옮겨 가고, 흔들림 줄이기면 바로 그 자리. 첫 단계부터 건너뛰기, Esc·←·→.
   * 저장 데이터는 건드리지 않는다(UI만). 끝나면 onEnd.
   */
  const TOUR_STEPS = [
    { sel: null, title: "여기가 내 PC방이에요", text: "바닥을 누르면 사장님이 그쪽으로 걸어가요. 끌어서 화면을 옮기고, 두 손가락이나 휠로 확대해요." },
    { sel: "#tv2-profile-btn .tv2-res-row", title: "번 돈과 가게 인기", text: "골드·인기도·평점이 여기 보여요. 사장님 얼굴을 누르면 운영 방식 특성을 고를 수 있어요." },
    { sel: ".tv2-hud-right", title: "영업 시작 버튼", text: "꾸미기를 마쳤으면 오른쪽 위 영업 버튼을 눌러요. 영업 중엔 속도를 바꾸거나 잠깐 멈출 수 있어요." },
    { sel: ".tv2-dock", title: "관리 메뉴", text: "구역과 PC를 사고, 메뉴를 정하고, 알바를 뽑는 곳이에요. 사장님 옷은 「꾸미기」에서 갈아입어요." },
    { sel: "#tv2-status, .tv2-guide:not([hidden])", title: "오늘 할 일", text: "할 일은 여기서 하나씩 알려 줄게요. 이 안내는 설정에서 다시 볼 수 있어요." },
  ];
  let tourEl = null;
  function startTour(onEnd) {
    if (tourEl) return;
    const root = document.getElementById("tycoon-v2-root") || document.body;
    const NS = "http://www.w3.org/2000/svg";
    tourEl = document.createElement("div");
    tourEl.className = "tv2-tour";
    document.documentElement.classList.add("tv2-touring");
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "tv2-tour-dim");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(NS, "path");
    path.setAttribute("fill-rule", "evenodd");
    svg.append(path);
    const ring = Object.assign(document.createElement("i"), { className: "tv2-tour-ring" });
    ring.setAttribute("aria-hidden", "true");
    const tip = document.createElement("div");
    tip.className = "tv2-card tv2-tour-tip";
    tip.setAttribute("role", "dialog");
    tip.setAttribute("aria-label", "화면 둘러보기");
    const count = document.createElement("small");
    const title = document.createElement("b");
    const text = document.createElement("p");
    const foot = Object.assign(document.createElement("div"), { className: "tv2-tour-foot" });
    const skip = Object.assign(document.createElement("button"), { type: "button", className: "tv2-btn", textContent: "건너뛰기" });
    const prev = Object.assign(document.createElement("button"), { type: "button", className: "tv2-btn", textContent: "이전" });
    const next = Object.assign(document.createElement("button"), { type: "button", className: "tv2-btn tv2-cta", textContent: "다음" });
    foot.append(skip, prev, next);
    tip.append(count, title, text, foot);
    tourEl.append(svg, ring, tip);
    root.append(tourEl);
    const reduce = () => document.documentElement.classList.contains("tv2-reduce-fx")
      || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let cur = 0, hole = null, anim = 0;
    const PAD = 6;
    const shape = (h) => {
      const W = innerWidth, H = innerHeight;
      const outer = `M0 0H${W}V${H}H0Z`;
      if (!h || h.w < 1) return outer;
      const r = Math.min(14, h.h / 2, h.w / 2), { x, y, w } = h, hh = h.h;
      return `${outer} M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + hh - r}Q${x + w} ${y + hh} ${x + w - r} ${y + hh}H${x + r}Q${x} ${y + hh} ${x} ${y + hh - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
    };
    const paint = (h) => {
      path.setAttribute("d", shape(h));
      ring.hidden = !h || h.w < 1;
      if (h) Object.assign(ring.style, { transform: `translate(${h.x}px,${h.y}px)`, width: `${h.w}px`, height: `${h.h}px` });
    };
    const moveHole = (to) => {
      cancelAnimationFrame(anim);
      const from = hole || (to ? { x: to.x + to.w / 2, y: to.y + to.h / 2, w: 0, h: 0 } : null);
      if (!to || !from || reduce()) { hole = to; paint(to); return; }
      const t0 = performance.now();
      const f = (now) => {
        const k = Math.min(1, (now - t0) / 300), e = 1 - Math.pow(1 - k, 3); // ease-out, 넘침 없음
        hole = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, w: from.w + (to.w - from.w) * e, h: from.h + (to.h - from.h) * e };
        paint(hole);
        if (k < 1) anim = requestAnimationFrame(f);
      };
      anim = requestAnimationFrame(f);
    };
    const targetRect = (sel) => { // 여러 대상이면 다 감싸는 한 칸
      const rs = sel ? [...document.querySelectorAll(sel)].map((el) => el.getBoundingClientRect()).filter((r) => r.width) : [];
      if (!rs.length) return null;
      const l = Math.min(...rs.map((r) => r.left)), t = Math.min(...rs.map((r) => r.top));
      const rt = Math.max(...rs.map((r) => r.right)), bt = Math.max(...rs.map((r) => r.bottom));
      return { x: l - PAD, y: t - PAD, w: rt - l + PAD * 2, h: bt - t + PAD * 2 };
    };
    const placeTip = (t) => {
      const W = innerWidth, H = innerHeight, tw = Math.min(300, W - 24);
      tip.style.width = `${tw}px`;
      const th = tip.offsetHeight;
      let left, top;
      if (!t) { left = (W - tw) / 2; top = (H - th) / 2; }
      else {
        left = Math.max(12, Math.min(W - tw - 12, t.x + t.w / 2 - tw / 2));
        top = t.y + t.h + 12 + th <= H - 12 ? t.y + t.h + 12 : Math.max(12, t.y - 12 - th);
      }
      tip.style.left = `${Math.round(left)}px`;
      tip.style.top = `${Math.round(top)}px`;
    };
    const go = (i) => {
      cur = i;
      const st = TOUR_STEPS[i];
      count.textContent = `${i + 1} / ${TOUR_STEPS.length}`;
      title.textContent = st.title;
      text.textContent = st.text;
      prev.hidden = i === 0;
      next.textContent = i === TOUR_STEPS.length - 1 ? "시작하기" : "다음";
      // 첫날 안내 카드는 마지막 「오늘 할 일」 단계에서만 보인다 (안내 두 개가 한꺼번에 보이지 않게 · 12-08 디자인 점검)
      document.documentElement.classList.toggle("tv2-touring-tasks", i === TOUR_STEPS.length - 1);
      const t = targetRect(st.sel);
      tourEl.classList.toggle("is-open-view", !t); // 대상 없는 단계(매장 전체)는 살짝만 어둡게
      moveHole(t);
      placeTip(t);
      next.focus({ preventScroll: true });
    };
    const end = () => {
      cancelAnimationFrame(anim);
      window.removeEventListener("resize", onResize);
      tourEl?.remove();
      tourEl = null;
      document.documentElement.classList.remove("tv2-touring", "tv2-touring-tasks");
      onEnd?.();
    };
    const onResize = () => { cancelAnimationFrame(anim); hole = null; go(cur); };
    next.addEventListener("click", () => { playChime("tap"); if (cur < TOUR_STEPS.length - 1) go(cur + 1); else end(); });
    prev.addEventListener("click", () => { if (cur > 0) go(cur - 1); });
    skip.addEventListener("click", end);
    tourEl.addEventListener("keydown", (e) => {
      e.stopPropagation(); // Esc가 설정 창을, 방향키가 사장님 이동을 함께 여는 일이 없게
      if (e.key === "Escape") { e.preventDefault(); end(); }
      else if (e.key === "ArrowRight") { e.preventDefault(); next.click(); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); prev.click(); }
      else if (e.key === "Tab") { // 말풍선 안에서만 돈다
        const btns = [skip, prev, next].filter((b) => !b.hidden);
        const at = btns.indexOf(document.activeElement);
        e.preventDefault();
        btns[(at + (e.shiftKey ? btns.length - 1 : 1)) % btns.length].focus();
      }
    });
    window.addEventListener("resize", onResize);
    go(0);
  }

  /**
   * 첫날 안내 칩 (tycoon-guide.mjs). 오늘의 미션 필 아래에 「2/5 · 주문 처리」 한 줄과 할 일을 보여 주고,
   * 누를 곳(영업 시작 버튼·주문/청소 말풍선·꾸미기 버튼·정산 확정)에 is-nudge 링을 단다.
   */
  let guideEl = null;
  let guideKey = "";
  let guideNudge = null; // 렌더러에 넘길 말풍선 종류
  let guideFinishTimer = null;
  let guideFinishUntil = 0;
  let cachedQuestBottom = 0;
  let lastGuideTopPx = "";
  const questsBoxEl = document.getElementById("tv2-quests");
  const syncQuestBottom = () => {
    const qb = questsBoxEl?.getBoundingClientRect();
    const tb = document.querySelector(".tv2-topbar")?.getBoundingClientRect();
    cachedQuestBottom = qb?.height ? Math.round(qb.bottom + 8) : tb?.height ? Math.round(tb.bottom + 8) : 0;
  };
  const questRo = typeof ResizeObserver !== "undefined" && questsBoxEl
    ? new ResizeObserver(syncQuestBottom) : null;
  questRo?.observe(questsBoxEl);
  const topbarEl = document.querySelector(".tv2-topbar");
  if (topbarEl) questRo?.observe(topbarEl); // 「지금 가게」 창이 닫혀 있으면 첫날 안내는 위쪽 두 줄 아래 (화면 정리 2단계)
  window.addEventListener("resize", syncQuestBottom);
  function renderGuide() {
    const wasFinished = Boolean(state.guide?.finished);
    const fresh = updateGuide(state);
    if (fresh.length) {
      if (!wasFinished && state.guide?.finished) {
        guideFinishUntil = Date.now() + 2500;
        clearTimeout(guideFinishTimer);
        guideFinishTimer = setTimeout(() => { guideFinishUntil = 0; renderGuide(); }, 2550);
      }
      flushEvents(); persistLocalSave(state); renderHud();
    }
    const showFinishBanner = Boolean(state.guide?.finished && !state.guide?.skipped && Date.now() < guideFinishUntil && !decoration && !upstairs());
    const focus = (decoration || upstairs()) ? null : guideFocus(state, { ledgerOpen });
    guideNudge = focus && (focus.target === "order" || focus.target === "clean") ? focus.target : null;
    document.getElementById("tv2-ledger-next")?.classList.toggle("is-nudge", focus?.target === "ledger");
    document.querySelector('.tv2-dock [data-tab="build"]')?.classList.toggle("is-nudge", focus?.target === "decor" && activeTab !== "build");
    document.querySelector("#tv2-sheet [data-guide='decor']")?.classList.toggle("is-nudge", focus?.target === "decor");
    if (!focus && !showFinishBanner) {
      if (guideEl) { guideEl.hidden = true; guideKey = ""; }
      return;
    }
    if (!guideEl) {
      guideEl = document.createElement("aside");
      guideEl.className = "tv2-card tv2-guide";
      guideEl.setAttribute("aria-live", "polite");
      document.getElementById("tycoon-v2-root")?.append(guideEl);
    }
    // 오늘의 미션 필(모바일·데스크톱 높이가 다르고 펼치면 길어진다) 바로 아래에 붙인다
    if (!cachedQuestBottom) syncQuestBottom();
    if (cachedQuestBottom) {
      const nextTop = `${cachedQuestBottom}px`;
      if (lastGuideTopPx !== nextTop) {
        guideEl.style.top = nextTop;
        lastGuideTopPx = nextTop;
      }
    }
    const activeFocus = focus || {
      step: { id: "done", hint: "첫날 안내는 여기까지예요. 이제 내 PC방을 마음대로 꾸며 보세요." },
      doneCount: GUIDE_STEPS.length,
      total: GUIDE_STEPS.length,
    };
    const key = `${activeFocus.step.id}|${activeFocus.doneCount}|${showFinishBanner ? 1 : 0}|${activeFocus.step.hint}`;
    guideEl.hidden = false;
    if (key === guideKey) return;
    guideKey = key;
    guideEl.replaceChildren();
    const head = document.createElement("div");
    head.className = "tv2-guide-head";
    const guideTitle = state.guide?.finished ? "첫날 안내 끝" : state.guide?.done?.settle ? "시작 안내" : "첫날 안내";
    const count = Object.assign(document.createElement("b"), { textContent: `${guideTitle} ${activeFocus.doneCount}/${activeFocus.total}` });
    const skip = Object.assign(document.createElement("button"), { type: "button", className: "tv2-guide-skip", textContent: state.guide.done.settle ? "안내 마치기" : "건너뛰기" });
    skip.addEventListener("click", () => {
      skipGuide(state);
      guideFinishUntil = 0;
      clearTimeout(guideFinishTimer);
      persistLocalSave(state);
      playChime("tap");
      renderGuide();
    });
    head.append(count, skip);
    const dots = document.createElement("ol");
    dots.className = "tv2-guide-steps";
    for (const s of GUIDE_STEPS) {
      const done = Boolean(state.guide.done[s.id]);
      const li = Object.assign(document.createElement("li"), { textContent: done ? `✓ ${s.title}` : s.title });
      if (done) li.className = "is-done";
      else if (s.id === activeFocus.step.id) li.className = "is-now";
      if (!s.required) li.title = "선택 단계예요. 해 보면 체크돼요";
      dots.append(li);
    }
    const hint = Object.assign(document.createElement("p"), { textContent: activeFocus.step.hint });
    guideEl.append(head, dots, hint);
  }

  /** 알바·손님 퇴장처럼 플레이어가 직접 하지 않은 수입은 맵 대신 골드 옆 티커로 모음 */
  let tickerSum = 0;
  let tickerTimer = null;
  function tickerAdd(gold) {
    const el = document.getElementById("tv2-ticker");
    if (!el || !gold) return;
    tickerSum += gold;
    el.textContent = `+${tickerSum}`;
    el.hidden = false;
    el.classList.remove("is-pop");
    void el.offsetWidth;
    el.classList.add("is-pop");
    clearTimeout(tickerTimer);
    tickerTimer = setTimeout(() => { tickerSum = 0; el.hidden = true; }, 1600);
  }

  function flushEvents() {
    if (!state.events?.length) return;
    for (const ev of state.events.splice(0, state.events.length)) {
      if (ev.kind === "bossPose") {
        renderer.queueBossPose(ev.pose);
        continue;
      }
      if (ev.kind === "openCook") {
        startCookingMinigame(ev.seatId);
        continue;
      }
      if (ev.kind === "openFusebox") {
        startFuseMinigame();
        continue;
      }
      if (ev.kind === "kioskCoin") {
        renderer.spawnKioskCoin?.(ev.fromX, ev.fromY, ev.toX, ev.toY, ev.gold);
        continue;
      }
      if (ev.esportsMatch) {
        // 리그 경기 알림: 결과는 숨기고, 누르면 e스포츠 팀 → 중계 화면
        // 이미 e스포츠 시트를 보고 있으면 그대로 둔다 (openSheet 는 같은 탭이면 닫는다)
        spawnToast(ev.text, "joystick", { onTap: () => { if (activeTab !== "esports") openSheet("esports"); } });
        continue;
      }
      if (ev.kind === "achv") {
        if (typeof ev.id === "string" && ev.id.startsWith("ev-achv-")) achvFresh.set(ev.id.slice(8), null);
        // 12-14 개선 계획 ③: 업적은 알림 없이 게시판 탭(업적 화면이 있는 곳)에 점만 찍는다.
        // 도감(가게 › 경영 › 성장)과 칭호(꾸미기)는 점이 엉뚱한 탭을 가리키게 돼서 알림을 그대로 둔다. 가게 등급·전설 칭호도 그대로
        const quiet = typeof ev.id === "string" && ev.id.startsWith("ev-achv-") && !ev.legendTitle;
        if (quiet) recordFresh.add(ev.id);
        else spawnToast(ev.text, "achv");
        if (ev.legendTitle) showLegendTitle(ev.legendTitle);
        renderAchvBadge();
        if (activeTab === "achv") renderSheet();
        if (quiet) continue; // 소리도 내지 않는다
      } else if (ev.auto) {
        const m = /\+(\d+)G/.exec(ev.text || "");
        if (m) tickerAdd(Number(m[1]));
        else if (ev.icon === "warn" && ev.text) spawnFloat(ev.x, ev.y, ev.text, "heart", "warn");
      } else if (ev.text) spawnFloat(ev.x, ev.y, ev.text, ev.kind, ev.icon);
      if (ev.toast) spawnToast(ev.toast, ev.kind === "toast" ? ev.icon || "gold" : "gold");
      if (ev.levelUp) showLevelUp(ev.levelUp);
      // 소리 + 반짝임(+ 큰 사건이면 화면 가장자리 빛)을 한 번에. 월드 좌표를 넘기면 렌더러가 그릴 때 변환한다
      const snd = soundOf(ev);
      if (snd) feedback(snd, ev.x, ev.y, { fx: ev.fx });
      else if (ev.fx) renderer.spawnFx(ev.fx, ev.x, ev.y);
    }
  }
  /** 엔진 이벤트의 sound 값(예전 이름 몇 개)을 행동별 효과음으로 바꾼다. 엔진은 건드리지 않는다 */
  function soundOf(ev) {
    if (!ev.sound) return null;
    const text = ev.text || "";
    if (String(ev.id || "").startsWith("ev-shoprank")) return "rankup";
    if (ev.legendTitle) return "title";
    if (ev.icon === "quest") return "quest";
    if (text.includes("채용") || text.includes("뽑았어요")) return "hire"; // 12-13 문구 「○○을 뽑았어요!」
    if (text.includes("퇴직")) return "release";
    if (ev.fx === "coin" && (ev.icon === "sparkle" || ev.icon === "check" || ev.icon === "bowl")) return ev.icon === "sparkle" ? "cook" : "serve";
    return ev.sound;
  }

  /** /api/tycoon POST. 기기 ID는 본문에만 싣는다 (주소에 넣지 않는다) */
  /** 요청 시간 제한: 느린 망에서 응답이 영영 안 와 버튼이 굳는 것을 막는다 (8초 뒤 실패로 처리) */
  function timeoutSignal(ms = 8000) {
    try {
      if (typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function") return AbortSignal.timeout(ms);
      const ctl = new AbortController();
      setTimeout(() => ctl.abort(), ms);
      return ctl.signal;
    } catch {
      return undefined;
    }
  }

  async function tycoonPost(payload) {
    try {
      const res = await fetch("./api/tycoon", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ member: memberId, ...(earlyProof ? { earlyProof } : {}), ...payload }),
        signal: timeoutSignal(),
      });
      const data = await res.json().catch(() => null);
      return { ok: res.ok && Boolean(data?.ok), status: res.status, data: data || {} };
    } catch {
      return { ok: false, status: 0, data: { error: "network" } };
    }
  }

  function markCloudNewer(restored = false) {
    if (cloudNewer && (cloudRestored || !restored)) return;
    cloudNewer = true;
    if (restored) cloudRestored = true;
    renderCloudChip();
  }

  /** 다른 기기가 더 진행했을 때 뜨는 칩. 자동으로 덮어쓰지 않고 사용자가 고른다 */
  function renderCloudChip() {
    let chip = document.getElementById("tv2-cloud-chip");
    if (!cloudNewer) { chip?.remove(); return; }
    if (!chip) {
      chip = document.createElement("div");
      chip.id = "tv2-cloud-chip";
      chip.className = "tv2-card tv2-cloud-chip";
      chip.setAttribute("role", "status");
      (rootEl || document.body).append(chip);
    }
    chip.replaceChildren();
    const text = document.createElement("p");
    text.textContent = cloudRestored ? "운영자가 가게를 예전 시점으로 되돌렸어요. 불러와 주세요" : "다른 기기에서 더 진행했어요";
    const load = document.createElement("button");
    load.type = "button";
    load.className = "tv2-btn is-mint";
    load.textContent = "그 가게 불러오기";
    load.addEventListener("click", async () => {
      load.disabled = true;
      const r = await tycoonPost({ action: "load" });
      if (r.ok && adoptCloudSave(r.data.save)) return;
      load.disabled = false;
      spawnToast("불러오지 못했어요. 잠시 뒤 다시 해 주세요", "warn");
    });
    const keep = document.createElement("button");
    keep.type = "button";
    keep.className = "tv2-btn";
    keep.textContent = "이 기기 걸로 계속";
    keep.title = "이 기기의 가게를 올려서 다른 기기 진행을 덮어써요";
    keep.addEventListener("click", async () => {
      keep.disabled = true;
      await syncCloud("save", { force: true });
      if (cloudNewer) { keep.disabled = false; spawnToast("올리지 못했어요. 잠시 뒤 다시 해 주세요", "warn"); }
    });
    // 되돌린 가게를 이 기기의 (망가진) 저장으로 다시 덮어쓰지 못하게 버튼을 숨긴다
    if (cloudRestored) chip.append(text, load);
    else chip.append(text, load, keep);
  }

  function syncServerResetAt(serverResetAt) {
    if (!Number.isFinite(serverResetAt) || serverResetAt <= 0) return false;
    const hasLocal = !rootEl?.classList.contains("is-pregame");
    if (shouldResetLocalForServer({ hasLocal, serverResetAt, seenServerResetAt: knownServerResetAt, cloudAt })) {
      localSaveFrozen = true;
      syncEpoch += 1;
      clearAllPlayRecords();
      try {
        localStorage.setItem(CLEAN_FLAG, "1");
        localStorage.setItem(MEMBER_KEY, crypto.randomUUID());
        writeResetAt(serverResetAt);
        writeServerResetAt(serverResetAt);
        localStorage.setItem(SERVER_RESET_NOTICE_KEY, String(serverResetAt));
      } catch {}
      location.reload();
      return true;
    }
    if (!Number.isFinite(knownServerResetAt) || serverResetAt > knownServerResetAt) {
      knownServerResetAt = serverResetAt;
      writeServerResetAt(serverResetAt);
    }
    return false;
  }

  /** 탭으로 돌아왔을 때 서버 저장·초기화 시각을 가볍게 확인한다 */
  /** 서버가 알려 준 「운영자 되돌림」 시각이 이 기기가 마지막으로 본 저장보다 뒤인가 */
  const restoredSince = (restoredAt) => Number.isFinite(restoredAt) && !(Number.isFinite(cloudAt) && cloudAt >= restoredAt);

  async function peekCloud() {
    const hasLocal = !rootEl?.classList.contains("is-pregame");
    if (NO_CLOUD || localSaveFrozen || (!hasLocal && (cloudNewer || !Number.isFinite(cloudAt)))) return;
    const now = Date.now();
    if (now - lastPeek < 20_000) return;
    lastPeek = now;
    const r = await tycoonPost({ action: "peek" });
    if (!r.ok || localSaveFrozen) return;
    if (syncServerResetAt(r.data.resetAt)) return;
    if (Number.isFinite(cloudAt) && Number.isFinite(r.data.updatedAt) && r.data.updatedAt > cloudAt) {
      if (restoredSince(r.data.restoredAt)) { markCloudNewer(true); return; }
      // 서버 저장이 내가 보낸 것(응답만 못 받음)인지 내용을 받아 확인한다
      const full = await tycoonPost({ action: "load" });
      if (!full.ok || localSaveFrozen) return;
      if (full.data.save) noteNewerCloudSave(full.data.save, full.data.restoredAt);
    }
  }

  /**
   * 서버 저장이 이 기기가 아는 것보다 새로울 때: 이 기기가 보낸 저장이면(응답만 못 받은 경우) 조용히 맞추고,
   * 아니면 「다른 기기에서 더 진행했어요」를 띄운다. 운영자가 되돌린 저장은 늘 알린다.
   */
  function noteNewerCloudSave(save, restoredAt) {
    if (!restoredSince(restoredAt) && isOwnSave(save?.state_json, readOwnSigs())) {
      cloudAt = save.updated_at;
      writeCloudAt(cloudAt);
      return;
    }
    markCloudNewer(restoredSince(restoredAt));
  }

  // ── 같은 브라우저의 다른 창 (12-11 검수 2-1) ──
  // 다른 창이 저장을 쓰면 이 창은 물러난다: 저장·서버 올리기·시뮬레이션을 멈추고 새로고침만 받는다.
  let tabYielded = false;
  function yieldTab() {
    if (tabYielded || TEST_SERVER_NO_SAVE) return;
    tabYielded = true;
    localSaveFrozen = true; // 낡은 상태가 새 저장을 덮지 못하게
    syncEpoch += 1;
    const cover = document.createElement("div");
    cover.id = "tv2-tab-cover";
    cover.className = "tv2-maint-cover";
    cover.setAttribute("role", "alertdialog");
    cover.setAttribute("aria-modal", "true");
    const card = document.createElement("div");
    card.className = "tv2-maint-card";
    const h = document.createElement("h2");
    h.textContent = "다른 창에서 게임이 열려 있어요";
    const msg = document.createElement("p");
    msg.textContent = "두 창이 서로 덮어쓰지 않게 이 창은 잠시 멈췄어요. 여기서 하려면 아래 버튼을 눌러 주세요.";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tv2-btn tv2-cta";
    btn.textContent = "여기서 이어하기";
    btn.addEventListener("click", () => location.reload());
    card.append(h, msg, btn);
    cover.append(card);
    document.body.append(cover);
    btn.focus();
  }
  if (!TEST_SERVER_NO_SAVE) {
    window.addEventListener("storage", (e) => {
      let local = null;
      try { local = localStorage; } catch {}
      if (e.storageArea && e.storageArea !== local) return;
      if (shouldYieldTab({ key: e.key, newValue: e.newValue, saveKeys: [SAVE_KEY, SCENARIO_KEY], ownerKey: TAB_OWNER_KEY, tabId: TAB_ID })) yieldTab();
    });
    // 뒤로·앞으로 캐시에서 되살아난 창은 storage 이벤트를 못 받았을 수 있어 직접 견줘 본다
    window.addEventListener("pageshow", (e) => {
      if (!e.persisted || tabYielded) return;
      try {
        if (isTabStale({ ownerRaw: localStorage.getItem(TAB_OWNER_KEY), tabId: TAB_ID, storedRaw: localStorage.getItem(SAVE_KEY), knownRaw: lastLocalRaw })) yieldTab();
      } catch {}
    });
  }
  // 이 브라우저에 저장이 안 될 때 (12-11 검수 2-10): 세션에 한 번만 알린다
  let saveFailWarned = false;
  onSaveFail = () => {
    if (saveFailWarned) return;
    saveFailWarned = true;
    spawnToast("이 브라우저에 저장이 안 되고 있어요. 저장 공간이나 사생활 보호 모드를 확인해 주세요", "warn");
  };

  // ── 서버 저장은 한 번에 하나만 (12-11 검수 2-9·5-9) ──
  // 보내는 중에 또 부르면 「가장 최신 상태로 한 번 더」만 예약한다 → 가구 연타에도 요청이 쌓이지 않고 도착 순서가 뒤집히지 않는다.
  let cloudBusy = null;
  let cloudNext = null; // { opts, promise, resolve }
  let cloudNetFail = false; // 방금 저장이 망·서버 문제로 실패했는가 (거절·건너뜀과 구분)
  let cloudRetryTimer = 0;
  let lastCloudSig = ""; // 서버가 마지막으로 받은 저장의 지문 (탭을 숨길 때 바뀐 게 있는지 본다)
  function syncCloud(action = "save", opts = {}) {
    if (tabYielded) return Promise.resolve(false);
    if (action === "save" && cloudBusy) {
      if (!cloudNext) {
        let resolve;
        const promise = new Promise((r) => { resolve = r; });
        cloudNext = { opts: {}, promise, resolve };
      }
      cloudNext.opts = { ...mergeSaveOpts(cloudNext.opts, opts), keepalive: Boolean(opts.keepalive) };
      return cloudNext.promise;
    }
    const isRetry = opts.retry === true;
    const run = () => syncCloudNow(action, opts);
    // 초기화는 보내던 저장이 끝난 뒤에 보낸다 (초기화 뒤에 옛 저장이 도착하지 않게). 예약해 둔 저장은 버린다
    if (action !== "save" && cloudNext) { cloudNext.resolve(false); cloudNext = null; }
    const p = (cloudBusy ? cloudBusy.then(run, run) : run()).then((ok) => {
      // 뒤에서 조용히 보낸 저장이 망 문제로 실패하면 15초 뒤 한 번만 다시 보낸다 (재시도의 재시도는 없음)
      if (action === "save" && !ok && cloudNetFail && !isRetry && !cloudRetryTimer) {
        cloudRetryTimer = setTimeout(() => { cloudRetryTimer = 0; if (!document.hidden) syncCloud("save", { retry: true }); }, 15_000);
      }
      return ok;
    });
    cloudBusy = p;
    p.finally(() => {
      if (cloudBusy === p) cloudBusy = null;
      const next = cloudNext;
      if (next && !cloudBusy) {
        cloudNext = null;
        syncCloud("save", next.opts).then(next.resolve, () => next.resolve(false));
      }
    });
    return p;
  }

  /** 탭을 숨기거나 닫을 때: 마지막 서버 저장 뒤로 바뀐 게 있으면 한 번 올린다 (12-11 검수 2-7) */
  function pushCloudOnHide() {
    if (NO_CLOUD || tabYielded || localSaveFrozen || cloudBusy) return;
    if (rootEl?.classList.contains("is-pregame") || state.scenario || cloudNewer) return;
    let sig = "";
    try { sig = saveSig(serializeSave(state)); } catch { return; }
    if (!sig || sig === lastCloudSig) return;
    syncCloud("save", { keepalive: true });
  }

  let oversizeWarned = false;
  async function syncCloudNow(action = "save", { force = false, newShop = false, keepalive = false } = {}) {
    cloudNetFail = false;
    if (tabYielded) return false;
    if (NO_CLOUD && (PLAYABLES || action !== "reset")) return false;
    if (state.scenario && action !== "reset") return false; // 시나리오 판은 서버·랭킹에 올리지 않는다
    // 다른 기기가 더 진행한 상태에서는 사용자가 고르기 전까지 올리지 않는다 (서버가 어차피 거절한다)
    if (action === "save" && cloudNewer && !force) return false;
    try {
      const payload = action === "reset"
        ? { member: memberId, action: "reset" }
        : {
          member: memberId,
          action: "save",
          shopName: state.shopName,
          ownerName: state.ownerName,
          avatar: state.avatar,
          level: state.level,
          gold: state.gold,
          hearts: state.hearts,
          day: state.day,
          season: SEASONS[state.seasonIndex % SEASONS.length].id,
          reputation: computeReputation(state),
          totalEarned: ownerTotalEarned(state), // v3: v3 이후 매출만 (레거시 누적은 meta.legacy). 2호점이 있으면 모든 가게 합
          stateJson: serializeSave(state),
          caps: ["branches", "branches4"], // 이 기기는 2호점, 그리고 3, 4호점 저장을 안다 (서버가 옛 버전 기기의 덮어쓰기를 막는 표시)
          ...(Number.isFinite(cloudAt) ? { baseAt: cloudAt } : {}),
          ...(Number.isFinite(knownServerResetAt) ? { seenResetAt: knownServerResetAt } : {}),
          ...(force ? { force: true } : {}),
          ...(newShop ? { newShop: true } : {}),
        };
      // 한도를 넘는 저장은 서버가 받지 않는다. 멀쩡한 서버 백업을 지키려고 보내지 않는다
      if (action === "save" && payload.stateJson.length > CLOUD_STATE_LIMIT) {
        console.warn(`[tycoon] cloud save skipped: ${payload.stateJson.length} chars > ${CLOUD_STATE_LIMIT}`);
        if (!oversizeWarned) {
          oversizeWarned = true;
          spawnToast("저장 용량이 커서 클라우드 백업을 건너뛰었어요", "warn");
          // 관리자 화면 「저장 거절」에 크기만 알린다 (창마다 한 번, 저장 본문은 보내지 않음)
          fetch("./api/tycoon", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ member: memberId, action: "save-skip", reason: "size", chars: payload.stateJson.length }),
            signal: timeoutSignal(),
          }).catch(() => {});
        }
        return false;
      }
      const sig = action === "save" ? saveSig(payload.stateJson) : "";
      if (action === "save") payload.ownSigs = noteOwnSig(sig);
      const body = JSON.stringify(payload);
      // keepalive 요청은 본문 64KB 한도가 있다. 넘으면 보통 요청으로 보낸다 (닫히는 중이면 못 갈 수 있지만 로컬 저장은 이미 됐다)
      const canKeepalive = keepalive && typeof TextEncoder === "function" && new TextEncoder().encode(body).length < 60_000;
      let res;
      try {
        res = await fetch("./api/tycoon", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body,
          signal: timeoutSignal(),
          ...(canKeepalive ? { keepalive: true } : {}),
        });
      } catch (err) {
        cloudNetFail = true;
        throw err;
      }
      if (res.status >= 500) cloudNetFail = true;
      const data = await res.json().catch(() => null);
      if (res.ok && data) {
        if (action === "save") lastCloudSig = sig;
        if (Array.isArray(data.rankings)) cloudRankings = data.rankings;
        if (data.season) takeSeason(data.season);
        if ("coop" in data) takeCoop(data.coop);
        if (Number.isFinite(data.resetAt) && (!Number.isFinite(knownServerResetAt) || data.resetAt > knownServerResetAt)) {
          knownServerResetAt = data.resetAt;
          writeServerResetAt(knownServerResetAt);
        }
        if (action === "save" && Number.isFinite(data.saved?.updatedAt)) {
          cloudAt = data.saved.updatedAt;
          writeCloudAt(cloudAt);
          if (cloudNewer) { cloudNewer = false; linkUi.msg = ""; renderCloudChip(); }
        }
        return true;
      } else if (res.status === 409 && data?.error === "reset") {
        syncServerResetAt(data.resetAt);
      } else if (res.status === 409 && data?.error === "stale") {
        markCloudNewer(data?.restored === true);
      }
    } catch {}
    return false;
  }

  // 영업 중 속도: 사장님이 고르는 일시정지(0)·1배속·2배속 (뮤즈 QA5 하). 엔진은 state.speed 0/1/2를 그대로 쓴다
  let userSpeed = 1;
  let maintPhase = "off"; // 서버 점검 단계 (아래 「서버 점검 안내」가 바꾼다). 멈춤 판단에 쓰려고 여기서 선언
  const isAutoPaused = () => {
    const onbEl = document.getElementById("tv2-onboarding");
    // 점검 덮개·다른 창 안내·손님 대화·화면 둘러보기 중에도 가게 시간이 흐르지 않는다 (12-11 검수 2-8·5-10)
    if (maintPhase === "on" || tabYielded || activeNpc || tourEl) return true;
    return Boolean((userSpeed === 0 && state.dayPhase === "open") || decoration || activeTab || noticeOpen || (cookSession && !cookSession.done) || (fuseSession && !fuseSession.done) || state.dayPhase === "closing" || (onbEl && !onbEl.hidden) || state.closure || arcadeGameOpen());
  };

  /**
   * 차오르면 레벨 업하는 경험치 막대 (Lucian UX/UI Prompt #372 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#372).
   * 레벨이 오르면 막대가 끝까지 찬 뒤 비우고 남은 경험치만큼 다시 찬다(예전엔 90%→10%로 거꾸로 줄어 깎인 것처럼 보였음).
   * 날아가는 +XP·빛 고리·반짝임은 넣지 않는다. 줄이기 설정이면 바로 새 값.
   */
  const reducedMotionMq = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
  let expBarLevel = null;
  let expBarBusyUntil = 0;
  function syncExpBar() {
    const bar = document.getElementById("tv2-exp");
    if (!bar) return;
    const pct = `${Math.min(100, Math.round(state.exp / expForLevel(state.level) * 100))}%`;
    const leveled = expBarLevel !== null && state.level > expBarLevel;
    expBarLevel = state.level;
    const calm = document.documentElement.classList.contains("tv2-reduce-fx") || reducedMotionMq?.matches;
    if (leveled && !calm) {
      expBarBusyUntil = performance.now() + 620;
      bar.style.width = "100%";
      setTimeout(() => {
        bar.style.transition = "none";
        bar.style.width = "0%";
        void bar.offsetWidth;
        bar.style.transition = "";
        bar.style.width = `${Math.min(100, Math.round(state.exp / expForLevel(state.level) * 100))}%`;
      }, 380);
      return;
    }
    if (performance.now() < expBarBusyUntil) return;
    bar.style.width = pct;
  }

  /**
   * 최근 순이익 막대 차트 (Lucian UX/UI Prompt #095 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#095).
   * 0선을 가운데 두고 흑자는 위, 적자는 아래로. 막대를 훑거나 누르면 그 날만 진해지고 위 숫자가 그 날 값·전날 대비로 바뀐다.
   * 누르면 고정, 키보드는 ←/→. 점선 = 평균. 기간 전환·막대 자라기 연출은 없다(차분한 UI 원칙: 누를 때만 바뀜).
   */
  let histPickDay = null; // 고른 날(일차). 없으면 마지막 날
  function renderHistoryChart(hist) {
    const wrap = mk("div", "tv2-history tv2-hchart");
    if (!hist.length) return wrap;
    const nets = hist.map((h) => h.net);
    const posMax = Math.max(0, ...nets);
    const negMax = Math.max(0, ...nets.map((v) => -v));
    const span = Math.max(1, posMax + negMax);
    const zeroPct = (posMax / span) * 100; // 위에서부터 0선까지
    const avg = nets.reduce((a, b) => a + b, 0) / nets.length;

    const read = mk("div", "tv2-hchart-read");
    const readNum = mk("strong");
    const readSub = mk("small");
    read.setAttribute("aria-live", "polite");
    read.append(readNum, readSub);

    const plot = mk("div", "tv2-hchart-plot");
    plot.tabIndex = 0;
    plot.setAttribute("role", "group");
    plot.setAttribute("aria-label", `최근 ${hist.length}일 순이익 막대. 좌우 방향키로 날짜를 골라요`);
    plot.style.setProperty("--zero", `${zeroPct}%`);
    const zero = mk("i", "tv2-hchart-zero");
    const avgLine = mk("i", "tv2-hchart-avg");
    avgLine.style.top = `${((posMax - avg) / span) * 100}%`;
    avgLine.title = `평균 ${signedG(Math.round(avg))}`;
    plot.append(zero, avgLine);
    const cols = hist.map((h) => {
      const col = mk("div", "tv2-hchart-col");
      const bar = mk("i", "tv2-hchart-bar" + (h.net < 0 ? " is-loss" : ""));
      const pct = (Math.abs(h.net) / span) * 100;
      bar.style.height = `${h.net === 0 ? 0 : Math.max(2, pct)}%`;
      if (h.net >= 0) bar.style.bottom = `${100 - zeroPct}%`; else bar.style.top = `${zeroPct}%`;
      col.append(bar);
      plot.append(col);
      return col;
    });

    let pinned = Math.max(0, hist.findIndex((h) => h.d === histPickDay));
    if (histPickDay === null || hist[pinned]?.d !== histPickDay) pinned = hist.length - 1;
    const show = (i) => {
      const h = hist[i];
      cols.forEach((c, j) => c.classList.toggle("is-on", j === i));
      plot.classList.add("has-pick");
      readNum.textContent = signedG(h.net);
      readNum.classList.toggle("is-loss", h.net < 0);
      const prev = hist[i - 1];
      readSub.textContent = `${h.d}일차, ${prev ? `전날보다 ${signedG(h.net - prev.net)}, ` : ""}손님 ${(h.g ?? 0).toLocaleString("ko-KR")}명`;
    };
    const pin = (i) => { pinned = Math.max(0, Math.min(hist.length - 1, i)); histPickDay = hist[pinned].d; show(pinned); };
    const idxAt = (x) => {
      const r = plot.getBoundingClientRect();
      return Math.max(0, Math.min(hist.length - 1, Math.floor(((x - r.left) / Math.max(1, r.width)) * hist.length)));
    };
    plot.addEventListener("pointermove", (e) => show(idxAt(e.clientX)));
    plot.addEventListener("pointerleave", () => show(pinned));
    plot.addEventListener("click", (e) => pin(idxAt(e.clientX)));
    plot.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        e.stopPropagation();
        pin(pinned + (e.key === "ArrowLeft" ? -1 : 1));
      }
    });
    show(pinned);
    const legend = mk("small", "tv2-hchart-legend", `점선 = 평균 ${signedG(Math.round(avg))}`);
    wrap.append(read, plot, legend);
    return wrap;
  }

  /** 「영업 시작」 버튼에 붙는 오늘 운영비 (임대료·전기·유지비·일급·대출 상환). 0.8초마다만 다시 잰다 */
  let openDueCache = { at: 0, day: -1, phase: "", due: 0 };
  function openDue() {
    const t = performance.now();
    const c = openDueCache;
    if (c.day === state.day && c.phase === state.dayPhase && t - c.at < 800) return c.due;
    let due = 0;
    try { due = Math.max(0, Math.round(openingDue(state))); } catch {}
    openDueCache = { at: t, day: state.day, phase: state.dayPhase, due };
    return due;
  }
  let previousRating = null;
  function renderHud() {
    flushPendingLevelUp();
    const season = SEASONS[state.seasonIndex % SEASONS.length];
    const h = Math.floor(state.minutes / 60) % 24;
    const min = Math.floor(state.minutes % 60 / 10) * 10;
    const isPrep = state.dayPhase === "prep";
    const isClosing = state.dayPhase === "closing";
    const paused = !isPrep && isAutoPaused();
    document.getElementById("tv2-shop-name").textContent = state.shopName;
    const sw = document.getElementById("tv2-shop-switch");
    if (sw) sw.hidden = Boolean(state.scenario) || shopCount(state) < 2;
    document.getElementById("tv2-level").textContent = `Lv.${state.level}`;
    syncExpBar();
    document.getElementById("tv2-gold").textContent = state.gold < 0 ? `적자 ${fmtG(state.gold)}` : fmtG(state.gold);
    const goldPill = document.getElementById("tv2-gold-pill");
    if (goldPill) {
      goldPill.classList.toggle("is-debt", state.gold < 0);
      // 화면의 골드가 그대로 내 돈이다 (하루 운영비는 영업 시작 때 이미 냈다)
      goldPill.title = state.gold < 0
        ? (state.relaxed ? "적자예요. 느긋 모드라 폐업은 없어요" : `적자예요. ${fmtG(debtLimitFor(state))} 아래로 하루를 마치면 폐업해요`)
        : "보유 골드";
    }
    document.getElementById("tv2-hearts").textContent = String(state.hearts);
    const factors = reputationFactors(state);
    const rating = computeReputation(state, factors);
    const repEl = document.getElementById("tv2-rep");
    repEl.textContent = rating.toFixed(1);
    if (previousRating?.storeId === state.storeId && previousRating.rating !== rating) {
      const delta = rating - previousRating.rating;
      const reasons = Object.keys(factors).filter((key) => Math.sign(factors[key] - previousRating.factors[key]) === Math.sign(delta));
      const reason = reasons.length ? ` (${reasons.join("·")})` : "";
      repEl.parentElement.title = `매장 평점 ${rating.toFixed(1)} (${delta > 0 ? "+" : "−"}${Math.abs(delta).toFixed(1)}${reason})`;
    }
    previousRating = { storeId: state.storeId, rating, factors };
    const clockEl = document.getElementById("tv2-clock");
    const clockText = isPrep
      ? ` ${season.name} ${state.day}일 ${onHoliday(state) ? "쉬는 날" : "준비 중"}`
      : isClosing ? ` ${season.name} ${state.day}일 정산 대기`
      : ` ${season.name} ${state.day}일 ${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}${paused ? " (일시정지)" : ""}`;
    if (clockEl) {
      clockEl.classList.toggle("is-prep", isPrep);
      clockEl.classList.toggle("is-paused", paused);
      if (clockEl.dataset.season !== season.icon) {
        clockEl.dataset.season = season.icon;
        clockEl.replaceChildren(iconEl(season.icon, 1), document.createTextNode(clockText));
      } else if (clockEl.lastChild?.nodeType === 3) {
        if (clockEl.lastChild.nodeValue !== clockText) clockEl.lastChild.nodeValue = clockText;
      }
    }
    const floorBtn = document.getElementById("tv2-floor-btn");
    if (floorBtn) {
      const floorsOpen = availableFloors(state).length > 1;
      floorBtn.hidden = !floorsOpen;
      floorBtn.disabled = Boolean(decoration);
      if (floorsOpen) {
        // 좁은 화면은 "3F"처럼 층수만 (CSS 가 data-short 를 보여 준다) — 긴 이름이 배속 버튼을 덮던 문제
        const label = FLOOR_LABEL[nextFloor(state)];
        if (floorBtn.dataset.label !== label) {
          floorBtn.dataset.label = label;
          floorBtn.dataset.short = label.split(" ")[0];
          floorBtn.setAttribute("aria-label", `${label}(으)로 이동`);
          const span = document.createElement("span");
          span.textContent = label;
          floorBtn.replaceChildren(span);
        }
      }
    }
    const openBtn = document.getElementById("tv2-open-shop-btn");
    if (openBtn) {
      openBtn.hidden = Boolean(state.closure) || onHoliday(state);
      openBtn.disabled = Boolean(decoration);
      // 영업 시작 버튼에 오늘 운영비를 가격으로 붙인다: 누르면 그만큼 빠지고, 마감 때는 더 빠지지 않는다
      const due = isPrep ? openDue() : 0;
      const label = isPrep ? (due > 0 ? `영업 시작 −${fmtG(due)}` : "영업 시작") : isClosing ? "정산 다시 열기" : "영업 종료";
      const labelEl = openBtn.querySelector("span");
      if (labelEl.textContent !== label) labelEl.textContent = label;
      // 모바일은 좁아서 짧은 글자로 (CSS 가 data-short 를 보여 준다, 사용자 제보 12-06 C-1)
      openBtn.dataset.short = isPrep ? (due > 0 ? `오픈 −${fmtG(due)}` : "오픈") : isClosing ? "정산" : "마감";
      openBtn.setAttribute("aria-label", label);
      // 첫 영업 전까지 「영업 시작」을 은은하게 강조 (처음 할 일이 우측 상단 작은 버튼이라 놓치기 쉬웠다)
      openBtn.classList.toggle("is-nudge", isPrep && !(state.meta?.stats?.days > 0) && state.day <= 1);
    }
    renderDayPartPill(isPrep);
    renderOccasionBanner(isPrep);
    renderTopStatus(isPrep);
    renderSpeedPill();
    renderTaskbar();
    if (activeNpc) renderDlgWhy(activeNpc);
    renderHudPortrait();
    renderAchvBadge(); // 게시판 배지와 프로필 점은 늘 같이 맞춘다
    const profDot = document.getElementById("tv2-profile-dot");
    if (profDot) {
      const showDot = newPerkPointCount(state) > 0 || !state.meta?.hints?.profileSeen;
      profDot.hidden = !showDot;
      profDot.classList.toggle("is-new", showDot);
    }
  }

  function renderSpeedPill() {
    const box = document.getElementById("tv2-speed");
    if (!box) return;
    const show = state.dayPhase === "open" && !state.closure;
    box.hidden = !show;
    if (!show) return;
    for (const b of box.querySelectorAll("button")) {
      const on = Number(b.dataset.speed) === userSpeed;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-pressed", String(on));
    }
  }
  document.getElementById("tv2-speed")?.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-speed]");
    if (!b) return;
    userSpeed = Number(b.dataset.speed);
    playChime("tap");
    renderHud();
  });

  /**
   * 대기 작업 칩 (정전·계산·수리·주문·청소).
   * 칩 버튼은 종류별로 한 번만 만들고 숫자·표시만 바꾼다 — 영업 중 숫자가 바뀔 때마다 버튼을 갈아 끼우면
   * 누르는 사이 버튼이 사라져 클릭이 씹혔다 (뮤즈 QA5 중5). 누를 때 대상 좌석을 그 순간 다시 고른다.
   */
  const taskPills = {};
  function taskSnapshot() {
    let dirtyCount = 0, dirtyZoneId = null, repairSeat = null, repairCount = 0, orderSeat = null, orderCount = 0;
    let extendSeat = null, extendCount = 0, extendWait = -1;
    let bestOrderWeight = -Infinity;
    // 매장 말풍선(bubbleList)과 같은 좌석만 센다 — 해금 구역의 실제 좌석 (뮤즈 QA5 하: 칩 2개 vs 말풍선 3개 불일치)
    const seatIds = [];
    for (const z of ZONES) if (state.unlockedZones.includes(z.id)) for (const st of activeZoneSeats(state, z)) seatIds.push([st.id, z.id]);
    for (const [sid, zid] of seatIds) {
      const ss = state.seatStates?.[sid];
      if (!ss) continue;
      if (ss.need !== "repair" && ss.need !== "order" && ss.dirty && !ss.occupantId) {
        if (staffHandlingSeat(state, sid, "clean")) continue;
        dirtyCount += 1;
        if (!dirtyZoneId) dirtyZoneId = zid;
      } else if (ss.need === "extend") {
        // 시간 충전: 가장 오래 기다린 자리부터 (12-13)
        extendCount += 1;
        if (!bossHoldsSeat(state, sid) && (ss.extendWait || 0) > extendWait) { extendWait = ss.extendWait || 0; extendSeat = sid; }
      } else if (ss.need === "repair") {
        repairCount += 1;
        if (!repairSeat && !staffHandlingSeat(state, sid, "repair")) repairSeat = sid;
      } else if (ss.need === "order") {
        orderCount += 1;
        // 주문 칩은 가장 먼저 들어온 주문부터 (사용자 지적 12-06), 알바가 맡은 주문은 건너뛴다
        if (staffHandlingSeat(state, sid, "order") || bossHoldsSeat(state, sid)) continue;
        const w = ss.orderWaitSec || 0;
        if (w > bestOrderWeight) { bestOrderWeight = w; orderSeat = sid; }
      }
    }
    const checkoutCount = !hasAutoCheckout(state) ? (state.counterQueue?.length || 0) : 0;
    const patch = patchPending(state) && state.boss?.task?.kind !== "patchday" ? activePatch(state) : null;
    return { patch, blackout: Boolean(state.blackout), checkoutCount, extendCount, extendSeat, repairCount, repairSeat, orderCount, orderSeat, dirtyCount, dirtyZoneId };
  }
  const TASK_KINDS = [
    // 패치 데이 (12-13): 오픈 준비 중에도 보이는 유일한 칩. 받으면 그 게임 손님이 몰린다, 안 받아도 오전에 저절로 받아진다
    { id: "patch", cls: "is-lavender", ico: "gear", prep: true, label: (t) => `${gameDef(t.patch.game)?.name || "게임"} 패치 받기`, count: (t) => (t.patch ? 1 : 0),
      run: () => { if (assignBossTask(state, { kind: "patchday" }).ok) playChime("tap"); } },
    // 쉬는 날 (12-13): 일요일 오픈 준비 중에만 「오늘은 쉬기」. 쉬는 날엔 칩 대신 큰 그림 카드 창(renderHolidayPanel)
    { id: "holiday", cls: "is-mint", ico: "moon", prep: true, label: () => "오늘은 쉬기", count: () => (canTakeHoliday(state) ? 1 : 0),
      run: () => askHoliday() },
    { id: "blackout", cls: "is-warn", ico: "bolt", label: () => "정전 복구", count: (t) => (t.blackout ? 1 : 0),
      run: () => { if (assignBossTask(state, { kind: "fusebox" }).ok) { renderer.centerOn(600, 62); playChime("tap"); } } },
    { id: "checkout", cls: "is-lavender", ico: "gold", label: (t) => `계산 ${t.checkoutCount}`, count: (t) => t.checkoutCount,
      run: () => { if (assignBossTask(state, { kind: "checkout" }).ok) playChime("tap"); } },
    { id: "extend", cls: "is-lavender", ico: "alarm", label: (t) => `충전 ${t.extendCount}`, count: (t) => (t.extendSeat ? t.extendCount : 0),
      run: (t) => { if (bossTaskOrNotice({ kind: "extend", seatId: t.extendSeat }).ok) playChime("tap"); } },
    { id: "repair", cls: "is-warn", ico: "wrench", label: (t) => `수리 ${t.repairCount}`, count: (t) => (t.repairSeat ? t.repairCount : 0),
      run: (t) => {
        const s = getSeatDef(t.repairSeat);
        if (bossTaskOrNotice({ kind: "repair", seatId: t.repairSeat }).ok) { if (s) renderer.centerOn(s.x, s.y); playChime("tap"); }
      } },
    { id: "order", cls: "is-peach", ico: "bowl", label: (t) => `주문 ${t.orderCount}`, count: (t) => (t.orderSeat ? t.orderCount : 0),
      run: (t) => { const s = getSeatDef(t.orderSeat); if (triggerOrderFlow(t.orderSeat)) { if (s) renderer.centerOn(s.x, s.y); } } },
    { id: "clean", cls: "is-mint", ico: "broom", label: (t) => `청소 ${t.dirtyCount}`, count: (t) => (t.dirtyZoneId ? t.dirtyCount : 0),
      run: (t) => { if (assignZoneClean(state, t.dirtyZoneId).ok) playChime("tap"); } },
  ];
  function renderTaskbar() {
    const bar = document.getElementById("tv2-taskbar");
    if (!bar) return;
    const prep = state.dayPhase === "prep";
    const hol = onHoliday(state);
    renderHolidayPanel();
    if (hol || (prep && !patchPending(state) && !canTakeHoliday(state)) || state.closure || decoration || activeTab || upstairs()) {
      bar.hidden = true;
      return;
    }
    const snap = taskSnapshot();
    let any = false;
    let shown = 0; // 지금 할 일 알약은 우선순위(TASK_KINDS 순서)대로 최대 3개 (화면 정리 4단계, 12-14). 나머지는 가게 말풍선으로 처리
    for (const kind of TASK_KINDS) {
      let pill = taskPills[kind.id];
      if (!pill || pill.parentNode !== bar) {
        pill = document.createElement("button");
        pill.type = "button";
        pill.className = `tv2-task-pill ${kind.cls}`;
        pill.dataset.task = kind.id;
        pill.addEventListener("click", () => {
          const now = taskSnapshot(); // 누른 순간의 대상
          if (kind.count(now) > 0) kind.run(now);
          renderTaskbar();
        });
        taskPills[kind.id] = pill;
        bar.append(pill);
      }
      const n = prep && !kind.prep ? 0 : shown >= 3 ? 0 : kind.count(snap);
      pill.hidden = n <= 0;
      if (n > 0) shown += 1;
      if (n > 0) {
        any = true;
        const text = kind.label(snap);
        if (pill.dataset.label !== text) { pill.dataset.label = text; setIconLabel(pill, kind.ico, text, 1); }
      }
    }
    bar.hidden = !any;
  }

  /** 우측 상단 필: 지금 시간대(누가 오는지) + 이번 주 유행 게임. 누르면 경영 탭 브리핑 */
  let lastPartKey = "";
  function renderDayPartPill(isPrep) {
    const pill = document.getElementById("tv2-peak");
    if (!pill) return;
    const part = dayPartAt(state.minutes);
    const rel = activeRelease(state);
    const hot = gameDef(rel?.game || state.market?.trend?.hot);
    const dist = districtOf(state);
    const weatherId = calendarNow(state).weather;
    const key = `${isPrep}:${part.id}:${hot?.id}:${rel ? 1 : 0}:${dist.id}:${state.day}:${weatherId}`;
    if (key === lastPartKey) return;
    lastPartKey = key;
    const top = crowdWeights(state).sort((a, b) => b[1] - a[1])[0];
    nowGuests = isPrep ? "" : `지금은 ${part.name}${pickJosa(part.name, "이라/라")} ${josa(CROWDS[top[0]].label, "이/가")} 많아요`;
    pill.hidden = false;
    pill.classList.toggle("is-peak", !isPrep && Boolean(part.peak));
    const main = isPrep ? `${dist.name} 오픈 준비` : `${part.name} · ${CROWDS[top[0]].label}`;
    const weather = weatherId && weatherId !== "sunny_day" ? CALENDAR_EVENTS[weatherId]?.title : "";
    const named = calendarAhead(state, 1)[0]?.events.map((e) => e.name).join(" · ") || "";
    const wd = weekdayOf(state.day);
    const sub = [`${wd.short}요일 ${wd.title}`, named, hot ? `${rel ? "신작" : "유행"} ${hot.name} (PC Lv.${hot.minTier})` : "", weather].filter(Boolean).join(" · ");
    pill.replaceChildren(iconEl(isPrep ? "star" : part.peak ? "fire" : part.id === "late" || part.id === "night" ? "moon" : "staff", 1), mk("span", null, main), mk("small", null, sub));
    pill.title = "눌러서 오늘의 브리핑 보기";
  }

  /**
   * 이벤트 예고 배너 (준비 화면 상단, 시간대 필 아래): 오늘 기념일·다가오는 기념일·예고형 방문.
   * 영업 중에는 오늘 진행 중인 것만 짧게 보인다. 누르면 「기념일 · 방문」 시트.
   */
  let lastOccasionKey = "";
  /** 기념일·방문 + 단골 이야기 + 계절 시즌을 한 목록으로 (가까운 순). 계절 시즌은 진행 중(dday 0)·내일 시작(dday 1)만 */
  function longForecast() {
    const list = [...occasionForecast(state), ...storyForecast(state)];
    const ahead = calendarAhead(state, 2);
    for (const d of ahead) {
      for (const ev of d.events) {
        const def = CALENDAR_EVENTS[ev.id];
        if (!def?.theme) continue;
        if (d.offset === 0) list.push({ kind: "season", id: ev.id, title: `계절 시즌 ${ev.name}`, dday: 0, started: d.starts.includes(ev.id), desc: def.desc });
        else if (d.starts.includes(ev.id)) list.push({ kind: "season", id: ev.id, title: `계절 시즌 ${ev.name}`, dday: 1, desc: def.desc });
      }
    }
    // 신작 출시 예고 (축 12, 2일 전부터)
    const fn = finalsNotice(Date.now());
    if (fn) list.push({ kind: "finals", key: "finals", title: `${FINALS.title} 단체 관람 (11월 ${fn.day}일)`, dday: fn.dday });
    const rn = releaseNotice(state);
    if (rn) { const g = gameDef(rn.game); list.push({ kind: "release", key: rn.game, title: `신작 ${g.name} 출시 (PC Lv.${g.minTier})`, dday: rn.dday }); }
    // 서버 공동 목표 (축 14-8): 기간 중엔 진행률 한 줄, 끝난 뒤 보상 기간엔 결과 한 줄 (눌러서 게이지·내 기여)
    if (cloudCoop) list.push({ kind: "coop", key: `${cloudCoop.id}:${cloudCoop.pct}`, dday: 0,
      title: `공동 목표 ${cloudCoop.goal.short} ${cloudCoop.pct}%${cloudCoop.phase === "claim" ? " (끝)" : ""}` });
    // 세금 신고 기간이면 배너 한 줄 (눌러서 열린 시트에서 경영 탭으로)
    const tx = taxSummary(state);
    if (tx.kind === "bill") list.push({ kind: "tax", title: `세금 신고 ${tx.daysLeft}일 남음`, dday: 0, due: tx.due });
    return list.sort((a, b) => a.dday - b.dday);
  }
  // ── 화면 정리 2단계 (docs/ui-refresh-plan.md 5절, 문구는 12-14 사용자 승인 표) ──
  let nowGuests = "";
  let nowAhead = [];
  let nowAheadToday = false;
  let topStatusKey = "";
  /** 위쪽 두 줄: 가게 이름 아래 「상권, 날씨」, 골드 아래 「오늘 ±G」, 둘째 줄 상황 줄과 「지금 가게」 창 */
  function renderTopStatus(isPrep) {
    const weatherId = calendarNow(state).weather;
    const sub = `${districtOf(state).name}, ${CALENDAR_EVENTS[weatherId]?.title || "맑음"}`;
    const L = state.ledger;
    const net = L ? Object.values(L.inc || {}).reduce((a, v) => a + (Number(v) || 0), 0) - Object.values(L.exp || {}).reduce((a, v) => a + (Number(v) || 0), 0) : 0;
    const today = isPrep ? "" : `오늘 ${signedG(net)}`;
    let seats = 0, used = 0, waiting = 0, broken = 0;
    for (const z of ZONES) {
      if (!state.unlockedZones.includes(z.id)) continue;
      for (const st of activeZoneSeats(state, z)) {
        seats += 1;
        const ss = state.seatStates?.[st.id];
        if (!ss) continue;
        if (ss.occupantId) used += 1;
        if (ss.need === "order" || ss.need === "extend") waiting += 1;
        else if (ss.need === "repair") broken += 1;
      }
    }
    if (!hasAutoCheckout(state)) waiting += state.counterQueue?.length || 0;
    const status = isPrep ? `좌석 ${seats}석`
      : [`좌석 ${used}/${seats}`, waiting ? `대기 ${waiting}` : "", broken ? `고장 ${broken}` : ""].filter(Boolean).join(", ");
    const key = `${sub}|${today}|${status}|${nowGuests}|${nowAhead.join("/")}|${nowAheadToday}`;
    if (key === topStatusKey) return;
    topStatusKey = key;
    const subEl = document.getElementById("tv2-shop-sub");
    if (subEl) subEl.textContent = sub;
    const todayEl = document.getElementById("tv2-today");
    if (todayEl) { todayEl.textContent = today; todayEl.classList.toggle("is-loss", net < 0); }
    const statusText = document.getElementById("tv2-status-text");
    if (statusText) statusText.textContent = status;
    const dot = document.getElementById("tv2-status-dot");
    if (dot) dot.hidden = !nowAheadToday;
    const extra = document.getElementById("tv2-now-extra");
    if (!extra) return;
    extra.replaceChildren();
    if (nowGuests) extra.append(mk("p", "tv2-now-line", nowGuests));
    if (nowAhead.length) extra.append(mk("small", "tv2-now-head", "다가오는 일"));
    nowAhead.forEach((t) => {
      const b = mk("button", "tv2-now-line is-link", t);
      b.type = "button";
      b.addEventListener("click", (e) => { e.stopPropagation(); openSheet(state.scenario ? "stats" : "occasions"); playChime("tap"); });
      extra.append(b);
    });
  }
  function toggleNowPanel(open) {
    const box = document.getElementById("tv2-quests");
    if (!box) return;
    const willOpen = open ?? box.classList.contains("is-collapsed");
    if (willOpen) {
      // 상황 줄 바로 아래에 붙이고(데스크톱은 누른 줄과 같은 왼쪽 끝에서, 화면 밖으로는 안 나가게), 독 위에서 끝난다 (12-14 디자인 점검)
      const tb = document.querySelector(".tv2-topbar")?.getBoundingClientRect();
      const trig = document.getElementById("tv2-status")?.getBoundingClientRect();
      const top = Math.round((tb?.height ? tb.bottom : 64) + 6);
      box.style.top = `${top}px`;
      if (trig?.width && innerWidth > 768) {
        const w = Math.min(320, innerWidth - 20);
        box.style.left = `${Math.round(Math.max(10, Math.min(trig.left, innerWidth - w - 10)))}px`;
      } else box.style.left = "";
      const dock = document.querySelector(".tv2-dock")?.getBoundingClientRect();
      const bottom = dock?.height ? dock.top - 10 : innerHeight - 16;
      box.style.maxHeight = `${Math.max(160, Math.round(bottom - top))}px`;
    }
    box.classList.toggle("is-collapsed", !willOpen);
    // 열려 있는 동안 작업 알약과 이벤트 카드가 창 위를 덮지 않게 잠깐 숨긴다
    document.getElementById("tycoon-v2-root")?.classList.toggle("is-now-open", willOpen);
    document.getElementById("tv2-status")?.setAttribute("aria-expanded", String(willOpen));
    renderQuests();
    syncQuestBottom();
  }

  function renderOccasionBanner(isPrep) {
    const el = document.getElementById("tv2-occasion");
    if (!el) return;
    if (state.scenario) {
      // 시나리오 판에서는 배너 자리에 진행 한 줄 (눌러서 경영 탭 시나리오 카드)
      const def = scenarioDef(state.scenario.id);
      const key = `scn:${scenarioProgressText(state)}:${state.scenario.status}`;
      if (key === lastOccasionKey) return;
      lastOccasionKey = key;
      el.hidden = false;
      nowAhead = [`${def.name}, ${scenarioProgressText(state)}`];
      nowAheadToday = false;
      el.replaceChildren(iconEl("quest", 1), mk("b", null, `${def.name} 시나리오`), mk("span", null, scenarioProgressText(state)));
      el.classList.remove("is-today");
      el.title = "눌러서 시나리오 보기";
      return;
    }
    // 배너에는 눈여겨볼 것만: 진행 중인 계절 시즌은 시작일에만, 단골 이야기는 오늘 볼 장면이 남았을 때만
    const ny = newYearBanner(state, Date.now()) || kdayBanner(state);
    if (ny) {
      // 제야·새해 첫 주: 예고 배너 자리를 한 줄로 쓴다 (자정 직전에는 카운트다운)
      const nyKey = `ny:${ny.kind}:${ny.strong}:${ny.text}`;
      if (nyKey === lastOccasionKey) return;
      lastOccasionKey = nyKey;
      el.hidden = false;
      nowAhead = [`${ny.strong} ${ny.text}`];
      nowAheadToday = true;
      el.replaceChildren(iconEl(ny.kind === "week" ? "party" : ny.kind === "countdown" ? "alarm" : ny.kind === "dongji" ? "bowl" : ny.kind === "seol" ? "party" : ny.kind === "national" ? "star" : ny.kind === "finals" ? "joystick" : "moon", 1), mk("b", null, ny.strong), mk("span", null, ny.text));
      el.classList.toggle("is-today", ny.kind === "countdown");
      el.title = "눌러서 행사 보기";
      return;
    }
    // 날짜 이벤트 배너가 없을 때만 예고 목록을 만든다 (이벤트 기간에는 이 함수가 1초에 4번 불린다)
    const list = longForecast().filter((f) => (isPrep || f.dday === 0)
      && (f.kind !== "season" || f.dday === 1 || f.started) && (f.kind !== "story" || f.dday > 0 || f.pending));
    const key = `${isPrep}:${state.day}:${list.map((f) => `${f.kind}${f.key || f.id || ""}${f.dday}${f.sale || ""}${f.scene || ""}`).join("|")}`;
    if (key === lastOccasionKey) return;
    lastOccasionKey = key;
    el.hidden = !list.length;
    // 「지금 가게」 창의 다가오는 일: 칩처럼 점(·)으로 잇지 않고 쉼표로 (12-14 승인 문구)
    nowAhead = list.slice(0, 4).map((f) => `${f.kind === "buff" ? `${f.left}일 남음` : f.dday === 0 ? "오늘" : `D-${f.dday}`} ${String(f.title).replace(/\s*·\s*/g, ", ")}`);
    nowAheadToday = list.some((f) => f.dday === 0 && f.kind !== "buff");
    if (!list.length) return;
    const top = list.find((f) => f.kind !== "buff") || list[0];
    const when = top.kind === "buff" ? `${top.left}일 남음` : top.dday === 0 ? "오늘" : `D-${top.dday}`;
    const more = list.length > 1 ? ` 외 ${list.length - 1}` : "";
    el.replaceChildren(iconEl(top.kind === "visit" ? "star" : top.kind === "story" ? "chat" : top.kind === "season" ? "spring" : top.kind === "tax" ? "stats" : top.kind === "coop" ? "party" : top.kind === "release" || top.kind === "finals" ? "joystick" : "party", 1), mk("b", null, when), mk("span", null, `${top.title}${more}`));
    el.classList.toggle("is-today", top.dday === 0 && top.kind !== "buff");
    el.title = "눌러서 기념일과 방문 예고 보기";
  }

  /** 「기념일 · 방문」 시트: 예고 카드(보상·체크리스트·기념 세일 선택) + 가게 연표 */
  function renderOccasionSheet(title, body) {
    title.textContent = "기념일과 방문 예고";
    const list = longForecast();
    const wrap = mk("div", "tv2-occ-list");
    for (const f of list) {
      const card = mk("div", "tv2-item-card tv2-occ-card" + (f.dday === 0 ? " is-today" : ""));
      const when = f.kind === "buff" ? `${f.left}일 남음` : f.dday === 0 ? "오늘" : `D-${f.dday}`;
      const head = mk("div", "tv2-item-head");
      head.append(mk("span", null, f.title), mk("span", "tv2-tag", when));
      card.append(head);
      if (f.kind === "anniv") {
        const def = anniversaryDef(f.key);
        const row = mk("div", "tv2-stat-row");
        row.innerHTML = statChip(`인기도 +${def.hearts}`, "is-up", "heart") + statChip("기념 액자 1개", "", "hammer") + statChip(`당일 단골 방문 ${OCCASIONS.regularMult}배`, "", "staff");
        card.append(row);
        if (f.dday === 0) {
          card.append(mk("p", "tv2-pl-note", "기념 액자는 꾸미기 → 가구에서 무료로 놓을 수 있어요."));
          if (f.sale == null) {
            const act = mk("div", "tv2-occ-actions");
            const pick = (on) => () => {
              if (!chooseAnnivSale(state, on).ok) return;
              playChime(on ? "coin" : "tap");
              spawnToast(on ? "기념 세일을 열었어요. 오늘 하루 요금 −20%, 손님 +25%예요" : "오늘은 평소대로 영업해요", "party");
              persistLocalSave(state); lastOccasionKey = ""; renderHud(); renderSheet();
            };
            act.append(
              mkBtn(`기념 세일 열기 (요금 −${Math.round((1 - OCCASIONS.sale.feeMult) * 100)}%, 손님 +${Math.round((OCCASIONS.sale.spawnMult - 1) * 100)}%)`, "is-mint", pick(true)),
              mkBtn("평소대로", "", pick(false)),
            );
            card.append(mk("p", "tv2-pl-note", "기념 세일은 오늘 한 번만 고를 수 있어요. 고르지 않으면 평소대로예요."), act);
          } else {
            card.append(mk("p", "tv2-pl-note", f.sale === "on" ? "기념 세일 중이에요. 오늘 하루 요금 −20%, 손님 +25%" : "오늘은 평소 요금으로 영업해요."));
          }
        } else {
          card.append(mk("p", "tv2-pl-note", "당일이 되면 자동으로 열려요. 준비할 것은 없어요."));
        }
      } else if (f.kind === "visit") {
        const checks = visitChecklist(state, { decor: computeDecorScore(state) });
        const done = checks.filter((c) => c.ok).length;
        const V = OCCASIONS.visit;
        const ul = mk("ul", "tv2-occ-checks");
        for (const c of checks) {
          const li = mk("li", c.ok ? "is-ok" : "");
          li.append(mk("i", "tv2-occ-mark", c.ok ? "완료" : "준비"), mk("span", null, c.label), mk("small", null, c.value));
          ul.append(li);
        }
        const row = mk("div", "tv2-stat-row");
        row.innerHTML = statChip(`지금 준비 ${done}/3`, done === 3 ? "is-up" : "", "quest") + statChip(`방송 뒤 ${V.buffDays}일 손님 +${Math.round(V.buff[done] * 100)}%`, "is-up", "staff");
        card.append(ul, row, mk("p", "tv2-pl-note", `${f.name}님이 ${f.dday === 0 ? "오늘 오후" : `${f.dday}일 뒤`}에 와서 방송해요. 준비한 만큼 인기도와 손님이 늘어요. 세 가지를 다 채우면 단골이 돼요.`));
      } else if (f.kind === "story") {
        const who = townCharacter(f.townId);
        const row = mk("div", "tv2-stat-row");
        row.innerHTML = statChip(`${f.scene}/${f.total} 장면`, "", "chat") + statChip(`완결 인기도 +${STORY.hearts}`, "is-up", "heart") + statChip("특별 단골 등록", "", "star");
        card.append(row, mk("p", "tv2-pl-note", f.dday > 0 ? `${f.intro} 내일부터 ${who?.name || "단골"}님이 찾아와요.`
          : f.pending ? `오늘 ${who?.name || "단골"}님이 오면 눌러서 이야기를 들어 보세요. 못 봐도 다음 날 이어져요.`
            : "오늘 장면은 봤어요. 다음 장면은 내일 이어져요."));
      } else if (f.kind === "coop" && cloudCoop) {
        const v = cloudCoop;
        const bar = mk("div", "tv2-progress tv2-coop-bar");
        const fill = mk("i");
        fill.style.width = `${v.pct}%`;
        bar.append(fill);
        const row = mk("div", "tv2-stat-row");
        row.innerHTML = v.goal.stages.map((s) => statChip(`${s.pct}%면 인기도 +${s.hearts}${s.title ? `, 칭호 「${s.title}」` : ""}`, v.reached >= s.pct ? "is-up" : "", v.reached >= s.pct ? "check" : "heart")).join("");
        const recipe = RECIPES.find((r) => r.id === v.goal.recipeId);
        const left = coopDaysLeft(v.goal);
        card.append(
          mk("p", "tv2-pl-note", `서버의 모든 사장님이 함께 ${v.goal.title.replace(/ 다 같이 굽기$/, "")}를 채워요. 지금 ${v.total.toLocaleString("ko-KR")} / ${v.target.toLocaleString("ko-KR")}개.`),
          bar, row,
          mk("p", "tv2-pl-note", `내가 보탠 것: ${v.mine.toLocaleString("ko-KR")}개. 기여하지 않아도 구간 보상은 모두가 받아요. 못 채워도 손해는 없어요.`),
          mk("p", "tv2-pl-note", v.phase === "active"
            ? `${recipe ? `매점에서 「${recipe.name.replace(/ \(.*\)$/, "")}」를 무료로 열고 팔면 보태져요. ` : ""}${left > 0 ? `${left}일 남았어요.` : ""}`
            : "기간이 끝났어요. 달성한 구간 보상은 들어오면 자동으로 받아요."),
        );
      } else if (f.kind === "tax") {
        const go = mk("button", "tv2-btn is-pink", `경영 탭에서 신고하기 (낼 세금 ${fmtG(f.due)})`);
        go.type = "button";
        go.addEventListener("click", () => { activeTab = null; openSheet("stats"); });
        card.append(mk("p", "tv2-pl-note", "직접 신고하면 공제를 챙길 수 있어요. 그냥 두면 기한 날 마감 때 자동으로 신고돼요."), go);
      } else if (f.kind === "season") {
        const def = CALENDAR_EVENTS[f.id];
        const row = mk("div", "tv2-stat-row");
        row.append(...fxChips(def?.fx));
        const menu = RECIPES.find((r) => r.limited?.event === f.id);
        card.append(row, mk("p", "tv2-pl-note", `${f.desc}${menu ? ` 한정 메뉴: ${menu.name.replace(/ \(.*\)$/, "")}.` : ""}${f.dday > 0 ? " 내일부터 시작해요." : ""}`));
      } else {
        card.append(mk("p", "tv2-pl-note", "지난 방송을 보고 찾아오는 손님이 늘었어요."));
      }
      wrap.append(card);
    }
    const nyCard = renderNewYearCard() || renderKdayCard();
    if (nyCard) wrap.prepend(nyCard);
    if (!list.length && !nyCard) wrap.append(mk("p", "tv2-pl-note", "지금 예고된 기념일이나 방문이 없어요. 기념일은 3일 전부터 여기에 예고돼요."));
    const tHead = mk("h3", "tv2-section-title", "가게 연표");
    const tl = mk("ol", "tv2-occ-timeline");
    const rows = occasionTimeline(state);
    for (const e of rows) {
      const li = mk("li");
      li.append(mk("b", null, `${e.d}일차`), mk("span", null, e.t));
      if (e.notes?.length) {
        const notes = mk("ul", "tv2-occ-notes");
        for (const n of e.notes) notes.append(mk("li", null, n));
        li.append(notes);
      }
      tl.append(li);
    }
    if (!rows.length) tl.append(mk("li", null, "아직 기록이 없어요. 기념일과 방문이 여기에 날짜와 함께 남아요."));
    // 단골 이야기 책장: 완결한 편은 금테(특별 단골), 아직 안 열린 편은 ???
    const sHead = mk("h3", "tv2-section-title", "단골 이야기");
    const shelf = mk("div", "tv2-story-shelf");
    for (const it of storyShelf(state)) {
      const who = townCharacter(it.townId);
      const card = mk("div", "tv2-story-card" + (it.status === "done" ? " is-gold" : it.status === "locked" ? " is-locked" : ""));
      card.append(mk("b", null, it.title));
      if (it.status === "done") card.append(mk("span", "tv2-tag", `특별 단골 「${it.endTitle}」`), mk("p", null, it.text), mk("small", null, `${who?.name || ""}, ${it.day}일차에 완결`));
      else if (it.status === "active") card.append(mk("span", "tv2-tag", `진행 중 ${it.scene}/${it.total}`), mk("p", null, `${who?.name || "단골"}님의 이야기가 이어지고 있어요.`));
      else card.append(mk("p", null, "아직 열리지 않은 이야기예요."));
      shelf.append(card);
    }
    body.append(wrap, sHead, shelf, tHead, tl);
  }

  /** 한국 특화 날짜 이벤트 카드 (동지 등). 평소엔 null */
  /** 그해 결승 두 팀 이름 (한국 팀은 프로 리그 이름, 플레이어가 바꾼 이름 우선) */
  function finalsNames(match) {
    return finalsTeams(match, (LEAGUE_TEAMS[LEAGUE_TEAMS.length - 1] || []).map((t) => leagueTeamName(state, t.id)));
  }

  /** 결승 관람 시작 · 결과 알림 */
  function showFinalsCard(ev) {
    const t = finalsNames(ev.match);
    if (ev.kind === "finals-start") {
      showLegendTitle({
        kicker: FINALS.title, title: `${t.home} vs ${t.away}`,
        lines: ev.hearts ? [`한국 팀이 결승에 올랐어요. 손님들이 다 같이 응원해요`, `인기도 +${ev.hearts}`] : ["손님들이 모여서 결승을 봐요"],
        chime: "fanfare", theme: "finals", icon: "joystick",
      });
    } else {
      showLegendTitle({
        kicker: `${FINALS.title} 결과`, title: `${t.winner} 우승`,
        lines: ev.hearts ? ["가게가 떠나가라 환호했어요", `인기도 +${ev.hearts}`] : ev.match.korea ? ["아쉽게 졌어요. 내년에 또 봐요"] : ["좋은 경기였어요"],
        chime: ev.hearts ? "win" : "heart", theme: "finals", icon: "crown",
      });
    }
  }

  /** 협곡 결승 카드: 대진 + 오늘 효과 (버튼 없음) */
  function renderFinalsCard() {
    const k = state.kdays;
    const m = finalsMatch(k.finals?.year || new Date().getFullYear());
    const t = finalsNames(m);
    const arena = isRankZoneActive(state, "esports_arena");
    const card = mk("div", "tv2-item-card tv2-occ-card is-today");
    const head = mk("div", "tv2-item-head");
    head.append(mk("span", null, FINALS.title), mk("span", "tv2-tag", k.until));
    const row = mk("div", "tv2-stat-row");
    const vs = `${t.home} vs ${t.away}`.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`); // 팀 이름은 플레이어가 바꿀 수 있다
    row.innerHTML = statChip(vs, m.korea ? "is-up" : "", "joystick")
      + (arena ? statChip(`응원 매대 ${FINALS.arenaStall}배`, "is-up", "drumstick") : statChip(`손님 +${Math.round((FINALS.spawnNoArena - 1) * 100)}%`, "is-up", "heart"));
    const [h0, h1] = FINALS.watchHours;
    const note = arena
      ? `저녁 ${h0}~${h1}시에 아레나 관람석이 꽉 차요. 응원 치킨과 에이드도 오늘 팔 수 있어요.`
      : `입구에 큰 스크린을 달았어요. 저녁 ${h0}~${h1}시에 다 같이 봐요. 응원 치킨과 에이드도 오늘 팔 수 있어요.`;
    const result = k.finals?.done ? ` 결과: ${t.winner} 우승.` : "";
    card.append(head, row, mk("p", "tv2-pl-note", note + result));
    return card;
  }

  function renderKdayCard() {
    const k = state.kdays;
    if (k?.active === "finals") return renderFinalsCard();
    if (k?.active === "seol") return renderSeolCard();
    if (k?.active === "daeboreum") return renderBoreumCard();
    if (NATIONAL[k?.active]) {
      // 국경일: 기념 안내만 (효과·버튼 없음)
      const nc = mk("div", "tv2-item-card tv2-occ-card is-today");
      const nh = mk("div", "tv2-item-head");
      nh.append(mk("span", null, NATIONAL[k.active].title), mk("span", "tv2-tag", k.until));
      nc.append(nh, mk("p", "tv2-pl-note", "가게 입구에 태극기를 달았어요. 손 태극기는 꾸미기 → 드레스룸에서 달 수 있어요."));
      return nc;
    }
    if (k?.active !== "dongji") return null;
    const D = KDAYS.dongji;
    const card = mk("div", "tv2-item-card tv2-occ-card is-today");
    const head = mk("div", "tv2-item-head");
    head.append(mk("span", null, "동지 팥죽"), mk("span", "tv2-tag", k.until));
    const row = mk("div", "tv2-stat-row");
    const pct = Math.round(dongjiWard(state) * 100);
    row.innerHTML = statChip(`오늘 팥죽 ${dongjiBowls(state)}그릇`, "", "bowl") + statChip(`PC 고장 -${pct}%`, pct ? "is-up" : "", "wrench");
    card.append(head, row, mk("p", "tv2-pl-note", `팥죽 1그릇마다 그날 PC 고장 확률이 ${Math.round(D.wardPerBowl * 100)}%씩 줄어요. 하루에 ${Math.round(D.wardMax * 100)}%까지 줄일 수 있고, 매점에서 바로 팔면 돼요.`));
    return card;
  }

  /** 호두 깨지는 짧은 "딱" 소리 (합성) */
  function playCrack() {
    if (!sfxOn || navigator.userActivation?.hasBeenActive === false) return;
    try {
      if (!ensureAudio()) { audioCtx?.resume().catch(() => {}); return; }
      const t0 = audioCtx.currentTime + 0.02;
      for (const [dt, f, vol] of [[0, 1900, 0.22], [0.012, 900, 0.16], [0.09, 1400, 0.08]]) {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = "square";
        osc.frequency.setValueAtTime(f, t0 + dt);
        osc.frequency.exponentialRampToValueAtTime(f * 0.35, t0 + dt + 0.05);
        g.gain.setValueAtTime(vol, t0 + dt);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.07);
        osc.connect(g);
        g.connect(sfxOut());
        osc.start(t0 + dt);
        osc.stop(t0 + dt + 0.09);
      }
    } catch { /* 소리 없이 진행 */ }
  }

  /** 정월대보름 카드: 부럼 깨기(1번) + 오곡밥 안내 */
  function renderBoreumCard() {
    const k = state.kdays;
    const pct = Math.round(BOREUM.crackWard * 100);
    const card = mk("div", "tv2-item-card tv2-occ-card is-today");
    const head = mk("div", "tv2-item-head");
    head.append(mk("span", null, "정월대보름"), mk("span", "tv2-tag", k.until));
    const row = mk("div", "tv2-stat-row");
    row.innerHTML = statChip("오곡밥 판매", "", "bowl") + statChip(`PC 고장 -${k.boreum.cracked ? pct : 0}%`, k.boreum.cracked ? "is-up" : "", "wrench");
    card.append(head, row, mk("p", "tv2-pl-note", BOREUM.desc));
    const actions = mk("div", "tv2-occ-actions");
    if (crackDue(state)) {
      actions.append(mkBtn("부럼 깨기", "tv2-btn", () => {
        const r = crackBureom(state);
        if (!r.ok) return;
        playCrack();
        spawnToast(`딱! 올 한 해 무탈하게. PC 고장 -${pct}%`, "heart");
        flushEvents(); persistLocalSave(state); lastOccasionKey = ""; renderHud(); renderSheet();
      }), mk("small", null, `한 번 깨면 인기도 +${BOREUM.crackHearts}, 오늘 PC 고장이 ${pct}% 줄어요.`));
    } else actions.append(mk("small", null, "부럼을 깼어요. 올 한 해 탈 없이 지내요."));
    card.append(actions);
    return card;
  }

  /** 설 연휴 카드: 효과 요약 + 세뱃돈(선택, 연휴 중 1번) */
  function renderSeolCard() {
    const k = state.kdays;
    const card = mk("div", "tv2-item-card tv2-occ-card is-today");
    const head = mk("div", "tv2-item-head");
    head.append(mk("span", null, k.seol.main ? "설날" : "설 연휴"), mk("span", "tv2-tag", k.until));
    const row = mk("div", "tv2-stat-row");
    row.innerHTML = statChip(`손님 +${Math.round((SEOL.spawnMult - 1) * 100)}%`, "is-up", "heart") + statChip("떡국 판매", "", "bowl")
      + (k.seol.main ? statChip("가족 손님", "is-up", "star") : "");
    const notes = [SEOL.desc, "설빔 저고리는 꾸미기 → 드레스룸에서 입을 수 있어요."];
    if (k.seol.deokdam) notes.push(`덕담: ${k.seol.deokdam}`);
    card.append(head, row, mk("p", "tv2-pl-note", notes.join(" ")));
    const staff = sebaeStaff(state);
    const actions = mk("div", "tv2-occ-actions");
    if (k.seol.sebae) actions.append(mk("small", null, "올해 세뱃돈을 줬어요. 알바들이 기운을 차렸어요."));
    else if (!staff.length) actions.append(mk("small", null, "알바를 고용하면 세뱃돈을 줄 수 있어요."));
    else if (sebaeDue(state)) {
      const cost = staff.length * SEOL.sebaePerStaff;
      const btn = mkBtn(`알바 ${staff.length}명에게 세뱃돈 (${cost}G)`, "tv2-btn", () => {
        const r = giveSebae(state);
        if (!r.ok) { spawnToast(r.reason === "gold" ? "골드가 모자라요" : "지금은 줄 수 없어요", "warn"); return; }
        playChime("heart");
        spawnToast(`세뱃돈 ${r.cost}G를 나눠 줬어요. 알바 ${r.count}명 피로가 싹 풀렸어요`, "heart");
        persistLocalSave(state); renderHud(); renderSheet();
      });
      btn.disabled = (state.gold || 0) < cost;
      actions.append(btn, mk("small", null, "받은 알바는 피로가 싹 풀리고 오늘은 결근도 안 해요."));
    }
    card.append(actions);
    return card;
  }

  /** 제야·새해 첫 주 카드 (「기념일 · 방문 예고」 맨 위). 평소엔 null */
  function renderNewYearCard() {
    const n = state.newYear;
    if (!n || (!n.eve && !n.week)) return null;
    const card = mk("div", "tv2-item-card tv2-occ-card is-today");
    const head = mk("div", "tv2-item-head");
    const row = mk("div", "tv2-stat-row");
    if (!n.week) {
      head.append(mk("span", null, "제야의 종"), mk("span", "tv2-tag", "오늘 밤"));
      row.innerHTML = statChip(n.bell ? "종소리를 들었어요" : `인기도 +${NEWYEAR.bellHearts}`, "is-up", "heart") + statChip(`${NEWYEAR.bellCount}번 타종`, "", "alarm");
      card.append(head, row, mk("p", "tv2-pl-note", n.bell ? "새해 첫 손님을 기다리고 있어요. 내일부터 일주일은 새해 첫 주 행사가 열려요."
        : "자정을 넘겨 영업하면 손님들과 같이 종소리를 들어요. 심야 영업을 안 하면 마감할 때 울려요. 새해 첫 주 선물은 그대로 받아요."));
      return card;
    }
    const sheepYear = zodiacOf(n.year) === "양";
    head.append(mk("span", null, `${n.year} ${zodiacOf(n.year)}의 해, 새해 첫 주`), mk("span", "tv2-tag", "1월 7일까지"));
    row.innerHTML = statChip("떡국 한정 판매", "", "bowl") + statChip("복주머니와 양털 모자 선물", "is-up", "gift")
      + (sheepYear ? statChip(`양 손님 하루 1번, 인기도 +${NEWYEAR.sheepHearts}`, "is-up", "heart") : "");
    card.append(head, row);
    const notes = [];
    if (n.firstGuest) notes.push(`${n.year}년 첫 손님은 ${n.firstGuest}님이었어요.`);
    notes.push("복주머니와 양털 모자는 꾸미기 → 드레스룸에서 달 수 있어요.");
    card.append(mk("p", "tv2-pl-note", notes.join(" ")));
    // 새해 소원 한 줄 (안 써도 손해 없음)
    const form = mk("div", "tv2-occ-actions tv2-ny-wish");
    const input = document.createElement("input");
    input.type = "text";
    input.maxLength = NEWYEAR.wishMax;
    input.value = n.wish || "";
    input.placeholder = "새해 소원 한 줄";
    input.setAttribute("aria-label", "새해 소원");
    const save = mkBtn(n.wish ? "소원 고치기" : "소원 남기기", "tv2-btn", () => {
      const r = makeNewYearWish(state, input.value);
      if (!r.ok) { spawnToast("소원을 한 줄 적어 주세요", "chat"); return; }
      playChime("heart");
      spawnToast(r.first ? "새해 소원을 가게 연표에 남겼어요" : "새해 소원을 고쳤어요", "heart");
      persistLocalSave(state); renderSheet();
    });
    form.append(input, save);
    card.append(form);
    return card;
  }

  /** 제야의 종 소리: 낮고 맑은 종을 times 번 (기존 효과음 음소거를 따른다). 배음을 겹치고 길게 울린다 */
  function playBell(times, gap = 1.5) {
    if (!sfxOn || navigator.userActivation?.hasBeenActive === false) return;
    try {
      if (!ensureAudio()) { audioCtx?.resume().catch(() => {}); return; }
      const t0 = audioCtx.currentTime + 0.05;
      const partials = [[1, 0.2], [1.005, 0.1], [2, 0.11], [2.76, 0.07], [4.07, 0.04], [5.4, 0.02]];
      for (let i = 0; i < times; i++) {
        const t = t0 + i * gap;
        for (const [mult, vol] of partials) {
          const osc = audioCtx.createOscillator();
          const g = audioCtx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(110 * mult, t);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
          g.gain.exponentialRampToValueAtTime(0.0001, t + (mult > 2.5 ? 1.4 : 3.4));
          osc.connect(g);
          g.connect(sfxOut());
          osc.start(t);
          osc.stop(t + 3.5);
        }
      }
    } catch {}
  }

  /** 타종 연출: 화면 가운데 새해 숫자 + 33번 타종 자막(숫자가 빠르게 올라간다) + 종소리 + 손님 새해 인사 */
  function showBell(ev) {
    const layer = document.getElementById("tv2-fx-layer");
    if (!layer) return;
    layer.querySelector(".tv2-bell")?.remove();
    const strikes = ev.short ? 2 : 5;
    const ms = strikes * 1500 + 1500;
    const el = mk("div", "tv2-bell");
    el.setAttribute("role", "status");
    const count = mk("b", null, "1");
    const sub = mk("span", null, "");
    sub.append("제야의 종 · ", count, ` / ${ev.count}번 타종`);
    el.append(mk("small", null, "새해 복 많이 받으세요"), mk("strong", null, String(ev.year)), sub);
    if (ev.hearts) el.append(mk("em", null, `인기도 +${ev.hearts}`));
    el.style.setProperty("--bell-ms", `${ms}ms`);
    el.addEventListener("click", () => el.remove());
    layer.append(el);
    playBell(strikes);
    const started = performance.now();
    const tick = () => {
      if (!el.isConnected) return;
      const k = Math.min(1, (performance.now() - started) / (ms - 1500));
      count.textContent = String(Math.max(1, Math.round(k * ev.count)));
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    setTimeout(() => { if (el.isConnected) playChime("fanfare"); }, ms - 1400);
    setTimeout(() => el.remove(), ms);
    // 손님들의 새해 인사: 알림 한 줄씩
    const start = Math.floor(Math.random() * NEWYEAR_GREETINGS.length);
    for (let i = 0; i < (ev.short ? 1 : 3); i++) {
      setTimeout(() => spawnToast(`새해 인사 · ${NEWYEAR_GREETINGS[(start + i) % NEWYEAR_GREETINGS.length]}`, "heart"), ms * 0.45 + i * 1600);
    }
  }

  // 사과 선물 (tycoon-sorry-gift.mjs): 서버 저장을 받아 와서 가게가 바뀔 수 있으니 서버 확인이 끝난 뒤(늦어도 8초 뒤)에 준다
  let sorryGiftReadyAt = NO_CLOUD ? 0 : performance.now() + 8000;
  function sorryGiftTick(nowMs, wall) {
    // 유튜브 플레이어블: 서버 오류를 겪은 적 없는 유저라 사과 선물을 주지 않는다
    if (PLAYABLES || sorryGiftReadyAt < 0 || nowMs < sorryGiftReadyAt || rootEl?.classList.contains("is-pregame")) return;
    const got = claimSorryGift(state, wall);
    if (!got.length) { sorryGiftReadyAt = -1; return; }
    sorryGiftReadyAt = -1;
    persistLocalSave(state);
    showLegendTitle({ kicker: "알려 드려요", title: "기다려 주셔서 고마워요", lines: ["몇 시간 동안 서버 오류가 있었어요", "사과의 뜻으로 사과 모자와 사과탕후루 옷을 드려요", "꾸미기에서 입을 수 있어요"], chime: "heart", gift: true, theme: "anniv", icon: "gift" });
  }
  let nyTickAt = 0;
  let nyBellUntil = 0; // 타종 연출이 끝나는 시각 (performance.now 기준)
  let nySawEve = false; // 이 화면을 연 채로 12/31 저녁을 지나고 있는지 (실제 0시 타종용)
  /** 실제 달력 행사: 단계 갱신 · 실제 0시 타종 · 쌓인 연출 재생 (일시정지·시트가 열려 있어도 돈다) */
  function newYearTick(nowMs) {
    if (nowMs - nyTickAt < 250) return;
    nyTickAt = nowMs;
    const wall = Date.now();
    sorryGiftTick(nowMs, wall);
    const n = syncNewYear(state, wall);
    if (syncKdays(state, wall).active) renderOccasionBanner(state.dayPhase !== "open"); // 팥죽 그릇 수에 따라 배너 숫자 갱신
    const kevs = drainKdays(state);
    for (const ev of kevs) {
      if (ev.kind === "national-gift") showLegendTitle({ kicker: ev.title, title: "태극기를 달았어요", lines: ["손 태극기를 받았어요"], chime: "heart", gift: true, theme: "national", flag: true });
      else if (ev.kind === "finals-start" || ev.kind === "finals-result") showFinalsCard(ev);
      else if (ev.kind === "seol-gift" && ev.parts.length) showLegendTitle({ kicker: `${ev.year} 설`, title: "설 선물", lines: ["설빔 저고리를 받았어요", "연휴 동안 떡국을 팔 수 있어요"], chime: "fanfare", gift: true, theme: "seol", icon: "party" });
    }
    if (kevs.length) { flushEvents(); persistLocalSave(state); lastOccasionKey = ""; renderHud(); if (activeTab === "occasions") renderSheet(); }
    if (!n.eve && !n.week && !n.queue.length) return;
    if (n.eve && !n.week) nySawEve = true;
    else if (nySawEve && n.week && !n.realRung) { nySawEve = false; newYearBell(state, wall, { real: true }); }
    const evs = drainNewYear(state);
    for (const ev of evs) {
      if (ev.kind === "bell") { showBell(ev); nyBellUntil = nowMs + (ev.short ? 2 : 5) * 1500 + 1700; }
      else if (ev.kind === "gift" && ev.parts.length) {
        // 타종 연출과 겹치면 종이 끝난 뒤에 보여 준다
        const card = { kicker: `${ev.year} ${zodiacOf(ev.year)}의 해`, title: "새해 선물", lines: ["복주머니와 양털 모자를 받았어요", "새해 첫 주에는 떡국을 팔 수 있어요"], chime: "fanfare", gift: true, theme: "newyear", icon: "moon" };
        const wait = Math.max(0, nyBellUntil - nowMs, evs.some((e) => e.kind === "bell") ? 9200 : 0);
        if (wait) setTimeout(() => showLegendTitle(card), wait); else showLegendTitle(card);
      }
    }
    if (evs.length) { flushEvents(); persistLocalSave(state); lastOccasionKey = ""; renderHud(); if (activeTab === "occasions") renderSheet(); }
    else if (n.eve) renderOccasionBanner(state.dayPhase !== "open"); // 카운트다운 숫자 갱신
  }

  /** 하루를 넘긴 뒤: 기념일 시작 축하 카드 · 방문 결과 · 방문 예고 알림 */
  function announceOccasions(oc) {
    if (!oc) return;
    for (const st of oc.started || []) {
      showLegendTitle({ kicker: "가게 기념일", title: st.title, lines: [`인기도 +${st.hearts}`, "기념 액자를 받았어요", "오늘은 단골이 더 자주 와요"], chime: "fanfare", gift: true, theme: "anniv", icon: "party" });
    }
    for (const en of oc.ended || []) {
      if (en.kind === "visit") {
        showLegendTitle({
          kicker: `${en.role} 방문 결과`, title: `준비 ${en.score}/3`,
          lines: [`인기도 +${en.hearts}`, `${en.buffDays}일 동안 손님 +${en.buffPct}%`, ...(en.joined ? [`${en.name}님이 단골이 됐어요`] : [])], chime: "fanfare", theme: "visit", icon: "star",
        });
      } else if (en.kind === "anniv" && en.notes?.length) {
        spawnToast(`방명록 · ${en.notes[0]}`, "heart");
      }
    }
    for (const st of oc.stories || []) {
      const who = townCharacter(st.townId);
      spawnToast(`내일부터 단골 이야기 「${st.title}」 · ${who?.name || "단골"}님이 찾아와요`, "chat");
      playChime("notice");
    }
    for (const an of oc.announced || []) {
      spawnToast(`${OCCASIONS.noticeDays}일 뒤 ${an.role} ${an.name}님이 방문해요. 준비 체크리스트를 확인해 보세요`, "star");
      playChime("notice");
    }
    lastOccasionKey = "";
  }

  let questRenderKey = "";
  function renderQuests() {
    const box = document.getElementById("tv2-quests");
    const list = document.getElementById("tv2-quest-list");
    const title = document.getElementById("tv2-quest-title");
    if (!box || !list) return;
    const quests = listQuests(state);
    const done = quests.filter((q) => q.claimed || q.ready).length;
    const collapsed = box.classList.contains("is-collapsed");
    // 중기 목표: 첫날 안내가 끝난 뒤에도 "다음에 뭘 하지?"가 비지 않게 한 줄로 보여 준다
    const goal = guideActive(state) ? null : nextMilestoneGoal(state);
    const goalKey = goal ? [goal.id, goal.current, goal.target] : null;
    const weekly = listWeekly(state);
    const weeklyKey = weekly.quests.map((q) => [q.id, q.progress, q.claimed]);
    const key = JSON.stringify([state.day, collapsed, goalKey, weeklyKey, quests.map(({ id, title, goal, progress, claimed }) => [id, title, goal, progress, claimed])]);
    if (key === questRenderKey) return;
    questRenderKey = key;
    title.textContent = `오늘의 미션 ${done}/${quests.length}`;
    list.replaceChildren();
    for (const q of quests) {
      const row = document.createElement("div");
      row.className = "tv2-quest-item";
      const ready = q.ready;
      const strong = document.createElement("strong");
      strong.textContent = `${q.claimed ? "✓ " : ""}${q.title}`;
      row.append(strong);
      const meta = document.createElement("div");
      meta.className = "tv2-quest-meta";
      const status = document.createElement("span");
      status.textContent = q.claimed ? "받음"
        : q.kind === "close" ? `마감 때 판정해요. 보상 ${q.gold}G`
          : `${q.progress.toLocaleString("ko-KR")}/${q.goal.toLocaleString("ko-KR")}, 보상 ${q.gold}G`;
      meta.append(status);
      if (ready) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "tv2-btn is-mint";
        btn.textContent = "보상 받기";
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          claimQuest(state, q.id);
          flushEvents();
          persistLocalSave(state);
          renderHud();
          renderQuests();
        });
        meta.append(btn);
      }
      row.append(meta);
      list.append(row);
    }
    const el = (tag, cls, text) => {
      const n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text != null) n.textContent = text;
      return n;
    };
    // 주간 미션 (축 5): 이번 주 누적 목표. 다음 주로 넘어갈 때 달성분은 자동 지급
    const wk = el("div", "tv2-weekly");
    wk.append(el("small", "tv2-weekly-head", `이번 주 미션, ${weekly.daysLeft}일 남았어요`));
    for (const q of weekly.quests) {
      const row = el("div", "tv2-weekly-item" + (q.claimed ? " is-done" : ""));
      const pct = Math.round((q.progress / q.goal) * 100);
      row.append(el("span", null, `${q.claimed ? "✓ " : ""}${q.title.replace(/^이번 주 /, "")} ${q.goal.toLocaleString("ko-KR")}${q.unit}`));
      if (q.ready) {
        row.append(el("small", null, `보상 ${q.gold}G`)); // 바뀌는 값은 버튼 밖 (STYLE_GUIDE 6장)
        const btn = el("button", "tv2-btn is-mint", "받기");
        btn.type = "button";
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          claimWeeklyQuest(state, q.id);
          flushEvents(); persistLocalSave(state); renderHud(); renderQuests();
        });
        row.append(btn);
      } else {
        row.append(el("small", null, q.claimed ? "받음" : `${pct}%, 보상 ${q.gold}G`));
      }
      wk.append(row);
    }
    list.append(wk);
    if (goal) {
      const row = document.createElement("button");
      row.type = "button";
      row.className = "tv2-goal-row";
      row.title = goal.hint;
      const label = document.createElement("small");
      label.textContent = "다음 목표";
      const strong = document.createElement("strong");
      strong.textContent = goal.title;
      const isGold = goal.target >= 100;
      const meta = document.createElement("span");
      meta.textContent = goal.progressPct >= 100
        ? "준비됐어요. 눌러서 진행해요"
        : isGold
        ? `${Math.max(0, Math.round(goal.current)).toLocaleString("ko-KR")} / ${goal.target.toLocaleString("ko-KR")}`
        : `${Math.round(goal.current * 10) / 10} / ${goal.target}`;
      const bar = document.createElement("div");
      bar.className = "tv2-progress";
      const fill = document.createElement("i");
      fill.style.width = `${goal.progressPct}%`;
      bar.append(fill);
      row.append(label, strong, meta, bar);
      row.addEventListener("click", (e) => {
        e.stopPropagation();
        if (goal.actionTarget) openSheet(goal.actionTarget);
        playChime("tap");
      });
      list.append(row);
    }
  }

  /** 업적 탭 배지: 지금 열 수 있는 특성 수 (포인트가 남아도 열 특성이 없으면 끈다 — 12-08 사용자 제보) */
  function renderAchvBadge() {
    const badge = document.getElementById("tv2-achv-badge");
    if (!badge) return;
    const pts = newPerkPointCount(state);
    const dot = pts <= 0 && recordFresh.size > 0;
    badge.hidden = pts <= 0 && !dot;
    badge.classList.toggle("is-dot", dot);
    badge.textContent = pts > 0 ? String(pts) : "";
  }

  // ── 범용 알림 모달 (마이그레이션 안내 · 적자 경고 · 폐업) ──
  let noticeOpen = false;
  // ── 올해의 동네 PC방 시상식 (12-14 개선 계획 ②, 문구 사용자 승인 12-14) ──
  const AWARD_NAMES = { sat: "손님 만족상", keep: "빈틈없는 가게상", share: "동네 인기상", regulars: "단골 사랑상" };
  const MEDAL_NAMES = ["", "동상", "은상", "금상"];
  const AWARD_HINTS = {
    sat: "깨끗하고 쾌적한 자리가 만족도를 올려 줘요",
    keep: "자리가 모자라거나 오래 기다리면 손님이 돌아가요",
    share: "광고와 행사로 경쟁점 손님을 데려올 수 있어요",
    regulars: "손님과 이야기를 나누면 단골이 생겨요",
  };
  function awardDetail(cat, v) {
    if (v == null) return "";
    if (cat === "sat") return `한 해 평균 만족도는 ${josa(String(Math.round(v)), "이에요/예요")}`;
    if (cat === "keep") return `온 손님 가운데 ${Math.round(v * 100)}%를 지켰어요`;
    if (cat === "share") return `경쟁점과 나눈 손님 가운데 ${Math.round(v * 100)}%가 우리 가게로 왔어요`;
    return `단골은 ${v}명이에요`;
  }
  /** 시상식 카드: 하루 마감 뒤(또는 다음 접속 때) 한 번 보여 주고 pending 을 비운다 */
  function showAwards() {
    const r = state.awards?.pending;
    if (!r || noticeOpen) return false;
    const lines = [];
    for (const cat of AWARD_CATS) {
      const m = r.medals?.[cat];
      if (m >= 1) lines.push(`${AWARD_NAMES[cat]} ${MEDAL_NAMES[m]}을 받았어요. ${awardDetail(cat, r.values?.[cat])}`);
    }
    if (!lines.length) lines.push("올해는 상을 받지 못했어요. 내년에 다시 도전해 봐요");
    if (r.golds > 0) lines.push("금상을 받아서 내년 한 해 동안 손님이 조금 더 찾아와요");
    const trophy = r.trophy && FURNITURE_CATALOG.find((f) => f.id === r.trophy);
    if (trophy) lines.push(`${josa(trophy.name, "을/를")} 받았어요. 꾸미기에서 가게에 놓아 보세요`);
    // 다음 해 도움말: 금상을 못 받은 부문 가운데 메달이 낮은 순서로 둘까지 (경쟁점이 없던 해의 인기상은 뺀다)
    const tips = AWARD_CATS.filter((cat) => r.medals?.[cat] != null && r.medals[cat] < 3)
      .sort((x, y) => r.medals[x] - r.medals[y]).slice(0, 2).map((cat) => AWARD_HINTS[cat]);
    lines.push(...tips);
    state.awards.pending = null;
    persistLocalSave(state);
    showNotice("올해의 동네 PC방 시상식이 열렸어요", lines, [{ label: "확인", cls: "is-mint" }]);
    if (r.golds > 0) playChime("fanfare");
    return true;
  }
  /** 경영 탭 성장: 가게 등급 아래 시상식 칸 */
  function renderAwardsCard(body) {
    if (state.scenario) return;
    body.append(mk("h3", "tv2-section-title", "올해의 동네 PC방 시상식"));
    const card = mk("div", "tv2-item-card");
    card.append(mk("p", "tv2-pl-note", `시상식은 ${AWARDS.yearDays}일마다 열려요`));
    const last = state.awards?.history?.[state.awards.history.length - 1];
    if (last) {
      if (last.golds > 0) card.append(mk("p", "tv2-pl-note", `작년 시상식 금상 ${last.golds}개`));
      const chips = AWARD_CATS.filter((cat) => last.medals?.[cat] >= 1)
        .map((cat) => whyChip(`${AWARD_NAMES[cat]} ${MEDAL_NAMES[last.medals[cat]]}`, last.medals[cat] === 3 ? "is-up" : ""));
      if (chips.length) { const row = mk("div", "tv2-stat-row"); row.append(...chips); card.append(row); }
      if (awardsSpawnMult(state) > 1) card.append(mk("p", "tv2-pl-note", "금상을 받아서 내년 한 해 동안 손님이 조금 더 찾아와요"));
    }
    body.append(card);
  }

  function showNotice(title, paragraphs, actions) {
    const wrap = document.getElementById("tv2-notice");
    if (!wrap) return;
    noticeOpen = true;
    wrap.classList.remove("is-paper"); // 종이 영수증 팝업 표시는 다른 알림에 남기지 않는다
    document.getElementById("tv2-notice-title").textContent = title;
    const body = document.getElementById("tv2-notice-body");
    body.replaceChildren(...paragraphs.map((t) => {
      const p = document.createElement("p");
      p.textContent = t;
      return p;
    }));
    const act = document.getElementById("tv2-notice-actions");
    act.replaceChildren(...actions.map(({ label, cls = "", onClick }) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `tv2-btn ${cls}`;
      b.textContent = label;
      b.addEventListener("click", () => { hideNotice(); onClick?.(); });
      return b;
    }));
    wrap.hidden = false;
    renderHud();
  }
  /**
   * 큰돈 쓰는 확정은 밀어서 한다 (예전: 4초 안에 두 번 누르기).
   * Lucian UX/UI Prompt #462 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#462
   * 차분한 UI 원칙(AGENTS.md)으로 줄여 옮김: 글자 위로 계속 지나가는 빛·손잡이 화살표 까딱임·완료 고리·스프링 찌그러짐은 뺐다.
   * 끝까지(90%) 밀면 0.35초 완료 표시 뒤 닫히고 onDone, 중간에 놓으면 0.22초에 제자리. Enter·Space 로도 확정.
   */
  function slideConfirm(title, lines, slideLabel, onDone) {
    showNotice(title, lines, [{ label: "취소" }]);
    const body = document.getElementById("tv2-notice-body");
    if (!body) return;
    const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls, textContent: text ?? "" });
    const track = el("div", "tv2-slide");
    const fill = el("i", "tv2-slide-fill");
    const label = el("span", "tv2-slide-label", slideLabel);
    const thumb = el("div", "tv2-slide-thumb");
    thumb.setAttribute("role", "slider");
    thumb.tabIndex = 0;
    thumb.setAttribute("aria-label", `${slideLabel}. 끝까지 밀거나 Enter를 눌러요`);
    thumb.setAttribute("aria-valuemin", "0");
    thumb.setAttribute("aria-valuemax", "100");
    thumb.setAttribute("aria-valuenow", "0");
    thumb.append(iconEl("play", 1));
    track.append(fill, label, thumb);
    body.append(track);
    let x = 0, max = 1, drag = null, done = false;
    const paint = (px) => {
      x = Math.max(0, Math.min(max, px));
      track.style.setProperty("--x", `${x}px`);
      track.style.setProperty("--p", (x / max).toFixed(3));
      thumb.setAttribute("aria-valuenow", String(Math.round((x / max) * 100)));
    };
    const measure = () => { max = Math.max(1, track.clientWidth - thumb.offsetWidth - 8); };
    const finish = () => {
      if (done) return;
      done = true;
      measure(); paint(max);
      track.classList.add("is-done");
      label.textContent = "확인했어요";
      setTimeout(() => {
        if (document.getElementById("tv2-notice")?.hidden) return; // 그사이 취소로 닫혔으면 실행하지 않는다
        hideNotice();
        onDone?.();
      }, 350);
    };
    thumb.addEventListener("pointerdown", (e) => {
      if (done || e.button > 0) return;
      measure();
      drag = { x0: e.clientX, b: x };
      track.classList.add("is-drag");
      thumb.setPointerCapture?.(e.pointerId);
    });
    thumb.addEventListener("pointermove", (e) => { if (drag) paint(drag.b + e.clientX - drag.x0); });
    const up = () => {
      if (!drag) return;
      drag = null;
      track.classList.remove("is-drag");
      if (x >= max * 0.9) finish(); else paint(0);
    };
    thumb.addEventListener("pointerup", up);
    thumb.addEventListener("pointercancel", up);
    thumb.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " " || e.key === "End") { e.preventDefault(); finish(); }
    });
    requestAnimationFrame(() => { measure(); paint(0); thumb.focus({ preventScroll: true }); });
  }

  let pendingPatchNotes = false;
  let noticeLocked = false; // 기록 삭제처럼 끝날 때까지 닫으면 안 되는 안내 (ESC·바깥 누르기로 닫히지 않는다)
  function hideNotice() {
    noticeOpen = false;
    const wrap = document.getElementById("tv2-notice");
    if (wrap) { wrap.hidden = true; wrap.classList.remove("is-paper"); }
    renderHud();
    if (pendingPatchNotes) setTimeout(() => { if (pendingPatchNotes) openPatchNotesModal({ force: false }); }, 150);
  }

  /**
   * 상태를 통째로 바꾼다. 새 매장(서버에 처음 쓰는 저장)은 서버 기준 시각을 비우고 force 로 올린다.
   * keepCloud: 같은 사장님의 다른 가게로 옮기거나 한 가게만 닫는 경우. 서버 기준 시각(baseAt)을 그대로 두고
   * 평소 저장으로 올려서, 다른 기기가 그사이 더 진행했으면 서버가 거절하게 한다 (12-18 점검: 가게 옮기기가 다른 기기 진행을 덮어쓰던 문제)
   */
  function replaceState(next, { keepCloud = false } = {}) {
    exitBuildMode();
    syncEpoch += 1;
    if (!keepCloud) {
      writeResetAt(null);
      cloudAt = null;
      writeCloudAt(null);
    }
    state = next;
    wardrobeCfg = normalizeAvatarCode(state.avatar, 0);
    persistLocalSave(state);
    renderHud(); renderQuests(); renderAchvBadge();
    if (activeTab) renderSheet();
    syncCloud("save", keepCloud ? {} : { force: true });
  }

  function openNewStore(reasonText) {
    const kept = state.meta;
    showNotice("새 매장 개업", [
      reasonText,
      `유지되는 것: 업적 ${achievementSummary(state).done}개 · 해금한 특성 ${kept.perks.unlocked.length}개 · 보상 가구 ${kept.unlocks.furniture.length}종 · 단골 ${kept.unlocks.regulars.length}명 · 누적 통계`,
      `초기화되는 것: 골드(${fmtG(BALANCE.startGold)}로 시작) · 구역 · 직원 · 가구 · 레시피. 개업 1–3일차는 임대료 면제예요.`,
      `어느 동네에 열까요? ${DISTRICTS.map((d) => `${d.name}: ${d.desc}`).join(" / ")}`,
    ], DISTRICTS.map((d) => ({
      label: `${d.name}에 개업`, cls: d.id === districtOf(state).id ? "is-mint" : "",
      onClick: () => {
        replaceState(startNewStore(state, { dayPhase: "prep", district: d.id }));
        spawnFloat(400, 320, `${state.shopName} 재개업!`, "level");
        playChime("level");
      },
    })));
  }

  function showClosure() {
    playChime("miss");
    if (state.scenario) { announceScenario({ status: "failed" }); return; } // 시나리오 판은 새 매장을 열지 않는다
    // 2호점: 다른 가게가 있으면 이 가게만 닫고 그 가게로 돌아간다 (startNewStore 가 처리)
    const back = branchesOf(state)[0];
    if (back) {
      const backName = back.shop?.shopName || branchLabel(back.id);
      showNotice("폐업", [`잔고가 부채 한도에 닿아 ${state.shopName} 문을 닫았어요. 남은 ${josa(backName, "으로/로")} 돌아가요. 사장님 지갑은 0 G부터 다시 시작해요.`], [
        { label: "확인", cls: "is-mint", onClick: () => replaceState(startNewStore(state, { dayPhase: "prep" }), { keepCloud: true }) },
      ]);
      return;
    }
    openNewStore(`잔고가 부채 한도(${fmtG(state.closure?.debtLimit ?? BALANCE.debtLimit)})에 닿아 ${state.closure?.day || state.day}일차에 폐업했어요. 마지막 잔고 ${fmtG(state.gold)}.`);
  }

  function showDebtWarning() {
    const actions = [];
    if (canTakeLoan(state)) {
      const L = BALANCE.loan;
      actions.push({
        label: `긴급 대출 받기 (+${L.amount}G)`, cls: "is-pink",
        onClick: confirmLoan,
      });
    }
    if (canTakeShark(state).ok) actions.push({ label: SHARK_TEXT.name, onClick: confirmShark });
    actions.push({ label: "대출 없이 버티기", cls: "is-mint", onClick: () => showAwards() }); // 마감 정산이 적자여도 시상식 카드는 이어서 보여 준다
    showNotice("적자 경고", [
      `잔고가 ${fmtG(state.gold)}예요. ${fmtG(debtLimitFor(state))} 이하로 하루를 마치면 문을 닫아야 해요.`,
      canTakeLoan(state)
        ? `긴급 대출은 매장마다 한 번 받을 수 있어요. +${BALANCE.loan.amount}G를 받고 ${BALANCE.loan.days}일 동안 영업을 시작할 때마다 ${BALANCE.loan.perDay}G씩 갚아요.`
        : "이 매장에서는 긴급 대출을 이미 사용했어요.",
    ], actions);
  }

  // 장비 일괄 정비 (유저 의견 12-08): 정비할 구역만 모아 합계를 보여 주고 한 번에 처리한다
  function serviceAllRow() {
    const anyWear = ZONES.some((z) => state.unlockedZones.includes(z.id) && wearRatio(state, z.id) > 0);
    if (!scalingSummary(state).wears && !anyWear) return [];
    const plan = serviceAllPlan(state);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tv2-btn tv2-service-all";
    if (!plan.zones.length) {
      btn.textContent = "지금은 정비할 구역이 없어요";
      btn.disabled = true;
    } else {
      btn.textContent = `장비 한꺼번에 정비 (${plan.zones.length}개 구역, ${fmtG(plan.total)})`;
      btn.disabled = state.gold < plan.total;
      goldShort(btn, plan.total);
      btn.addEventListener("click", confirmServiceAll);
    }
    return [btn];
  }
  // PC 일괄 업그레이드 (12-11 노션, 사용자 결정 「PC 일괄만」): 2개 구역 이상 올릴 수 있을 때만 보인다.
  // 사고 나서 「올린 뒤 하루 운영비」만큼은 남아야 누를 수 있다 (잔고 바닥 방지)
  function upgradeAllRow() {
    const plan = upgradeAllPlan(state);
    if (plan.reason === "max" || plan.reason === "single") return [];
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tv2-btn tv2-upgrade-all";
    btn.textContent = `PC 한꺼번에 업그레이드 (${plan.zones.length}개 구역, ${fmtG(plan.total)})`;
    btn.disabled = !plan.ok;
    // 모자란 돈은 「합계 + 하루 운영비」 기준 (툴팁·스크린리더)
    if (plan.reason === "reserve") goldShort(btn, plan.total + plan.reserve);
    btn.addEventListener("click", confirmUpgradeAll);
    if (plan.reason !== "reserve") return [btn];
    const note = document.createElement("p");
    note.className = "tv2-upgrade-all-note";
    note.textContent = `사고 나서 하루 운영비 ${fmtG(plan.reserve)}는 남아야 해요 (지금 ${fmtG(Math.max(0, plan.total + plan.reserve - state.gold))} 모자라요)`;
    return [btn, note];
  }
  function confirmUpgradeAll() {
    const plan = upgradeAllPlan(state);
    if (!plan.ok) { renderSheet(); return; }
    showNotice("PC를 한 번에 업그레이드할까요?", [
      ...plan.zones.map((z) => `${z.name} · Lv.${z.from} → Lv.${z.to} · ${fmtG(z.cost)}`),
      `합계 ${fmtG(plan.total)}, 사고 나면 ${fmtG(plan.left)} 남아요`,
      `내일부터 하루 운영비 ${fmtG(plan.reserve)} (전기·유지비 +${fmtG(plan.dailyUp)})`,
    ], [
      { label: "취소" },
      { label: `${plan.zones.length}개 구역 업그레이드`, cls: "is-mint", onClick: () => {
        if (!upgradeAllZonePcs(state).ok) { renderSheet(); return; }
        flushEvents(); persistLocalSave(state); renderHud(); renderQuests(); renderSheet();
      } },
    ]);
  }
  function confirmServiceAll() {
    const plan = serviceAllPlan(state);
    if (!plan.zones.length || state.gold < plan.total) { renderSheet(); return; }
    showNotice("장비를 한 번에 정비할까요?", [
      ...plan.zones.map((z) => `${z.name} · ${wearLabel(wearRatio(state, z.id))} ${Math.round(wearRatio(state, z.id) * 100)}% · ${fmtG(z.cost)}`),
      `합계 ${fmtG(plan.total)}, 정비하고 나면 ${fmtG(state.gold - plan.total)} 남아요`,
    ], [
      { label: "취소" },
      { label: `${plan.zones.length}개 구역 정비`, cls: "is-mint", onClick: () => {
        if (!serviceAllZonePcs(state).ok) { renderSheet(); return; }
        flushEvents(); persistLocalSave(state); renderHud(); renderSheet();
      } },
    ]);
  }

  function confirmLoan() {
    if (!canTakeLoan(state)) return;
    const L = BALANCE.loan;
    slideConfirm("긴급 대출을 받을까요?", [
      `${L.amount}G가 들어오고 하루 ${L.perDay}G씩 ${L.days}회, 총 ${L.days * L.perDay}G를 갚아요.`,
      "매장당 한 번만 받을 수 있어요. 영업을 시작할 때마다 갚아요.",
    ], "밀어서 대출 받기", () => {
      if (!takeLoan(state).ok) return;
      persistLocalSave(state); renderHud(); renderSheet(); syncCloud("save");
      spawnFloat(400, 200, `대출 +${L.amount}G`, "gold");
    });
  }

  function showMigrationNotice() {
    const legacy = state.meta.legacy;
    showNotice("v3 경제 개편 안내", [
      "이제 임대료, 전기세, PC 유지비, 알바 일급이 매일 나가요. 잔고가 −500G까지 떨어지면 폐업이에요.",
      `지금까지의 기록(누적 매출 ${fmtG(legacy?.totalEarned || 0)}, ${legacy?.day || 1}일차)은 '레거시 기록'으로 남겨 두고, 랭킹은 개편 뒤 매출로 새로 세요.`,
      "이어서 하면 고정비가 3일에 걸쳐 50%, 75%, 100%로 천천히 늘어나요. 기록이 남아 있던 업적은 달성으로 쳐 뒀어요.",
    ], [
      { label: "이어서 하기 (유예 3일)", cls: "is-mint", onClick: () => { state.meta.migrationNotice = false; persistLocalSave(state); } },
      { label: "새 매장으로 시작 (업적 유지)", onClick: () => { state.meta.migrationNotice = false; openNewStore("새 경제에서 처음부터 시작해요."); } },
    ]);
  }

  function syncBackdrop() {
    const bd = document.getElementById("tv2-backdrop");
    if (bd) bd.hidden = !(activeTab || activeNpc);
  }

  function closeDialogue() {
    activeNpc = null;
    const panel = document.getElementById("tv2-dialogue");
    if (panel) panel.hidden = true;
    syncBackdrop();
  }

  /** 하단 4탭 묶음(12-14 직원 탭을 가게 › 알바, 게시판 › e스포츠 팀으로 합침): 한 탭 안의 화면은 시트 위 칩으로 오간다 */
  const SUBTAB_LABEL = { build: "배치", stats: "경영", board: "랭킹", achv: "업적", staff: "알바", esports: "e스포츠 팀" };
  const tabGroupOf = (btn) => (btn?.dataset.group || "").split(" ").filter(Boolean);
  function sheetGroup(tabId) {
    const btn = [...document.querySelectorAll(".tv2-dock [data-group]")].find((t) => tabGroupOf(t).includes(tabId));
    return btn ? tabGroupOf(btn) : [];
  }
  function renderSubtabs(body) {
    const group = sheetGroup(activeTab);
    if (group.length < 2) return;
    const row = mk("div", "tv2-interior-chips tv2-subtabs");
    row.setAttribute("role", "tablist");
    for (const id of group) {
      const chip = mkBtn(SUBTAB_LABEL[id] || id, id === activeTab ? "is-mint" : "", () => { if (id !== activeTab) openSheet(id); });
      chip.setAttribute("role", "tab");
      chip.setAttribute("aria-selected", String(id === activeTab));
      if (id === "achv") { const n = document.getElementById("tv2-achv-badge"); if (n && !n.hidden) chip.append(mk("b", "tv2-tab-badge" + (n.classList.contains("is-dot") ? " is-dot" : ""), n.textContent)); }
      row.append(chip);
    }
    body.prepend(row);
    syncSubtabPill(row, group.join(","));
  }
  /**
   * 시트 안 작은 탭의 미끄러지는 흰 알약 (Lucian UX/UI Prompt #039 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#039).
   * 탭 줄은 시트를 그릴 때마다 새로 만들어지므로, 직전 알약 자리를 기억해 두었다가 거기서 새 탭으로 옮긴다.
   * 시트를 처음 열었거나 다른 묶음이면 제자리에서 바로 보인다(미끄러지지 않음).
   */
  let subtabPillPrev = null;
  function syncSubtabPill(row, key) {
    const on = row.querySelector('[aria-selected="true"]');
    if (!on || !on.offsetWidth) { subtabPillPrev = null; return; }
    const pill = mk("span", "tv2-subtab-pill");
    pill.setAttribute("aria-hidden", "true");
    row.prepend(pill);
    row.classList.add("has-pill");
    const to = { key, x: on.offsetLeft, y: on.offsetTop, w: on.offsetWidth, h: on.offsetHeight };
    const place = (p) => {
      pill.style.setProperty("--x", `${p.x}px`);
      pill.style.setProperty("--y", `${p.y}px`);
      pill.style.setProperty("--w", `${p.w}px`);
      pill.style.setProperty("--h", `${p.h}px`);
    };
    const from = subtabPillPrev?.key === key ? subtabPillPrev : null;
    if (from && (from.x !== to.x || from.w !== to.w)) {
      pill.style.transition = "none";
      place(from);
      void pill.offsetWidth;
      pill.style.transition = "";
    }
    place(to);
    subtabPillPrev = to;
  }
  /**
   * 하단 독의 미끄러지는 알약 (Lucian UX/UI Prompt #039 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#039).
   * 눌린 탭 아래로 검은 알약이 옮겨 간다. 시트를 처음 열 때는 제자리에서 나타나고(미끄러지지 않음),
   * 닫으면 사라진다. instant = 창 크기 변경처럼 움직임 없이 맞출 때.
   */
  function syncDockPill(instant = false) {
    const dock = document.querySelector(".tv2-dock");
    const pill = dock?.querySelector(".tv2-dock-pill");
    if (!pill) return;
    dock.classList.add("has-pill");
    const on = dock.querySelector('.tv2-tab[aria-pressed="true"]');
    if (!on) { pill.classList.remove("is-on"); return; }
    const jump = instant || !pill.classList.contains("is-on");
    if (jump) pill.style.transition = instant ? "none" : "opacity 150ms ease";
    pill.style.setProperty("--x", `${on.offsetLeft}px`);
    pill.style.setProperty("--y", `${on.offsetTop}px`);
    pill.style.setProperty("--w", `${on.offsetWidth}px`);
    pill.style.setProperty("--h", `${on.offsetHeight}px`);
    if (jump) { void pill.offsetWidth; pill.style.transition = ""; }
    pill.classList.add("is-on");
  }
  function onDockTab(btn) {
    // 지금 열린 화면이 이 탭 묶음이면 닫고, 아니면 묶음의 첫 화면을 연다
    if (activeTab && tabGroupOf(btn).includes(activeTab)) { closeSheet(); return; }
    openSheet(btn.dataset.tab);
  }

  let sheetOpener = null;
  const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  function openSheet(tabId) {
    furnChipClose?.();
    if (PLAYABLES && tabId === "board") tabId = "achv"; // 유튜브 버전엔 서버 랭킹이 없다
    if (tabId === "ads" && !promoReady()) return; // 방침 시행(12-22) 전엔 혜택 시트를 열지 않는다
    exitBuildMode();
    if (activeTab === tabId) {
      closeSheet();
      return;
    }
    const onbEl = document.getElementById("tv2-onboarding");
    if (onbEl && !onbEl.hidden && tabId === "settings") {
      reopenOnboardingAfterSheet = true;
      onbEl.hidden = true;
    }
    if (activeNpc) closeDialogue();
    if (tabId === "wardrobe") { wardrobeCfg = normalizeAvatarCode(state.avatar, 0); partPreviewId = null; }
    if (tabId === "profile" || tabId === "achv") {
      // 열어 봤으면 알림은 끈다 — 포인트를 새로 받아야 다시 뜬다
      if (!state.meta.hints) state.meta.hints = {};
      let seenNow = markPerkPointsSeen(state);
      if (tabId === "achv" && recordFresh.size) { recordFresh.clear(); renderAchvBadge(); }
      if (tabId === "profile" && !state.meta.hints.profileSeen) { state.meta.hints.profileSeen = true; seenNow = true; }
      if (seenNow) {
        persistLocalSave(state);
        renderHud();
        renderAchvBadge();
      }
    }
    const wasOpen = Boolean(activeTab);
    if (!wasOpen) sheetOpener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    activeTab = tabId;
    document.getElementById("tv2-sheet-settings").hidden = tabId === "settings";
    document.querySelectorAll("[data-tab]").forEach((t) => {
      t.setAttribute("aria-pressed", String(t.dataset.tab === tabId || tabGroupOf(t).includes(tabId)));
    });
    syncDockPill();
    const sheet = document.getElementById("tv2-sheet");
    if (sheet) {
      sheet.classList.toggle("is-dressroom", tabId === "wardrobe");
      sheet.hidden = false;
    }
    syncBackdrop();
    renderHud();
    renderSheet();
    if (tabId === "stats" || tabId === "board") refreshCloudRankings();
    // 탭을 바꿔 열 때는 항상 맨 위에서 시작
    const sheetBody = document.getElementById("tv2-sheet-body");
    if (sheetBody) sheetBody.scrollTop = 0;
    // 키보드·스크린리더: 새로 열 때 포커스를 시트로 옮긴다 (탭만 바꿀 때는 누른 버튼에 그대로 둔다)
    if (!wasOpen && sheet && !sheet.contains(document.activeElement)) sheet.focus({ preventScroll: true });
  }

  /** 시트가 열려 있는 동안 Tab 은 시트와 하단 메뉴 안에서만 돈다 (뒤쪽 화면으로 새지 않게) */
  function trapSheetFocus(e) {
    if (e.key !== "Tab" || !activeTab) return;
    const sheet = document.getElementById("tv2-sheet");
    if (!sheet || sheet.hidden) return;
    const dock = document.querySelector(".tv2-dock");
    const list = [...sheet.querySelectorAll(FOCUSABLE), ...(dock ? dock.querySelectorAll(FOCUSABLE) : [])].filter((el) => el.offsetParent !== null);
    if (!list.length) { e.preventDefault(); sheet.focus({ preventScroll: true }); return; }
    const first = list[0], last = list[list.length - 1], cur = document.activeElement;
    const inside = sheet.contains(cur) || Boolean(dock?.contains(cur));
    if (e.shiftKey && (cur === first || cur === sheet || !inside)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (cur === last || !inside)) { e.preventDefault(); first.focus(); }
  }

  // 가게 이름 바꾸기 입력 칸 상태 (closeSheet 에서 닫으므로 여기서 선언)
  let shopRenameOpen = false;
  let shopRenameDraft = null; // 입력 중인 글자 (시트를 다시 그려도 유지, 처음 열 때만 초점)
  function closeSheet() {
    idleChibi?.stop();
    shopRenameOpen = false; shopRenameDraft = null;
    subtabPillPrev = null;
    const opener = sheetOpener;
    sheetOpener = null;
    // 시트 안에 있던 포커스는 연 버튼으로 돌려준다
    if (opener?.isConnected && document.getElementById("tv2-sheet")?.contains(document.activeElement)) opener.focus({ preventScroll: true });
    activeTab = null;
    lastSheetView = "";
    document.querySelectorAll("[data-tab]").forEach((t) => t.setAttribute("aria-pressed", "false"));
    syncDockPill();
    idleChibi?.stop();
    const sheet = document.getElementById("tv2-sheet");
    if (sheet) {
      sheet.hidden = true;
      sheet.classList.remove("is-dressroom");
      // 닫힌 시트가 내용(가게 시트는 2,700 노드)을 계속 들고 있지 않게 비운다. 닫힘 애니메이션이 없고, 다시 열면 늘 새로 그리며 맨 위에서 시작한다
      document.getElementById("tv2-sheet-body")?.replaceChildren();
      document.getElementById("tv2-sheet-tools")?.replaceChildren();
    }
    if (reopenOnboardingAfterSheet) {
      reopenOnboardingAfterSheet = false;
      const onbEl = document.getElementById("tv2-onboarding");
      if (onbEl) onbEl.hidden = false;
    }
    syncBackdrop();
    renderHud();
  }

  function buildFeedbackEntryCard(backTab) {
    if (PLAYABLES) return document.createDocumentFragment(); // 유튜브 버전: 우리 서버로 보내는 건의함은 없다
    const fbEntry = mk("div", "tv2-fb-entry");
    const fbCopy = mk("div", "tv2-fb-entry-copy");
    fbCopy.append(
      mk("strong", null, "건의함"),
      mk("small", null, "버그나 바라는 기능이 있으면 편하게 남겨 주세요."),
    );
    // 설정에서는 스위치 목록보다 앞서지 않게 보조 버튼으로 (12-08 디자인 점검: 설정에 검은 버튼이 3개였음)
    const fbOpenBtn = mkBtn("건의 보내기", backTab === "settings" ? "" : "is-mint", () => {
      feedbackUi.backTab = backTab;
      feedbackUi.error = "";
      feedbackUi.done = false;
      activeTab = null;
      openSheet("feedback");
    });
    fbOpenBtn.setAttribute("aria-label", "건의함에 버그나 건의 보내기");
    setIconLabel(fbOpenBtn, "chat", "건의 보내기");
    fbEntry.append(fbCopy, fbOpenBtn);
    return fbEntry;
  }

  function enterBuildMode(itemId = null) {
    if (upstairs() || canvas.hidden) return;
    furnChipClose?.();
    if (!decoration) {
      decoration = { restoreCamera: renderer.saveCamera() };
      pressedKeys.clear();
      closeSheet();
    }
    selectFurniture(itemId);
    canvas.classList.add("is-build");
    rootEl?.classList.add("is-decorating");
  }

  let furnChip = null;
  let furnChipClose = null;
  let furnChipAt = 0;
  let furnChipWallAt = 0;
  function showFurnitureChip(entry, cx, cy) {
    furnChipClose?.();
    const def = FURNITURE_CATALOG.find((f) => f.id === entry.itemId);
    if (!def) return;
    const chip = mkBtn("", "is-mint tv2-furn-chip", () => {
      furnChipClose?.();
      enterBuildMode();
      if (!decoration) return;
      const { uid, itemId, tx, ty, rot } = entry;
      Object.assign(decoration, { uid, itemId, action: "selected", tile: { tx, ty }, rot: furnitureRotation(rot) });
      renderBuildBar();
    });
    setIconLabel(chip, "build", `${def.name} 옮기기, 돌리기, 팔기`, 1);
    const rootRect = (rootEl || document.body).getBoundingClientRect();
    chip.style.left = `${Math.round(cx - rootRect.left)}px`;
    chip.style.top = `${Math.round(cy - rootRect.top - 46)}px`;
    (rootEl || document.body).append(chip);
    furnChip = chip;
    furnChipAt = performance.now();
    furnChipWallAt = Date.now();
    // 3.5초면 누르기 전에 사라졌다 (뮤즈 재검수 12-06). 다른 곳을 누르거나 10초가 지나면 닫는다.
    // 타이머가 밀려도(백그라운드 탭 등) 프레임 루프·복귀 시 한 번 더 확인한다 (뮤즈 재검수: 10초 지나도 유지)
    let timer = 0;
    const close = () => {
      if (timer) { clearTimeout(timer); timer = 0; }
      chip.remove();
      if (furnChip === chip) { furnChip = null; furnChipClose = null; }
      document.removeEventListener("pointerdown", outside, true);
    };
    furnChipClose = close;
    const outside = (e) => { if (!chip.contains(e.target)) close(); };
    setTimeout(() => { if (furnChip === chip) document.addEventListener("pointerdown", outside, true); }, 0);
    timer = setTimeout(close, 10000);
  }

  function exitBuildMode() {
    if (!decoration) return;
    decoration.restoreCamera();
    decoration = null;
    canvas.classList.remove("is-build");
    rootEl?.classList.remove("is-decorating");
    const bar = document.getElementById("tv2-buildbar");
    bar.hidden = true;
    bar.replaceChildren();
    renderHud();
  }

  function findInitialFurnitureTile(itemId, rot = 0) {
    const cols = Math.round(WORLD_W / TILE);
    const rows = Math.round(WORLD_H / TILE);
    const searchFrom = (cx, cy) => {
      for (let r = 0; r <= 18; r++) {
        for (let dy = -r; dy <= r; dy++) {
          for (let dx = -r; dx <= r; dx++) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
            const tx = cx + dx, ty = cy + dy;
            if (tx < 2 || ty < 5 || tx > cols - 3 || ty > rows - 3) continue;
            if (!furniturePlacementIssue(state, itemId, tx, ty, { rot })) return { tx, ty };
          }
        }
      }
      return null;
    };
    const bx = Math.max(4, Math.min(cols - 5, Math.round((state.boss?.x ?? WORLD_W * 0.52) / TILE)));
    const by = Math.max(6, Math.min(rows - 4, Math.round((state.boss?.y ?? WORLD_H * 0.56) / TILE)));
    return searchFrom(bx, by) || searchFrom(25, 19) || { tx: bx, ty: by };
  }

  function selectFurniture(itemId = null) {
    Object.assign(decoration, {
      itemId,
      uid: null,
      action: itemId ? "place" : "browse",
      tile: itemId ? findInitialFurnitureTile(itemId, 0) : null,
      hover: null,
      rot: 0,
      preview: null,
    });
    renderBuildBar();
  }

  function openFurniturePreviewModal(item) {
    if (!item) return;
    document.querySelector(".tv2-furn-modal-backdrop")?.remove();
    const back = document.createElement("div");
    back.className = "tv2-furn-modal-backdrop";
    back.setAttribute("role", "dialog");
    back.setAttribute("aria-modal", "true");
    back.setAttribute("aria-label", `${item.name} 3D 미리보기`);

    const card = document.createElement("div");
    card.className = "tv2-card tv2-furn-modal";

    const head = document.createElement("div");
    head.className = "tv2-furn-modal-head";
    const hTitle = document.createElement("strong");
    hTitle.textContent = `${item.name} (${item.w}×${item.h}칸)`;
    const closeX = document.createElement("button");
    closeX.type = "button";
    closeX.className = "tv2-mini-btn";
    closeX.setAttribute("aria-label", "미리보기 닫기");
    closeX.textContent = "×";
    head.append(hTitle, closeX);

    const stage = document.createElement("div");
    stage.className = "tv2-furn-modal-stage";
    const cvs = document.createElement("canvas");
    cvs.width = 320;
    cvs.height = 220;
    cvs.setAttribute("aria-hidden", "true");
    const dragHint = mk("small", "tv2-furn-modal-hint", "드래그해서 돌려볼 수 있어요");
    stage.append(cvs, dragHint);

    let rot = 0;
    let yaw = 0;
    let withBoss = false;
    const prev = createFurniturePreview(cvs);
    const draw = () => {
      prev.render({
        itemId: item.id,
        seasonIndex: state.seasonIndex || 0,
        rot,
        yaw,
        withBoss,
        bossCode: state.avatar,
        catBoss: bossSkin(state) === "cat",
      });
    };

    const ctrls = document.createElement("div");
    ctrls.className = "tv2-furn-modal-ctrls";
    const rL = document.createElement("button");
    rL.type = "button"; rL.className = "tv2-mini-btn"; rL.setAttribute("aria-label", "왼쪽으로 90도 회전");
    rL.append(iconEl("arrow_l", 1));
    rL.addEventListener("click", () => { rot = (rot + 3) % 4; draw(); });
    const rR = document.createElement("button");
    rR.type = "button"; rR.className = "tv2-mini-btn"; rR.setAttribute("aria-label", "오른쪽으로 90도 회전");
    rR.append(iconEl("arrow_r", 1));
    rR.addEventListener("click", () => { rot = (rot + 1) % 4; draw(); });
    const scaleBtn = document.createElement("button");
    scaleBtn.type = "button";
    scaleBtn.className = "tv2-btn";
    scaleBtn.setAttribute("aria-pressed", "false");
    setIconLabel(scaleBtn, "owner", "사장님 크기 비교");
    scaleBtn.addEventListener("click", () => {
      withBoss = !withBoss;
      scaleBtn.classList.toggle("is-mint", withBoss);
      scaleBtn.setAttribute("aria-pressed", String(withBoss));
      draw();
    });
    ctrls.append(rL, rR, scaleBtn);

    let dragStart = null;
    cvs.addEventListener("pointerdown", (e) => {
      dragStart = { x: e.clientX, yaw };
      try { cvs.setPointerCapture(e.pointerId); } catch {}
    });
    cvs.addEventListener("pointermove", (e) => {
      if (!dragStart) return;
      yaw = dragStart.yaw + (e.clientX - dragStart.x) * 0.014;
      draw();
    });
    const endDrag = () => { dragStart = null; };
    cvs.addEventListener("pointerup", endDrag);
    cvs.addEventListener("pointercancel", endDrag);

    const metaRow = document.createElement("div");
    metaRow.className = "tv2-stat-row";
    metaRow.append(mk("span", "tv2-stat-chip", `${item.cost}G`), mk("span", "tv2-stat-chip", `+데코 ${item.decor}`));
    if (Array.isArray(item.stats)) {
      for (const st of item.stats) metaRow.append(mk("span", "tv2-stat-chip", st));
    }
    const desc = mk("p", "tv2-pl-note", item.desc);

    const actions = document.createElement("div");
    actions.className = "tv2-build-actions";
    const unlockedItem = isFurnitureUnlocked(state, item);
    const coupons = state.meta?.coupons || 0;
    const placeBtn = document.createElement("button");
    placeBtn.type = "button";
    placeBtn.className = "tv2-btn is-mint";
    if (!unlockedItem) {
      const src = ACHIEVEMENTS.find((a) => a.reward?.id === item.id || a.reward?.also?.id === item.id);
      placeBtn.textContent = src ? `업적 보상 · ${src.cat === "hidden" ? "???" : src.title}` : "업적 보상";
      placeBtn.disabled = true;
    } else {
      const lim = furnitureLimit(state, item);
      const full = lim && state.placedFurniture.filter((f) => f.itemId === item.id).length >= lim;
      placeBtn.textContent = full ? "이미 놓았어요" : !item.cost ? "바닥에 배치하기 (무료)" : coupons ? "쿠폰으로 무료 배치" : "바닥에 배치하기";
      placeBtn.disabled = full || (item.cost > 0 && !coupons && state.gold < item.cost) || upstairs();
    }

    // 열려 있는 동안 키 입력은 이 창만 받는다 (12-11 검수 5-8): 예전엔 Escape 가 뒤 시트까지 닫고 숫자 키가 뒤 시트 탭을 바꿨다
    const opener = document.activeElement;
    const closeModal = () => {
      window.removeEventListener("keydown", onKey, true);
      prev.dispose();
      back.remove();
      if (opener?.isConnected) opener.focus?.({ preventScroll: true });
    };
    const onKey = (e) => {
      e.stopPropagation(); // 창 뒤의 단축키·시트 포커스 가두기로 새지 않게 (Enter·Space 의 버튼 누르기는 그대로 된다)
      if (e.key === "Escape") { e.preventDefault(); closeModal(); return; }
      if (e.key === "Tab") {
        const list = [...card.querySelectorAll(FOCUSABLE)];
        if (!list.length) return;
        const first = list[0], last = list[list.length - 1];
        const cur = document.activeElement;
        if (!card.contains(cur) || (e.shiftKey && cur === first) || (!e.shiftKey && cur === last)) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
        }
      }
    };
    window.addEventListener("keydown", onKey, true);
    closeX.addEventListener("click", closeModal);
    back.addEventListener("click", (e) => { if (e.target === back) closeModal(); });
    placeBtn.addEventListener("click", () => {
      closeModal();
      enterBuildMode(item.id);
    });
    const dismissBtn = document.createElement("button");
    dismissBtn.type = "button";
    dismissBtn.className = "tv2-btn";
    dismissBtn.textContent = "닫기";
    dismissBtn.addEventListener("click", closeModal);
    actions.append(dismissBtn, placeBtn);

    card.append(head, stage, ctrls, metaRow, desc, actions);
    back.append(card);
    (rootEl || document.body).append(back);
    draw();
    closeX.focus({ preventScroll: true });
  }

  function furnitureDraft(tile) {
    if (!tile || !["place", "move"].includes(decoration?.action)) return null;
    const { itemId, uid, rot } = decoration;
    const def = FURNITURE_CATALOG.find((f) => f.id === itemId);
    const issue = furniturePlacementIssue(state, itemId, tile.tx, tile.ty, { rot, ignoreUid: uid })
      || (draftCutsRoute(itemId, tile.tx, tile.ty, rot, uid) ? "route" : null);
    return { ...tile, def, rot, issue, valid: !issue };
  }
  // 「놓기」를 누르기 전에 길 막힘을 미리 보여 준다 (엔진은 확정 때 거절한다 · 12-11 검수).
  // 길 찾기는 무거워서 놓을 칸·방향이 바뀔 때만 한 번 돌리고 결과를 기억한다 (이 함수는 매 프레임 불린다)
  let routeDraftCache = null;
  function draftCutsRoute(itemId, tx, ty, rot, uid) {
    const c = routeDraftCache;
    if (c && c.state === state && c.itemId === itemId && c.tx === tx && c.ty === ty && c.rot === rot && c.uid === uid
      && c.count === state.placedFurniture.length && c.zones === state.unlockedZones.length) return c.cut;
    const cut = furnitureCutsRoute(state, itemId, tx, ty, { rot, ignoreUid: uid });
    routeDraftCache = { state, itemId, tx, ty, rot, uid, count: state.placedFurniture.length, zones: state.unlockedZones.length, cut };
    return cut;
  }

  /** 파티션을 놓을 수 있는 소음 길목 칸 중 지금 칸에서 가장 가까운 곳 → { dist, label } | null */
  let partitionSpotCache = null;
  function nearestPartitionSpot(itemId, tile, rot, ignoreUid) {
    const key = `${itemId}|${rot}|${ignoreUid}|${(state.unlockedZones || []).join(",")}|${(state.placedFurniture || []).map((f) => `${f.uid}@${f.tx},${f.ty},${f.rot}`).join(";")}`;
    if (partitionSpotCache?.key !== key) {
      const spots = [];
      for (let ty = 0; ty < WORLD_H / TILE; ty++) {
        for (let tx = 0; tx < WORLD_W / TILE; tx++) {
          const paths = partitionPaths(state, itemId, tx, ty, rot);
          if (paths.length && !furniturePlacementIssue(state, itemId, tx, ty, { rot, ignoreUid })) spots.push({ tx, ty, label: paths[0].label });
        }
      }
      partitionSpotCache = { key, spots };
    }
    let best = null;
    for (const sp of partitionSpotCache.spots) {
      const dist = Math.abs(sp.tx - tile.tx) + Math.abs(sp.ty - tile.ty);
      if (!best || dist < best.dist) best = { dist, label: sp.label };
    }
    return best;
  }

  function finishDecorationChange() {
    routeDraftCache = null; // 가구가 바뀌었으니 길 막힘은 다시 계산
    flushEvents(); persistLocalSave(state); renderHud(); renderQuests(); syncCloud("save");
  }

  function rotateFurnitureDraft() {
    if (!decoration || !["place", "move", "selected"].includes(decoration.action)) return;
    if (decoration.action === "selected") decoration.action = "move";
    decoration.rot = (decoration.rot + 1) % 4;
    renderBuildBar();
  }

  function renderBuildBar() {
    const bar = document.getElementById("tv2-buildbar");
    if (!bar.hidden && bar.contains(document.activeElement)) { keepSearchFocus(bar, drawBuildBar); return; }
    drawBuildBar();
  }
  function drawBuildBar() {
    const bar = document.getElementById("tv2-buildbar");
    const { itemId, uid, action, tile, rot, preview } = decoration;
    const label = mk("p", "tv2-build-label");
    label.setAttribute("role", "status");
    const actions = mk("div", "tv2-build-actions");
    const button = (name, run, disabled = false, primary = false) => actions.append(mkBtn(name, primary ? "is-mint" : "", run, disabled));
    bar.hidden = false;
    bar.replaceChildren(label);
    if (preview) {
      const { areaId, styleId } = preview;
      const isLight = preview.kind === "light";
      const styles = isLight ? LIGHT_STYLES : areaId === null ? WALL_STYLES : FLOOR_STYLES;
      const price = isLight ? lightPrice(styleId) : areaId === null ? wallPrice(styleId) : floorPrice(styleId, areaId);
      const current = isLight ? lightOf(state, areaId) : areaId === null ? wallOf(state) : floorOf(state, areaId);
      const def = styles.find((x) => x.id === styleId);
      const locked = !styleUnlocked(state, def);
      const areaName = interiorAreas().find((a) => a.id === areaId)?.name;
      label.textContent = isLight ? `${areaName} 조명 미리보기` : areaId === null ? "매장 전체 벽지 미리보기" : `${areaName} 바닥 미리보기`;
      if (locked) label.textContent += `. ${styleLockText(def)}`;
      else if (state.gold < price && current !== styleId) label.textContent += ". 골드가 모자라요";
      const choices = document.createElement("select");
      choices.className = "tv2-input";
      choices.setAttribute("aria-label", "미리 볼 마감재");
      for (const s of styles) choices.append(new Option(s.name, s.id, false, s.id === styleId));
      choices.addEventListener("change", () => {
        decoration.preview = { ...preview, styleId: choices.value };
        renderBuildBar();
        bar.querySelector("select")?.focus({ preventScroll: true });
      });
      bar.append(choices);
      button("견본 목록", () => {
        openSheet("build");
        document.getElementById("tv2-interior-title")?.scrollIntoView({ block: "start" });
      });
      button(current === styleId ? "사용 중" : `시공 ${fmtG(price)}`, () => {
        const res = isLight ? buyLight(state, areaId, styleId) : areaId === null ? buyWallpaper(state, styleId) : buyFloor(state, areaId, styleId);
        if (!res.ok) return;
        finishDecorationChange();
        exitBuildMode();
      }, current === styleId || state.gold < price || locked, true);
    } else if (action === "browse" || action === "place") {
      const tray = mk("div", "tv2-build-tray");
      tray.setAttribute("aria-label", "가구 목록");
      // 마감재 칩도 하단 목록에 둔다 — 없으면 건설 시트에서 고른 마감재 선택이 전체로 돌아간다 (뮤즈 재검수 12-06)
      const trayChips = buildCategoryChips(renderBuildBar);
      bar.append(trayChips);
      const trayEntries = [];
      const filterTray = () => {
        const q = itemQuery.furn;
        const order = searchItems(trayEntries, q, { nameOf: (x) => x.def.name, tagsOf: (x) => furnTags(x.def), isPinned: (x) => itemPins.furn.includes(x.def.id) });
        const shown = new Set(q ? order : order.filter((x) => buildCategory === "all" || furnitureCategory(x.def) === buildCategory || x.def.id === itemId));
        for (const x of order) tray.append(x.el);
        for (const x of trayEntries) { x.el.hidden = !shown.has(x); if (!shown.has(x)) tray.append(x.el); }
        for (const el of tray.querySelectorAll(".tv2-finish-entry")) el.hidden = Boolean(q);
        trayEmpty.hidden = !q || shown.size > 0;
      };
      const trayEmpty = mk("span", "tv2-search-empty", "맞는 가구가 없어요");
      itemSearchBox("furn", filterTray, "가구 이름, 초성(ㅅㅍ), 용도", trayChips);
      if (buildCategory === "finish") {
        const swatch = (bg) => { const i = mk("i", "tv2-tray-swatch"); i.style.background = bg; return i; };
        for (const st of FLOOR_STYLES) {
          if (!styleUnlocked(state, st)) continue;
          const b = mkBtn("", "tv2-finish-entry", () => previewFinish(interiorArea, st.id));
          b.append(swatch(SWATCH[st.id] || "#eee"), mk("span", null, `바닥 ${st.name}`));
          tray.append(b);
        }
        for (const st of WALL_STYLES) {
          if (!styleUnlocked(state, st)) continue;
          const b = mkBtn("", "tv2-finish-entry", () => previewFinish(null, st.id));
          b.append(swatch(WALL_SWATCH[st.id] || "#eee"), mk("span", null, `벽지 ${st.name}`));
          tray.append(b);
        }
        if (interiorArea !== "lobby") {
          for (const st of LIGHT_STYLES) {
            if (!styleUnlocked(state, st)) continue;
            const b = mkBtn("", "tv2-finish-entry", () => previewFinish(interiorArea, st.id, "light"));
            b.append(swatch(LIGHT_SWATCH[st.id] || "#eee"), mk("span", null, `조명 ${st.name}`));
            tray.append(b);
          }
        }
      }
      for (const def of FURNITURE_CATALOG) {
        if (!isFurnitureUnlocked(state, def)) continue;
        const entry = mkBtn("", def.id === itemId ? "is-mint" : "", () => selectFurniture(def.id));
        const thumb = furnThumbImg(def.id, state.seasonIndex || 0, 64, 48);
        thumb.className = "tv2-tray-thumb";
        entry.append(thumb);
        const ownedN = state.placedFurniture.filter((f) => f.itemId === def.id).length;
        entry.append(mk("span", null, ownedN ? `${def.name} ${ownedN}개` : def.name));
        entry.setAttribute("aria-pressed", String(def.id === itemId));
        if (itemPins.furn.includes(def.id)) entry.classList.add("is-pinned");
        tray.append(entry);
        trayEntries.push({ def, el: entry });
      }
      tray.append(trayEmpty);
      filterTray();
      bar.append(tray);
      tray.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "nearest", inline: "nearest" });
      label.textContent = buildCategory === "finish" ? "미리 볼 바닥재나 벽지, 조명을 고르세요" : "놓을 가구를 고르거나 매장 가구를 누르세요";
    }
    const def = FURNITURE_CATALOG.find((f) => f.id === itemId);
    // 방음 파티션: 소음은 두 구역 중심을 잇는 길목에 있어야 막힌다 → 지금 칸이 어느 길목인지 알려 준다
    // (뮤즈 재검수 12-07: 통로 5곳에서 길목 문구가 한 번도 안 뜸 → 길목은 바닥 점선으로 보이고, 벗어나면 가까운 길목까지 칸 수를 알려 준다)
    const partitionHint = (d, t) => {
      if (!d?.absorb || !t) return "";
      if (!noisePathSegments(state).length) return ". 지금 열린 구역 사이엔 소음 길목이 없어요";
      const paths = partitionPaths(state, d.id, t.tx, t.ty, rot);
      if (!paths.length) {
        const near = nearestPartitionSpot(d.id, t, rot, uid);
        return near ? `. 소리가 지나는 길이 아니에요. 노란 점선 위에 놓아 주세요. 가장 가까운 곳은 ${near.dist}칸 옆 ${near.label}${pickJosa(near.label, "이에요/예요")}` : ". 소리가 지나는 길이 아니에요. 노란 점선 위에 놓아 주세요";
      }
      const names = paths.slice(0, 2).map((p) => p.label).join(", ");
      return `. ${names} 소음을 ${Math.round(d.absorb * 100)}% 막아요`;
    };
    if (action === "place" || action === "move") {
      const moving = action === "move";
      const draft = furnitureDraft(tile);
      const coupon = def.cost > 0 && state.meta?.coupons > 0;
      const affordable = moving || coupon || state.gold >= def.cost;
      label.textContent = `${def.name} ${rot * 90}°, ${!affordable ? "골드가 모자라요" : !draft ? "놓을 칸을 골라요" : draft.issue ? FURNITURE_ISSUES[draft.issue] || "놓을 수 없는 자리" : "놓을 수 있어요"}${draft && !draft.issue ? partitionHint(def, tile) : ""}`;
      button("회전", rotateFurnitureDraft);
      button("취소", () => selectFurniture());
      button(moving ? "이동 확정" : coupon ? "쿠폰 1장으로 놓기" : def.cost ? `${fmtG(def.cost)}에 놓기` : "무료로 놓기", () => {
        const offPath = def.absorb && noisePathSegments(state).length && !partitionPaths(state, def.id, tile.tx, tile.ty, rot).length;
        const result = moving ? moveFurniture(state, uid, tile.tx, tile.ty, rot) : placeFurniture(state, itemId, tile.tx, tile.ty, { rot });
        if (result.ok && offPath) spawnToast(`${def.name}: 노란 점선 밖이라 소음을 못 막아요. 눌러서 옮겨 주세요`, "warn");
        if (result.ok) { finishDecorationChange(); selectFurniture(); }
        else { if (result.issue === "route") spawnToast("손님이 지나갈 길이 막혀요. 다른 자리에 놓아 주세요", "warn"); renderBuildBar(); }
      }, !draft?.valid || !affordable, true);
    } else if (action === "selected" || action === "sell") {
      const entry = state.placedFurniture.find((f) => f.uid === uid);
      const refund = fmtG(furnitureRefund(entry));
      label.textContent = action === "sell" ? `${def.name} (팔면 ${refund})` : def.name;
      if (action === "sell") {
        button("취소", () => { decoration.action = "selected"; renderBuildBar(); });
        button(`${refund}에 팔기`, () => {
          if (removeFurniture(state, uid).ok) { finishDecorationChange(); selectFurniture(); }
        }, false, true);
      } else {
        button("옮기기", () => { decoration.action = "move"; renderBuildBar(); });
        button("회전", rotateFurnitureDraft);
        button(`팔기 ${refund}`, () => { decoration.action = "sell"; renderBuildBar(); });
        button("가구 목록", () => selectFurniture());
      }
    }
    button("완료", exitBuildMode);
    bar.append(actions);
  }

  /** 좌석 증설 (건설 시트 버튼 · 매장의 「+2석」 배지 공용). 성공하면 true */
  function tryExpandSeats(zoneId, wx = null, wy = null) {
    const res = expandZoneSeats(state, zoneId);
    if (res.ok) {
      flushEvents(); persistLocalSave(state); renderHud(); renderQuests(); syncCloud("save");
      return true;
    }
    const at = wx != null ? [wx, wy] : (() => { const s = seatExpansionInfo(state, zoneId)?.seats?.[0]; return s ? [s.x, s.y] : [WORLD_W / 2, 200]; })();
    if (res.reason === "gold") spawnFloat(at[0], at[1], "골드가 부족해요", "heart");
    else if (res.reason === "blocked") spawnToast("늘릴 자리에 가구가 있어요. 먼저 치워 주세요", "warn");
    return false;
  }

  /** 바닥·벽지 상점: 구역을 골라 바닥재를, 매장 전체에 벽지를 산다 */
  const SWATCH = {
    plain: "#F4F2EE", pastel: "repeating-conic-gradient(#F7E3D0 0 25%, #EBD5BE 0 50%) 0 0/14px 14px",
    wood: "repeating-linear-gradient(0deg, #D9AE84 0 9px, #C99A6E 9px 10px)",
    carpet: "radial-gradient(#C2B2DC 1px, transparent 1.5px) 0 0/12px 12px, linear-gradient(45deg, #D6C9EE 36%, transparent 36% 64%, #D6C9EE 64%) 6px 6px/12px 12px, linear-gradient(-45deg, #D6C9EE 36%, #E3D9F4 36% 64%, #D6C9EE 64%) 6px 6px/12px 12px",
    herringbone: "repeating-linear-gradient(45deg, #E9C9A0 0 6px, #CDA77F 6px 7px, #E3BE91 7px 13px, #CDA77F 13px 14px) 0 0/50% 100% no-repeat, repeating-linear-gradient(-45deg, #EDD2AE 0 6px, #CDA77F 6px 7px, #E3BE91 7px 13px, #CDA77F 13px 14px)",
    terrazzo: "radial-gradient(circle at 20% 30%, #E7A2A2 2px, transparent 3px), radial-gradient(circle at 70% 60%, #8FC9B5 2px, transparent 3px), radial-gradient(circle at 45% 80%, #F2C879 1.5px, transparent 2.5px), #EEE9E2",
    marble: "radial-gradient(circle, #D8CDEA 0 2px, #E2C58C 2px 3.2px, transparent 3.7px) -11px -11px/22px 22px, linear-gradient(90deg, #E6DAD3 0 1px, transparent 1px) 0 0/22px 22px, linear-gradient(#E6DAD3 0 1px, transparent 1px) 0 0/22px 22px, repeating-conic-gradient(#FAF6F2 0 25%, #F3E4E0 0 50%) 0 0/44px 44px",
    concrete: "radial-gradient(#B9B5AF 0.8px, transparent 1.2px) 0 0/6px 6px, #D6D3CE",
    oak_wide: "repeating-linear-gradient(0deg, #E3C9A6 0 15px, #D2B48D 15px 16px)",
    greige_tile: "linear-gradient(90deg, transparent 0 13px, #CFC7BC 13px 14px) 0 0/14px 14px, linear-gradient(transparent 0 13px, #CFC7BC 13px 14px) 0 0/14px 14px, #E6E0D7",
    rgb_tile: "linear-gradient(#8FE6F2 0 1.5px, transparent 1.5px) 0 0/14px 21px, linear-gradient(90deg, #7F7899 0 1px, transparent 1px) 0 0/7px 7px, linear-gradient(#7F7899 0 1px, transparent 1px) 0 0/7px 7px, #6E6788",
    checker_plate: "radial-gradient(#9C9790 1.2px, transparent 1.7px) 3px 3px/24px 24px, linear-gradient(90deg, #ABA59D 0 1px, transparent 1px) 0 0/24px 24px, linear-gradient(#ABA59D 0 1px, transparent 1px) 0 0/24px 24px, #D3CDC5",
    daecheong: "linear-gradient(#AE8460 0 2px, transparent 2px) 0 0/18px 18px, repeating-linear-gradient(90deg, #DCB78D 0 5px, #D4AD82 5px 6px)",
  };
  const WALL_SWATCH = {
    plain: "#F7F5F1", pastel: "linear-gradient(#F0E8F6 0 60%, #F1E1EC 60%)",
    stripe: "repeating-linear-gradient(90deg, #CFEBDF 0 6px, #FBF4E4 6px 14px)",
    dots: "radial-gradient(#F4D58A 2.5px, #FBF6EA 3px) 0 0/12px 12px",
    panel: "linear-gradient(#F3EBDD 0 35%, #C89D72 35%)",
    stars: "radial-gradient(#FFE8A6 1.5px, transparent 2px) 0 0/11px 11px, linear-gradient(transparent 0 62%, #B8ADE0 62%), #CEC5EE",
    greige: "#DCD5CB",
    white_wood: "repeating-linear-gradient(90deg, #F6F3EE 0 10px, #E4DFD7 10px 11px)",
    microcement: "radial-gradient(circle at 30% 40%, #D3CFC9 0 30%, transparent 60%), #E2DFDA",
    rgb_panel: "linear-gradient(transparent 0 62%, #A49CC6 62% 66%, transparent 66%), repeating-linear-gradient(90deg, #958EB2 0 12px, #A59EC0 12px 13px)",
    brick: "linear-gradient(transparent 0 70%, #8E8882 70%), linear-gradient(#F3E6DC 0 1px, transparent 1px) 0 0/16px 7px, linear-gradient(90deg, #F3E6DC 0 1px, transparent 1px) 0 0/16px 14px, #E8B8A4",
    hanok_lattice: "linear-gradient(90deg, #B48A64 0 1px, transparent 1px) 0 0/5px 100%, linear-gradient(transparent 0 72%, #C49A72 72%), #FBF4E4",
  };
  const LIGHT_SWATCH = {
    none: "#F1EEEA",
    warm: "radial-gradient(circle, #FFE6A0 0 28%, #F6E3B8 30% 45%, #FFF6E2 47%)",
    iron: "radial-gradient(circle at 50% 70%, #FFE2A8 0 22%, #3B3836 24% 46%, #F4EFE8 48%)",
    hanji: "radial-gradient(circle, #FFF3D6 0 30%, #7A5C45 32% 36%, #F7EEDB 38%)",
    rgb: "conic-gradient(#7FE3F0, #F49AD0, #B9A6F0, #9EE6B8, #7FE3F0)",
  };
  /** 건설 탭 카테고리 칩 — 선택은 기기에 기억한다 (뮤즈 제안 2026-12-05) */
  const BUILD_CATS = [["all", "전체"], ["furniture", "가구"], ["facility", "설비"], ["decor", "데코"], ["finish", "인테리어"]];
  const FURN_CAT = {
    induction: "facility", pro_cooler: "facility", self_kiosk: "facility", sound_panel: "facility", partition: "facility",
    partition2: "facility", white_noise: "facility", charger_station: "facility", air_purifier: "facility", self_ramen: "facility", vending: "facility",
    call_bell: "facility", print_station: "facility", blanket_box: "facility", night_pass_board: "decor",
    plant_pot: "decor", floor_lamp: "decor", garland_set: "decor", neon_sign: "decor", season_prop: "decor", golden_ladle: "decor",
  };
  function furnitureCategory(def) { return FURN_CAT[def.id] || (def.reqRankTier != null || def.category === "rug" ? "decor" : "furniture"); }
  const BUILD_CAT_KEY = "tv2.buildCategory";
  let buildCategory = (() => { try { const v = localStorage.getItem(BUILD_CAT_KEY); return BUILD_CATS.some(([id]) => id === v) ? v : "all"; } catch { return "all"; } })();
  function setBuildCategory(id) {
    buildCategory = id;
    try { localStorage.setItem(BUILD_CAT_KEY, id); } catch { /* 저장 불가 기기 */ }
  }
  function buildCategoryChips(onPick, { furnitureOnly = false } = {}) {
    const row = mk("div", "tv2-interior-chips tv2-build-cats");
    row.setAttribute("role", "group");
    row.setAttribute("aria-label", "건설 카테고리");
    for (const [id, name] of BUILD_CATS) {
      if (furnitureOnly && id === "finish") continue;
      const chip = mkBtn(name, id === buildCategory ? "is-mint" : "", () => { setBuildCategory(id); onPick(); });
      chip.setAttribute("aria-pressed", String(id === buildCategory));
      row.append(chip);
    }
    return row;
  }
  const showCat = (cat) => buildCategory === "all" || buildCategory === cat;
  /**
   * 가게 시트 분류 탭 (사용자 12-08 「카테고리 분류·필터링·긴 설명을 시각화」): 「전체」에 구역·설비·가구·바닥재가
   * 한 줄로 다 쏟아져 폰에서 2만 px였다 → 시트는 한 번에 한 분류만, 칩에 개수. 전체에서 찾기는 돋보기가 한다.
   * 꾸미기 모드 아래 가구 줄(buildCategory)과는 따로 기억한다.
   */
  const SHOP_CATS = [["zone", "구역"], ["furniture", "가구"], ["facility", "설비"], ["decor", "데코"], ["finish", "인테리어"]];
  const SHOP_CAT_KEY = "tv2.shopCategory";
  let shopCategory = (() => { try { const v = localStorage.getItem(SHOP_CAT_KEY); return SHOP_CATS.some(([id]) => id === v) ? v : "zone"; } catch { return "zone"; } })();
  function shopCategoryTabs(counts, onPick) {
    const row = mk("div", "tv2-seg tv2-shop-cats");
    row.setAttribute("role", "tablist");
    row.setAttribute("aria-label", "가게 분류");
    for (const [id, name] of SHOP_CATS) {
      const chip = mkBtn("", id === shopCategory ? "is-on" : "", () => {
        if (id === shopCategory) return;
        shopCategory = id;
        try { localStorage.setItem(SHOP_CAT_KEY, id); } catch { /* 저장 불가 기기 */ }
        onPick();
      });
      chip.setAttribute("role", "tab");
      chip.setAttribute("aria-selected", String(id === shopCategory));
      chip.append(mk("span", null, name));
      if (counts[id] != null) chip.append(mk("small", "tv2-cat-count", String(counts[id])));
      row.append(chip);
    }
    return row;
  }

  // ── 아이템 검색 (배치 탭·꾸미기 공용, 12-08 사용자 「아이템 늘어나기 전에 검색」) ──
  // 이름 부분 일치 · 초성(ㅅㅍ → 소파) · 용도 태그. 글자를 칠 때마다 화면을 다시 그리지 않고 제자리에서 거른다 (한글 조합 입력이 끊기지 않게)
  const itemQuery = { furn: "", dress: "" };
  const searchOpen = { furn: false, dress: false };
  const itemPins = loadPins(globalThis.localStorage);
  const CAT_NAME = Object.fromEntries(BUILD_CATS);
  function furnTags(def) {
    return [CAT_NAME[furnitureCategory(def)], def.category === "rug" ? "러그 카펫" : "", ...(def.stats || []), def.desc];
  }
  /**
   * 돋보기 버튼 하나. 누르면 host 줄(칩·탭 줄)의 다른 것들이 잠깐 숨고 그 자리에 검색칸이 열린다 — 새 줄을 만들지 않아 아래 내용이 밀리지 않는다
   * (12-08 사용자 「공간 많이 쓰지 말고 검색 버튼 하나로」). 다시 누르면 닫히고 검색어도 지운다. onFilter 는 글자가 바뀔 때마다 제자리 거르기
   */
  function itemSearchBox(kind, onFilter, placeholder, host) {
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "tv2-mini-btn tv2-search-toggle";
    toggle.setAttribute("aria-label", "검색");
    toggle.append(iconEl("search", 1));
    const row = mk("div", "tv2-search-row");
    const input = document.createElement("input");
    input.type = "search";
    input.className = "tv2-input tv2-search-input";
    input.dataset.search = kind;
    input.placeholder = placeholder;
    input.setAttribute("aria-label", placeholder);
    input.autocomplete = "off";
    input.enterKeyHint = "search";
    input.value = itemQuery[kind];
    const sync = () => {
      const on = searchOpen[kind] || Boolean(itemQuery[kind]);
      host.classList.toggle("is-searching", on);
      toggle.setAttribute("aria-expanded", String(on));
      toggle.setAttribute("aria-pressed", String(on));
      toggle.setAttribute("aria-label", on ? "검색 닫기" : "검색");
    };
    input.addEventListener("input", () => { itemQuery[kind] = input.value; sync(); onFilter(); });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && input.value) { e.stopPropagation(); input.value = ""; itemQuery[kind] = ""; sync(); onFilter(); }
    });
    // 빈 검색칸에서 다른 데를 누르면 저절로 닫혀 원래 줄(꾸미기 버튼·칩)이 돌아온다
    input.addEventListener("blur", () => {
      if (itemQuery[kind] || !searchOpen[kind]) return;
      searchOpen[kind] = false;
      sync();
    });
    toggle.addEventListener("pointerdown", (e) => e.preventDefault()); // 돋보기를 누를 때 검색칸 포커스를 빼앗지 않게 (blur 로 닫혔다 다시 열리지 않게)
    toggle.addEventListener("click", () => {
      searchOpen[kind] = !(searchOpen[kind] || itemQuery[kind]);
      if (!searchOpen[kind] && itemQuery[kind]) { input.value = ""; itemQuery[kind] = ""; onFilter(); }
      sync();
      if (searchOpen[kind]) input.focus({ preventScroll: true });
    });
    row.append(input);
    host.append(row, toggle);
    sync();
    return { toggle, row, input };
  }
  /** 다시 그린 뒤에도 치던 검색칸에 그대로 이어 치게 (꾸미기 모드 하단 줄은 자주 다시 그려진다) */
  function keepSearchFocus(scope, render) {
    const el = document.activeElement;
    const kind = el?.dataset?.search && scope.contains(el) ? el.dataset.search : null;
    const caret = kind ? el.selectionStart : null;
    render();
    if (!kind) return;
    const again = scope.querySelector(`input[data-search="${kind}"]`);
    if (again) { again.focus({ preventScroll: true }); try { again.setSelectionRange(caret, caret); } catch { /* type=search 일부 브라우저 */ } }
  }
  function pinButton(id, label, onChange) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "tv2-pin-btn";
    const paint = () => {
      const on = itemPins.furn.includes(id);
      b.setAttribute("aria-pressed", String(on));
      b.setAttribute("aria-label", on ? `${label} 즐겨찾기 빼기` : `${label} 즐겨찾기`);
      b.title = on ? "즐겨찾기 빼기" : "즐겨찾기 (맨 앞에 고정)";
    };
    b.append(iconEl("pin", 1));
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      togglePin(itemPins, "furn", id);
      savePins(globalThis.localStorage, itemPins);
      paint();
      onChange();
    });
    paint();
    return b;
  }
  let interiorArea = "lobby";
  function previewFinish(areaId, styleId, kind = null) {
    enterBuildMode();
    if (!decoration) return;
    decoration.preview = kind ? { kind, areaId, styleId } : { areaId, styleId };
    const r = ZONES.find((z) => z.id === areaId)?.rect;
    if (r) renderer.centerOn(r.x + r.w / 2, r.y + r.h / 2);
    renderBuildBar();
  }

  /** 가게 › 데코 세부: all / rug / prop / rank */
  let decorSub = "all";
  /** 경영 시트 소분류: today / trend / grow / ops */
  let statsView = "today";
  /** 매점 시트: 「판매 중」 / 「개발 가능」 */
  let menuView = "sell";
  /** 인테리어 안 「바닥 · 벽지 · 조명」 중 지금 보는 것 (세 목록을 한 줄로 쌓지 않는다) */
  let interiorPart = "floor";
  function renderInteriorShop(body) {
    const head = document.createElement("h3");
    head.className = "tv2-section-title";
    head.id = "tv2-interior-title";
    head.textContent = `바닥, 벽지, 조명 시공 (인테리어 +${interiorDecor(state)}점)`;
    const areas = interiorAreas().filter((a) => a.id === "lobby" || state.unlockedZones.includes(a.id));
    if (!areas.some((a) => a.id === interiorArea)) interiorArea = "lobby";
    if (interiorPart === "light" && interiorArea === "lobby") interiorArea = areas.find((a) => a.id !== "lobby")?.id || "lobby";
    // 바닥 · 벽지 · 조명 나눔 탭
    const parts = mk("div", "tv2-seg tv2-interior-parts");
    parts.setAttribute("role", "tablist");
    for (const [id, name, n] of [["floor", "바닥", FLOOR_STYLES.length], ["wall", "벽지", WALL_STYLES.length], ["light", "조명", LIGHT_STYLES.length]]) {
      const b = mkBtn("", id === interiorPart ? "is-on" : "", () => { if (id !== interiorPart) { interiorPart = id; renderSheet(); } });
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", String(id === interiorPart));
      b.append(mk("span", null, name), mk("small", "tv2-cat-count", String(n)));
      parts.append(b);
    }
    // 구역 고르기 (벽지는 매장 전체라 없음, 조명은 로비 없음)
    const chips = document.createElement("div");
    chips.className = "tv2-interior-chips tv2-area-chips";
    for (const a of areas) {
      if (interiorPart === "light" && a.id === "lobby") continue;
      const cur = interiorPart === "light" ? LIGHT_STYLES.find((l) => l.id === lightOf(state, a.id)) : FLOOR_STYLES.find((f) => f.id === floorOf(state, a.id));
      const sw = interiorPart === "light" ? LIGHT_SWATCH[cur?.id] : SWATCH[cur?.id];
      const chip = mkBtn("", a.id === interiorArea ? "is-mint" : "", () => { interiorArea = a.id; renderSheet(); });
      chip.title = `${a.name}, 지금은 ${cur?.name || ""}`;
      chip.append(Object.assign(mk("i", "tv2-area-dot"), { style: `background:${sw || "#eee"}` }), mk("span", null, a.name));
      chips.append(chip);
    }
    /** 색 견본 타일: 견본 · 이름 · 값 · 데코 점수만. 긴 설명은 길게 누르거나 마우스를 올리면 (title) */
    const tile = (name, price, decor, desc, swatch, current, onPreview, def = null) => {
      const locked = def && !styleUnlocked(state, def);
      const t = document.createElement("button");
      t.type = "button";
      t.className = "tv2-swatch-tile" + (current ? " is-current" : "") + (locked ? " is-locked" : "") + (def?.premium ? " is-premium" : "");
      t.title = `${name}. ${desc}${locked ? `. ${styleLockText(def)}` : ""}`;
      t.setAttribute("aria-label", `${name}, ${price ? `${price.toLocaleString("ko-KR")}G` : "무료"}, 데코 +${decor || 0}${current ? ", 사용 중" : ""}${locked ? `, ${styleLockText(def)}` : ""}. ${desc}`);
      t.disabled = upstairs() || locked;
      const sw = mk("i", "tv2-swatch-tile-sw");
      sw.style.background = swatch;
      if (current) sw.append(mk("b", "tv2-swatch-tag", "사용 중"));
      else if (def?.premium) sw.append(mk("b", "tv2-swatch-tag is-premium", "프리미엄"));
      if (locked) sw.append(Object.assign(mk("span", "tv2-swatch-lock"), { innerHTML: iconSVG("lock", 1) }));
      const meta = mk("span", "tv2-swatch-meta");
      meta.append(mk("strong", null, name), mk("span", "tv2-swatch-price", price ? `${price.toLocaleString("ko-KR")}G` : "무료"));
      if (decor) meta.append(mk("span", "tv2-swatch-decor", `+${decor}`));
      t.append(sw, meta);
      t.addEventListener("click", onPreview);
      return t;
    };
    const area = areas.find((a) => a.id === interiorArea);
    const note = mk("p", "tv2-interior-note", "");
    const grid = mk("div", "tv2-swatch-grid");
    if (interiorPart === "floor") {
      note.textContent = `${area.name} 바닥 ${area.tiles}칸. 넓을수록 시공비가 비싸요`;
      for (const f of FLOOR_STYLES) grid.append(tile(f.name, floorPrice(f.id, interiorArea), f.decor, f.desc, SWATCH[f.id], floorOf(state, interiorArea) === f.id, () => previewFinish(interiorArea, f.id), f));
    } else if (interiorPart === "wall") {
      note.textContent = "벽지는 매장 전체에 발라요";
      for (const w of WALL_STYLES) grid.append(tile(w.name, wallPrice(w.id), w.decor, w.desc, WALL_SWATCH[w.id], wallOf(state) === w.id, () => previewFinish(null, w.id), w));
    } else if (interiorArea === "lobby") {
      note.textContent = "조명은 구역마다 달아요. 구역을 열면 고를 수 있어요";
    } else {
      note.textContent = `${area.name} 조명. 밤이 되면 분위기가 달라져요`;
      for (const l of LIGHT_STYLES) grid.append(tile(l.name, lightPrice(l.id), l.decor, l.desc, LIGHT_SWATCH[l.id], lightOf(state, interiorArea) === l.id, () => previewFinish(interiorArea, l.id, "light"), l));
    }
    // 프리미엄 세트: 한 줄만 (완성했으면 완성, 아니면 규칙)
    const done = completedSet(state);
    const setNote = mk("p", "tv2-interior-note", done
      ? `${done.name} 세트 완성! (인테리어 +${SET_BONUS})`
      : `프리미엄 세트: 벽 + 한 구역의 바닥과 조명을 같은 라인(${PREMIUM_SETS.map((x) => x.name).join(", ")})으로 맞추면 인테리어 +${SET_BONUS}`);
    body.append(head, parts, ...(interiorPart === "wall" ? [] : [chips]), note, grid, setNote);
  }

  // ── 연타 방지 (12-11 검수 5-5) ──
  // 돈·재화를 쓴 탭이 시트를 다시 그리면, 0.35초 동안 시트 안 입력을 버린다.
  // 더블탭의 두 번째 탭이 방금 새로 생긴 다른 버튼(강화 한 번 더·해고)에 떨어지지 않게 하는 공통 장치. 버튼마다 넣지 않는다.
  const SPEND_GUARD_MS = 350;
  let sheetRenderSeq = 0;
  let sheetGuardUntil = 0;
  const spendSig = () => `${state.gold}|${state.hearts}|${state.meta?.coupons || 0}`;
  {
    const sheetEl = document.getElementById("tv2-sheet");
    const swallow = (e) => {
      if (performance.now() < sheetGuardUntil) { e.stopImmediatePropagation(); e.preventDefault(); return true; }
      return false;
    };
    sheetEl?.addEventListener("pointerdown", swallow, true);
    sheetEl?.addEventListener("click", (e) => {
      if (swallow(e)) return;
      const seq = sheetRenderSeq;
      const sig = spendSig();
      // 이 탭의 처리가 다 끝난 직후(마이크로태스크는 버튼 처리보다 먼저 돌 수 있어 타이머로): 시트가 다시 그려졌고 재화가 바뀌었으면 잠깐 막는다
      setTimeout(() => { if (sheetRenderSeq !== seq && spendSig() !== sig) sheetGuardUntil = performance.now() + SPEND_GUARD_MS; });
    }, true);
  }

  function renderSheet() {
    sheetRenderSeq += 1;
    const title = document.getElementById("tv2-sheet-title");
    const body = document.getElementById("tv2-sheet-body");
    if (!title || !body || !activeTab) return;
    if (activeTab !== "wardrobe" && activeTab !== "profile") idleChibi?.stop();
    body.replaceChildren();
    // 제목줄 오른쪽 도구 칸 (가게 탭의 배치 모드·돋보기). 탭마다 새로 채운다
    const sheetTools = document.getElementById("tv2-sheet-tools");
    sheetTools?.replaceChildren();
    if (activeTab === "build") {
      title.textContent = "가게 꾸리기";
      const zHead = document.createElement("h3");
      zHead.className = "tv2-section-title";
      zHead.textContent = `구역 넓히기와 자리 늘리기 (최대 ${TOTAL_SEAT_SLOTS}석)`;
      const zNote = infoNote("build-plus", "바닥 + = 좌석 증설 자리", "가구가 놓여 있으면 옮긴 뒤 좌석을 늘릴 수 있어요.");
      const zGrid = document.createElement("div");
      zGrid.className = "tv2-grid";
      for (const z of ZONES) {
        const unlocked = state.unlockedZones.includes(z.id);
        const tier = state.zonePcTier[z.id] || 1;
        const upgCost = pcUpgradeCost(z, tier);
        const card = document.createElement("div");
        card.className = "tv2-item-card";
        const [zDesc, zStats] = splitDescStats(z.desc);
        const zoneFacts = zStats.map((x) => statChip(x, "", /임대료/.test(x) ? "store" : /시간당/.test(x) ? "gold" : "")).join("");
        // 다음 PC 단계: Lv.1 → Lv.2 요금·고장률 비교 (글 대신 화살표 칩)
        const tierFacts = unlocked && tier < 3
          ? `<div class="tv2-stat-row tv2-tier-next"><b>Lv.${tier} → Lv.${tier + 1}</b>${statChip(`요금 ×${BALANCE.pcTierFeeMult[tier]}`, "is-up", "gold")}${statChip(`고장 ${Math.round(BALANCE.bluescreenChance[tier] * 100)}%`, "is-down", "wrench")}${statChip("전기·유지비 ↑", "is-down", "bolt")}</div>`
          : "";
        card.innerHTML = `<div class="tv2-item-head"><span>${z.name} (${unlocked ? activeZoneSeats(state, z).length : z.seats.length}/${zoneSeatSlots(z).length}석)</span><span>${unlocked ? `PC Lv.${tier}` : z.cost + "G"}</span></div><p>${zDesc}</p><div class="tv2-stat-row">${zoneFacts}</div>${zoneNoiseChips(z.id)}${tierFacts}`;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "tv2-btn" + (unlocked ? " is-mint" : "");
        if (!unlocked) {
          btn.textContent = `구역 해금 (${z.cost} G)`;
          btn.disabled = state.gold < z.cost || scenarioRule(state, "noZone");
          if (scenarioRule(state, "noZone")) btn.setAttribute("aria-label", "이 시나리오에서는 구역을 늘릴 수 없어요");
          else goldShort(btn, z.cost);
          // 매장 바닥의 구역 표지와 같은 규칙: 영업 준비 중에만, 밀어서 확정 (12-11 검수 5-1. 시트 뒤 플로팅 글자는 안 보여 토스트로 알린다)
          btn.addEventListener("click", () => {
            if (state.dayPhase === "open") { spawnToast("구역 구매는 영업 준비 시간에 할 수 있어요", "warn"); return; }
            confirmZoneBuy(z.id, WORLD_W / 2, 200, () => {
              if (unlockZone(state, z.id).ok) {
                flushEvents(); persistLocalSave(state); renderHud(); renderQuests(); renderSheet(); syncCloud("save");
              }
            });
          });
        } else if (tier < 3) {
          btn.textContent = `PC Lv.${tier + 1} 업그레이드 (${upgCost} G)`;
          btn.disabled = state.gold < upgCost;
          goldShort(btn, upgCost);
          btn.addEventListener("click", () => {
            if (upgradeZonePcs(state, z.id).ok) {
              flushEvents(); persistLocalSave(state); renderHud(); renderQuests(); renderSheet();
            }
          });
        } else {
          btn.textContent = "최고급 골드 PC ★";
          btn.disabled = true;
        }
        card.append(btn);
        // 장기 스케일링: 장비 노후도 + 정비 (등급 1단계부터 낡는다)
        if (unlocked && (scalingSummary(state).wears || wearRatio(state, z.id) > 0)) {
          const wr = wearRatio(state, z.id);
          const wb = document.createElement("button");
          wb.type = "button";
          wb.className = "tv2-btn";
          const cost = zoneServiceCost(state, z.id);
          if (!canService(state, z.id)) {
            wb.textContent = `장비 상태 ${wearLabel(wr)} (${Math.round(wr * 100)}%). 새 장비면 손님 만족 +2`;
            wb.disabled = true;
          } else {
            wb.textContent = `장비 정비 ${fmtG(cost)} (지금 ${Math.round(wr * 100)}%, 고장 ${wearBluescreenMult(state, z.id).toFixed(1)}배)`;
            wb.disabled = state.gold < cost;
            goldShort(wb, cost);
            wb.addEventListener("click", () => {
              if (serviceZonePcs(state, z.id).ok) { flushEvents(); persistLocalSave(state); renderHud(); renderSheet(); }
            });
          }
          card.append(wb);
        }
        if (unlocked) {
          const info = seatExpansionInfo(state, z.id);
          if (info && info.max > 0) {
            const sb = document.createElement("button");
            sb.type = "button";
            sb.className = "tv2-btn";
            if (info.maxed) {
              sb.textContent = "좌석 증설 완료";
              sb.disabled = true;
            } else {
              sb.textContent = `자리 ${info.seats.length}석 늘리기 ${info.cost.toLocaleString("ko-KR")}G. 손님이 ${Math.round(BALANCE.seatExpansion.spawnPerStep * 100)}% 더 오고, 자리마다 전기세와 유지비가 붙어요`;
              sb.disabled = state.gold < info.cost;
              goldShort(sb, info.cost);
              sb.addEventListener("click", () => {
                if (state.dayPhase === "open") { spawnToast("좌석 증설은 영업 준비 시간에 할 수 있어요", "warn"); return; }
                confirmSeatExpand(z.id, WORLD_W / 2, 200, () => { if (tryExpandSeats(z.id)) renderSheet(); });
              });
            }
            card.append(sb);
          }
          card.append(renderThemeRow(z));
        }
        zGrid.append(card);
      }

      const fHead = document.createElement("h3");
      fHead.className = "tv2-section-title";
      const coupons = state.meta?.coupons || 0;
      fHead.textContent = `인테리어 가구 직접 배치 (인테리어 점수 ${computeDecorScore(state)}점)${coupons ? ` · 무료 쿠폰 ${coupons}장` : ""}`;
      const fGrid = document.createElement("div");
      fGrid.className = "tv2-grid";
      const furnCards = [];
      // 카드는 보이는 분류·검색 결과만 그때 만든다 (12-11 검수 5-6: 59장을 다 만들면 HTML 82만 자·2,700 노드)
      const buildFurnCard = (item) => {
        const unlockedItem = isFurnitureUnlocked(state, item);
        const card = document.createElement("div");
        card.className = "tv2-item-card" + (item.reward ? " tv2-achv-card" + (unlockedItem ? "" : " is-hidden") : "");
        // 긴 설명은 카드에 쓰지 않고 3D 미리보기 창·마우스 올림(title)으로 (사용자 12-08 「텍스트가 너무 많다」). 카드엔 효과 칩만
        const chipsHtml = `<div class="tv2-stat-row">${item.decor ? statChip(`데코 +${item.decor}`, "is-key", "star") : ""}${(Array.isArray(item.stats) ? item.stats : []).map((s, i) => `<span class="tv2-stat-chip${i === 0 && item.reqRankTier != null ? " tv2-set-chip" : ""}">${s}</span>`).join("")}</div>`;
        // 이미 산 가구인지 보이게 보유 수량 표시 (뮤즈 오후 제보: 산 가구도 재구매 버튼만 켜져 보임)
        const owned = state.placedFurniture.filter((f) => f.itemId === item.id).length;
        const ownedHtml = owned ? ` <span class="tv2-owned-tag">보유 ${owned}개</span>` : "";
        card.innerHTML = `<div class="tv2-item-head"><span>${item.name}${ownedHtml}</span><span>${item.cost ? `${item.cost}G` : "무료"}</span></div>${chipsHtml}`;
        card.title = item.desc;
        card.querySelector(".tv2-item-head > span:last-child").append(pinButton(item.id, item.name, () => filterFurn()));
        const thumbBtn = document.createElement("button");
        thumbBtn.type = "button";
        thumbBtn.className = "tv2-furn-thumb";
        thumbBtn.setAttribute("aria-label", `${item.name} 3D 크게 보기`);
        thumbBtn.append(furnThumbImg(item.id, state.seasonIndex || 0, 160, 112), mk("span", "tv2-furn-thumb-tag", "3D 보기"));
        thumbBtn.addEventListener("click", () => openFurniturePreviewModal(item));
        card.prepend(thumbBtn);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "tv2-btn is-pink";
        if (!unlockedItem && item.reqRankTier != null) {
          const rk = SHOP_RANKS.find((r) => r.tier === item.reqRankTier);
          btn.textContent = `「${rk?.name || "상위"}」 등급`;
          btn.setAttribute("aria-label", `가게 등급 「${rk?.name || "상위"}」에서 열려요`);
          btn.disabled = true;
          card.classList.add("tv2-rank-locked");
        } else if (!unlockedItem) {
          const src = ACHIEVEMENTS.find((a) => a.reward?.id === item.id || a.reward?.also?.id === item.id);
          btn.textContent = "업적 보상";
          if (src) btn.title = `업적 「${src.cat === "hidden" ? "???" : src.title}」을 달성하면 받아요`;
          btn.disabled = true;
        } else if (furnitureLimit(state, item) && owned >= furnitureLimit(state, item)) {
          btn.textContent = "배치됨";
          btn.title = "이미 놓았어요. 꾸미기 모드에서 옮길 수 있어요";
          btn.disabled = true;
        } else if (!item.cost) {
          btn.textContent = "배치";
        } else {
          btn.textContent = coupons ? "쿠폰 배치" : owned ? "더 놓기" : "배치";
          btn.disabled = !coupons && state.gold < item.cost;
          goldShort(btn, item.cost);
        }
        btn.disabled ||= upstairs();
        btn.addEventListener("click", () => enterBuildMode(item.id));
        card.append(btn);
        return card;
      };
      for (const item of FURNITURE_CATALOG) {
        if ((item.anniv || item.award) && !isFurnitureUnlocked(state, item)) continue; // 기념 액자와 시상식 트로피는 받은 것만 보인다
        furnCards.push({ def: item, el: null });
      }
      const fHeadText = fHead.textContent;
      const fEmpty = mk("p", "tv2-search-empty", "");
      // 데코 안 세부 칩: 러그 · 소품 · 등급 세트 (사용자 12-08 데코 31개가 한 줄로 길다)
      const decorKind = (def) => (def.reqRankTier != null ? "rank" : def.category === "rug" && def.id !== "garland_set" ? "rug" : "prop");
      const decorChips = mk("div", "tv2-chips tv2-decor-sub");
      decorChips.setAttribute("role", "group");
      decorChips.setAttribute("aria-label", "데코 세부 분류");
      const decorDefs = furnCards.filter((x) => furnitureCategory(x.def) === "decor");
      for (const [id, label] of [["all", "전체"], ["rug", "러그"], ["prop", "소품"], ["rank", "등급 세트"]]) {
        const n = id === "all" ? decorDefs.length : decorDefs.filter((x) => decorKind(x.def) === id).length;
        const c = mkBtn("", "tv2-chip", () => { decorSub = id; filterFurn(); });
        c.dataset.sub = id;
        c.append(mk("span", null, label), mk("small", "tv2-cat-count", String(n)));
        decorChips.append(c);
      }
      const buildOther = document.createElement("div");
      buildOther.className = "tv2-contents";
      // 검색 중엔 가구 결과만 (구역·설비·마감재 칸은 잠깐 접는다). 핀 꽂은 가구는 늘 맨 앞
      function filterFurn() {
        const q = itemQuery.furn;
        const order = searchItems(furnCards, q, { nameOf: (x) => x.def.name, tagsOf: (x) => furnTags(x.def), isPinned: (x) => itemPins.furn.includes(x.def.id) });
        const inDecor = !q && shopCategory === "decor";
        const shown = new Set(q ? order : order.filter((x) => furnitureCategory(x.def) === shopCategory && (!inDecor || decorSub === "all" || decorKind(x.def) === decorSub)));
        for (const x of order) if (shown.has(x)) fGrid.append(x.el ||= buildFurnCard(x.def));
        for (const x of furnCards) { if (!x.el) continue; x.el.hidden = !shown.has(x); if (!shown.has(x)) fGrid.append(x.el); }
        decorChips.hidden = !inDecor;
        for (const c of decorChips.children) c.setAttribute("aria-pressed", String(c.dataset.sub === decorSub));
        // 등급 세트는 세트마다 제목 줄 (세트 이름 · 여는 등급 · 잠김)
        fGrid.querySelectorAll(".tv2-decor-set-head").forEach((h) => h.remove());
        // 세트 머리줄이 있을 땐 카드마다 되풀이되던 세트 이름 칩은 숨긴다 (검색 결과에선 보인다)
        fGrid.querySelectorAll(".tv2-set-chip").forEach((c) => { c.hidden = inDecor; });
        if (inDecor) {
          let lastTier = null;
          for (const x of order) {
            if (!shown.has(x) || x.def.reqRankTier == null || x.def.reqRankTier === lastTier) continue;
            lastTier = x.def.reqRankTier;
            const rk = SHOP_RANKS.find((r) => r.tier === lastTier);
            const locked = !isFurnitureUnlocked(state, x.def);
            const h = mk("div", "tv2-decor-set-head" + (locked ? " is-locked" : ""));
            if (locked) h.append(iconEl("lock", 1));
            h.append(mk("strong", null, x.def.stats?.[0] || "등급 세트"), mk("span", "tv2-tag", `「${rk?.name || "상위"}」${locked ? "에서 열려요" : " 등급"}`));
            x.el.before(h);
          }
        }
        buildOther.hidden = Boolean(q);
        // 검색은 분류와 상관없이 전체에서 찾는다 (분류 탭 줄은 검색칸으로 바뀐다)
        fHead.hidden = fGrid.hidden = !q && (shopCategory === "zone" || shopCategory === "finish");
        fHead.textContent = q ? `가구 검색 결과 ${shown.size}개` : fHeadText;
        fEmpty.hidden = !q || shown.size > 0;
        fEmpty.textContent = `「${q}」에 맞는 가구가 없어요. 이름 일부나 초성(ㅅㅍ), 용도(조명, 러그)로 찾아보세요`;
      }
      // 자동화 업그레이드 & 2층 복합 놀이공간 확장 섹션
      const eHead = document.createElement("h3");
      eHead.className = "tv2-section-title";
      eHead.textContent = "자동화 설비와 위층";
      const eGrid = document.createElement("div");
      eGrid.className = "tv2-grid";

      // 1) 무인 결제 키오스크 카드 (초반 수동 정산 → 자동 정산)
      const kCard = document.createElement("div");
      kCard.className = "tv2-item-card";
      kCard.dataset.recoTarget = "kiosk"; // 「다음 추천」의 보러 가기가 여기로 내려온다
      const autoOn = hasAutoCheckout(state);
      const kCost = BALANCE.autoKioskCost || 450;
      kCard.innerHTML = `<div class="tv2-item-head"><span>무인 결제 키오스크</span><span>${autoOn ? "가동 중" : `${kCost}G`}</span></div><p>손님이 자리에서 일어나면 카운터를 거치지 않고 요금이 알아서 정산돼요. 매니저를 고용해도 똑같이 자동 정산돼요.</p>`;
      const kBtn = document.createElement("button");
      kBtn.type = "button";
      kBtn.className = "tv2-btn" + (autoOn ? " is-mint" : "");
      kBtn.textContent = autoOn ? "자동 정산 가동 중 ✓" : `키오스크 구매 (${kCost} G)`;
      kBtn.disabled = autoOn || state.gold < kCost;
      goldShort(kBtn, kCost);
      kBtn.addEventListener("click", () => {
        if (buyAutoKiosk(state).ok) {
          flushEvents(); persistLocalSave(state); renderHud(); renderSheet();
        }
      });
      kCard.append(kBtn);
      eGrid.append(kCard);

      // 2) 2층 복합 놀이공간 해금/이동 카드
      const f2Open = isFloor2Unlocked(state);
      const f2Card = document.createElement("div");
      f2Card.className = "tv2-item-card";
      const reqLv = floor2LevelRequired();
      f2Card.innerHTML = `<div class="tv2-item-head"><span>2층 복합 놀이공간</span><span>${f2Open ? "오픈 완료" : `Lv.${reqLv} · ${FLOOR2_UNLOCK_COST}G`}</span></div><p>가챠샵, 인형뽑기, 레트로 오락실, 코인노래방이 있는 2층을 열어요.</p>`;
      const f2Btn = document.createElement("button");
      f2Btn.type = "button";
      f2Btn.className = "tv2-btn is-lavender";
      if (f2Open) {
        f2Btn.textContent = state.activeFloor === 2 ? "1층 PC방으로 이동" : "2층 놀이공간 방문하기";
        f2Btn.addEventListener("click", () => {
          const to = state.activeFloor === 2 ? 1 : 2;
          switchFloor(state, to);
          renderer.resetSmartCamera();
          closeSheet();
          renderHud();
          spawnToast(to === 2 ? "2층 복합 놀이공간" : "1층 PC방", "star");
        });
      } else {
        const chk = canUnlockFloor2(state);
        const f2Lock = featureLock(state, "floor2");
        f2Btn.textContent = f2Lock?.reason === "level"
          ? `매장 Lv.${reqLv} 필요 (지금 Lv.${state.level})`
          : f2Lock?.reason === "day"
            ? `${f2Lock.day}일째에 열려요 (지금 ${state.day || 1}일째)`
            : `2층 확장 공사 (${FLOOR2_UNLOCK_COST} G)`;
        f2Btn.disabled = !chk.ok;
        f2Btn.addEventListener("click", () => {
          if (unlockFloor2(state).ok) {
            flushEvents(); persistLocalSave(state); renderHud(); renderSheet();
          }
        });
      }
      f2Card.append(f2Btn);
      eGrid.append(f2Card);

      // 3) 3층 프로층: 지역 대표에 스튜디오, 전국구에 아레나 (제미나이 3D 모델)
      const rankTier = shopRankTier(state);
      for (const z of RANK_FLOOR_ZONES) {
        const built = isRankZoneBuilt(state, z.id);
        const active = isRankZoneActive(state, z.id);
        const card = document.createElement("div");
        card.className = "tv2-item-card";
        const tag = built ? (active ? "운영 중" : "쉬는 중") : rankTier < z.reqTier ? `${z.rankName} 등급` : `${z.cost.toLocaleString("ko-KR")}G`;
        const last = state.floors?.[3]?.lastBy?.[z.id];
        const tourneyNote = z.id === "esports_arena" && built
          ? (isTournamentDay(state) ? `. 오늘은 ${gameDef(LEAGUE_GAME).name} 대회 날이에요` : `. ${gameDef(LEAGUE_GAME).name} 대회까지 ${TOURNAMENT_EVERY - ((state.day || 1) % TOURNAMENT_EVERY)}일 남았어요`)
          : "";
        const xinfo = rankExpandInfo(state, z.id);
        const isStudio = z.id === "streaming_studio";
        const sizeText = isStudio ? `${built ? rankSeatCount(state, z.id) : z.baseSeats}/${z.seats.length}부스` : `${z.seats.length}석, 관람석 ${built ? standSeatCount(state) : STAND_ROW_SEATS_UI}석`;
        const upkeepNow = z.upkeep + (xinfo?.level || 0) * z.expand.upkeep;
        // 관객 매출 (응원 간식 = 매점 매출, 우리 팀 굿즈 = 기타): 대회 날에 몰린다
        const sideSales = (state.floors?.[3]?.lastSnack || 0) + (state.floors?.[3]?.lastMerch || 0);
        card.innerHTML = `<div class="tv2-item-head"><span>3층 ${z.name} (${sizeText})</span><span>${tag}</span></div>`
          + `<div class="tv2-stat-row"><span class="tv2-stat-chip">시간당 ${z.hourly}G</span>${isStudio ? "" : `<span class="tv2-stat-chip">관객 입장료와 간식, 굿즈</span>`}<span class="tv2-stat-chip">유지비 ${upkeepNow}G/일</span>${built && last != null ? `<span class="tv2-stat-chip">어제 ${last.toLocaleString("ko-KR")}G</span>` : ""}${built && !isStudio && sideSales > 0 ? `<span class="tv2-stat-chip">어제 간식·굿즈 ${sideSales.toLocaleString("ko-KR")}G</span>` : ""}</div>`
          + `<p>${z.perk}${tourneyNote}</p>`;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "tv2-btn is-lavender";
        if (built || rankTier >= z.reqTier) {
          btn.textContent = state.activeFloor === 3 ? "3층 보는 중" : built ? "3층 프로층 가기" : "3층에서 공사하기";
          btn.disabled = state.activeFloor === 3 || Boolean(decoration);
          btn.addEventListener("click", () => {
            if (!switchFloor(state, 3).ok) return;
            renderer.resetSmartCamera();
            closeSheet();
            renderHud();
            spawnToast(FLOOR_TOAST[3], "star");
          });
        } else {
          btn.textContent = `${z.rankName} 등급에 열려요`;
          btn.disabled = true;
        }
        card.append(btn);
        // 증설 버튼 (지은 뒤에만): 스튜디오 방송 부스 +2 · 아레나 관람석 +8
        if (built && xinfo) {
          const xb = document.createElement("button");
          xb.type = "button";
          xb.className = "tv2-btn is-mint";
          const what = isStudio ? `방송 부스 +${xinfo.step}` : `관람석 +${xinfo.step}석`;
          xb.textContent = xinfo.maxed ? `${isStudio ? "방송 부스" : "관람석"} 최대` : `${what} 늘리기 ${xinfo.cost.toLocaleString("ko-KR")}G (유지비 +${z.expand.upkeep}G)`;
          xb.disabled = xinfo.maxed || !active || state.gold < xinfo.cost || state.dayPhase === "open";
          if (!xinfo.maxed) goldShort(xb, xinfo.cost);
          xb.addEventListener("click", () => {
            const res = expandRankZone(state, z.id);
            if (res.ok) { flushEvents(); persistLocalSave(state); renderHud(); renderSheet(); playChime("level"); }
          });
          card.append(xb);
        }
        // 아레나 매대 응원 메뉴: 조리 없이 경기 중 관객이 사 먹음 (재료비 빼면 거의 본전, 관객·굿즈 보너스)
        if (built && !isStudio) card.append(stallGrid());
        eGrid.append(card);
      }

      // 2층 해금 시 4종 시설 업그레이드 카드 표시
      if (f2Open) {
        const f2Data = state.floors?.[2]?.facilities || {};
        for (const fac of FLOOR2_FACILITIES) {
          const lv = f2Data[fac.id] || 0;
          const cost = facilityUpgradeCost(fac, lv);
          const fc = document.createElement("div");
          fc.className = "tv2-item-card";
          fc.innerHTML = `<div class="tv2-item-head"><span>2F ${fac.name}</span><span>${lv ? `Lv.${lv}/${fac.maxLv}` : `${cost}G`}</span></div><p>${fac.desc} (유지비 ${fac.upkeep * Math.max(1, lv)}G/일)</p>`;
          const fb = document.createElement("button");
          fb.type = "button";
          fb.className = "tv2-btn is-pink";
          fb.textContent = lv >= fac.maxLv ? "최고 등급 ★" : lv === 0 ? `시설 설치 (${cost} G)` : `Lv.${lv + 1} 확장 (${cost} G)`;
          fb.disabled = lv >= fac.maxLv || state.gold < cost;
          goldShort(fb, cost);
          fb.addEventListener("click", () => {
            if (upgradeFloor2Facility(state, fac.id).ok) {
              flushEvents(); persistLocalSave(state); renderHud(); renderSheet();
            }
          });
          fc.append(fb);
          eGrid.append(fc);
        }
      }

      // 배치 모드(놓인 가구를 여러 개 옮기기·돌리기·넣기) 들어가기 + 돋보기는 제목줄 오른쪽 도구 칸으로 (사용자 12-08
      // 「꾸미기 버튼이 꼭 있어야 해?」: 한 줄을 통째로 쓰고 아래 독의 「꾸미기」(옷장)와 이름이 같았다)
      const decoBtn = mkBtn("옮기기", "is-mint tv2-mode-btn", () => enterBuildMode(), upstairs());
      decoBtn.dataset.guide = "decor";
      decoBtn.setAttribute("aria-label", "가구 옮기기 모드: 매장에 놓인 가구를 여러 개 옮기고 돌리기");
      decoBtn.title = "매장에 놓인 가구를 옮기고 돌려요";
      setIconLabel(decoBtn, "build", "옮기기");
      const catCounts = { zone: ZONES.length, finish: FLOOR_STYLES.length + WALL_STYLES.length + LIGHT_STYLES.length };
      for (const x of furnCards) { const c = furnitureCategory(x.def); catCounts[c] = (catCounts[c] || 0) + 1; }
      const sheetChips = shopCategoryTabs(catCounts, renderSheet);
      // 돋보기 단추는 제목줄 도구 칸에, 검색칸은 분류 탭 줄 자리에 열린다
      const furnSearch = itemSearchBox("furn", filterFurn, "가구 이름, 초성(ㅅㅍ), 용도", sheetChips);
      sheetTools?.append(furnSearch.toggle, decoBtn);
      body.append(sheetChips, decorChips, buildOther);
      if (shopCategory === "zone") {
        buildOther.append(zHead, zNote, ...upgradeAllRow(), ...serviceAllRow(), zGrid, eHead, eGrid);
        renderNoisePanel(buildOther);
      }
      if (shopCategory === "finish") renderInteriorShop(buildOther);
      body.append(fHead, fEmpty, fGrid);
      filterFurn();
    } else if (activeTab === "menu") {
      setIconLabel(title, "menu", "매점 오픈키친 레시피", 1);
      const grid = document.createElement("div");
      grid.className = "tv2-grid";
      const modeLabels = { timing: "불조절", pour: "붓기", sequence: "3콤보", fry: "건지기" };
      renderSnackOps(body);
      body.append(infoNote("snack-rev", "실제 매출 ≠ 판매가 × 개수", "조리 PERFECT는 140%, 실패는 60%예요. 여기에 VIP, 단골, 세트 배율과 알바 자동 서빙 75%가 곱해져요. 한 건씩 얼마 벌었는지는 서빙할 때 뜨는 「판매 +nG」로 보면 돼요."));
      // 판매 중 / 개발 가능 나눔 (사용자 12-08 「분류·필터·긴 설명 시각화」): 못 파는 메뉴까지 한 줄로 길게 쌓이던 것
      const laterMenus = [];
      const menuList = [];
      for (const rec of RECIPES) {
        // 쉬는 중인 한정 메뉴는 카드 대신 아래 「다시 열리는 한정 메뉴」 줄로 모은다. 비밀 레시피만 숨긴다
        const limitedOff = Boolean(rec.limited) && !limitedActive(state, rec);
        if (limitedOff) { laterMenus.push(rec); continue; }
        if (!isRecipeAvailable(state, rec)) continue;
        menuList.push(rec);
      }
      const sellCount = menuList.filter((r) => (state.recipes[r.id] || 0) > 0).length;
      if (menuView === "sell" && !sellCount) menuView = "dev";
      const seg = mk("div", "tv2-seg tv2-menu-seg");
      seg.setAttribute("role", "tablist");
      for (const [id, name, n] of [["sell", "판매 중", sellCount], ["dev", "개발 가능", menuList.length - sellCount]]) {
        const b = mkBtn("", id === menuView ? "is-on" : "", () => { if (id !== menuView) { menuView = id; renderSheet(); } });
        b.setAttribute("role", "tab");
        b.setAttribute("aria-selected", String(id === menuView));
        b.append(mk("span", null, name), mk("small", "tv2-cat-count", String(n)));
        seg.append(b);
      }
      // 카드마다 되풀이되던 「PERFECT 140% · 실패 60%」와 가격 막대 읽는 법은 위에 한 번만
      const legend = mk("div", "tv2-menu-legend");
      legend.innerHTML = `<span><i class="tv2-mbar-key is-cost"></i>원가</span><span><i class="tv2-mbar-key is-margin"></i>마진</span>`
        + `<span class="tv2-menu-legend-cook">${iconSVG("sparkle", 1)}PERFECT ×1.4</span><span class="tv2-menu-legend-cook">${iconSVG("poof", 1)}실패 ×0.6</span>`;
      body.append(seg, legend);
      const maxPrice = Math.max(1, ...menuList.map((r) => recipeSellPrice(r, Math.max(1, state.recipes[r.id] || 0)) * (state.recipes[r.id] ? menuPriceMult(state, r.id) : 1)));
      const shownMenus = menuList.filter((r) => ((state.recipes[r.id] || 0) > 0) === (menuView === "sell"));
      if (menuView === "dev") shownMenus.sort((a, b) => recipeUpgradeCost(a, 0) - recipeUpgradeCost(b, 0));
      grid.classList.add("is-menu");
      for (const rec of shownMenus) {
        const lv = state.recipes[rec.id] || 0;
        const cost = recipeUpgradeCost(rec, lv);
        const card = document.createElement("div");
        card.className = "tv2-item-card";
        const basePrice = recipeSellPrice(rec, Math.max(1, lv));
        // 판매가는 가격 조정 배율까지 반영, 원가는 기본가 기준 (엔진과 같은 규칙)
        const price = Math.round(basePrice * (lv > 0 ? menuPriceMult(state, rec.id) : 1));
        const ingr = Math.round(basePrice * cogsRate(state, rec.id));
        // 판매가 = 원가 + 마진 막대 (가장 비싼 메뉴 = 꽉 찬 막대). 설명 글은 마우스 올림·aria 로
        const w = Math.max(18, Math.round((price / maxPrice) * 100));
        const costPct = price ? Math.round((ingr / price) * 100) : 0;
        card.title = rec.desc;
        card.innerHTML = `<div class="tv2-menu-top"><span class="tv2-menu-pic" aria-hidden="true">${iconSVG(menuIcon(rec), 2.6)}</span><div class="tv2-item-head"><span>${rec.limited ? rec.name.replace(/ \(.*\)$/, "") : rec.name}</span><span>${lv ? `Lv.${lv}/5` : ""}</span></div></div>`
          + `<div class="tv2-mbar-wrap" role="img" aria-label="판매가 ${price}G, 원가 ${ingr}G, 마진 ${price - ingr}G${lv ? "" : ", 레벨 1 기준"}. ${rec.desc}">`
          + `<b class="tv2-mbar-price">${price}G${lv ? "" : "<small>Lv.1</small>"}</b>`
          + `<span class="tv2-mbar-track" style="width:${w}%"><span class="tv2-mbar"><i class="is-cost" style="width:${costPct}%"></i><i class="is-margin"></i></span>`
          + `<span class="tv2-mbar-nums"><span>${ingr}</span><span>+${price - ingr}</span></span></span></div>`
          + `<div class="tv2-stat-row">${statChip(modeLabels[rec.cookMode] || "기본", "is-key", "pan")}</div>`;
        // 응원 에이드: 팀을 창단했으면 우리 팀 색 컵 (값은 그대로)
        if (rec.id === "cheer_ade" && state.esports?.founded) {
          const col = TEAM_COLORS.find((c) => c.id === state.esports.color) || TEAM_COLORS[0];
          const tag = mk("span", "tv2-stat-chip tv2-fact tv2-team-cup");
          const dot = mk("i", "tv2-esports-dot");
          dot.style.background = col.body;
          dot.style.borderColor = col.sub;
          tag.append(dot, mk("span", null, `${col.name} 팀 컵`));
          card.querySelector(".tv2-stat-row")?.append(tag);
        }
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "tv2-btn" + (lv > 0 ? " is-pink" : "");
        btn.textContent = lv >= 5 ? "마스터 ★" : lv === 0 ? `해금 ${cost}G` : `강화 ${cost}G`;
        btn.setAttribute("aria-label", lv >= 5 ? "마스터 레시피" : `${rec.name} 레시피 ${lv === 0 ? "해금" : "강화"} ${cost}G`);
        btn.disabled = lv >= 5 || state.gold < cost;
        goldShort(btn, cost);
        btn.addEventListener("click", () => {
          if (unlockOrUpgradeRecipe(state, rec.id).ok) {
            flushEvents(); persistLocalSave(state); renderHud(); renderSheet();
          }
        });
        if (rec.hidden) card.querySelector(".tv2-item-head")?.after(mk("small", "tv2-menu-limited is-hidden", "숨은 레시피"));
        if (rec.limited) {
          // 카드 목록엔 판매 중인 한정 메뉴만 나오므로 「지금 판매 중」은 빼고, 이름 뒤 (봄 한정)도 떼서 배지 한 번만 (12-09 사용자 「한 번 더 쓸 이유가 있어?」)
          const tag = mk("small", "tv2-menu-limited", limitedLabel(rec));
          card.querySelector(".tv2-item-head")?.after(tag);
        }
        // 메뉴 숙련도: 누적 판매로 ★ 단계가 오르고, ★2부터 단골이 알아보는 맛
        if (lv > 0) {
          const ms = menuMastery(state, rec.id);
          const msBar = mk("div", "tv2-progress tv2-prof");
          const msFill = mk("i");
          msFill.style.width = `${ms.progressPct}%`;
          msBar.append(msFill);
          const msText = ms.nextQty === null
            ? `메뉴 숙련도 ★${ms.lv} ${ms.label} (${ms.qty}개 팔았어요)`
            : `메뉴 숙련도 ★${ms.lv} ${ms.label} (${ms.qty}/${ms.nextQty}개)`;
          const msPerk = ms.lv > 0 ? `, 주문 +${Math.round(MASTERY_ORDER_PER_LV * ms.lv * 100)}%${ms.lv >= MASTERY_REGULAR_LV ? ", 단골 만족 +" + MASTERY_REGULAR_SAT : ""}` : "";
          // 글 한 줄 대신 별 + 막대 + 숫자. 긴 문장은 title 로
          const msRow = mk("div", "tv2-menu-mastery");
          msRow.title = msText + msPerk;
          msRow.append(mk("b", null, `★${ms.lv}`), msBar, mk("small", null, ms.nextQty === null ? `${ms.qty}` : `${ms.qty}/${ms.nextQty}`));
          card.append(msRow);
        }
        card.append(btn);
        grid.append(card);
      }
      body.append(grid, labSection());
      if (laterMenus.length) {
        const box = mk("div", "tv2-menu-later");
        box.append(mk("strong", null, "다시 열리는 한정 메뉴"));
        const row = mk("div", "tv2-menu-later-row");
        for (const rec of laterMenus) {
          const lv = state.recipes[rec.id] || 0;
          const chip = mk("span", "tv2-stat-chip tv2-fact");
          chip.innerHTML = `${iconSVG(menuIcon(rec), 1)}`;
          chip.append(mk("span", null, `${rec.name.replace(/ \(.*\)$/, "")} (${limitedLabel(rec)}${lv ? `, Lv.${lv}` : ""})`));
          row.append(chip);
        }
        box.append(row);
        body.append(box);
      }
    } else if (activeTab === "staff") {
      setIconLabel(title, "staff", "아르바이트 채용", 1);
      ensureStaffRoster(state);
      const grid = document.createElement("div");
      grid.className = "tv2-grid is-staff";
      const faces = [];
      for (const st of STAFF_TYPES) {
        const roster = staffRosterOf(state, st.id);
        const cap = maxStaffCount(state, st.id);
        const firedToday = state.staffFiredToday?.[st.id] === state.day;
        const card = document.createElement("div");
        card.className = "tv2-item-card";
        card.dataset.staff = st.id;
        const capText = st.id === "dog_manager" ? "최대 1명 고정" : `정원 ${roster.length}/${cap}명 (구역을 넓히면 늘어요)`;
        card.innerHTML = `<div class="tv2-staff-row"><span class="tv2-staff-face"><canvas aria-hidden="true"></canvas></span><div class="tv2-item-head"><span>${st.name} (${st.role})</span><span>${capText}</span></div></div>${staffFactsHTML(st)}`;
        faces.push([card.querySelector("canvas"), st.id]);

        roster.forEach((entry, rankIdx) => {
          const inst = document.createElement("div");
          inst.className = "tv2-staff-inst";
          const iWage = staffInstanceDailyWage(state, entry);
          const mult = STAFF_MULTI_MULT[rankIdx] || STAFF_MULTI_MULT[STAFF_MULTI_MULT.length - 1];
          const upgCost = Math.round((st.baseCost + entry.lv * st.stepCost) * mult);
          const sev = staffFireSeverance(state, entry.uid);
          const head = document.createElement("div");
          head.className = "tv2-staff-inst-head";
          head.append(
            mk("strong", null, `${st.name} #${rankIdx + 1} · Lv.${entry.lv}/${st.maxLv}`),
            mk("span", null, `일급 ${iWage}G`),
          );
          const btns = document.createElement("div");
          btns.className = "tv2-staff-inst-btns";
          const upgBtn = document.createElement("button");
          upgBtn.type = "button";
          upgBtn.className = "tv2-btn is-lavender";
          upgBtn.textContent = entry.lv >= st.maxLv ? "최고 숙련 ★" : `승급 (${upgCost} G)`;
          upgBtn.disabled = entry.lv >= st.maxLv || state.gold < upgCost;
          goldShort(upgBtn, upgCost);
          upgBtn.addEventListener("click", () => {
            if (upgradeStaffInstance(state, entry.uid).ok) {
              flushEvents(); persistLocalSave(state); renderHud(); renderSheet();
            }
          });
          const fireBtn = document.createElement("button");
          fireBtn.type = "button";
          fireBtn.className = "tv2-btn is-pink";
          fireBtn.textContent = `해고 (퇴직금 ${sev}G)`;
          fireBtn.addEventListener("click", () => {
            showNotice(`${st.name} #${rankIdx + 1} 해고할까요?`, [
              `퇴직금 ${fmtG(sev)}(일급의 50%)가 바로 빠져요.`,
              `해고한 당일에는 '${st.name}' 직군을 다시 고용할 수 없어요.`,
            ], [
              { label: "취소" },
              { label: `해고 확정 (−${sev}G)`, cls: "is-mint", onClick: () => {
                if (fireStaff(state, entry.uid).ok) {
                  flushEvents(); persistLocalSave(state); renderHud(); renderSheet();
                }
              } },
            ]);
          });
          btns.append(upgBtn, fireBtn);
          inst.append(head, btns);
          renderStaffOps(inst, { ...st, id: entry.mgmtKey }, entry.mgmtKey);
          card.append(inst);
        });

        if (roster.length < cap) {
          const mult = STAFF_MULTI_MULT[roster.length] || STAFF_MULTI_MULT[STAFF_MULTI_MULT.length - 1];
          const hireCost = Math.round(st.baseCost * mult);
          const addBtn = document.createElement("button");
          addBtn.type = "button";
          addBtn.className = "tv2-btn" + (roster.length === 0 ? " is-lavender" : "");
          if (firedToday) {
            addBtn.textContent = "오늘 해고 (내일 다시 고용 가능)";
            addBtn.disabled = true;
          } else {
            addBtn.textContent = roster.length === 0
              ? `고용하기 (${hireCost} G)`
              : `한 명 더 뽑기 ${hireCost}G (일급 ${Math.round(mult * 100)}%)`;
            addBtn.disabled = state.gold < hireCost || scenarioRule(state, "noStaff");
            if (scenarioRule(state, "noStaff")) addBtn.setAttribute("aria-label", "이 시나리오에서는 알바를 쓸 수 없어요");
            else goldShort(addBtn, hireCost);
          }
          addBtn.addEventListener("click", () => {
            if (hireAdditionalStaff(state, st.id).ok) {
              flushEvents(); persistLocalSave(state); renderHud(); renderSheet();
            }
          });
          card.append(addBtn);
        } else if (st.id !== "dog_manager" && cap < 3) {
          const lockTag = mk("small", "tv2-tag tv2-lock-tag");
          lockTag.append(iconEl("lock", 0.9), mk("span", null, "구역 해금 필요"));
          card.append(lockTag);
        }
        grid.append(card);
      }
      const managerLink = mkBtn("매니저 보기", "", () => {
        // 미고용이어도 눌렀다는 반응이 보이게: 카드로 스크롤 + 깜빡임 + 안내 (뮤즈 QA5 하)
        const mCard = grid.querySelector('[data-staff="dog_manager"]');
        if (!mCard) return;
        mCard.scrollIntoView({ block: "center", behavior: "smooth" });
        mCard.classList.remove("is-flash");
        void mCard.offsetWidth;
        mCard.classList.add("is-flash");
        if (!staffRosterOf(state, "dog_manager").length) spawnToast("아직 매니저가 없어요. 이 카드에서 고용할 수 있어요", "staff");
      });
      body.append(managerLink, grid);
      for (const [cvs, typeId] of faces) paintChibi(cvs, state.avatar, { look: lookForStaff(typeId), dir: "down", pose: "idle", framing: "bust" }, 56, 56);
    } else if (activeTab === "occasions") {
      renderOccasionSheet(title, body);
    } else if (activeTab === "esports") {
      title.textContent = "e스포츠 상주 팀";
      renderEsportsCard(body);
    } else if (activeTab === "profile") {
      renderProfileTab(title, body);
    } else if (activeTab === "wardrobe") {
      renderDressroomTab(title, body);
    } else if (activeTab === "stats" || activeTab === "board") {
      title.textContent = activeTab === "board" ? "게시판과 명예의 전당" : "가게 경영";
      const grid = document.createElement("div");
      grid.className = "tv2-ledger-grid";
      const unlockedSeatsCount = ZONES.filter((z) => state.unlockedZones.includes(z.id)).reduce((a, z) => a + activeZoneSeats(state, z).length, 0);
      const live = computeDaySummary(state);
      const fixed = computeFixedCosts(state);
      const graceText = fixed.grace.rent < 1 || fixed.grace.fixed < 1
        ? ` (유예: 임대료 ${Math.round(fixed.grace.rent * 100)}%${fixed.grace.fixed < 1 ? ` · 고정비 ${Math.round(fixed.grace.fixed * 100)}%` : ""})`
        : "";
      for (const [k, v] of [
        ["매장 평점과 데코", `${computeReputation(state).toFixed(1)}, ${computeDecorScore(state)}점`],
        ["내 자리 / 최대 자리", `${unlockedSeatsCount} / ${TOTAL_SEAT_SLOTS}석`],
        ["오늘 수입 (지금까지)", fmtG(live.incTotal - live.questGold)],
        [`오늘 지출${graceText}`, fmtG(live.expTotal)],
        ["오늘 온 손님 / 돌아간 손님", `${live.guests}명 / ${live.lost}명`],
        ["평균 만족도", live.avgSat === null ? "-" : `${live.avgSat}%`],
      ]) {
        const cell = document.createElement("div");
        cell.className = "tv2-ledger-cell";
        const sm = document.createElement("small"); sm.textContent = k;
        const st = document.createElement("strong"); st.textContent = v;
        cell.append(sm, st);
        grid.append(cell);
      }

      // 최근 손익 막대 (최대 14일)
      const hist = state.econ?.history || [];
      const histTitle = document.createElement("h3");
      histTitle.className = "tv2-section-title";
      histTitle.textContent = hist.length ? `최근 ${hist.length}일 순이익` : "최근 순이익 (정산 후 표시)";
      const histBox = renderHistoryChart(hist);

      const actionRow = document.createElement("div");
      actionRow.className = "tv2-row";
      const today = localDateStr();
      const att = state.meta.attendance;
      const attBtn = document.createElement("button");
      attBtn.type = "button";
      attBtn.className = "tv2-btn is-mint";
      const claimedAtt = att.lastDate === today;
      attBtn.disabled = claimedAtt;
      attBtn.textContent = claimedAtt
        ? `오늘 출석 완료 (연속 ${att.streak}일)`
        : `오늘의 출석 +${BALANCE.attendance.gold}G (7일마다 가구 쿠폰)`;
      attBtn.addEventListener("click", () => {
        const r = claimAttendance(state, today);
        if (!r.ok) return;
        flushEvents();
        if (r.coupon) spawnFloat(400, 190, "가구 무료 쿠폰 +1", "level");
        persistLocalSave(state); renderHud(); renderSheet(); syncCloud("save");
      });
      const closeDayBtn = document.createElement("button");
      closeDayBtn.type = "button";
      closeDayBtn.className = "tv2-btn";
      const inPrep = state.dayPhase === "prep";
      closeDayBtn.disabled = inPrep;
      closeDayBtn.textContent = inPrep ? "영업 시작 후 조기 마감 가능"
        : state.dayPhase === "closing" ? "정산 다시 열기" : "오늘 영업 조기 마감";
      closeDayBtn.addEventListener("click", () => { closeSheet(); requestDaySettlement(); });
      actionRow.append(attBtn, closeDayBtn);
      if (canTakeLoan(state)) {
        const loanBtn = document.createElement("button");
        loanBtn.type = "button";
        loanBtn.className = "tv2-btn is-pink";
        loanBtn.textContent = `긴급 대출 +${BALANCE.loan.amount}G (${BALANCE.loan.days}일 × ${BALANCE.loan.perDay}G)`;
        loanBtn.addEventListener("click", confirmLoan);
        actionRow.append(loanBtn);
      }
      const loanInfo = document.createElement("p");
      loanInfo.className = "tv2-pl-note" + (state.gold < 0 ? " is-warn" : "");
      const loan = state.econ?.loan;
      loanInfo.textContent = [
        state.relaxed ? "느긋 모드: 빚이 쌓여도 문 닫지 않아요"
          : state.gold < 0 ? `적자 ${fmtG(state.gold)}예요. ${fmtG(debtLimitFor(state))}가 되면 폐업해요` : `부채 한도 ${fmtG(debtLimitFor(state))} (하루 운영비 1일치, 최소 500G)`,
        loan ? `대출 상환 남음 ${fmtG(loan.remaining)} (영업 시작 때 하루 ${loan.perDay}G)` : (ownerLoanUsed(state) ? "긴급 대출 사용함" : "긴급 대출 미사용 (한 번만 받을 수 있어요)"),
      ].join(" · ");

      const legacy = state.meta.legacy;
      let legacyBox = null;
      if (legacy) {
        legacyBox = document.createElement("div");
        legacyBox.className = "tv2-item-card tv2-legacy";
        legacyBox.textContent = `예전 기록: 누적 매출 ${fmtG(legacy.totalEarned)}, ${legacy.day}일차, Lv.${legacy.level}. 랭킹에는 새 버전부터 번 매출만 들어가요.`;
      }

      const sTitle = document.createElement("h3");
      sTitle.className = "tv2-section-title";
      sTitle.textContent = "계절 테마 변경";
      const sRow = document.createElement("div");
      sRow.className = "tv2-row";
      SEASONS.forEach((s, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "tv2-btn" + (state.seasonIndex === i ? " is-pink" : "");
        setIconLabel(b, s.icon, s.name);
        b.addEventListener("click", () => {
          state.seasonIndex = i;
          persistLocalSave(state); renderHud(); renderSheet();
        });
        sRow.append(b);
      });

      const rTitle = document.createElement("h3");
      rTitle.className = "tv2-section-title";
      rTitle.textContent = "매출 명예의 전당";
      const rBox = document.createElement("div");
      rBox.className = "tv2-item-card";
      const myTitle = state.equippedTitle ? titleDef(state.equippedTitle) : null;
      if (myTitle) {
        const myRow = document.createElement("div");
        myRow.className = "tv2-rank-title-row";
        myRow.append(mk("span", null, "내 매장 칭호 "));
        const tag = document.createElement("em");
        tag.className = `tv3-title-tag is-${myTitle.tier}`;
        tag.textContent = myTitle.name;
        myRow.append(tag);
        rBox.append(myRow);
      }
      // 명예의 전당 정리 (사용자 제보 12-05): 시즌 매출 0G 매장은 빼고, 상위 3곳은 시상대, 4위 아래는 접고 내 순위만 늘 보이게.
      // 같은 이름 가게는 사장님 이름을 붙여 구분한다.
      // 이번 시즌(매월 1일 0시 교체, 상위 10위 시즌 칭호) / 누적 매출 전환
      const seasonMode = rankView === "season" && cloudSeason;
      const earnedOf = (rk) => Number(seasonMode ? rk.season_earned : rk.total_earned) || 0;
      if (cloudSeason) {
        const seg = mk("div", "tv2-seg tv2-rank-view");
        for (const [id, label] of [["season", "이번 시즌"], ["total", "누적 매출"]]) {
          const b = mk("button", "tv2-btn" + (rankView === id ? " is-on" : ""), label);
          b.type = "button";
          b.addEventListener("click", () => { if (rankView !== id) { rankView = id; renderSheet(); } });
          seg.append(b);
        }
        rBox.append(seg);
        if (seasonMode) {
          const [y, m] = String(cloudSeason.key).split("-");
          const left = Math.max(0, Math.ceil((cloudSeason.endsAt - Date.now()) / 86_400_000));
          rBox.append(mk("p", "tv2-pl-note", `${Number(m)}월 시즌 ${left}일 남음 (TOP10 칭호)`));
        }
      }
      const ranked = (seasonMode ? cloudSeason.rankings : cloudRankings).filter((rk) => earnedOf(rk) > 0);
      const nameCount = {};
      for (const rk of ranked) nameCount[rk.shop_name] = (nameCount[rk.shop_name] || 0) + 1;
      const shopLabel = (rk) => (nameCount[rk.shop_name] > 1 ? `${rk.shop_name}, ${ownerNameBesideTitle(rk.owner_name, "") || "사장님"}` : rk.shop_name);
      const rankLine = (rk, i) => {
        const p = document.createElement("p");
        const isMe = isMyRankRow(rk);
        const rkTitleId = rk.equipped_title || (isMe ? state.equippedTitle : "");
        const rkTitle = rkTitleId ? titleDef(rkTitleId) : null;
        p.append(mk("b", "tv2-rank-no", `${i + 1}`), mk("span", "tv2-rank-name", shopLabel(rk)));
        if (Number(rk.branch) > 0) p.append(mk("small", "tv2-rank-branch", `${1 + Math.min(3, Number(rk.branch))}호점`)); // 가게 여럿인 사장님 (서버 branch 칸 = 비워 둔 가게 수)
        if (rkTitle) {
          const tag = document.createElement("em");
          tag.className = `tv3-title-tag is-${rkTitle.tier || "normal"}`;
          tag.textContent = rkTitle.name;
          p.append(tag);
        }
        p.append(mk("small", "tv2-rank-tail", `Lv.${rk.level} · ${earnedOf(rk).toLocaleString("ko-KR")}G`));
        if (isMe) {
          p.classList.add("is-me");
          p.append(mk("span", "tv2-rank-me", "내 가게"));
        }
        return p;
      };
      if (ranked.length) {
        const podium = mk("div", "tv2-podium");
        for (const i of [1, 0, 2]) {
          const rk = ranked[i];
          if (!rk) continue;
          const col = mk("div", `tv2-podium-col is-rank${i + 1}` + (isMyRankRow(rk) ? " is-me" : ""));
          const img = document.createElement("img");
          img.className = "tv2-podium-av";
          img.alt = "";
          img.src = getCachedChibiDataUrl(rk.avatar || DEFAULT_AVATAR, { role: "boss", catBoss: false, framing: "bust", w: 168, h: 168 }) || ""; // 상반신 확대 (뮤즈 재검수 12-06: 캐릭터가 작아 안 보임)
          const step = mk("div", "tv2-podium-step");
          step.append(mk("b", null, String(i + 1)), mk("span", null, shopLabel(rk)), mk("small", null, `${earnedOf(rk).toLocaleString("ko-KR")}G`));
          col.append(img, step);
          podium.append(col);
        }
        rBox.append(podium);
        const myIdx = ranked.findIndex((rk) => isMyRankRow(rk));
        if (myIdx >= 3) rBox.append(mk("p", "tv2-rank-mine-head", "내 순위"), rankLine(ranked[myIdx], myIdx));
        else if (myIdx < 0) rBox.append(mk("p", "tv2-pl-note", seasonMode || (state.totalEarned || 0) > 0 ? "내 가게는 10위 밖이에요 (정산 때 바뀌어요)" : "내 가게: 첫 매출 정산 뒤 등록")); // 누적 보기에서 이미 매출이 있는데 「등록 전」처럼 보이던 문구 수정 (제보 12-08)
        if (ranked.length > 3) {
          const more = document.createElement("details");
          more.className = "tv2-rank-more";
          more.append(Object.assign(document.createElement("summary"), { textContent: `4~${ranked.length}위 더 보기` }));
          ranked.slice(3).forEach((rk, k) => more.append(rankLine(rk, k + 3)));
          rBox.append(more);
        }
      } else {
        rBox.append(mk("p", null, seasonMode ? "이번 시즌 기록이 아직 없어요. 영업을 정산하면 순위에 올라가요." : "영업을 정산하면 랭킹에 자동으로 올라가요. 경제 개편 뒤 매출로 세요."));
      }

      // 경영 탭 소분류 (사용자 12-08 「분류·필터링」): 브리핑·등급·도감·마케팅·세금·장부·추이가 한 장에 쌓여 폰에서 길었다
      // → 오늘 / 추이 / 성장 / 운영 네 칸 중 하나만 그린다. 각 render 함수는 받은 칸에 붙인다
      const statSecs = { today: mk("div", "tv2-contents"), trend: mk("div", "tv2-contents"), grow: mk("div", "tv2-contents"), ops: mk("div", "tv2-contents") };
      {
        const body = statSecs.today;
        renderBriefing(body);
        renderPlayingCard(body);
        body.append(mk("h3", "tv2-section-title", "오늘의 장부"), grid, actionRow, loanInfo);
      }
      {
        const body = statSecs.grow;
        renderShopRankCard(body);
        renderAwardsCard(body);
        renderDexCard(body);
        renderScenarioCard(body);
      }
      {
        const body = statSecs.ops;
        renderMarketingOps(body);
        renderPricingOps(body);
        renderRivalCard(body);
        renderTaxCard(body);
      }
      {
        const body = statSecs.trend;
        renderTrendChart(body);
        body.append(histTitle, histBox);
      }
      // 게시판 탭은 명예의 전당(실제 사장님 순위)만, 경영 탭은 장부·추이·운영만. 놀러가기·가상 이웃 가게는 없앴다 (12-10 사용자 지시)
      if (activeTab === "board") body.replaceChildren(rTitle, rBox);
      else {
        if (legacyBox) statSecs.grow.append(legacyBox);
        statSecs.ops.append(sTitle, sRow);
        const seg = mk("div", "tv2-seg tv2-stats-seg");
        seg.setAttribute("role", "tablist");
        for (const [id, name, icon] of [["today", "오늘", "stats"], ["trend", "추이", "gold"], ["grow", "성장", "crown"], ["ops", "운영", "gear"]]) {
          const b = mkBtn("", id === statsView ? "is-on" : "", () => { if (id !== statsView) { statsView = id; renderSheet(); } });
          b.setAttribute("role", "tab");
          b.setAttribute("aria-selected", String(id === statsView));
          setIconLabel(b, icon, name);
          seg.append(b);
        }
        body.append(seg, statSecs[statsView] || statSecs.today);
      }
      if (activeTab === "board") {
        body.append(buildFeedbackEntryCard("board"));
      }
    } else if (activeTab === "achv") {
      renderAchievementsTab(title, body);
    } else if (activeTab === "ads") {
      renderAdsSheet(title, body);
    } else if (activeTab === "arcade") {
      renderArcadeSheet(title, body);
    } else if (activeTab === "feedback") {
      setIconLabel(title, "chat", "건의함", 1);
      const backLabel = feedbackUi.backTab === "board" ? "← 게시판으로" : "← 설정으로";
      const backBtn = mkBtn(backLabel, "", () => {
        const target = feedbackUi.backTab === "board" ? "board" : "settings";
        activeTab = null;
        openSheet(target);
      });
      const wrap = mk("div", "tv2-fb-sheet");
      const intro = mk("p", "tv2-fb-intro", "버그나 바라는 점을 짧게 적어 주세요. 답장은 못 드리지만 다 읽고 다음 패치에 참고할게요.");

      const catTitle = mk("div", "tv2-field-head");
      const catLabel = mk("span", "tv2-field-label", "분류 선택");
      const activeCatDef = FEEDBACK_CATEGORIES.find((c) => c.id === feedbackUi.category) || FEEDBACK_CATEGORIES[1];
      const catHint = mk("span", "tv2-char-count", activeCatDef.hint);
      catTitle.append(catLabel, catHint);

      const catRow = mk("div", "tv2-fb-cats");
      catRow.setAttribute("role", "radiogroup");
      catRow.setAttribute("aria-label", "건의 분류");
      for (const cat of FEEDBACK_CATEGORIES) {
        const selected = feedbackUi.category === cat.id;
        const btn = mkBtn(cat.label, selected ? "tv2-fb-cat is-mint" : "tv2-fb-cat", () => {
          feedbackUi.category = cat.id;
          feedbackUi.error = "";
          renderSheet();
        });
        btn.setAttribute("role", "radio");
        btn.setAttribute("aria-checked", String(selected));
        setIconLabel(btn, cat.icon, cat.label);
        catRow.append(btn);
      }

      const field = mk("div", "tv2-field");
      const fieldHead = mk("div", "tv2-field-head");
      const txtLabel = mk("label", "tv2-field-label", "내용");
      txtLabel.setAttribute("for", "tv2-feedback-textarea");
      const countEl = mk("span", "tv2-char-count", `${feedbackUi.text.length} / ${FEEDBACK_MAX_LENGTH}`);
      fieldHead.append(txtLabel, countEl);

      const ta = document.createElement("textarea");
      ta.id = "tv2-feedback-textarea";
      ta.className = "tv2-input tv2-textarea" + (feedbackUi.error ? " is-invalid" : "");
      ta.maxLength = FEEDBACK_MAX_LENGTH;
      ta.rows = 5;
      ta.placeholder = "겪은 일이나 바라는 기능을 편하게 적어 주세요. 5~1,000자";
      ta.value = feedbackUi.text;
      ta.disabled = feedbackUi.sending;
      ta.addEventListener("input", () => {
        feedbackUi.text = ta.value;
        feedbackUi.done = false;
        if (feedbackUi.error) {
          feedbackUi.error = "";
          ta.classList.remove("is-invalid");
        }
        countEl.textContent = `${cleanFeedbackContent(ta.value).length} / ${FEEDBACK_MAX_LENGTH}`;
      });
      field.append(fieldHead, ta);

      const autoBox = mk("div", "tv2-fb-meta");
      const rankName = shopRankSummary(state)?.name || "골목 가게";
      autoBox.append(
        mk("span", null, `같이 보내는 정보: ${state.shopName || "내 PC방"}, Lv.${state.level || 1} (${rankName}), 기기와 빌드`),
        mk("span", null, "1분에 1번, 10분에 5번까지 보낼 수 있어요."),
      );

      wrap.append(intro, catTitle, catRow, field, autoBox);
      if (feedbackUi.error) {
        const errBox = mk("p", "tv2-fb-status is-error", feedbackUi.error);
        errBox.setAttribute("role", "alert");
        wrap.append(errBox);
      } else if (feedbackUi.done) {
        const okBox = mk("p", "tv2-fb-status is-ok", "건의 잘 받았어요. 읽어 보고 반영해 볼게요.");
        okBox.setAttribute("role", "status");
        wrap.append(okBox);
      }

      const submitBtn = mkBtn(feedbackUi.sending ? "보내는 중..." : "건의 보내기", "is-mint tv2-fb-submit", async () => {
        if (feedbackUi.sending) return;
        feedbackUi.text = ta.value;
        feedbackUi.done = false;
        const checked = validateFeedbackDraft({ category: feedbackUi.category, content: feedbackUi.text });
        if (!checked.ok) {
          feedbackUi.error = feedbackErrorText(checked.error);
          renderSheet();
          return;
        }
        feedbackUi.sending = true;
        feedbackUi.error = "";
        renderSheet();
        const res = await submitFeedbackPost(checked.category, checked.content, memberId);
        feedbackUi.sending = false;
        // 보내는 사이 다른 시트로 갔으면 그 시트를 다시 그리지 않는다 (결과는 알림으로, 건의함에 돌아오면 상태가 보인다)
        const redraw = () => { if (activeTab === "feedback") renderSheet(); };
        if (!res.ok) {
          feedbackUi.error = res.error;
          if (activeTab !== "feedback") spawnToast("건의를 보내지 못했어요. 건의함에서 다시 보내 주세요", "warn");
          redraw();
          return;
        }
        feedbackUi.text = "";
        feedbackUi.error = "";
        feedbackUi.done = true;
        spawnToast("건의를 보냈어요. 고마워요", "check");
        redraw();
      });
      submitBtn.disabled = feedbackUi.sending;
      wrap.append(submitBtn);
      body.append(backBtn, wrap);
    } else if (activeTab === "unlocks") {
      // 해금 안내 모아보기: 지금까지 받은 안내 (기존 가게라 자동으로 「본 것」이 된 것도 포함)
      setIconLabel(title, "sparkle", "해금 안내 모아보기", 1);
      const back = mkBtn("← 설정으로", "", () => { activeTab = null; openSheet("settings"); });
      body.append(back);
      const seen = seenUnlockGuides(state);
      if (!seen.length) body.append(mk("p", "tv2-pl-note", "아직 열린 기능이 없어요. 레벨이나 가게 등급이 오르면 여기에 모여요."));
      for (const { guide } of seen) {
        const item = mk("details", "tv2-item-card tv2-unlock-log");
        const sum = mk("summary");
        sum.append(iconEl(guide.icon, 1), mk("strong", null, guide.title));
        item.append(sum, mk("p", null, guide.line));
        if (guide.detail?.length) {
          const ul = mk("ul", "tv2-unlock-more");
          for (const t of guide.detail) ul.append(mk("li", null, t));
          item.append(ul);
        }
        body.append(item);
      }
    } else if (activeTab === "licenses") {
      setIconLabel(title, "gear", "오픈소스 라이선스", 1);
      const back = mkBtn("← 설정으로", "", () => { activeTab = null; openSheet("settings"); });
      const credits = document.createElement("div");
      credits.className = "tv2-credits";
      credits.innerHTML = [
        `<p><b>three.js</b> r187, 3D 렌더링, MIT License, <a href="https://threejs.org/" target="_blank" rel="noopener">threejs.org</a></p>`,
        `<p><b>Noto Sans KR</b>, 본문 폰트, SIL OFL 1.1, Google Fonts</p>`,
        `<p><b>마비옛체 (MabinogiClassic)</b>, 포인트 폰트, NEXON Korea</p>`,
        `<p>그 밖의 에셋과 라이선스 전문: <a href="https://github.com/ddthing/neon-pcbang/blob/main/README.md#에셋-라이선스" target="_blank" rel="noopener license">README 「에셋 라이선스」</a></p>`,
      ].join("");
      body.append(back, credits);
    } else if (activeTab === "settings") {
      setIconLabel(title, "gear", "게임 설정", 1);
      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "tv2-btn is-danger";
      closeBtn.textContent = "자발적 폐업";
      closeBtn.addEventListener("click", () => {
        const back = state.scenario ? null : branchesOf(state)[0];
        if (back) {
          const backName = back.shop?.shopName || branchLabel(back.id);
          showNotice(`${state.shopName} 문을 닫을까요?`, ["이 가게의 시설과 직원은 사라지고, 골드와 업적은 남은 가게로 그대로 가져가요."], [
            { label: "취소" },
            { label: `문 닫고 ${josa(backName, "으로/로")} 가기`, cls: "is-mint", onClick: () => {
              closeSheet();
              replaceState(closeStoreVoluntarily(state, { dayPhase: "prep" }), { keepCloud: true });
            } },
          ]);
          return;
        }
        showNotice("현재 매장을 폐업할까요?", ["골드와 시설, 직원은 처음부터, 업적과 특성은 이어서 새 매장을 열어요."], [
          { label: "취소" },
          { label: "폐업하고 새 매장 열기", cls: "is-mint", onClick: () => {
            closeSheet();
            replaceState(closeStoreVoluntarily(state, { dayPhase: "prep" }));
            spawnFloat(400, 320, `${state.shopName} 재개업!`, "level");
          } },
        ]);
      });
      const resetBtn = document.createElement("button");
      resetBtn.type = "button";
      resetBtn.className = "tv2-btn is-danger";
      setIconLabel(resetBtn, "trash", "저장 데이터 완전 초기화");
      resetBtn.addEventListener("click", () => {
        showNotice("저장 데이터를 모두 초기화할까요?", ["지금 매장과 업적, 특성이 전부 지워지고, 되돌릴 수 없어요. 베타 초대제 기간에는 초대 인증도 같이 풀려요."], [
          { label: "취소" },
          { label: "모든 기록 삭제", cls: "is-mint", onClick: async () => {
            // 서버 응답을 기다리는 동안(느리면 몇 초) 닫을 수 없는 안내를 띄워 둔다: 진행 중인 게 보이고, 그사이 게임을 만질 수 없다
            noticeLocked = true;
            showNotice("기록을 지우는 중이에요", ["잠시만 기다려 주세요. 끝나면 처음 화면으로 돌아가요."], []);
            localSaveFrozen = true;
            syncEpoch += 1;
            let ok = await syncCloud("reset");
            if (!ok && typeof navigator !== "undefined" && navigator.onLine !== false) ok = await syncCloud("reset");
            const resetTs = Date.now();
            clearAllPlayRecords();
            try {
              localStorage.setItem(CLEAN_FLAG, "1");
              localStorage.setItem(MEMBER_KEY, crypto.randomUUID());
              writeResetAt(resetTs);
            } catch {}
            location.reload();
          } },
        ]);
      });
      const keyTitle = document.createElement("h3");
      keyTitle.className = "tv2-section-title";
      keyTitle.textContent = "조작 및 단축키";
      const keyNote = infoNote("keys", "조작키 보기", ["이동: WASD, 방향키, 클릭", "상호작용: E, Space", "배치: B", "메뉴: 1~6", "닫기와 설정: ESC", "화면 이동: 왼쪽 드래그", "회전: 오른쪽 드래그", "확대와 축소: 휠"].join("\n"));
    keyNote.querySelector(".tv2-info-detail")?.classList.add("is-lines");
      // 라이선스는 맨 아래 작은 링크 하나 → 별도 창 (three.js MIT 문구는 vendor/three/three.min.js 첫 줄에 있다)
      const licLink = document.createElement("button");
      licLink.type = "button";
      licLink.className = "tv2-link-btn";
      licLink.textContent = "오픈소스 라이선스";
      licLink.addEventListener("click", () => { activeTab = null; openSheet("licenses"); });
      const foot = document.createElement("footer");
      foot.className = "tv2-settings-foot";
      foot.append(licLink);
      const feedbackCard = buildFeedbackEntryCard("settings");
      const patchBtn = mkBtn("패치노트 보기", "", () => {
        closeSheet();
        // 패치노트만 닫히고 설정 화면으로 돌아오게 한다
        openPatchNotesModal({ force: true, returnTo: "settings" });
      });
      const resetCamera = mkBtn("카메라 기본 위치", "", () => { renderer.resetSmartCamera(); closeSheet(); });
      const tourBtn = mkBtn("화면 안내 다시 보기", "", () => { closeSheet(); setTimeout(() => startTour(), 300); });
      const unlockLogBtn = mkBtn("해금 안내 모아보기", "", () => { activeTab = null; openSheet("unlocks"); });
      // 볼륨(효과음·배경음)과 흔들림·번쩍임 줄이기 — 새 탭 없이 설정 안에서
      const volRow = (label, key, apply) => {
        const row = mk("label", "tv2-vol-row");
        const input = document.createElement("input");
        input.type = "range"; input.min = "0"; input.max = "100"; input.step = "5";
        input.value = String(Math.round(audioPrefs[key] * 100));
        const val = mk("b", null, `${input.value}%`);
        input.setAttribute("aria-label", `${label} 크기`);
        input.addEventListener("input", () => { val.textContent = `${input.value}%`; apply(Number(input.value) / 100); });
        input.addEventListener("change", () => { if (key === "sfxVol") playChime("tap"); });
        row.append(mk("span", null, label), input, val);
        return row;
      };
      // 펼쳐지는 설정 스위치 (Lucian UX/UI Prompt #023 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#023)
      // 켜면 그 아래 세부 옵션(소리 크기)이 0.25초 한 번 펼쳐지고, 꺼진 줄의 아이콘은 회색으로 가라앉는다.
      // 시트를 다시 그리지 않고 그 줄만 바꿔서 펼침이 끊기지 않는다. 「모두 끄기」 차례 꺼짐은 넣지 않는다
      const switchRow = ({ icon, label, desc, on, toggle, sub }) => {
        const row = mk("div", "tv2-set-row" + (on ? " is-on" : ""));
        const head = mk("button", "tv2-set-head");
        head.type = "button";
        head.setAttribute("role", "switch");
        head.setAttribute("aria-checked", String(on));
        const ic = mk("span", "tv2-set-ic");
        ic.append(iconEl(icon(on), 1));
        const txt = mk("span", "tv2-set-txt");
        const small = mk("small", null, desc(on));
        txt.append(mk("b", null, label), small);
        head.append(ic, txt, mk("i", "tv2-switch"));
        row.append(head);
        let fold = null;
        if (sub) {
          fold = mk("div", "tv2-set-fold");
          const inner = mk("div", "tv2-set-fold-inner");
          inner.append(sub);
          fold.append(inner);
          fold.inert = !on;
          row.append(fold);
        }
        head.addEventListener("click", () => {
          const next = toggle();
          row.classList.toggle("is-on", next);
          head.setAttribute("aria-checked", String(next));
          small.textContent = desc(next);
          ic.replaceChildren(iconEl(icon(next), 1));
          if (fold) fold.inert = !next;
        });
        return row;
      };
      const sfxRow = switchRow({
        icon: (on) => (on ? "sound" : "mute"), label: "효과음", on: sfxOn,
        desc: (on) => (on ? "효과음 켜짐" : "효과음 꺼짐"),
        sub: volRow("효과음", "sfxVol", (v) => { audioPrefs = { ...audioPrefs, sfxVol: v }; saveAudioPrefs(); }),
        toggle: () => {
          sfxOn = !sfxOn;
          try { localStorage.setItem(SFX_KEY, sfxOn ? "1" : "0"); } catch {}
          if (sfxOn) playChime("tap");
          return sfxOn;
        },
      });
      const bgmRow = switchRow({
        icon: (on) => (on ? "sound" : "mute"), label: "배경 음악", on: bgmOn,
        desc: (on) => (on ? "배경 음악 켜짐" : "배경 음악 꺼짐"),
        sub: volRow("배경 음악", "bgmVol", setBgmVolume),
        toggle: () => {
          bgmOn = !bgmOn;
          try { localStorage.setItem(BGM_KEY, bgmOn ? "1" : "0"); } catch {}
          if (bgmOn) startBgm(); else stopBgm();
          return bgmOn;
        },
      });
      const fxRow = switchRow({
        icon: () => "sparkle", label: "흔들림·번쩍임 줄이기", on: audioPrefs.reduceFx,
        desc: (on) => (on ? "화면이 흔들리거나 번쩍이지 않아요" : "레벨업 같은 순간에 화면이 살짝 움직여요"),
        toggle: () => {
          audioPrefs = { ...audioPrefs, reduceFx: !audioPrefs.reduceFx };
          saveAudioPrefs();
          document.documentElement.classList.toggle("tv2-reduce-fx", audioPrefs.reduceFx);
          return audioPrefs.reduceFx;
        },
      });
      const relaxRow = switchRow({
        icon: () => "tea", label: "느긋 모드", on: Boolean(state.relaxed),
        desc: (on) => (on ? "문 닫을 일이 없고, 옆 가게가 손님을 덜 뺏어 가요" : "빚이 한도에 닿으면 문을 닫아요"),
        toggle: () => {
          state.relaxed = !state.relaxed;
          persistLocalSave(state); renderHud();
          return state.relaxed;
        },
      });
      const setList = mk("div", "tv2-set-list");
      setList.append(sfxRow, bgmRow, fxRow, relaxRow);
      // 이용약관·개인정보처리방침 — 서버 페이지(/terms·/privacy)를 새 탭으로 (게임 화면은 그대로 둔다). 시작 화면 → 설정 → 여기 = 2번
      const legalLink = (href, icon, label) => {
        const a = document.createElement("a");
        a.className = "tv2-btn tv2-legal-link";
        a.href = href;
        a.target = "_blank";
        a.rel = "noopener";
        setIconLabel(a, icon, label, 1);
        return a;
      };
      const legalRow = mk("div", "tv2-legal-links");
      legalRow.append(legalLink("/terms", "quest", "이용약관"), legalLink("/privacy", "lock", "개인정보처리방침"));
      body.append(setList, feedbackCard, ...renderLinkSection(), keyTitle, keyNote, resetCamera, tourBtn, unlockLogBtn, patchBtn,
        mk("h3", "tv2-section-title", "약관 및 정책"), legalRow,
        mk("h3", "tv2-section-title tv2-danger-title", "매장과 기록 삭제"), closeBtn, resetBtn, foot);
    }
    renderSubtabs(body);
    // 보는 화면(탭·필터)이 바뀌었을 때만 내용이 살짝 올라오며 바뀐다. 구매 등으로 같은 화면을 다시 그릴 때는 그대로 둔다
    const viewKey = [activeTab, buildCategory, shopCategory, interiorPart, menuView, statsView, achvFilter, dressroomCat, interiorArea].join("|");
    if (viewKey !== lastSheetView) {
      body.classList.remove("is-swap");
      void body.offsetWidth;
      body.classList.add("is-swap");
    }
    lastSheetView = viewKey;
  }
  let lastSheetView = "";

  // ══════════ 기기 연결 코드 (폰·PC 이어하기) ══════════
  function stopLinkTimer() {
    if (linkUi.timer) { clearInterval(linkUi.timer); linkUi.timer = 0; }
  }

  /** 코드를 써서 그 가게로 바꾼다. 성공하면 새로고침되므로 돌아오지 않는다 */
  async function useLinkCode(raw, { dropOld = false } = {}) {
    const code = cleanLinkCode(raw);
    if (code.length < 6) return "code";
    const r = await tycoonPost({ action: "link-use", code, dropOld });
    if (!r.ok) return r.data.error || "network";
    return adoptCloudSave(r.data.save, r.data.member) ? null : "nosave";
  }

  /**
   * 연결 코드 6칸 입력 (Lucian UX/UI Prompt #026 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#026).
   * 실제 입력은 투명한 input 하나가 맡고(붙여넣기·지우기·자동 대문자 그대로), 6칸은 그 값을 보여 주기만 한다.
   * 새로 들어온 글자만 0.2초 한 번 올라온다. 깜박이는 커서·물결·흔들림은 넣지 않는다(차분한 UI 원칙).
   */
  function attachCodeCells(input) {
    if (!input || input.closest(".tv2-otp")) return;
    const wrap = mk("div", "tv2-otp");
    const cells = [];
    input.before(wrap);
    for (let i = 0; i < 6; i++) {
      if (i === 3) wrap.append(mk("i", "tv2-otp-sep"));
      const c = mk("span", "tv2-otp-cell");
      c.setAttribute("aria-hidden", "true");
      c.addEventListener("animationend", () => c.classList.remove("is-pop"));
      cells.push(c);
      wrap.append(c);
    }
    wrap.append(input);
    input.classList.add("tv2-otp-real");
    let prev = cleanLinkCode(input.value);
    const sync = () => {
      const v = cleanLinkCode(input.value);
      const focused = document.activeElement === input;
      cells.forEach((c, i) => {
        const ch = v[i] || "";
        if (c.textContent !== ch) {
          c.textContent = ch;
          if (ch && i >= prev.length) c.classList.add("is-pop");
        }
        c.classList.toggle("has", Boolean(ch));
        c.classList.toggle("is-cur", focused && i === Math.min(v.length, 5));
      });
      wrap.classList.toggle("is-full", v.length === 6);
      prev = v;
    };
    input.addEventListener("input", sync);
    input.addEventListener("focus", sync);
    input.addEventListener("blur", sync);
    sync();
  }

  function renderLinkSection() {
    if (NO_CLOUD) return [];
    const title = mk("h3", "tv2-section-title", "다른 기기에서 이어하기");
    const box = mk("div", "tv2-link");
    // 다시 그려도 보던 위치와 코드 입력칸의 포커스를 지킨다 (코드를 치는 중에 「코드 받기」 응답·만료 타이머가 오면 포커스가 날아갔다)
    const rerender = () => {
      if (activeTab !== "settings") return;
      const sb = document.getElementById("tv2-sheet-body");
      const top = sb?.scrollTop || 0;
      const typing = document.activeElement?.classList?.contains("tv2-link-input");
      renderSheet();
      if (sb) sb.scrollTop = top;
      const again = typing ? sb?.querySelector(".tv2-link-input") : null;
      if (again) { again.focus({ preventScroll: true }); try { again.setSelectionRange(again.value.length, again.value.length); } catch { /* 일부 브라우저 */ } }
    };

    // ① 이 가게를 다른 기기에서 열기
    // 남은 시간은 기기 시계가 아니라 「코드를 받은 뒤 흐른 시간」으로 센다 (시계가 틀린 기기에서도 코드가 보이게)
    const linkLeft = () => linkRemainMs(linkUi.gotAt, performance.now());
    const live = linkUi.code && linkLeft() > 0;
    if (live) {
      const card = mk("div", "tv2-link-code");
      const codeEl = mk("b", "tv2-link-code-text", formatLinkCode(linkUi.code));
      codeEl.setAttribute("aria-label", `연결 코드 ${linkUi.code.split("").join(" ")}`);
      const remain = mk("span", "tv2-link-remain", `${formatRemain(linkLeft())} 남음`);
      const copy = mkBtn("복사", "", async () => {
        try { await navigator.clipboard.writeText(formatLinkCode(linkUi.code)); spawnToast("코드를 복사했어요", "check"); }
        catch { spawnToast("복사하지 못했어요. 코드를 직접 적어 주세요", "warn"); }
      });
      card.append(codeEl, remain, copy);
      box.append(card, mk("p", "tv2-pl-note", "다른 기기에 입력해 주세요. 10분 동안 한 번만 쓸 수 있어요"));
      stopLinkTimer();
      linkUi.timer = setInterval(() => {
        const left = linkLeft();
        if (left <= 0 || activeTab !== "settings") { stopLinkTimer(); if (left <= 0) { linkUi.code = ""; rerender(); } return; }
        if (remain.isConnected) remain.textContent = `${formatRemain(left)} 남음`;
      }, 1000);
    } else {
      box.append(mkBtn(linkUi.busy === "create" ? "코드 만드는 중…" : "이 가게를 다른 기기에서 열기 (코드 받기)", "", async () => {
        linkUi.busy = "create"; linkUi.msg = ""; rerender();
        // 코드가 가리킬 서버 저장을 지금 상태로 맞춘다
        persistLocalSave(state);
        const saved = TEST_SERVER_NO_SAVE ? true : await syncCloud("save");
        const r = cloudNewer ? { ok: false, data: { error: "stale" } }
          : !saved ? { ok: false, data: { error: "network" } }
          : await tycoonPost({ action: "link-create" });
        linkUi.busy = false;
        if (r.ok) { linkUi.code = r.data.code; linkUi.gotAt = performance.now(); }
        else linkUi.msg = linkErrorText(r.data.error);
        rerender();
      }, Boolean(linkUi.busy)));
    }

    // ② 다른 기기의 가게를 이 기기로
    const row = mk("div", "tv2-link-row");
    const input = document.createElement("input");
    input.className = "tv2-input tv2-link-input";
    input.type = "text";
    input.maxLength = 9;
    input.placeholder = "예: K7Q-4MZ";
    input.autocomplete = "off";
    input.autocapitalize = "characters";
    input.spellcheck = false;
    input.setAttribute("aria-label", "다른 기기에서 받은 연결 코드");
    input.value = linkUi.input;
    const go = mkBtn(
      linkUi.busy === "use" ? "불러오는 중…" : linkUi.armed ? "네, 바꿀게요" : "코드로 불러오기",
      linkUi.armed ? "is-pink" : "",
      async () => {
        if (cleanLinkCode(linkUi.input).length < 6) { linkUi.msg = "코드 6자리를 입력해 주세요."; rerender(); return; }
        if (!linkUi.armed) { linkUi.armed = true; linkUi.msg = ""; rerender(); return; }
        linkUi.busy = "use"; linkUi.armed = false; rerender();
        const err = await useLinkCode(linkUi.input, { dropOld: true });
        linkUi.busy = false;
        if (err) { linkUi.msg = linkErrorText(err); rerender(); }
      },
      Boolean(linkUi.busy),
    );
    input.addEventListener("input", () => {
      input.value = formatLinkCode(input.value);
      linkUi.input = input.value;
      if (linkUi.armed) { linkUi.armed = false; rerender(); }
    });
    row.append(input, go);
    attachCodeCells(input);
    box.append(row);
    if (linkUi.armed) {
      box.append(mk("p", "tv2-link-warn", `지금 이 기기의 ${state.shopName}(Lv.${state.level}, ${state.day}일차)은 사라지고 코드의 가게로 바뀌어요. 한 번 더 누르면 바꿔요.`));
    }
    if (linkUi.msg) {
      const msg = mk("p", "tv2-link-warn", linkUi.msg);
      msg.setAttribute("role", "alert");
      box.append(msg);
    }
    box.append(infoNote("link", "두 기기가 같은 가게를 써요. 나중에 저장한 쪽이 남아요", "개인정보는 받지 않아요. 초대제 기간에는 다른 기기도 초대코드로 먼저 입장해야 해요. 저장 데이터를 초기화하면 이 기기의 연결이 끊기고 서버에 올라간 가게도 지워져요."));
    return [title, box];
  }

  // ══════════ Phase 2 운영 패널 ══════════
  const mk = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const mkBtn = (label, cls, onClick, disabled = false) => {
    const b = mk("button", `tv2-btn ${cls || ""}`, label);
    b.type = "button";
    b.disabled = disabled;
    b.addEventListener("click", onClick);
    return b;
  };
  /**
   * 짧은 한 줄 + ⓘ: 자세한 설명은 접어 두고 누르면 그 자리에 펼친다 (사용자 피드백 12-07: 글 설명이 너무 많다).
   * key 로 펼친 상태를 기억해 시트가 다시 그려져도 닫히지 않는다. short 가 비면 ⓘ 줄만 그린다.
   */
  const infoOpen = new Set();
  const infoNote = (key, short, detail, { warn = false, cls = "tv2-pl-note" } = {}) => {
    const wrap = mk("div", "tv2-info" + (warn ? " is-warn" : ""));
    const line = mk("p", `${cls} tv2-info-line` + (warn ? " is-warn" : ""));
    if (short) line.append(mk("span", null, short));
    const btn = mk("button", "tv2-info-btn", "i");
    btn.type = "button";
    btn.setAttribute("aria-label", "자세히");
    const more = mk("p", "tv2-info-detail", detail);
    const sync = () => {
      const open = infoOpen.has(key);
      more.hidden = !open;
      btn.setAttribute("aria-expanded", String(open));
      btn.classList.toggle("is-open", open);
    };
    btn.addEventListener("click", () => {
      if (infoOpen.has(key)) infoOpen.delete(key); else infoOpen.add(key);
      sync();
    });
    line.append(btn);
    wrap.append(line, more);
    sync();
    return wrap;
  };
  /**
   * 짧은 줄 없이 ⓘ 만 있는 설명은 빈 줄로 따로 두지 않고 섹션 제목 옆에 붙인다 (매점 시트 「i」만 있는 빈 줄 버그).
   * 짧은 줄이 있으면 그대로 둔다. 펼친 설명은 제목 바로 아래에 열린다.
   */
  const infoOnTitle = (title, note) => {
    const line = note.querySelector(".tv2-info-line");
    if (!title || !line || line.querySelector("span")) return note;
    const btn = line.querySelector(".tv2-info-btn");
    title.classList.add("has-info");
    title.append(btn);
    line.remove();
    title.after(note);
    return null;
  };
  /**
   * 사장님 휴식 오락기: 매장 입구 옆 오락기 코너를 누르면 열린다 (예전엔 설정 → 손님용 PC 바탕화면이었다).
   * 게임 창은 app.js 의 window.cafeOpenGame(id)가 열고 게임 코드를 처음 한 번만 불러온다.
   * 게임 창이 열려 있는 동안 매장 시간은 멈춘다 (isAutoPaused).
   */
  function renderArcadeSheet(title, body) {
    setIconLabel(title, "joystick", "사장님 휴식 오락기", 1);
    body.append(mk("p", "tv2-pl-note", "하는 동안 매장 시간 정지"));
    const grid = mk("div", "tv2-arcade-grid");
    for (const g of ARCADE_GAMES) {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "tv2-arcade-card";
      const icon = mk("span", "tv2-arcade-ico");
      icon.append(iconEl(g.icon, 2));
      const text = mk("span", "tv2-arcade-text");
      text.append(mk("b", null, g.name), mk("small", null, g.desc));
      card.append(icon, text);
      card.addEventListener("click", () => {
        if (typeof window.cafeOpenGame !== "function" || !document.getElementById(g.id)) return;
        closeSheet();
        pressedKeys.clear();
        playChime("tap");
        window.cafeOpenGame(g.id);
      });
      grid.append(card);
    }
    body.append(grid);
  }
  const after = (ok) => {
    if (!ok) return;
    flushEvents(); persistLocalSave(state); renderHud();
    const sb = document.getElementById("tv2-sheet-body");
    const top = sb?.scrollTop || 0;
    renderSheet();
    if (sb) sb.scrollTop = top; // 칩을 눌러 다시 그려도 보던 위치 유지
  };

  // ══════════ v4: 브리핑 · 경쟁점 · 전용석 · 손님 속마음 ══════════
  const whyChip = (text, cls) => mk("span", `tv2-why ${cls || ""}`, text);
  const signed = (n) => `${n > 0 ? "+" : "−"}${Math.abs(n)}`;
  const PART_SHORT = { morning: "오전", lunch: "점심", afternoon: "오후", school: "하교", evening: "퇴근", late: "심야 전", night: "심야" };
  const CROWD_SHORT = { student: "학생", univ: "대학생", worker: "직장인", owl: "밤샘" };
  /** 요일·달력 효과(fx)를 ▲▼ 칩으로: 「학생 ▲20%」 「직장인 ▼10%」 (사용자 피드백 12-07: 줄글 대신 그림) */
  const fxPct = (label, m) => {
    const p = Math.round(((m || 1) - 1) * 100);
    return p ? whyChip(`${label} ${p > 0 ? "▲" : "▼"}${Math.abs(p)}%`, p > 0 ? "is-up" : "is-down") : null;
  };
  const fxChips = (fx = {}) => [
    fxPct("손님", fx.spawnMult),
    ...Object.entries(fx.crowdMult || {}).map(([id, m]) => fxPct(CROWD_SHORT[id] || id, m)),
    fxPct("체류", fx.stayMult), fxPct("음료", fx.drinkMult), fxPct("면류", fx.noodleMult),
    ...Object.entries(fx.zoneFee || {}).map(([id, m]) => fxPct(`${ZONES.find((z) => z.id === id)?.name || id} 요금`, m)),
  ].filter(Boolean);
  /** 작은 이름표 + 칩 줄 */
  const labeledRow = (label, chips, cls = "") => {
    const row = mk("div", `tv2-brief-row tv2-labeled ${cls}`.trim());
    row.append(mk("small", "tv2-row-label", label), ...chips);
    return row;
  };

  /** 경영 탭 맨 위: 유행 차트 · 시간대별 손님 흐름 · 오늘 놓친 손님 · 만족도 원인 */
  /**
   * 명소 이상인데 PC Lv.1 구역이 남아 있으면 경고 (12-07 사용자 결정: 돈을 받쳐 주지 않고 미리 알려 준다).
   * 「올리면 하루 약 +N G」는 최근 3일 PC 요금을 구역 몫으로 나눠 요금 배율 차이만큼 어림한다.
   */
  function lowPcWarning() {
    if (shopRankTier(state) < 2) return null;
    const open = ZONES.filter((z) => state.unlockedZones.includes(z.id));
    const low = open.filter((z) => (state.zonePcTier[z.id] || 1) === 1);
    if (!low.length) return null;
    const M = BALANCE.pcTierFeeMult;
    const weight = (z) => activeZoneSeats(state, z).length * (BALANCE.zoneHourlyRate[z.id] || 10) * M[(state.zonePcTier[z.id] || 1) - 1];
    const total = open.reduce((a, z) => a + weight(z), 0) || 1;
    const hist = (state.econ?.history || []).slice(-3);
    const pcAvg = hist.length ? hist.reduce((a, h) => a + (h.i?.[0] || 0), 0) / hist.length : 0;
    const best = low.map((z) => ({ z, gain: Math.round(pcAvg * (weight(z) / total) * (M[1] / M[0] - 1)) })).sort((a, b) => b.gain - a.gain)[0];
    const cost = pcUpgradeCost(best.z, 1);
    const losing = hist.length >= 3 && hist.every((h) => (h.i || []).reduce((a, v) => a + v, 0) - (h.e || []).reduce((a, v) => a + v, 0) < 0);
    return { count: low.length, zone: best.z, gain: best.gain, cost, losing };
  }
  /** 경고 카드: 아이콘 · 구역 · Lv.1 → Lv.2 · +N G/일 · 비용 · 배치 탭 바로가기 */
  function lowPcWarnEl(w) {
    const box = mk("div", "tv2-brief-warn");
    const top = mk("div", "tv2-warn-top");
    top.append(iconEl("warn", 1), mk("b", null, w.losing ? "3일째 적자예요. PC가 낡았어요" : `PC Lv.1 구역 ${w.count}곳`));
    const row = mk("div", "tv2-warn-row");
    const lv = mk("span", "tv2-warn-lv");
    lv.append(mk("span", null, "Lv.1"), iconEl("arrow_r", 0.8), mk("b", null, "Lv.2"));
    row.append(mk("span", "tv2-warn-zone", w.zone.name), lv, mk("b", "tv2-warn-gain", w.gain > 0 ? `+${fmtG(w.gain)}/일` : "요금 +25%"));
    const go = mk("button", "tv2-btn", `올리기 ${fmtG(w.cost)}`);
    go.type = "button";
    go.addEventListener("click", () => openSheet("build"));
    row.append(go);
    box.append(top, row);
    box.title = "가게 등급이 오를수록 손님 눈높이도 올라서 Lv.1 PC로는 버티기 어려워요";
    return box;
  }

  function renderBriefing(body) {
    const dist = districtOf(state);
    const t = state.market?.trend || {};
    const rel = activeRelease(state);
    body.append(mk("h3", "tv2-section-title", `${dist.name} 오늘의 브리핑`));
    const card = mk("div", "tv2-item-card tv2-brief");
    const pcWarn = lowPcWarning();
    if (pcWarn) card.append(lowPcWarnEl(pcWarn));

    // 달력·날씨: 방학·대회 시즌·비/눈 등 오늘 손님 흐름을 바꾸는 요인
    const cal = calendarNow(state);
    const calRow = mk("div", "tv2-brief-row");
    for (const id of cal.active) {
      const def = CALENDAR_EVENTS[id];
      if (!def || id === "sunny_day") continue;
      const chip = whyChip(calendarEventName(id, cal.seasonId), def.kind === "season" ? "is-key" : "");
      chip.title = def.desc;
      calRow.append(chip);
    }
    const pctChip = (label, m) => {
      const p = Math.round((m - 1) * 100);
      if (Math.abs(p) >= 3) calRow.append(whyChip(`${label} ${p > 0 ? "+" : "−"}${Math.abs(p)}%`, p > 0 ? "is-up" : "is-down"));
    };
    pctChip("손님", cal.spawnMult);
    // 가게 등급 보너스와 경쟁점에 뺏기는 손님을 따로 보여 준다 (뮤즈 검수 12-07: 등급 +5%가 체감 안 됨)
    const rankSpawn = shopRankBonus(state).spawnMult || 1;
    if (rankSpawn > 1) calRow.append(whyChip(`가게 등급 덕에 손님 +${Math.round((rankSpawn - 1) * 100)}%`, "is-up"));
    const f3Spawn = rankFloorSpawnMult(state);
    if (f3Spawn > 1.001) calRow.append(whyChip(`3층 ${isTournamentDay(state) ? "대회" : "방송"} 보고 온 손님 +${Math.round((f3Spawn - 1) * 100)}%`, "is-up"));
    const rivalCut = Math.round((1 - rivalSpawnMult(state)) * 100);
    if (rivalCut >= 3) calRow.append(whyChip(`옆 가게에 뺏긴 손님 −${rivalCut}%`, "is-down"));
    else if (rivalCut <= -3) calRow.append(whyChip(`옆 가게가 문 닫아 손님 +${-rivalCut}%`, "is-up"));
    pctChip("체류", cal.stayMult);
    pctChip("면류 주문", cal.noodleMult);
    pctChip("음료 주문", cal.drinkMult);
    const shift = activeTrendShift(state);
    const shiftG = gameDef(shift?.game);
    if (shiftG) calRow.append(whyChip(`오늘만 깜짝 유행 ${shiftG.name}`, "is-key"));
    if (calRow.childElementCount) {
      const weather = CALENDAR_EVENTS[cal.weather]?.title || "맑음";
      card.append(mk("p", "tv2-brief-note", `오늘의 달력 (날씨 ${weather})`), calRow);
    }
    // 이번 주 달력: 7일치 날씨·방학·대회 (다가오는 이벤트는 D-n)
    const week = calendarAhead(state, 7);
    const strip = mk("div", "tv2-cal-week");
    strip.setAttribute("aria-label", "이번 주 달력");
    for (const d of week) {
      const cell = mk("div", "tv2-cal-day" + (d.offset === 0 ? " is-today" : "") + (d.events.length ? " is-event" : ""));
      cell.append(mk("small", null, `${d.weekday?.short || ""} ${d.offset === 0 ? "오늘" : `${d.day}일`}`.trim()), iconEl(CALENDAR_EVENTS[d.weather]?.icon || "spring", 1));
      if (d.events.length) cell.append(mk("b", null, d.events[0].short));
      cell.title = [d.weekday?.title, CALENDAR_EVENTS[d.weather]?.title, ...d.events.map((e) => e.name)].filter(Boolean).join(" · ");
      strip.append(cell);
    }
    const next = week.find((d) => d.offset > 0 && d.starts.length);
    const todayWd = weekdayOf(state.day);
    const wdRow = labeledRow(`${todayWd.short}요일`, [whyChip(todayWd.title, "is-key"), ...fxChips(todayWd.fx)]);
    wdRow.title = todayWd.desc;
    card.append(strip, wdRow);
    {
      // 가게 기념일·예고형 방문 (축 10): 예고가 있으면 칩으로, 없어도 가게 연표로 가는 버튼은 둔다
      const occ = occasionForecast(state);
      const chips = occ.map((f) => whyChip(`${f.kind === "buff" ? `${f.left}일 남음` : f.dday === 0 ? "오늘" : `D-${f.dday}`} ${f.title}`, f.dday === 0 ? "is-key" : ""));
      const link = mkBtn("기념일과 가게 연표", "tv2-occ-link", () => { openSheet("occasions"); playChime("tap"); });
      card.append(labeledRow("기념일", [...chips, link]));
    }
    if (next) {
      const ev = next.events.find((e) => next.starts.includes(e.id));
      if (ev) {
        const def = CALENDAR_EVENTS[ev.id];
        const evRow = labeledRow(`D-${next.offset}`, [whyChip(ev.name, "is-key"), ...fxChips(def?.fx)], "is-soon");
        evRow.title = def?.desc || "";
        card.append(evRow);
      }
    }

    const chart = mk("div", "tv2-brief-row");
    const hot = gameDef(t.hot), rising = gameDef(t.rising), cold = gameDef(t.cold), relG = gameDef(rel?.game);
    if (relG) chart.append(whyChip(`신작 ${relG.name} (PC Lv.${relG.minTier}, ${rel.until - state.day + 1}일 남음)`, "is-key"));
    if (hot) chart.append(whyChip(`유행 ${hot.name} (PC Lv.${hot.minTier})`, "is-key"));
    if (rising) chart.append(whyChip(`뜨는 중 ${rising.name} (PC Lv.${rising.minTier}, 다음 주 유행)`, "is-up"));
    if (cold) chart.append(whyChip(`한물감 ${cold.name}`, ""));
    const weekLeft = TREND.weekDays - ((state.day - 1) % TREND.weekDays);
    // 모니터 색 범례: 매장 화면의 모니터가 손님이 하는 게임 색으로 켜진다 (렌더러 GAME_SCREEN 과 같은 값)
    const legend = mk("div", "tv2-game-legend");
    for (const g of GAMES) {
      const item = mk("span", null);
      const sw = mk("i");
      sw.style.background = GAME_SCREEN[g.id]?.screen || "#ddd";
      sw.style.boxShadow = `inset 0 -3px 0 ${GAME_SCREEN[g.id]?.ui || "#bbb"}`;
      item.append(sw, document.createTextNode(`${g.name} · Lv.${g.minTier}`));
      legend.append(item);
    }
    card.append(
      infoNote("game-chart", `이번 주 게임 차트 (${weekLeft}일 뒤 바뀜)`, "유행 게임 손님은 2배 넘게 와요. 권장 사양보다 낮은 PC에 앉으면 렉 때문에 불만이 쌓이고, 아예 안 돌아가면 그냥 나가요. 모니터는 손님이 하는 게임 색으로 켜져요. 화면이 끊기는 자리는 사양이 모자란 거예요.", { cls: "tv2-brief-note" }),
      chart,
      legend,
    );

    const parts = DAY_PARTS.filter((p) => p.to <= 24);
    const nowId = dayPartAt(state.minutes).id;
    const rates = parts.map((p) => partRate(state, p.from * 60));
    const maxRate = Math.max(...rates);
    const flow = mk("div", "tv2-flow");
    parts.forEach((p, i) => {
      const col = mk("div", state.dayPhase !== "prep" && p.id === nowId ? "is-now" : "");
      const bar = mk("i");
      bar.style.height = `${Math.max(8, Math.round((rates[i] / maxRate) * 100))}%`;
      const top = crowdWeights(state, p.from * 60).sort((a, b) => b[1] - a[1])[0];
      col.title = `${p.from}시부터 ${p.to}시 ${p.name}, 손님 ${+rates[i].toFixed(2)}배`;
      const well = mk("span", "tv2-flow-well");
      well.append(bar);
      // 6칸 막대라 모바일(390px)에선 한 줄에 다 안 들어간다 → 시각 / 구간 / 주 손님층(짧은 이름) 세 줄로
      col.append(well, mk("small", null, `${p.from}시`), mk("small", null, PART_SHORT[p.id]), mk("small", "is-crowd", CROWD_SHORT[top[0]] || CROWDS[top[0]].label));
      flow.append(col);
    });
    card.append(infoNote("district-flow", "시간대별 손님", dist.desc, { cls: "tv2-brief-note" }), flow);

    const miss = missedSummary(state);
    if (miss.total) {
      const row = mk("div", "tv2-brief-row");
      for (const [id, n] of miss.entries.slice(0, 3)) {
        const g = gameDef(id);
        row.append(whyChip(`${g.name} ${n}명 (PC Lv.${g.minTier} 필요)`, "is-down"));
      }
      card.append(mk("p", "tv2-brief-note", `오늘 사양을 보고 그냥 돌아간 손님 ${miss.total}명`), row);
    }

    const why = Object.entries(state.ledger?.satWhy || {})
      .map(([k, v]) => ({ label: SAT_REASONS[k] || k, delta: Math.round(v) }))
      .filter((r) => r.delta)
      .sort((a, b) => a.delta - b.delta);
    if (why.length) {
      const row = mk("div", "tv2-brief-row");
      for (const r of why.slice(0, 8)) row.append(whyChip(`${r.label} ${signed(r.delta)}`, r.delta > 0 ? "is-up" : "is-down"));
      card.append(mk("p", "tv2-brief-note", "오늘 만족도 원인"), row);
    }
    body.append(card);
  }

  /** 경영 탭: 가게 장기 등급 (골목 가게 → 동네 가게 → 동네 명소 → 지역 대표 → 전국구) */
  function renderShopRankCard(body) {
    const r = shopRankSummary(state);
    body.append(mk("h3", "tv2-section-title", "가게 등급"));
    const card = mk("div", "tv2-item-card tv2-rank-card");
    const head = mk("div", "tv2-rank-head");
    head.append(mk("em", `tv2-rank-badge is-tier${r.tier}`, r.name), mk("span", null, r.desc));
    card.append(head);
    const perks = [];
    if (r.bonus.spawnMult > 1) perks.push(`손님 유입 +${Math.round((r.bonus.spawnMult - 1) * 100)}%`);
    if (r.bonus.heartsPerDay) perks.push(`매일 인기도 +${r.bonus.heartsPerDay}`);
    const sc = scalingSummary(state);
    if (sc.feePct) perks.push(`요금 +${sc.feePct}%`);
    if (perks.length) card.append(labeledRow("혜택", perks.map((x) => whyChip(x, "is-up"))));
    // 장기 스케일링: 이름난 가게일수록 커지는 압박 (사용자 승인 12-07) — 숨기지 않고 보여 준다
    if (sc.expectSat || sc.wears) {
      const press = [`손님 기대치 ${sc.expectSat}`, `임대료 +${sc.rentPct}%`];
      if (sc.rivalPct) press.push(`경쟁점 매력 +${sc.rivalPct}%`);
      if (sc.wears) press.push("장비 노후 → 구역 카드에서 정비");
      card.append(labeledRow("압박", press.map((x) => whyChip(x, "is-down"))));
    }
    // 5단계 전체 사다리: 지난 등급 ✓, 지금 등급, 다음 등급과 그 위까지 조건 요약 (뮤즈 검수 12-07: 전체 목록이 안 보임)
    const reqShort = (q) => q.id === "earned" ? `매출 ${q.goal.toLocaleString("ko-KR")}G`
      : q.id === "sat" ? `평점 ${q.goal}%` : q.id === "regulars" ? `단골 ${q.goal}명`
        : q.id === "zones" ? `구역 ${q.goal}개` : q.id === "rivals" ? `경쟁점 ${q.goal}승` : `${q.label} ${q.goal}`;
    const ladder = mk("ol", "tv2-rank-ladder");
    for (const def of SHOP_RANKS) {
      const state_ = def.tier < r.tier ? "is-done" : def.tier === r.tier ? "is-now" : def.tier === r.tier + 1 ? "is-next" : "";
      const li = mk("li", state_);
      const tag = def.tier < r.tier ? "달성" : def.tier === r.tier ? "지금" : def.tier === r.tier + 1 ? "다음" : "";
      li.append(mk("em", `tv2-rank-badge is-tier${def.tier}`, def.name));
      li.append(mk("span", null, def.reqs.length ? def.reqs.map(reqShort).join(" · ") : "시작 등급"));
      if (tag) li.append(mk("small", null, tag));
      const extra = [];
      if (def.bonus.spawnMult > 1) extra.push(`유입 +${Math.round((def.bonus.spawnMult - 1) * 100)}%`);
      if (def.reward) extra.push(rewardLabel(def.reward));
      if (extra.length) li.title = extra.join(" · ");
      ladder.append(li);
    }
    card.append(ladder);
    if (r.next) {
      card.append(labeledRow("다음", [mk("em", `tv2-rank-badge is-tier${r.tier + 1}`, r.next.name), ...String(r.next.rewardLabel).split(/\s*·\s*/).map((x) => whyChip(x, "is-key"))]));
      const list = mk("div", "tv2-rank-reqs");
      for (const q of r.reqs) {
        const row = mk("div", "tv2-rank-req" + (q.met ? " is-met" : ""));
        const valueText = q.id === "dominance" ? (q.met ? "달성" : "미달성")
          : q.id === "net" || q.id === "earned" ? `${fmtG(q.value)} / ${fmtG(q.goal)}`
            : q.id === "sat" ? `${Math.round(q.value)}% / ${q.goal}%` : `${q.value} / ${q.goal}`;
        row.append(mk("span", null, `${q.met ? "✓ " : ""}${q.label}`), mk("b", null, valueText));
        const bar = mk("div", "tv2-progress");
        const fill = mk("i");
        fill.style.width = `${q.pct}%`;
        bar.append(fill);
        row.append(bar);
        list.append(row);
      }
      card.append(list);
    } else {
      card.append(mk("p", "tv2-brief-note", "최고 등급이에요. 이제 전국에서 손님이 찾아와요."));
    }
    renderBranchOpenRow(card, r.tier);
    body.append(card);
  }

  // ══════════ 2호점 화면 (docs/second-shop-plan.md 6장, 문구는 12-14 사용자 승인 표) ══════════
  const branchLabel = (id) => `${String(id || "b1").slice(1)}호점`;
  const lastNet = (shop) => { const h = shop?.econ?.history; return Array.isArray(h) && h.length ? Number(h[h.length - 1].net) || 0 : 0; };

  /** 가게 등급 카드 아래 「n호점 내기」(2~4호점). 골목 가게 때는 안 보이고, 조건이 모자라면 잠긴 채 한 줄 안내 */
  function renderBranchOpenRow(card, tier) {
    if (state.scenario || shopCount(state) >= BRANCH.max || tier < 1) return;
    const can = canOpenBranch(state);
    const locked = ["rank", "zones", "branchRank", "branchZones"].includes(can.reason); // 3, 4호점은 앞서 연 가게도 자리 잡아야 (문구는 승인 뒤에)
    const day = !locked && can.reason === "phase";
    const row = mk("div", "tv2-branch-open");
    row.append(mkBtn(`${shopCount(state) + 1}호점 내기`, locked || day ? "" : "is-mint", () => openBranchDistrict(), locked || day));
    const behind = can.id ? branchesOf(state).find((b) => b.id === can.id) : null;
    const behindName = behind ? (behind.shop.shopName || branchLabel(behind.id)) : "";
    if (locked) row.append(mk("p", "tv2-brief-note", behindName ? `「${behindName}」도 동네 명소가 되고 1층 구역을 다 열면 낼 수 있어요` : "동네 명소가 되고 1층 구역을 다 열면 낼 수 있어요"));
    else if (day) row.append(mk("p", "tv2-brief-note", "영업이 끝나면 낼 수 있어요"));
    card.append(row);
  }

  /** 개업 1: 동네 고르기 (가게가 있는 상권은 빼고) */
  function openBranchDistrict() {
    const used = usedDistricts(state);
    const options = DISTRICTS.filter((d) => !used.includes(d.id));
    const title = `${shopCount(state) + 1}호점 내기`;
    // 동네마다 이름과 설명을 한 칸에 (설명 따로, 버튼 따로 짝 맞춰 읽지 않게, 12-14 디자인 점검). 취소는 아래 버튼 하나
    showNotice(title, ["어느 동네에 낼까요? 아직 가게가 없는 동네만 고를 수 있어요."], [{ label: "취소" }]);
    const body = document.getElementById("tv2-notice-body");
    if (!body) return;
    const pick = mk("div", "tv2-district-pick");
    for (const d of options) {
      const b = mk("button", "tv2-district-opt");
      b.type = "button";
      b.append(mk("b", null, d.name), mk("small", null, d.desc));
      b.addEventListener("click", () => { hideNotice(); openBranchConfirm(d); });
      pick.append(b);
    }
    body.append(pick);
  }

  /** 개업 2: 이름 짓고 확인 */
  function openBranchConfirm(d) {
    const no = shopCount(state) + 1;
    const cost = nextOpenCost(state);
    const defName = `${state.shopName} ${no}호점`.slice(0, 14);
    const lack = cost - (state.gold || 0);
    const askLine = (name) => `「${name}」${pickJosa(name, "을/를")} ${d.name} 상권에 열까요? 개업 자금 ${fmtG(cost)}가 나가요.`;
    const actions = [{ label: "취소" }];
    if (lack <= 0) {
      actions.unshift({ label: "개업하기", cls: "is-mint", onClick: () => {
        const name = (input.value || "").trim().slice(0, 14) || defName;
        const res = openBranch(state, { shopName: name, district: d.id });
        if (!res.ok) return;
        flushEvents(); persistLocalSave(state); renderHud(); if (activeTab) renderSheet(); syncCloud("save");
        spawnFloat(400, 320, `${name} 개업!`, "level");
        playChime("level");
        openShopList();
      } });
    }
    showNotice(`${no}호점 내기`, [askLine(defName)], actions);
    const body = document.getElementById("tv2-notice-body");
    const ask = body?.firstElementChild;
    const label = mk("label", "tv2-branch-name", `가게 이름 (기본은 「${defName}」)`);
    const input = mk("input", "tv2-input");
    input.type = "text";
    input.maxLength = 14;
    input.placeholder = defName;
    input.addEventListener("input", () => { if (ask) ask.textContent = askLine(input.value.trim() || defName); });
    label.append(input);
    body?.append(label);
    if (lack > 0) body?.append(mk("p", "tv2-brief-note is-warn", `개업 자금이 ${fmtG(lack)} 모자라요`));
  }

  /** 가게 목록 (왼쪽 위 가게 이름을 누르면). 가게마다 이름, 상권, 어제 번 돈 */
  function openShopList() {
    const prep = state.dayPhase === "prep" && !state.scenario;
    const hereId = activeBranchId(state);
    const rows = [
      { id: hereId, name: state.shopName, district: districtOf(state).name, net: lastNet(state), here: true },
      ...branchesOf(state).map((b) => ({
        id: b.id, name: b.shop.shopName || branchLabel(b.id), district: districtOf(b.shop).name,
        net: b.awayDays > 0 ? awayDailyIncome(b.shop, shopCount(state)) : lastNet(b.shop), here: false,
      })),
    ].sort((a, b) => a.id.localeCompare(b.id));
    showNotice("내 가게", [], [{ label: "닫기" }]);
    const body = document.getElementById("tv2-notice-body");
    if (!body) return;
    for (const r of rows) {
      const row = mk("div", "tv2-branch-row" + (r.here ? " is-here" : ""));
      // 이름은 굵게 한 줄, 상권과 어제 금액은 둘째 줄 (금액이 줄바꿈으로 갈라지지 않게, 손해는 결산서처럼 빨강)
      const info = mk("p", null);
      const money = mk("span", "tv2-branch-net" + (r.net < 0 ? " is-loss" : ""), signedG(r.net));
      const sub = mk("small", "tv2-branch-sub", `${r.district} 상권, 어제 `);
      sub.append(money);
      info.append(mk("b", null, r.name), sub);
      row.append(info);
      if (r.here) row.append(mk("span", "tv2-here-tag", "지금 여기"));
      else if (prep) row.append(mkBtn("옮기기", "is-mint", () => { hideNotice(); goToBranch(r.id); }));
      else row.append(mk("small", null, "영업이 끝나면 옮길 수 있어요"));
      body.append(row);
    }
  }

  /** 가게 옮기기 + 「자리 비운 동안」 카드 */
  function goToBranch(id) {
    const res = switchBranch(state, id);
    if (!res.ok) return;
    if (activeTab) closeSheet(); // 다른 가게 화면으로 바뀌니 보던 시트는 닫는다
    replaceState(res.state, { keepCloud: true });
    playChime("tap");
    const { days, earned } = res.away;
    if (days <= 0) return;
    const where = res.state.shopName || branchLabel(id); // 목록에 나오는 가게 이름 그대로
    // 정보성 알림이라 가운데 창 대신 알림 한 줄 (큰 사건만 가운데 창, ui-refresh-plan 4절)
    spawnToast(earned > 0
      ? `${days}일 동안 ${where}에서 ${fmtG(earned)}를 벌었어요.`
      : `${days}일 동안 ${josa(where, "은/는")} 조용히 문을 지켰어요.`, earned > 0 ? "gold" : "moon");
  }

  /** 경영 탭: 능동 마케팅 (SNS 홍보 · 쿠폰 · 전단지) */
  function renderMarketingOps(body) {
    body.append(mk("h3", "tv2-section-title", "마케팅"));
    const mkt = ensureMarketing(state);
    const active = mkt.active && state.day >= mkt.active.startDay && state.day < mkt.active.untilDay ? mkt.active : null;
    const list = mk("div", "tv2-ops-list");
    for (const a of Object.values(MARKETING_ACTIONS)) {
      const isOn = active?.id === a.id;
      const cdUntil = mkt.cooldownUntil?.[a.id] || 0;
      const cooling = !isOn && state.day < cdUntil;
      const line = mk("div", "tv2-ops-line" + (isOn ? " is-on" : ""));
      const facts = mk("div", "tv2-ops-facts");
      facts.append(mk("b", null, a.name), whyChip(`손님 ▲${Math.round((a.spawnBoost - 1) * 100)}%`, "is-up"),
        ...Object.entries(a.crowdBonus).map(([id, m]) => whyChip(`${CROWD_SHORT[id] || id} ▲${Math.round((m - 1) * 100)}%`, "")),
        whyChip(`${a.durationDays}일`, ""));
      line.append(facts);
      const label = isOn ? `진행 중, ${active.untilDay - state.day}일 남았어요`
        : cooling ? `재사용 ${cdUntil}일차부터` : `${a.cost}G 집행`;
      line.append(goldShort(mkBtn(label, isOn ? "is-mint" : "", () => after(launchMarketing(state, a.id).ok), isOn || cooling || Boolean(active) || state.gold < a.cost), a.cost));
      list.append(line);
    }
    body.append(list);
  }

  /** 경영 탭: 기간별 추이 (최근 7일 / 14일) */
  let trendDays = 7;
  function renderTrendChart(body) {
    const t = periodTrend(state, trendDays);
    const head = mk("div", "tv2-trend-head");
    head.append(mk("h3", "tv2-section-title", `최근 ${t.days}일 추이`));
    const toggle = mk("div", "tv2-ops-btns");
    for (const d of [7, 14]) {
      const b = mk("button", "tv2-chip", `${d}일`);
      b.type = "button";
      b.setAttribute("aria-pressed", String(trendDays === d));
      b.addEventListener("click", () => { trendDays = d; after(true); });
      toggle.append(b);
    }
    head.append(toggle);
    body.append(head);
    if (!t.series.length) {
      body.append(mk("p", "tv2-pl-note", "첫 정산 뒤부터 보여요"));
      return;
    }
    const chart = mk("div", "tv2-trend-chart");
    const maxRev = Math.max(1, ...t.series.map((r) => r.rev));
    for (const r of t.series) {
      const col = mk("div", "tv2-trend-col");
      const well = mk("span", "tv2-trend-well");
      const bar = mk("i", r.net < 0 ? "is-loss" : "");
      bar.style.height = `${Math.max(4, Math.round((r.rev / maxRev) * 100))}%`;
      well.append(bar);
      col.title = `${r.day}일차 매출 ${fmtG(r.rev)}, 순이익 ${signedG(r.net)}, 손님 ${(r.guests ?? 0).toLocaleString("ko-KR")}명${r.sat === null ? "" : `, 만족도 ${Math.round(r.sat)}%`}`;
      col.append(well, mk("small", null, `${r.day}일`));
      chart.append(col);
    }
    // 범례는 이 매출 차트 바로 밑에 (아래 「최근 N일 순이익」 차트의 범례처럼 보이던 것 · 12-08 디자인 점검)
    const legend = mk("div", "tv2-trend-legend");
    legend.append(mk("span", "is-rev", "하루 매출"), mk("span", "is-loss", "적자"));
    body.append(chart, legend);
    const tot = t.totals;
    const delta = t.periodDelta;
    const deltaText = (v, fmt) => (v === null || v === undefined ? "" : ` (${v >= 0 ? "+" : "−"}${fmt(Math.abs(v))})`);
    const row = mk("div", "tv2-brief-row");
    row.append(
      whyChip(`매출 ${fmtG(tot.rev)}${delta ? deltaText(delta.rev, fmtG) : ""}`, delta && delta.rev < 0 ? "is-down" : "is-key"),
      whyChip(`순이익 ${signedG(tot.net)}`, tot.net < 0 ? "is-down" : "is-up"),
      whyChip(`손님 ${(tot.guests ?? 0).toLocaleString("ko-KR")}명${delta ? deltaText(delta.guests, (v) => `${v.toLocaleString("ko-KR")}명`) : ""}`, ""),
    );
    if (tot.sat !== null) row.append(whyChip(`평균 만족도 ${Math.round(tot.sat)}%`, ""));
    if (delta) legend.append(mk("span", null, `( ) 전 ${t.days}일 대비`));
    body.append(row);
  }

  /** 경영 탭: 길 건너 경쟁 PC방 현황 */
  // ── 축 11 세금 신고: 경영 탭 카드 1장 (평소 한 줄, 누르면 상세) ──
  const taxUi = { open: false };
  /** 축 12: 지금 하는 게임 집계 카드 (평소 한 줄, 누르면 게임별 인원·사양·유행) */
  const playingUi = { open: false };
  function renderPlayingCard(body) {
    const list = playingNow(state.customers);
    const t = state.market?.trend || {};
    const rel = activeRelease(state);
    const rn = releaseNotice(state);
    const card = mk("div", "tv2-item-card tv2-tax tv2-playing");
    const head = mk("button", "tv2-tax-head");
    head.type = "button";
    const summary = list.length ? `지금 ${list.slice(0, 2).map((x) => `${x.name} ${x.count}명`).join(" · ")}${list.length > 2 ? ` 외 ${list.length - 2}종` : ""}` : "지금 게임하는 손님이 없어요";
    head.append(iconEl("joystick", 1), mk("strong", null, "인기 게임"), mk("span", null, summary), mk("i", "tv2-tax-caret", playingUi.open ? "−" : "+"));
    head.addEventListener("click", () => { playingUi.open = !playingUi.open; renderSheet(); });
    card.append(head);
    if (playingUi.open) {
      const rows = mk("div", "tv2-tax-rows");
      const counts = new Map(list.map((x) => [x.id, x.count]));
      const order = [...GAMES].sort((a, b) => (counts.get(b.id) || 0) - (counts.get(a.id) || 0));
      for (const g of order) {
        const tag = rel?.game === g.id ? " · 신작" : t.hot === g.id ? " · 유행" : t.rising === g.id ? " · 뜨는 중" : t.cold === g.id ? " · 한물감" : rn?.game === g.id ? ` · D-${rn.dday} 출시` : "";
        const r = mk("div", "tv2-tax-row");
        const sw = mk("i", "tv2-playing-sw");
        sw.style.background = GAME_SCREEN[g.id]?.ui || "#bbb";
        const name = mk("span", null);
        name.append(sw, document.createTextNode(`${g.name} · ${g.genre} · PC Lv.${g.minTier}${tag}`));
        r.append(name, mk("b", null, `${counts.get(g.id) || 0}명`));
        rows.append(r);
      }
      card.append(rows);
    }
    body.append(card);
  }

  // ── 축 14-5 도감 완성 보상: 경영 탭 카드 1장 (평소 한 줄, 누르면 도감별 진행·못 채운 칸) ──
  const dexUi = { open: false, book: null };
  function renderDexCard(body) {
    const sum = dexSummary(state);
    const card = mk("div", "tv2-item-card tv2-tax tv2-dex");
    const head = mk("button", "tv2-tax-head");
    head.type = "button";
    head.append(iconEl("achv", 1), mk("strong", null, "도감"),
      mk("span", null, sum.map((d) => `${d.name.replace(" 도감", "")} ${d.got}/${d.total}`).join(" · ")),
      mk("i", "tv2-tax-caret", dexUi.open ? "−" : "+"));
    head.addEventListener("click", () => { dexUi.open = !dexUi.open; renderSheet(); });
    card.append(head);
    if (!dexUi.open) { body.append(card); return; }
    for (const d of sum) {
      const row = mk("button", "tv2-dex-book" + (dexUi.book === d.id ? " is-open" : ""));
      row.type = "button";
      const top = mk("div", "tv2-tax-row");
      top.append(mk("span", null, d.name), mk("b", null, `${d.got} / ${d.total}${d.unit} · ${d.pct}%`));
      const bar = mk("div", "tv2-progress");
      const fill = mk("i");
      fill.style.width = `${d.pct}%`;
      bar.append(fill);
      // 도감이 늘어 다시 모으는 단계인데 그 칭호는 이미 받았으면 (검수 10, 12-14 승인 문구)
      const nextOwned = d.next && (state.meta?.unlocks?.titles || []).includes(d.next.title);
      const next = mk("p", "tv2-tax-sub", d.next
        ? (nextOwned ? `${d.next.need}${d.unit} 더 모으면 ${d.next.pct}%를 다시 채워요. 칭호는 이미 받았어요`
          : `${d.next.need}${d.unit} 더 모으면 ${d.next.pct}% · 칭호 '${d.next.title}'${d.next.pct === 100 ? " + 완성 기념 액자" : ""}`)
        : "완성! 칭호와 완성 기념 액자를 받았어요 (배치 탭)");
      row.append(top, bar, next);
      row.addEventListener("click", () => { dexUi.book = dexUi.book === d.id ? null : d.id; renderSheet(); });
      card.append(row);
      if (dexUi.book !== d.id) continue;
      const list = dexEntries(state, d.id);
      const missing = list.filter((e) => !e.got);
      const chips = mk("div", "tv2-dex-chips");
      for (const e of list) {
        const chip = mk("span", "tv2-dex-chip" + (e.got ? " is-got" : ""), e.got || !e.secret ? e.name : "???");
        if (!e.got && e.hint) chip.title = e.hint;
        chips.append(chip);
      }
      card.append(chips);
      const later = missing.filter((e) => e.hint && d.id === "menu" && !e.secret).slice(0, 4);
      if (d.id === "menu" && missing.some((e) => e.secret)) card.append(mk("p", "tv2-tax-sub", "??? 칸은 숨은 레시피예요. 조합실에서 찾아보세요"));
      for (const e of later) card.append(mk("p", "tv2-tax-sub", `${e.name}: ${e.hint}`));
      if (d.id === "title" && missing.length) card.append(mk("p", "tv2-tax-sub", "조건은 업적 도감에서 볼 수 있어요"));
    }
    body.append(card);
  }

  // ── 축 14-2 시나리오 모드 · 14-6 사금융: 경영 탭 카드 1장 (새 탭 없음) ──
  // 본편 상태는 scenarioMain 에 들고 있고, 시나리오 판은 SCENARIO_KEY 에 따로 저장한다. 서버·랭킹에는 올리지 않는다.
  const scenarioUi = { open: false, sharkArm: 0 };
  let scenarioMain = null;
  function readScenarioSave() {
    try {
      const raw = localStorage.getItem(SCENARIO_KEY);
      if (!raw) return null;
      const res = migrateSave(JSON.parse(raw));
      return res?.state?.scenario && scenarioDef(res.state.scenario.id) ? res.state : null;
    } catch { return null; }
  }
  function dropScenarioSave() { try { localStorage.removeItem(SCENARIO_KEY); } catch {} }
  function switchToState(next) {
    exitBuildMode();
    if (activeTab) closeSheet();
    state = next;
    wardrobeCfg = normalizeAvatarCode(state.avatar, 0);
    lastPartKey = ""; lastOccasionKey = "";
    persistLocalSave(state);
    renderer.resetSmartCamera();
    renderHud(); renderQuests(); renderAchvBadge();
  }
  function startScenario(id, { resume = false } = {}) {
    if (state.scenario) return;
    const def = scenarioDef(id);
    if (!def || !isScenarioUnlocked(state, id)) return;
    persistLocalSave(state);
    scenarioMain = state;
    let next = resume ? readScenarioSave() : null;
    if (!next || next.scenario.id !== id) {
      next = applyScenarioSetup(createCleanState({
        shopName: state.shopName, ownerName: state.ownerName, avatar: state.avatar, bossSkin: state.bossSkin, dayPhase: "prep",
        equippedTitle: state.equippedTitle, ...(def.district ? { district: def.district } : {}),
      }), id);
      if (def.rivalNow) openRivalNow(next); // 「길 건너 맞불」: 개업 날 바로 경쟁점이 문을 연다
    }
    switchToState(next);
    playChime("level");
    showNotice(`${def.name} 시나리오 (${def.levelLabel})`, [def.desc, `목표는 ${def.goalText.replace(/^(.*?)(\s*\([^)]*\))?$/, (_, m, paren = "") => `${m}${pickJosa(m, "이에요/예요")}${paren}`)}`, `깨면 칭호 「${def.title.id}」${pickJosa(def.title.id, "을/를")} 본편에 드려요. 실패해도 본편에는 아무 영향이 없고, 언제든 다시 도전할 수 있어요.`], [{ label: "시작", cls: "is-mint" }]);
  }
  function leaveScenario({ keep = false } = {}) {
    if (!state.scenario) return;
    const sc = state.scenario;
    const main = scenarioMain || loadLocalSave() || createCleanState({ dayPhase: "prep" });
    const first = recordScenarioResult(main, state);
    if (keep && sc.status !== "cleared" && sc.status !== "failed") persistLocalSave(state);
    else dropScenarioSave();
    scenarioMain = null;
    switchToState(main);
    syncCloud("save");
    if (first) spawnToast(`시나리오 칭호 「${scenarioDef(sc.id).title.id}」${pickJosa(scenarioDef(sc.id).title.id, "을/를")} 받았어요`, "star");
  }
  function retryScenario() {
    const id = state.scenario?.id;
    if (!id) return;
    dropScenarioSave();
    const main = scenarioMain;
    leaveScenario();
    if (main) startScenario(id);
  }
  function confirmShark() {
    if (!canTakeShark(state).ok) return;
    slideConfirm(`${SHARK_TEXT.name}: 사채를 쓸까요?`, [SHARK_TEXT.pitch, SHARK_TEXT.terms(), "한 판에 한 번만 빌릴 수 있어요. 갚는 날 돈이 모자라면 잔고가 마이너스로 내려가요."], "밀어서 빌리기", () => {
      if (!takeShark(state).ok) return;
      persistLocalSave(state); renderHud(); renderSheet();
      spawnFloat(400, 200, `사채 +${SHARK.amount}G`, "gold");
    });
  }
  /** 하루 정산 뒤 시나리오 결과 안내 (completeDay 의 res.scenario) */
  function announceScenario(r) {
    if (!r || !state.scenario || r.status === "playing") return;
    const def = scenarioDef(state.scenario.id);
    if (r.status === "cleared") {
      playChime("fanfare");
      showNotice(`${def.name} 시나리오를 깼어요`, [`${scenarioProgressText(state)}`, `칭호 「${def.title.id}」${pickJosa(def.title.id, "을/를")} 본편에 드려요.`], [{ label: "본편으로 돌아가기", cls: "is-mint", onClick: () => leaveScenario() }]);
    } else if (r.status === "bankrupt" && canRescue(state)) {
      playChime("miss");
      showNotice("파산 위기", [`잔고가 부채 한도에 닿았어요 (${fmtG(state.gold)}).`, "회생을 신청하면 한 번 더 기회가 있어요: 잔고를 0 G로 맞추고, 사채는 남은 원금만 이자 없이 7일에 나눠 갚아요. 묵은 빚과 마감일은 그대로예요."], [
        { label: "다시 도전", onClick: retryScenario },
        { label: "회생 신청", cls: "is-mint", onClick: () => { if (rescueScenario(state).ok) { persistLocalSave(state); renderHud(); spawnToast("회생 인가: 잔고 0 G에서 다시 시작해요", "heart"); } } },
      ]);
    } else {
      playChime("miss");
      showNotice(`시나리오 실패 · ${def.name}`, [`${scenarioProgressText(state)}`, "본편에는 아무 영향이 없어요. 언제든 다시 도전할 수 있어요."], [
        { label: "본편으로", onClick: () => leaveScenario() },
        { label: "다시 도전", cls: "is-mint", onClick: retryScenario },
      ]);
    }
  }
  /** 시나리오 칸은 가게가 「동네 명소」가 된 뒤에 보인다 (12-17 사용자 「초반부터 나오면 안 돼」). 이미 해 본 사람은 그대로 보인다 */
  function scenarioCardVisible() {
    if (state.scenario || shopRankTier(state) >= 2) return true;
    const rec = state.meta?.scenarios;
    return Boolean((rec && Object.keys(rec).length) || readScenarioSave());
  }
  function renderScenarioCard(body) {
    if (!scenarioCardVisible()) return;
    const card = mk("div", "tv2-item-card tv2-tax tv2-scn");
    const head = mk("button", "tv2-tax-head");
    head.type = "button";
    const sc = state.scenario;
    const cleared = SCENARIOS.filter((d) => state.meta?.scenarios?.[d.id]?.cleared).length;
    const saved = sc ? null : readScenarioSave();
    head.append(iconEl("quest", 1), mk("strong", null, "시나리오"),
      mk("span", null, sc ? `${scenarioDef(sc.id).name} · ${scenarioProgressText(state)}` : `${SCENARIOS.length}개 중 ${cleared}개 성공${saved ? ` · 「${scenarioDef(saved.scenario.id).name}」 이어하기` : ""}`),
      mk("i", "tv2-tax-caret", scenarioUi.open || sc ? "−" : "+"));
    head.addEventListener("click", () => { scenarioUi.open = !scenarioUi.open; renderSheet(); });
    card.append(head);
    if (!(scenarioUi.open || sc)) { body.append(card); return; }
    if (sc) {
      const def = scenarioDef(sc.id);
      card.append(mk("p", "tv2-tax-sub", `${def.levelLabel} · 목표: ${def.goalText}`));
      const rows = mk("div", "tv2-tax-rows");
      const line = (k, v, cls = "") => { const r = mk("div", `tv2-tax-row ${cls}`); r.append(mk("span", null, k), mk("b", null, v)); rows.append(r); };
      if (sc.debts?.old) line(`묵은 빚 (매일 ${fmtG(sc.debts.old.perDay)})`, `남은 ${fmtG(sc.debts.old.remaining)}`, "is-warn");
      if (sc.debts?.shark) line(`사채 (영업 시작 때 매일 ${fmtG(sc.debts.shark.perDay)})`, `남은 ${fmtG(sc.debts.shark.remaining)}`, "is-warn");
      if (rows.childElementCount) card.append(rows);
      if (def.shark) {
        const c = canTakeShark(state);
        const box = mk("div", "tv2-scn-shark");
        box.append(mk("strong", null, SHARK_TEXT.name), mk("p", "tv2-tax-sub", SHARK_TEXT.pitch), mk("p", "tv2-tax-sub", SHARK_TEXT.terms()));
        box.append(mk("p", "tv2-tax-sub", c.ok ? "은행 긴급 대출을 다 쓴 뒤에만 열리는 마지막 줄이에요." : c.reason === "bank_first" ? "은행 긴급 대출을 먼저 써야 열려요." : "이번 판에는 이미 빌렸어요."));
        if (c.ok) box.append(mkBtn("빌리기", "is-pink", confirmShark));
        card.append(box);
      }
      const row = mk("div", "tv2-row");
      row.append(
        mkBtn("포기", "", () => slideConfirm("시나리오를 포기할까요?", ["이 판 기록은 지워지고 본편으로 돌아가요. 본편에는 아무 영향이 없어요."], "밀어서 포기", () => leaveScenario())),
        mkBtn("본편으로", "is-mint", () => leaveScenario({ keep: true })),
      );
      card.append(row, mk("p", "tv2-tax-sub", "본편으로 가도 이 판은 저장돼서 나중에 이어할 수 있어요."));
      body.append(card);
      return;
    }
    for (const def of SCENARIOS) {
      const open = isScenarioUnlocked(state, def.id);
      const rec = state.meta?.scenarios?.[def.id];
      const item = mk("div", "tv2-scn-item" + (open ? "" : " is-locked"));
      const top = mk("div", "tv2-tax-row");
      top.append(mk("span", null, `${def.levelLabel} · ${def.name}`), mk("b", null, rec?.cleared ? `성공, 최단 ${rec.bestDays}일` : open ? `${def.days}일` : "잠김"));
      item.append(top, mk("p", "tv2-tax-sub", open ? `${def.desc} 목표: ${def.goalText}. 보상: 칭호 「${def.title.id}」` : "앞 시나리오를 깨면 열려요"));
      if (open) {
        const resume = saved?.scenario?.id === def.id;
        const btnRow = mk("div", "tv2-row");
        if (resume) btnRow.append(mkBtn("이어하기", "is-mint", () => startScenario(def.id, { resume: true })));
        btnRow.append(mkBtn(resume ? "새로 시작" : "시작", resume ? "" : "is-mint", () => { if (resume) dropScenarioSave(); startScenario(def.id); }));
        item.append(btnRow);
      }
      card.append(item);
    }
    card.append(mk("p", "tv2-tax-sub", "시나리오는 본편과 따로 저장돼요. 실패해도 본편에 영향이 없고, 다시 도전은 자유예요."));
    body.append(card);
  }

  function renderTaxCard(body) {
    const t = ensureTax(state);
    const sum = taxSummary(state);
    const tier = shopRankTier(state);
    const pct = (r) => `${Math.round(r * 100)}%`;
    const card = mk("div", "tv2-item-card tv2-tax" + (sum.kind === "bill" ? " is-due" : ""));
    const head = mk("button", "tv2-tax-head");
    head.type = "button";
    head.append(iconEl("stats", 1), mk("strong", null, "세금 신고"),
      mk("span", null, sum.kind === "bill"
        ? `${taxSeasonName(sum.bill)} 정산서. 낼 세금 ${fmtG(sum.due)}, ${sum.daysLeft}일 안에 내요`
        : `다음 정산서까지 ${sum.daysToBill}일, 지금까지 ${fmtG(sum.estimate)}쯤`),
      mk("i", "tv2-tax-caret", taxUi.open || sum.kind === "bill" ? "−" : "+"));
    head.addEventListener("click", () => { taxUi.open = !taxUi.open; renderSheet(); });
    card.append(head);
    if (!(taxUi.open || sum.kind === "bill")) { body.append(card); return; }
    const done = () => { flushEvents(); persistLocalSave(state); renderHud(); renderSheet(); };
    if (sum.kind === "bill") {
      const b = sum.bill, a = sum.amount;
      const rows = mk("div", "tv2-tax-rows");
      const line = (k, v, cls = "") => { const r = mk("div", `tv2-tax-row ${cls}`); r.append(mk("span", null, k), mk("b", null, v)); rows.append(r); };
      line(`시즌 매출 ${fmtG(b.rev)} → 세율`, pct(b.rate));
      line("시즌 순이익 (이익에만 매김)", fmtG(Math.max(0, b.net)));
      line("세금", fmtG(a.base));
      if (a.deduct) line(`공제 ${a.picks}칸`, `−${fmtG(a.deduct)}`, "is-up");
      if (a.books) line(`장부 정리 환급 (흑자 ${TAX.books.profitDays}일 이상)`, `−${fmtG(a.books)}`, "is-up");
      if (a.evaded) line("줄여 적은 매출", `−${fmtG(a.evaded)}`, "is-warn");
      if (a.capCut) line(`잔고의 ${pct(TAX.cap)} 한도라 면제`, `−${fmtG(a.capCut)}`, "is-up");
      line("낼 세금", fmtG(a.due), "is-total");
      card.append(rows);
      if (a.base > 0) {
        card.append(mk("p", "tv2-tax-sub", t.hired ? "문어 세무사가 공제를 다 챙겨요" : `직접 신고: 이번 시즌에 쓴 항목을 눌러 공제 (칸마다 −${pct(TAX.deduct)})`));
        const chips = mk("div", "tv2-tax-chips");
        for (const d of TAX_DEDUCTIONS) {
          const ok = b.eligible[d.id];
          const on = ok && (b.picked[d.id] || t.hired);
          const c = mk("button", "tv2-stat-chip tv2-fact tv2-tax-chip" + (on ? " is-on" : ""));
          c.type = "button";
          c.disabled = !ok || t.hired;
          c.title = ok ? d.desc : "이번 시즌엔 해당 없음";
          c.append(iconEl(on ? "check" : ok ? "pin" : "lock", 1), mk("span", null, d.name));
          c.addEventListener("click", () => { toggleDeduction(state, d.id); renderSheet(); });
          chips.append(c);
        }
        card.append(chips);
      }
      if (b.offer && !b.evaded) {
        const off = mk("div", "tv2-tax-offer");
        off.append(mk("p", null, `문어 세무사: "매출을 살짝 줄여 적으면 ${fmtG(Math.round((a.due) * TAX.evade.cut))} 아낄 수 있는데... 어때요?"`),
          mk("small", null, `받으면 적발 위험이 +${pct(TAX.evade.risk)}씩 쌓이고, 걸리면 아낀 돈의 ${TAX.evade.penalty}배를 물어요`));
        const row = mk("div", "tv2-tax-btns");
        const yes = mk("button", "tv2-btn", "줄여 적기");
        yes.type = "button";
        yes.addEventListener("click", () => { acceptEvasion(state); playChime("tap"); renderSheet(); });
        const no = mk("button", "tv2-btn is-mint", "정직하게 신고");
        no.type = "button";
        no.addEventListener("click", () => { declineEvasion(state); playChime("tap"); renderSheet(); });
        row.append(no, yes);
        off.append(row);
        card.append(off);
      } else if (b.evaded) {
        card.append(mk("p", "tv2-tax-sub is-warn", `줄여 적었어요. 들킬 확률이 ${pct(Math.min(1, t.risk + TAX.evade.risk))}로 올라가요`));
      }
      const go = mk("button", "tv2-btn is-pink", `지금 신고하기 (−${fmtG(a.due + (t.hired && a.base > 0 ? TAX.octopus.fee : 0))})`);
      go.type = "button";
      go.addEventListener("click", () => {
        const r = fileTax(state);
        if (!r) return;
        playChime(r.penalty ? "miss" : "coin");
        spawnToast(r.penalty ? `세무 조사에 걸렸어요. 가산세 −${fmtG(r.penalty)}` : r.loyal ? `4시즌 연속 성실 납세! ${fmtG(r.loyal)}를 돌려받아요` : `세금을 냈어요 −${fmtG(r.paid + r.fee)}`, r.penalty ? "warn" : "stats");
        taxUi.open = false;
        done();
      });
      card.append(go, mk("small", "tv2-tax-note", `그냥 두면 ${sum.daysLeft}일째 마감 때 공제 없이 자동 신고돼요`));
    } else {
      const c = sum.cur;
      const rows = mk("div", "tv2-tax-rows");
      const line = (k, v) => { const r = mk("div", "tv2-tax-row"); r.append(mk("span", null, k), mk("b", null, v)); rows.append(r); };
      line(`이번 시즌 매출 (${c.days}일)`, fmtG(c.rev));
      line("이번 시즌 순이익", fmtG(c.net));
      line("지금 세율", pct(sum.rate));
      line("성실 납세", `${t.streak % TAX.loyal.seasons}/${TAX.loyal.seasons}시즌`);
      card.append(rows, mk("small", "tv2-tax-note", `세율은 시즌 매출 1만G 미만 0%, 2만G 미만 6%, 3만G 미만 10%, 그 이상 15%예요. 적자 시즌은 0원. 한 번에 잔고의 ${pct(TAX.cap)}까지만 내요`));
      if (t.last) card.append(mk("small", "tv2-tax-note", `지난 신고: ${taxSeasonName(t.last)} ${fmtG(t.last.paid + t.last.fee + t.last.penalty)}${t.last.auto ? " (자동)" : ""}${t.last.penalty ? " · 가산세 포함" : ""}`));
    }
    // 문어 세무사 고용 (동네 명소부터)
    if (!t.hired && tier >= TAX.octopus.minRankTier) {
      const chk = canHireOctopus(state, tier);
      const hire = mk("button", "tv2-btn", `문어 세무사 고용 ${fmtG(TAX.octopus.hire)} (신고마다 ${TAX.octopus.fee}G)`);
      hire.type = "button";
      hire.disabled = !chk.ok;
      if (chk.reason === "gold") goldShort(hire, TAX.octopus.hire);
      hire.addEventListener("click", () => { if (hireOctopus(state, tier).ok) { playChime("hire"); done(); } });
      card.append(hire);
    } else if (t.hired) {
      card.append(mk("small", "tv2-tax-note", `문어 세무사가 있어요. 공제는 알아서, 신고마다 ${TAX.octopus.fee}G`));
    }
    body.append(card);
  }

  function renderRivalCard(body) {
    const ri = rivalInfo(state);
    if (!ri) return;
    body.append(mk("h3", "tv2-section-title", "길 건너 경쟁 PC방"));
    const card = mk("div", "tv2-item-card tv2-brief tv2-rival-card");
    const daysTo = Math.max(0, (state.rival?.announceDay || 0) - state.day);
    // 글 대신: 상태 아이콘 줄 · 점유율 막대(손님 안 뺏기는 선·폐업 쌓이는 선) · 우위 칸 (사용자 피드백 12-07)
    const statusRow = (icon, label, chips) => {
      const row = mk("div", "tv2-rival-status");
      row.append(iconEl(icon, 1.4), mk("b", null, label));
      const chipRow = mk("div", "tv2-brief-row");
      chipRow.append(...chips);
      row.append(chipRow);
      return row;
    };
    if (ri.status === "none") {
      card.append(statusRow("store", "골목 독점", [daysTo > 0 ? whyChip(`경쟁점 소문 D-${daysTo}`, "") : whyChip("길 건너 공사 기미", "is-down")]));
    } else if (ri.status === "announced") {
      const chips = [whyChip(`개업 D-${ri.daysToOpen}`, "is-down"), whyChip(`PC Lv.${ri.tier}`, ""), whyChip(`요금 ×${ri.price.toFixed(2)}`, "")];
      if (ri.styleName) chips.unshift(whyChip(ri.styleName, "is-key"));
      card.append(statusRow("hammer", `'${ri.name}' 공사 중`, chips));
      card.append(labeledRow("미리", [whyChip("평점 ▲", "is-key"), whyChip("PC 사양 ▲", "is-key")]));
      if (ri.styleDesc) card.lastChild.title = ri.styleDesc;
    } else if (ri.status === "closed") {
      card.append(statusRow("crown", `경쟁점 ${ri.defeated}곳 격파`, [
        whyChip(`독점 손님 ▲${Math.round((RIVAL.monopolyMult - 1) * 100)}%`, "is-up"),
        whyChip(`다음 체인점 D-${daysTo}`, "is-down"),
      ]));
    } else {
      const pct = Math.round(ri.share * 100);
      const head = mk("div", "tv2-item-head");
      head.append(mk("span", null, `${ri.name}${ri.styleName ? ` · ${ri.styleName}` : ""} · PC Lv.${ri.tier}`), mk("span", null, `내 점유율 ${pct}%`));
      const bar = mk("div", "tv2-share");
      const fill = mk("i");
      fill.style.width = `${pct}%`;
      bar.append(fill);
      // 기준선: 이 선을 넘으면 손님을 안 뺏김 / 우위가 하루 +1
      const ticks = RIVAL.parShare === RIVAL.winShare ? [[RIVAL.winShare, "is-win", "안 뺏겼어요 (우위 +1)"]]
        : [[RIVAL.parShare, "is-par", "안 뺏김"], [RIVAL.winShare, "is-win", "우위 +1"]];
      for (const [v, cls, label] of ticks) {
        const tick = mk("span", `tv2-share-tick ${cls}`);
        tick.style.left = `${Math.round(v * 100)}%`;
        tick.title = `${Math.round(v * 100)}% ${label}`;
        tick.append(mk("small", null, `${Math.round(v * 100)}%`));
        bar.append(tick);
      }
      const lost = Math.round((1 - ri.spawnMult) * 100);
      // 우위 칸: winDays 칸이 다 차면 경쟁점 폐업
      const pips = mk("div", "tv2-rival-pips");
      pips.setAttribute("aria-label", `우위 ${Number(ri.pressure).toFixed(1)}/${ri.winDays}`);
      for (let i = 0; i < ri.winDays; i++) {
        const f = Math.max(0, Math.min(1, ri.pressure - i));
        const pip = mk("i", f >= 1 ? "is-full" : f > 0 ? "is-half" : "");
        pips.append(pip);
      }
      const pressRow = labeledRow("우위", [pips, whyChip(`오늘 ${ri.dailyPressure >= 0 ? "+" : ""}${ri.dailyPressure.toFixed(1)}`, ri.dailyPressure > 0 ? "is-up" : ri.dailyPressure < 0 ? "is-down" : ""), whyChip(`${ri.winDays}칸 → 폐업`, "")]);
      const now = [lost > 0 ? whyChip(`손님 −${lost}% 뺏김`, "is-down") : whyChip("손님 안 뺏김", "is-up")];
      if (ri.share >= RIVAL.counterShare) now.push(whyChip("곧 반격", "is-down"));
      if (ri.promo) {
        // 첫 문장만 칩, 나머지 문장은 길게 누르면 보이는 설명으로 (12-14 문장형 문구)
        const [pHead, ...pTip] = ri.promo.split(/\.\s+/);
        const pc = whyChip(pHead, "is-down");
        if (pTip.length) pc.title = pTip.join(". ");
        now.push(pc);
      }
      if (ri.match) now.push(whyChip(ri.match === "price" ? "맞불 할인 중" : "서비스 쿠폰 중", "is-key"));
      const nowRow = labeledRow("지금", now);
      // 홍보 캠페인: 남는 골드를 점유율로 바꾸는 직접 수단
      const C = RIVAL.campaign;
      const can = ri.canCampaign;
      const label = ri.campaign
        ? `홍보 캠페인 진행 중 (${ri.campaign.until - state.day + 1}일 남음)`
        : can.reason === "cooldown" ? `홍보 캠페인은 ${can.readyDay - state.day}일 뒤에 다시 할 수 있어요`
        : `홍보 캠페인 ${fmtG(ri.campaignCost)} (${C.days}일 동안 매력 +${Math.round((C.boost - 1) * 100)}%)`;
      const camp = mk("button", "tv2-btn tv2-cta", label);
      camp.type = "button";
      camp.disabled = !can.ok;
      if (can.reason === "gold") camp.title = "골드가 부족해요";
      camp.addEventListener("click", () => {
        const res = startCampaign(state);
        if (res.ok) { playChime("coin"); spawnToast(`홍보 캠페인을 시작했어요. ${C.days}일간 우리 가게 매력 +${Math.round((C.boost - 1) * 100)}%`, "party"); }
        after(res.ok);
      });
      const rules = `점유율은 평점 × 요금 × PC 사양으로 정해져요. ${Math.round(RIVAL.parShare * 100)}%를 넘으면 손님을 안 뺏기고, 하루마다 ${Math.round(RIVAL.winShare * 100)}% 이상 +1, ${Math.round(((RIVAL.winShare + RIVAL.loseShare) / 2) * 100)}% +0.5, ${Math.round(RIVAL.loseShare * 100)}% 밑이면 우위가 깎여요. ${ri.winDays}칸이 차면 경쟁점이 폐업해요.${ri.styleDesc ? ` 경쟁점 성격: ${ri.styleDesc}. 우리 요금이 비싸면 가격 전쟁을, 우리 PC가 좋으면 PC 교체를 더 자주 걸어와요.` : ""} 밀릴 땐 홍보 캠페인으로 며칠 몰아붙여 보세요. 경쟁점 레벨이 높을수록 캠페인도 비싸져요.`;
      card.append(head, bar, nowRow, pressRow, camp,
        infoNote("rival-share", "", rules, { cls: "tv2-brief-note" }));
    }
    body.append(card);
  }

  /** 경영 탭: e스포츠 상주 팀 (지역 대표부터 창단, 7일마다 리그 경기) */
  let esportsReleaseArm = null;
  // 선수 얼굴: 알바 카드처럼 손님 아바타 흉상
  function esportsPlayerRow(p, sub, btn, look = null) {
    const row = mk("div", "tv2-esports-player");
    const face = mk("span", "tv2-staff-face");
    const cvs = document.createElement("canvas");
    cvs.setAttribute("aria-hidden", "true");
    face.append(cvs);
    const info = mk("div", "tv2-esports-info");
    info.append(mk("b", null, p.name), mk("small", null, sub));
    // 선수 개성: 포지션 · 성향 (성향 효과는 길게 눌러 보는 대신 칩 제목으로)
    const role = ROLE_BY_ID[p.role], trait = TRAIT_BY_ID[p.trait];
    if (role || trait) {
      const tags = mk("div", "tv2-esp-tags");
      if (role) tags.append(mk("span", "tv2-esp-tag is-role", role.name));
      if (p.seasonMvps) { const m = mk("span", "tv2-esp-tag is-mvp"); m.title = "시즌 MVP"; m.append(iconEl("crown", 0.7), mk("b", null, `×${p.seasonMvps}`)); tags.append(m); }
      if (trait) { const t = mk("span", "tv2-esp-tag"); t.title = trait.desc; t.append(iconEl(trait.icon, 0.7), mk("b", null, trait.name), mk("small", null, trait.desc)); tags.append(t); }
      info.append(tags);
    }
    const bar = mk("div", "tv2-esports-skill");
    const fill = mk("i");
    fill.style.width = `${Math.round(p.skill)}%`;
    const pot = mk("i", "is-pot");
    pot.style.width = `${Math.round(p.potential)}%`;
    bar.append(pot, fill);
    info.append(bar);
    row.append(face, info);
    if (btn) row.append(btn);
    requestAnimationFrame(() => paintChibi(cvs, p.avatar, { role: "customer", look, dir: "down", pose: "idle", framing: "bust" }, 52, 52));
    return row;
  }
  function stallGrid() {
    const wrap = mk("div", "tv2-stall-box");
    wrap.append(mk("small", "tv2-battle-note", "아레나 매대. 경기 중에만 알아서 팔고, 재료비 70%와 매대 알바비가 들어요"));
    const grid = mk("div", "tv2-esports-recruit tv2-stall-grid");
    const lastStall = state.floors?.[3]?.lastStall || 0;
    for (const st of ARENA_STALLS) {
      const on = isStallOn(state, st.id);
      const chk = canUnlockStall(state, st.id);
      const b = mk("button", `tv2-btn tv2-esp-tile${on ? " is-picked" : ""}`);
      b.type = "button";
      b.disabled = on || !chk.ok;
      const fx = st.crowd ? `관객 +${Math.round(st.crowd * 100)}%` : `굿즈 +${Math.round(st.merch * 100)}%`;
      const need = !on && chk.reason === "expand" ? "관람석 증설 1회 필요" : !on && chk.reason === "team" ? "팀 창단 필요" : `관객당 +${st.rate}G/시간`;
      b.append(iconEl(on ? "check" : st.icon, 1.1), mk("b", null, st.name), mk("small", null, fx), mk("small", null, need), mk("span", "tv2-esp-cost", on ? "판매 중" : `−${fmtG(st.cost)}`));
      if (chk.reason === "gold") b.title = "골드가 부족해요";
      b.addEventListener("click", () => { if (unlockStall(state, st.id).ok) { playChime("coin"); persistLocalSave(state); renderHud(); renderSheet(); } });
      grid.append(b);
    }
    wrap.append(grid);
    const lastWage = state.floors?.[3]?.lastStallWage || 0;
    if (lastStall > 0) wrap.append(mk("small", "tv2-battle-note", `지난 경기 매대 매출 ${fmtG(lastStall)}. 재료비와 알바비를 빼면 ${fmtG(Math.round(lastStall * 0.3 - lastWage))}예요`));
    return wrap;
  }
  // 스토브리그 (시즌 종료 ~ 다음 리그 날): 재계약 · FA · 전지훈련 하나
  function stoveSection(e) {
    const box = mk("div", "tv2-stove");
    const left = stoveDaysLeft(state);
    const top = mk("div", "tv2-stove-top");
    top.append(iconEl("ice", 1), mk("b", null, "스토브리그"), mk("span", "tv2-esp-dday", left === 0 ? "오늘 마감" : `D-${left}`));
    const steps = mk("div", "tv2-stove-steps");
    const st = e.stove;
    const stepList = [["staff", "재계약", !st.resign.length], ["store", "FA 영입", false], ["fire", "전지훈련", Boolean(st.camp)]];
    if (st.offers.length) stepList.unshift(["gold", "이적 제안", false]);
    if (st.retired.length) stepList.unshift(["crown", "은퇴", false]);
    for (const [ico, label, done] of stepList) {
      const c = mk("span", `tv2-esp-chip${done ? " is-done" : ""}`);
      c.append(iconEl(done ? "check" : ico, 0.85), mk("span", null, label));
      steps.append(c);
    }
    top.append(steps);
    box.append(top);
    const look = (p) => lookForPlayer(p.avatar, e.color, teamPattern(e));
    const done = (r, chime = "coin") => { if (r.ok) { flushEvents(); playChime(chime); persistLocalSave(state); } after(r.ok); };
    // ⓪ 은퇴: 코치(훈련 ↑) · 해설(경기마다 중계 수입) · 작별
    if (st.retired.length) {
      const list = mk("div", "tv2-esports-roster");
      const coachB = (peak) => Math.round(Math.min(ESPORTS.staff.coach.trainMax, peak * ESPORTS.staff.coach.trainPerPeak) * 100);
      const castG = (peak) => Math.round(ESPORTS.staff.caster.base + peak * ESPORTS.staff.caster.perPeak);
      for (const r of st.retired) {
        const btns = mk("div", "tv2-stove-btns is-row");
        for (const [role, label] of [["coach", `코치 · 훈련 +${coachB(r.peak)}%`], ["caster", `해설 · 경기마다 +${castG(r.peak)}G`], ["farewell", "작별"]]) {
          const b = mk("button", role === "farewell" ? "tv2-chip" : "tv2-btn", label);
          b.type = "button";
          if (role !== "farewell" && e[role]) b.title = `지금 ${ESPORTS.staff[role].label} ${e[role].name}와 바뀌어요`;
          b.addEventListener("click", () => done(assignRetired(state, r.id, role), role === "farewell" ? "coin" : "level"));
          btns.append(b);
        }
        const row = esportsPlayerRow(r, `${r.age}세 은퇴 · 최고 실력 ${Math.round(r.peak)}`, null, look(r));
        row.classList.add("is-wrap");
        row.append(btns); // 버튼 셋은 아래 한 줄 (폰에서 이름 칸이 눌리지 않게)
        list.append(row);
      }
      box.append(mk("h3", "tv2-section-title", "은퇴 (안 고르면 작별)"), list);
    }
    // ⓪ 이적 제안: 이적료 받고 보내기
    if (st.offers.length) {
      const list = mk("div", "tv2-esports-roster");
      for (const o of st.offers) {
        const p = e.players.find((x) => x.id === o.id);
        if (!p) continue;
        const btns = mk("div", "tv2-stove-btns");
        const yes = mk("button", "tv2-btn", `보내기 (+${fmtG(o.fee)})`);
        yes.type = "button";
        yes.addEventListener("click", () => done(acceptOffer(state, o.id)));
        const no = mk("button", "tv2-chip", "남기기");
        no.type = "button";
        no.addEventListener("click", () => done(declineOffer(state, o.id), "coin"));
        btns.append(yes, no);
        list.append(esportsPlayerRow(p, `${oppLabel(state, o)}의 제안 · ${p.age}세 · 실력 ${Math.round(p.skill)}`, btns, look(p)));
      }
      box.append(mk("h3", "tv2-section-title", "이적 제안"), list);
    }
    // ① 재계약: 연봉 지금 → 요구 (많이 큰 선수는 +15%)
    if (st.resign.length) {
      const list = mk("div", "tv2-esports-roster");
      for (const r of st.resign) {
        const p = e.players.find((x) => x.id === r.id);
        if (!p) continue;
        const btns = mk("div", "tv2-stove-btns");
        const yes = mk("button", "tv2-btn", "재계약");
        yes.type = "button";
        yes.addEventListener("click", () => done(resignPlayer(state, p.id)));
        const no = mk("button", "tv2-chip", "보내기");
        no.type = "button";
        no.addEventListener("click", () => done(letPlayerGo(state, p.id), "level"));
        btns.append(yes, no);
        list.append(esportsPlayerRow(p, `일급 ${r.from}G에서 ${r.ask}G로${r.star ? " (많이 커서 +15%)" : ""}`, btns, look(p)));
      }
      box.append(mk("h3", "tv2-section-title", "재계약 (안 고르면 자동 재계약)"), list);
    }
    // ② FA 시장: 베테랑 · 유망주 · 알짜
    if (st.fa.length) {
      const list = mk("div", "tv2-esports-roster");
      for (const f of st.fa) {
        const chk = canSignFreeAgent(state, f.id);
        const b = mk("button", "tv2-btn", `영입 (−${fmtG(f.fee)})`);
        b.type = "button";
        b.disabled = !chk.ok;
        if (chk.reason === "gold") b.title = "골드가 부족해요";
        if (chk.reason === "full") b.title = "명단이 꽉 찼어요. 재계약에서 내보내거나 방출해 주세요";
        b.addEventListener("click", () => done(signFreeAgent(state, f.id), "level"));
        list.append(esportsPlayerRow(f, `${faKindDef(f.kind).label}${f.team ? `(${oppLabel(state, f)})` : ""} · ${f.age}세 · 실력 ${Math.round(f.skill)} → ${Math.round(f.potential)} · ${f.salary}G/일`, b, look(f)));
      }
      box.append(mk("h3", "tv2-section-title", `FA 시장${e.players.length >= ESPORTS.roster ? " · 명단 꽉 참" : ""}`), list);
    }
    // ③ 전지훈련: 셋 중 하나
    const camps = mk("div", "tv2-esports-recruit tv2-stove-camps");
    const effect = { skill: ["실력 바로 ↑", "성장의 20%"], synergy: [`전력 +${ESPORTS.stove.camps[1].power}`, "다음 시즌 내내"], stamina: [`잠재력 +${ESPORTS.stove.camps[2].potential}`, "성장 한계 ↑"] };
    for (const c of ESPORTS.stove.camps) {
      const chk = canRunCamp(state, c.id);
      const picked = st.camp === c.id;
      const b = mk("button", `tv2-btn tv2-esp-tile${picked ? " is-picked" : ""}`);
      b.type = "button";
      b.disabled = !chk.ok;
      if (chk.reason === "gold") b.title = "골드가 부족해요";
      const [a, sub] = effect[c.id];
      b.append(iconEl(picked ? "check" : c.icon, 1.1), mk("b", null, c.name), mk("small", null, a), mk("small", null, sub), mk("span", "tv2-esp-cost", picked ? "다녀옴" : st.camp ? "—" : `−${fmtG(campCost(state, c.id))}`));
      b.addEventListener("click", () => done(runCamp(state, c.id), "level"));
      camps.append(b);
    }
    box.append(mk("h3", "tv2-section-title", "전지훈련 (하나만)"), camps);
    return box;
  }
  // 유저 배틀: 다른 가게 팀과 기록 대결 (판정은 서버, 하루 3번, 주간 순위)
  // ── 매점 확장 ③ 숨은 레시피 실험실: 재료 2~3개(같은 재료 두 번 가능) → 실험 조리 ──
  const labUi = { picks: [], msg: "", tone: "" };
  function labSection() {
    const box = mk("div", "tv2-lab");
    const left = labTriesLeft(state);
    const found = HIDDEN_RECIPES.filter((h) => isHiddenFound(state, h.id)).length;
    const head = mk("div", "tv2-lab-head");
    head.append(iconEl("sparkle", 1), mk("strong", null, "숨은 레시피 실험실"), mk("span", null, `${found}/${HIDDEN_RECIPES.length}개 찾았어요. 오늘은 ${left}/${LAB.perDay}번`));
    box.append(head);
    // 고른 재료 칸 (누르면 뺌)
    const slots = mk("div", "tv2-lab-slots");
    for (let i = 0; i < LAB.maxPick; i++) {
      const id = labUi.picks[i];
      const ing = LAB_INGREDIENTS.find((x) => x.id === id);
      const b = mk("button", "tv2-lab-slot" + (ing ? " is-on" : ""));
      b.type = "button";
      if (ing) {
        b.append(iconEl(ing.icon, 1), mk("span", null, ing.name));
        b.addEventListener("click", () => { labUi.picks.splice(i, 1); renderSheet(); });
      } else b.append(mk("span", null, i < LAB.minPick ? "재료" : "재료 (선택)"));
      slots.append(b);
    }
    box.append(slots);
    // 재료 칩 (누르면 빈 칸에 넣음)
    const chips = mk("div", "tv2-lab-chips");
    for (const ing of LAB_INGREDIENTS) {
      const b = mk("button", "tv2-stat-chip tv2-fact tv2-lab-chip");
      b.type = "button";
      b.append(iconEl(ing.icon, 1), mk("span", null, ing.name));
      b.disabled = labUi.picks.length >= LAB.maxPick;
      b.addEventListener("click", () => { if (labUi.picks.length < LAB.maxPick) { labUi.picks.push(ing.id); labUi.msg = ""; renderSheet(); } });
      chips.append(b);
    }
    box.append(chips);
    const chk = canExperiment(state, labUi.picks);
    const go = mk("button", "tv2-btn is-pink");
    go.type = "button";
    go.textContent = chk.reason === "tries" ? "오늘 실험은 끝이에요. 내일 또 해요" : `실험 조리 (−${LAB.cost}G)`;
    go.disabled = !chk.ok;
    if (chk.reason === "gold") goldShort(go, LAB.cost);
    go.addEventListener("click", () => {
      const r = runExperiment(state, labUi.picks);
      if (!r.ok) return;
      const recName = (id) => (RECIPES.find((x) => x.id === id)?.name || id).replace(/ \(.*\)$/, "");
      if (r.found) {
        labUi.msg = `숨은 레시피를 찾았어요. 「${recName(r.found)}」가 메뉴판에 올라갔어요`;
        labUi.tone = "is-up";
        playChime("level");
        spawnToast(`숨은 레시피 「${recName(r.found)}」 발견!`, "gold");
      } else {
        labUi.msg = r.known ? `「${recName(r.known)}」은 이미 아는 레시피예요. 오늘의 실험작으로 팔았어요 +${r.refund}G`
          : `오늘의 실험작으로 싸게 팔렸어요 +${r.refund}G${r.close ? " · 거의 다 온 맛인데…" : ""}`;
        labUi.tone = r.close ? "is-key" : "";
      }
      labUi.picks = [];
      persistLocalSave(state); renderHud(); renderSheet();
    });
    box.append(go);
    if (labUi.msg) box.append(mk("p", `tv2-lab-msg ${labUi.tone}`, labUi.msg));
    // 레시피 목록: 찾은 건 이름, 못 찾은 건 ??? + 힌트
    const list = mk("div", "tv2-lab-list");
    for (const h of HIDDEN_RECIPES) {
      const done = isHiddenFound(state, h.id);
      const row = mk("div", "tv2-lab-row" + (done ? " is-done" : ""));
      const name = (RECIPES.find((x) => x.id === h.id)?.name || h.id).replace(/ \(.*\)$/, "");
      row.append(iconEl(done ? "check" : "lock", 1), mk("b", null, done ? name : "???"), mk("span", null, done ? h.combo.map((c) => LAB_INGREDIENTS.find((x) => x.id === c)?.name).join(" + ") : `힌트: ${h.hint}`));
      list.append(row);
    }
    box.append(list);
    box.append(mk("small", "tv2-lab-note", `실패작은 「오늘의 실험작」으로 팔려서 ${LAB.failRefund}G가 돌아와요. 찾은 레시피는 새 가게에서도 써요`));
    return box;
  }

  const battleUi = { busy: false, list: null, result: null, err: "" };
  const BATTLE_ERR = {
    no_team: "서버에 아직 팀 저장이 없어요. 잠시 뒤 다시 눌러 주세요",
    limit: "오늘 도전은 다 했어요. 내일 또 해요",
    gone: "그 팀이 사라졌어요. 다시 찾아 주세요",
    again: "그 팀과는 오늘 이미 겨뤘어요",
    rate_limit: "너무 자주 눌렀어요. 잠깐 뒤에 다시",
    new_shop: "서버에 처음 저장한 지 3일이 지나면 유저 배틀에 나갈 수 있어요",
    cloud_newer: "다른 기기 저장이 더 최신이에요. 위 안내에서 가게를 먼저 골라 주세요",
  };
  // 서버 응답을 기다리는 사이 다른 탭·시트로 갔으면 그 화면을 다시 그리지 않는다 (치던 글·스크롤이 날아가지 않게). 결과는 저장해 두고 e스포츠 탭에 돌아오면 보인다
  const battleRefresh = () => { if (activeTab === "esports") after(true); else { flushEvents(); persistLocalSave(state); renderHud(); } };
  async function battleCall(payload) {
    battleUi.busy = true; battleUi.err = ""; battleRefresh();
    await syncCloud("save"); // 서버는 마지막 저장 기준으로 판정한다
    // 다른 기기 저장이 더 최신이면 이 기기 팀이 서버에 안 올라가 예전 팀으로 판정된다 → 가게를 고르기 전엔 도전하지 않는다
    if (cloudNewer) {
      battleUi.busy = false;
      battleUi.err = BATTLE_ERR.cloud_newer;
      return { ok: false, status: 409, data: { error: "cloud_newer" } };
    }
    const r = await tycoonPost(payload);
    battleUi.busy = false;
    if (!r.ok) battleUi.err = BATTLE_ERR[r.data.error] || "서버에 연결되지 않았어요";
    return r;
  }
  async function battleFind() {
    const r = await battleCall({ action: "battle-list" });
    if (r.ok) { battleUi.list = r.data; battleUi.result = null; }
    battleRefresh();
  }
  async function battleFight(ref) {
    const forState = state; // 기다리는 사이 다른 가게를 불러오면 상금을 그 가게에 주지 않는다 (12-07 검수)
    const r = await battleCall({ action: "battle-fight", ref });
    if (r.ok && forState !== state) { battleUi.list = null; battleUi.result = null; battleRefresh(); return; }
    if (r.ok) {
      const d = r.data;
      const got = applyBattleReward(state, d.reward);
      battleUi.result = d;
      if (battleUi.list) {
        battleUi.list.left = d.left;
        battleUi.list.rank = d.rank;
        battleUi.list.opponents = battleUi.list.opponents.filter((o) => o.ref !== ref);
      }
      spawnToast(d.win ? `유저 배틀 승리! ${d.w}:${d.l}${got ? ` · +${fmtG(got)}` : ""}` : `유저 배틀 패배… ${d.w}:${d.l}`, d.win ? "crown" : "warn");
      playChime(d.win ? "win" : "coin");
      persistLocalSave(state);
    } else if (r.data.error === "limit" && battleUi.list) battleUi.list.left = 0;
    else if (r.data.error === "gone" || r.data.error === "again") battleUi.list = null; // 목록이 낡음 → 다시 찾기
    battleRefresh();
  }
  function battleSection(e) {
    const box = mk("div", "tv2-battle");
    const top = mk("div", "tv2-stove-top");
    top.append(iconEl("dice", 1), mk("b", null, "유저 배틀"));
    const L = battleUi.list;
    if (L) top.append(mk("span", "tv2-esp-dday", `오늘 ${L.left}/3`));
    box.append(top);
    if (e.players.length < ESPORTS.roster) {
      box.append(mk("small", "tv2-battle-note", `선수 ${ESPORTS.roster}명이 되면 다른 가게 팀과 겨룰 수 있어요`));
      return box;
    }
    const find = mk("button", "tv2-btn", battleUi.busy ? "찾는 중…" : L ? "상대 다시 찾기" : "상대 찾기");
    find.type = "button";
    find.disabled = battleUi.busy;
    find.addEventListener("click", battleFind);
    const res = battleUi.result;
    if (res) {
      const rb = mk("div", `tv2-battle-result${res.win ? " is-win" : ""}`);
      rb.append(iconEl(res.win ? "crown" : "warn", 1), mk("b", null, `${res.win ? "승리" : "패배"} ${res.w}:${res.l}`), mk("span", null, `vs ${res.opp.team} (${res.opp.shop})`));
      if (res.reward) rb.append(mk("span", "tv2-esp-cost", `+${fmtG(res.reward)}`));
      box.append(rb);
    }
    if (battleUi.err) box.append(mk("small", "tv2-battle-err", battleUi.err));
    if (L) {
      const list = mk("div", "tv2-esports-roster");
      if (!L.opponents.length) list.append(mk("small", "tv2-battle-note", "지금 겨룰 수 있는 팀이 없어요"));
      for (const o of L.opponents) {
        const row = mk("div", "tv2-esports-player tv2-battle-opp");
        const dot = mk("span", "tv2-esp-emblem", (o.team || "?").replace("길모퉁이 ", "").slice(0, 1));
        const col = TEAM_COLORS.find((c) => c.id === o.color) || TEAM_COLORS[0];
        dot.style.background = col.body;
        dot.style.borderColor = col.sub;
        const info = mk("div", "tv2-esports-info");
        info.append(mk("b", null, o.shop), mk("small", null, `${o.team} · ${o.tierName}${o.banners ? ` · 우승 ${o.banners}` : ""} · 전력 ${Math.round(o.power)}`));
        const bar = mk("div", "tv2-esports-skill");
        const fill = mk("i");
        fill.style.width = `${o.chance}%`;
        bar.append(fill);
        info.append(bar);
        const b = mk("button", "tv2-btn", `도전 · ${o.chance}%`);
        b.type = "button";
        b.disabled = battleUi.busy || L.left <= 0;
        b.title = "막대 = 이길 확률";
        b.addEventListener("click", () => battleFight(o.ref));
        row.append(dot, info, b);
        list.append(row);
      }
      box.append(mk("small", "tv2-battle-note", `우리 전력 ${Math.round(L.me.power)} · 선수 평균에 장비를 더한 값이고, 홈 이점은 없어요`), list);
      // 이번 주 순위
      const rk = L.rank || { top: [] };
      if (rk.top.length) {
        const ol = mk("ol", "tv2-battle-rank");
        for (const r of rk.top.slice(0, 5)) {
          const li = mk("li", r.isMine ? "is-mine" : "");
          li.append(mk("b", null, `${r.rank}`), mk("span", null, `${r.shop} · ${r.team}`), mk("small", null, `${r.wins}승`));
          ol.append(li);
        }
        if (rk.mine && rk.mine.rank > 5) {
          const li = mk("li", "is-mine");
          li.append(mk("b", null, `${rk.mine.rank}`), mk("span", null, `${rk.mine.shop} · ${rk.mine.team}`), mk("small", null, `${rk.mine.wins}승`));
          ol.append(li);
        }
        box.append(mk("h3", "tv2-section-title", "이번 주 순위 (공격 승 + 방어 승)"), ol);
      }
    }
    box.append(find);
    return box;
  }
  let esportsPickColor = "lavender"; // 창단 전에 고른 유니폼 색
  // 이름 바꾸기 (12-08 사용자 확정): 우리 팀·우리 선수·리그 팀·리그 선수. 평소엔 접혀 있고 「이름」을 눌러야 열린다
  let esportsNamesOpen = false;
  let esportsMatchView = 0; // 펼쳐 본 경기 결과 카드 (경기 날짜, 0 = 닫힘)
  // 한 번만 움직이는 연출: 결과 카드를 막 펼쳤을 때 · 작전을 막 골랐을 때 (다시 그려도 반복하지 않음)
  let esportsRevealDay = 0;
  let esportsTacticPop = "";
  let esportsNamesGroup = "mine"; // mine · 0 · 1 · 2 (리그 단계)
  let esportsResetArm = 0;
  let esportsNamesDirty = false; // 이름을 바꿨지만 아직 시트를 다시 그리지 않음 (다음 이름 칸으로 바로 넘어간 경우)
  function flushEsportsNames() {
    if (!esportsNamesDirty) return;
    const el = document.activeElement;
    if (el?.tagName === "INPUT" && el.closest(".tv2-esp-names")) return; // 아직 이름을 고치는 중
    esportsNamesDirty = false;
    if (activeTab === "esports") after(true);
  }
  function esportsNameInput(label, value, kind, id, sub = "") {
    const row = mk("label", `tv2-esp-rename${kind === "team" || kind === "league" ? " is-team" : ""}`);
    const lab = mk("span", null, label);
    if (sub) lab.append(mk("small", null, sub));
    const input = document.createElement("input");
    input.className = "tv2-input";
    input.type = "text";
    input.value = value;
    input.maxLength = NAME_MAX * 2; // 글자 수는 checkName이 셈 (조합 중 한글이 잘리지 않게 여유)
    input.setAttribute("aria-label", `${label} 이름`);
    // 한글 조합 중 Enter(글자 확정)는 넘긴다: 여기서 blur 하면 마지막 글자가 빠지거나 두 번 들어간다
    input.addEventListener("keydown", (ev) => { if (ev.key === "Enter" && !ev.isComposing && ev.keyCode !== 229) input.blur(); });
    input.addEventListener("change", () => {
      if (input.value.trim() === value) return;
      const r = renameEsports(state, kind, id, input.value);
      if (!r.ok) { spawnToast(NAME_ERROR_TEXT[r.reason] || "바꿀 수 없어요", "warn"); input.value = value; return; }
      value = input.value.trim();
      persistLocalSave(state);
      // 바로 다시 그리면 지금 누르고 있는 다음 이름 칸·버튼이 사라져 한 번 더 눌러야 했다.
      // → 그 탭(click)이 끝난 뒤에 그리고, 다른 이름 칸으로 넘어갔으면 그 칸을 벗어날 때까지 미룬다
      esportsNamesDirty = true;
      let ran = false;
      const run = () => {
        if (ran) return;
        ran = true;
        document.removeEventListener("click", onClick, true);
        flushEsportsNames();
      };
      const onClick = () => setTimeout(run);
      document.addEventListener("click", onClick, true);
      setTimeout(run, 400); // 키보드(Enter)로 끝낸 경우
    });
    input.addEventListener("blur", () => setTimeout(flushEsportsNames, 400));
    row.append(lab, input);
    return row;
  }
  function esportsNamesSection(e) {
    const box = mk("div", "tv2-esp-names");
    const tabs = mk("div", "tv2-esp-name-tabs");
    for (const [id, label] of [["mine", "우리 팀"], ...ESPORTS.tiers.map((t, i) => [String(i), t.name.replace(" 리그", "")])]) {
      const b = mk("button", "tv2-chip", label);
      b.type = "button";
      b.setAttribute("aria-pressed", String(esportsNamesGroup === id));
      b.addEventListener("click", () => { esportsNamesGroup = id; after(true); });
      tabs.append(b);
    }
    box.append(tabs);
    const list = mk("div", "tv2-esp-rename-list");
    if (esportsNamesGroup === "mine") {
      list.append(esportsNameInput("팀", e.name, "team", null));
      for (const p of e.players) list.append(esportsNameInput("선수", p.name, "player", p.id));
    } else {
      for (const t of LEAGUE_TEAMS[Number(esportsNamesGroup)] || []) {
        list.append(esportsNameInput("팀", leagueTeamName(state, t.id), "league", t.id));
        for (const st of LEAGUE_STARS.filter((x) => x.team === t.id)) list.append(esportsNameInput("선수", leagueStarName(state, st.id), "star", st.id, "에이스"));
      }
    }
    box.append(list);
    const foot = mk("div", "tv2-esp-name-foot");
    foot.append(mk("small", null, `${NAME_MAX}글자까지 · 경기 결과·중계·유저 배틀에 그대로 나와요`));
    const armed = esportsResetArm && performance.now() - esportsResetArm < 4000;
    const reset = mk("button", "tv2-chip", armed ? "한 번 더 누르면 되돌려요" : "기본 이름으로");
    reset.type = "button";
    reset.disabled = !hasRenamedEsports(state);
    reset.addEventListener("click", () => {
      if (esportsResetArm && performance.now() - esportsResetArm < 4000) { esportsResetArm = 0; resetEsportsNames(state); spawnToast("모든 이름을 기본 이름으로 되돌렸어요", "check"); after(true); return; }
      esportsResetArm = performance.now();
      after(true);
    });
    foot.append(reset);
    box.append(foot);
    return box;
  }
  function esportsColorRow(cur, onPick) {
    const row = mk("div", "tv2-esports-colors");
    for (const c of TEAM_COLORS) {
      const chip = mk("button", "tv2-chip");
      chip.type = "button";
      chip.setAttribute("aria-pressed", String(c.id === cur));
      const dot = mk("i", "tv2-esports-dot");
      dot.style.background = c.body;
      dot.style.borderColor = c.sub;
      chip.append(dot, mk("span", null, c.name));
      chip.addEventListener("click", () => onPick(c.id));
      row.append(chip);
    }
    return row;
  }
  /** 작은 선수 얼굴 (결과 카드·MVP) */
  function espFace(e, p, px = 30) {
    const face = mk("span", "tv2-esp-face");
    const cvs = document.createElement("canvas");
    cvs.setAttribute("aria-hidden", "true");
    face.append(cvs);
    if (p) requestAnimationFrame(() => paintChibi(cvs, p.avatar, { role: "customer", look: lookForPlayer(p.avatar, e.color, teamPattern(e)), dir: "down", pose: "idle", framing: "bust" }, px, px));
    return face;
  }
  /** 선수 전신 치비 (중계 화면) */
  function espChibi(e, p, w, h) {
    const box = mk("span", "tv2-cast-player");
    box.dataset.pid = p.id;
    const cvs = document.createElement("canvas");
    cvs.setAttribute("aria-hidden", "true");
    box.append(cvs);
    requestAnimationFrame(() => paintChibi(cvs, p.avatar, { role: "customer", look: lookForPlayer(p.avatar, e.color, teamPattern(e)), dir: "down", pose: "idle", framing: "full" }, w, h));
    return box;
  }
  const deltaBadge = (d) => mk("span", `tv2-esp-delta${d > 0 ? " is-up" : d < 0 ? " is-down" : ""}`, d > 0 ? `+${d}` : d < 0 ? `−${-d}` : "±0");

  /** 경기 전 작전: 우리 작전 아이콘 vs 상대 스타일 아이콘 → 유불리 배지. 글 대신 그림 (12-13 사용자 「더 시각화」) */
  function tacticSection(e, style) {
    const box = mk("div", "tv2-esp-tactic");
    const cur = TACTIC_BY_ID[e.tactic] || TACTICS[0];
    const st = OPP_STYLE_BY_ID[style];
    const d = tacticDelta(cur.id, style);
    // ① 맞대결: [우리 작전] 유불리 [상대 스타일]
    const duel = mk("div", "tv2-esp-duel");
    const side = (ico, name, sub) => { const x = mk("div", "tv2-esp-duel-side"); x.append(iconEl(ico, 1.5), mk("b", null, name), mk("small", null, sub)); return x; };
    const mid = mk("div", "tv2-esp-duel-mid");
    mid.append(deltaBadge(d), mk("small", null, d > 0 ? "유리" : d < 0 ? "불리" : "보통"));
    duel.append(side(cur.icon, cur.name, "우리 작전"), mid, side(st.icon, st.name, "상대가 가끔 바뀌어요"));
    if (esportsTacticPop) duel.classList.add("is-pop");
    box.append(duel);
    // ② 작전 타일: 아이콘 + 이름 + 이 상대에게 +2 / −1
    const row = mk("div", "tv2-esp-tactic-row");
    for (const t of TACTICS) {
      const b = mk("button", "tv2-esp-tactic-tile");
      b.type = "button";
      b.title = t.desc;
      b.setAttribute("aria-pressed", String(cur.id === t.id));
      if (esportsTacticPop === t.id) b.classList.add("is-pop");
      b.append(iconEl(t.icon, 1.1), mk("span", null, t.name), deltaBadge(tacticDelta(t.id, style)));
      b.addEventListener("click", () => {
        if (t.id === cur.id) return;
        if (setTactic(state, t.id).ok) { persistLocalSave(state); esportsTacticPop = t.id; }
        after(true);
      });
      row.append(b);
    }
    box.append(row);
    esportsTacticPop = "";
    return box;
  }

  /** 시즌 시상식 쪽 내용: 시즌 성적 점 · 승격/잔류/강등/우승 도장 · 시즌 MVP 이름 (전신은 위 선수 줄에서 크게) */
  function seasonCeremony(e, rec) {
    const box = mk("div", `tv2-cast-page tv2-cast-ceremony is-${rec.seasonMove}`);
    const dots = mk("div", "tv2-esp-season");
    for (const g of e.history.filter((h) => h.season === rec.season)) dots.append(mk("span", `tv2-esp-dot ${g.win ? "is-win" : "is-loss"}`, g.win ? "승" : "패"));
    const moveIcon = { up: "arrow_r", down: "arrow_l", stay: "check", champion: "crown" }[rec.seasonMove];
    const moveText = { up: "승격", down: "강등", stay: "잔류", champion: "우승" }[rec.seasonMove];
    const stamp = mk("div", "tv2-cast-stamp");
    stamp.append(iconEl(moveIcon, 1), mk("b", null, moveText), mk("small", null, ESPORTS.tiers[e.tier]?.name || ""));
    box.append(dots, stamp);
    // 시즌 MVP가 같은 마감에 은퇴했어도 기록에 남은 이름으로 보여 준다
    const mvpName = rec.seasonMvp && (e.players.find((x) => x.id === rec.seasonMvp.id)?.name || rec.seasonMvp.name);
    if (mvpName) {
      const lab = mk("span", "tv2-esp-mvp");
      lab.append(iconEl("crown", 0.85), mk("b", null, mvpName), mk("small", null, "시즌 MVP"));
      box.append(lab);
    }
    return box;
  }

  /**
   * 리그 중계 화면 (12-13 사용자 「포켓몬처럼 배틀 화면」 → 지켜보는 중계로 확정).
   * 창 크기는 고정, 아래로 길어지지 않고 쪽을 넘긴다 (12-13 사용자 「휴지처럼 길어지지 말고 눌러서 넘기게」):
   *   ① 경기(세트마다 힘겨루기 → 승패) → ② 결과(승리/패배 · MVP · 상금) → ③ 시즌 마지막 경기면 시상식.
   * 결과는 경기 날 이미 정해져 있다(rec). 경기 5~6초, 건너뛰기, 흔들림 줄이기면 바로 결과 쪽.
   */
  let castClose = null;
  function openEsportsCast(e, rec) {
    castClose?.();
    if (!Array.isArray(rec.sets)) rec = { ...rec, sets: [] }; // 옛 버전에서 치른 경기 기록 (세트 정보 없음)
    const layer = document.getElementById("tycoon-v2-root") || document.body;
    const col = TEAM_COLORS.find((c) => c.id === e.color) || TEAM_COLORS[0];
    const oppName = leagueTeamName(state, rec.oppId) || rec.opp;
    const wrap = mk("div", "tv2-cast");
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    wrap.setAttribute("aria-label", `리그 중계 vs ${oppName}`);
    wrap.style.setProperty("--team", col.body);
    wrap.style.setProperty("--team-sub", col.sub);
    const panel = mk("div", "tv2-cast-panel");
    // 양 팀
    const field = mk("div", "tv2-cast-field");
    const usSide = mk("div", "tv2-cast-side");
    const us = mk("span", "tv2-esp-emblem", e.name.replace("길모퉁이 ", "").slice(0, 1));
    us.style.background = col.body;
    us.style.borderColor = col.sub;
    usSide.append(us, mk("b", null, e.name));
    const themSide = mk("div", "tv2-cast-side is-opp");
    const them = mk("span", "tv2-esp-emblem is-opp", String(oppName).slice(0, 1));
    themSide.append(them, mk("b", null, oppName));
    const score = mk("div", "tv2-cast-score");
    const sw = mk("b", null, "0"), sl = mk("b", null, "0");
    score.append(sw, mk("span", null, ":"), sl);
    if (rec.rival) {
      panel.classList.add("is-rival");
      const rb = mk("span", "tv2-esp-rival is-big");
      rb.append(iconEl("fire", 0.9), mk("b", null, "라이벌전"));
      panel.append(rb);
    }
    field.append(usSide, score, themSide);
    // 우리 선수 5명 전신: 세트마다 활약한 선수가 앞으로, 결과 쪽은 MVP, 시상식 쪽은 시즌 MVP
    const team = mk("div", "tv2-cast-team");
    for (const p of e.players) team.append(espChibi(e, p, 100, 130));
    const spotlight = (id) => {
      for (const x of team.children) { x.classList.remove("is-hot"); x.classList.toggle("is-mvp", x.dataset.pid === id); }
      team.classList.toggle("has-mvp", Boolean(id));
    };
    // ① 경기 쪽: 세트 · 힘겨루기 막대 · 한 줄 · 세트 도장
    const stage = mk("div", "tv2-cast-stage");
    const play = mk("div", "tv2-cast-page");
    const tug = mk("div", "tv2-cast-tug");
    const fill = mk("i", "tv2-cast-tug-fill");
    const knob = mk("span", "tv2-cast-tug-knob");
    tug.append(fill, knob);
    const setNo = mk("div", "tv2-cast-setno", "");
    const line = mk("p", "tv2-cast-line", "");
    line.setAttribute("aria-live", "polite");
    const marks = mk("div", "tv2-cast-marks");
    play.append(setNo, tug, line, marks);
    stage.append(play);
    // 아래 버튼 한 자리: 건너뛰기 → 다음 → 확인
    const foot = mk("div", "tv2-cast-foot");
    const btn = mk("button", "tv2-btn tv2-cast-btn", "건너뛰기");
    btn.type = "button";
    foot.append(btn);
    panel.append(field, team, stage, foot);
    wrap.append(panel);
    layer.append(wrap);
    btn.focus({ preventScroll: true });

    const timers = [];
    const at = (ms, fn) => timers.push(setTimeout(fn, ms));
    const setTug = (v) => { const x = Math.max(4, Math.min(96, v)); fill.style.width = `${x}%`; knob.style.left = `${x}%`; };
    let w = 0, l = 0;
    const showSet = (i, st, instant) => {
      if (st.win) w++; else l++;
      sw.textContent = String(w);
      sl.textContent = String(l);
      const mark = mk("span", `tv2-esp-set-mark${st.win ? " is-win" : ""}`, st.win ? "승" : "패");
      if (!instant) mark.classList.add("is-stamp");
      marks.append(mark);
      line.textContent = st.line;
      setTug(st.win ? 88 : 12);
      for (const x of team.children) x.classList.toggle("is-hot", x.dataset.pid === st.pid);
      if (!instant) { const n = st.win ? sw : sl; n.classList.remove("is-bump"); void n.offsetWidth; n.classList.add("is-bump"); }
    };
    let step = "play";
    const showPage = (page) => { stage.replaceChildren(page); };
    // ② 결과 쪽
    const showResult = () => {
      timers.forEach(clearTimeout);
      timers.length = 0;
      for (let i = marks.children.length; i < rec.sets.length; i++) showSet(i, rec.sets[i], true);
      step = "result";
      const page = mk("div", "tv2-cast-page is-result");
      const done = mk("div", "tv2-cast-marks");
      for (const st of rec.sets) done.append(mk("span", `tv2-esp-set-mark${st.win ? " is-win" : ""}`, st.win ? "승" : "패"));
      page.append(done, mk("b", `tv2-cast-result${rec.win ? " is-win" : ""}`, rec.revenge ? "복수 성공!" : rec.win ? "승리!" : "패배"));
      const row = mk("div", "tv2-cast-row");
      if (rec.mvp) {
        const p = e.players.find((x) => x.id === rec.mvp.id);
        const mvp = mk("span", "tv2-esp-mvp");
        mvp.append(iconEl(rec.win ? "crown" : "heart", 0.85), mk("b", null, p?.name || rec.mvp.name), mk("small", null, rec.win ? "MVP" : "분전"));
        row.append(mvp);
      }
      if (rec.win && rec.prize) { const m = mk("span", "tv2-cast-prize"); m.append(iconEl("gold", 0.9), mk("b", null, `+${fmtG(rec.prize)}`)); row.append(m); }
      if (rec.fans) { const m = mk("span", `tv2-cast-prize${rec.fans < 0 ? " is-down" : ""}`); m.title = "팬"; m.append(iconEl(rec.fans > 0 ? "heart" : "heart_empty", 0.9), mk("b", null, `${rec.fans > 0 ? "+" : "−"}${Math.abs(rec.fans)}`)); row.append(m); }
      page.append(row);
      showPage(page);
      spotlight(rec.mvp?.id || null);
      wrap.classList.add("is-done");
      btn.textContent = rec.seasonMove ? "다음" : "확인";
      if (rec.win) playChime("level");
    };
    // ③ 시상식 쪽 (시즌 마지막 경기만)
    const showCeremony = () => {
      step = "ceremony";
      showPage(seasonCeremony(e, rec));
      spotlight(rec.seasonMvp?.id || null);
      btn.textContent = "확인";
    };
    const next = () => {
      if (step === "play") showResult();
      else if (step === "result" && rec.seasonMove) showCeremony();
      else close();
    };
    function close() {
      timers.forEach(clearTimeout);
      document.removeEventListener("keydown", onKey, true);
      wrap.remove();
      castClose = null;
      after(true);
    }
    const onKey = (ev) => {
      // 중계 중엔 키가 뒤 화면(시트 단축키·꾸미기 B·Tab 이동)으로 가지 않는다 (12-14 검수)
      if (ev.key === "Tab") { ev.preventDefault(); ev.stopPropagation(); btn.focus({ preventScroll: true }); return; }
      if (ev.key === "Escape") { ev.stopPropagation(); close(); return; }
      if (ev.target !== btn) ev.stopPropagation();
    };
    document.addEventListener("keydown", onKey, true);
    btn.addEventListener("click", next);
    castClose = close;
    setTug(50);
    if (document.documentElement.classList.contains("tv2-reduce-fx") || matchMedia("(prefers-reduced-motion: reduce)").matches) { showResult(); return; }
    // 세트마다: 밀고 밀리기(결과 쪽으로 기울며 흔들림) → 승패 공개. 세트당 1.7초
    let t = 700;
    rec.sets.forEach((st, i) => {
      const sgn = st.win ? 1 : -1;
      at(t, () => { setNo.textContent = `${i + 1}세트`; setTug(50); });
      [-6, 8, -10, 12].forEach((d, k) => at(t + 250 + k * 220, () => setTug(50 + d * (k % 2 ? sgn : -sgn) * 0.9 + (k > 1 ? sgn * 4 : 0))));
      at(t + 1150, () => showSet(i, st, false));
      t += 1700;
    });
    at(t, showResult);
  }

  /** 경기 결과 카드: 점수판 · 세트마다 장면(선수 얼굴 + 한 줄) · MVP 얼굴 (움직임 없이 펼치기만) */
  function matchResultCard(e, rec, reveal = false) {
    const box = mk("div", `tv2-esp-result${rec.win ? " is-win" : ""}${reveal ? " is-reveal" : ""}`);
    const col = TEAM_COLORS.find((c) => c.id === e.color) || TEAM_COLORS[0];
    box.style.setProperty("--team", col.body);
    box.style.setProperty("--team-sub", col.sub);
    // 점수판: [우리 엠블럼] 2 : 1 [상대 엠블럼]
    const board = mk("div", "tv2-esp-board");
    const us = mk("span", "tv2-esp-emblem is-sm", e.name.replace("길모퉁이 ", "").slice(0, 1));
    us.style.background = col.body;
    us.style.borderColor = col.sub;
    const oppName = leagueTeamName(state, rec.oppId) || rec.opp;
    const them = mk("span", "tv2-esp-emblem is-sm is-opp", String(oppName).slice(0, 1));
    const score = mk("div", "tv2-esp-score");
    score.append(mk("b", rec.win ? "is-win" : "", String(rec.w)), mk("span", null, ":"), mk("b", rec.win ? "" : "is-win", String(rec.l)));
    board.append(us, score, them);
    box.append(board, mk("small", "tv2-esp-result-sub", `${rec.day}일째 ${oppName}전 ${rec.forfeit ? "부전패" : rec.revenge ? "복수 성공" : rec.win ? "승리" : "패배"}`));
    if (rec.rival) { const rb = mk("span", "tv2-esp-rival"); rb.append(iconEl("fire", 0.75), mk("b", null, "라이벌전")); box.append(rb); }
    // 작전 맞대결 한 줄 그림
    if (rec.tactic && !rec.forfeit) {
      const t = TACTIC_BY_ID[rec.tactic], st = OPP_STYLE_BY_ID[rec.style];
      if (t && st) {
        const tl = mk("div", "tv2-esp-result-tactic");
        tl.append(iconEl(t.icon, 0.9), mk("span", null, "vs"), iconEl(st.icon, 0.9), deltaBadge(rec.tDelta || 0));
        if (rec.styleSwitched) tl.append(mk("small", null, "상대가 스타일을 바꿔 옴"));
        box.append(tl);
      }
    }
    if (Array.isArray(rec.sets) && rec.sets.length) {
      const ol = mk("ol", "tv2-esp-sets");
      rec.sets.forEach((st, i) => {
        const li = mk("li", st.win ? "is-win" : "");
        li.style.setProperty("--i", String(i));
        const mark = mk("span", "tv2-esp-set-mark", st.win ? "승" : "패");
        const p = e.players.find((x) => x.id === st.pid);
        const ico = st.tag && (TRAIT_BY_ID[st.tag]?.icon || (st.tag === "tactic_hit" ? "check" : st.tag === "tactic_miss" ? "warn" : null));
        li.append(mk("span", "tv2-esp-set-no", `${i + 1}`), mark, p ? espFace(e, p, 40) : mk("span", "tv2-esp-face"), mk("span", "tv2-esp-set-line", st.line));
        if (ico) li.append(iconEl(ico, 0.8));
        ol.append(li);
      });
      box.append(ol);
    }
    const foot = mk("div", "tv2-esp-result-foot");
    if (rec.mvp) {
      const p = e.players.find((x) => x.id === rec.mvp.id);
      const role = ROLE_BY_ID[rec.mvp.role];
      const mvp = mk("span", "tv2-esp-mvp");
      mvp.style.setProperty("--i", String(rec.sets?.length || 0));
      mvp.append(iconEl(rec.win ? "crown" : "heart", 0.85), p ? espFace(e, p, 40) : "", mk("b", null, p?.name || rec.mvp.name), mk("small", null, `${rec.win ? "MVP" : "분전"}${role ? ` · ${role.name}` : ""}`));
      foot.append(mvp);
    }
    const money = mk("div", "tv2-esp-result-money");
    if (rec.win) { const m = mk("span"); m.append(iconEl("gold", 0.8), mk("b", null, `+${fmtG(rec.prize)}`)); money.append(m); }
    if (rec.cast) { const m = mk("span"); m.append(iconEl("sound", 0.8), mk("b", null, `+${fmtG(rec.cast)}`)); money.append(m); }
    if (rec.fed) { const m = mk("span"); m.append(iconEl("party", 0.8)); money.append(m); }
    foot.append(money);
    box.append(foot);
    if (rec.seasonEnd) box.append(mk("small", "tv2-esp-result-sub", rec.seasonEnd));
    // 프로 리그 우승(배너)을 딴 경기만 팀 색 꽃가루 한 번 (큰 연출은 우승 같은 순간만)
    if (reveal && /우승/.test(rec.seasonEnd || "")) {
      const burst = mk("div", "tv2-esp-confetti");
      burst.setAttribute("aria-hidden", "true");
      for (let k = 0; k < 14; k++) { const c = mk("i"); c.style.setProperty("--k", String(k)); burst.append(c); }
      box.append(burst);
    }
    return box;
  }

  function renderEsportsCard(body) {
    const card = mk("div", "tv2-item-card tv2-brief tv2-esports-card");
    body.append(card);
    // 한눈에 보는 흐름: 창단 → 7일마다 경기 → 승격·우승 (글 대신 그림, 12-07 사용자 「시각화 더」)
    const flow = () => {
      const f = mk("div", "tv2-esp-flow");
      for (const [ico, top, sub] of [["staff", `선수 ${ESPORTS.roster}명`, "영입·훈련"], ["joystick", "7일마다", "리그 경기"], ["crown", "3승 승격", "프로 우승 배너"]]) {
        const st = mk("div", "tv2-esp-step");
        st.append(iconEl(ico, 1.1), mk("b", null, top), mk("small", null, sub));
        f.append(st);
      }
      return f;
    };
    if (!isEsportsOpen(state)) {
      const lock = mk("div", "tv2-esp-lock");
      lock.append(iconEl("lock", 1), mk("b", null, "가게 등급 「지역 대표」에 열려요"));
      card.append(lock, flow());
      return;
    }
    const e = ensureEsports(state);
    if (!e.founded) {
      const can = canFoundTeam(state);
      const b = mk("button", "tv2-btn tv2-cta", `팀 창단 (−${fmtG(ESPORTS.foundCost)})`);
      b.type = "button";
      b.disabled = !can.ok;
      if (can.reason === "gold") b.title = "골드가 부족해요";
      b.addEventListener("click", () => { const r = foundTeam(state, Math.random, esportsPickColor); if (r.ok) { flushEvents(); playChime("level"); persistLocalSave(state); } after(r.ok); });
      card.append(flow(), mk("h3", "tv2-section-title", "팀 유니폼 색"), esportsColorRow(esportsPickColor, (id) => { esportsPickColor = id; after(true); }), b);
      return;
    }
    const tier = ESPORTS.tiers[e.tier];
    const col = TEAM_COLORS.find((c) => c.id === e.color) || TEAM_COLORS[0];
    // ① 팀 머리: 팀 색 엠블럼 · 이름 · 우승 배너 별
    const head = mk("div", "tv2-esp-head");
    const emb = mk("span", "tv2-esp-emblem", e.name.replace("길모퉁이 ", "").slice(0, 1));
    emb.style.background = col.body;
    emb.style.borderColor = col.sub;
    const nm = mk("div", "tv2-esp-name");
    nm.append(mk("b", null, e.name), mk("small", null, `시즌 ${e.season.no}`));
    const stars = mk("span", "tv2-esp-banners");
    for (let i = 0; i < Math.max(1, Math.min(5, e.banners)); i++) stars.append(iconEl("crown", 0.9));
    stars.classList.toggle("is-empty", !e.banners);
    stars.title = `우승 배너 ${e.banners}개`;
    if (e.banners > 5) stars.append(mk("small", null, `×${e.banners}`));
    const nameBtn = mk("button", "tv2-chip", esportsNamesOpen ? "닫기" : "이름");
    nameBtn.type = "button";
    nameBtn.title = "팀·선수 이름 바꾸기";
    nameBtn.setAttribute("aria-expanded", String(esportsNamesOpen));
    nameBtn.addEventListener("click", () => { esportsNamesOpen = !esportsNamesOpen; esportsResetArm = 0; after(true); });
    head.append(emb, nm, stars, nameBtn);
    card.append(head);
    if (esportsNamesOpen) card.append(esportsNamesSection(e));
    // ② 리그 계단: 아마추어 → 세미프로 → 프로
    const ladder = mk("div", "tv2-esp-ladder");
    ESPORTS.tiers.forEach((t, i) => {
      const step = mk("span", `tv2-esp-rung${i === e.tier ? " is-now" : i < e.tier ? " is-done" : ""}`, t.name.replace(" 리그", ""));
      ladder.append(step);
      if (i < ESPORTS.tiers.length - 1) ladder.append(iconEl("arrow_r", 0.8));
    });
    card.append(ladder);
    // ③ 이번 시즌 4경기: 승(진한 점) · 패(빈 점) · 남은 경기(점선)
    const season = mk("div", "tv2-esp-season");
    const seasonGames = e.season.played ? e.history.slice(-e.season.played) : [];
    for (let i = 0; i < ESPORTS.season; i++) {
      const g = i < e.season.played ? seasonGames[i] : null;
      if (!g) { season.append(mk("span", "tv2-esp-dot", `${i + 1}`)); continue; }
      // 지난 경기 점을 누르면 그 경기 결과 카드가 펼쳐진다
      const dot = mk("button", `tv2-esp-dot${g.win ? " is-win" : " is-loss"}${esportsMatchView === g.day ? " is-open" : ""}`, g.win ? "승" : "패");
      dot.type = "button";
      dot.title = `${i + 1}경기 결과 보기`;
      dot.setAttribute("aria-expanded", String(esportsMatchView === g.day));
      dot.addEventListener("click", () => { esportsMatchView = esportsMatchView === g.day ? 0 : g.day; esportsRevealDay = esportsMatchView; after(true); });
      season.append(dot);
    }
    season.append(mk("small", null, e.season.played ? "점을 누르면 경기 결과" : "3승이면 승격, 1승 이하면 강등"));
    card.append(season);
    // 아직 중계를 안 본 경기가 있으면 중계 화면부터 (끝나면 결과 카드가 펼쳐져 있다)
    const newest = e.history.at(-1);
    if (newest && newest.day > e.seenMatchDay) {
      e.seenMatchDay = newest.day;
      persistLocalSave(state);
      if (!newest.forfeit && Array.isArray(newest.sets) && newest.sets.length) { esportsMatchView = newest.day; requestAnimationFrame(() => openEsportsCast(e, newest)); }
    }
    const viewRec = esportsMatchView ? e.history.find((h) => h.day === esportsMatchView) : null;
    if (viewRec) card.append(matchResultCard(e, viewRec, viewRec.day === esportsRevealDay));
    esportsRevealDay = 0;
    if (isStoveOpen(state)) card.append(stoveSection(e));
    // 이긴 날: 선수단 회식 쏘기 (다음 경기 전력 +2, 안 쏴도 손해 없음)
    if (e.feast) {
      const fb = mk("div", "tv2-battle-result is-win tv2-feast");
      const chk = canBuyFeast(state);
      const b = mk("button", "tv2-btn", `회식 쏘기 (−${fmtG(e.feast.cost)})`);
      b.type = "button";
      b.disabled = !chk.ok;
      if (chk.reason === "gold") b.title = "골드가 부족해요";
      b.addEventListener("click", () => { if (buyFeast(state).ok) { flushEvents(); playChime("level"); persistLocalSave(state); renderHud(); } after(true); });
      fb.append(iconEl("party", 1), mk("b", null, "이겼다! 선수단 회식"), mk("span", null, `다음 경기 전력 +${ESPORTS.feast.power}`), b);
      card.append(fb);
    } else if (e.feastBuff) {
      const fb = mk("div", "tv2-battle-result tv2-feast");
      fb.append(iconEl("check", 1), mk("span", null, `회식 효과: 다음 경기 전력 +${ESPORTS.feast.power}`));
      card.append(fb);
    }
    // ④ 다음 경기: D-day · 우리 전력 vs 상대 막대 · 이길 확률 · 상금
    const power = teamPower(state);
    const dtm = daysToMatch(state);
    const match = mk("div", "tv2-esp-match");
    const dday = mk("span", "tv2-esp-dday", `${dtm === 0 ? "오늘" : `D-${dtm}`} · ${gameDef(LEAGUE_GAME).name}`);
    const vs = mk("div", "tv2-esp-vs");
    const barRow = (label, v, cls) => {
      const r = mk("div", "tv2-esp-bar-row");
      const bar = mk("div", "tv2-esp-bar");
      const fill = mk("i", cls);
      fill.style.width = `${Math.max(2, Math.min(100, v))}%`;
      if (cls === "is-us") fill.style.background = col.sub;
      bar.append(fill);
      r.append(mk("small", null, label), bar, mk("b", null, v > 0 ? String(Math.round(v)) : "—"));
      return r;
    };
    const oppId = nextOpponent(state);
    const style = oppStyle(oppId);
    const tDelta = power > 0 ? tacticDelta(e.tactic, style) : 0;
    vs.append(barRow("우리", power + tDelta, "is-us"), barRow("상대", tier.opp, "is-them"));
    const odds = mk("div", "tv2-esp-odds");
    const winPct = power > 0 ? Math.round(winChance(power + tDelta, tier.opp) * 100) : 0;
    odds.append(mk("b", null, power > 0 ? `${winPct}%` : "부전패"), mk("small", null, power > 0 ? "한 판 승률" : `선수 ${e.players.length}/${ESPORTS.roster}`));
    match.append(dday, vs, odds);
    card.append(match);
    // 다음 상대 (리그 팀 · 프로는 에이스 선수) — 이름 바꾸기가 그대로 보인다
    const ace = leagueTeamAce(oppId);
    const next = mk("div", "tv2-esp-next");
    next.append(mk("small", null, `다음 상대 ${leagueTeamName(state, oppId)}${ace ? ` · 에이스 ${leagueStarName(state, ace)}` : ""}`));
    if (rivalId(state) === oppId) {
      const hh = headToHead(state, oppId);
      const tag = mk("span", "tv2-esp-rival");
      tag.append(iconEl("fire", 0.75), mk("b", null, "라이벌"), mk("small", null, `${hh.w}승 ${hh.l}패`));
      next.append(tag);
    }
    card.append(next);
    card.append(tacticSection(e, style));
    // ⑤ 칩: 상금 · 연봉 · 지난 경기 · 시너지 (켜짐/잠김)
    const chips = mk("div", "tv2-esp-chips");
    const chip = (ico, text, on = true, title = "") => {
      const c = mk("span", `tv2-esp-chip${on ? "" : " is-off"}`);
      c.append(iconEl(on ? ico : "lock", 0.85), mk("span", null, text));
      if (title) c.title = title;
      chips.append(c);
    };
    chip("gold", `상금 ${fmtG(tier.prize)}`);
    chip("staff", `일급 합계 ${fmtG(esportsDailySalary(state))}`);
    if (gearPower(state)) chip("wrench", `장비 +${gearPower(state)}`);
    if (campPower(state)) chip("heart", `호흡 캠프 +${campPower(state)}`);
    if (e.coach) chip("owner", `코치 ${e.coach.name} · 훈련 +${Math.round(coachTrainBonus(state) * 100)}%`, true, `일급 ${ESPORTS.staff.coach.salary}G`);
    if (e.caster) chip("sound", `해설 ${e.caster.name} · 경기마다 +${fmtG(casterIncome(state))}`, true, `일급 ${ESPORTS.staff.caster.salary}G`);
    const last = e.history.at(-1);
    if (last) {
      chip(last.win ? "check" : "warn", last.forfeit ? "지난 경기 부전패" : `지난 경기 ${last.w}:${last.l}${last.win ? ` +${fmtG(last.prize)}` : ""}`, true, last.seasonEnd || "");
      // 시즌이 막 끝나 점이 비었을 때도 지난 경기 결과를 볼 수 있게
      if (!last.forfeit) {
        const c = chips.lastElementChild;
        c.setAttribute("role", "button");
        c.tabIndex = 0;
        c.classList.add("is-link");
        const open = () => { esportsMatchView = esportsMatchView === last.day ? 0 : last.day; esportsRevealDay = esportsMatchView; after(true); };
        c.addEventListener("click", open);
        c.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); open(); } });
      }
    }
    if (e.fans) chip("heart", `팬 ${e.fans.toLocaleString("ko-KR")}명`, true, "팬은 팀 유니폼을 입고 가게에 와요");
    const spawn = Math.round((esportsSpawnMult(state) - 1) * 100);
    if (spawn > 0) chip("party", `1층 손님 +${spawn}%`);
    const arena = isRankZoneBuilt(state, "esports_arena");
    chip("crown", arena ? `홈경기 전력 +${ESPORTS.home.power}` : "홈경기 (아레나 필요)", arena, "아레나를 지으면 홈경기: 전력·상금 보너스");
    const studio = isRankZoneBuilt(state, "streaming_studio");
    chip("sparkle", studio ? `중계 훈련 +${Math.round((ESPORTS.broadcast.train - 1) * 100)}%` : "중계 (스튜디오 필요)", studio, "스튜디오를 지으면 중계: 훈련 속도 보너스");
    card.append(chips);
    // 선수 명단
    const list = mk("div", "tv2-esports-roster");
    for (const p of e.players) {
      const armed = esportsReleaseArm?.id === p.id && performance.now() - esportsReleaseArm.at < 4000;
      const rb = mk("button", "tv2-chip", armed ? "한 번 더 누르면 방출" : "방출");
      rb.type = "button";
      rb.addEventListener("click", () => {
        if (esportsReleaseArm?.id === p.id && performance.now() - esportsReleaseArm.at < 4000) { esportsReleaseArm = null; releasePlayer(state, p.id); persistLocalSave(state); after(true); return; }
        esportsReleaseArm = { id: p.id, at: performance.now() };
        after(true);
      });
      const ageTag = p.age >= p.retireAge - 1 ? " · 은퇴 임박" : p.age >= ESPORTS.age.decline ? " · 하락기" : "";
      list.append(esportsPlayerRow(p, `${ESPORTS.origin[p.origin].label} · ${p.age}세${ageTag} · 실력 ${Math.round(p.skill)} → ${Math.round(p.potential)} · ${playerSalary(p)}G/일`, rb, lookForPlayer(p.avatar, e.color, teamPattern(e))));
    }
    if (e.players.length) card.append(mk("h3", "tv2-section-title", `선수 명단 ${e.players.length}/${ESPORTS.roster}`), list);
    // 영입: 손님 숨은 재능 · 돈 스카우트 · 유스
    if (e.players.length < ESPORTS.roster) {
      const rec = mk("div", "tv2-esports-recruit");
      const mkBuy = (kind, label, id = null) => {
        const chk = canRecruit(state, kind, id);
        const b = mk("button", "tv2-btn", `${label} (−${fmtG(recruitCost(state, kind))})`);
        if (kind !== "talent") {
          // 영입 타일: 아이콘 · 이름 · 특징 막대(지금 실력 / 성장) · 비용
          b.textContent = "";
          b.classList.add("tv2-esp-tile");
          const [ico, name, now, grow] = kind === "scout" ? ["star", "스카우트", 4, 1] : ["sparkle", "유스", 1, 4];
          const meter = (lab, n) => { const m = mk("span", "tv2-esp-meter"); m.append(mk("small", null, lab)); for (let k = 0; k < 4; k++) m.append(mk("i", k < n ? "is-on" : "")); return m; };
          b.append(iconEl(ico, 1.1), mk("b", null, name), meter("실력", now), meter("성장", grow), mk("span", "tv2-esp-cost", `−${fmtG(recruitCost(state, kind))}`));
        }
        b.type = "button";
        b.disabled = !chk.ok;
        if (chk.reason === "gold") b.title = "골드가 부족해요";
        b.addEventListener("click", () => { const r = recruit(state, kind, id); if (r.ok) { flushEvents(); playChime("coin"); persistLocalSave(state); } after(r.ok); });
        return b;
      };
      const talents = e.talents.filter((x) => x.until >= state.day);
      if (talents.length) {
        const tl = mk("div", "tv2-esports-roster");
        for (const t of talents) tl.append(esportsPlayerRow(t, `단골 숨은 재능 · 실력 ${Math.round(t.skill)}/${Math.round(t.potential)} · ${Math.max(0, t.until - state.day) + 1}일 남음`, mkBuy("talent", "영입", t.id)));
        card.append(mk("h3", "tv2-section-title", "숨은 재능 발견"), tl);
      }
      rec.append(mkBuy("scout", "스카우트 (실력 높음)"), mkBuy("youth", "유스 (싸고 잘 큼)"));
      card.append(rec);
    }
    // 팀 장비 (전력 +1씩) · 유니폼 색
    const gearBox = mk("div", "tv2-esports-gear");
    for (const g0 of ESPORTS.gear) {
      const g = gearInfo(state, g0.id);
      const row = mk("div", "tv2-esports-gear-row");
      row.append(iconEl({ keyboard: "joystick", headset: "sound", chair: "owner" }[g.id] || "gear", 1.2));
      const info = mk("div", "tv2-esports-info");
      info.append(mk("b", null, g.name), mk("small", null, `전력 +${g.level * ESPORTS.gearPower}`));
      const pips = mk("div", "tv2-esports-pips");
      for (let k = 0; k < g.max; k++) pips.append(mk("i", k < g.level ? "is-on" : ""));
      info.append(pips);
      const chk = canBuyGear(state, g.id);
      const b = mk("button", "tv2-btn", g.maxed ? "최고 단계" : `Lv.${g.level + 1} (−${fmtG(g.cost)})`);
      b.type = "button";
      b.disabled = !chk.ok;
      if (chk.reason === "gold") b.title = "골드가 부족해요";
      b.addEventListener("click", () => { const r = buyGear(state, g.id); if (r.ok) { flushEvents(); playChime("coin"); persistLocalSave(state); } after(r.ok); });
      row.append(info, b);
      gearBox.append(row);
    }
    card.append(mk("h3", "tv2-section-title", "팀 장비"), gearBox);
    card.append(battleSection(e));
    card.append(mk("h3", "tv2-section-title", `팀 유니폼${e.banners ? " · 우승 무늬" : ""}`), esportsColorRow(e.color, (id) => { if (setTeamColor(state, id).ok) persistLocalSave(state); after(true); }));
    card.append(infoNote("esports-how", "", "선수는 매일 마감 때 훈련해서 잠재력까지 자라요. 선수마다 포지션과 성향이 있고, 성향은 세트 상황에 따라 전력을 조금 올리거나 내려요. 경기 작전이 상대 스타일과 맞으면 전력 +2, 엇갈리면 −1이에요. 유스는 처음엔 약해도 가장 빨리 크고, 단골 중에 가끔 숨은 재능이 보이면 3일 안에 데려와야 해요. 연봉은 계약할 때 정해지고 매일 영업을 시작할 때 인건비로 나가요. 시즌이 끝나면 다음 경기 전까지 스토브리그가 열려서 재계약, FA, 전지훈련, 이적 제안을 처리해요. 선수는 시즌마다 한 살씩 먹고 28세부터 실력이 떨어져요. 30~32세에 은퇴하면 코치나 해설로 남기도 해요.", { cls: "tv2-brief-note" }));
  }

  /** 배치 탭 구역 카드: 전용석 지정 */
  const themeRowOpen = new Set(); // 펼쳐 둔 구역 (시트를 다시 그려도 유지)
  function renderThemeRow(z) {
    const row = mk("div", "tv2-theme-row");
    const liked = GAMES.filter((g) => g.zones.includes(z.id));
    if (!themeUnlocked(state)) {
      row.append(mk("small", null, `이 구역을 좋아하는 게임은 ${liked.map((g) => g.name).join(", ")}${pickJosa(liked[liked.length - 1]?.name || "", "이에요/예요")}. 전용석은 Lv.${FIT.themeUnlockLevel}부터 정할 수 있어요`));
      return row;
    }
    const cur = state.market?.zoneTheme?.[z.id] || null;
    const tier = state.zonePcTier[z.id] || 1;
    // 접힘(기본): 현재 전용석 한 줄 + 「바꾸기」. 구역마다 칩 8개가 늘 펼쳐져 배치 탭이 길어지던 문제
    const open = themeRowOpen.has(z.id);
    const curG = gameDef(cur);
    const summary = mk("div", "tv2-theme-summary");
    summary.append(mk("small", null, curG ? `전용석: ${curG.name}${curG.minTier > tier ? ` · PC Lv.${curG.minTier} 필요(지금 렉)` : ""}` : "전용석: 지정 안 함"));
    const toggle = mk("button", "tv2-chip", open ? "접기" : "바꾸기");
    toggle.type = "button";
    toggle.setAttribute("aria-expanded", String(open));
    toggle.addEventListener("click", () => { if (open) themeRowOpen.delete(z.id); else themeRowOpen.add(z.id); after(true); });
    summary.append(toggle);
    row.append(summary);
    if (!open) return row;
    row.append(mk("small", null, `그 게임 손님이 몰리고 요금 +${Math.round((FIT.themeFee - 1) * 100)}%, 다른 게임 손님은 꺼려요. ★ = 이 구역을 좋아하는 게임`));
    const ordered = [...liked, ...GAMES.filter((g) => !liked.includes(g))];
    for (const g of [null, ...ordered]) {
      const b = mk("button", "tv2-chip", g ? `${liked.includes(g) ? "★ " : ""}${g.name}` : "지정 안 함");
      b.type = "button";
      b.setAttribute("aria-pressed", String((g?.id || null) === cur));
      if (g) b.title = `${g.genre}, 권장 PC Lv.${g.minTier}${g.minTier > tier ? ". 이 구역 PC로는 렉이 걸려요" : ""}`;
      b.addEventListener("click", () => { themeRowOpen.delete(z.id); after(setZoneTheme(state, z.id, g?.id || null).ok); });
      row.append(b);
    }
    return row;
  }

  /** 손님 대화창: 뭘 하러 왔는지 + 지금 만족도와 그 이유 */
  let lastWhyKey = "";
  function renderDlgWhy(c) {
    const box = document.getElementById("tv2-dlg-why");
    if (!box || !c) return;
    const sat = Math.round(c.sat ?? 70);
    const list = whyList(c).slice(0, 5);
    const key = `${c.id}:${sat}:${list.map((r) => r.key + r.delta).join(",")}`;
    if (key === lastWhyKey) return;
    lastWhyKey = key;
    box.replaceChildren();
    const g = gameDef(c.game);
    if (g) {
      const zone = ZONES.find((z) => z.id === getSeatDef(c.seatId)?.zoneId);
      const tier = zone ? (state.zonePcTier[zone.id] || 1) : 1;
      const lag = c.state === "sitting" && g.minTier > tier;
      const who = CROWDS[c.crowd]?.label;
      box.append(whyChip(`${who ? `${who} · ` : ""}${g.name} 하러 옴 · 권장 PC Lv.${g.minTier}${lag ? ` (이 자리 Lv.${tier})` : ""}`, lag ? "is-down" : "is-key"));
    }
    box.append(whyChip(`만족도 ${sat}%`, sat >= 80 ? "is-up" : sat < 48 ? "is-down" : ""));
    for (const r of list) box.append(whyChip(`${r.label} ${signed(r.delta)}`, r.delta > 0 ? "is-up" : "is-down"));
  }
  // 12-14 해금 일정: 레벨이 모자라면 레벨을, 레벨은 됐는데 일차가 모자라면 날짜를 알려 준다 (문구 사용자 승인)
  const lockedNote = (key, what) => {
    const el = mk("p", "tv2-pl-note tv2-lock-line");
    const lock = featureLock(state, key);
    const text = lock?.reason === "day" ? `${josa(what, "은/는")} ${lock.day}일째에 열려요` : `${josa(what, "은/는")} 매장 Lv.${unlockLevelOf(key)}에 열려요`;
    el.append(iconEl("lock", 0.9), mk("span", null, text));
    el.title = text;
    return el;
  };

  /** 배치 탭: 소음 현황 + 히트맵 토글 */
  function renderNoisePanel(body) {
    body.append(mk("h3", "tv2-section-title", `구역 소음 (방음 가구 유지비 ${furnitureUpkeepTotal(state)}G/일)`));
    const row = mk("div", "tv2-ops-row");
    row.append(mkBtn(showNoise ? "소음 히트맵 끄기" : "소음 히트맵 보기", showNoise ? "is-pink" : "is-mint", () => { showNoise = !showNoise; renderSheet(); }));
    body.append(row);
    const noise = computeNoise(state);
    const list = mk("div", "tv2-ops-list");
    for (const z of ZONES) {
      const n = noise[z.id];
      if (!n) continue;
      const top = [...n.sources].sort((a, b) => b.amount - a.amount)[0];
      const src = top ? `. 가장 시끄러운 곳은 ${ZONES.find((x) => x.id === top.from)?.name} (${top.amount.toFixed(1)})` : "";
      const line = mk("div", "tv2-ops-line" + (n.excess > 0 ? " is-warn" : ""));
      const esc = state.noiseEscalation?.day === state.day ? state.noiseEscalation.zones?.[z.id] : null;
      const escText = esc?.warningLevel === 2 ? ". 민원이 퍼지고 있어요" : esc?.warningLevel === 1 ? ". 소음 경고" : "";
      line.append(mk("span", null, z.name + escText), mk("b", null, `${n.felt.toFixed(1)} / 허용 ${n.tol}${src}`));
      list.append(line);
    }
    body.append(list, infoNote("noise", "통로에 방음 파티션을 두면 조용해져요", "지금 앉아 있는 손님 기준이에요. 길드·아일랜드처럼 시끄러운 구역과 1인 부스처럼 예민한 구역 사이 통로에 두면 효과가 커요. 하나에 유지비 6G/일이 들고, 그 구역 알바 이동이 −8% 느려져요."));
  }

  /** 매점 탭: 메뉴 가격 ±20% · 오늘 메뉴별 판매 */
  function renderMenuPricing(body) {
    const priceTitle = mk("h3", "tv2-section-title", "메뉴 가격 (±20%)");
    body.append(priceTitle);
    if (!snackOpsUnlocked(state)) { body.append(lockedNote("snackOps", "메뉴 가격 조정")); return; }
    const owned = RECIPES.filter((r) => (state.recipes[r.id] || 0) > 0 && isRecipeAvailable(state, r));
    const sales = menuSalesSummary(state);
    const soldOf = (id) => sales.items.find((x) => x.recipeId === id);
    const list = mk("div", "tv2-ops-list");
    const { min, max, step } = MENU_PRICE_RANGE;
    for (const r of owned) {
      const m = menuPriceMult(state, r.id);
      const base = recipeSellPrice(r, state.recipes[r.id] || 1);
      const sold = soldOf(r.id);
      const line = mk("div", "tv2-ops-line" + (m > 1 ? " is-price-up" : ""));
      const pct = Math.round((m - 1) * 100);
      line.append(mk("span", null, `${r.name} · ${Math.round(base * m)}G${pct ? ` (${pct > 0 ? "+" : "−"}${Math.abs(pct)}%)` : ""}${sold ? ` · 오늘 ${sold.qty}개` : ""}`));
      const btns = mk("div", "tv2-ops-btns");
      btns.append(
        mkBtn("−", "", () => after(setMenuPrice(state, r.id, m - step).ok), m <= min + 1e-9),
        mk("b", null, `×${m.toFixed(2)}`),
        mkBtn("+", "", () => after(setMenuPrice(state, r.id, m + step).ok), m >= max - 1e-9),
      );
      line.append(btns);
      list.append(line);
    }
    const priceLost = state.ledger?.lostBy?.price || 0;
    body.append(list);
    const priceNote = infoOnTitle(priceTitle, infoNote("menu-price", priceLost ? `가격 때문에 주문 포기 ${priceLost}명` : "", "값을 올리면 한 그릇당 마진은 늘지만 학생·대학생 손님은 주문을 접기도 해요. 직장인이나 밤샘 손님은 가격을 덜 따져요.", { warn: priceLost > 0 }));
    if (priceNote) body.append(priceNote);
  }

  /** 매점 탭: 재고 모드 · 대량 구매 · 트렌드 · 세트 */
  function renderSnackOps(body) {
    const sn = state.snack;
    renderMenuPricing(body);
    body.append(mk("h3", "tv2-section-title", "매점 운영"));
    if (!snackOpsUnlocked(state)) { body.append(lockedNote("snackOps", "재고 미리 사기, 오늘 인기, 세트 메뉴")); return; }
    const modeRow = mk("div", "tv2-ops-row");
    modeRow.append(
      mkBtn(`${sn.mode === "auto" ? "✓ " : ""}자동 발주 (원가율 ${Math.round(BALANCE.cogsRate * 100)}%)`, sn.mode === "auto" ? "is-mint" : "is-off", () => after(setStockMode(state, "auto").ok)),
      mkBtn(`${sn.mode === "bulk" ? "✓ " : ""}재고 미리 구매 (원가 할인)`, sn.mode === "bulk" ? "is-mint" : "is-off", () => after(setStockMode(state, "bulk").ok)),
    );
    body.append(modeRow);
    if (sn.mode === "bulk") {
      const list = mk("div", "tv2-ops-list");
      for (const cat of ["noodle", "drink", "dessert"]) {
        const line = mk("div", "tv2-ops-line");
        line.append(mk("span", null, `${CATEGORY_LABELS[cat]} 재고 ${stockServings(state, cat)}인분쯤`));
        const btns = mk("div", "tv2-ops-btns");
        for (const g of BALANCE.snack.packs) btns.append(goldShort(mkBtn(`${g}G어치 구매`, "is-pink", () => after(buyStock(state, cat, g).ok), state.gold < g), g));
        line.append(btns);
        list.append(line);
      }
      body.append(list, infoNote("snack-bulk", `미리 사면 ${Math.round((1 - BALANCE.snack.bulkPriceRate) * 100)}% 싸요${sn.waste ? ` · 어제 폐기 ${sn.waste}G` : ""}`, `실효 원가율 ${Math.round(BALANCE.cogsRate * BALANCE.snack.bulkPriceRate * 100)}%. 재고가 떨어지면 긴급 보충 원가 ${Math.round(BALANCE.snack.emergencyRate * 100)}%, 디저트는 마감 때 남은 만큼 폐기돼요.`));
    }
    const t = sn.trends;
    if (t && t.day === state.day) {
      const name = (id) => RECIPES.find((r) => r.id === id)?.name || id;
      const trendRow = mk("div", "tv2-trend-tags");
      for (const id of t.up) trendRow.append(Object.assign(mk("span", "tv2-tag is-up", `▲ ${name(id)}`), { title: `오늘 인기, 주문 ${BALANCE.snack.trendUp}배` }));
      for (const id of t.down) trendRow.append(Object.assign(mk("span", "tv2-tag is-down", `▼ ${name(id)}`), { title: `오늘 시들, 주문 ${BALANCE.snack.trendDown}배` }));
      if (trendRow.childElementCount) body.append(trendRow);
    }
    const sets = mk("div", "tv2-ops-row");
    for (const s of SET_MENUS) {
      const on = sn.sets.includes(s.id);
      const can = state.recipes[s.a] > 0 && state.recipes[s.b] > 0;
      sets.append(mkBtn(`${on ? "✓ " : ""}세트: ${s.name}`, on ? "is-mint" : "is-off", () => after(toggleSet(state, s.id).ok), !on && (!can || sn.sets.length >= BALANCE.snack.maxSets)));
    }
    body.append(infoNote("snack-sets", `세트는 ${BALANCE.snack.maxSets}개까지, 짝 메뉴 ${Math.round((1 - BALANCE.snack.setDiscount) * 100)}% 할인`, `첫 메뉴를 먹은 손님 ${Math.round(BALANCE.snack.setFollowChance * 100)}%가 짝 메뉴를 추가 주문하고, 만족도 +${BALANCE.snack.setSat}.`), sets);
  }

  /** 알바 화면(가게 › 알바) 카드: 피로도 · 교대 · 교육 */
  // 영업 중에 근무 시간을 늘리면 그만큼 일급 차액을 바로 낸다 (개점 뒤 교대를 바꿔 일급을 피하던 것, 12-11 검수)
  function shiftChanged(r) {
    if (r.ok && r.charged > 0) spawnToast(`근무 시간이 늘어 일급 ${fmtG(r.charged)}을 더 냈어요`, "staff");
    else if (!r.ok && r.reason === "gold") spawnToast(`골드가 모자라요. 일급 차액 ${fmtG(r.cost)}이 필요해요`, "warn");
    return r.ok;
  }
  function renderStaffOps(card, st) {
    const rec = staffRecord(state, st.id);
    const absent = isAbsent(state, st.id);
    const fat = Math.round(rec.fatigue);
    const bar = mk("div", "tv2-progress tv2-fatigue");
    const fill = mk("i");
    fill.style.width = `${fat}%`;
    fill.style.background = fat >= 90 ? "#EC8E8E" : fat >= 70 ? "#E9B949" : "#86C7AE";
    bar.append(fill);
    const status = absent ? (rec.trait && rec.offDay === state.day ? "오늘 결근 (교육·과로)" : "오늘 결근")
      : rec.offDay === state.day + 1 ? "내일 결근 예정" : `피로 ${fat}${fat >= 90 ? " · 실수 위험" : fat >= 70 ? " · 느려짐" : ""}`;
    card.append(mk("small", "tv2-ops-status", `${status}${rec.trait ? ` · 특성: ${TRAITS[rec.trait].label}` : ""}`), bar);
    // 숙련도: 일할수록 XP가 쌓여 이동 속도·피로 저항·팁이 오른다
    const prof = staffProficiency(state, st.id);
    const profBar = mk("div", "tv2-progress tv2-prof");
    const profFill = mk("i");
    profFill.style.width = `${prof.progressPct}%`;
    profBar.append(profFill);
    const profText = prof.nextXp === null
      ? `숙련도 Lv.${prof.lv} ${prof.label} (최고 단계)`
      : `숙련도 Lv.${prof.lv} ${prof.label} (XP ${prof.xp}/${prof.nextXp})`;
    const profBonus = prof.lv > 0 ? `, 속도 +${Math.round((prof.speedMult - 1) * 100)}%, 피로 −${Math.round((1 - prof.fatigueMult) * 100)}%` : "";
    card.append(mk("small", "tv2-ops-status", profText + profBonus), profBar);
    if (!featureOpen(state, "staffMgmt")) {
      const lock = featureLock(state, "staffMgmt");
      card.append(mk("small", "tv2-ops-status", lock?.reason === "day" ? `교대와 교육은 ${lock.day}일째부터 열려요` : `교대와 교육은 매장 Lv.${unlockLevelOf("staffMgmt")}부터 열려요`));
      return;
    }
    const shifts = mk("div", "tv2-ops-btns");
    for (const [id, def] of Object.entries(SHIFTS)) {
      if (def.hidden || (def.legacy && rec.shift !== id)) continue;
      const b = mk("button", "tv2-chip", def.label);
      b.type = "button";
      b.title = def.desc;
      b.setAttribute("aria-pressed", String(rec.shift === id));
      b.addEventListener("click", () => after(shiftChanged(setShift(state, st.id, id))));
      shifts.append(b);
    }
    // 근무 시간표: 시간대 블록 막대 (폭 = 시간, 누르면 켜고 끔 → 직접 편성)
    const nightOn = !!(state.pricing?.night && state.licenses?.night);
    const mine = shiftBlocks(state, st.id);
    const nowBlock = SHIFT_BLOCKS.find((b) => state.minutes / 60 >= b.from && state.minutes / 60 < b.to)?.id;
    const line = mk("div", "tv2-shift-line");
    line.setAttribute("role", "group");
    line.setAttribute("aria-label", "근무 시간표");
    for (const blk of SHIFT_BLOCKS) {
      if (blk.needsNight && !nightOn) continue;
      const on = mine.includes(blk.id);
      const seg = mk("button", `tv2-shift-seg${blk.from >= 22 ? " is-night" : ""}${blk.id === nowBlock ? " is-now" : ""}`, blk.name);
      seg.type = "button";
      seg.style.flexGrow = String(blk.to - blk.from);
      seg.title = `${blk.name} ${blk.from}:00–${blk.to}:00${blk.from >= 22 ? ` · 심야 수당 ×${NIGHT_WAGE_MULT}` : ""}, 눌러서 ${on ? "빼기" : "넣기"}`;
      seg.setAttribute("aria-pressed", String(on));
      seg.addEventListener("click", () => after(shiftChanged(toggleShiftBlock(state, st.id, blk.id))));
      line.append(seg);
    }
    const wf = staffWageFactor(state, st.id);
    const hasNightBlock = mine.some((id) => SHIFT_BLOCKS.find((b) => b.id === id)?.from >= 22 && (id !== "night" || nightOn));
    const shiftLabel = SHIFTS[rec.shift]?.label || "직접 편성";
    const shiftNote = `${shiftLabel}, 일급 ${wf}배${hasNightBlock && !["full", "pm"].includes(rec.shift) ? " (심야 수당 포함)" : ""}${absent ? ". 오늘은 결근" : ""}`;
    // 같은 역할 알바들이 비워 둔 시간대 (추가 고용·교대 편성 힌트)
    const myType = (state.staffRoster || []).find((r) => (r.mgmtKey || r.type) === st.id)?.type || st.id;
    const sameType = (state.staffRoster || []).filter((r) => r.type === myType);
    let gapNote = "";
    if (sameType.length) {
      const covered = new Set();
      for (const r of sameType) for (const id of shiftBlocks(state, r.mgmtKey || r.type)) covered.add(id);
      const gaps = SHIFT_BLOCKS.filter((b) => (!b.needsNight || nightOn) && !covered.has(b.id)).map((b) => b.name);
      if (gaps.length) gapNote = `빈 시간대: ${gaps.join(" · ")}`;
    }
    const cost = trainCost(state, st.id);
    const train = mk("div", "tv2-ops-btns");
    for (const [id, def] of Object.entries(TRAITS)) {
      const b = mk("button", "tv2-chip", `${def.label}`);
      b.type = "button";
      b.title = `${def.desc}. ${cost}G, 내일 하루 결근해요`;
      b.setAttribute("aria-pressed", String(rec.trait === id));
      b.disabled = state.gold < cost || rec.offDay === state.day + 1;
      goldShort(b, cost);
      b.addEventListener("click", () => after(trainStaff(state, st.id, id).ok));
      train.append(b);
    }
    card.append(mk("small", "tv2-ops-status", "근무 시간표. 8시간 넘게 이어서 일하면 피로가 빨리 쌓여요"), shifts, line, mk("small", "tv2-shift-note", shiftNote));
    if (gapNote) card.append(mk("small", "tv2-shift-note tv2-shift-gap", gapNote));
    card.append(mk("small", "tv2-ops-status", `교육 ${cost}G (내일 결근)`), train);
  }

  /** 경영 탭: 요금제 · 프로모션 · 심야 영업 · 백업 회선 */
  function renderPricingOps(body) {
    const feeTitle = mk("h3", "tv2-section-title", "요금제, 프로모션, 심야 영업");
    body.append(feeTitle);
    if (!featureUnlocked(state, "pricing")) { body.append(lockedNote("pricing", "요금제")); return; }
    const list = mk("div", "tv2-ops-list");
    for (const z of ZONES) {
      if (!state.unlockedZones.includes(z.id)) continue;
      const m = state.pricing.mult[z.id] || 1;
      const line = mk("div", "tv2-ops-line");
      // 가게 등급 요금 보너스까지 넣은 실제 시간당 요금 (뮤즈 검수 12-07: 요금 +5%가 안 보임)
      const rankFee = rankFeeMult(state);
      const rate = Math.round(BALANCE.zoneHourlyRate[z.id] * m * rankFee * 10) / 10;
      const facts = mk("div", "tv2-ops-facts");
      const dem = zoneDemand(state, z.id);
      facts.append(mk("b", null, z.name), whyChip(`${rate}G/시간`, "is-key"));
      if (rankFee > 1) facts.append(whyChip(`등급 ▲${Math.round((rankFee - 1) * 100)}%`, "is-up"));
      facts.append(whyChip(`유입 ×${dem.toFixed(2)}`, dem < 0.98 ? "is-down" : dem > 1.02 ? "is-up" : ""));
      line.append(facts);
      const btns = mk("div", "tv2-ops-btns");
      btns.append(
        mkBtn("−", "", () => after(setZonePrice(state, z.id, m - BALANCE.pricing.multStep).ok), m <= BALANCE.pricing.multMin),
        mk("b", null, `×${m.toFixed(1)}`),
        mkBtn("+", "", () => after(setZonePrice(state, z.id, m + BALANCE.pricing.multStep).ok), m >= BALANCE.pricing.multMax),
      );
      line.append(btns);
      list.append(line);
    }
    body.append(list);
    infoOnTitle(feeTitle, infoNote("pricing", "", "요금을 올리면 손님당 매출은 늘지만 유입이 줄어요. VIP는 가격에 둔감하고, 스타터 홀은 민감해요."));

    const promo = state.pricing.promo;
    const promoRow = mk("div", "tv2-ops-row");
    if (promo?.day === state.day) {
      const promoNote = mk("p", "tv2-pl-note", promo.kind === "happy" ? `오늘 ${promo.hour}시 해피아워 예약됨` : "오늘 대회 응원전");
      promoNote.title = promo.kind === "happy" ? "요금 −30%, 유입 ×1.8" : "길드·아일랜드 요금 +20%, 소음 ×1.5";
      promoRow.append(promoNote);
    } else {
      const nextHour = Math.max(10, Math.floor(state.minutes / 60) + 1);
      if (nextHour <= 22) promoRow.append(mkBtn(`${nextHour}시 해피아워 예약`, "is-pink", () => after(setPromo(state, "happy", nextHour).ok)));
      if (state.unlockedZones.some((z) => BALANCE.pricing.tournament.zones.includes(z))) {
        promoRow.append(mkBtn("대회 응원전 (오늘)", "is-lavender", () => after(setPromo(state, "tournament").ok)));
      }
    }
    body.append(promoRow);

    const nightRow = mk("div", "tv2-ops-row");
    if (!featureUnlocked(state, "night")) {
      body.append(lockedNote("night", "심야 영업"));
    } else if (!state.licenses.night) {
      nightRow.append(goldShort(mkBtn(`심야 영업 허가 (${BALANCE.night.license}G)`, "is-lavender", () => after(buyNightLicense(state).ok), state.gold < BALANCE.night.license), BALANCE.night.license));
    } else {
      nightRow.append(
        mkBtn(state.pricing.night ? "오늘은 새벽 2시까지 심야 영업" : "심야 영업 안 함", state.pricing.night ? "is-mint" : "is-off", () => after(setNightOps(state, !state.pricing.night).ok), state.minutes >= 24 * 60),
        mkBtn(state.pricing.nightPass ? "심야 정액권 판매 중" : "심야 정액권 안 팖", state.pricing.nightPass ? "is-mint" : "is-off", () => after(setNightOps(state, state.pricing.night, !state.pricing.nightPass).ok), !state.pricing.night || state.minutes >= 24 * 60),
      );
    }
    if (!state.licenses.backupLine) {
      const c = BALANCE.events.outage.backupLineCost;
      nightRow.append(goldShort(mkBtn(`백업 회선 설치 ${c}G (장애가 10분으로 줄어요)`, "", () => after(buyBackupLine(state).ok), state.gold < c), c));
    }
    body.append(nightRow);
    if (state.licenses.night) {
      body.append(infoNote("night", "심야 24–02시", `알바 일급 +${Math.round(BALANCE.night.wageAllowance * 100)}%. 정액권은 오래 머무는 대신 시간당 요금 ×${BALANCE.night.passFeeMult}, 유입 ×${BALANCE.night.passSpawnMult}.`));
    }
  }

  /** 돌발 이벤트 카드 (화면 상단) */
  let lastCardKey = "";
  /** 선택 카드에 포인터·포커스가 있는 동안은 선택 시한이 끝나지 않게 2초씩 미룬다 (누르려는 순간 사라짐 방지) */
  // 터치 화면에서는 :hover 가 손을 뗀 뒤에도 다음 탭까지 남아 시한이 계속 멈춰 있었다 (12-11 검수 5-11)
  // → 마우스는 올라와 있는 동안, 터치·펜은 카드를 누른 뒤 2초 동안만 붙잡는다
  let eventCardMouseOver = false;
  let eventCardTouchUntil = 0;
  {
    const box = document.getElementById("tv2-event");
    box?.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") eventCardMouseOver = true; });
    box?.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") eventCardMouseOver = false; });
    box?.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") eventCardTouchUntil = performance.now() + 2000; });
  }
  function holdEventDeadlineWhileInteracting() {
    const ev = state.event;
    if (!ev || ev.status !== "prompt" || ev.day !== state.day || !Number.isFinite(ev.deadline)) return;
    const box = document.getElementById("tv2-event");
    if (!box || box.hidden) { eventCardMouseOver = false; return; }
    if (!(eventCardMouseOver || performance.now() < eventCardTouchUntil || box.contains(document.activeElement))) return;
    ev.deadline = Math.max(ev.deadline, state.minutes + BALANCE.gameMinPerSec * 2);
  }
  function renderEventCard() {
    const box = document.getElementById("tv2-event");
    if (!box) return;
    const ev = state.event && state.event.day === state.day ? state.event : null;
    const release = isReleaseActive(state) && state.eventsMeta.releaseSeen !== state.eventsMeta.releaseSeason;
    let show = null;
    if (ev && (ev.status === "prompt" || (ev.status === "active" && !ev.seen) || (ev.status === "done" && !ev.seen))) show = { kind: "event", ev };
    else if (release) show = { kind: "release" };
    const key = show ? `${state.day}:${show.kind}:${ev?.id}:${ev?.status}:${ev?.choice}:${ev?.result}` : "none";
    const countdown = () => `약 ${Math.max(0, Math.ceil((ev.deadline - state.minutes) / BALANCE.gameMinPerSec))}초 안에 골라 주세요`;
    if (key === lastCardKey) {
      const timer = box.querySelector("[data-countdown]");
      if (timer) {
        const label = countdown();
        if (timer.textContent !== label) timer.textContent = label;
      }
      return;
    }
    lastCardKey = key;
    if (!show) { box.hidden = true; return; }
    box.replaceChildren();
    const def = show.kind === "release" ? EVENT_DEFS.release : EVENT_DEFS[ev.id];
    box.append(mk("strong", null, def.title));
    const text = show.kind === "event" && ev.status === "done" ? eventResultText(ev) : def.text(ev || {}, state);
    box.append(mk("p", null, text));
    const actions = mk("div", "tv2-ops-btns");
    if (show.kind === "event" && ev.status === "prompt") {
      const timer = mk("small", null, countdown());
      timer.dataset.countdown = "";
      box.append(timer);
      for (const [id, label] of def.choices) {
        actions.append(mkBtn(label, id === def.fallback ? "" : "is-mint", () => {
          chooseEvent(state, id);
          lastCardKey = "";
          persistLocalSave(state); renderHud(); renderEventCard();
        }));
      }
    } else {
      actions.append(mkBtn("확인", "", () => { // 안내를 닫는 보조 동작이라 흰 버튼 (12-14 디자인 점검: 차콜은 「오픈」 하나만)
        if (show.kind === "release") state.eventsMeta.releaseSeen = state.eventsMeta.releaseSeason;
        else dismissEvent(state);
        lastCardKey = "";
        persistLocalSave(state); renderEventCard();
      }));
    }
    box.append(actions);
    box.hidden = false;
    playChime("tap");
  }

  // ── 사장님 프로필 · 영구 특성 ──
  // 가게 이름 바꾸기 (축 14-7): 평소엔 버튼 하나, 눌러야 입력 칸이 열린다. 첫 변경 무료, 그다음부터 유료
  function shopRenameBox() {
    const box = mk("div", "tv2-item-card tv2-rename-box");
    const cost = shopRenameCost(state);
    const input = document.createElement("input");
    input.className = "tv2-input";
    input.type = "text";
    input.maxLength = SHOP_RENAME.maxLen;
    const firstOpen = shopRenameDraft === null;
    input.value = firstOpen ? (state.shopName || "") : shopRenameDraft;
    shopRenameDraft = input.value;
    input.addEventListener("input", () => { shopRenameDraft = input.value; });
    input.autocomplete = "off";
    input.setAttribute("aria-label", "새 가게 이름");
    const note = mk("p", "tv2-pl-note", cost === 0
      ? `이번 변경은 무료예요. 그다음부터는 ${SHOP_RENAME.steps.slice(1).map((g) => fmtG(g)).join(" → ")}로 올라요 · ${SHOP_RENAME.maxLen}자까지`
      : `변경 비용 ${fmtG(cost)} · 보유 ${fmtG(state.gold)} · 다음 변경은 ${fmtG(shopRenameCostAt(shopRenameCount(state) + 1))} · ${SHOP_RENAME.maxLen}자까지`);
    const submit = () => {
      const r = renameShop(state, input.value);
      if (!r.ok) { spawnToast(SHOP_RENAME_ERROR_TEXT[r.reason] || "바꿀 수 없어요", "warn"); return; }
      shopRenameOpen = false; shopRenameDraft = null;
      if (r.cost > 0) playChime("coin");
      spawnToast(`새 간판을 달았어요: ${r.name}${r.cost > 0 ? ` (-${fmtG(r.cost)})` : ""}`, "store");
      persistLocalSave(state); renderHud(); renderSheet(); syncCloud("save");
    };
    // 한글 조합 중 Enter(글자 확정)로는 바꾸지 않는다 (유료 변경이 조합 중인 이름으로 확정되지 않게)
    input.addEventListener("keydown", (ev) => { if (ev.key === "Enter" && !ev.isComposing && ev.keyCode !== 229) { ev.preventDefault(); submit(); } });
    const row = mk("div", "tv2-row");
    row.append(
      mkBtn("취소", "", () => { shopRenameOpen = false; shopRenameDraft = null; renderSheet(); }),
      mkBtn("바꾸기", "is-mint", submit, (state.gold || 0) < cost), // 가격은 위 안내 줄에 (버튼 글자가 가격 따라 길어지지 않게)
    );
    box.append(input, note, row);
    if (firstOpen) setTimeout(() => { input.focus(); input.select(); }, 0);
    return box;
  }

  function renderProfileTab(title, body) {
    setIconLabel(title, "owner", "사장님 정보와 영구 특성", 1);
    const m = state.meta;
    const sum = achievementSummary(state);
    const unlockedTitles = new Set(m?.unlocks?.titles || []);
    const curTitle = state.equippedTitle ? titleDef(state.equippedTitle) : null;

    const card = document.createElement("div");
    card.className = "tv2-profile-card";
    const stage = document.createElement("div");
    stage.className = "tv2-profile-stage";
    const pCvs = document.createElement("canvas");
    pCvs.setAttribute("aria-hidden", "true");
    stage.append(pCvs);

    const info = document.createElement("div");
    info.className = "tv2-profile-info";
    const names = document.createElement("div");
    names.className = "tv2-profile-names";
    if (curTitle) {
      const tTag = document.createElement("em");
      tTag.className = `tv3-title-tag is-${curTitle.tier || "normal"}`;
      tTag.textContent = curTitle.name;
      names.append(tTag);
    }
    const profileName = ownerNameBesideTitle(state.ownerName, state.equippedTitle);
    if (profileName) names.append(mk("strong", null, profileName));
    names.append(mk("span", "tv2-tag", state.shopName));

    const stats = document.createElement("div");
    stats.className = "tv2-profile-stats";
    for (const [k, v] of [
      ["레벨", `Lv.${state.level}`],
      ["평점", `★ ${computeReputation(state).toFixed(1)}`],
      ["영업 일수", `${state.day}일차`],
      ["업적", `${sum.done}/${sum.total}`],
    ]) {
      const sp = document.createElement("span");
      sp.textContent = `${k} `;
      const b = document.createElement("b");
      b.textContent = v;
      sp.append(b);
      stats.append(sp);
    }

    const actions = document.createElement("div");
    actions.className = "tv2-dr-controls tv2-profile-actions"; // 세 버튼은 같은 폭·한 줄 (글자 길이로 크기가 바뀌지 않게, 사용자 12-08)
    const dressBtn = document.createElement("button");
    dressBtn.type = "button";
    dressBtn.className = "tv2-btn is-mint";
    setIconLabel(dressBtn, "wardrobe", "꾸미기");
    dressBtn.setAttribute("aria-label", "드레스룸 꾸미기");
    dressBtn.addEventListener("click", () => openSheet("wardrobe"));
    const titleBtn = document.createElement("button");
    titleBtn.type = "button";
    titleBtn.className = "tv2-btn";
    titleBtn.textContent = `칭호 ${unlockedTitles.size}`;
    titleBtn.setAttribute("aria-label", `칭호 ${unlockedTitles.size}개`);
    titleBtn.addEventListener("click", () => { dressroomCat = "title"; openSheet("wardrobe"); });
    const renameBtn = document.createElement("button");
    renameBtn.type = "button";
    renameBtn.className = "tv2-btn";
    renameBtn.setAttribute("aria-expanded", String(shopRenameOpen));
    setIconLabel(renameBtn, "store", "이름 변경");
    renameBtn.setAttribute("aria-label", "가게 이름 바꾸기");
    renameBtn.addEventListener("click", () => { shopRenameOpen = !shopRenameOpen; shopRenameDraft = null; renderSheet(); });
    actions.append(dressBtn, titleBtn, renameBtn);

    info.append(names, stats, actions);
    card.append(stage, info);
    body.append(card);
    if (shopRenameOpen) body.append(shopRenameBox());
    body.append(holidayAlbumSection());
    startIdleChibi(pCvs, () => [state.avatar, { role: "boss", catBoss: false, dir: "down", pose: "idle", framing: "full" }], 92, 112);

    const pHead = document.createElement("h3");
    pHead.className = "tv2-section-title";
    pHead.textContent = `영구 특성 (포인트 ${m.perks.points}, 슬롯 ${state.perksEquipped.length}/${perkSlots(state)})`;
    const swapNote = mk("p", "tv2-pl-note", canSwapPerks(state) ? "지금 바꿀 수 있어요. 장착한 것만 효과가 있어요" : "오픈 준비 시간(09~10시)에 바꿀 수 있어요");
    const slots = document.createElement("div");
    slots.className = "tv2-slots";
    for (let i = 0; i < BALANCE.perkSlotsMax; i++) {
      const slot = document.createElement("div");
      const id = state.perksEquipped[i];
      const def = PERKS.find((p) => p.id === id);
      const locked = i >= perkSlots(state);
      slot.className = "tv2-slot" + (def ? " is-filled" : "") + (locked ? " is-locked" : "");
      slot.textContent = locked ? "잠긴 슬롯 (업적 '흑자 행진')" : def ? `${def.name} · ${def.desc}` : "빈 슬롯";
      slots.append(slot);
    }
    const pGrid = document.createElement("div");
    pGrid.className = "tv2-grid";
    for (const p of [...PERKS.filter((x) => x.build), ...PERKS.filter((x) => !x.build)]) {
      const owned = m.perks.unlocked.includes(p.id);
      if (p.hidden && !owned) continue;
      const equipped = state.perksEquipped.includes(p.id);
      const pCard = document.createElement("div");
      pCard.className = "tv2-item-card tv2-achv-card" + (equipped ? " is-done" : "");
      const head = document.createElement("div");
      head.className = "tv2-item-head";
      head.innerHTML = `<span></span><span></span>`;
      head.children[0].textContent = p.build ? `${p.name} (운영 방식)` : p.name;
      head.children[1].textContent = equipped ? "장착 중" : owned ? "해금" : "잠김";
      const desc = document.createElement("p");
      desc.textContent = p.desc;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tv2-btn" + (equipped ? "" : " is-mint");
      if (!owned) {
        btn.textContent = "포인트 1로 해금";
        btn.disabled = m.perks.points < 1;
        btn.addEventListener("click", () => { if (unlockPerk(state, p.id).ok) { persistLocalSave(state); renderHud(); renderAchvBadge(); renderSheet(); } });
      } else {
        btn.textContent = equipped ? "장착 해제" : "장착";
        // 영업 시작 때 운영비를 깎아 준 특성은 그날 마감 전엔 뺄 수 없다 (엔진이 거절한다 → 누르기 전에 미리 보여 준다)
        const appliedToday = equipped && state.dayPhase === "open" && Boolean(state.ledger?.openPaid && state.ledger.open?.costPerks?.includes(p.id));
        btn.disabled = appliedToday || !canSwapPerks(state) || (!equipped && state.perksEquipped.length >= perkSlots(state));
        if (appliedToday) { btn.textContent = "마감 뒤 해제"; btn.title = "오늘 운영비에 이미 적용된 특성이에요. 마감 뒤에 바꿀 수 있어요"; }
        btn.addEventListener("click", () => {
          const r = equipped ? unequipPerk(state, p.id) : equipPerk(state, p.id);
          if (r.ok) { persistLocalSave(state); renderHud(); renderSheet(); }
          else if (r.reason === "applied") spawnToast("오늘 운영비에 이미 적용된 특성이에요. 마감 뒤에 바꿀 수 있어요", "warn");
        });
      }
      pCard.append(head, desc, btn);
      pGrid.append(pCard);
    }
    body.append(pHead, swapNote, slots, pGrid);
  }

  // ── 전용 드레스룸 · 외형 + 칭호 ──
  function renderDressroomTab(title, body) {
    setIconLabel(title, "wardrobe", "꾸미기 드레스룸", 1);
    const DRESSROOM_CATS = [
      // 머리 → 발 순서 (12-11 사용자). 「무늬」 탭은 의상 무늬인지 얼굴 무늬인지 헷갈려서 뺐다(몸 무늬는 더 그리지 않음)
      { id: "head", label: "종족과 헤어" },
      { id: "hairColor", label: "머리색" },
      { id: "headset", label: "모자" },
      { id: "expression", label: "얼굴" },
      { id: "outfit", label: "의상" },
      { id: "accessory", label: "액세서리" },
      { id: "title", label: "칭호" },
    ];
    if (!DRESSROOM_CATS.some((c) => c.id === dressroomCat)) dressroomCat = "outfit";

    const curTitle = state.equippedTitle ? titleDef(state.equippedTitle) : null;
    const stage = document.createElement("div");
    stage.className = "tv2-dr-stage";
    const titleFloat = document.createElement("div");
    titleFloat.className = "tv2-dr-title-float";
    if (curTitle) {
      const tTag = document.createElement("span");
      tTag.className = `tv3-title-tag is-${curTitle.tier || "normal"}`;
      tTag.textContent = curTitle.name;
      titleFloat.append(tTag);
    }
    const cvsWrap = document.createElement("div");
    cvsWrap.className = "tv2-dr-canvas-wrap";
    const cvs = document.createElement("canvas");
    cvs.id = "tv2-wardrobe-preview";
    cvs.setAttribute("aria-hidden", "true");
    cvsWrap.append(cvs);

    const dirOrder = ["down", "right", "up", "left"];
    const dirLabels = { down: "정면", right: "우측", up: "뒷모습", left: "좌측" };
    const ctrls = document.createElement("div");
    ctrls.className = "tv2-dr-controls";
    const rotL = document.createElement("button");
    rotL.type = "button"; rotL.className = "tv2-mini-btn"; rotL.setAttribute("aria-label", "왼쪽으로 돌리기");
    rotL.append(iconEl("arrow_l", 1));
    rotL.addEventListener("click", () => {
      wardrobeDir = dirOrder[(dirOrder.indexOf(wardrobeDir) + 3) % dirOrder.length];
      renderSheet();
    });
    const dirTxt = mk("span", "tv2-tag", dirLabels[wardrobeDir] || "정면");
    const rotR = document.createElement("button");
    rotR.type = "button"; rotR.className = "tv2-mini-btn"; rotR.setAttribute("aria-label", "오른쪽으로 돌리기");
    rotR.append(iconEl("arrow_r", 1));
    rotR.addEventListener("click", () => {
      wardrobeDir = dirOrder[(dirOrder.indexOf(wardrobeDir) + 1) % dirOrder.length];
      renderSheet();
    });
    const randBtn = document.createElement("button");
    randBtn.type = "button";
    randBtn.className = "tv2-btn is-pink";
    setIconLabel(randBtn, "dice", "랜덤 코디");
    randBtn.addEventListener("click", () => {
      const pickUnlocked = (list) => {
        const okList = list.filter((x) => isCosmeticUnlocked(state, x));
        return list.indexOf(okList[Math.floor(Math.random() * okList.length)] || list[0]);
      };
      wardrobeCfg = {
        skin: Math.floor(Math.random() * AVATAR_WARDROBE.skins.length),
        hair: Math.floor(Math.random() * AVATAR_WARDROBE.hairs.length),
        hairColor: Math.floor(Math.random() * AVATAR_WARDROBE.hairColors.length),
        outfit: Math.max(0, pickUnlocked(AVATAR_WARDROBE.outfits)),
        headset: Math.max(0, pickUnlocked(AVATAR_WARDROBE.headsets)),
        accessory: Math.max(0, pickUnlocked(AVATAR_WARDROBE.accessories)),
        pattern: Math.random() < 0.55 ? (1 + Math.floor(Math.random() * (AVATAR_WARDROBE.patterns.length - 1))) : 0,
        expression: Math.floor(Math.random() * AVATAR_WARDROBE.expressions.length),
      };
      // 랜덤으로 고른 모자·악세사리와 같은 자리의 파츠는 벗긴다 (겹쳐 그려지지 않게)
      if (wardrobeCfg.headset) clearPartsInSlot(state, "head");
      clearPartsInSlot(state, ACCESSORY_PART_SLOT[wardrobeCfg.accessory] || null);
      state.avatar = encodeAvatarCode(wardrobeCfg);
      state.bossSkin = "custom";
      persistLocalSave(state); renderHud(); renderSheet();
    });
    ctrls.append(rotL, dirTxt, rotR, randBtn);
    stage.append(titleFloat, cvsWrap, ctrls);

    const previewDir = wardrobeDir;
    const species = AVATAR_WARDROBE.skins[wardrobeCfg.skin % AVATAR_WARDROBE.skins.length]?.species || "human";
    // 꾸미기 파츠는 「모자」(머리 파츠)·「악세사리」(나머지) 탭에 섞여 있다 (12-07 사용자 요청으로 별도 탭 통합)
    // 눌러 본 파츠는 다른 탭(헤어·머리색 등)으로 가도 유지한다 — 탭을 옮길 때마다 지우면 헤어를 바꾸는 순간
    // 미리보던 모자가 원래 모자로 되돌아갔다 (12-10 뮤즈 검수·사용자). 시트를 다시 열거나, 지금 종족이 못 쓰는 파츠면 지운다
    if (partPreviewId && !partsForSpecies(species, state).some((p) => p.id === partPreviewId)) partPreviewId = null;
    const previewHere = Boolean(partPreviewId) && partTab(partPreviewId) === dressroomCat;
    const previewParts = partPreviewId ? withPart(equippedParts(state), partPreviewId) : equippedParts(state);
    // 같은 자리는 하나만: 미리보기에서도 파츠와 겹치는 모자·악세사리는 벗긴 모습으로 보여 준다
    const previewCode = encodeAvatarCode(resolveWardrobeConflicts(wardrobeCfg, previewParts));
    body.append(stage);
    startIdleChibi(cvs, () => [previewCode, { role: "boss", catBoss: false, dir: previewDir, pose: "idle", framing: "full", cosmeticParts: previewParts }], 168, 196);

    const tabs = document.createElement("div");
    tabs.className = "tv2-dr-tabs";
    tabs.setAttribute("role", "group");
    tabs.setAttribute("aria-label", "꾸미기 종류");
    for (const c of DRESSROOM_CATS) {
      const ch = document.createElement("button");
      ch.type = "button";
      ch.className = "tv2-chip";
      ch.textContent = c.label;
      ch.setAttribute("aria-pressed", String(dressroomCat === c.id));
      ch.addEventListener("click", () => {
        const keepScroll = body.scrollTop;
        dressroomCat = c.id;
        renderSheet();
        body.scrollTop = keepScroll;
      });
      tabs.append(ch);
    }
    body.append(tabs);

    const commitWardrobe = () => {
      const prevSaved = normalizeAvatarCode(state.avatar, 0);
      const curAcc = AVATAR_WARDROBE.accessories[(wardrobeCfg.accessory || 0) % AVATAR_WARDROBE.accessories.length];
      const curHat = AVATAR_WARDROBE.headsets[(wardrobeCfg.headset || 0) % AVATAR_WARDROBE.headsets.length];
      const curOut = AVATAR_WARDROBE.outfits[(wardrobeCfg.outfit || 0) % AVATAR_WARDROBE.outfits.length];
      state.avatar = encodeAvatarCode({
        ...wardrobeCfg,
        accessory: isCosmeticUnlocked(state, curAcc) ? wardrobeCfg.accessory : prevSaved.accessory,
        headset: isCosmeticUnlocked(state, curHat) ? wardrobeCfg.headset : prevSaved.headset,
        outfit: isCosmeticUnlocked(state, curOut) ? wardrobeCfg.outfit : prevSaved.outfit,
      });
      state.bossSkin = "custom";
      const keepScroll = body.scrollTop;
      persistLocalSave(state); renderHud(); renderSheet();
      body.scrollTop = keepScroll;
    };

    const lockTextFor = (item) => {
      if (isCosmeticUnlocked(state, item)) return "";
      const achvDef = item?.unlockAchv ? getAchievement(item.unlockAchv) : null;
      return achvDef ? `업적 '${achvDef.title}'${pickJosa(achvDef.title, "을/를")} 달성하면 열려요. 지금은 미리보기만 돼요` : "아직 잠긴 꾸미기예요. 지금은 미리보기만 돼요";
    };

    const grid = document.createElement("div");
    grid.className = "tv2-dr-grid"
      + (dressroomCat === "title" ? " is-titles" : "")
      + (dressroomCat === "head" || dressroomCat === "outfit" || dressroomCat === "headset" || dressroomCat === "accessory" ? " is-previews" : "");

    const makeItem = ({ label, active, locked = false, lockReason = "", thumb, onClick }) => {
      const btn = document.createElement("button");
      btn.type = "button";
      // 잠긴 걸 눌러 보는 중이면 「장착」이 아니라 「미리보기」로 보인다 (뮤즈 QA5 하: 잠긴 악세사리가 장착된 것처럼 눌려 보임)
      const previewing = active && locked;
      btn.className = "tv2-dr-item" + (active && !locked ? " is-active" : "") + (previewing ? " is-preview" : "") + (locked ? " is-locked" : "");
      btn.title = lockReason ? `${label} — ${lockReason}` : label;
      btn.setAttribute("aria-pressed", String(active && !locked));
      btn.dataset.q = label;
      if (previewing) btn.append(mk("span", "tv2-dr-preview-tag", "미리보기"));
      const lbl = mk("span", "tv2-dr-label", label);
      btn.append(thumb, lbl);
      if (locked) {
        const lck = document.createElement("span");
        lck.className = "tv2-dr-lock";
        lck.append(iconEl("lock", 1));
        btn.append(lck);
      }
      btn.addEventListener("click", onClick);
      return btn;
    };

    const headSkin = AVATAR_WARDROBE.skins[(wardrobeCfg.skin || 0) % AVATAR_WARDROBE.skins.length];
    const curOutfit = AVATAR_WARDROBE.outfits[(wardrobeCfg.outfit || 0) % AVATAR_WARDROBE.outfits.length];
    let lockBannerMsg = "";

    // 꾸미기 파츠 칸 + 고른 파츠 장착 카드 (모자·의상·악세사리 탭 공용)
    const appendPartTiles = (tabParts, worn) => {
      for (const part of tabParts) {
        const owned = ownsPart(state, part.id);
        // 썸네일 = 그 파츠 하나만, 몸 없이 아이템 자체 (입은 모습은 위 큰 미리보기, 12-10 사용자). 등·꼬리 파츠는 뒷모습
        const thumb = document.createElement("span");
        thumb.className = "tv2-dr-thumb is-3d tv2-part-thumb";
        thumb.textContent = PART_SLOT_LABEL[part.slot] || "파츠";
        fillChibiThumb(thumb, encodeAvatarCode(wardrobeWithoutConflict(wardrobeCfg, part)), {
          role: "boss", catBoss: false, framing: thumbFraming(part.slot), w: 96, h: 112,
          dir: PART_BACK_SLOTS.has(part.slot) ? "up" : "down", cosmeticParts: [part.id], itemOnly: "parts",
        });
        const btn = makeItem({
          label: `${part.name}${part.species ? " (전용)" : ""}`,
          active: previewHere ? partPreviewId === part.id : worn.includes(part.id),
          locked: !owned,
          lockReason: owned ? "" : `${partPrice(part).toLocaleString("ko-KR")}G에 살 수 있어요`,
          thumb,
          onClick: () => {
            const keepScroll = body.scrollTop;
            partPreviewId = partPreviewId === part.id ? null : part.id;
            // 큰 미리보기도 파츠가 보이는 쪽으로 돌린다 (등·꼬리 = 뒷모습)
            if (partPreviewId) wardrobeDir = PART_BACK_SLOTS.has(part.slot) ? "up" : "down";
            renderSheet();
            body.scrollTop = keepScroll;
          },
        });
        if (!owned) btn.append(mk("span", "tv2-dr-price", `${partPrice(part).toLocaleString("ko-KR")}G`));
        grid.append(btn);
      }
      const sel = tabParts.find((p) => p.id === partPreviewId);
      const hidden = hiddenSpeciesPartCount(species, dressroomCat);
      if (sel || hidden) {
        const card = document.createElement("div");
        card.className = "tv2-item-card tv2-part-card";
        if (!sel) {
          const row = mk("div", "tv2-part-row");
          const tag = mk("span", "tv2-tag", `다른 종족 전용 +${hidden}`);
          tag.title = "종족을 바꾸면 그 종족 전용 파츠가 보여요";
          row.append(tag);
          card.append(row);
        } else {
          const owned = ownsPart(state, sel.id);
          const wearing = worn.includes(sel.id);
          const price = partPrice(sel);
          const head = mk("div", "tv2-item-head");
          head.append(mk("span", null, sel.name), mk("span", null, owned ? "보유" : `${price.toLocaleString("ko-KR")}G`));
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "tv2-btn " + (owned ? "is-mint" : "is-pink");
          btn.textContent = !owned ? `사서 장착 (${price.toLocaleString("ko-KR")}G)` : wearing ? "장착 해제" : "장착";
          if (!owned) { btn.disabled = state.gold < price; goldShort(btn, price); }
          btn.addEventListener("click", () => {
            const r = !owned ? buyCosmeticPart(state, sel.id, species) : wearing ? unequipCosmeticPart(state, sel.id) : equipCosmeticPart(state, sel.id, species);
            if (!r.ok) return;
            if (!owned) spawnToast(`${sel.name} 사서 바로 착용했어요`, "sparkle");
            partPreviewId = null;
            // 끼면 같은 자리의 모자·악세사리는 벗긴다 (저장까지 commitWardrobe 가 한다)
            if (!wearing) wardrobeCfg = wardrobeWithoutConflict(wardrobeCfg, sel);
            commitWardrobe();
          });
          card.append(head, mk("p", null, `${PART_SLOT_LABEL[sel.slot] || ""} · ${sel.speciesLabel || "공용"} · ${sel.desc}`), btn);
        }
        body.append(card);
      }
    };
    if (dressroomCat === "head") {
      for (const p of HEAD_PRESETS) {
        const thumb = document.createElement("span");
        thumb.className = "tv2-dr-thumb is-3d";
        const previewHex = encodeAvatarCode({ ...wardrobeCfg, skin: p.skin, hair: p.hair, headset: 0, accessory: 0 });
        fillChibiThumb(thumb, previewHex, { role: "boss", catBoss: false, framing: "bust", w: 96, h: 96 });
        const active = wardrobeCfg.skin === p.skin && (p.skin !== 0 || wardrobeCfg.hair === p.hair);
        grid.append(makeItem({
          label: p.label.replace(/^사람 \((.*)\)$/, "$1"),
          active,
          thumb,
          onClick: () => { wardrobeCfg.skin = p.skin; wardrobeCfg.hair = p.hair; commitWardrobe(); },
        }));
      }
    } else if (dressroomCat === "hairColor") {
      if (wardrobeCfg.skin !== 0) {
        body.append(mk("p", "tv2-pl-note", "사람 헤어에만 적용돼요"));
      }
      AVATAR_WARDROBE.hairColors.forEach((hc, idx) => {
        const thumb = document.createElement("span");
        thumb.className = "tv2-dr-thumb";
        thumb.style.background = hc.base;
        grid.append(makeItem({
          label: hc.name,
          active: wardrobeCfg.hairColor === idx,
          thumb,
          onClick: () => { wardrobeCfg.hairColor = idx; commitWardrobe(); },
        }));
      });
    } else if (dressroomCat === "outfit") {
      const worn = equippedParts(state);
      const tabParts = partsForSpecies(species, state).filter((p) => partTab(p) === "outfit");
      const wornHere = worn.filter((id) => partTab(id) === "outfit");
      AVATAR_WARDROBE.outfits.forEach((o, idx) => {
        const locked = !isCosmeticUnlocked(state, o);
        const lockReason = lockTextFor(o);
        const active = !previewHere && !wornHere.length && (wardrobeCfg.outfit || 0) === idx;
        if (active && locked) lockBannerMsg = `${o.name} — ${lockReason}`;
        const thumb = document.createElement("span");
        thumb.className = "tv2-dr-thumb is-3d";
        const previewHex = encodeAvatarCode({ ...wardrobeCfg, outfit: idx, headset: 0 });
        fillChibiThumb(thumb, previewHex, { role: "boss", catBoss: false, framing: "full", w: 96, h: 112, itemOnly: "outfit" });
        grid.append(makeItem({
          label: o.name,
          active,
          locked,
          lockReason,
          thumb,
          onClick: () => {
            partPreviewId = null;
            // 기본 의상을 고르면 그 위에 입던 몸 파츠(설빔·크리스마스 옷)는 벗는다
            if (!locked) for (const id of wornHere) unequipCosmeticPart(state, id);
            wardrobeCfg.outfit = idx;
            commitWardrobe();
          },
        }));
      });
      appendPartTiles(tabParts, worn);
    } else if (dressroomCat === "expression") {
      AVATAR_WARDROBE.expressions.forEach((e, idx) => {
        const thumb = document.createElement("span");
        thumb.className = "tv2-dr-thumb";
        const c = document.createElement("canvas");
        c.width = 46; c.height = 36;
        const ctx = c.getContext("2d");
        if (ctx) {
          ctx.fillStyle = headSkin?.base || "#f7ecee";
          ctx.fillRect(0, 0, 46, 36);
          ctx.save();
          ctx.translate(23, 18);
          ctx.scale(0.62, 0.5);
          ctx.translate(-128, -124);
          drawCuteFace(ctx, 256, 256, {
            lineColor: "#4a3a48",
            noseColor: "#ee9bb5",
            blushRgba: "242, 166, 179",
            blushAlpha: 0.62,
            style: "cute",
            expression: e.style || "cute",
          });
          ctx.restore();
        }
        thumb.append(c);
        grid.append(makeItem({
          label: e.name,
          active: (wardrobeCfg.expression || 0) === idx,
          thumb,
          onClick: () => { wardrobeCfg.expression = idx; commitWardrobe(); },
        }));
      });
    } else if (dressroomCat === "headset" || dressroomCat === "accessory") {
      // 모자·악세사리 + 같은 자리 꾸미기 파츠(골드로 구매). 같은 자리는 하나만 낀다.
      const isHat = dressroomCat === "headset";
      const key = isHat ? "headset" : "accessory";
      const baseItems = isHat ? AVATAR_WARDROBE.headsets : AVATAR_WARDROBE.accessories;
      const worn = equippedParts(state);
      const tabParts = partsForSpecies(species, state).filter((p) => partTab(p) === dressroomCat);
      const wornHere = worn.filter((id) => partTab(id) === dressroomCat);
      const baseSlotOf = (idx) => (isHat ? (idx ? "head" : null) : ACCESSORY_PART_SLOT[idx] || null);
      baseItems.forEach((h, idx) => {
        const locked = !isCosmeticUnlocked(state, h);
        const lockReason = lockTextFor(h);
        const current = (wardrobeCfg[key] || 0) === idx;
        // 「해제」는 이 탭에 낀 게 하나도 없을 때만 눌린 상태
        const active = !previewHere && current && (idx !== 0 || !wornHere.length);
        if (current && locked) lockBannerMsg = `${h.name} — ${lockReason}`;
        const thumb = document.createElement("span");
        const isNone = isHat ? !h.kind : !h.id;
        // 모자·악세사리도 의상·파츠처럼 그것 하나만 걸친 3D 썸네일 (예전엔 아이콘이었다 · 사용자 피드백 12-07)
        // 그리기 전(나눠 그리기 대기)엔 아이콘이 보이다가 3D 그림으로 바뀐다
        thumb.className = isNone ? "tv2-dr-thumb" : "tv2-dr-thumb is-3d";
        thumb.append(iconEl(isNone ? "none_slot" : isHat ? (HEADSET_ICONS[h.kind] || "hat_beret") : (ACCESSORY_ICONS[h.id] || "sparkle"), 1.1));
        if (!isNone) {
          fillChibiThumb(thumb, encodeAvatarCode({ ...wardrobeCfg, headset: isHat ? idx : 0, accessory: isHat ? 0 : idx }),
            { role: "boss", catBoss: false, framing: isHat ? "full" : thumbFraming(baseSlotOf(idx), idx), w: 96, h: 112, dir: PART_BACK_SLOTS.has(baseSlotOf(idx)) ? "up" : "down", cosmeticParts: [], itemOnly: isHat ? "hat" : "acc" });
        }
        grid.append(makeItem({
          label: isNone ? "해제" : h.name,
          active,
          locked,
          lockReason,
          thumb,
          onClick: () => {
            partPreviewId = null;
            if (!locked) {
              // 「해제」는 이 탭의 파츠까지 모두 벗기고, 모자·악세사리는 같은 자리 파츠만 벗긴다
              if (isNone) for (const id of wornHere) unequipCosmeticPart(state, id);
              else clearPartsInSlot(state, baseSlotOf(idx));
            }
            wardrobeCfg[key] = idx;
            commitWardrobe();
          },
        }));
      });
      appendPartTiles(tabParts, worn);
    } else if (dressroomCat === "title") {
      const tierNames = { normal: "일반", rare: "희귀", legendary: "전설" };
      const unlockedTitles = new Set(state.meta?.unlocks?.titles || []);
      const allTitles = [...TITLES];
      for (const extraId of unlockedTitles) {
        if (!allTitles.some((x) => x.id === extraId)) {
          allTitles.push({ id: extraId, name: extraId, tier: "normal", desc: "특별 해금 칭호" });
        }
      }
      const noneBtn = document.createElement("button");
      noneBtn.type = "button";
      noneBtn.className = "tv2-title-chip" + (!state.equippedTitle ? " is-active" : "");
      const noneTag = document.createElement("em");
      noneTag.className = "tv3-title-tag is-normal";
      noneTag.textContent = "해제";
      noneBtn.append(noneTag, mk("strong", null, "칭호 해제"), mk("small", null, !state.equippedTitle ? "적용 중" : "해제하기"));
      noneBtn.addEventListener("click", () => {
        const keepScroll = body.scrollTop;
        equipTitle(state, "");
        persistLocalSave(state); renderHud(); renderSheet();
        body.scrollTop = keepScroll;
      });
      grid.append(noneBtn);

      // 등급별로 모아 보여 준다: 일반 → 희귀 → 전설 (같은 등급 안에서는 원래 순서) — 12-13 사용자
      const TIER_ORDER = { normal: 0, rare: 1, legendary: 2 };
      allTitles.sort((x, y) => (TIER_ORDER[x.tier] ?? 0) - (TIER_ORDER[y.tier] ?? 0));
      for (const td of allTitles) {
        const owned = unlockedTitles.has(td.id);
        const equipped = state.equippedTitle === td.id;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "tv2-title-chip" + (equipped ? " is-active" : "") + (!owned ? " is-locked" : "");
        btn.disabled = !owned;
        btn.title = td.desc || td.name;
        btn.dataset.q = td.name;
        if (!td.hidden || owned) btn.dataset.tags = td.desc || "";
        const tag = document.createElement("em");
        tag.className = `tv3-title-tag is-${td.tier}`;
        tag.textContent = tierNames[td.tier] || "일반";
        const label = mk("strong", null, td.name);
        const ladder = !owned ? titleLadderProgress(state, td.id) : null;
        const lockTxt = ladder && !td.hidden ? `${ladder.cur.toLocaleString("ko-KR")}/${ladder.goal.toLocaleString("ko-KR")}` : "잠김";
        const stTxt = mk("small", null, equipped ? "장착 중" : owned ? "장착하기" : lockTxt);
        btn.append(tag, label, stTxt);
        // 획득 조건은 칭호마다 한 줄씩 똑같이 (숨은 전설만 「???」). 이미 가진 칭호도 어떻게 받았는지 보인다
        btn.append(mk("span", "tv2-title-cond", titleCondition(td.id, { owned })));
        if (owned) {
          btn.addEventListener("click", () => {
            const keepScroll = body.scrollTop;
            equipTitle(state, equipped ? "" : td.id);
            persistLocalSave(state); renderHud(); renderSheet();
            body.scrollTop = keepScroll;
          });
        }
        grid.append(btn);
      }
    }

    if (partPreviewId && !previewHere) {
      // 다른 탭에서 눌러 본 파츠를 입혀 보는 중 — 장착·구매한 것으로 착각하지 않게 한 줄
      const p = partsForSpecies(species, state).find((x) => x.id === partPreviewId);
      const where = p && (DRESSROOM_CATS.find((c) => c.id === partTab(p))?.label || "모자");
      if (p) body.append(mk("p", "tv2-pl-note", `${p.name} 미리보기 중이에요. ${ownsPart(state, p.id) ? "장착은" : "구매는"} ${where} 탭에서 해요`));
    }
    if (lockBannerMsg) {
      const lockNote = document.createElement("div");
      lockNote.className = "tv2-wardrobe-lock";
      lockNote.append(iconEl("lock", 1), mk("span", null, lockBannerMsg));
      body.append(lockNote);
    }
    body.append(grid);

    // 꾸미기 검색: 지금 칸은 제자리에서 거르고, 다른 칸에 걸린 개수는 칩으로 (누르면 그 칸으로)
    const dressPool = () => {
      const out = [];
      const add = (cat, name, tags = "") => { if (name) out.push({ cat, name, tags }); };
      for (const p of HEAD_PRESETS) add("head", p.label.replace(/^사람 \((.*)\)$/, "$1"));
      for (const hc of AVATAR_WARDROBE.hairColors) add("hairColor", hc.name);
      for (const o of AVATAR_WARDROBE.outfits) add("outfit", o.name);
      for (const ex of AVATAR_WARDROBE.expressions) add("expression", ex.name);
      for (const h of AVATAR_WARDROBE.headsets) if (h.kind) add("headset", h.name);
      for (const a of AVATAR_WARDROBE.accessories) if (a.id) add("accessory", a.name);
      for (const part of partsForSpecies(species, state)) add(partTab(part), part.name, PART_SLOT_LABEL[part.slot] || "");
      const owned = new Set(state.meta?.unlocks?.titles || []);
      for (const td of TITLES) add("title", td.name, !td.hidden || owned.has(td.id) ? titleCondition(td.id, { owned: true }) : "");
      return out;
    };
    let dressPoolCache = null;
    const dressHits = mk("div", "tv2-search-hits");
    dressHits.setAttribute("role", "group");
    dressHits.setAttribute("aria-label", "다른 칸 검색 결과");
    const dressEmpty = mk("p", "tv2-search-empty", "");
    const filterDress = () => {
      const q = itemQuery.dress;
      let here = 0;
      for (const el of grid.children) {
        const hit = !q || (el.dataset.q && searchScore(q, el.dataset.q, [el.dataset.tags || ""]) > 0);
        el.hidden = !hit;
        if (hit && q) here++;
      }
      dressHits.replaceChildren();
      if (q) {
        dressPoolCache ||= dressPool();
        const counts = new Map();
        for (const it of dressPoolCache) {
          if (!searchScore(q, it.name, [it.tags])) continue;
          counts.set(it.cat, (counts.get(it.cat) || 0) + 1);
        }
        for (const c of DRESSROOM_CATS) {
          const n = counts.get(c.id);
          const cur = c.id === dressroomCat;
          if (!n && !cur) continue;
          const chip = document.createElement("button");
          chip.type = "button";
          chip.className = "tv2-chip";
          chip.textContent = `${c.label} ${n || 0}`;
          chip.setAttribute("aria-pressed", String(cur));
          chip.setAttribute("aria-label", cur ? `지금 칸 ${c.label}에서 ${n || 0}개` : `${c.label}에서 ${n}개 찾았어요. 누르면 그 칸으로 가요`);
          if (!cur) chip.addEventListener("click", () => { dressroomCat = c.id; renderSheet(); });
          dressHits.append(chip);
        }
      }
      dressHits.hidden = !dressHits.childElementCount;
      dressEmpty.hidden = !q || here > 0;
      dressEmpty.textContent = dressHits.childElementCount > 1 ? "이 칸엔 없어요. 위 칸을 눌러 보세요" : `「${q}」에 맞는 꾸미기가 없어요`;
    };
    itemSearchBox("dress", filterDress, "꾸미기 이름, 초성(ㅂㄴ)", tabs);
    tabs.after(dressHits);
    grid.before(dressEmpty);
    filterDress();
  }

  // ── 업적 도감 ──
  /** 업적 보상 → 아이콘 (글 대신 그림, 사용자 12-08 「긴 설명 시각화」). 자세한 글은 길게 누르기 */
  const REWARD_ICON = { perk: "star", slot: "star", perkUnlock: "star", furniture: "build", regular: "heart", bestFriendRegular: "heart", buff: "fire", recipe: "bowl", cosmetic: "wardrobe", title: "crown" };
  function rewardIcons(reward) {
    if (!reward) return [];
    const ids = [REWARD_ICON[reward.type], reward.also && REWARD_ICON[reward.also.type], reward.cosmetic && "wardrobe"].filter(Boolean);
    return [...new Set(ids)].slice(0, 2);
  }
  function renderAchievementsTab(title, body) {
    const sum = achievementSummary(state);
    title.textContent = `업적 도감 (${sum.done}/${sum.total})`;
    const m = state.meta;

    const perkBanner = document.createElement("div");
    perkBanner.className = "tv2-achv-perk-banner";
    const pts = m.perks?.points || 0;
    const bannerTxt = mk("span", null, `특성 슬롯 ${state.perksEquipped.length}/${perkSlots(state)}${pts > 0 ? ` · 남은 포인트 ${pts}` : ""}`);
    bannerTxt.title = "영구 특성은 왼쪽 위 사장님 프로필에서 바꿀 수 있어요";
    const goProf = document.createElement("button");
    goProf.type = "button";
    goProf.className = "tv2-btn is-mint";
    goProf.textContent = "프로필 열기";
    goProf.addEventListener("click", () => openSheet("profile"));
    perkBanner.append(bannerTxt, goProf);

    // 분류 칩: 달성/전체 개수
    const progs = new Map(ACHIEVEMENTS.map((d) => [d.id, achievementProgress(state, d)]));
    const chips = document.createElement("div");
    chips.className = "tv2-chips tv2-achv-filter";
    for (const [id, label] of [["all", "전체"], ["milestone", "마일스톤"], ["challenge", "챌린지"], ["hidden", "히든"]]) {
      const list = ACHIEVEMENTS.filter((d) => id === "all" || d.cat === id);
      const c = document.createElement("button");
      c.type = "button";
      c.className = "tv2-chip";
      c.append(mk("span", null, label), mk("small", "tv2-cat-count", `${list.filter((d) => progs.get(d.id).done).length}/${list.length}`));
      c.setAttribute("aria-pressed", String(achvFilter === id));
      c.addEventListener("click", () => { achvFilter = id; renderSheet(); });
      chips.append(c);
    }
    const legend = mk("p", "tv2-achv-legend", "가까운 목표부터 · 길게 누르면 조건과 보상");
    const aGrid = document.createElement("div");
    aGrid.className = "tv2-achv-grid";
    const catLabel = { milestone: "마일스톤", challenge: "챌린지", hidden: "히든" };
    // 가까운 목표 먼저: 진행 중(높은 % 순) → 아직 0 → 숨은 업적 → 달성
    const rank = (d) => {
      const p = progs.get(d.id);
      if (p.done) return 3;
      if (d.cat === "hidden") return 2;
      return p.cur > 0 ? -p.cur / p.goal : 1;
    };
    const defs = ACHIEVEMENTS.filter((d) => achvFilter === "all" || d.cat === achvFilter).sort((a, b) => rank(a) - rank(b));
    for (const def of defs) {
      const prog = progs.get(def.id);
      const secret = def.cat === "hidden" && !prog.done;
      const card = document.createElement("div");
      // 빛나며 풀리는 업적 배지 (Lucian UX/UI Prompt #386 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#386)
      // 이번에 새로 달성한 업적은 업적 화면에서 처음 볼 때 한 번만 빛이 지나간다. 흔들림·불꽃·뒤집기는 넣지 않는다
      // 시트가 곧바로 다시 그려져도 빛이 처음부터 다시 돌지 않게, 처음 보인 시각부터 이어서 그린다
      let fresh = false;
      if (prog.done && achvFresh.has(def.id)) {
        const nowMs = performance.now();
        const shown = achvFresh.get(def.id) ?? nowMs;
        if (nowMs - shown < 650) {
          achvFresh.set(def.id, shown);
          fresh = true;
        } else achvFresh.delete(def.id);
      }
      card.className = "tv2-achv-card tv2-achv-tile is-" + def.cat + (prog.done ? " is-done" : "") + (secret ? " is-hidden" : "") + (fresh ? " is-fresh" : "");
      if (fresh) card.style.setProperty("--shine-delay", `${Math.round(250 - (performance.now() - achvFresh.get(def.id)))}ms`);
      const pct = prog.done ? 100 : Math.round((prog.cur / prog.goal) * 100);
      const name = secret ? "???" : def.title;
      const cond = secret ? `힌트: ${def.hint || "조건을 찾아보세요"}` : def.desc;
      const reward = secret ? "???" : rewardLabel(def.reward);
      const when = prog.done ? `${m.achv.done[def.id]}일차 달성` : def.progress ? `${prog.cur.toLocaleString("ko-KR")} / ${prog.goal.toLocaleString("ko-KR")}` : "정산 때 판정";
      card.title = `${name} (${catLabel[def.cat]})\n${cond}\n보상: ${reward}`;
      card.setAttribute("role", "img");
      card.setAttribute("aria-label", `${name}, ${catLabel[def.cat]}, ${when}. ${cond}. 보상: ${reward}`);
      // 진행 고리 + 가운데 보상 아이콘
      const ring = mk("span", "tv2-achv-ring");
      ring.style.setProperty("--p", `${pct}%`);
      const core = mk("span", "tv2-achv-core");
      if (secret) core.append(mk("b", null, "?"));
      else for (const ic of rewardIcons(def.reward)) core.append(iconEl(ic, 1));
      ring.append(core);
      if (prog.done) ring.append(mk("i", "tv2-achv-check", "✓"));
      const shortWhen = prog.done ? `${m.achv.done[def.id]}일차` : def.progress ? (prog.goal >= 1000 ? `${pct}%` : `${prog.cur}/${prog.goal}`) : "정산 판정";
      card.append(ring, mk("strong", "tv2-achv-name", name), mk("small", "tv2-achv-when", shortWhen));
      if (prog.done) {
        const hasTitle = def.reward?.type === "title" || def.reward?.also?.type === "title";
        const hasCosmetic = def.reward?.type === "cosmetic" || def.reward?.also?.type === "cosmetic";
        if (hasCosmetic || hasTitle) {
          const goBtn = document.createElement("button");
          goBtn.type = "button";
          goBtn.className = "tv2-btn is-mint";
          goBtn.textContent = hasCosmetic ? "착용" : "장착";
          goBtn.setAttribute("aria-label", hasCosmetic ? "드레스룸에서 착용" : "드레스룸에서 칭호 장착");
          goBtn.addEventListener("click", () => {
            dressroomCat = hasCosmetic ? "accessory" : "title";
            openSheet("wardrobe");
          });
          card.append(goBtn);
          card.removeAttribute("role");
        }
      }
      aGrid.append(card);
    }
    body.append(perkBanner, chips, legend, aGrid);
  }

  const HEART_REACTIONS = [
    "\"아직 좀 낯선데 여기 아늑하네요\"",
    "\"요즘 여기만 오게 돼요 ㅎㅎ\"",
    "\"사장님 보니까 기분 좋아지네요\"",
    "\"여기 완전 제 아지트예요. 매일 올래요\"",
    "\"사장님 최고! 평생 여기 단골할게요\"",
  ];

  /** 단골 연재 스토리: 오늘의 장면이 있으면 대화창 본문을 장면 대사 + 선택지 2개로 바꾼다 */
  function renderDlgStory(c) {
    const textEl = document.getElementById("tv2-dlg-text");
    let box = document.getElementById("tv2-dlg-story");
    if (!box) {
      box = mk("div", "tv2-dlg-story");
      box.id = "tv2-dlg-story";
      textEl.after(box);
    }
    const sc = storyScene(state, c.townId);
    box.hidden = !sc;
    box.replaceChildren();
    const sp = specialRegular(state, c.townId);
    document.getElementById("tv2-dialogue")?.classList.toggle("is-special", Boolean(sp));
    if (sp) document.getElementById("tv2-dlg-role").textContent = `특별 단골 「${sp.title}」`;
    if (!sc) return;
    textEl.textContent = `"${sc.text}"`;
    box.append(mk("small", "tv2-dlg-story-tag", `${sc.title} · ${sc.index + 1}/${sc.total}`));
    sc.choices.forEach((label, i) => {
      box.append(mkBtn(label, i === 0 ? "is-mint" : "", () => {
        const res = advanceStory(state, i);
        if (!res.ok) return;
        playChime("tap");
        npcReply.set(c, `"${res.reply}"`);
        flushEvents(); persistLocalSave(state); lastOccasionKey = ""; renderHud();
        if (res.ending) {
          const e = res.ending;
          closeDialogue();
          showNotice(`${e.storyTitle} · ${e.title}`, [e.text, `인기도 +${e.hearts} · ${c.name}님이 특별 단골이 됐어요.${e.kind === "stay" ? " 앞으로 더 자주 찾아와요." : ""}${e.giftName ? ` 선물 「${e.giftName}」은 가게 → 가구에서 무료로 놓을 수 있어요.` : ""}`], [{ label: "확인", cls: "is-mint" }]);
          playChime("fanfare");
        } else showNpcDialogue(c);
      }));
    });
  }

  function showNpcDialogue(c) {
    if (activeTab) closeSheet();
    activeNpc = c;
    const panel = document.getElementById("tv2-dialogue");
    if (!panel || !c) return;
    const f = state.friendships[c.townId] || { hearts: 1, talkedDay: 0, giftedDay: 0 };
    const season = SEASONS[state.seasonIndex % SEASONS.length];
    const dlgPortrait = () => paintChibi(document.getElementById("tv2-dlg-portrait"), c.avatar, { role: "customer", dir: "down", pose: "idle", framing: "bust" }, 84, 84);
    document.getElementById("tv2-dlg-name").textContent = c.name;
    const pDef = CUSTOMER_PERSONAS[c.persona];
    const mg = mainGameOf(state, c.townId); // 축 12: 단골 주력 게임 별명
    document.getElementById("tv2-dlg-role").textContent = [c.role, pDef?.label, mg?.title].filter(Boolean).join(" · ");
    lastWhyKey = "";
    renderDlgWhy(c);
    const heartsEl = document.getElementById("tv2-dlg-hearts");
    heartsEl.replaceChildren(...Array.from({ length: 5 }, (_, i) => iconEl(i < f.hearts ? "heart" : "heart_empty", 1)));
    heartsEl.setAttribute("aria-label", `친밀도 ${Math.min(5, f.hearts)}/5, 눌러서 손님 반응 보기`);
    document.getElementById("tv2-dlg-text").textContent = npcReply.get(c) || `"${chatterLine(state, c).text}"`; // 축 14-3: 가게·날씨·시간대·같이 온 단골에 반응하는 대사
    renderDlgStory(c);
    const talkBtn = document.getElementById("tv2-dlg-talk");
    if (talkBtn) {
      const talkedToday = f.talkedDay >= state.day;
      talkBtn.disabled = talkedToday;
      // 버튼 글자는 고정 (상태·수치는 aria-label 로, 글자 길이로 버튼 크기가 바뀌지 않게)
      setIconLabel(talkBtn, "chat", "수다 떨기");
      talkBtn.setAttribute("aria-label", talkedToday ? "오늘은 이미 수다를 떨었어요" : "수다 떨기, 친밀도 +1");
    }
    const giftBtn = document.getElementById("tv2-dlg-gift");
    giftBtn.disabled = f.giftedDay >= state.day || state.gold < 25;
    setIconLabel(giftBtn, "gift", "간식 선물");
    giftBtn.setAttribute("aria-label", f.giftedDay >= state.day ? "오늘은 이미 선물했어요" : "간식 선물, 25 G");
    delete giftBtn.dataset.reason;
    giftBtn.removeAttribute("title");
    if (f.giftedDay < state.day) goldShort(giftBtn, 25);
    panel.hidden = false;
    dlgPortrait(); // 패널이 보인 뒤 실제 CSS 크기로 그린다
    syncBackdrop();
  }

  function requestDaySettlement() {
    if (ledgerOpen || noticeOpen || state.closure || state.dayPhase === "prep") return;
    if (state.dayPhase === "closing") {
      showLedgerModal();
      return;
    }
    showNotice("영업을 종료할까요?", [
      "남은 손님은 쓴 시간만큼 계산하고 나가요. 고정비는 하루치가 그대로 나가요.",
    ], [
      { label: "계속 영업", onClick: () => document.getElementById("tv2-open-shop-btn")?.focus() },
      { label: "영업 종료", cls: "is-mint", onClick: showLedgerModal },
    ]);
    document.querySelector("#tv2-notice-actions button")?.focus();
  }

  function promoReady() {
    if (PLAYABLES) return ADS_ENABLED; // 유튜브 버전: 유튜브 보상형 광고 (tycoon-ads.mjs requestRewardedAd)
    return ADS_ENABLED && promoOpen(Date.now(), location.hostname);
  }

  // 홍보 영상 횟수 알리기 (누가 봤는지는 보내지 않는다). 실패해도 게임에는 영향 없음
  function sendPromoEvent(promoId, kind) {
    if (PLAYABLES) return;
    try {
      fetch("/api/promo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ promoId, kind }), keepalive: true, credentials: "same-origin" }).catch(() => {});
    } catch { /* 무시 */ }
  }

  // 서로 게임 홍보 영상 (tycoon-promo.mjs). 끝까지 보면 혜택 받기 버튼이 열린다
  function showPromoVideoModal({ reward, complete, cancel }) {
    const root = document.getElementById("tycoon-v2-root");
    const ads = ensureAdState(state);
    const promo = pickPromo((ads.log || []).filter((e) => e.ok).length);
    const src = promoEmbedUrl(promo, location.origin);
    if (!root || !src) { cancel?.(); return; }
    document.getElementById("tv2-ad-modal")?.remove();
    const wrap = document.createElement("div");
    wrap.id = "tv2-ad-modal";
    wrap.className = "tv2-ad-backdrop";
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    wrap.setAttribute("aria-label", "다른 게임 구경하기");

    const card = document.createElement("div");
    card.className = "tv2-card tv2-ad-card";
    const head = document.createElement("div");
    head.className = "tv2-ad-head";
    head.append(iconEl(reward.icon || "gift", 1), mk("strong", null, "다른 게임 구경하기"));
    const titleEl = mk("p", "tv2-ad-name", `${promo.name} 영상이에요. 끝까지 보면 「${reward.name}」 혜택을 받아요`);
    const frameBox = document.createElement("div");
    frameBox.className = "tv2-promo-frame";
    const frame = document.createElement("iframe");
    frame.title = `${promo.name} 홍보 영상`;
    frame.allow = "autoplay; encrypted-media; picture-in-picture";
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.src = src;
    // 영상을 눌러도 유튜브로 넘어가지 않게 덮개를 씌운다 (조작은 아래 소리 버튼만)
    const shield = document.createElement("div");
    shield.className = "tv2-promo-shield";
    shield.setAttribute("aria-hidden", "true");
    frameBox.append(frame, shield);
    // 브라우저가 자동재생을 막았으면 영상을 눌러 그 자리에서 재생한다 (유튜브로 넘어가지 않는다)
    shield.addEventListener("click", () => send("playVideo"));
    const bar = document.createElement("div");
    bar.className = "tv2-ad-progress";
    const fill = document.createElement("i");
    bar.append(fill);
    const status = mk("p", "tv2-ad-status", "영상을 불러오는 중이에요");
    const row = document.createElement("div");
    row.className = "tv2-row";
    // 12-15 사용자 「닫기, 소리 켜기 굳이 필요함?」: 소리 없이 틀고, 닫기는 오른쪽 위 ✕와 바깥 누르기로
    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "tv2-mini-btn tv2-ad-close";
    cancelBtn.setAttribute("aria-label", "닫기");
    cancelBtn.textContent = "×";
    head.append(cancelBtn);
    const claimBtn = mkBtn("혜택 받기", "tv2-cta", () => {}, true);
    if (promo.link) {
      const go = mkBtn("게임 보러 가기", "", () => {
        sendPromoEvent(promo.id, "click");
        window.open(promo.link, "_blank", "noopener,noreferrer");
      });
      row.append(go);
    }
    row.append(claimBtn);
    // 12-15 사용자 「아래 문구 빼고 윗줄이랑 영상만」: 진행 막대, 상태 글, 유튜브 안내는 화면에 넣지 않는다 (다 보면 혜택 받기 버튼이 열린다)
    card.append(head, titleEl, frameBox, row);
    wrap.append(card);
    root.append(wrap);

    const tracker = createWatchTracker();
    let done = false;
    let ready = false;
    let played = false;
    const started = Date.now();
    const onMsg = (e) => {
      if (e.source !== frame.contentWindow) return;
      const info = readPlayerMessage(e.origin, e.data);
      if (!info) return;
      tracker.feed(info);
      if (info.state === 1 && !played) { played = true; sendPromoEvent(promo.id, "play"); }
    };
    window.addEventListener("message", onMsg);
    // 플레이어에게 「상태를 보내 달라」고 알린다 (유튜브 스크립트 없이 쓰는 방법)
    const send = (func) => {
      try { frame.contentWindow?.postMessage(playerCommand(func), PROMO_EMBED_ORIGIN); } catch { /* 무시 */ }
    };
    const listen = () => {
      try { frame.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: "tv2-promo", channel: "widget" }), PROMO_EMBED_ORIGIN); } catch { /* 무시 */ }
    };
    frame.addEventListener("load", listen);
    const onKey = (e) => {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeCancel(); }
    };
    document.addEventListener("keydown", onKey, true);
    const cleanup = () => {
      clearInterval(timer);
      window.removeEventListener("message", onMsg);
      document.removeEventListener("keydown", onKey, true);
      wrap.remove();
    };
    const closeCancel = () => {
      if (done) return;
      done = true;
      cleanup();
      cancel?.();
    };
    const timer = setInterval(() => {
      if (!tracker.seen) {
        listen();
        if (Date.now() - started > 10_000) {
          status.textContent = "영상을 불러오지 못했어요. 잠시 뒤 다시 해 보세요";
        }
        return;
      }
      fill.style.width = `${Math.round(tracker.progress() * 100)}%`;
      if (ready) return;
      if (tracker.done()) {
        ready = true;
        fill.style.width = "100%";
        sendPromoEvent(promo.id, "complete");
        status.textContent = "다 봤어요. 아래 버튼을 누르면 혜택을 받아요";
        claimBtn.disabled = false;
        claimBtn.focus({ preventScroll: true });
      } else {
        // 브라우저가 자동재생을 멈춰 두면 다시 재생을 부탁한다
        if (tracker.state !== 1 && tracker.state !== 0 && tracker.state !== 3) send("playVideo");
        status.textContent = tracker.state === 1 ? "끝까지 보면 혜택을 받아요" : "영상을 불러오는 중이에요";
      }
    }, 500);
    cancelBtn.addEventListener("click", closeCancel);
    wrap.addEventListener("click", (e) => { if (e.target === wrap) closeCancel(); });
    claimBtn.addEventListener("click", () => {
      if (done || !ready) return;
      done = true;
      cleanup();
      complete?.();
    });
    cancelBtn.focus({ preventScroll: true });
  }

  function triggerRewardedAd(rewardId, ctx = {}) {
    const now = Date.now();
    const chk = canWatchAd(state, rewardId, now, ctx);
    if (!chk.ok) {
      const msg = chk.reason === "daily_limit"
        ? `오늘 영상 혜택은 다 받았어요. 하루 ${AD_LIMITS.maxPerDay}번까지예요`
        : chk.reason === "reward_limit"
          ? "이 혜택은 오늘 최대 횟수를 이미 받았어요"
          : chk.reason === "cooldown"
            ? `다음 영상까지 ${Math.max(1, Math.ceil((chk.remainMs || 0) / 1000))}초 남았어요`
            : "지금은 이 혜택을 받을 수 없어요";
      spawnToast(msg, "warn");
      return;
    }
    requestRewardedAd({
      rewardId,
      onShowMock: showPromoVideoModal,
      onComplete: () => {
        const res = applyAdReward(state, rewardId, Date.now(), { force: true, ctx });
        if (res.ok) {
          persistLocalSave(state);
          renderHud();
          if (ledgerOpen) renderLedgerBody();
          if (activeTab) renderSheet();
          spawnToast(res.detail, chk.def?.icon || "gift");
        } else {
          spawnToast("지금은 이 혜택을 받을 수 없어요", "warn");
        }
      },
      onFail: (reason) => {
        recordAdEvent(state, { id: rewardId, ok: false, reason });
        persistLocalSave(state);
        spawnToast(
          reason === "cancelled"
            ? "영상을 끝까지 보지 않아서 혜택은 없어요"
            : "영상을 불러오지 못했어요. 잠시 뒤 다시 해 보세요",
          "warn",
        );
      },
    });
  }

  function renderAdsSheet(title, body) {
    setIconLabel(title, "gift", "영상 보고 혜택", 1);
    const ads = ensureAdState(state);
    const sameDay = ads.day === state.day;
    const todayUsed = sameDay ? ads.todayCount : 0;
    const cdMs = getRemainingCooldownMs(state, Date.now());
    const cdSec = Math.ceil(cdMs / 1000);
    const statusText = cdMs > 0
      ? `오늘 ${todayUsed}/${AD_LIMITS.maxPerDay}번 봤어요. 다음 영상까지 ${Math.floor(cdSec / 60)}분 ${cdSec % 60}초`
      : `오늘 ${todayUsed}/${AD_LIMITS.maxPerDay}번 봤어요. 5분마다 골라 볼 수 있어요`;
    body.append(mk("p", "tv2-pl-note", `${statusText}. 혜택은 정산서에서 볼 수 있어요`));

    const grid = document.createElement("div");
    grid.className = "tv2-grid";
    for (const r of AD_REWARDS) {
      if (r.ledgerOnly) continue;
      const used = sameDay ? (ads.byIdToday?.[r.id] || 0) : 0;
      const chk = canWatchAd(state, r.id, Date.now());
      const card = document.createElement("div");
      card.className = "tv2-item-card";
      const head = document.createElement("div");
      head.className = "tv2-item-head";
      const nameWrap = document.createElement("span");
      setIconLabel(nameWrap, r.icon || "gift", r.name);
      head.append(nameWrap, mk("span", null, `오늘 ${used}/${r.maxPerDay}회`));
      card.append(head, mk("p", null, r.desc));
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tv2-btn" + (chk.ok ? " is-mint" : "");
      btn.disabled = !chk.ok;
      btn.textContent = chk.ok
        ? "영상 보고 혜택 받기"
        : chk.reason === "daily_limit"
          ? `일일 한도 도달 (${AD_LIMITS.maxPerDay}회)`
          : chk.reason === "reward_limit"
            ? "오늘 수령 완료"
            : `대기 중 (${Math.max(1, Math.ceil((chk.remainMs || 0) / 1000))}초)`;
      btn.addEventListener("click", () => triggerRewardedAd(r.id));
      card.append(btn);
      grid.append(card);
    }
    body.append(grid);
  }

  function renderLedgerBody() {
    const early = state.minutes < dayEndMinutes(state);
    const sum = computeDaySummary(state);
    document.getElementById("tv2-ledger-sub").textContent =
      `${sum.season.name} ${sum.day}일차 ${early ? "조기 마감" : "영업 마감"}. 손님 ${sum.guests}명, 평점 ${sum.reputation}`;
    const box = document.getElementById("tv2-ledger-grid");
    box.replaceChildren();

    const el = (tag, cls, text) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      if (text != null) e.textContent = text;
      return e;
    };
    const maxItem = Math.max(1, ...INCOME_KEYS.map((k) => sum.inc[k] || 0), ...EXPENSE_KEYS.map((k) => sum.exp[k] || 0));
    const column = (titleText, keys, labels, values, total, cls) => {
      const col = el("div", `tv2-pl-col ${cls}`);
      col.append(el("h3", null, titleText));
      for (const k of keys) {
        if (k === "floor2" && !isFloor2Unlocked(state) && !values[k]) continue;
        const v = Math.round(values[k] || 0);
        if (!v && (k === "interest" || k === "loan" || k === "other" || k === "event")) continue;
        const row = el("div", "tv2-pl-row" + (v ? "" : " is-zero"));
        let labelText = labels[k];
        if (k === "rent" && sum.rentFactors?.length) {
          const savedNote = sum.rentDiscountAmt > 0 ? ` · −${fmtG(sum.rentDiscountAmt)}` : (v === 0 ? " (개업 면제)" : "");
          labelText += ` (${sum.rentFactors.join(" · ")}${savedNote})`;
        } else if (k === "power" && sum.powerFactors?.length) {
          const savedNote = sum.powerDiscountAmt > 0 ? ` · −${fmtG(sum.powerDiscountAmt)}` : "";
          labelText += ` (${sum.powerFactors.join(" · ")}${savedNote})`;
        } else if (k === "wage" && sum.wageWaiverAmt > 0) {
          labelText += ` (급여 지원 −${fmtG(sum.wageWaiverAmt)})`;
        }
        row.append(el("span", null, labelText), el("b", null, cls === "is-exp" ? spentG(v) : fmtG(v)));
        const bar = el("i");
        bar.style.width = `${Math.round((v / maxItem) * 100)}%`;
        row.append(bar);
        col.append(row);
      }
      const total_ = el("div", "tv2-pl-sum");
      total_.append(el("span", null, "합계"), el("span", null, cls === "is-exp" ? spentG(total) : fmtG(total)));
      col.append(total_);
      return col;
    };
    const cols = el("div", "tv2-pl-cols");
    cols.append(
      column("수입", INCOME_KEYS, INCOME_LABELS, sum.inc, sum.incTotal, "is-inc"),
      column("지출", EXPENSE_KEYS, EXPENSE_LABELS, sum.exp, sum.expTotal, "is-exp"),
    );

    // 순이익 + 전일 대비 + 2일 이상일 때만 7일 추이 스파크라인 (1일차 1~2px 잔여선 아티팩트 방지)
    const net = el("div", "tv2-pl-net" + (sum.net < 0 ? " is-loss" : ""));
    const netLeft = el("div");
    // 라벨은 실제 식(번 돈 − 지출 합계)과 같게: 매점 원가·이벤트 비용이 있는 날은 그것도 적는다 (12-11 뮤즈: 260−78인데 172로 보임)
    const netVarPart = sum.expTotal - OPENING_COST_KEYS.reduce((a, k) => a + (sum.exp?.[k] || 0), 0);
    const netLabel = netVarPart ? "오늘 순이익 (번 돈 − 운영비 − 매점 원가·이벤트 비용)" : "오늘 순이익 (번 돈 − 운영비)";
    netLeft.append(el("small", null, netLabel), document.createElement("br"), el("strong", null, signedG(sum.net)));
    if (sum.prevNet !== null) {
      const diff = sum.net - sum.prevNet;
      netLeft.append(document.createElement("br"), el("small", null, `전일 대비 ${signedG(diff)}`));
    }
    const hist = [...(state.econ?.history || []).slice(-6).map((h) => h.net), sum.net];
    if (hist.length >= 2) {
      const sparkWrap = el("div", "tv2-spark-wrap");
      const spark = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      spark.setAttribute("class", "tv2-spark");
      spark.setAttribute("width", "112");
      spark.setAttribute("height", "36");
      spark.setAttribute("viewBox", "0 0 56 18");
      const amax = Math.max(1, ...hist.map((v) => Math.abs(v)));
      hist.forEach((v, i) => {
        if (v === 0) return;
        const h = Math.max(2, Math.round((Math.abs(v) / amax) * 8));
        const r = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        r.setAttribute("x", String(i * 8 + 1));
        r.setAttribute("width", "6");
        r.setAttribute("y", String(v > 0 ? 9 - h : 10));
        r.setAttribute("height", String(h));
        r.setAttribute("fill", v > 0 ? (i === hist.length - 1 ? "#23211f" : "#bdb7af") : (i === hist.length - 1 ? "#B5545C" : "#e2b9bc")); // 흑자는 뉴트럴, 적자만 색 (12-08 디자인 점검)
        spark.append(r);
      });
      const axis = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      axis.setAttribute("x", "0"); axis.setAttribute("y", "9"); axis.setAttribute("width", "56"); axis.setAttribute("height", "1");
      axis.setAttribute("fill", "#7A6878");
      spark.append(axis);
      sparkWrap.append(spark, el("small", "tv2-spark-cap", `최근 ${hist.length}일 추이`));
      net.append(netLeft, sparkWrap);
    } else {
      net.append(netLeft, el("span", "tv2-pl-badge", sum.net >= 0 ? "개업 첫날 흑자" : "개업 첫날 정산"));
    }

    const notes = [];
    if (sum.grace.fixed < 1) notes.push(["", `v3 전환 유예: 고정비 ${Math.round(sum.grace.fixed * 100)}%만 부과`]);
    if (sum.closure) notes.push(["is-warn", `오늘 잔고가 ${fmtG(sum.debtLimit ?? BALANCE.debtLimit)} 이하라 문을 닫아요.`]);

    const diag = el("ul", "tv2-diag");
    for (const d of sum.diagnostics) diag.append(el("li", null, d));

    // 접히는 정산 영수증 (Lucian UX/UI Prompt #200 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#200)
    // 처음엔 수입·지출 합계만 보이고, 「항목별 내역」을 누르면 항목 줄이 펼쳐진다. 다시 그려도 펼친 상태는 유지
    const receipt = el("div", "tv2-receipt" + (ledgerReceiptOpen ? " is-open" : ""));
    const foldId = "tv2-receipt-fold";
    const toggle = el("button", "tv2-receipt-toggle", ledgerReceiptOpen ? "항목별 내역 접기" : "항목별 내역 보기");
    toggle.type = "button";
    toggle.setAttribute("aria-expanded", String(ledgerReceiptOpen));
    toggle.setAttribute("aria-controls", foldId);
    const fold = el("div", "tv2-receipt-fold");
    fold.id = foldId;
    fold.inert = !ledgerReceiptOpen;
    const foldInner = el("div", "tv2-receipt-fold-inner");
    foldInner.append(cols);
    fold.append(foldInner);
    toggle.addEventListener("click", () => {
      ledgerReceiptOpen = !ledgerReceiptOpen;
      receipt.classList.toggle("is-open", ledgerReceiptOpen);
      toggle.setAttribute("aria-expanded", String(ledgerReceiptOpen));
      toggle.textContent = ledgerReceiptOpen ? "항목별 내역 접기" : "항목별 내역 보기";
      fold.inert = !ledgerReceiptOpen;
      playChime("tap");
    });
    receipt.append(toggle, fold);

    // 오늘의 계산 (12-09 사용자 「설명 없이 단순 산수처럼」): 시작 잔고 + 번 돈 − 운영비 − 산 것 = 오늘 잔고.
    // 운영비는 영업 시작 때 이미 냈으므로 여기서 확정해도 화면의 골드에서 더 빠지는 돈이 없다
    const calc = el("div", "tv2-calc");
    const calcRow = (sign, label, amount, cls = "") => {
      const row = el("div", `tv2-calc-row ${cls}`);
      // 부호는 금액 앞에 붙인다 (12-10 사용자 「돈 소비하는건 무조건 -」): 나간 돈 −78 G, 들어온 돈 +○ G. 왼쪽 칸엔 = 만
      const shown = sign === "−" ? spentG(amount) : sign === "+" ? signedG(amount) : fmtG(amount);
      row.append(el("i", null, sign === "=" ? "=" : ""), el("span", null, label), el("b", null, shown));
      calc.append(row);
    };
    if (sum.openingGold !== null) {
      calcRow("", sum.day <= 1 ? "시작 잔고" : "어제 잔고", sum.openingGold);
      calcRow("+", "번 돈", sum.incTotal);
      // 운영비는 영업 시작 때 이미 낸 돈이라고 적는다 (12-10 뮤즈 리포트: 다음 날 영수증과 겹쳐 두 번 내는 것처럼 보임).
      // 매점 원가·이벤트 비용은 영업 중에 나간 돈이라 따로 한 줄. 두 줄의 합은 예전 「운영비」(expTotal)와 같다
      const openPart = OPENING_COST_KEYS.reduce((a, k) => a + (sum.exp?.[k] || 0), 0);
      calcRow("−", "영업 시작 때 낸 운영비", openPart);
      if (sum.expTotal - openPart) calcRow("−", "매점 원가·이벤트 비용", sum.expTotal - openPart);
      if (sum.outsideSpent > 0) calcRow("−", "산 것", sum.outsideSpent);
      if (sum.outsideGot > 0) calcRow("+", "그 밖에 받은 돈", sum.outsideGot);
    } else {
      // 시작 잔고 기록이 없는 옛 세이브: 지금 골드에서 출발
      calcRow("", "지금 골드", sum.cashBeforeSettlement);
      if (sum.questGold) calcRow("+", "마감 미션 보상", sum.questGold);
      if (sum.remainingExpenses > 0) calcRow("−", "아직 안 낸 운영비", sum.remainingExpenses);
      if (sum.remainingExpenses < 0) calcRow("+", "급여 지원", -sum.remainingExpenses);
    }
    if (sum.debtAdjustment) calcRow("+", "느긋 모드 조정", sum.debtAdjustment);
    calcRow("=", "오늘 잔고", sum.projectedGold, "is-total" + (sum.projectedGold < 0 ? " is-loss" : ""));

    box.append(calc, net, receipt);
    // 2호점: 순이익 아래에 두 가게 합계 한 줄 (비워 둔 가게 몫은 오늘 마감 때 들어올 돈)
    const others = branchesOf(state);
    if (others.length) {
      const away = others.reduce((a, b) => a + awayDailyIncome(b.shop, shopCount(state)), 0);
      const parts = [`여기서 ${signedG(sum.net)}`, ...others.map((b) => `${branchLabel(b.id)}에서 ${signedG(awayDailyIncome(b.shop, shopCount(state)))}`)];
      net.after(el("p", "tv2-pl-note tv2-branch-total", `${["두", "세", "네"][Math.min(3, others.length) - 1]} 가게를 합치면 ${signedG(sum.net + away)}예요. ${parts.join(", ")}를 벌었어요.`)); // 「오늘 순이익」 바로 아래 각주 (12-14 디자인 점검)
    }

    // 오늘 목표 대비 실적 (개점 때 정한 목표) + 가격 때문에 떠난 손님
    const tc = sum.targetComparison;
    if (tc) {
      const tgt = el("div", "tv2-target-grid");
      const cell = (label, m, fmt) => {
        const c = el("div", "tv2-target-cell" + (m.achieved ? " is-met" : ""));
        const pct = m.pct === null ? "-" : `${m.pct}%`;
        c.append(el("small", null, `${m.achieved ? "✓ " : ""}${label}`), el("strong", null, m.actual === null ? "-" : fmt(m.actual)), el("span", null, `목표 ${fmt(m.goal)} 중 ${pct}`));
        const bar = el("div", "tv2-progress");
        const fill = el("i");
        fill.style.width = `${Math.max(0, Math.min(100, m.pct || 0))}%`;
        bar.append(fill);
        c.append(bar);
        return c;
      };
      tgt.append(
        cell("매출", tc.rev, fmtG),
        cell("손님", tc.guests, (v) => `${v}명`),
        cell("평균 만족도", tc.sat, (v) => `${Math.round(v)}%`),
        cell("매점 매출", tc.snack, fmtG),
      );
      box.append(el("h3", "tv2-section-title", "오늘 목표 대비"), tgt);
      if (tc.priceLost > 0) box.append(el("p", "tv2-pl-note is-warn", `메뉴가 비싸서 주문을 접은 손님이 ${tc.priceLost}명이에요. 매점 탭에서 값을 좀 내려 보세요.`));
    }
    const ms = sum.menuSales;
    if (ms?.items?.length) {
      const name = (id) => RECIPES.find((r) => r.id === id)?.name || id;
      // 메뉴별 판매량 전체 (뮤즈 4차 검수: TOP만 보여서 메뉴별 통계가 없음)
      const det = document.createElement("details");
      det.className = "tv2-menu-sales";
      const top = ms.items[0];
      det.append(Object.assign(document.createElement("summary"), {
        textContent: `메뉴 ${ms.items.length}가지를 팔았어요. 1위는 ${name(top.recipeId)} ${top.qty}개${ms.totals.bySet ? `, 세트 ${ms.totals.bySet}건` : ""}`,
      }));
      const tbl = el("div", "tv2-menu-sales-list");
      for (const x of ms.items) tbl.append(el("span", null, name(x.recipeId)), el("span", null, `${x.qty}개`), el("b", null, fmtG(x.rev)));
      det.append(tbl);
      box.append(det);
    }

    if (sum.quests.length) {
      const q = el("div", "tv2-pl-quests");
      for (const x of sum.quests) q.append(el("span", x.ok ? "is-ok" : "is-fail", `${x.ok ? "✓" : "✗"} ${x.title}${x.ok ? ` · +${x.gold}G` : ""}`));
      box.append(q);
    }
    for (const [cls, text] of notes) box.append(el("p", `tv2-pl-note ${cls}`, text));
    box.append(el("h3", "tv2-section-title", "경영 진단"), diag);

    // 산 것·받은 것 내역 (위 계산의 「산 것」「그 밖에 받은 돈」을 항목별로)
    const balance = el("div", "tv2-pl-col");
    const outside = (sum.outsideItems || []).filter((x) => x.amt);
    if (outside.length || sum.lostBy?.repair > 0 || sum.rentDiscountAmt > 0) {
      const details = document.createElement("details");
      details.className = "tv2-pl-details";
      const summaryEl = document.createElement("summary");
      summaryEl.textContent = outside.length ? "산 것·받은 것 내역" : "참고 내역";
      details.append(summaryEl);
      for (const item of outside) {
        const row = el("div", "tv2-pl-row is-sub");
        row.append(el("span", null, item.label), el("b", null, signedG(item.amt)));
        details.append(row);
      }
      // 참고: 잔고에 따로 더하거나 빼지 않는 항목 (이미 번 돈·운영비에 반영됨)
      const infoRow = (label, value) => {
        const row = el("div", "tv2-pl-row is-sub is-info");
        row.append(el("span", null, label), el("b", null, value));
        details.append(row);
      };
      if (sum.lostBy?.repair > 0) infoRow(`블루스크린 환불 ${sum.lostBy.repair}건 (번 돈에서 이미 빠짐)`, `−${fmtG(sum.repairRefundGold || 0)}`);
      if (sum.rentDiscountAmt > 0) infoRow("장기 임대 계약 절감액 (운영비에 반영)", signedG(sum.rentDiscountAmt));
      balance.append(details);
    }

    const adLedgerRow = document.createElement("div");
    adLedgerRow.className = "tv2-ad-ledger-row";
    const addWaiverBtn = (id, label, ctx) => {
      const chk = canWatchAd(state, id, Date.now(), ctx);
      const b = document.createElement("button");
      b.type = "button";
      b.className = "tv2-btn" + (chk.ok ? " is-mint" : "");
      b.disabled = !chk.ok;
      b.textContent = chk.ok ? label : (chk.reason === "reward_limit" ? `${label} (오늘 적용 완료)` : `${label} (대기 중)`);
      b.addEventListener("click", () => triggerRewardedAd(id, ctx));
      adLedgerRow.append(b);
    };
    if (sum.exp.wage > 0 || sum.wageWaiverAmt > 0) {
      addWaiverBtn("wage_waiver", `영상 보고 알바 급여 최대 ${AD_LIMITS.wageWaiverCap}G 돌려받기`, { hasWage: true });
    }
    if (promoReady() && adLedgerRow.childElementCount) balance.append(adLedgerRow);
    if (balance.childElementCount) box.append(balance);

    document.getElementById("tv2-ledger-next").textContent = sum.closure ? "정산 확정 (폐업)" : "정산 확정";
  }

  function showLedgerModal() {
    if (ledgerOpen || !beginDaySettlement(state)) return;
    ledgerOpen = true;
    ledgerReceiptOpen = false;
    playChime("day");
    flushEvents();
    renderGuide();
    persistLocalSave(state);
    renderLedgerBody();
    const sum = computeDaySummary(state);
    const modal = document.getElementById("tv2-ledger");
    modal.hidden = false;
    modal.firstElementChild.scrollTop = 0;
    const focusBtn = sum.closure ? document.getElementById("tv2-ledger-close") : document.getElementById("tv2-ledger-next");
    focusBtn?.focus({ preventScroll: true });
    renderHud();
  }

  function hideLedgerModal() {
    ledgerOpen = false;
    document.getElementById("tv2-ledger").hidden = true;
    if (pendingPatchNotes) setTimeout(() => { if (pendingPatchNotes) openPatchNotesModal({ force: false }); }, 150);
  }

  function closeCookingMinigame() {
    if (cookSession?.pourTimer) clearInterval(cookSession.pourTimer);
    if (state.boss) delete state.boss.cookingSeatId;
    cookSession = null;
    const wrap = document.getElementById("tv2-cook");
    if (wrap) wrap.hidden = true;
  }

  /**
   * 정전 두꺼비집 미니게임 (12-11 노션 「정전 복구 미니게임」 → 12-13 사용자 「미니게임이 다 비슷비슷」으로 손전등 찾기로 바꿈).
   * 깜깜한 두꺼비집 스위치 6개 중 3개가 내려가 있다. 손전등(누르거나 끄는 곳을 따라 비춤)으로 비춰 보고 내려간 것만 올린다.
   * 켜진 스위치를 누르면 도로 내려간다(그것만 다시 올리면 됨). 다 올리면 복구 + 인기도 보너스.
   * 「그냥 올리기」는 5초 기다려 복구(보너스 없음). 열려 있는 동안 영업 시간은 멈춘다.
   */
  const FUSE_SLOTS = 6;
  const FUSE_DOWN = 3;
  const FUSE_QUICK_SEC = 5;
  function ensureFuseDialog() {
    let wrap = document.getElementById("tv2-fuse");
    if (wrap) return wrap;
    wrap = document.createElement("div");
    wrap.className = "tv2-cook-wrap tv2-fuse-wrap";
    wrap.id = "tv2-fuse";
    wrap.hidden = true;
    wrap.innerHTML = `
      <div class="tv2-card tv2-cook-card tv2-fuse-card" role="dialog" aria-label="두꺼비집 스위치 올리기">
        <div class="tv2-cook-head">
          <div class="tv2-cook-title-wrap">
            <span class="tv2-cook-icon" id="tv2-fuse-icon"></span>
            <div><strong>두꺼비집</strong></div>
          </div>
          <div class="tv2-cook-head-right">
            <button class="tv2-mini-btn" id="tv2-fuse-close" type="button" title="닫기" aria-label="닫기">×</button>
          </div>
        </div>
        <p class="tv2-cook-hint">손전등으로 비춰서 내려간 스위치만 올려요</p>
        <div class="tv2-fuse-box" id="tv2-fuse-box">
          <span class="tv2-fuse-box-art" aria-hidden="true">${MINIGAME_ART.fuseBox}</span>
          <div class="tv2-fuse-switches" id="tv2-fuse-switches"></div>
          <div class="tv2-fuse-dark" aria-hidden="true"></div>
        </div>
        <div class="tv2-fuse-actions">
          <button class="tv2-btn tv2-cook-action-btn tv2-fuse-quick" id="tv2-fuse-quick" type="button">그냥 올리기 (${FUSE_QUICK_SEC}초)</button>
        </div>
        <div class="tv2-cook-timer-bar tv2-fuse-wait" id="tv2-fuse-wait" hidden><i></i></div>
        <div class="tv2-cook-result" id="tv2-fuse-result" hidden></div>
      </div>`;
    (document.getElementById("tv2-cook")?.parentElement || document.getElementById("tycoon-v2-root") || document.body).append(wrap);
    wrap.querySelector("#tv2-fuse-icon").append(iconEl("bolt", 2));
    const box = wrap.querySelector("#tv2-fuse-box");
    const aim = (e) => { const r = box.getBoundingClientRect(); moveFuseLight(e.clientX - r.left, e.clientY - r.top); };
    box.addEventListener("pointermove", aim);
    box.addEventListener("pointerdown", aim);
    box.addEventListener("focusin", (e) => {
      const sw = e.target.closest?.(".tv2-fuse-switch");
      if (!sw) return;
      const r = box.getBoundingClientRect(), q = sw.getBoundingClientRect();
      moveFuseLight(q.left + q.width / 2 - r.left, q.top + q.height / 2 - r.top);
    });
    wrap.querySelector("#tv2-fuse-quick").addEventListener("click", () => startFuseQuick());
    wrap.querySelector("#tv2-fuse-close").addEventListener("click", () => closeFuseMinigame());
    wrap.addEventListener("click", (e) => { if (e.target === e.currentTarget && fuseSession && !fuseSession.done) closeFuseMinigame(); });
    return wrap;
  }
  function moveFuseLight(x, y) {
    const box = document.getElementById("tv2-fuse-box");
    if (!box) return;
    box.style.setProperty("--lx", `${Math.round(x)}px`);
    box.style.setProperty("--ly", `${Math.round(y)}px`);
  }
  function renderFuseSwitches() {
    const box = document.getElementById("tv2-fuse-switches");
    if (!box || !fuseSession) return;
    box.replaceChildren(...fuseSession.on.map((on, i) => {
      const el = document.createElement("button");
      el.type = "button";
      el.className = `tv2-fuse-switch${on ? " is-on" : ""}`;
      el.dataset.i = String(i);
      el.disabled = fuseSession.done || fuseSession.quick != null;
      el.setAttribute("aria-label", `${i + 1}번 스위치 ${on ? "켜짐" : "꺼짐"}`);
      el.innerHTML = on ? MINIGAME_ART.fuseSwitchUp : MINIGAME_ART.fuseSwitchDown;
      el.addEventListener("click", () => pressFuse(i));
      return el;
    }));
  }
  function startFuseMinigame() {
    if (!state.blackout || fuseSession || (cookSession && !cookSession.done)) return false;
    closeSheet();
    const wrap = ensureFuseDialog();
    const on = Array(FUSE_SLOTS).fill(true);
    const order = [...on.keys()].sort(() => Math.random() - 0.5);
    for (const i of order.slice(0, FUSE_DOWN)) on[i] = false;
    fuseSession = { on, quick: null, done: false };
    const res = document.getElementById("tv2-fuse-result");
    if (res) { res.hidden = true; res.textContent = ""; }
    const wait = document.getElementById("tv2-fuse-wait");
    if (wait) { wait.hidden = true; wait.firstElementChild.style.width = "0%"; }
    const quick = document.getElementById("tv2-fuse-quick");
    if (quick) quick.disabled = false;
    const box = document.getElementById("tv2-fuse-box");
    if (box) { box.classList.remove("is-lit"); moveFuseLight(box.clientWidth / 2 || 120, box.clientHeight / 2 || 80); }
    renderFuseSwitches();
    wrap.hidden = false;
    if (box) moveFuseLight(box.clientWidth / 2, box.clientHeight / 2);
    playChime("tap");
    return true;
  }
  function closeFuseMinigame() {
    fuseSession = null;
    const wrap = document.getElementById("tv2-fuse");
    if (wrap) wrap.hidden = true;
  }
  function stepFuseMinigame(dt) {
    const fs = fuseSession;
    if (!fs || fs.done) return;
    if (!state.blackout) { closeFuseMinigame(); return; } // 다람쥐가 먼저 올렸거나 하루가 끝남
    if (fs.quick != null) {
      fs.quick += dt;
      const bar = document.getElementById("tv2-fuse-wait")?.firstElementChild;
      if (bar) bar.style.width = `${Math.min(100, fs.quick / FUSE_QUICK_SEC * 100)}%`;
      if (fs.quick >= FUSE_QUICK_SEC) finishFuse("quick");
    }
  }
  function fuseResult(kind, icon, text) {
    const res = document.getElementById("tv2-fuse-result");
    if (!res) return;
    res.hidden = false;
    res.className = `tv2-cook-result is-${kind}`;
    setIconLabel(res, icon, text);
  }
  function pressFuse(i) {
    const fs = fuseSession;
    if (!fs || fs.done || fs.quick != null || !(i >= 0 && i < fs.on.length)) return;
    if (fs.on[i]) {
      // 켜진 걸 잘못 내림: 그 스위치만 다시 올리면 된다
      fs.on[i] = false;
      playChime("miss");
      renderFuseSwitches();
      const el = document.querySelector(`#tv2-fuse-switches .tv2-fuse-switch[data-i="${i}"]`);
      if (el) { el.classList.add("is-wrong"); el.focus({ preventScroll: true }); }
      return;
    }
    fs.on[i] = true;
    playChime("clean");
    renderFuseSwitches();
    document.querySelector(`#tv2-fuse-switches .tv2-fuse-switch[data-i="${i}"]`)?.focus({ preventScroll: true });
    if (fs.on.every(Boolean)) finishFuse("minigame");
  }
  function startFuseQuick() {
    const fs = fuseSession;
    if (!fs || fs.done || fs.quick != null) return;
    fs.quick = 0;
    const qb = document.getElementById("tv2-fuse-quick");
    if (qb) qb.disabled = true;
    renderFuseSwitches();
    const wait = document.getElementById("tv2-fuse-wait");
    if (wait) wait.hidden = false;
    fuseResult("good", "bolt", `천천히 올리는 중… ${FUSE_QUICK_SEC}초`);
  }
  function finishFuse(how) {
    const fs = fuseSession;
    if (!fs || fs.done) return;
    fs.done = true;
    const res = restoreBlackout(state, { how });
    fs.on.fill(true);
    renderFuseSwitches();
    document.getElementById("tv2-fuse-box")?.classList.add("is-lit");
    const qb = document.getElementById("tv2-fuse-quick");
    if (qb) qb.disabled = true;
    if (res.ok) {
      renderer.queueBossPose("serve_clean");
      fuseResult(res.hearts ? "perfect" : "good", "bolt", res.hearts ? `전기가 다시 들어왔어요 · 인기도 +${res.hearts}` : "전기가 다시 들어왔어요");
      flushEvents(); persistLocalSave(state); renderHud();
    }
    const card = document.querySelector("#tv2-fuse .tv2-cook-card");
    if (card && how === "minigame") { card.classList.remove("is-pop"); void card.offsetWidth; card.classList.add("is-pop"); }
    setTimeout(() => { if (fuseSession === fs) closeFuseMinigame(); }, 1200);
  }

  function finishCookingMinigame(quality, customNote = null, noteIcon = null) {
    if (!cookSession || cookSession.done) return;
    const sess = cookSession;
    sess.done = true;
    if (sess.pourTimer) clearInterval(sess.pourTimer);
    coachDeferUntil = performance.now() + 4000;
    const sid = sess.id;
    const resEl = document.getElementById("tv2-cook-result");
    const cardEl = document.querySelector("#tv2-cook .tv2-cook-card");
    const ss = state.seatStates[sess.seatId];

    if (!ss || ss.need !== "order" || ss.occupantId !== sess.occupantId) {
      if (resEl) {
        resEl.hidden = false;
        resEl.className = "tv2-cook-result is-miss";
        setIconLabel(resEl, "warn", "이 주문은 더 이상 받을 수 없어요");
      }
      setTimeout(() => { if (cookSession?.id === sid) closeCookingMinigame(); }, 900);
      return;
    }

    // 조리 완료 -> 사장님이 음식을 들고 해당 좌석까지 A* 이동 후 서빙 (이동-조리-서빙 일관 루프)
    const qDef = COOK_QUALITY[quality] || COOK_QUALITY.good;
    playChime(qDef.sound || "tap");
    const deliv = assignBossTask(state, { kind: "deliver_order", seatId: sess.seatId, cookQuality: quality });
    if (!deliv.ok) {
      const act = resolveSeatAction(state, sess.seatId, { byStaff: false, cookQuality: quality });
      if (act.ok) {
        renderer.queueBossPose("serve_clean");
        flushEvents(); persistLocalSave(state); renderHud(); renderQuests();
      }
    }
    if (cardEl) {
      cardEl.classList.remove("is-pop", "is-shake");
      void cardEl.offsetWidth;
      cardEl.classList.add(quality === "miss" ? "is-shake" : "is-pop");
    }
    if (resEl) {
      const detail = quality === "perfect" ? `대성공! ${qDef.label} (+40% · 하트 +3)`
        : quality === "miss" ? `실패 · ${customNote || qDef.label} (60%)` : qDef.label;
      resEl.hidden = false;
      resEl.className = `tv2-cook-result is-${qDef.id}${quality === "perfect" ? " is-perfect-pop" : ""}`;
      setIconLabel(resEl, noteIcon || QUALITY_ICON[qDef.id], quality === "miss" ? detail : `${customNote || detail} · 서빙하러 가요`);
    }
    // 판매 금액은 서빙 순간 「○○ 판매 +nG」 토스트로 따로 뜬다
    const toastText = quality === "miss" ? `${sess.spec.name} 조리 실패, ${customNote || qDef.label}. 값은 60%만 받았어요`
      : `${sess.spec.name} ${qDef.label} · 손님 자리로 가져가는 중`;
    setTimeout(() => {
      if (cookSession?.id !== sid) return;
      closeCookingMinigame();
      spawnToast(toastText, quality === "miss" ? "warn" : "gold");
    }, quality === "miss" ? 1600 : 1300);
  }

  function startCookingMinigame(seatId) {
    const ss = state.seatStates[seatId];
    if (!ss || ss.need !== "order") return false;
    const wrap = document.getElementById("tv2-cook");
    const stage = document.getElementById("tv2-cook-stage");
    const resEl = document.getElementById("tv2-cook-result");
    if (!wrap || !stage) {
      const act = resolveSeatAction(state, seatId, { byStaff: false, cookQuality: "good" });
      if (act.ok) {
        renderer.queueBossPose("serve_clean");
        flushEvents(); persistLocalSave(state); renderHud(); renderQuests();
      }
      return act.ok;
    }

    closeSheet();
    if (cookSession?.pourTimer) clearInterval(cookSession.pourTimer); // 앞 조리가 안 끝난 채 새로 열려도 붓기 타이머가 남지 않게
    const spec = getCookingSpecFor(state, ss.recipeId);
    const modeTagMap = { timing: ["fire", "불조절"], pour: ["ice", "붓기"], sequence: ["mix", "3콤보"], fry: ["drumstick", "건지기"] };
    document.getElementById("tv2-cook-icon").replaceChildren(iconEl(menuIcon({ id: ss.recipeId, cookIcon: spec.cookIcon }), 2));
    document.getElementById("tv2-cook-name").textContent = spec.name;
    setIconLabel(document.getElementById("tv2-cook-mode"), ...(modeTagMap[spec.cookMode] || ["pan", "조리"]), 1);
    const timeLimit = spec.cookMode === "sequence" ? spec.cookTimeLimit : 10;
    document.getElementById("tv2-cook-hint").textContent = `${spec.cookHint} · 제한 ${Math.ceil(timeLimit)}초`;
    const vipEl = document.getElementById("tv2-cook-vip");
    if (vipEl) vipEl.hidden = !ss.vip;
    if (resEl) { resEl.hidden = true; resEl.textContent = ""; }

    // Walk boss to open kitchen stove while cooking (A* pathfinding)
    assignBossMove(state, KITCHEN_ANCHOR.x, KITCHEN_ANCHOR.y);
    state.boss.cookingSeatId = seatId; // 조리 중인 주문은 알바·셀프 조리대가 가로채지 않는다 (붓기 PERFECT 금액이 GOOD로 기록되던 원인)
    playChime("tap");

    stage.replaceChildren();
    const timerWrap = document.createElement("div");
    timerWrap.className = "tv2-cook-timer-bar";
    const timerFill = document.createElement("i");
    timerWrap.append(timerFill);
    const id = ++cookSessionSeq;

    if (spec.cookMode === "timing") {
      const [gMin, gMax] = spec.goodRange;
      const [pMin, pMax] = spec.perfectRange;
      const track = document.createElement("div");
      track.className = "tv2-cook-track";
      const zGood = document.createElement("div");
      zGood.className = "tv2-cook-zone-good";
      zGood.style.left = `${gMin}%`;
      zGood.style.width = `${gMax - gMin}%`;
      const zPerf = document.createElement("div");
      zPerf.className = "tv2-cook-zone-perfect";
      zPerf.style.left = `${pMin}%`;
      zPerf.style.width = `${pMax - pMin}%`;
      const needle = document.createElement("div");
      needle.className = "tv2-cook-needle";
      needle.style.left = "6%";
      track.append(zGood, zPerf, needle);

      const scale = document.createElement("div");
      scale.className = "tv2-cook-scale-row";
      scale.innerHTML = "<span>약불</span><span>★ 황금 타이밍 ★</span><span>강불</span>";

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tv2-btn is-mint tv2-cook-action-btn";
      setIconLabel(btn, "fire", "지금 멈추기 (Space)");
      const triggerStop = (e) => {
        e?.preventDefault?.();
        if (!cookSession || cookSession.id !== id || cookSession.done) return;
        const q = evaluateCookingGauge(cookSession.pos, spec);
        finishCookingMinigame(q);
      };
      btn.addEventListener("pointerdown", triggerStop);
      btn.addEventListener("click", triggerStop);
      stage.append(timerWrap, track, scale, btn);

      cookSession = {
        id, seatId, spec, mode: "timing", done: false,
        pos: 6, dir: 1, needle, timerFill, timeLimit, triggerStop,
      };
    } else if (spec.cookMode === "pour") {
      const [gMin, gMax] = spec.goodRange;
      const [pMin, pMax] = spec.perfectRange;
      const cupRow = document.createElement("div");
      cupRow.className = "tv2-cook-pour-wrap";

      const cup = document.createElement("div");
      cup.className = "tv2-cook-cup";
      const zGood = document.createElement("div");
      zGood.className = "tv2-cook-cup-good";
      zGood.style.bottom = `${gMin}%`;
      zGood.style.height = `${gMax - gMin}%`;
      const zPerf = document.createElement("div");
      zPerf.className = "tv2-cook-cup-perfect";
      zPerf.style.bottom = `${pMin}%`;
      zPerf.style.height = `${pMax - pMin}%`;
      const liquid = document.createElement("div");
      liquid.className = "tv2-cook-liquid";
      if (spec.id === "eolbaksa" || spec.id === "energy_drink") liquid.style.background = "linear-gradient(180deg, #f8e185 0%, #e7b848 100%)";
      else if (spec.id === "ashatchu" || spec.id === "iced_americano" || spec.id === "hot_americano") liquid.style.background = "linear-gradient(180deg, #b88462 0%, #734c3a 100%)";
      cup.append(liquid, zGood, zPerf);

      const meta = document.createElement("div");
      meta.className = "tv2-cook-pour-meta";
      const pctRow = document.createElement("div");
      pctRow.className = "tv2-cook-pour-pct";
      const pctLabel = document.createElement("strong");
      pctLabel.textContent = "0%";
      pctRow.innerHTML = `<span>목표: ${pMin}~${pMax}%</span>`;
      pctRow.append(pctLabel);

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tv2-btn is-pink tv2-cook-action-btn";
      setIconLabel(btn, "ice", "꾹 눌러서 붓기 (Space)");

      const startPour = (e) => {
        e?.preventDefault?.();
        if (!cookSession || cookSession.id !== id || cookSession.done || cookSession.holding) return;
        // 터치 스크롤·포인터 이탈로 pointercancel 이 먼저 와서 0%에 판정되는 것을 막는다
        if (e?.pointerId !== undefined) { try { btn.setPointerCapture(e.pointerId); } catch { /* 지원 안 함 */ } }
        cookSession.holding = true;
        cookSession.started = true;
        cookSession.holdStart = performance.now();
        cookSession.fillAtStart = cookSession.fill;
        btn.classList.add("is-holding");
        setIconLabel(btn, "drop", "붓는 중… 눈금에서 떼기");
        // 프레임 루프가 느리거나 멈춰도(백그라운드 탭 등) 게이지가 보이게 별도 타이머로도 갱신
        clearInterval(cookSession.pourTimer);
        cookSession.pourTimer = setInterval(() => syncPourFill(cookSession), 50);
      };
      const releasePour = () => {
        if (!cookSession || cookSession.id !== id || cookSession.done || !cookSession.holding) return;
        syncPourFill(cookSession);
        if (cookSession.done) return;
        cookSession.holding = false;
        clearInterval(cookSession.pourTimer);
        btn.classList.remove("is-holding");
        const q = evaluateCookingGauge(cookSession.fill, spec);
        const pctTxt = `${Math.round(cookSession.fill)}%`;
        const note = q === "miss" ? (cookSession.fill < spec.goodRange[0] ? `덜 부었어요 (${pctTxt})` : `너무 많이 부었어요 (${pctTxt})`) : null;
        finishCookingMinigame(q, note, q === "miss" ? "drop" : null);
      };
      btn.addEventListener("pointerdown", startPour);
      meta.append(pctRow, btn);
      cupRow.append(cup, meta);
      stage.append(timerWrap, cupRow);

      cookSession = {
        id, seatId, spec, mode: "pour", done: false,
        fill: 0, holding: false, started: false, holdStart: 0, fillAtStart: 0, pourTimer: null, liquid, pctLabel, timerFill, timeLimit, startPour, releasePour,
      };
    } else if (spec.cookMode === "fry") {
      // 튀김 건지기 (12-13 사용자 「미니게임이 다 비슷비슷」): 조각마다 다른 때 노릇해지니 골라서 건진다
      const pan = document.createElement("div");
      pan.className = "tv2-fry-pan";
      pan.innerHTML = `<span class="tv2-fry-pan-art" aria-hidden="true">${MINIGAME_ART.fryPan}</span>`;
      const starts = [0, -26, -52].sort(() => Math.random() - 0.5);
      const pieces = starts.map((start, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "tv2-fry-piece";
        b.setAttribute("aria-label", `${i + 1}번 조각 건지기 (키 ${i + 1})`);
        b.innerHTML = MINIGAME_ART.fryPiece;
        b.addEventListener("pointerdown", (e) => { e.preventDefault(); pickFry(i); });
        b.addEventListener("click", (e) => { if (e.detail === 0) pickFry(i); }); // 키보드 Enter·Space (포인터 클릭은 위에서 이미 처리)
        pan.append(b);
        return { el: b, v: start, out: null };
      });
      const pickFry = (i, burnt = false) => {
        const sess = cookSession;
        if (!sess || sess.id !== id || sess.done) return;
        const p = sess.pieces[i];
        if (!p || p.out != null) return;
        p.out = burnt ? 100 : Math.max(0, p.v);
        const q = evaluateCookingGauge(p.out, spec);
        p.el.disabled = true;
        p.el.classList.add("is-out", `is-${q}`);
        // 건진 조각은 그 자리에 남고 위에 결과 표시만 붙는다 (12-13 사용자: 아래 빈칸 없애기)
        p.el.style.setProperty("--fry-c", fryColor(p.out));
        p.el.classList.remove("is-gold");
        const mark = document.createElement("span");
        mark.className = "tv2-fry-mark";
        mark.append(iconEl(QUALITY_ICON[q], 1));
        p.el.append(mark);
        playChime(q === "miss" ? "miss" : "tap");
        if (sess.pieces.every((x) => x.out != null)) {
          const outs = sess.pieces.map((x) => x.out);
          const quality = evaluateCookingFry(outs, spec);
          // 업적 「바삭바삭」: 세 조각을 모두 노릇하게
          if (quality === "perfect" && state.meta?.stats) state.meta.stats.fryPerfect = (state.meta.stats.fryPerfect || 0) + 1;
          const burntN = outs.filter((v) => v > spec.goodRange[1]).length;
          finishCookingMinigame(quality, quality === "miss" ? (burntN ? "너무 튀겼어요" : "덜 익었어요") : null, quality === "miss" ? "fire" : null);
        }
      };
      stage.append(timerWrap, pan);
      cookSession = {
        id, seatId, spec, mode: "fry", done: false,
        pieces, pickFry, timerFill, timeLimit,
      };
      syncFry(cookSession);
    } else {
      const steps = spec.cookSteps || [["mix", "반죽"], ["pudding", "속재료"], ["fire", "완성"]];
      const seqLimit = spec.cookTimeLimit || 3.4;

      const stepRow = document.createElement("div");
      stepRow.className = "tv2-cook-steps";
      const stepChips = steps.map(([ico, lbl], idx) => {
        const chip = document.createElement("div");
        chip.className = "tv2-cook-step-chip" + (idx === 0 ? " is-current" : "");
        chip.innerHTML = `${idx + 1}. ${iconSVG(ico, 1)} ${lbl}`;
        stepRow.append(chip);
        return chip;
      });

      const orderIdx = [0, 1, 2];
      for (let i = orderIdx.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [orderIdx[i], orderIdx[j]] = [orderIdx[j], orderIdx[i]];
      }
      if (orderIdx[0] === 0 && orderIdx[1] === 1 && orderIdx[2] === 2) {
        [orderIdx[0], orderIdx[2]] = [orderIdx[2], orderIdx[0]];
      }

      const pad = document.createElement("div");
      pad.className = "tv2-cook-pad";
      const padBtns = [];
      const tapSlot = (slotIdx) => {
        if (!cookSession || cookSession.id !== id || cookSession.done) return;
        const pickedStep = orderIdx[slotIdx];
        if (pickedStep === cookSession.stepIndex) {
          playChime("tap");
          stepChips[cookSession.stepIndex].classList.remove("is-current");
          stepChips[cookSession.stepIndex].classList.add("is-done");
          stepChips[cookSession.stepIndex].innerHTML = `✓ ${iconSVG(steps[cookSession.stepIndex][0], 1)} ${steps[cookSession.stepIndex][1]}`;
          cookSession.stepIndex += 1;
          if (cookSession.stepIndex >= steps.length) {
            const q = evaluateCookingSequence({
              completed: true,
              mistakes: cookSession.mistakes,
              remainingSec: cookSession.remaining,
              timeLimit: seqLimit,
            });
            finishCookingMinigame(q);
          } else {
            stepChips[cookSession.stepIndex].classList.add("is-current");
          }
        } else {
          playChime("miss");
          cookSession.mistakes += 1;
          const b = padBtns[slotIdx];
          if (b) {
            b.classList.remove("is-wrong");
            void b.offsetWidth;
            b.classList.add("is-wrong");
          }
          if (cookSession.mistakes >= 2) {
            finishCookingMinigame("miss", "재료 순서가 틀렸어요", "poof");
          }
        }
      };

      orderIdx.forEach((stepIdx, slotIdx) => {
        const [ico, lbl] = steps[stepIdx];
        const b = document.createElement("button");
        b.type = "button";
        b.className = "tv2-cook-pad-btn";
        b.innerHTML = `<span>${iconSVG(ico, 2)}</span><strong>${lbl}</strong><small>키 ${slotIdx + 1}</small>`;
        b.addEventListener("pointerdown", (e) => { e.preventDefault(); tapSlot(slotIdx); });
        padBtns.push(b);
        pad.append(b);
      });

      stage.append(timerWrap, stepRow, pad);
      cookSession = {
        id, seatId, spec, mode: "sequence", done: false,
        stepIndex: 0, mistakes: 0, remaining: seqLimit, timeLimit: seqLimit, timerFill, tapSlot,
      };
    }

    cookSession.occupantId = ss.occupantId;
    if (cookSession.mode !== "sequence") cookSession.remaining = timeLimit;
    wrap.hidden = false;
    return true;
  }

  function stepCookingMinigame(dt) {
    if (!cookSession || cookSession.done) return;
    const ss = state.seatStates[cookSession.seatId];
    if (!ss || ss.need !== "order" || ss.occupantId !== cookSession.occupantId) {
      finishCookingMinigame("good");
      return;
    }
    cookSession.remaining = Math.max(0, cookSession.remaining - dt);
    if (cookSession.timerFill && cookSession.timeLimit) {
      const ratio = Math.max(0, Math.min(100, (cookSession.remaining / cookSession.timeLimit) * 100));
      cookSession.timerFill.style.width = `${ratio.toFixed(1)}%`;
      if (ratio < 30) cookSession.timerFill.style.background = "#EC8E8E";
    }
    if (cookSession.remaining <= 0) {
      finishCookingMinigame("miss", "시간 초과", "alarm");
      return;
    }
    if (cookSession.mode === "timing") {
      cookSession.pos += cookSession.dir * (cookSession.spec.cookSpeed || 0.85) * 100 * dt;
      if (cookSession.pos >= 96) { cookSession.pos = 96; cookSession.dir = -1; }
      else if (cookSession.pos <= 4) { cookSession.pos = 4; cookSession.dir = 1; }
      cookSession.needle.style.left = `${cookSession.pos.toFixed(1)}%`;
    } else if (cookSession.mode === "pour") {
      syncPourFill(cookSession);
    } else if (cookSession.mode === "fry") {
      const rate = 22 * (cookSession.spec.cookSpeed || 1);
      cookSession.pieces.forEach((p) => { if (p.out == null) p.v += rate * dt; });
      syncFry(cookSession);
      // 그냥 두면 타서 저절로 건져진다 (실패 조각)
      const burnt = cookSession.pieces.findIndex((p) => p.out == null && p.v >= 100);
      if (burnt >= 0) cookSession.pickFry(burnt, true);
    }
  }

  /** 튀김 색: 날것(연한 살구) → 노릇(황금) → 탐(짙은 갈색). 0~100 */
  const FRY_STOPS = [[0, [241, 222, 196]], [50, [214, 146, 62]], [100, [84, 56, 40]]];
  function fryColor(v) {
    const t = Math.max(0, Math.min(100, v));
    const [a, b] = t <= 50 ? [FRY_STOPS[0], FRY_STOPS[1]] : [FRY_STOPS[1], FRY_STOPS[2]];
    const k = (t - a[0]) / (b[0] - a[0]);
    return `rgb(${a[1].map((c, i) => Math.round(c + (b[1][i] - c) * k)).join(",")})`;
  }
  function syncFry(sess) {
    const [pMin, pMax] = sess.spec.perfectRange;
    for (const p of sess.pieces) {
      if (p.out != null) continue;
      p.el.style.setProperty("--fry-c", fryColor(p.v));
      p.el.classList.toggle("is-gold", p.v >= pMin && p.v <= pMax);
    }
  }

  /** 붓기: 누른 실제 시간으로 채운 양을 계산해 게이지·퍼센트를 갱신한다 (프레임 수와 무관) */
  function syncPourFill(sess) {
    if (!sess || sess.mode !== "pour" || sess.done || !sess.holding) return;
    const speed = (sess.spec.cookSpeed || 0.65) * 100;
    sess.fill = Math.min(100, sess.fillAtStart + speed * Math.max(0, performance.now() - sess.holdStart) / 1000);
    sess.liquid.style.height = `${sess.fill.toFixed(1)}%`;
    sess.pctLabel.textContent = `${Math.round(sess.fill)}%`;
    const [gMin, gMax] = sess.spec.goodRange;
    const [pMin, pMax] = sess.spec.perfectRange;
    sess.pctLabel.dataset.zone = sess.fill >= pMin && sess.fill <= pMax ? "perfect" : sess.fill >= gMin && sess.fill <= gMax ? "good" : "";
    if (sess.fill >= 99) {
      sess.holding = false;
      clearInterval(sess.pourTimer);
      finishCookingMinigame("miss", "컵이 넘쳤어요", "drop");
    }
  }

  window.addEventListener("pointerup", () => {
    if (cookSession?.mode === "pour" && cookSession.holding && !cookSession.done) {
      cookSession.releasePour();
    }
  });
  window.addEventListener("pointercancel", () => {
    if (cookSession?.mode === "pour" && cookSession.holding && !cookSession.done) {
      cookSession.releasePour();
    }
  });
  // 데스크톱 키보드 연속 이동(WASD/방향키) + 주변 상호작용(Space/E) + ESC 닫기
  const pressedKeys = new Set();
  const MOVE_KEY_MAP = {
    KeyW: [0, -1], ArrowUp: [0, -1],
    KeyS: [0, 1], ArrowDown: [0, 1],
    KeyA: [-1, 0], ArrowLeft: [-1, 0],
    KeyD: [1, 0], ArrowRight: [1, 0],
  };
  const isTextInputFocused = () => {
    const el = document.activeElement;
    if (!el) return false;
    const tag = el.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
  };
  /** 알바가 이미 맡은 작업을 눌렀을 때 안내 (사용자 지시 12-06: 중복 처리 잠금) */
  // 알바가 맡은 일을 눌렀을 때: 누가 무엇을 하는 중인지 말풍선과 같은 아이콘으로 알려 준다 (뮤즈 검수 12-07)
  const STAFF_BUSY_NOTE = {
    bear_cleaner: { verb: "치우는 중이에요", icon: "paw" },
    cat_server: { verb: "서빙하는 중이에요", icon: "cat" },
    tech_squirrel: { verb: "고치는 중이에요", icon: "wrench" },
  };
  function staffBusyNotice(type, seatId) {
    const name = STAFF_TYPES.find((t) => t.id === type)?.name || "알바";
    const note = STAFF_BUSY_NOTE[type] || { verb: "처리 중이에요", icon: "pin" };
    const text = `${josa(name, "이/가")} ${note.verb}`;
    const s = seatId ? getSeatDef(seatId) : null;
    if (s) spawnFloat(s.x, s.y - 24, text, "gold", note.icon);
    // 자리 위 글씨만으로는 놓치기 쉬워 토스트도 함께 띄운다 (뮤즈 재검수 12-07). 연타해도 1.2초에 한 번만
    const nowMs = Date.now();
    if (nowMs - lastStaffBusyToastAt < 1200) return;
    lastStaffBusyToastAt = nowMs;
    spawnToast(`${text}. 사장님은 다른 일 하셔도 돼요`, note.icon);
  }
  let lastStaffBusyToastAt = 0;
  function bossTaskOrNotice(task) {
    const act = assignBossTask(state, task);
    if (!act.ok && act.reason === "staff") staffBusyNotice(act.staff, task.seatId);
    return act;
  }

  function triggerOrderFlow(seatId) {
    const ss = state.seatStates[seatId];
    if (!ss || ss.need !== "order") return false;
    const busy = staffHandlingSeat(state, seatId, "order");
    if (busy) { staffBusyNotice(busy, seatId); return false; }
    // 이미 매점 조리대 바로 앞이면 즉시 조리 미니게임, 멀리 있으면 매점으로 먼저 이동
    if (Math.hypot(KITCHEN_ANCHOR.x - state.boss.x, KITCHEN_ANCHOR.y - state.boss.y) <= 44) {
      return startCookingMinigame(seatId);
    }
    const res = bossTaskOrNotice({ kind: "cook_order", seatId });
    if (res.ok) playChime("tap");
    return res.ok;
  }

  /**
   * 구역 구매는 영업 준비 중에만, 그리고 같은 카드를 한 번 더 눌러야 산다 (사용자 제보 12-06: 서빙·청소하다 잘못 눌러 돈이 써짐).
   * true 를 돌려주면 이번 탭에서 실제 구매를 진행한다.
   */
  /** 큰돈 확정 공통: 조건을 보고 밀어서 확인 창을 띄운다. 밀기를 마친 순간 조건을 한 번 더 보고 run() */
  function slideToSpend(guard, title, cost, slideLabel, run) {
    if (!guard()) return false;
    slideConfirm(title, [`${cost.toLocaleString("ko-KR")}G를 쓰면 ${(state.gold - cost).toLocaleString("ko-KR")}G가 남아요.`], slideLabel, () => { if (guard()) run(); });
    return false;
  }
  // 1층 구역 구매: 영업 준비 중에만, 밀어서 확정 (run = 확정 뒤 실제 구매)
  function confirmZoneBuy(zoneId, x, y, run) {
    const z = ZONES.find((zz) => zz.id === zoneId);
    if (!z) return false;
    const guard = () => {
      if (scenarioRule(state, "noZone")) { spawnToast("이 시나리오에서는 구역을 늘릴 수 없어요", "warn"); return false; }
      if (state.dayPhase === "open") { spawnFloat(x, y, "구역 구매는 영업 준비 시간에 할 수 있어요", "gold", "lock"); return false; }
      if (state.gold < z.cost) { spawnFloat(x, y, "골드가 부족해요", "heart"); return false; }
      return true;
    };
    return slideToSpend(guard, `${josa(z.name, "을/를")} 살까요?`, z.cost, "밀어서 구매하기", run);
  }

  // 3층 등급 전용 구역도 같은 규칙: 영업 준비 중에만, 밀어서 확정해야 짓는다
  function confirmRankZoneBuild(zoneId, x, y, run) {
    const z = RANK_FLOOR_BY_ID[zoneId];
    if (!z) return false;
    const chk = canBuildRankZone(state, zoneId);
    if (chk.reason === "rank") { spawnFloat(x, y, `${z.rankName} 등급이 되면 지을 수 있어요`, "gold", "lock"); return false; }
    if (!chk.ok && chk.reason !== "gold") return false;
    const guard = () => {
      if (state.dayPhase === "open") { spawnFloat(x, y, "공사는 영업 준비 시간에 할 수 있어요", "gold", "lock"); return false; }
      if (state.gold < z.cost) { spawnFloat(x, y, "골드가 부족해요", "heart"); return false; }
      return true;
    };
    return slideToSpend(guard, `${z.name} 공사를 시작할까요?`, z.cost, "밀어서 공사 시작", run);
  }
  // 3층 증설(스튜디오 부스 +2 · 아레나 관람석 +8): 영업 준비 중에만, 밀어서 확정
  function confirmRankExpand(zoneId, x, y, run) {
    const z = RANK_FLOOR_BY_ID[zoneId];
    const info = rankExpandInfo(state, zoneId);
    if (!z || !info || info.maxed) return false;
    const guard = () => {
      if (state.dayPhase === "open") { spawnFloat(x, y, "증설은 영업 준비 시간에 할 수 있어요", "gold", "lock"); return false; }
      if (state.gold < info.cost) { spawnFloat(x, y, "골드가 부족해요", "heart"); return false; }
      return true;
    };
    const what = zoneId === "streaming_studio" ? `방송 부스를 ${info.step}개` : `관람석을 ${info.step}석`;
    return slideToSpend(guard, `${what} 늘릴까요?`, info.cost, "밀어서 늘리기", run);
  }
  function expandRankZoneNow(zoneId) {
    const res = expandRankZone(state, zoneId);
    if (res.ok) { flushEvents(); persistLocalSave(state); renderHud(); renderSheet(); playChime("level"); }
    return res.ok;
  }
  function buildRankZoneNow(zoneId) {
    const res = buildRankZone(state, zoneId);
    if (res.ok) { flushEvents(); persistLocalSave(state); renderHud(); playChime("level"); }
    return res.ok;
  }

  // 좌석 증설: 영업 준비 중에만, 밀어서 확정
  function confirmSeatExpand(zoneId, x, y, run) {
    const info = seatExpansionInfo(state, zoneId);
    if (!info || info.maxed) return false;
    const guard = () => {
      if (state.dayPhase === "open") { spawnFloat(x, y, "좌석 증설은 영업 준비 시간에 할 수 있어요", "gold", "lock"); return false; }
      if (state.gold < info.cost) { spawnFloat(x, y, "골드가 부족해요", "heart"); return false; }
      return true;
    };
    const zName = ZONES.find((zz) => zz.id === zoneId)?.name || "";
    return slideToSpend(guard, `${zName ? `${zName}에 ` : ""}자리를 ${info.seats.length}석 늘릴까요?`, info.cost, "밀어서 늘리기", run);
  }

  let lastNoTargetTip = 0;
  function interactNearest() {
    const target = findNearestInteractable(state);
    if (!target) {
      const tNow = performance.now();
      if (tNow - lastNoTargetTip > 1800) {
        lastNoTargetTip = tNow;
        spawnFloat(state.boss.x, state.boss.y - 24, "근처에 할 일이 없어요", "gold", "pin");
      }
      return false;
    }
    if (target.kind === "fusebox") {
      if (target.dist <= 44) return startFuseMinigame();
      return assignBossTask(state, { kind: "fusebox" }).ok;
    }
    if (target.kind === "checkout") {
      if (target.dist <= 44) {
        const res = resolveCounterCheckout(state, { byStaff: false });
        if (res.ok) { renderer.queueBossPose("serve_clean"); flushEvents(); persistLocalSave(state); renderHud(); renderQuests(); }
        return res.ok;
      }
      return assignBossTask(state, { kind: "checkout" }).ok;
    }
    if (target.kind === "stairs") {
      if (switchFloor(state, target.toFloor).ok) {
        renderer.resetSmartCamera();
        renderHud();
        playChime("tap");
        spawnToast(FLOOR_TOAST[target.toFloor] || FLOOR_TOAST[1], "star");
        return true;
      }
      return false;
    }
    if (target.kind === "rank-expand") {
      return confirmRankExpand(target.zoneId, target.x, target.y, () => expandRankZoneNow(target.zoneId));
    }
    if (target.kind === "rank-zone-build") {
      return confirmRankZoneBuild(target.zoneId, target.x, target.y, () => buildRankZoneNow(target.zoneId));
    }
    if (target.kind === "floor2-collect") {
      const res = collectFloor2Revenue(state, { bonus: true });
      if (res.ok) { flushEvents(); persistLocalSave(state); renderHud(); }
      return res.ok;
    }
    if (target.kind === "floor2-upgrade") {
      const res = upgradeFloor2Facility(state, target.facilityId);
      if (res.ok) { flushEvents(); persistLocalSave(state); renderHud(); }
      else if (res.reason === "gold") spawnFloat(target.x, target.y, "골드가 부족해요", "heart");
      return res.ok;
    }
    if (target.kind === "seat-task") {
      if (target.taskKind === "order") {
        return triggerOrderFlow(target.seatId);
      }
      // 시간 충전·원격으로 고치는 PC 문제·헤드셋 교체는 카운터를 거쳐야 하니 그 자리에서 바로 처리하지 않는다 (12-13)
      const ssT = state.seatStates[target.seatId];
      const inPlace = target.taskKind === "clean" || (target.taskKind === "repair" && issueDef(ssT?.repairKind).route === "seat");
      if (inPlace && target.dist <= 44) {
        const act = resolveSeatAction(state, target.seatId, { byStaff: false, skipMove: true });
        if (act.ok) {
          renderer.queueBossPose("serve_clean");
          flushEvents(); persistLocalSave(state); renderHud(); renderQuests();
          return true;
        }
      }
      const act = bossTaskOrNotice({ kind: target.taskKind, seatId: target.seatId });
      if (act.ok) playChime("tap");
      return act.ok;
    }
    if (target.kind === "npc") {
      showNpcDialogue(target.data);
      return true;
    }
    if (target.kind === "unlock-zone") {
      const zx = target.x, zy = target.y;
      return confirmZoneBuy(target.zoneId, zx, zy, () => {
        const res = unlockZone(state, target.zoneId);
        if (res.ok) { flushEvents(); persistLocalSave(state); renderHud(); renderQuests(); syncCloud("save"); }
        else if (res.reason === "gold") spawnFloat(zx, zy, "골드가 부족해요", "heart");
      });
    }
    return false;
  }

  const TAB_HOTKEYS = {
    Digit1: "build",
    Digit2: "menu",
    Digit3: "staff",
    Digit4: "wardrobe",
    Digit5: "board",
    Digit6: "stats",
    Digit7: "achv",
  };
  const isModalBlocking = () => {
    const onbEl = document.getElementById("tv2-onboarding");
    return Boolean((cookSession && !cookSession.done) || noticeOpen || ledgerOpen || castClose || state.closure || (onbEl && !onbEl.hidden));
  };

  // 붓기를 누른 채 창·탭을 벗어나면 뗀 신호가 안 와서 돌아왔을 때 컵이 넘쳐 있었다 → 판정 없이 붓기만 멈춘다 (다시 누르면 이어서 붓는다)
  const pausePour = () => {
    const cs = cookSession;
    if (!cs || cs.mode !== "pour" || cs.done || !cs.holding) return;
    syncPourFill(cs);
    if (cs.done) return;
    cs.holding = false;
    clearInterval(cs.pourTimer);
    const btn = document.querySelector("#tv2-cook-stage .tv2-cook-action-btn");
    if (btn) { btn.classList.remove("is-holding"); setIconLabel(btn, "ice", "꾹 눌러서 붓기 (Space)"); }
  };
  document.addEventListener("visibilitychange", () => { if (document.hidden) pausePour(); });
  window.addEventListener("blur", () => { pressedKeys.clear(); pausePour(); });
  window.addEventListener("keydown", (e) => {
    // 오락기 게임 창이 열려 있으면 키 입력은 게임 몫 (Space·방향키가 사장님 이동·상호작용으로 새지 않게, ESC 는 창이 닫는다)
    if (arcadeGameOpen()) { pressedKeys.clear(); return; }
    if (tourEl) { pressedKeys.clear(); return; } // 화면 안내 중엔 게임 단축키를 쉰다
    if (noticeLocked) return;
    if (e.key === "Escape") {
      if (ledgerOpen) { e.preventDefault(); if (!e.repeat) dismissLedger(); return; }
      if (cookSession && !cookSession.done) { e.preventDefault(); closeCookingMinigame(); return; }
      if (fuseSession && !fuseSession.done) { e.preventDefault(); closeFuseMinigame(); return; }
      if (noticeOpen && !state.closure) { e.preventDefault(); hideNotice(); return; }
      if (activeNpc) { e.preventDefault(); closeDialogue(); return; }
      if (activeTab) { e.preventDefault(); closeSheet(); return; }
      if (decoration) { e.preventDefault(); exitBuildMode(); return; }
      if (!isModalBlocking() && !isTextInputFocused()) {
        e.preventDefault();
        openSheet("settings");
      }
      return;
    }
    if (fuseSession) {
      return; // 스위치는 버튼이라 Tab·Enter 로 누른다 (초점 따라 손전등이 비춤)
    }
    if (cookSession && !cookSession.done) {
      if (cookSession.mode === "timing" && (e.code === "Space" || e.key === "Enter")) {
        e.preventDefault();
        cookSession.triggerStop();
      } else if (cookSession.mode === "pour" && e.code === "Space" && !e.repeat) {
        e.preventDefault();
        cookSession.startPour();
      } else if (cookSession.mode === "fry" && (e.key === "1" || e.key === "2" || e.key === "3")) {
        e.preventDefault();
        cookSession.pickFry(Number(e.key) - 1);
      } else if (cookSession.mode === "sequence" && (e.key === "1" || e.key === "2" || e.key === "3")) {
        e.preventDefault();
        cookSession.tapSlot(Number(e.key) - 1);
      }
      return;
    }
    if (isTextInputFocused() || isModalBlocking()) return;
    if (!e.repeat && TAB_HOTKEYS[e.code]) {
      e.preventDefault();
      openSheet(TAB_HOTKEYS[e.code]);
      return;
    }
    if (!e.repeat && e.code === "KeyB") {
      e.preventDefault();
      if (decoration) exitBuildMode();
      else openSheet("build");
      return;
    }
    if (isOverlayOpen()) return;
    if (decoration) {
      if (e.code === "KeyR" && !e.repeat) {
        e.preventDefault();
        rotateFurnitureDraft();
      }
      return;
    }
    if (MOVE_KEY_MAP[e.code]) {
      e.preventDefault();
      const firstPress = !pressedKeys.has(e.code);
      pressedKeys.add(e.code);
      if (firstPress && !e.repeat) {
        const [vx, vy] = MOVE_KEY_MAP[e.code];
        if (moveBossByVector(state, vx, vy, 0.055)) {
          state.boss.movingUntil = performance.now() + 140;
        }
      }
      return;
    }
    if ((e.code === "Space" || e.code === "KeyE") && !e.repeat) {
      e.preventDefault();
      interactNearest();
    }
  });
  window.addEventListener("keyup", (e) => {
    pressedKeys.delete(e.code);
    if (!cookSession || cookSession.done) return;
    if (cookSession.mode === "pour" && e.code === "Space" && cookSession.holding) {
      e.preventDefault();
      cookSession.releasePour();
    }
  });
  document.getElementById("tv2-cook-close")?.addEventListener("click", closeCookingMinigame);
  document.getElementById("tv2-cook")?.addEventListener("click", (e) => {
    if (e.target === e.currentTarget && cookSession && !cookSession.done) closeCookingMinigame();
  });
  document.getElementById("tv2-notice")?.addEventListener("click", (e) => {
    if (e.target === e.currentTarget && noticeOpen && !state.closure && !noticeLocked) hideNotice();
  });
  const backdropEl = document.getElementById("tv2-backdrop");
  backdropEl?.addEventListener("pointerdown", (e) => { e.stopPropagation(); });
  backdropEl?.addEventListener("click", (e) => {
    e.stopPropagation();
    if (activeNpc) closeDialogue();
    if (activeTab) closeSheet();
  });

  // 카메라 제스처: 한 손가락 드래그 = 이동, 두 손가락 = 핀치 줌, 휠 = 줌. 짧은 탭만 클릭으로 처리
  let tapStart = null;
  let lastFixedWarnAt = 0;
  const pointers = new Map();
  let gesture = null; // { kind: "drag" | "pinch", lastDist }

  const canvasPoint = (e) => {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const isOverlayOpen = () => Boolean(activeTab || activeNpc || cookSession || noticeOpen || ledgerOpen || castClose);

  // 3D 카메라: 우클릭 드래그 = 소폭 회전 (브라우저 메뉴 대신)
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  canvas.addEventListener("pointerdown", (e) => {
    if (isOverlayOpen()) return;
    if (e.pointerType === "mouse" && e.button === 2) {
      gesture = { kind: "rotate", x: e.clientX, y: e.clientY };
      tapStart = null;
      try { canvas.setPointerCapture(e.pointerId); } catch {}
      return;
    }
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      gesture = { kind: "pinch", lastDist: Math.hypot(a.x - b.x, a.y - b.y), midX: (a.x + b.x) / 2, midY: (a.y + b.y) / 2 };
      tapStart = null;
      return;
    }
    if (!e.isPrimary) return;
    let decoEntry = null;
    if (decoration && !decoration.preview && ["browse", "selected"].includes(decoration.action)) {
      const fHit = renderer.hitTest(e.clientX, e.clientY, true);
      const { wx, wy } = renderer.screenToWorld(e.clientX, e.clientY);
      decoEntry = (fHit?.uid && state.placedFurniture.find((f) => f.uid === fHit.uid))
        || findPlacedFurnitureAt(state, wx, wy, 0.35);
    }
    tapStart = { id: e.pointerId, x: e.clientX, y: e.clientY, hit: renderer.hitTest(e.clientX, e.clientY), decoEntry };
    try { canvas.setPointerCapture(e.pointerId); } catch {}
  });

  canvas.addEventListener("pointermove", (e) => {
    if (gesture?.kind === "rotate") {
      renderer.rotateBy?.(e.clientX - gesture.x, e.clientY - gesture.y);
      gesture.x = e.clientX;
      gesture.y = e.clientY;
      return;
    }
    const prev = pointers.get(e.pointerId);
    if (prev) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (gesture?.kind === "pinch" && pointers.size >= 2) {
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const rect = canvas.getBoundingClientRect();
      const midX = (a.x + b.x) / 2, midY = (a.y + b.y) / 2;
      if (gesture.lastDist > 0) renderer.zoomAt(dist / gesture.lastDist, midX - rect.left, midY - rect.top);
      // 두 손가락을 함께 좌우·상하로 밀면 소폭 회전
      if (gesture.midX != null) renderer.rotateBy?.((midX - gesture.midX) * 0.6, (midY - gesture.midY) * 0.6);
      gesture.lastDist = dist;
      gesture.midX = midX;
      gesture.midY = midY;
      return;
    }
    if (decoration && tapStart?.decoEntry) {
      const moved = Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y);
      const { wx, wy } = renderer.screenToWorld(e.clientX, e.clientY);
      const tile = { tx: Math.floor(wx / TILE), ty: Math.floor(wy / TILE) };
      if (tapStart.draggingDeco || moved > 8) {
        if (!tapStart.draggingDeco) {
          const entry = tapStart.decoEntry;
          tapStart.draggingDeco = true;
          Object.assign(decoration, { uid: entry.uid, itemId: entry.itemId, action: "move", tile, rot: furnitureRotation(entry.rot) });
        } else {
          decoration.tile = tile;
        }
        renderBuildBar();
        return;
      }
    }
    if (prev && tapStart && renderer.getCameraInfo().canPan) {
      const moved = Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y);
      if (gesture?.kind === "drag" || moved > 8) {
        gesture = { kind: "drag" };
        renderer.panBy(e.clientX - prev.x, e.clientY - prev.y);
      }
    }
    if (decoration && e.pointerType === "mouse") {
      const { wx, wy } = renderer.screenToWorld(e.clientX, e.clientY);
      decoration.hover = { tx: Math.floor(wx / TILE), ty: Math.floor(wy / TILE) };
    }
  });

  const endPointer = (e) => {
    if (gesture?.kind === "rotate") {
      gesture = null;
      return true;
    }
    pointers.delete(e.pointerId);
    if (gesture?.kind === "pinch" && pointers.size < 2) {
      renderer.endZoomGesture();
      gesture = pointers.size ? { kind: "drag" } : null; // 남은 손가락은 드래그로만
      return true;
    }
    if (gesture?.kind === "drag") {
      if (!pointers.size) gesture = null;
      tapStart = null;
      return true;
    }
    return false;
  };

  canvas.addEventListener("pointercancel", (e) => {
    endPointer(e);
    if (tapStart?.id === e.pointerId) tapStart = null;
  });

  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    const p = canvasPoint(e);
    renderer.stepZoom(e.deltaY < 0 ? 1 : -1, p.x, p.y);
  }, { passive: false });

  canvas.addEventListener("pointerup", (e) => {
    if (isOverlayOpen()) {
      pointers.delete(e.pointerId);
      tapStart = null;
      return;
    }
    if (endPointer(e)) return;
    let upHit = null;
    const wasDraggingDeco = Boolean(tapStart?.draggingDeco);
    if (tapStart && tapStart.id === e.pointerId) {
      const moved = Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y);
      upHit = tapStart.hit;
      tapStart = null;
      if (!wasDraggingDeco && moved > 14) return;
    }

    // Clean Tap / Click Hit-Testing!
    const { wx, wy } = renderer.screenToWorld(e.clientX, e.clientY);
    if (decoration) {
      if (wasDraggingDeco) {
        const dropTile = { tx: Math.floor(wx / TILE), ty: Math.floor(wy / TILE) };
        decoration.tile = dropTile;
        const movedRes = moveFurniture(state, decoration.uid, dropTile.tx, dropTile.ty, decoration.rot);
        if (movedRes.ok) {
          finishDecorationChange();
          Object.assign(decoration, { action: "selected", tile: dropTile });
        } else if (movedRes.issue === "route") spawnToast("손님이 지나갈 길이 막혀요. 다른 자리에 놓아 주세요", "warn");
        renderBuildBar();
        return;
      }
      if (decoration.action === "place" || decoration.action === "move") {
        decoration.tile = { tx: Math.floor(wx / TILE), ty: Math.floor(wy / TILE) };
        renderBuildBar();
      } else if (!decoration.preview && decoration.action !== "sell") {
        const hit = renderer.hitTest(e.clientX, e.clientY, true);
        const entry = (hit?.uid && state.placedFurniture.find((f) => f.uid === hit.uid))
          || findPlacedFurnitureAt(state, wx, wy, 0.45);
        if (entry) {
          const { uid, itemId, tx, ty, rot } = entry;
          Object.assign(decoration, { uid, itemId, action: "selected", tile: { tx, ty }, rot: furnitureRotation(rot) });
          renderBuildBar();
        } else if (
          hit?.kind === "fixed_prop" || hit?.kind === "counter" || hit?.kind === "arcade"
          || (wx >= COUNTER_BOX.x && wx <= COUNTER_BOX.x + COUNTER_BOX.w && wy >= COUNTER_BOX.y && wy <= COUNTER_BOX.y + COUNTER_BOX.h)
        ) {
          if (decoration.action === "selected") selectFurniture();
          const nowMs = Date.now();
          if (nowMs - lastFixedWarnAt > 1600) {
            lastFixedWarnAt = nowMs;
            spawnToast("카운터·자판기·휴게 공간은 기본 시설이라 옮기거나 뺄 수 없어요", "warn");
          }
        } else if (decoration.action === "selected") {
          selectFurniture();
        }
      }
      return;
    }

    let hit = renderer.hitTest(e.clientX, e.clientY);
    if (!hit && upHit) hit = upHit;
    if (!hit && !upstairs() && (state.customers || []).length > 0) {
      const rect = canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      let bestCust = null;
      let bestDist = 30;
      for (const c of state.customers) {
        if (!c || c.state === "leaving") continue;
        const p = renderer.worldToScreen(c.x, c.y, 1.0);
        const d = Math.hypot(p.sx - sx, p.sy - sy);
        if (d <= bestDist) { bestDist = d; bestCust = c; }
      }
      if (bestCust) hit = { kind: "npc", data: bestCust };
    }
    if (hit?.kind === "zone-clean") {
      // 한 번 누르면 그 구역의 더러운 자리를 끝까지 차례로 치운다 (엔진 assignZoneClean)
      const act = assignZoneClean(state, hit.zoneId);
      if (act.ok) playChime("tap");
      else if (act.reason === "staff" || hit.staff) staffBusyNotice(act.staff || hit.staff, null);
      return;
    }
    if (hit?.kind === "staff-busy") {
      staffBusyNotice(hit.staff, null);
      return;
    }
    if (hit?.kind === "pan-to") {
      renderer.centerOn(hit.wx, hit.wy);
      return;
    }
    if (hit?.kind === "fusebox") {
      const act = assignBossTask(state, { kind: "fusebox" });
      if (act.ok) playChime("tap");
      return;
    }
    if (hit?.kind === "checkout") {
      const act = assignBossTask(state, { kind: "checkout" });
      if (act.ok) playChime("tap");
      return;
    }
    if (hit?.kind === "stairs") {
      if (switchFloor(state, hit.toFloor).ok) {
        renderer.resetSmartCamera();
        renderHud();
        playChime("tap");
        spawnToast(FLOOR_TOAST[hit.toFloor] || FLOOR_TOAST[1], "star");
      }
      return;
    }
    if (hit?.kind === "rank-expand") {
      confirmRankExpand(hit.zoneId, wx, wy, () => expandRankZoneNow(hit.zoneId));
      return;
    }
    if (hit?.kind === "rank-zone-build") {
      confirmRankZoneBuild(hit.zoneId, wx, wy, () => buildRankZoneNow(hit.zoneId));
      return;
    }
    if (hit?.kind === "floor2-collect") {
      if (collectFloor2Revenue(state, { bonus: true }).ok) {
        flushEvents(); persistLocalSave(state); renderHud();
      }
      return;
    }
    if (hit?.kind === "floor2-upgrade") {
      const res = upgradeFloor2Facility(state, hit.facilityId);
      if (res.ok) {
        flushEvents(); persistLocalSave(state); renderHud();
      } else if (res.reason === "gold") {
        spawnFloat(wx, wy, "골드가 부족해요", "heart");
      }
      return;
    }
    if (hit?.kind === "seat-task") {
      const ss = state.seatStates[hit.seatId];
      // 알바가 맡은(점선) 말풍선은 사장님 작업을 시도하지 않고 바로 안내한다 (뮤즈 재검수 12-07: 서빙 중 말풍선 무반응)
      if (hit.staff) { staffBusyNotice(hit.staff, hit.seatId); return; }
      if (ss?.need === "order") {
        if (!triggerOrderFlow(hit.seatId)) {
          const busy = staffHandlingSeat(state, hit.seatId, "order")
            || ((state.staffEntities || []).some((e) => e.type === "cat_server" && e.targetSeatId === hit.seatId) ? "cat_server" : null);
          if (busy) staffBusyNotice(busy, hit.seatId);
        }
        return;
      }
      const kind = ss?.need === "repair" ? "repair" : ss?.need === "extend" ? "extend" : (ss?.dirty && !ss?.occupantId ? "clean" : null);
      if (kind) {
        const act = bossTaskOrNotice({ kind, seatId: hit.seatId });
        if (act.ok) playChime("tap");
        else if (act.reason !== "staff" && hit.staff) staffBusyNotice(hit.staff, hit.seatId);
      } else if (hit.staff) staffBusyNotice(hit.staff, hit.seatId);
      return;
    }
    if (hit?.kind === "taxman") {
      // 문어 세무사를 누르면 경영 탭 세금 카드를 펼쳐서 보여 준다
      taxUi.open = true;
      openSheet("stats");
      requestAnimationFrame(() => {
        const card = document.querySelector("#tycoon-v2-root .tv2-tax");
        if (!card) return;
        (card.previousElementSibling || card).scrollIntoView({ block: "start", behavior: "auto" });
        card.classList.add("is-flash");
      });
      playChime("tap");
      return;
    }
    if (hit?.kind === "rival") {
      openSheet("stats");
      // 길 건너 건물을 누르면 경영 탭의 경쟁점 카드로 바로 내려가서 한 번 깜빡인다
      requestAnimationFrame(() => {
        const card = document.querySelector("#tycoon-v2-root .tv2-rival-card");
        if (!card) return;
        (card.previousElementSibling || card).scrollIntoView({ block: "start", behavior: "auto" });
        card.classList.add("is-flash");
      });
      playChime("tap");
      return;
    }
    if (hit?.kind === "arcade") {
      openSheet("arcade");
      playChime("tap");
      return;
    }
    if (hit?.kind === "seat-expand") {
      confirmSeatExpand(hit.zoneId, wx, wy, () => tryExpandSeats(hit.zoneId, wx, wy));
      return;
    }
    if (hit?.kind === "unlock-zone") {
      confirmZoneBuy(hit.zoneId, wx, wy, () => {
        const res = unlockZone(state, hit.zoneId);
        if (res.ok) { flushEvents(); persistLocalSave(state); renderHud(); renderQuests(); syncCloud("save"); }
        else if (res.reason === "gold") spawnFloat(wx, wy, "골드가 부족해요", "heart");
      });
      return;
    }
    if (hit?.kind === "npc") {
      showNpcDialogue(hit.data);
      return;
    }
    // 놓인 가구를 누르면 바로 「옮기기·팔기」로 가는 칩을 띄운다 (뮤즈 오후 제보: 재배치 진입 경로가 안 보임)
    if (!upstairs()) {
      const fPick = renderer.hitTest(e.clientX, e.clientY, true);
      const fEntry = (fPick?.uid && state.placedFurniture.find((f) => f.uid === fPick.uid))
        || findPlacedFurnitureAt(state, wx, wy, 0);
      if (fEntry) { showFurnitureChip(fEntry, e.clientX, e.clientY); return; }
    }
    // Tap walkable floor -> walk playable Boss character there via A* pathfinding!
    if (wx < 0 || wx > WORLD_W || wy < 0 || wy > WORLD_H) {
      spawnToast("매장 바닥을 누르면 그쪽으로 가요", "play");
      return;
    }
    assignBossMove(state, Math.max(24, Math.min(WORLD_W - 24, wx)), Math.max(56, Math.min(WORLD_H - 24, wy)));
  });

  // Bind UI Buttons (수동 일시정지/배속 및 전체/확대 토글 제거 · 3단계 일일 루프 & 층간 이동 연결)
  document.getElementById("tv2-floor-btn")?.addEventListener("click", () => {
    if (decoration) return;
    const to = nextFloor(state);
    if (switchFloor(state, to).ok) {
      renderer.resetSmartCamera();
      persistLocalSave(state);
      renderHud();
      playChime("tap");
      spawnToast(FLOOR_TOAST[to], "star");
    }
  });
  document.getElementById("tv2-open-shop-btn")?.addEventListener("click", () => {
    if (decoration || ledgerOpen || state.closure) return;
    if (state.dayPhase !== "prep") {
      requestDaySettlement();
      return;
    }
    // 낼 운영비가 있으면 영수증부터 보여 주고, 창 안의 버튼으로 영업을 시작한다 (12-09 사용자 「영수증 기입하는 것처럼」)
    if (openingDue(state) > 0) { showOpeningReceipt(); return; }
    beginBusinessDay();
  });
  /** 영업 시작 전 종이 영수증: 임대료·전기세·유지비·일급·대출 상환 → 합계 → 지금 골드 → 내고 남는 골드. 적힌 만큼만 빠진다 */
  function showOpeningReceipt() {
    if (noticeOpen || state.dayPhase !== "prep" || state.closure) return;
    const c = openingCosts(state);
    const left = Math.round(state.gold - c.total);
    showNotice("오늘 운영비 영수증", [], [
      { label: "취소" },
      // 버튼 글자는 짧게 고정 (금액은 바로 위 합계 줄에 있다. 후반 2,000 G 넘는 금액이 버튼 폭을 넘지 않게)
      { label: "영업 시작", cls: "is-mint", onClick: beginBusinessDay },
    ]);
    // 종이 영수증 (Lucian UX/UI Prompt #200 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#200)
    // 톱니 밑단·점선·그림자는 #200 그대로, 글꼴·색은 STYLE_GUIDE. 창이 뜰 때 줄이 위에서부터 한 번 찍힌다 (흔들림 줄이기면 바로 다 보임)
    const season = SEASONS[state.seasonIndex % SEASONS.length];
    const paper = mk("div", "tv2-paper tv2-open-receipt");
    let printed = 0;
    const put = (node) => { node.style.setProperty("--i", String(printed++)); paper.append(node); return node; };
    const line = (label, amount, cls = "", spent = true) => {
      const r = mk("div", `tv2-paper-line ${cls}`);
      r.append(mk("span", null, label), mk("b", null, spent ? spentG(amount) : fmtG(amount)));
      return put(r);
    };
    put(mk("h3", "tv2-paper-shop", state.shopName));
    put(mk("p", "tv2-paper-meta", `${season.name} ${state.day}일 오늘 운영비`));
    line(c.rent > 0 || c.fixed.grace.rent > 0 ? EXPENSE_LABELS.rent : `${EXPENSE_LABELS.rent} (개업 첫 3일 면제)`, c.rent);
    line(EXPENSE_LABELS.power, c.power);
    line(EXPENSE_LABELS.maint, c.maint);
    if (c.wage > 0) line(EXPENSE_LABELS.wage, c.wage);
    if (c.loan > 0) line(EXPENSE_LABELS.loan, c.loan);
    line("합계", c.total, "is-total");
    // 어제와 달라진 항목 한 줄 (시설을 늘린 날 유지비·전기세가 오른 이유가 보이게)
    const change = openingCostChange(state, c);
    if (change) {
      const sg = (n) => `${n > 0 ? "+" : "−"}${fmtG(Math.abs(n))}`;
      put(mk("p", "tv2-paper-meta", `어제보다 ${sg(change.total)} (${change.parts.map((x) => `${x.label.replace(/ \(.*\)$/, "")} ${sg(x.delta)}`).join(", ")})`));
    }
    line("지금 골드", state.gold, "is-sub", false);
    line("내고 남는 골드", left, left < 0 ? "is-loss" : "", false);
    // 팝업 = 종이 한 장 (12-09 사용자 「네모 안에 영수증을 넣지 말고 종이만」): 창 상자·제목줄은 감추고 버튼도 종이 안에 둔다
    const actions = document.getElementById("tv2-notice-actions");
    const foot = put(mk("div", "tv2-paper-actions"));
    foot.append(...(actions?.children || []));
    foot.lastElementChild?.setAttribute("aria-label", `영업 시작, 운영비 ${spentG(c.total)}`);
    document.getElementById("tv2-notice-body")?.replaceChildren(paper);
    document.getElementById("tv2-notice")?.classList.add("is-paper");
    foot.lastElementChild?.focus();
  }
  function beginBusinessDay() {
    if (decoration || ledgerOpen || state.closure || state.dayPhase !== "prep") return;
    const opened = startBusinessDay(state);
    if (!opened.ok) return;
    playChime("level");
    // 방학·대회가 오늘 시작하면 알려 준다 (뮤즈 4차 검수: 이름 붙은 달력 이벤트가 안 보임)
    for (const ev of calendarAhead(state, 1)[0]?.events || []) {
      if (calendarAhead(state, 1)[0].starts.includes(ev.id)) spawnToast(`오늘부터 ${ev.name}! ${CALENDAR_EVENTS[ev.id]?.desc || ""}`, ev.icon || "party");
    }
    persistLocalSave(state);
    renderHud();
    renderQuests();
    syncCloud("save");
    userSpeed = 1;
    spawnToast(`${state.day}일차 영업 시작!`, "play");
  }
  // 2호점 (화면 정리 5단계): 가게가 둘이면 가게 이름 옆 ▾ 가 보이고, 이름이나 ▾ 를 누르면 가게 목록 (사장님 정보 시트 대신)
  const shopListFrom = (e) => {
    if (state.scenario || shopCount(state) < 2) return;
    e.stopPropagation();
    openShopList();
  };
  document.getElementById("tv2-shop-name")?.addEventListener("click", shopListFrom);
  const shopSwitch = document.getElementById("tv2-shop-switch");
  shopSwitch?.addEventListener("click", shopListFrom);
  shopSwitch?.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") e.stopPropagation(); }); // 바깥 사장님 정보 카드의 Enter 처리로 새지 않게
  const profBtn = document.getElementById("tv2-profile-btn");
  if (profBtn) {
    profBtn.addEventListener("click", () => openSheet("profile"));
    profBtn.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openSheet("profile");
      }
    });
  }
  document.getElementById("tv2-settings-btn")?.addEventListener("click", () => openSheet("settings"));
  document.getElementById("tv2-sheet-settings")?.addEventListener("click", () => openSheet("settings"));
  /**
   * 길게 누르면 설명 (사용자 12-08 「길게 누르면 뜨게 해야지」): 시트 안에서 글을 줄이고 title 로 옮긴 설명
   * (견본 타일·가구·메뉴 카드 등)을 폰에서도 본다. 마우스는 원래 title 풍선이 있어 터치·펜만.
   * 0.45초 누르면 그 칸 위에 말풍선, 손을 떼도 2.5초 남고 다른 곳을 누르면 닫힌다. 길게 누른 뒤의 클릭(구매·미리보기)은 막는다.
   */
  (() => {
    const sheet = document.getElementById("tv2-sheet");
    if (!sheet) return;
    let timer = 0, startX = 0, startY = 0, swallow = false, tipEl = null, hideTimer = 0;
    const hide = () => { clearTimeout(hideTimer); tipEl?.remove(); tipEl = null; };
    const show = (el) => {
      hide();
      const text = el.getAttribute("title");
      if (!text) return;
      tipEl = mk("div", "tv2-longtip", text);
      tipEl.setAttribute("role", "tooltip");
      document.body.append(tipEl);
      const r = el.getBoundingClientRect();
      const tw = tipEl.offsetWidth, th = tipEl.offsetHeight;
      const left = Math.min(window.innerWidth - tw - 8, Math.max(8, r.left + r.width / 2 - tw / 2));
      const top = r.top - th - 8 >= 8 ? r.top - th - 8 : Math.min(window.innerHeight - th - 8, r.bottom + 8);
      tipEl.style.left = `${left}px`;
      tipEl.style.top = `${top}px`;
      navigator.vibrate?.(8);
    };
    sheet.addEventListener("pointerdown", (e) => {
      hide();
      swallow = false;
      if (e.pointerType === "mouse") return;
      const el = e.target.closest?.("#tv2-sheet-body [title]");
      if (!el) return;
      startX = e.clientX; startY = e.clientY;
      clearTimeout(timer);
      timer = setTimeout(() => { swallow = true; show(el); }, 450);
    });
    sheet.addEventListener("pointermove", (e) => {
      if (timer && Math.hypot(e.clientX - startX, e.clientY - startY) > 10) { clearTimeout(timer); timer = 0; }
    });
    const end = () => { clearTimeout(timer); timer = 0; if (tipEl) hideTimer = setTimeout(hide, 2500); };
    sheet.addEventListener("pointerup", end);
    sheet.addEventListener("pointercancel", end);
    sheet.addEventListener("click", (e) => { if (swallow) { e.preventDefault(); e.stopPropagation(); swallow = false; } }, true);
    sheet.addEventListener("contextmenu", (e) => { if (e.target.closest?.("#tv2-sheet-body [title]")) e.preventDefault(); });
    document.getElementById("tv2-sheet-body")?.addEventListener("scroll", hide, { passive: true });
  })();
  // 영상 보고 혜택 (12-15 사용자 「디자인 위계」): 배치, 경영 탭에서 빼고 위쪽 보기, 설정 버튼 옆 작은 선물 버튼 하나로
  const promoBtn = document.getElementById("tv2-promo-btn");
  if (promoBtn && ADS_ENABLED) {
    promoBtn.addEventListener("click", () => openSheet("ads"));
    // 개인정보처리방침 시행(한국 12-22 0시) 전에는 숨겨 두고, 게임을 켜 둔 채 그 시각이 지나면 보인다
    const showPromo = () => { promoBtn.hidden = !promoReady(); return !promoBtn.hidden; };
    if (!showPromo()) {
      const t = setInterval(() => { if (showPromo()) clearInterval(t); }, 60_000);
    }
  }
  document.getElementById("tv2-view-btn")?.addEventListener("click", (e) => {
    hideBadges = !hideBadges;
    e.currentTarget.setAttribute("aria-pressed", String(hideBadges));
    const lbl = e.currentTarget.querySelector("span");
    if (lbl) lbl.textContent = hideBadges ? "보기 중" : "보기";
    spawnToast(hideBadges ? "보기 모드 켜짐" : "보기 모드 꺼짐", "eye");
  });
  rootEl?.addEventListener("click", (e) => {
    const button = e.target.closest("button");
    if (button && !button.disabled && performance.now() - lastChime > 60) playChime("tap");
  });
  document.getElementById("tv2-status")?.addEventListener("click", () => { toggleNowPanel(); playChime("tap"); });
  document.getElementById("tv2-quest-head")?.addEventListener("click", () => {
    toggleNowPanel(false);
    renderQuests();
  });
  document.querySelectorAll("[data-tab]").forEach((t) => t.addEventListener("click", () => onDockTab(t)));
  document.getElementById("tv2-sheet-close")?.addEventListener("click", closeSheet);
  document.addEventListener("keydown", trapSheetFocus);
  window.addEventListener("resize", () => syncDockPill(true));

  document.getElementById("tv2-dlg-close")?.addEventListener("click", closeDialogue);
  document.getElementById("tv2-peak")?.addEventListener("click", () => { openSheet("stats"); playChime("tap"); });
  document.getElementById("tv2-occasion")?.addEventListener("click", () => { openSheet(state.scenario ? "stats" : "occasions"); playChime("tap"); });
  document.getElementById("tv2-dlg-hearts")?.addEventListener("click", () => {
    if (!activeNpc) return;
    const f = state.friendships[activeNpc.townId] || { hearts: 1, talkedDay: 0, giftedDay: 0 };
    const idx = Math.max(0, Math.min(HEART_REACTIONS.length - 1, (f.hearts || 1) - 1));
    npcReply.set(activeNpc, `${HEART_REACTIONS[idx]} (친밀도 ${Math.min(5, f.hearts)}/5)`);
    document.getElementById("tv2-dlg-text").textContent = npcReply.get(activeNpc);
    const heartsEl = document.getElementById("tv2-dlg-hearts");
    if (heartsEl) {
      heartsEl.classList.remove("is-pop");
      void heartsEl.offsetWidth;
      heartsEl.classList.add("is-pop");
    }
    playChime("heart");
    renderer.spawnFx("heart", activeNpc.x, activeNpc.y - 24);
    spawnFloat(activeNpc.x, activeNpc.y - 30, `친밀도 ${Math.min(5, f.hearts)}/5`, "heart", "heart");
  });
  document.getElementById("tv2-dlg-talk")?.addEventListener("click", () => {
    if (!activeNpc) return;
    const res = talkToNpc(state, activeNpc.townId);
    if (!res.firstToday) {
      showNpcDialogue(activeNpc);
      return;
    }
    renderer.queueBossPose("happy_chat");
    npcReply.set(activeNpc, `"${chatterLine(state, activeNpc, { salt: 1 }).text}" 친밀도 ${res.hearts}/5`);
    flushEvents(); persistLocalSave(state); renderHud(); renderQuests(); showNpcDialogue(activeNpc);
  });
  document.getElementById("tv2-dlg-gift")?.addEventListener("click", () => {
    if (!activeNpc) return;
    const res = giftNpc(state, activeNpc.townId);
    if (res.ok) {
      renderer.queueBossPose("happy_chat");
      npcReply.set(activeNpc, `"헐 이거 저 주시는 거예요? 감동…" 친밀도 ${res.hearts}/5`);
      flushEvents(); persistLocalSave(state); renderHud(); renderQuests(); showNpcDialogue(activeNpc);
    }
  });
  function dismissLedger() {
    hideLedgerModal();
    renderHud();
    document.getElementById("tv2-open-shop-btn")?.focus();
  }
  document.getElementById("tv2-ledger-close")?.addEventListener("click", dismissLedger);
  document.getElementById("tv2-ledger")?.addEventListener("click", (e) => {
    if (e.target === e.currentTarget) dismissLedger();
  });
  document.getElementById("tv2-ledger")?.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); dismissLedger(); return; }
    if (e.key === "Enter" && !e.target?.closest("button")) {
      e.preventDefault();
      document.getElementById("tv2-ledger-next")?.click();
      return;
    }
    if ((e.code === "Space" || e.key === " ") && !e.target?.closest("button")) {
      e.preventDefault();
      e.stopPropagation();
      document.getElementById("tv2-ledger-next")?.click();
      return;
    }
    if (e.key !== "Tab") return;
    e.preventDefault();
    const close = document.getElementById("tv2-ledger-close");
    const next = document.getElementById("tv2-ledger-next");
    (document.activeElement === close ? next : close).focus();
  });
  document.getElementById("tv2-ledger-next")?.addEventListener("click", () => {
    if (!ledgerOpen || state.dayPhase !== "closing" || state.closure) return;
    hideLedgerModal();
    const res = completeDay(state, { nextPhase: "prep" });
    afterDayClosed(res);
  });
  /** 하루를 넘긴 뒤 공통 처리 (영업 마감 정산 · 쉬는 날 집에 가기) */
  function afterDayClosed(res) {
    flushEvents(); persistLocalSave(state); renderHud(); renderQuests(); renderAchvBadge();
    syncCloud("save").then((ok) => { if (ok) refreshCloudRankings(true); });
    if (res.closure) showClosure();
    else if (state.scenario && res.scenario && res.scenario.status !== "playing") announceScenario(res.scenario);
    else if (state.gold < 0) showDebtWarning();
    else if (!showAwards()) document.getElementById("tv2-open-shop-btn")?.focus();
    if (!res.closure) {
      renderer.resetSmartCamera();
      const names = (res.absentNext || []).map((id) => STAFF_TYPES.find((s) => s.id === id)?.name).filter(Boolean);
      if (names.length) spawnFloat(400, 220, `과로로 오늘 결근: ${names.join(", ")}`, "heart");
      if (res.wastedUnits) spawnFloat(400, 250, `디저트 재고 ${res.wastedUnits}개 폐기`, "heart");
      announceOccasions(res.occasions);
      const shiftGame = gameDef(res.trendShift?.game);
      if (shiftGame) spawnFloat(400, 280, `깜짝 유행! 오늘은 ${shiftGame.name} 손님이 몰려요`, "level");
      if (res.trendChanged) {
        const hot = gameDef(state.market.trend.hot);
        const rising = gameDef(state.market.trend.rising);
        if (hot) spawnToast(`이번 주 유행은 ${hot.name} (PC Lv.${hot.minTier})${rising ? `, 뜨는 중은 ${rising.name}` : ""}`, "star");
      }
    }
    lastPartKey = "";
  }

  // ── 쉬는 날 (12-13 사용자 「주변 상가로 힐링하는 날」) ──
  /** 쉬는 날 선택 창 (12-13 사용자 「선택지가 너무 안 보여」): 아래에 큰 그림 카드 3장 + 집에 가기 */
  let holPanelKey = "";
  function renderHolidayPanel() {
    const root = document.getElementById("tycoon-v2-root") || document.body;
    let panel = document.getElementById("tv2-hol-panel");
    const show = onHoliday(state) && !decoration && !activeTab && !document.querySelector(".tv2-hol-photo");
    if (!show) { if (panel) panel.hidden = true; holPanelKey = ""; return; }
    const t = state.meta.holiday.today;
    const left = placesLeft(state).map((p) => p.id);
    const key = `${t.day}:${t.visited.join(",")}:${left.join(",")}`;
    if (panel && !panel.hidden && key === holPanelKey) return;
    holPanelKey = key;
    if (!panel) {
      panel = mk("div", "tv2-hol-panel");
      panel.id = "tv2-hol-panel";
      panel.setAttribute("role", "region");
      panel.setAttribute("aria-label", "쉬는 날 들를 곳");
      root.append(panel);
    }
    panel.hidden = false;
    const done = left.length === 0;
    const head = mk("div", "tv2-hol-panel-head");
    head.append(mk("b", null, done ? "오늘은 여기까지" : "오늘 어디 갈까요?"), mk("span", null, `${t.visited.length} / ${HOLIDAY.visits}곳`));
    const grid = mk("div", "tv2-hol-picks");
    for (const p of HOLIDAY_PLACES) {
      const went = t.visited.includes(p.id);
      const b = mk("button", "tv2-hol-pick" + (went ? " is-went" : ""));
      b.type = "button";
      b.disabled = !left.includes(p.id);
      const art = mk("div", "tv2-hol-pick-art");
      art.innerHTML = HOLIDAY_ART[p.id] || "";
      b.append(art, mk("span", null, went ? `${p.name} 다녀왔어요` : p.name));
      b.addEventListener("click", () => visitHolidayPlace(p.id));
      grid.append(b);
    }
    const home = mk("button", "tv2-btn tv2-hol-home" + (done ? " is-primary" : ""), "집에 가기");
    home.type = "button";
    home.addEventListener("click", () => endHolidayDay());
    panel.replaceChildren(head, grid, home);
  }
  function askHoliday() {
    if (!canTakeHoliday(state)) return;
    showNotice("오늘은 쉬는 날로 할까요?", [
      "가게 문을 닫고 동네 가게 2곳을 들러요. 들른 곳마다 휴일 앨범에 사진이 남아요.",
      "운영비가 들지 않고, 장부와 연속 흑자 기록도 그대로예요.",
    ], [
      { label: "취소" },
      { label: "쉬기", cls: "is-mint", onClick: () => {
        if (!startHoliday(state).ok) return;
        playChime("tap");
        persistLocalSave(state);
        renderHud();
        renderHolidayPanel();
      } },
    ]);
  }
  let holPhotoClose = null, holPhotoTimer = 0;
  function visitHolidayPlace(placeId) {
    const p = placeDef(placeId);
    if (!p || holPhotoTimer || holPhotoClose) return; // 사진 창이 뜨는 중이거나 떠 있으면 다음 곳을 받지 않는다 (연타 방지)
    const res = visitPlace(state, placeId, { avatar: state.avatar, catBoss: bossSkin(state) === "cat", parts: equippedParts(state) });
    if (!res.ok) return;
    const lot = STREET.lots.find((l) => l.id === p.lot);
    if (lot) { const w = sceneToWorld((lot.x0 + lot.x1) / 2, (lot.z0 + lot.z1) / 2); renderer.centerOn(w.x, w.y, { free: true }); }
    playChime("tap");
    persistLocalSave(state);
    renderHud();
    const still = document.documentElement.classList.contains("tv2-reduce-fx") || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    holPhotoTimer = setTimeout(() => { holPhotoTimer = 0; if (onHoliday(state)) showHolidayPhoto(res.photo, { fresh: true, left: res.left }); }, still ? 0 : 450);
    if (res.gotTowel) spawnToast("목욕탕에서 양머리 수건과 목욕 가운을 받았어요. 꾸미기에서 입어 볼 수 있어요", "gift");
  }
  function endHolidayDay() {
    if (!onHoliday(state)) return;
    if (holPhotoTimer) { clearTimeout(holPhotoTimer); holPhotoTimer = 0; } // 뜨려던 사진은 하루가 끝났으니 띄우지 않는다
    finishHoliday(state);
    const res = completeDay(state, { nextPhase: "prep", holiday: true });
    afterDayClosed(res);
    spawnToast("푹 쉬었어요. 이제 다시 영업 준비해요", "moon");
  }
  /** 휴일 사진 한 장: 장면 그림 위에 그날 옷차림의 사장님 (크게) */
  function holidayPhotoEl(photo, { w = 192, h = 256 } = {}) {
    const frame = mk("div", "tv2-hol-frame");
    const art = mk("div", "tv2-hol-art");
    art.innerHTML = HOLIDAY_ART[photo.place] || "";
    // 앨범을 열 때 여러 장을 한 번에 구워 멈추지 않게 드레스룸과 같은 나눠 그리기를 쓴다
    const slot = mk("div", "tv2-hol-boss");
    fillChibiThumb(slot, photo.avatar || DEFAULT_AVATAR, { role: "boss", catBoss: photo.catBoss, framing: "full", w, h, cosmeticParts: photo.parts || [] });
    frame.append(art, slot);
    return frame;
  }
  function showHolidayPhoto(photo, { fresh = false, left = 0 } = {}) {
    const p = placeDef(photo.place);
    if (!p) return;
    holPhotoClose?.(); // 앞 사진 창은 키 처리까지 같이 닫는다
    const wrap = mk("div", "tv2-hol-photo");
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-label", `${p.name} 휴일 사진`);
    const card = mk("div", "tv2-hol-card");
    const cap = mk("div", "tv2-hol-cap");
    cap.append(mk("b", null, p.name), mk("span", null, `${photo.day}일차`));
    const acts = mk("div", "tv2-hol-acts");
    const close = () => { wrap.remove(); document.removeEventListener("keydown", onKey, true); if (holPhotoClose === close) holPhotoClose = null; renderHolidayPanel(); };
    const onKey = (e) => { if (e.key === "Escape") { e.stopPropagation(); close(); } };
    const ok = mk("button", "tv2-btn", fresh && left > 0 ? "다음 곳 고르기" : "닫기");
    ok.type = "button";
    ok.addEventListener("click", close);
    acts.append(ok);
    if (fresh && left === 0) {
      const home = mk("button", "tv2-btn is-mint", "집에 가기");
      home.type = "button";
      home.addEventListener("click", () => { close(); endHolidayDay(); });
      acts.append(home);
    }
    card.append(holidayPhotoEl(photo), cap, mk("p", "tv2-hol-line", p.line), acts);
    wrap.append(card);
    wrap.addEventListener("click", (e) => { if (e.target === wrap) close(); });
    document.addEventListener("keydown", onKey, true);
    (document.getElementById("tycoon-v2-root") || document.body).append(wrap);
    holPhotoClose = close; // 창이 붙은 뒤에만 (그림을 만들다 실패하면 다음 곳을 영영 못 고르는 일이 없게)
    renderHolidayPanel();
    ok.focus();
  }
  /** 프로필 탭: 휴일 앨범 (최근 12장, 누르면 크게) */
  function holidayAlbumSection() {
    const box = mk("div", "tv2-hol-album");
    const all = holidayAlbum(state);
    box.append(mk("h3", "tv2-section-title", `휴일 앨범 ${all.length}장`));
    if (!all.length) {
      box.append(mk("p", "tv2-pl-note", "일요일 오픈 준비 때 「오늘은 쉬기」를 고르면 들른 곳마다 사진이 남아요."));
      return box;
    }
    const grid = mk("div", "tv2-hol-grid");
    for (const photo of all.slice(-12).reverse()) {
      const b = mk("button", "tv2-hol-thumb");
      b.type = "button";
      b.setAttribute("aria-label", `${placeDef(photo.place)?.name || ""} ${photo.day}일차 사진`);
      b.append(holidayPhotoEl(photo, { w: 96, h: 128 }));
      b.addEventListener("click", () => showHolidayPhoto(photo));
      grid.append(b);
    }
    box.append(grid);
    return box;
  }

  // Grand Opening Onboarding Card (§3: 5파츠 개별 커스터마이징 · 랜덤 · 직관적 이름 입력 & 실시간 프리뷰)
  const onb = document.getElementById("tv2-onboarding");
  if (needsOnboarding && onb) {
    let obCfg = normalizeAvatarCode(state.avatar, 0);
    let headIdx = Math.max(0, HEAD_PRESETS.findIndex((p) => p.skin === obCfg.skin && (p.skin !== 0 || p.hair === obCfg.hair)));
    let accIdx = Math.max(0, ACC_PRESETS.findIndex((p) => p.headset === obCfg.headset && p.accessory === obCfg.accessory));
    let obAnim = null;

    const shopInput = document.getElementById("tv2-ob-shop");
    const ownerInput = document.getElementById("tv2-ob-owner");
    const shopCount = document.getElementById("tv2-ob-shop-count");
    const ownerCount = document.getElementById("tv2-ob-owner-count");
    const shopMsg = document.getElementById("tv2-ob-shop-msg");
    const ownerMsg = document.getElementById("tv2-ob-owner-msg");
    const signboardEl = document.getElementById("tv2-ob-signboard");
    const nametagEl = document.getElementById("tv2-ob-nametag");
    const startBtn = document.getElementById("tv2-ob-start");
    const partsBox = document.getElementById("tv2-ob-parts");

    const drawOb = () => {
      const c = document.getElementById("tv2-onboard-canvas");
      if (!c) return;
      if (obAnim && idleChibi === obAnim) obAnim.draw();
      else obAnim = startIdleChibi(c, () => [encodeAvatarCode(obCfg), { role: "boss", catBoss: false, dir: "down", pose: "idle", framing: "full" }], 108, 144);
    };

    const syncNameFields = () => {
      const sRaw = shopInput?.value ?? "";
      const oRaw = ownerInput?.value ?? "";
      const sValid = NAME_VALID_RE.test(sRaw) && (sRaw.length === 0 || sRaw.trim().length > 0);
      const oValid = NAME_VALID_RE.test(oRaw) && (oRaw.length === 0 || oRaw.trim().length > 0);
      if (shopCount) shopCount.textContent = `${sRaw.length} / 14자`;
      if (ownerCount) ownerCount.textContent = `${oRaw.length} / 12자`;
      if (shopInput) shopInput.classList.toggle("is-invalid", !sValid);
      if (ownerInput) ownerInput.classList.toggle("is-invalid", !oValid);
      if (shopMsg) {
        shopMsg.textContent = !sValid
          ? "공백만 넣거나 <, >, @ 같은 특수문자는 쓸 수 없어요"
          : sRaw.trim() ? `"${sRaw.trim()}" 간판으로 개업해요` : "한글, 영문, 숫자, 띄어쓰기, 줄표(-)만 쓸 수 있어요. 비우면 기본 이름이에요";
        shopMsg.classList.toggle("is-error", !sValid);
      }
      if (ownerMsg) {
        ownerMsg.textContent = !oValid
          ? "공백만 넣거나 <, >, @ 같은 특수문자는 쓸 수 없어요"
          : oRaw.trim() ? `"${oRaw.trim()}" 명찰이 머리 위에 표시돼요` : "한글, 영문, 숫자, 띄어쓰기, 줄표(-)만 쓸 수 있어요. 비우면 기본 이름이에요";
        ownerMsg.classList.toggle("is-error", !oValid);
      }
      if (signboardEl) signboardEl.textContent = (sValid && sRaw.trim()) || "길모퉁이 PC방";
      if (nametagEl) nametagEl.textContent = (oValid && oRaw.trim()) || "사장님";
      if (startBtn) startBtn.disabled = !sValid || !oValid;
      return sValid && oValid;
    };

    const renderObParts = () => {
      if (!partsBox) return;
      partsBox.replaceChildren();
      const makeRow = (partId, titleText, labelText, index, total, onPrev, onNext, visual = null) => {
        const row = document.createElement("div");
        row.className = "tv2-ob-part-row";
        row.dataset.obPart = partId;
        const strong = document.createElement("strong");
        strong.textContent = titleText;
        const prev = document.createElement("button");
        prev.type = "button";
        prev.className = "tv2-mini-btn";
        prev.append(iconEl("arrow_l", 1));
        prev.setAttribute("aria-label", `${titleText} 이전`);
        prev.addEventListener("click", onPrev);
        const mid = optionVisual(titleText, labelText, index, total, visual);
        const next = document.createElement("button");
        next.type = "button";
        next.className = "tv2-mini-btn";
        next.append(iconEl("arrow_r", 1));
        next.setAttribute("aria-label", `${titleText} 다음`);
        next.addEventListener("click", onNext);
        row.append(strong, prev, mid, next);
        partsBox.append(row);
      };
      const step = (fn) => () => { fn(); playChime("tap"); renderObParts(); drawOb(); };

      const nHead = HEAD_PRESETS.length;
      const curHead = HEAD_PRESETS[headIdx % nHead];
      const headSkin = AVATAR_WARDROBE.skins[curHead.skin % AVATAR_WARDROBE.skins.length];
      makeRow("head", "머리", curHead.label, headIdx % nHead, nHead,
        step(() => { headIdx = (headIdx - 1 + nHead) % nHead; obCfg.skin = HEAD_PRESETS[headIdx].skin; obCfg.hair = HEAD_PRESETS[headIdx].hair; }),
        step(() => { headIdx = (headIdx + 1) % nHead; obCfg.skin = HEAD_PRESETS[headIdx].skin; obCfg.hair = HEAD_PRESETS[headIdx].hair; }),
        { kind: "color", color: headSkin?.base || "#eee" });

      const nOut = AVATAR_WARDROBE.outfits.length;
      const outIdx = obCfg.outfit % nOut;
      const curOutfit = AVATAR_WARDROBE.outfits[outIdx];
      makeRow("outfit", "몸통", curOutfit.name, outIdx, nOut,
        step(() => { obCfg.outfit = (obCfg.outfit - 1 + nOut) % nOut; }),
        step(() => { obCfg.outfit = (obCfg.outfit + 1) % nOut; }),
        { kind: "color", color: curOutfit.hi || curOutfit.body });

      const nExpr = AVATAR_WARDROBE.expressions.length;
      const exprIdx = (obCfg.expression || 0) % nExpr;
      makeRow("expression", "얼굴", AVATAR_WARDROBE.expressions[exprIdx].name, exprIdx, nExpr,
        step(() => { obCfg.expression = (exprIdx - 1 + nExpr) % nExpr; }),
        step(() => { obCfg.expression = (exprIdx + 1) % nExpr; }),
        { kind: "expression", expr: AVATAR_WARDROBE.expressions[exprIdx].style, color: headSkin?.base || "#f7ecee" });

      const nAcc = ACC_PRESETS.length;
      const curAcc = ACC_PRESETS[accIdx % nAcc];
      makeRow("accessory", "액세서리", curAcc.label, accIdx % nAcc, nAcc,
        step(() => { accIdx = (accIdx - 1 + nAcc) % nAcc; obCfg.headset = ACC_PRESETS[accIdx].headset; obCfg.accessory = ACC_PRESETS[accIdx].accessory; }),
        step(() => { accIdx = (accIdx + 1) % nAcc; obCfg.headset = ACC_PRESETS[accIdx].headset; obCfg.accessory = ACC_PRESETS[accIdx].accessory; }),
        { kind: "icon", icon: accPresetIcon(curAcc), empty: !curAcc.headset && !curAcc.accessory });
    };

    renderObParts();
    syncNameFields();
    drawOb();
    shopInput?.addEventListener("input", syncNameFields);
    ownerInput?.addEventListener("input", syncNameFields);
    document.addEventListener("cafe-avatar-sheet-ready", () => {
      drawOb();
      renderHud();
    });
    document.getElementById("tv2-ob-rand")?.addEventListener("click", () => {
      headIdx = Math.floor(Math.random() * HEAD_PRESETS.length);
      accIdx = Math.floor(Math.random() * ACC_PRESETS.length);
      const patOn = Math.random() < 0.6;
      const pickedPattern = patOn ? (1 + Math.floor(Math.random() * (AVATAR_WARDROBE.patterns.length - 1))) : 0;
      obCfg = {
        skin: HEAD_PRESETS[headIdx].skin,
        hair: HEAD_PRESETS[headIdx].hair,
        hairColor: Math.floor(Math.random() * AVATAR_WARDROBE.hairColors.length),
        outfit: Math.floor(Math.random() * AVATAR_WARDROBE.outfits.length),
        headset: ACC_PRESETS[accIdx].headset,
        accessory: ACC_PRESETS[accIdx].accessory,
        pattern: pickedPattern,
        expression: Math.floor(Math.random() * AVATAR_WARDROBE.expressions.length),
      };
      playChime("tap");
      renderObParts();
      drawOb();
    });
    // 2단계: 동네(상권) 고르기 + 느긋 모드
    const step1 = document.getElementById("tv2-ob-step1");
    const step2 = document.getElementById("tv2-ob-step2");
    const distBox = document.getElementById("tv2-ob-districts");
    const relaxChip = document.getElementById("tv2-ob-relaxed");
    let obDistrict = "home";
    let obRelaxed = false;
    const renderObDistricts = () => {
      if (!distBox) return;
      distBox.replaceChildren(...DISTRICTS.map((d) => {
        const b = mk("button", "tv2-district");
        b.type = "button";
        b.setAttribute("aria-pressed", String(d.id === obDistrict));
        b.append(mk("b", null, d.name), mk("span", null, d.desc));
        b.addEventListener("click", () => { obDistrict = d.id; playChime("tap"); renderObDistricts(); });
        return b;
      }));
      if (relaxChip) {
        relaxChip.setAttribute("aria-pressed", String(obRelaxed));
        relaxChip.textContent = obRelaxed ? "느긋 모드 켜짐: 문 닫을 일 없고 옆 가게가 손님을 덜 뺏어요" : "느긋 모드 꺼짐: 빚이 한도에 닿으면 문 닫아요 (기본)";
      }
    };
    relaxChip?.addEventListener("click", () => { obRelaxed = !obRelaxed; playChime("tap"); renderObDistricts(); });
    const showObStep = (n) => {
      if (step1) step1.hidden = n !== 1;
      if (step2) step2.hidden = n !== 2;
      if (n === 2) renderObDistricts();
    };
    document.getElementById("tv2-ob-back")?.addEventListener("click", () => showObStep(1));
    // 다른 기기에서 하던 가게를 코드로 불러온다 (이 기기에는 아직 가게가 없으니 덮어쓰기 확인이 필요 없다)
    const obLink = document.getElementById("tv2-ob-link");
    const obLinkBox = document.getElementById("tv2-ob-link-box");
    const obLinkCode = document.getElementById("tv2-ob-link-code");
    const obLinkGo = document.getElementById("tv2-ob-link-go");
    const obLinkMsg = document.getElementById("tv2-ob-link-msg");
    if (NO_CLOUD && obLink) obLink.hidden = true;
    obLink?.addEventListener("click", () => {
      if (!obLinkBox) return;
      obLinkBox.hidden = !obLinkBox.hidden;
      obLink.setAttribute("aria-expanded", String(!obLinkBox.hidden));
      if (!obLinkBox.hidden) obLinkCode?.focus();
    });
    obLinkCode?.addEventListener("input", () => { obLinkCode.value = formatLinkCode(obLinkCode.value); if (obLinkMsg) obLinkMsg.textContent = ""; });
    attachCodeCells(obLinkCode);
    const submitObLink = async () => {
      if (!obLinkCode || !obLinkGo || obLinkGo.disabled) return;
      if (cleanLinkCode(obLinkCode.value).length < 6) { if (obLinkMsg) obLinkMsg.textContent = "코드 6자리를 입력해 주세요."; return; }
      obLinkGo.disabled = true;
      obLinkGo.textContent = "불러오는 중…";
      const err = await useLinkCode(obLinkCode.value);
      if (!err) return;
      obLinkGo.disabled = false;
      obLinkGo.textContent = "이 가게 불러오기";
      if (obLinkMsg) obLinkMsg.textContent = linkErrorText(err);
    };
    obLinkGo?.addEventListener("click", submitObLink);
    obLinkCode?.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); submitObLink(); } });
    startBtn?.addEventListener("click", () => {
      if (!syncNameFields()) return;
      playChime("tap");
      showObStep(2);
    });
    document.getElementById("tv2-ob-open")?.addEventListener("click", () => {
      if (!syncNameFields()) { showObStep(1); return; }
      const sName = shopInput?.value?.trim() || "길모퉁이 PC방";
      const oName = ownerInput?.value?.trim() || "사장님";
      const obCode = encodeAvatarCode(obCfg);
      state = createCleanState({
        shopName: sName, ownerName: oName, avatar: obCode, bossSkin: obCode === DEFAULT_AVATAR ? "cat" : "custom", dayPhase: "prep",
        district: obDistrict, relaxed: obRelaxed,
      });
      if (earlyTesterKnown()) grantEarlyTester(state);
      const gotBetaTitle = betaGraduateConfirmed && grantBetaGraduate(state);
      state.meta.perks.points += 1; // 개업 선물: 운영 방식 특성을 하나 고를 수 있다
      startGuide(state); // 첫날 안내 (개업 카드로 연 새 매장만)
      lastPartKey = "";
      wardrobeCfg = normalizeAvatarCode(state.avatar, 0);
      reopenOnboardingAfterSheet = false;
      onb.hidden = true;
      setPregame(false);
      renderer.resetSmartCamera();
      playChime("level");
      syncEpoch += 1;
      writeResetAt(null);
      cloudAt = null;
      writeCloudAt(null);
      persistLocalSave(state);
      renderHud();
      renderQuests();
      syncCloud("save", { force: true, newShop: true });
      renderAchvBadge();
      if (versionInfo?.version) {
        try { localStorage.setItem(VERSION_SEEN_KEY, versionInfo.version); } catch {}
      }
      // 첫날 화면 둘러보기(건너뛸 수 있음)가 끝난 뒤에 개업 알림을 띄운다
      setTimeout(() => startTour(() => {
        spawnToast(`${state.shopName} 오픈 준비 중이에요. 다 꾸몄으면 영업 시작을 눌러 주세요`, "party");
        setTimeout(() => spawnToast("개업 선물로 특성 포인트 1개를 받았어요. 왼쪽 위 사장님 프로필에서 운영 방식을 골라 보세요", "gift"), 2600);
        if (gotBetaTitle) setTimeout(() => spawnToast(BETA_GRADUATE_TOAST, "party"), 5200);
      }), 600);
    });
    showObStep(1);
    onb.hidden = false;
  }

  // Keep quest board collapsed into a compact pill by default so all 6 zones stay unobstructed
  document.getElementById("tv2-quests")?.classList.add("is-collapsed");

  renderHud();
  renderQuests();
  renderAchvBadge();
  if (consumeServerResetNotice()) {
    const msg = "정식 오픈했어요. 베타 기록을 비우고 새 매장을 준비했어요";
    spawnToast(msg, "party");
    const obModal = onb?.querySelector(".tv2-ob-modal");
    if (needsOnboarding && obModal && !obModal.querySelector("#tv2-beta-reset-banner")) {
      const notice = document.createElement("p");
      notice.id = "tv2-beta-reset-banner";
      notice.className = "tv2-beta-reset-banner";
      notice.setAttribute("role", "status");
      setIconLabel(notice, "party", msg, 1);
      obModal.prepend(notice);
    }
  }
  // 저장이 있었는데 읽지 못했다 (12-11 검수 2-6): 새 유저처럼 조용히 넘기지 않고 서버 저장을 권한다
  function showCorruptSaveNotice() {
    showNotice("저장된 가게를 읽지 못했어요", [
      "이 기기에 있던 저장이 손상돼 열 수 없었어요. 원본은 따로 남겨 뒀어요.",
      "서버에 올라간 가게가 있으면 불러올 수 있어요.",
    ], [
      {
        label: "서버 저장 불러오기", cls: "is-mint", onClick: async () => {
          const r = await tycoonPost({ action: "load" });
          if (r.ok && adoptCloudSave(r.data.save)) return;
          spawnToast(r.ok ? "서버에 올라간 가게가 없어요" : "불러오지 못했어요. 잠시 뒤 다시 해 주세요", "warn");
          if (!r.ok) showCorruptSaveNotice();
        },
      },
      { label: "새로 시작하기" },
    ]);
  }
  if (localSaveCorrupt && !TEST_SERVER_NO_SAVE) showCorruptSaveNotice();
  if (!needsOnboarding) {
    if (state.closure) showClosure();
    else if (state.meta?.migrationNotice) showMigrationNotice();
    else if (state.awards?.pending) setTimeout(() => showAwards(), 600); // 보기 전에 창을 닫았으면 다음 접속 때 보여 준다
    if (state.meta?.questSwapNotice) {
      spawnToast(`업데이트로 없어진 미션 ${state.meta.questSwapNotice}개만 새 미션으로 바꿨어요. 나머지 진행은 그대로예요`, "sparkle");
      delete state.meta.questSwapNotice;
      persistLocalSave(state);
    }
    if (state.meta?.layoutNotice) {
      const { moved = 0, refunded = 0 } = state.meta.layoutNotice;
      spawnToast(`매장 배치가 새로 정리됐어요. 가구 ${moved}개를 새 자리로 옮겼${refunded ? `고, 놓을 곳이 없는 ${refunded}개는 환불했어요` : "어요"}`, "sparkle");
      delete state.meta.layoutNotice;
      persistLocalSave(state);
    }
  }
  // C-5: 인게임 패치노트 + /version.json 자동 업데이트 감지
  const FALLBACK_PATCH_NOTES = [
    {
      version: "pcbang-1214",
      date: "2026-12-14",
      title: "건의하기 고침과 PC방 가구",
      items: [
        "[수정] 이제 초대코드가 없어도 누구나 건의를 보낼 수 있어요",
        "[안내] 그동안 건의가 안 보내졌다면 지금 다시 보내 주세요",
        "[신규] 호출벨, 프린터, 게이밍 의자 같은 PC방 가구 6종이 생겼어요",
        "[신규] 담요 대여함과 심야 요금판으로 밤샘 손님을 챙겨요",
      ],
    },
    {
      version: "branch-1214",
      date: "2026-12-14",
      title: "2호점과 시상식",
      items: [
        "[신규] 등급이 오르고 모든 구역을 열면 2호점을 내요. 가게 이름 옆 ▾로 오갈 수 있어요",
        "[신규] 28일마다 동네 PC방 시상식이 열려요. 메달을 받으면 트로피를 가게에 놓을 수 있어요",
        "[신규] 쉬는 날 목욕탕에 처음 들르면 양머리 수건과 목욕 가운을 받아요",
        "[개선] 아래 탭을 네 개로 줄이고 위쪽 화면을 정리했어요",
        "[개선] 첫 주에는 새 구역이 하루에 하나씩 열리고, 하루 미션은 두 개만 나와요",
      ],
    },
    {
      version: "holiday-1214",
      date: "2026-12-14",
      title: "쉬는 날과 패치 데이",
      items: [
        "[신규] 일요일엔 문을 닫고 목욕탕, 빵집, 카페 중 두 곳에 놀러 가요. 사진도 남아요",
        "[신규] 가끔 게임 패치 날이 와요. 문 열기 전에 카운터에서 받아 두면 손님이 몰려요",
        "[신규] 시간을 연장하는 손님이 생기고 PC가 고장 나기도 해요. 자리나 카운터에서 고쳐요",
        "[신규] e스포츠에 작전과 중계, 라이벌전이 생겼고 미니게임도 두 개 늘었어요",
        "[개선] 첫 주는 주문이 덜 들어와요. 연장 손님은 놓쳐도 괜찮아요",
      ],
    },
    {
      version: "privacy-1221",
      date: "2026-12-14",
      title: "개인정보처리방침 개정 안내",
      items: [
        "[안내] 12월 21일부터 개인정보처리방침이 바뀌어요",
        "[안내] 1년 동안 접속이 없는 가게는 서버에서 정리돼요",
        "[안내] 한 번이라도 들어오면 다시 1년이 늘어나요",
        "[안내] 같은 기기에 남은 저장은 그대로 이어서 할 수 있어요",
        "[안내] 자세한 내용은 설정의 개인정보처리방침에서 볼 수 있어요",
      ],
    },
    {
      version: "launch",
      date: "2026-12-09",
      title: "정식 오픈 안내",
      items: [
        "[안내] 12월 13일 0시에 정식 오픈해요",
        "[안내] 정식 오픈과 함께 베타 기록(가게·순위)은 모두 처음부터 다시 시작해요",
        "[선물] 베타에 함께해 주신 사장님께는 「개업 공신」 칭호를 드려요",
        "[소식] 공식 계정이 생겼어요. X(트위터) @motoong_pc",
        "[인사] 지금까지 함께해 주셔서 고마워요. 정식 오픈 뒤에도 많이 즐겨 주세요",
      ],
    },
    {
      version: "qa5s",
      date: "2026-12-10",
      title: "버티는 힘",
      items: [
        "[개선] 문 닫는 선이 하루 운영비 1일치로 바뀌어요 (최소 500G). 큰 가게일수록 버틸 여유가 커요",
        "[개선] 길 건너 경쟁점 공사 소식에 큰 구매를 미루라는 안내가 붙어요",
        "[개선] 정산서에 영업 시작 때 낸 운영비가 따로 보이고, 나간 돈엔 모두 − 가 붙어요",
        "[개선] 영업 시작 영수증에 어제보다 달라진 운영비가 한 줄로 보여요",
      ],
    },
    {
      version: "qa5r",
      date: "2026-12-09",
      title: "쉬운 계산",
      items: [
        "[개선] 영업 시작을 누르면 운영비 영수증을 보고 그만큼만 내요",
        "[개선] 정산 때 더 빠지는 돈이 없어요. 화면의 골드가 그대로 내 돈이에요",
        "[개선] 정산이 어제 잔고 + 번 돈 − 운영비 − 산 것 = 오늘 잔고 한 줄이에요",
        "[개선] 마이너스 이자가 없어지고 개업 첫 3일은 임대료가 없어요",
        "[수정] 긴급 대출은 날마다 영업을 시작할 때 갚아요",
      ],
    },
    {
      version: "qa5q",
      date: "2026-12-09",
      title: "정산 미리 보기",
      items: [
        "[개선] 골드 밑 얇은 막대로 정산 때 나갈 돈을 미리 보여 줘요",
        "[개선] 사면 정산 후 마이너스가 되는 구매는 한 번 더 물어봐요",
        "[수정] 사면 폐업선 아래로 떨어지는 구매는 막아요",
      ],
    },
    {
      version: "qa5p",
      date: "2026-12-09",
      title: "크리스마스 · 공동 목표 · 세금 개선",
      items: [
        "[신규] 12/18~31 영업일마다 크리스마스 한정 꾸미기·가구 선물이 와요",
        "[신규] 연말 서버 공동 목표에 함께하면 칭호 「산타의 일손」을 받아요",
        "[개선] 세금은 한 번에 잔고의 15%까지만 내고, 하루 전에 미리 알려 줘요",
        "[수정] 정산 확정 전에 물건을 사서 폐업되던 문제를 막았어요",
        "[신규] 칭호 「성실 납세자」가 생기고, 머리 꾸미기가 초상화에도 보여요",
      ],
    },
    {
      version: "qa5o",
      date: "2026-12-08",
      title: "그래픽 업데이트",
      items: [
        "[개선] 가게 안 가구·설비·장식이 전체적으로 새 그래픽으로 바뀌었어요",
        "[개선] 가게 둘레 동네에 골목길과 개성 있는 이웃 건물들이 생겼어요",
        "[개선] 화면이 더 가볍게 움직여요",
      ],
    },
    {
      version: "qa5n",
      date: "2026-12-08",
      title: "시나리오 · 도감 · 아이템 검색",
      items: [
        "[신규] 연습 시나리오 3종이 생겼어요. 본 가게와 따로 저장돼요 (경영 탭)",
        "[신규] 단골·메뉴·칭호 도감을 채우면 칭호와 기념 액자를 줘요",
        "[신규] 가게 이름을 바꿀 수 있어요. 첫 번째는 무료예요",
        "[신규] 가구·꾸미기를 이름이나 초성(ㅅㅍ)으로 찾고, 핀으로 고정해요",
        "[개선] 3층에 응원 매대·선수단 회식이 보이고, 단골 대화가 다양해져요",
      ],
    },
    {
      version: "qa5m",
      date: "2026-12-08",
      title: "새로고침 수정 · 선물 상자 · 조명",
      items: [
        "[수정] 새로고침하면 화면이 안 켜지던 문제를 고쳤어요",
        "[신규] 옷 16벌에 옷감 무늬와 바느질이 생겼어요",
        "[신규] 시간대·계절 배경음과 소리 크기 설정이 생겼어요",
        "[개선] 시간대·구역마다 조명 색이 달라져요",
        "[개선] 기념일·새해 선물이 눌러서 여는 선물 상자로 와요",
      ],
    },
    {
      version: "qa5l",
      date: "2026-12-08",
      title: "인기 게임 · 결승 관람 · 인테리어",
      items: [
        "[신규] 손님마다 즐겨 하는 인기 게임이 생기고, 신작은 이틀 전에 알려 줘요",
        "[신규] 협곡 결승 날(11월 첫째 토요일)엔 3층에서 단체 관람을 해요",
        "[신규] e스포츠 리그에 새 팀·스타 선수가 생기고, 이름을 직접 바꿀 수 있어요",
        "[신규] 인테리어 프리미엄 3종과 구역 조명이 생겼어요 (배치 탭 → 인테리어)",
        "[수정] 열 특성이 없는데 업적 탭에 빨간 배지가 뜨던 문제를 고쳤어요",
      ],
    },
    {
      version: "qa5k",
      date: "2026-12-07",
      title: "가게 기념일 · 세금 신고",
      items: [
        "[신규] 가게 기념일과 예고 방문 손님, 단골 연재 이야기가 생겼어요",
        "[신규] 세금 신고와 문어 세무사가 생겼어요",
        "[신규] 매점 메뉴가 늘고, 장비를 한 번에 정비하는 버튼이 생겼어요",
        "[개선] 가게 간판이 테두리 글자로 바뀌고, 게임이 더 가볍게 돌아가요",
      ],
    },
    {
      version: "qa5j",
      date: "2026-12-07",
      title: "길 건너 경쟁 PC방이 보여요",
      items: [
        "[신규] 길 건너 경쟁 PC방이 3D 건물로 서 있어요. 커질수록 건물과 좌석이 늘어요",
        "[신규] 경쟁 PC방을 누르면 경영 탭의 경쟁점 정보로 바로 가요",
        "[개선] 길 건너에 주택·공원·주차장이 생겼어요",
      ],
    },
    {
      version: "qa5i",
      date: "2026-12-07",
      title: "1인 부스 소음 · 경쟁점 성격",
      items: [
        "[개선] 1인 부스가 소음을 조금 더 잘 견뎌요",
        "[신규] 파티션을 놓을 때 어느 구역 사이 소음을 막는지 보여요",
        "[신규] 경쟁 PC방마다 저가형·고사양형·이벤트형 성격이 있어요",
        "[신규] 경쟁점이 내 약점을 노리고 유행 게임 대회를 열어요",
        "[신규] 가끔 경쟁점에 사고가 나 역전 기회가 생겨요",
      ],
    },
    {
      version: "qa5h",
      date: "2026-12-07",
      title: "얼리 테스터 칭호 · 알바 표시",
      items: [
        "[신규] 베타 참여 사장님께 '얼리 테스터' 칭호를 드려요",
        "[개선] 정식 오픈 때 기록이 새로 시작돼도 칭호는 남아요",
        "[개선] 알바가 맡은 일은 점선 말풍선과 알바 아이콘으로 보여요",
        "[수정] 알바 일을 누르면 누가 무엇을 하는 중인지 알려 줘요",
      ],
    },
    {
      version: "qa5g",
      date: "2026-12-07",
      title: "베타 시작 · 알바 청소 정리",
      items: [
        "[수정] 청소 곰돌이가 맡은 자리는 사장님 청소 아이콘에서 빠져요",
        "[개선] 좌석 증설은 한 번 더 눌러 확인해요",
        "[개선] 하단 두 번째 탭 이름을 '매점'으로 바꿨어요",
        "[신규] 베타 테스트를 맞아 모든 기록을 새로 시작해요",
      ],
    },
    {
      version: "qa5f",
      date: "2026-12-06",
      title: "탭 전환 · 매점 소품",
      items: [
        "[개선] 탭과 필터가 부드럽게 넘어가고, 위쪽 탭 모양을 바꿨어요",
        "[수정] 명예의 전당 1등 캐릭터가 덜덜 떨리던 걸 고쳤어요",
        "[수정] 매점 설비 위에서 '배치 가능'이 잘못 뜨던 걸 고쳤어요",
        "[수정] 가구 옮기기 칩이 10초 뒤에 제대로 닫혀요",
        "[개선] 셀프 코너에 소품이 늘고, 주변 상가·매점 이름표가 깔끔해졌어요",
      ],
    },
    {
      version: "qa5e",
      date: "2026-12-06",
      title: "매장 배치 정리 · 매점 먹자리",
      items: [
        "[개선] 구역 사이 통로가 모두 2칸이 되고, 바닥 칸에 딱 맞게 놓여요",
        "[신규] 커플존 아래에 셀프바와 원형 테이블 4개가 있는 먹자리가 생겼어요",
        "[개선] 매점 주방이 ㄷ자로 바뀌고, 뒤에 싱크대와 재료대가 생겼어요",
        "[수정] 손님이 먹자리 소품이나 주방 뒤로 지나가지 않아요",
        "[개선] 기존 가구는 새 배치에 맞춰 자동으로 옮겨져요",
      ],
    },
    {
      version: "qa5d",
      date: "2026-12-06",
      title: "하단 5탭 · 방학·대회 달력",
      items: [
        "[개선] 아래 메뉴를 가게·손님·직원·꾸미기·게시판 5개 탭으로 묶고, 탭 안은 위쪽 칩으로 넘겨요",
        "[신규] 여름·겨울방학과 봄 리그·가을 대회에 이름이 붙고, 시작하면 알려 줘요",
        "[신규] 브리핑에서 이번 주 7일 달력과 다가오는 이벤트 D-day를 볼 수 있어요",
        "[개선] 명예의 전당: 매출 0G 가게는 빼고, 4위부터 접고, 내 순위와 같은 이름 가게를 구분해요",
        "[개선] 모바일 위쪽 정보가 두 줄로 깔끔해지고, 보기 버튼이 위로 올라갔어요",
      ],
    },
    {
      version: "qa5c",
      date: "2026-12-06",
      title: "주문 순서 · 알바 중복 · 실수 구매 방지",
      items: [
        "[개선] 주문 말풍선에 순번이 붙고, 알바는 먼저 온 주문부터 받아요",
        "[개선] 알바가 하는 일엔 자물쇠가 붙고, 영업 중엔 구역 구매 카드가 숨어요",
        "[수정] 조리 중인 주문을 알바가 가로채 PERFECT 금액이 깎이던 걸 고쳤어요",
        "[수정] 심야를 안 열었는데 심야 미션이 뜨던 것, 키오스크가 2대 놓이던 것, 모바일에서 소리가 꺼지던 걸 고쳤어요",
        "[개선] 옷마다 몸 모양이 달라지고, 레벨업·알림이 더 오래 떠요. 완료 버튼도 정리했어요",
      ],
    },
    {
      version: "qa5b",
      date: "2026-12-05",
      title: "영업 속도 · 레벨업 · 꾸미기",
      items: [
        "[신규] 영업 중에 멈추거나 2배속으로 돌릴 수 있고, 배경 음악도 켤 수 있어요",
        "[신규] 레벨업 연출, 랭킹 시상대, 메뉴별 판매표가 생겼어요",
        "[신규] 모던 바닥과 벽지 6종이 나오고, 배치 탭을 종류별로 나눴어요",
        "[개선] 가구를 누르면 바로 옮길 수 있고, 가진 개수와 골드 부족을 미리 보여 줘요",
        "[수정] 미션이 당일에 바뀌던 것, 작업 칩이 안 눌리던 것, 윙크·펭귄·여우 표정을 고쳤어요",
      ],
    },
    {
      version: "round2",
      date: "2026-12-04",
      title: "드레스룸 · 3D 가구 미리보기 · 카드형 방명록",
      items: [
        "아래 '꾸미기'에 드레스룸이 생기고, 왼쪽 위 프로필에서 영구 특성을 따로 봐요",
        "가구를 사기 전에 3D로 돌려 보고 사장님 키와 비교해 볼 수 있어요. 바닥에 놓을 자리도 바로 보여요",
        "동네 PC방 방명록이 카드 모양이 됐어요. 쓴 사람 전신 캐릭터와 칭호가 보이고, 좋아요와 답글을 달 수 있어요",
        "들어오면 업데이트 소식을 먼저 보여 주고, 꾸미기에서 기본 매장 시설을 알려 줘요",
      ],
    },
    {
      version: "qa4",
      date: "2026-12-04",
      title: "저장 보호 · 꾸미기 · 장부",
      items: [
        "기록을 초기화했는데 예전 저장으로 돌아가던 걸 막았어요",
        "꾸미기에서 러그와 소품을 고르고 끌어서 옮기기 쉬워졌고, 놓을 자리에 테두리가 보여요",
        "결산 창을 ESC·Space로 닫을 수 있고, 장부 내역을 펼쳐 볼 수 있어요",
        "모바일 위쪽 시계와 영업 카드를 정리하고, 업데이트 알림을 붙였어요",
      ],
    },
  ];
  let versionInfo = { version: "", notes: FALLBACK_PATCH_NOTES };
  let bootVersion = null;
  let bootNote = "";
  let lastVersionCheck = 0;
  let updateBannerDismissed = false;

  async function fetchVersionJson() {
    try {
      const res = await fetch(`./version.json?t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) return null;
      const data = await res.json();
      if (data && typeof data.version === "string") return data;
    } catch {}
    return null;
  }

  function openPatchNotesModal({ force = false, returnTo = null } = {}) {
    if (!force && (noticeOpen || ledgerOpen || (document.getElementById("tv2-onboarding")?.hidden === false))) {
      pendingPatchNotes = true;
      return;
    }
    pendingPatchNotes = false;
    const notes = Array.isArray(versionInfo.notes) && versionInfo.notes.length ? versionInfo.notes : FALLBACK_PATCH_NOTES;
    const wrap = document.getElementById("tv2-notice");
    const bodyEl = document.getElementById("tv2-notice-body");
    const actEl = document.getElementById("tv2-notice-actions");
    if (!wrap || !bodyEl || !actEl) return;
    noticeOpen = true;
    // 처음 뜰 때는 최신 버전 한 장만, [자세히]에서 전체(최신만 펼친 월별 아코디언)
    let seenNote = "";
    try { seenNote = localStorage.getItem(NOTES_SEEN_KEY) || ""; } catch {}
    const seenIdx = notes.findIndex((n) => n.version === seenNote);
    // 최신 버전은 언제 열어도 NEW (뮤즈 재검수 12-06: 전체 보기의 최신 항목에 배지가 없음), 안 본 버전도 NEW
    const isNew = (i) => i === 0 || (seenIdx > 0 && i < seenIdx);
    const header = (n, i) => {
      const hdr = mk("span", "tv2-patch-head");
      hdr.append(mk("span", null, n.title || n.version));
      if (isNew(i)) hdr.append(mk("b", "tv2-patch-new", "NEW"));
      return [hdr, mk("small", null, n.date || n.version)];
    };
    const lines = (n, max = 99) => {
      const ul = document.createElement("ul");
      for (const raw of (n.items || []).slice(0, max)) {
        const m = /^\[([^\]]{1,4})\]\s*(.*)$/.exec(raw);
        const li = document.createElement("li");
        if (m) {
          // 「X(트위터) @계정」은 눌러서 새 창으로 열 수 있게 한다
          const body = mk("span", null, "");
          const h = /^(.*X\(트위터\) )(@([A-Za-z0-9_]{1,15}))(.*)$/.exec(m[2]);
          if (h) {
            const a = mk("a", "tv2-patch-link", h[2]);
            a.href = `https://x.com/${h[3]}`;
            a.target = "_blank";
            a.rel = "noopener noreferrer";
            body.append(h[1], a, h[4]);
          } else body.textContent = m[2];
          li.append(mk("span", "tv2-patch-tag", m[1]), body);
        }
        else li.textContent = raw;
        ul.append(li);
      }
      return ul;
    };
    const close = () => {
      hideNotice();
      if (returnTo) { activeTab = null; openSheet(returnTo); }
    };
    const showLatest = () => {
      document.getElementById("tv2-notice-title").textContent = "업데이트 소식";
      const n = notes[0];
      const item = mk("article", "tv2-patch-item");
      const hdr = document.createElement("header");
      hdr.append(...header(n, 0));
      item.append(hdr, lines(n, 5));
      const list = mk("div", "tv2-patch-list");
      list.append(item);
      bodyEl.replaceChildren(list);
      actEl.replaceChildren(mkBtn("자세히", "", showAll), mkBtn(returnTo === "settings" ? "확인 · 설정으로" : "확인", "is-mint", close));
    };
    const showAll = () => {
      document.getElementById("tv2-notice-title").textContent = "업데이트 패치노트";
      const list = mk("div", "tv2-patch-list is-all");
      let month = "";
      notes.forEach((n, i) => {
        const m = String(n.date || "").slice(0, 7);
        if (i > 0 && m && m !== month) list.append(mk("h4", "tv2-patch-month", m.replace("-", "년 ") + "월"));
        if (i > 0) month = m;
        const item = document.createElement("details");
        item.className = "tv2-patch-item";
        item.open = i === 0;
        const sum = document.createElement("summary");
        sum.append(...header(n, i));
        item.append(sum, lines(n));
        list.append(item);
      });
      bodyEl.replaceChildren(list);
      actEl.replaceChildren(mkBtn(returnTo === "settings" ? "확인 · 설정으로" : "확인", "is-mint", close));
    };
    if (returnTo === "settings") showAll();
    else showLatest();
    if (notes[0]?.version) {
      try { localStorage.setItem(NOTES_SEEN_KEY, notes[0].version); } catch {}
    }
    wrap.hidden = false;
    if (versionInfo.version) {
      try { localStorage.setItem(VERSION_SEEN_KEY, versionInfo.version); } catch {}
    }
    renderHud();
  }

  function showUpdateBanner() {
    if (updateBannerDismissed || document.getElementById("tv2-update-banner")) return;
    const banner = mk("aside", "tv2-card tv2-update-banner");
    banner.id = "tv2-update-banner";
    banner.setAttribute("role", "status");
    banner.append(
      mk("span", null, "새 업데이트가 있어요"),
      mkBtn("새로고침해서 적용", "is-mint", () => {
        if (!localSaveFrozen && !rootEl?.classList.contains("is-pregame")) persistLocalSave(state);
        location.reload();
      }),
      mkBtn("나중에", "", () => {
        updateBannerDismissed = true;
        banner.remove();
      }),
    );
    (rootEl || document.body).append(banner);
  }

  async function checkAppVersion({ isBoot = false } = {}) {
    if (PLAYABLES) return; // 유튜브 버전: 새 버전은 유튜브가 바꿔 준다. 서버에 묻지 않는다
    const nowMs = Date.now();
    if (!isBoot && nowMs - lastVersionCheck < 60_000) return;
    lastVersionCheck = nowMs;
    const data = await fetchVersionJson();
    if (!data) return;
    versionInfo = data;
    if (isBoot || !bootVersion) {
      bootVersion = data.version;
      bootNote = (Array.isArray(data.notes) && data.notes[0]?.version) || "";
      let seen = "";
      try { seen = localStorage.getItem(VERSION_SEEN_KEY) || ""; } catch {}
      // 새 패치노트가 있을 때만 팝업 — 조용히 올린 배포(노트 버전 그대로)는 알리지 않는다
      let seenNote = "";
      try { seenNote = localStorage.getItem(NOTES_SEEN_KEY) || ""; } catch {}
      const latestNote = (Array.isArray(data.notes) && data.notes[0]?.version) || FALLBACK_PATCH_NOTES[0]?.version || "";
      if (!needsOnboarding && data.version && seen !== data.version) {
        if (latestNote && seenNote === latestNote) {
          try { localStorage.setItem(VERSION_SEEN_KEY, data.version); } catch {}
        } else {
          openPatchNotesModal({ force: false });
        }
      }
      return;
    }
    // 새로고침 안내도 새 패치노트가 있을 때만 (조용한 배포는 다음 접속 때 자연히 적용)
    const noteNow = (Array.isArray(data.notes) && data.notes[0]?.version) || "";
    if (data.version && data.version !== bootVersion && noteNow !== bootNote) showUpdateBanner();
  }

  checkAppVersion({ isBoot: true });
  // ── 서버 점검 안내 (12-11 노션 「서버 점검 모드」): /api/status 를 1분마다 묻는다 ──
  // 예고(notice): 위쪽에 「HH:MM부터 점검」 띠 한 줄 + 저장 한 번 더(시작 1분 전에도 한 번). 점검 중(on): 화면을 덮는 안내 카드.
  // 움직임 없음(차분한 UI 원칙). 서버가 점검 중엔 저장을 통째로 거절하므로 반쯤 써진 저장은 생기지 않는다.
  let maintSavedAt = 0;
  let maintTimer = 0;
  const kstClock = (ms) => {
    const d = new Date(ms + 9 * 3600_000);
    return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
  };
  function renderMaintenance(st) {
    let banner = document.getElementById("tv2-maint-banner");
    if (st.phase === "notice") {
      if (!banner) {
        banner = document.createElement("div");
        banner.id = "tv2-maint-banner";
        banner.className = "tv2-maint-banner";
        banner.setAttribute("role", "status");
        document.body.append(banner);
      }
      const mins = Math.max(1, Math.ceil((st.startAt - Date.now()) / 60_000));
      banner.textContent = `${kstClock(st.startAt)}부터 서버 점검이 있어요 (약 ${mins}분 뒤${st.endAt ? `, ${kstClock(st.endAt)}쯤 끝나요` : ""}). 가게는 자동으로 저장해 둘게요.`;
    } else banner?.remove();
    let cover = document.getElementById("tv2-maint-cover");
    if (st.phase === "on") {
      if (!cover) {
        cover = document.createElement("div");
        cover.id = "tv2-maint-cover";
        cover.className = "tv2-maint-cover";
        cover.setAttribute("role", "alertdialog");
        cover.setAttribute("aria-modal", "true");
        const card = document.createElement("div");
        card.className = "tv2-maint-card";
        const h = document.createElement("h2");
        h.textContent = "지금은 서버 점검 중이에요";
        const msg = document.createElement("p");
        msg.className = "tv2-maint-msg";
        const end = document.createElement("p");
        end.className = "tv2-maint-end";
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "tv2-btn tv2-cta";
        btn.textContent = "점검 끝났는지 확인";
        btn.addEventListener("click", () => location.reload());
        card.append(h, msg, end, btn);
        cover.append(card);
        document.body.append(cover);
        btn.focus();
      }
      cover.querySelector(".tv2-maint-msg").textContent = st.message || "";
      cover.querySelector(".tv2-maint-end").textContent = st.endAt ? `${kstClock(st.endAt)}(한국 시간)쯤 끝나요. 저장된 가게는 그대로 있어요` : "저장된 가게는 그대로 있어요";
    } else cover?.remove();
  }
  async function checkMaintenance() {
    if (PLAYABLES) return;
    let st;
    try {
      const r = await fetch("/api/status", { cache: "no-store", credentials: "same-origin" });
      if (!r.ok) return;
      st = await r.json();
    } catch { return; }
    if (!st || !["off", "notice", "on"].includes(st.phase)) return;
    const playing = !rootEl?.classList.contains("is-pregame") && !localSaveFrozen;
    if (st.phase === "notice" && playing) {
      const left = st.startAt - Date.now();
      if (maintPhase !== "notice" || (left < 90_000 && Date.now() - maintSavedAt > 60_000)) {
        maintSavedAt = Date.now();
        persistLocalSave(state);
        syncCloud("save");
      }
    }
    if (st.phase === "on" && maintPhase !== "on" && playing) persistLocalSave(state);
    maintPhase = st.phase;
    renderMaintenance(st);
    clearTimeout(maintTimer);
    // 시작이 1분 안이면 시작 시각에 맞춰 한 번 더 본다
    if (st.phase === "notice" && st.startAt - Date.now() < 60_000) maintTimer = setTimeout(checkMaintenance, Math.max(1000, st.startAt - Date.now() + 2000));
  }
  checkMaintenance();
  setInterval(() => { if (!document.hidden) checkMaintenance(); }, 60_000);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") checkMaintenance(); });
  const versionPollId = setInterval(() => { if (!document.hidden) checkAppVersion(); }, 4 * 60_000);
  window.addEventListener("pagehide", (e) => {
    if (!localSaveFrozen && !rootEl?.classList.contains("is-pregame")) persistLocalSave(state);
    pushCloudOnHide();
    if (!e.persisted) clearInterval(versionPollId);
  });
  // 모바일: 뒤로·앞으로 캐시에서 되살아나거나(iOS 사파리) 앱 전환으로 돌아올 때 visibilitychange 가 안 오는 경우가 있어 같이 확인한다
  window.addEventListener("pageshow", (e) => { if (e.persisted) { lastVersionCheck = 0; checkAppVersion(); } });
  window.addEventListener("focus", () => checkAppVersion());
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      if (!localSaveFrozen && !rootEl?.classList.contains("is-pregame")) persistLocalSave(state);
      pushCloudOnHide(); // 다른 기기에서 바로 이어 할 수 있게 서버에도 한 번
    } else if (document.visibilityState === "visible") {
      checkAppVersion();
    }
  });

  /** 서버가 확인해 준 「개업 공신」을 지금 가게에 단다. 개업 카드가 떠 있을 땐 가게를 연 다음에 준다 */
  function applyBetaGraduate() {
    if (!betaGraduateConfirmed || rootEl?.classList.contains("is-pregame")) return;
    if (!grantBetaGraduate(state)) return;
    persistLocalSave(state);
    renderHud();
    spawnToast(BETA_GRADUATE_TOAST, "party");
  }

  if (!NO_CLOUD) {
    const epoch = syncEpoch;
    tycoonPost({ action: "load" }).then(({ ok, data }) => {
      if (sorryGiftReadyAt > 0) sorryGiftReadyAt = performance.now() + 1500; // 서버 확인 끝: 저장을 바꾸면 새로고침되니 잠깐 뒤에
      // 「개업 공신」은 가게가 바뀌어도(개업 카드로 새 가게를 열어도) 받아야 하니 epoch 확인보다 먼저 기억해 둔다 (12-14 테스터 제보)
      if (ok && data?.betaGraduate === true) { betaGraduateConfirmed = true; applyBetaGraduate(); }
      if (!ok || epoch !== syncEpoch || localSaveFrozen) return;
      if (syncServerResetAt(data.resetAt)) return;
      if (Array.isArray(data.rankings)) cloudRankings = data.rankings;
      if (data.earlyTester === true || data.betaGraduate === true) {
        try { localStorage.setItem(EARLY_FLAG_KEY, "1"); } catch {}
      }
      if (data.earlyTester === true && grantEarlyTester(state)) {
        if (!rootEl?.classList.contains("is-pregame")) persistLocalSave(state);
        renderHud();
        spawnToast(`베타에 함께해 줘서 고마워요. 「${EARLY_TESTER_TITLE}」 칭호를 드려요`, "party");
      }
      // 휴면 정리 예정(마지막 저장 뒤 335일 넘음) 가게로 돌아왔다: 방침 제6조제3항 안내. 이번 접속으로 저장되면 1년이 다시 늘어난다
      if (dormantNoticeDue(data.save?.updated_at, Date.now())) {
        spawnToast("오랜만이에요! 오래 접속이 없어 곧 정리될 가게였는데, 이번 접속으로 다시 1년 동안 보관돼요");
      }
      // 개업 카드가 아직 떠 있으면 이 기기에는 가게가 없는 것
      const hasLocal = !rootEl?.classList.contains("is-pregame");
      const decision = cloudDecision({
        hasLocal,
        cloudAt,
        save: data.save,
        resetAt: effectiveResetAt(readResetAt(), knownServerResetAt),
      });
      // 저장이 깨져 안내를 띄운 경우엔 자동으로 바꾸지 않고 사용자가 고른다
      if (decision === "adopt") { if (!localSaveCorrupt) adoptCloudSave(data.save); }
      else if (decision === "mark") { cloudAt = data.save.updated_at; writeCloudAt(cloudAt); }
      else if (decision === "newer") noteNewerCloudSave(data.save, data.restoredAt);
      takeSeason(data.season); // 저장을 받아 온 뒤에 시즌 칭호를 얹는다
      takeCoop(data.coop); // 공동 목표 구간 보상도 저장을 받아 온 뒤에
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        peekCloud();
        if (furnChip && Date.now() - furnChipWallAt > 10000) furnChipClose?.();
      }
    });
  }

  // Smooth 60fps Game & Canvas Loop
  let lastT = performance.now();
  let lastHudSync = 0;
  let lastEventSync = 0;
  let lastSave = 0;
  // 프레임 상한: 120Hz 화면에서도 60fps, 멈춘 동안(시트·알림·마감 정산 등)은 30fps.
  // 꾸미기·조리처럼 손으로 다루는 중에는 60fps 그대로 (12-09 성능 점검: 멈춤 중에도 화면 주사율대로 다 그렸다)
  let lastFrameAt = 0;
  let lastRenderAt = 0;
  let lastCover = 0;
  const onbElForCover = document.getElementById("tv2-onboarding");
  const isOnboardingOpen = () => Boolean(onbElForCover && !onbElForCover.hidden);
  /** 시트·확인 창·정산·손님 대화가 열린 동안 돌발 이벤트 카드를 숨긴다 (12-11 검수 5-2). 이때는 가게 시간도 멈춰 있어 시한이 줄지 않는다 */
  function syncEventCover() {
    const box = document.getElementById("tv2-event");
    if (!box) return;
    const covered = Boolean(activeTab || activeNpc || noticeOpen || ledgerOpen);
    if (box.classList.contains("is-covered") !== covered) box.classList.toggle("is-covered", covered);
    syncNoticeSlot(box);
  }
  /**
   * 아래 카드 자리 하나 (화면 정리 1단계, 12-14): 돌발 이벤트 · 해금 안내 · 코치 카드가 겹쳐 뜨지 않게 한 번에 하나만.
   * 순서: 해금 안내가 이미 떠 있으면 이벤트 카드는 그 뒤로 줄 서고(영업 준비 중 신작 소식 등, 시한 없음),
   * 이벤트가 뜨면 코치 카드는 접었다가(본 것으로 남기지 않음) 자리가 비면 다시 뜬다. 할 일 알약은 떠 있는 카드 위로 올린다.
   */
  let lastSlotH = -1;
  function syncNoticeSlot(box) {
    const queued = Boolean(unlockEl) && !box.hidden;
    if (box.classList.contains("is-queued") !== queued) box.classList.toggle("is-queued", queued);
    if (coachEl && eventCardShown()) {
      const id = coachEl.dataset.hint;
      if (id && state.meta?.hints) delete state.meta.hints[id];
      clearTimeout(coachTimer); coachEl.remove(); coachEl = null;
    }
    const card = eventCardShown() ? box : (unlockEl || coachEl || recoEl);
    const h = card ? Math.round(card.offsetHeight) + 10 : 0;
    if (h !== lastSlotH) { lastSlotH = h; rootEl?.style.setProperty("--tv2-slot-h", `${h}px`); }
  }
  function eventCardShown() {
    const box = document.getElementById("tv2-event");
    return Boolean(box && !box.hidden && !box.classList.contains("is-covered") && !box.classList.contains("is-queued"));
  }
  // 한 프레임에서 오류가 나도 게임 루프가 멈추지 않게 감싼다 (오류는 창마다 한 번만 남긴다, 12-18 점검)
  let tickErrorLogged = false;
  function tick(now) {
    try {
      tickFrame(now);
    } catch (err) {
      if (!tickErrorLogged) { tickErrorLogged = true; console.error("[tycoon] frame error", err); }
      rafId = requestAnimationFrame(tick);
    }
  }
  function tickFrame(now) {
    const slow = isAutoPaused() && !decoration && !(cookSession && !cookSession.done);
    // 시간 기준 상한: 지난 프레임 「시각」이 아니라 목표 간격만큼만 앞으로 당겨, 90Hz·144Hz 화면에서도 평균 60fps(멈춤 중 30fps)가 나온다
    // (예전엔 주사율의 약수로만 떨어져 90Hz → 45fps, 144Hz → 48fps였다 · 12-11 검수)
    const frameGap = slow ? 1000 / 30 : 1000 / 60;
    const sinceFrame = now - lastFrameAt;
    if (sinceFrame < frameGap - 1) {
      rafId = requestAnimationFrame(tick);
      return;
    }
    lastFrameAt = sinceFrame > frameGap * 2 ? now : lastFrameAt + frameGap;
    const dt = Math.min(0.1, (now - lastT) / 1000);
    lastT = now;
    const paused = isAutoPaused();
    if (cookSession) stepCookingMinigame(dt);
    if (fuseSession) stepFuseMinigame(dt);
    if (!paused) {
      // 데스크톱 WASD/방향키 연속 이동 (오픈 준비 & 영업 중 모두 즉각 반응)
      if (!cookSession && !activeNpc && !isTextInputFocused() && pressedKeys.size > 0) {
        let vx = 0;
        let vy = 0;
        for (const code of pressedKeys) {
          const vec = MOVE_KEY_MAP[code];
          if (vec) { vx += vec[0]; vy += vec[1]; }
        }
        if (vx !== 0 || vy !== 0) {
          if (moveBossByVector(state, vx, vy, dt)) {
            state.boss.movingUntil = now + 110;
          }
        }
      }
      // 영업 속도는 사장님이 고른 배속 (조리 중에는 엔진이 따로 느리게 돌린다)
      if (state.dayPhase === "open") state.speed = Math.max(1, userSpeed);
      holdEventDeadlineWhileInteracting();
      const { endOfDay } = stepSimulation(state, dt, Date.now());
      flushEvents();
      if (endOfDay) {
        if (cookSession) closeCookingMinigame();
        if (fuseSession) closeFuseMinigame();
        showLedgerModal();
      }
    }
    newYearTick(now);
    const nearestInteractable = (!paused && !cookSession && !fuseSession && !activeNpc)
      ? findNearestInteractable(state)
      : null;
    syncEventCover();
    // 화면이 덮여 있을 땐 3D를 덜 그린다 (12-11 검수 렌더러-3). 오락기 게임 창(불투명) = 덮일 때 한 장만 그리고 쉼,
    // 시트·알림·정산·개업 카드·점검 안내(어둡고 흐린 배경 뒤로 비침, 가게 시간은 멈춤) = 초당 5장. 꾸미기·조리·손님 대화는 그대로.
    const cover = arcadeGameOpen() ? 2
      : ((activeTab || noticeOpen || ledgerOpen || tabYielded || maintPhase === "on" || isOnboardingOpen()) && !decoration && !cookSession && !fuseSession) ? 1 : 0;
    const skipRender = cover === 2 ? lastCover === 2 : cover === 1 && lastCover === 1 && now - lastRenderAt < 200;
    lastCover = cover;
    if (!skipRender) lastRenderAt = now;
    if (!skipRender) renderer.render(state, {
      decorate: Boolean(decoration), furnitureDraft: furnitureDraft(decoration?.tile ?? decoration?.hover),
      movingFurnitureUid: decoration?.action === "move" ? decoration.uid : null,
      selectedFurnitureUid: decoration?.uid || null,
      previewInterior: decoration?.preview, now, showNoise, nearestInteractable,
      hideBadges: hideBadges || Boolean(decoration), buildSheetOpen: activeTab === "build", nudge: guideNudge,
    });
    if (now - lastEventSync > 250) {
      lastEventSync = now;
      renderEventCard();
    }
    if (now - lastHudSync > 350) {
      lastHudSync = now;
      if (furnChip && (!furnChip.isConnected || now - furnChipAt > 10000)) furnChipClose?.();
      if (furnChip && Date.now() - furnChipWallAt > 10000) furnChipClose?.();
      renderHud();
      renderQuests();
      renderGuide();
      checkUnlockGuides();
      checkCoachHints();
      checkReco();
    }
    if (now - lastSave > 8000) {
      lastSave = now;
      if (!rootEl?.classList.contains("is-pregame")) persistLocalSave(state);
    }
    rafId = requestAnimationFrame(tick);
  }
  rafId = requestAnimationFrame(tick);

  // Expose debug/inspection handle
  window.tycoonV2 = {
    getState: () => state,
    startDay: () => { startBusinessDay(state); persistLocalSave(state); renderHud(); },
    switchFloor: (f) => { switchFloor(state, f); renderer.resetSmartCamera(); renderHud(); },
    triggerCrisis: (id, opts) => { const r = triggerCrisisEvent(state, id, opts); renderEventCard(); return r; },
    openTab: openSheet,
    openLedger: showLedgerModal,
    openPatchNotes: (opts) => openPatchNotesModal({ force: true, ...opts }),
    setState: (s) => replaceState(s),
    camera: () => renderer.getCameraInfo(),
    layerStats: () => renderer.getLayerStats(),
    hitTest: (clientX, clientY) => renderer.hitTest(clientX, clientY),
    project: (wx, wy, h = 0) => renderer.worldToScreen(wx, wy, h),
    openCook: startCookingMinigame,
    openFusebox: startFuseMinigame,
    openNpc: (c) => showNpcDialogue(c),
    enterBuild: (id) => enterBuildMode(id),
    resetAll: () => { localStorage.removeItem(CLEAN_FLAG); localStorage.removeItem(SAVE_KEY); },
    ready: () => true,
  };
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initTycoonV2, { once: true });
} else {
  initTycoonV2();
}
