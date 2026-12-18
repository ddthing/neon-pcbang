// Pure Tycoon Simulation Engine v3 (shared by Browser Runtime & Node Unit Tests)
// 경제 규칙: tycoon-economy.mjs · 업적/특성: tycoon-achievements.mjs · 미션: tycoon-quests.mjs · 수치: tycoon-balance.mjs
import { BALANCE, SAVE_VERSION } from "./tycoon-balance.mjs";
import {
  freshLedger, freshEcon, ledgerIncome, payLive, recordOutsideCash, cogsRate, staffDailyWage, payOpeningCosts, payNightCost,
  previewBooks, applyBooks, averageSat, recordPriceWalkout, buildDailyTargets, openingCosts,
} from "./tycoon-economy.mjs";
export { cogsRate };
import {
  freshMeta, ensureMeta, hasPerk, evaluateAchievements, evaluateShopRank, shopRankBonus, shopRankDef,
} from "./tycoon-achievements.mjs";
import { RANK_FURNITURE_ITEMS } from "./tycoon-rank-art.mjs";
import { DEX_FURNITURE } from "./tycoon-collection-data.mjs";
import { scenarioDayClose, scenarioLateCheck, scenarioRule, canRescue } from "./tycoon-scenarios.mjs";
import { SCALING, rankExpectSat, rankFeeMult, addWear, wearBluescreenMult, isFreshGear, serviceCost, canService, resetWear } from "./tycoon-scaling.mjs";
import { rollQuests, questDef, questFeatures, judgeCloseQuests, recordQuestActivity, questReward } from "./tycoon-quests.mjs";
import { UNLOCK_DAY_RULE } from "./tycoon-unlocks.mjs";
import { freshAwards, awardsDayClose, awardsSpawnMult, AWARD_FURNITURE, awardTrophyCount } from "./tycoon-awards.mjs";
import { applyNoise, zonesWithPartitions, zoneContaining, noiseEscalation } from "./tycoon-noise.mjs";
import {
  freshPricing, freshLicenses, zoneDemand, spawnRateMult, arrivalTerms, feeMult, dayEndMinutes, isNight, marketingEffects,
} from "./tycoon-pricing.mjs";
import {
  freshStaffMgmt, staffRecord, isAbsent, onShift, staffSpeedMult, staffWorked, staffRest, staffOvernight, tipMult, wageFactor,
  staffProficiency,
} from "./tycoon-staffmgmt.mjs";
import {
  freshSnack, orderCost, recipeWeight, setFollowUp, rollTrends, snackOvernight, RECIPE_CATEGORY,
  menuPriceMult, menuWalkoutChance, recordMenuSale,
} from "./tycoon-snackbar.mjs";
import { ensureWeekly, takeWeekly, weeklyAddDay, weeklyRollover } from "./tycoon-weekly.mjs";
import { limitedActive, recordMenuMastery, MASTERY_REGULAR_LV, MASTERY_REGULAR_SAT, menuMastery } from "./tycoon-menu.mjs";
import { freshEventsMeta, rollDailyEvent, stepEvents, eventEffects, restoreBlackout, calendarEffects } from "./tycoon-events.mjs";
import { getNavGrid, buildNavGrid, reachableTiles, worldToTile, nearestWalkableTile, findPath, isWalkablePixel, furnitureFootprint, furnitureRotation, blocksFurnitureWalk } from "./tycoon-pathfind.mjs";
import {
  CROWDS, TOWN_CROWD, CURFEW_MINUTES, gameDef, dayPartAt, districtOf, freshMarket, ensureMarket,
  rollArrival, seatAffinity, seatFit, partRate, marketOvernight, bumpSat,
  rollRegularRequest, resolveRegularRequest, triggerSuddenTrendShift, recordGuestGame,
} from "./tycoon-market.mjs";
import { freshRival, rivalOvernight, rivalMatch, RIVAL, marketShare } from "./tycoon-rival.mjs";
import { freshAdState, resetDailyAdBuffs } from "./tycoon-ads.mjs";
import {
  ANNIV_FURNITURE, VISITORS, ensureOccasions, occasionsRollover, occasionsOnOpen, occasionEffects, visitorDue, markVisitorCame,
} from "./tycoon-occasions.mjs";
import {
  STORY_FURNITURE, ensureStories, storiesRollover, storyGuestDue, markStoryGuestCame, chooseStory, storyPickWeight,
} from "./tycoon-stories.mjs";
import {
  NEWYEAR, SHEEP_GUEST, ensureNewYear, syncNewYear, bellDue, ringBell, claimFirstGuest, sheepDue, markSheepCame, setWish,
} from "./tycoon-newyear.mjs";
import { KDAYS, SEOL, BOREUM, crackDue, markCracked, ensureKdays, syncKdays, recordDongjiBowl, kdayBluescreenMult, kdayEffects, seolMainDay, sebaeDue, markSebae, claimDeokdam, stepFinals } from "./tycoon-kdays.mjs";
import { freshInterior, interiorDecor } from "./tycoon-interior.mjs";
import {
  STAIRS_POINT, FUSEBOX_POINT, FLOOR2_FACILITIES, FLOOR2_UNLOCK_COST,
  freshFloors, ensureFloors, isFloor2Unlocked, canUnlockFloor2, unlockFloor2,
  upgradeFloor2Facility, switchFloor, collectFloor2Revenue, stepFloor2,
} from "./tycoon-floors.mjs";
import { stepRankFloor, closeRankFloor, rankFloorSpawnMult, isRankFloorOpen, isRankZoneActive } from "./tycoon-rank-floor.mjs";
import { settleAwayBranches, closeActiveBranch } from "./tycoon-branches.mjs";
import { closeEsportsDay, esportsSpawnMult, freshEsports, setTownLookup, fanChance, ESPORTS } from "./tycoon-esports.mjs";
import { taxAddDay, taxRollover, taxSeasonName, taxSummary } from "./tycoon-tax.mjs";
import { COOP_GOALS, recordCoopSale } from "./tycoon-coop.mjs";
import { XMAS_FURNITURE, grantXmasDayGift } from "./tycoon-xmas.mjs";
import { onHoliday } from "./tycoon-holiday.mjs";
import { josa, hasBatchim } from "./tycoon-ko.mjs";
import { EXTEND, issueDef, pickIssue, extendChance, rollPatchDay, activePatch, patchPending, applyPatch, patchSitIssue, PATCH_DAY } from "./tycoon-pcdesk.mjs";
export {
  STAIRS_POINT, FUSEBOX_POINT, FLOOR2_FACILITIES, FLOOR2_UNLOCK_COST,
  isFloor2Unlocked, canUnlockFloor2, unlockFloor2, upgradeFloor2Facility,
  switchFloor, collectFloor2Revenue, restoreBlackout,
};

export const WORLD_W = 800;
export const WORLD_H = 560;
export const TILE = 16;
export const GRID_COLS = WORLD_W / TILE; // 50
export const GRID_ROWS = WORLD_H / TILE; // 35

export const ENTRANCE = { x: 400, y: 530 };
export const COUNTER_BOX = { x: 464, y: 448, w: 176, h: 80 };
export const KITCHEN_ANCHOR = { x: 488, y: 472 }; // 매점 서쪽 입구 안 조리 위치 (계산대에서 두 걸음)
export const COUNTER_CHECKOUT_POINT = { x: 452, y: 466 };
export const KIOSK_POINT = { x: 352, y: 486 };
// Top of the ramen stove drawn in tycoon-renderer.js (COUNTER_BOX + 16..64, +52): steam rises from here
export const STOVE_POINT = { x: COUNTER_BOX.x + 40, y: COUNTER_BOX.y + 52 };
export const BOSS_WALK_SPEED = 186; // 1배속 기준 기본 대비 1.35× (138 -> 186 px/s)
export const BOSS_KEY_SPEED = 205;  // 키보드 연속 이동 1.35× (152 -> 205 px/s)

export const SEASONS = [
  { id: "spring", name: "봄", icon: "spring", bonusDesc: "벚꽃 피크닉 (+매점 팁)" },
  { id: "summer", name: "여름", icon: "summer", bonusDesc: "시원한 바캉스 (+아이스 음료)" },
  { id: "autumn", name: "가을", icon: "autumn", bonusDesc: "단풍 캠핑 (+좌석 집중 보너스)" },
  { id: "winter", name: "겨울", icon: "winter", bonusDesc: "포근한 겨울 (+장시간 이용)" },
];

const R = BALANCE.zoneHourlyRate;

// ── 좌석 배치: 실제 PC방처럼 책상을 나란히·등을 맞댄 열로 놓는다 ─────────────────
// 책상은 가로 32×24 / 세로 20×32 px. dir = 앉은 손님이 보는 방향 (down = 의자가 책상 북쪽).
// 손님 자리(x,y)는 책상 앞 가장자리에서 10px — 렌더러 의자 위치(CHAIR_GAP)와 맞는다.
function seatAt(id, deskX, deskY, dir) {
  if (dir === "down") return { id, deskX, deskY, dir, x: deskX + 16, y: deskY - 10 };
  if (dir === "up") return { id, deskX, deskY, dir, x: deskX + 16, y: deskY + 34 };
  if (dir === "right") return { id, deskX, deskY, dir, x: deskX - 10, y: deskY + 16 };
  return { id, deskX, deskY, dir, x: deskX + 30, y: deskY + 16 }; // left: 의자가 책상 동쪽
}
/** [deskX, deskY, dir] 목록 → 좌석 (id = prefix-번호, from 부터) */
const seatList = (prefix, from, spots) => spots.map(([dx, dy, dir], i) => seatAt(`${prefix}-${from + i}`, dx, dy, dir));

// 스타터: 4열 × 등을 맞댄 두 블록 (A = 위, B = 아래). 기본 6석 = A블록 왼쪽 3열
const ST_X = [436, 468, 500, 532];
// 1인 부스: 양쪽 벽에 붙은 세로 책상 5칸씩 (의자는 가운데 통로 쪽)
const SO_Y = [76, 122, 168, 214, 260];
// 커플: 2인 나란히 책상 2쌍 × 3줄
const CP_X = [634, 666, 714, 746], CP_Y = [86, 158, 230];
// 아일랜드: 등을 맞댄 2×2 팟 3개
const IS_X = [268, 376, 484];
// VIP: 넓은 간격 4열 × 2줄
const VP_X = [32, 72, 112, 152], VP_Y = [364, 460];

// ── 구역 배치 (12-06 정리) ─────────────────────────────────────────────
// 구역 사이 통로는 전부 2칸(32px), 경계는 16px 바닥 칸에 맞춘다. 구역을 옮기면 좌석·가구도 같이 옮겨야 한다
// (옛 배치 세이브는 tycoon-save.mjs migrateZoneLayout 이 가구·손님 위치를 옮긴다).
/** 매점 먹자리(셀프바·테이블·셀프 코너): 매점 카운터 오른쪽 끝 ~ 오른쪽 벽, 커플존 아래 통로 ~ 앞 외벽 */
export const SNACK_HALL = Object.freeze({ x: 640, y: 336, w: 144, h: 216 });
/** 고정 소품 충돌 상자 — 손님·직원 길찾기에서 막히고, 가구도 겹쳐 놓을 수 없다. 렌더러 그림 위치와 맞춘다. */
export const FIXED_OBSTACLES = Object.freeze([
  { id: "arcade_row", x: 216, y: 524, w: 96, h: 20 },   // 하단 외벽 밀착 오락기·자판기 열 (앞 통로 y=512 유지)
  { id: "kitchen_back", x: 464, y: 520, w: 176, h: 32 }, // 매점 주방 뒤 작업대 (외벽 쪽)
  { id: "snack_bar", x: 648, y: 336, w: 132, h: 32 },    // 먹자리 바 + 스툴
  { id: "snack_table_1", x: 652, y: 394, w: 40, h: 20 },
  { id: "snack_table_2", x: 728, y: 394, w: 40, h: 20 },
  { id: "snack_table_3", x: 652, y: 452, w: 40, h: 20 },
  { id: "snack_table_4", x: 728, y: 452, w: 40, h: 20 },
  { id: "snack_sign", x: 642, y: 432, w: 16, h: 16 },     // 오늘의 메뉴 입간판
  { id: "snack_self", x: 644, y: 528, w: 140, h: 24 },    // 셀프 코너 (진열대·전자레인지·정수기)
  { id: "snack_return", x: 760, y: 496, w: 24, h: 24 },   // 쟁반 반납대
  { id: "snack_plant_1", x: 768, y: 368, w: 16, h: 16 },
  { id: "snack_plant_2", x: 768, y: 454, w: 16, h: 16 },
]);

export const ZONES = [
  {
    id: "starter",
    name: "스타터 홀",
    cost: BALANCE.zoneCost.starter,
    mult: 1.0,
    desc: `포근한 6석 기본 PC존과 오픈키친. 시간당 ${R.starter}G, 임대료는 하루 ${BALANCE.rent.starter}G`,
    rect: { x: 416, y: 224, w: 176, h: 192 },
    style: "starter",
    seats: [
      ...seatList("st", 0, [[436, 244, "down"], [468, 244, "down"], [500, 244, "down"], [436, 268, "up"], [468, 268, "up"], [500, 268, "up"]]),
    ],
    // 증설 순서 (2석씩): A블록 4열 → B블록 1~4열
    extraSeats: seatList("st", 6, [[532, 244, "down"], [532, 268, "up"], ...ST_X.flatMap((x) => [[x, 348, "down"], [x, 372, "up"]])]),
  },
  // 해금 순서 = 배열 순서 = 계산대에서 가까운 순 (비용은 BALANCE.zoneCost)
  {
    id: "guild",
    name: "5인 길드 원형 테이블",
    cost: BALANCE.zoneCost.guild,
    mult: 1.55,
    desc: `다 같이 모여 게임하는 5인 팔각 테이블. 시간당 ${R.guild}G, 임대료는 하루 ${BALANCE.rent.guild}G 더`,
    rect: { x: 224, y: 224, w: 160, h: 160 },
    style: "guild",
    seats: [
      { id: "gd-0", deskX: 288, deskY: 280, dir: "down", x: 304, y: 254 },
      { id: "gd-1", deskX: 260, deskY: 296, dir: "right", x: 248, y: 300 },
      { id: "gd-2", deskX: 318, deskY: 296, dir: "left", x: 362, y: 300 },
      { id: "gd-3", deskX: 268, deskY: 314, dir: "up", x: 274, y: 356 },
      { id: "gd-4", deskX: 308, deskY: 314, dir: "up", x: 334, y: 356 },
    ],
    extraSeats: [], // 원형 테이블이라 증설 없음
  },
  {
    id: "couple",
    name: "2인 커플존",
    cost: BALANCE.zoneCost.couple,
    mult: 1.45,
    desc: `민트 파스텔 커플 트윈 부스 4석. 시간당 ${R.couple}G, 임대료는 하루 ${BALANCE.rent.couple}G 더`,
    rect: { x: 624, y: 64, w: 160, h: 240 },
    style: "couple",
    seats: [
      ...seatList("cp", 0, CP_X.map((x) => [x, CP_Y[0], "up"])),
    ],
    // 커플석은 한 쌍(2석)씩 증설
    extraSeats: seatList("cp", 4, CP_Y.slice(1).flatMap((y) => [[CP_X[0], y, "up"], [CP_X[1], y, "up"], [CP_X[2], y, "up"], [CP_X[3], y, "up"]])),
  },
  {
    id: "solo",
    name: "1인 집중 부스",
    cost: BALANCE.zoneCost.solo,
    mult: 1.35,
    desc: `프라이빗 파스텔 핑크 1인실 4석. 시간당 ${R.solo}G, 임대료는 하루 ${BALANCE.rent.solo}G 더`,
    rect: { x: 16, y: 64, w: 176, h: 240 },
    style: "solo",
    seats: [
      ...seatList("so", 0, [[22, 76, "left"], [164, 76, "right"], [22, 122, "left"], [164, 122, "right"]]),
    ],
    extraSeats: seatList("so", 4, SO_Y.slice(2).flatMap((y) => [[22, y, "left"], [164, y, "right"]])),
  },
  {
    id: "island",
    name: "6인 그룹 아일랜드",
    cost: BALANCE.zoneCost.island,
    mult: 1.65,
    desc: `북쪽 대형 6인 아일랜드석과 LAN 허브. 시간당 ${R.island}G, 임대료는 하루 ${BALANCE.rent.island}G 더`,
    rect: { x: 224, y: 64, w: 368, h: 128 },
    style: "island",
    seats: [
      ...seatList("is", 0, [...IS_X.map((x) => [x, 110, "down"]), ...IS_X.map((x) => [x, 134, "up"])]),
    ],
    // 팟마다 오른쪽 한 줄(위·아래 2석)씩 증설
    extraSeats: seatList("is", 6, IS_X.flatMap((x) => [[x + 32, 110, "down"], [x + 32, 134, "up"]])),
  },
  {
    id: "vip",
    name: "VIP 파티 라운지",
    cost: BALANCE.zoneCost.vip,
    mult: 1.85,
    desc: `하트, 별, 곰돌이 러그를 깐 최상급 6인 파티룸. 시간당 ${R.vip}G, 임대료는 하루 ${BALANCE.rent.vip}G 더`,
    rect: { x: 16, y: 336, w: 176, h: 192 },
    style: "vip",
    seats: [
      ...seatList("vp", 0, [...VP_X.slice(0, 3).map((x) => [x, VP_Y[0], "up"]), ...VP_X.slice(0, 3).map((x) => [x, VP_Y[1], "up"])]),
    ],
    extraSeats: seatList("vp", 6, [[VP_X[3], VP_Y[0], "up"], [VP_X[3], VP_Y[1], "up"]]),
  },
];

export const FURNITURE_CATALOG = [
  { id: "bear_rug", name: "곰돌이 러그", category: "rug", cost: 60, decor: 8, w: 2, h: 2, desc: "바닥 아무 곳에나 놓을 수 있는 포근한 곰돌이 러그" },
  { id: "heart_rug", name: "하트 러그", category: "rug", cost: 75, decor: 10, w: 2, h: 2, desc: "베이비 핑크색 하트 러그" },
  { id: "star_rug", name: "별빛 러그", category: "rug", cost: 85, decor: 12, w: 2, h: 2, desc: "버터 옐로우 반짝 별 러그" },
  { id: "paw_trail", name: "고양이 발바닥 데코", category: "rug", cost: 40, decor: 5, w: 1, h: 1, desc: "복도에 놓으면 귀여운 발자국 타일" },
  { id: "plant_pot", name: "몬스테라 화분", category: "prop", cost: 55, decor: 7, w: 1, h: 2, desc: "매장 공기를 상쾌하게 해 주는 화분" },
  { id: "floor_lamp", name: "달빛 플로어 램프", category: "prop", cost: 90, decor: 11, w: 1, h: 2, desc: "밤·노을 시간대에 따스한 불빛을 밝혀요" },
  { id: "bookshelf", name: "원목 만화 책장", category: "prop", cost: 130, decor: 15, w: 2, h: 2, desc: "만화책과 공략집이 꽂힌 우드 책장" },
  { id: "arcade_cab", name: "레트로 오락기", category: "prop", cost: 180, decor: 20, w: 1, h: 2, desc: "기다리는 손님이 덜 지루해하고 팁도 잘 나와요" },
  { id: "vending", name: "파스텔 자판기", category: "prop", cost: 160, decor: 18, w: 1, h: 2, desc: "매점 인기도가 올라가는 음료 자판기" },
  { id: "garland_set", name: "파스텔 가랜드 전구", category: "rug", cost: 110, decor: 14, w: 2, h: 1, desc: "천장에 거는 알록달록 가랜드. 밤엔 꼬마전구가 켜져요" },
  // ── 업적 보상 기능성 가구 (meta.unlocks.furniture 에 있어야 배치 가능) ──
  { id: "induction", name: "업소용 인덕션", category: "prop", cost: 220, decor: 4, w: 1, h: 1, reward: true, desc: "불조절·붓기 조리의 GOOD 구간이 넓어져요 (+6)" },
  { id: "golden_ladle", name: "황금 국자", category: "prop", cost: 150, decor: 6, w: 1, h: 1, reward: true, desc: "PERFECT 구간 +4, 3콤보 제한시간 +0.4초" },
  { id: "pro_cooler", name: "고성능 쿨러", category: "prop", cost: 260, decor: 3, w: 1, h: 1, radiusTiles: 4, reward: true, stats: ["반경 4칸", "고장 −40%"], desc: "놓인 구역의 블루스크린 확률 −40%" },
  { id: "self_kiosk", name: "셀프 키오스크", category: "prop", cost: 320, decor: 6, w: 1, h: 2, reward: true, stats: ["주문대기 −20%"], desc: "주문 대기로 깎이는 만족도 −20%" },
  { id: "red_carpet", name: "VIP 레드카펫", category: "rug", cost: 300, decor: 30, w: 2, h: 2, reward: true, stats: ["데코 +30"], desc: "고급스러운 레드카펫 (인테리어 +30)" },
  { id: "rest_sofa", name: "휴게실 소파", category: "prop", cost: 240, decor: 12, w: 2, h: 1, reward: true, stats: ["피로회복 ×2"], desc: "배치하면 알바 피로 회복 속도 ×2" },
  { id: "sound_panel", name: "흡음 패널", category: "prop", cost: 200, decor: 6, w: 1, h: 2, radiusTiles: 3, reward: true, stats: ["반경 3칸", "소음 −1", "유지 10G"], desc: "3칸 안 구역의 소음을 1 줄여요. 유지비는 하루 10G" },
  // ── Phase 2 소음 대응 가구 ──
  { id: "partition", name: "방음 파티션", category: "prop", cost: 140, decor: 2, w: 1, h: 2, absorb: 0.45, radiusTiles: 3, stats: ["소음흡수 45%", "유지 6G"], desc: "두 구역 사이에 두면 소음을 45% 막아요. 유지비는 하루 6G, 그 구역 알바는 8% 느려져요" },
  { id: "partition2", name: "방음 파티션 II", category: "prop", cost: 260, decor: 4, w: 1, h: 2, absorb: 0.65, radiusTiles: 3, reward: true, stats: ["소음흡수 65%", "유지 6G"], desc: "소음을 65% 막아요. 유지비는 하루 6G, 그 구역 알바는 8% 느려져요" },
  { id: "white_noise", name: "화이트노이즈 기계", category: "prop", cost: 120, decor: 2, w: 1, h: 1, radiusTiles: 4, stats: ["소음허용 +1", "전기 6G"], desc: "놓인 구역이 소음을 1 더 견뎌요. 전기세는 하루 6G 더" },
  // ── D-2 기능성 아이템 & D-1 인테리어 소품 ──
  { id: "charger_station", name: "충전기 대여함", category: "prop", cost: 120, decor: 5, w: 1, h: 1, stats: ["대여 +5G", "유지 0G"], desc: "나가는 손님 35%가 충전기를 빌려 가요 (+5G)" },
  { id: "air_purifier", name: "공기청정기", category: "prop", cost: 180, decor: 8, w: 1, h: 1, radiusTiles: 4, stats: ["반경 4칸", "오염 −35%", "전기 4G"], desc: "주변 좌석 오염 속도 35% 감소" },
  { id: "self_ramen", name: "셀프 라면 조리기", category: "prop", cost: 340, decor: 6, w: 1, h: 2, stats: ["라면 자동", "가격 0.75×", "유지 6G"], desc: "컵라면 주문이 8초 밀리면 알아서 끓여 내요 (수익 0.75배)" },
  { id: "massage_chair", name: "안마의자석", category: "prop", cost: 420, decor: 14, w: 2, h: 2, radiusTiles: 3, stats: ["반경 3칸", "요금 +12%", "만족 +4"], desc: "주변 자리 요금 +12% (최대 +24%), 만족도 +4" },
  { id: "neon_sign", name: "RGB 네온 간판", category: "prop", cost: 220, decor: 18, w: 2, h: 1, stats: ["데코 +18", "야간유입 +10%", "전기 5G"], desc: "18시 이후 손님 유입 +10% (최대 +20%)" },
  { id: "figure_case", name: "피규어 진열장", category: "prop", cost: 260, decor: 22, w: 1, h: 2, radiusTiles: 4, stats: ["반경 4칸", "게이머 만족 +6"], desc: "주변 학생·게이머 손님 만족도 +6" },
  { id: "cat_tower", name: "상주 고양이·캣타워", category: "prop", cost: 300, decor: 26, w: 2, h: 2, radiusTiles: 5, stats: ["반경 5칸", "만족 +3", "팁 +8%"], desc: "주변 만족도 +3, 팁 확률 +8%" },
  // ── PC방다운 가구 (가구 21차 · 제미나이 모델, 수치 사용자 확정 2026-12-14 · BALANCE.pcbangItems) ──
  { id: "call_bell", name: "좌석 호출벨", category: "prop", cost: 90, decor: 3, w: 1, h: 1, radiusTiles: 3, stats: ["반경 3칸", "주문 대기 −15%"], desc: "근처 손님이 주문을 기다려도 기분이 덜 상해요 (15%)" },
  { id: "print_station", name: "출력용 프린터", category: "prop", cost: 150, decor: 4, w: 1, h: 1, stats: ["출력 +4G", "잉크 4G"], desc: "학생과 대학생 손님이 나가는 길에 과제를 뽑아 가기도 해요 (+4G)" },
  { id: "gaming_chair", name: "게이밍 의자 세트", category: "prop", cost: 260, decor: 8, w: 1, h: 1, radiusTiles: 2, stats: ["반경 2칸", "머무는 시간 +8%"], desc: "근처 손님이 조금 더 오래 앉아 있어요 (+8%)" },
  { id: "headset_stand", name: "헤드셋 거치대", category: "prop", cost: 160, decor: 6, w: 1, h: 1, radiusTiles: 3, stats: ["반경 3칸", "직장인과 밤샘 손님 +4"], desc: "근처에 앉은 직장인과 밤샘 게이머가 더 좋아해요 (만족도 +4)" },
  { id: "night_pass_board", name: "심야 정액 요금판", category: "prop", cost: 180, decor: 10, w: 1, h: 1, stats: ["밤샘 손님 +30%"], desc: "밤 10시가 넘으면 밤샘 게이머가 더 많이 찾아와요 (+30%). 여러 개 놓아도 효과는 한 번이에요" },
  { id: "blanket_box", name: "담요 대여함", category: "prop", cost: 140, decor: 5, w: 1, h: 1, stats: ["대여 +6G", "세탁 4G"], desc: "밤샘 게이머 손님이 나가는 길에 담요를 빌려 가기도 해요 (+6G)" },
  { id: "season_prop", name: "계절 테마 소품", category: "prop", cost: 150, decor: 16, w: 1, h: 1, stats: ["데코 +16", "제철 +10"], desc: "계절마다 모습이 바뀌고 제철 데코 +10" },
  // ── 가게 기념일 한정 기념 액자 (tycoon-occasions.mjs · 기념일에 해금, 무료, 종류별 1개) ──
  ...ANNIV_FURNITURE,
  // ── 시상식 트로피 (tycoon-awards.mjs · 해마다 그해 가장 좋은 메달 하나, 무료, 받은 개수만큼) ──
  ...AWARD_FURNITURE,
  // ── 단골 연재 스토리 선물 (tycoon-stories.mjs · 떠나는 결말에서 해금, 무료, 1개) ──
  ...STORY_FURNITURE,
  ...DEX_FURNITURE,
  // ── 크리스마스 한정 데코 (tycoon-xmas.mjs · 12/18~12/31 영업 마감 선물로만 해금, 무료, 1개씩) ──
  ...XMAS_FURNITURE,
  // ── 가게 등급 전용 세트 (3D 원본 tycoon-rank-art.mjs · 해당 등급에 오르면 판매) ──
  ...RANK_FURNITURE_ITEMS.map((it) => ({
    id: it.id, name: it.name, category: it.category, cost: it.suggestedCost, decor: it.decor, w: it.w, h: it.h,
    reqRankTier: it.rankTier, rankId: it.rankId, setId: it.setId, setName: it.setName,
    stats: [it.setName], desc: it.desc,
  })),
];

/** 지금 가게 등급 단계 (골목 0 ~ 전국구 4) */
export function shopRankTier(state) {
  return shopRankDef(state?.meta?.shopRank?.id).tier || 0;
}

export function isFurnitureUnlocked(state, itemOrId) {
  const def = typeof itemOrId === "string" ? FURNITURE_CATALOG.find((f) => f.id === itemOrId) : itemOrId;
  if (!def) return false;
  if (def.reqRankTier != null && shopRankTier(state) < def.reqRankTier) return false;
  if (def.award) return awardTrophyCount(state, def.id) > 0; // 시상식 트로피: 받은 개수가 있어야 열린다
  return !def.reward || Boolean(state.meta?.unlocks?.furniture?.includes(def.id));
}

export const COOK_QUALITY = {
  perfect: { id: "perfect", mult: 1.4, bonusHearts: 3, label: "PERFECT!", sound: "level" },
  good: { id: "good", mult: 1.0, bonusHearts: 0, label: "GOOD!", sound: "coin" },
  miss: { id: "miss", mult: 0.6, bonusHearts: -1, label: "살짝 탐", sound: "miss" },
};

export const RECIPES = [
  {
    id: "cup_ramen", name: "김치 컵라면", unlockCost: 0, basePrice: 24, baseExp: 12,
    desc: "PC방 영원한 스테디셀러",
    cookMode: "timing", cookIcon: "bowl", cookHint: "황금 불조절 구간에 딱 맞춰 멈추세요",
    cookSpeed: 0.85, perfectRange: [39, 61], goodRange: [26, 74],
  },
  {
    id: "iced_tea", name: "복숭아 아이스티", unlockCost: 0, basePrice: 22, baseExp: 10,
    desc: "얼음을 넣은 달콤한 복숭아 아이스티",
    cookMode: "pour", cookIcon: "tea", cookHint: "꾹 누르고 있다가 황금 눈금선에서 떼요",
    cookSpeed: 0.58, perfectRange: [70, 84], goodRange: [54, 92],
  },
  {
    id: "jjagyechi", name: "짜계치 (짜파+계란+치즈)", unlockCost: 280, basePrice: 40, baseExp: 18,
    desc: "황금 레시피 고단가 시그니처 메뉴",
    cookMode: "timing", cookIcon: "pan", cookHint: "반숙은 타이밍이 생명. 황금 구간에서 멈춰요",
    cookSpeed: 0.95, perfectRange: [39, 61], goodRange: [27, 73],
  },
  {
    id: "bungeoppang", name: "슈크림 붕어빵", unlockCost: 440, basePrice: 44, baseExp: 20,
    desc: "바삭하고 달콤한 힐링 간식",
    cookMode: "sequence", cookIcon: "fish", cookHint: "표시된 3단계를 순서대로 톡톡 누르세요",
    cookSteps: [["mix", "반죽"], ["pudding", "슈크림"], ["fire", "뒤집기"]], cookTimeLimit: 8,
  },
  {
    id: "chicken_mayo", name: "치킨마요 덮밥", unlockCost: 680, basePrice: 56, baseExp: 24,
    desc: "든든한 한 끼, 남는 것도 많아요",
    cookMode: "fry", cookIcon: "drumstick", cookHint: "노릇해진 조각부터 톡톡 건져요",
    cookSpeed: 1.0, perfectRange: [39, 61], goodRange: [28, 72],
  },
  {
    id: "eolbaksa", name: "얼박사 (에너지 콤보)", unlockCost: 860, basePrice: 52, baseExp: 22,
    desc: "밤샘 게이머들이 찾는 필수 드링크",
    cookMode: "pour", cookIcon: "bolt", cookHint: "얼음+박카스+사이다, 황금 비율에서 손을 떼요",
    cookSpeed: 0.65, perfectRange: [72, 84], goodRange: [56, 92],
  },
  {
    id: "ashatchu", name: "아샷추 얼음가득", unlockCost: 1050, basePrice: 54, baseExp: 24,
    desc: "한번 맛들이면 계속 찾게 되는 음료",
    cookMode: "pour", cookIcon: "coffee", cookHint: "에스프레소 샷이 황금 라인에 닿으면 떼세요",
    cookSpeed: 0.68, perfectRange: [73, 85], goodRange: [58, 92],
  },
  {
    id: "seasonal_special", name: "계절 한정 스페셜", unlockCost: 1450, basePrice: 80, baseExp: 32,
    desc: "계절마다 바뀌는 메뉴. 매점에서 제일 많이 남아요",
    cookMode: "sequence", cookIcon: "sparkle", cookHint: "토핑 3단계를 순서대로 올려 완성해요",
    cookSteps: [["plate", "접시"], ["berry", "제철토핑"], ["sparkle", "마무리"]], cookTimeLimit: 8,
  },
  {
    id: "night_ramen", name: "야식 라면 (비밀 레시피)", unlockCost: 0, basePrice: 46, baseExp: 20, secret: true,
    desc: "히든 업적으로만 얻는 심야 한정 비밀 레시피",
    cookMode: "timing", cookIcon: "bowl", cookHint: "새벽 감성 그대로, 황금 불조절에서 멈추기",
    cookSpeed: 0.90, perfectRange: [39, 61], goodRange: [27, 73],
  },
  {
    id: "winter_hotteok", name: "겨울 호떡·붕어빵", unlockCost: 360, basePrice: 38, baseExp: 17,
    desc: "겨울이면 주문이 더 들어오는 길거리 간식 콤보",
    cookMode: "sequence", cookIcon: "fish", cookHint: "3단계를 순서대로 눌러 따끈하게 구워 내요",
    cookSteps: [["mix", "반죽"], ["pudding", "꿀소"], ["fire", "굽기"]], cookTimeLimit: 8,
  },
  {
    id: "energy_drink", name: "에너지드링크", unlockCost: 180, basePrice: 28, baseExp: 13,
    desc: "심야·게이머 손님이 즐겨 찾는 각성 드링크",
    cookMode: "pour", cookIcon: "bolt", cookHint: "황금 눈금선에서 떼면 돼요",
    cookSpeed: 0.60, perfectRange: [70, 84], goodRange: [54, 92],
  },
  {
    id: "iced_americano", name: "아이스 아메리카노", unlockCost: 150, basePrice: 26, baseExp: 12,
    desc: "낮에 대학생·직장인이 꼭 찾는 아아",
    cookMode: "pour", cookIcon: "coffee", cookHint: "얼음 컵이 황금 라인까지 차면 떼세요",
    cookSpeed: 0.58, perfectRange: [70, 84], goodRange: [54, 92],
  },
  {
    // 밤비 대사 「사장님, 따뜻한 커피 하나요」에 맞춰 넣은 뜨거운 커피 (12-14)
    id: "hot_americano", name: "따뜻한 아메리카노", unlockCost: 150, basePrice: 26, baseExp: 12,
    desc: "김이 모락모락 나는 머그잔 커피",
    cookMode: "pour", cookIcon: "coffee", cookHint: "머그잔이 황금 라인까지 차면 떼세요",
    cookSpeed: 0.58, perfectRange: [70, 84], goodRange: [54, 92],
  },
  // ── 기간 한정 메뉴 (축 3): 달력 이벤트가 열린 날에만 주문·강화 (tycoon-menu.mjs) ──
  {
    id: "summer_bingsu", name: "팥빙수 (여름방학 한정)", unlockCost: 700, basePrice: 58, baseExp: 24,
    limited: { event: "vacation", season: "summer" },
    desc: "방학 맞은 학생들이 줄 서는 여름 한정 빙수",
    cookMode: "sequence", cookIcon: "sparkle", cookHint: "얼음, 팥, 토핑 순서로 톡톡 쌓아요",
    cookSteps: [["mix", "얼음"], ["pudding", "팥"], ["berry", "토핑"]], cookTimeLimit: 8,
  },
  {
    id: "winter_odeng", name: "어묵탕 (겨울방학 한정)", unlockCost: 640, basePrice: 52, baseExp: 22,
    limited: { event: "vacation", season: "winter" },
    desc: "겨울방학 밤샘 손님 몸 녹이는 뜨끈한 국물",
    cookMode: "timing", cookIcon: "bowl", cookHint: "국물이 막 끓어오를 때 멈춰요",
    cookSpeed: 0.9, perfectRange: [39, 61], goodRange: [27, 73],
  },
  {
    id: "cheer_chicken", name: "응원 치킨 박스 (대회 시즌 한정)", unlockCost: 980, basePrice: 66, baseExp: 28,
    limited: { event: "esports_season" },
    desc: "대회 중계 보며 나눠 먹는 순살 치킨 박스",
    cookMode: "fry", cookIcon: "drumstick", cookHint: "노릇해진 조각부터 톡톡 건져요",
    cookSpeed: 1.05, perfectRange: [40, 60], goodRange: [28, 72],
  },
  {
    id: "cheer_ade", name: "응원 에이드 (대회 시즌 한정)", unlockCost: 560, basePrice: 40, baseExp: 18,
    limited: { event: "esports_season" },
    desc: "팀 컬러로 층층이 따르는 응원 에이드",
    cookMode: "pour", cookIcon: "tea", cookHint: "두 번째 층이 황금 라인에 오면 떼세요",
    cookSpeed: 0.66, perfectRange: [71, 84], goodRange: [55, 92],
  },
  // ── 계절 한정 메뉴 (매점 확장 ②): 그 계절(7일) 내내. 물냉면·식혜는 축 10 폭염 주간(동네 명소부터)에만 ──
  {
    id: "spring_strawberry_latte", name: "딸기라떼 (봄 한정)", unlockCost: 600, basePrice: 44, baseExp: 19,
    limited: { season: "spring", label: "봄" },
    desc: "벚꽃 철에 찾는 분홍빛 딸기 우유",
    cookMode: "pour", cookIcon: "berry", cookHint: "딸기청 위로 우유를 붓다가 황금 라인에서 떼요",
    cookSpeed: 0.62, perfectRange: [71, 84], goodRange: [55, 92],
  },
  {
    id: "spring_egg_sandwich", name: "달걀 샌드위치 (봄 한정)", unlockCost: 620, basePrice: 46, baseExp: 20,
    limited: { season: "spring", label: "봄" },
    desc: "나들이 가방에 넣어 가는 폭신한 에그 샌드",
    cookMode: "sequence", cookIcon: "plate", cookHint: "빵, 달걀, 자르기 순서로 톡톡",
    cookSteps: [["plate", "식빵"], ["pudding", "달걀"], ["mix", "반 자르기"]], cookTimeLimit: 8,
  },
  {
    id: "summer_bibim_ramen", name: "비빔 컵라면 (여름 한정)", unlockCost: 660, basePrice: 48, baseExp: 21,
    limited: { season: "summer", label: "여름" },
    desc: "찬물에 헹궈 새콤달콤하게 비비는 여름 라면",
    cookMode: "timing", cookIcon: "bowl", cookHint: "면이 꼬들해질 때 물을 버려요",
    cookSpeed: 0.9, perfectRange: [39, 61], goodRange: [27, 73],
  },
  {
    id: "autumn_goguma", name: "군고구마 (가을 한정)", unlockCost: 580, basePrice: 42, baseExp: 18,
    limited: { season: "autumn", label: "가을" },
    desc: "호호 불어 먹는 달달한 군고구마",
    cookMode: "timing", cookIcon: "fire", cookHint: "껍질이 노릇해지면 바로 꺼내세요",
    cookSpeed: 0.85, perfectRange: [40, 60], goodRange: [28, 72],
  },
  {
    id: "autumn_hoppang", name: "호빵 (가을 한정)", unlockCost: 560, basePrice: 40, baseExp: 18,
    limited: { season: "autumn", label: "가을" },
    desc: "찜기에서 막 꺼낸 단팥·야채 호빵",
    cookMode: "timing", cookIcon: "pudding", cookHint: "김이 폴폴 오를 때 꺼내요",
    cookSpeed: 0.85, perfectRange: [40, 60], goodRange: [28, 72],
  },
  {
    id: "heat_naengmyeon", name: "물냉면 컵 (폭염 한정)", unlockCost: 760, basePrice: 56, baseExp: 24,
    limited: { event: "heat_week" },
    desc: "살얼음 동동 뜬 육수에 말아 주는 컵 냉면",
    cookMode: "pour", cookIcon: "ice", cookHint: "살얼음 육수가 황금 라인에 닿으면 떼세요",
    cookSpeed: 0.64, perfectRange: [72, 84], goodRange: [56, 92],
  },
  {
    id: "heat_sikhye", name: "식혜 (폭염 한정)", unlockCost: 600, basePrice: 42, baseExp: 19,
    limited: { event: "heat_week" },
    desc: "밥알 동동, 시원하게 들이켜는 살얼음 식혜",
    cookMode: "pour", cookIcon: "tea", cookHint: "식혜가 황금 라인까지 차면 떼요",
    cookSpeed: 0.6, perfectRange: [70, 84], goodRange: [54, 92],
  },
  // ── 계절 시즌 한정 메뉴 (축 10-4 · 기존 한정 메뉴와 같은 가격대) ──
  {
    id: "exam_toast", name: "합격 기원 토스트 (시험 기간 한정)", unlockCost: 600, basePrice: 48, baseExp: 20,
    limited: { event: "exam_week" },
    desc: "밤샘 공부하는 손님이 찾는 든든한 계란 토스트",
    cookMode: "timing", cookIcon: "bowl", cookHint: "빵이 노릇해질 때 멈춰 주세요",
    cookSpeed: 0.95, perfectRange: [40, 60], goodRange: [28, 72],
  },
  {
    id: "monsoon_jeon", name: "김치전 (장마 한정)", unlockCost: 680, basePrice: 54, baseExp: 22,
    limited: { event: "monsoon_week" },
    desc: "빗소리 들으며 먹는 바삭한 김치전",
    cookMode: "timing", cookIcon: "bowl", cookHint: "가장자리가 바삭해지면 뒤집어요",
    cookSpeed: 1.0, perfectRange: [40, 60], goodRange: [28, 72],
  },
  {
    id: "heat_hwachae", name: "수박 화채 (폭염 한정)", unlockCost: 620, basePrice: 46, baseExp: 20,
    limited: { event: "heat_week" },
    desc: "더위를 한 번에 식히는 얼음 동동 수박 화채",
    cookMode: "pour", cookIcon: "tea", cookHint: "사이다를 황금 라인까지 따라요",
    cookSpeed: 0.64, perfectRange: [70, 84], goodRange: [54, 92],
  },
  {
    id: "yearend_platter", name: "연말 파티 플래터 (연말 한정)", unlockCost: 900, basePrice: 64, baseExp: 28,
    limited: { event: "yearend_week" },
    desc: "모임 손님이 나눠 먹는 한 접시 가득 파티 플래터",
    cookMode: "sequence", cookIcon: "sparkle", cookHint: "치킨, 감자, 디저트 순서로 담아요",
    cookSteps: [["mix", "치킨"], ["pudding", "감자"], ["berry", "디저트"]], cookTimeLimit: 8,
  },
  {
    // 정월대보름 한정: 실제 달력 음력 1/15 하루 (tycoon-kdays.mjs)
    id: "boreum_ogokbap", name: "오곡밥 (대보름 한정)", unlockCost: 0, basePrice: BOREUM.price, baseExp: 24,
    limited: { real: "daeboreum", label: "정월대보름" },
    desc: "다섯 가지 곡식으로 지은 찰진 오곡밥에 나물 한 접시",
    cookMode: "sequence", cookIcon: "bowl", cookHint: "오곡밥, 나물, 김 순서로 담으세요",
    cookSteps: [["mix", "오곡밥"], ["berry", "나물"], ["pudding", "김"]], cookTimeLimit: 8,
  },
  {
    // 동지 한정 (한국 특화 날짜 이벤트): 실제 달력 12/21~12/23 에만 연다. 팔 때마다 그날 PC 고장 확률이 줄어든다 (tycoon-kdays.mjs)
    id: "dongji_patjuk", name: "동지 팥죽 (동지 한정)", unlockCost: 0, basePrice: KDAYS.dongji.price, baseExp: 24,
    limited: { real: "dongji", label: "동지" },
    desc: "새알심 동동 띄운 따끈한 팥죽. 한 그릇 팔 때마다 그날 PC 고장이 조금 줄어요",
    cookMode: "sequence", cookIcon: "bowl", cookHint: "팥물, 새알심, 고명 순서로 담아 주세요",
    cookSteps: [["mix", "팥물"], ["pudding", "새알심"], ["berry", "고명"]], cookTimeLimit: 8,
  },
  {
    // 크리스마스 한정 (서버 공동 목표 축 14-8 첫 회): 공동 목표 기간(실제 달력 KST 12/18~12/31)에만 연다. 해금비 없음.
    // 한 조각 팔 때마다 서버 공동 목표 「크리스마스 케이크 다 같이 굽기」에 +1 (tycoon-coop.mjs)
    id: "xmas_cake", name: "크리스마스 케이크 (크리스마스 한정)", unlockCost: 0, basePrice: 58, baseExp: 24,
    limited: { real: "coop", label: "크리스마스" },
    desc: "생크림 위에 딸기를 듬뿍 올린 크리스마스 케이크 한 조각. 팔 때마다 서버 공동 목표에 보태져요",
    cookMode: "sequence", cookIcon: "berry", cookHint: "시트, 생크림, 딸기 순서로 올려요",
    cookSteps: [["mix", "시트"], ["pudding", "생크림"], ["berry", "딸기"]], cookTimeLimit: 8,
  },
  {
    // 신년 한정 (제야의 종 행): 실제 달력 1/1~1/7 에만 연다. 해금비 없이 누구나 판다 (밤 영업을 못 한 가게도 따라잡게)
    id: "newyear_tteokguk", name: "새해 떡국 (새해 첫 주 한정)", unlockCost: 0, basePrice: NEWYEAR.tteokgukPrice, baseExp: 26,
    limited: { real: "newyear", label: "새해 첫 주" },
    desc: "한 그릇 먹으면 한 살 더 먹는 뽀얀 국물 떡국",
    cookMode: "sequence", cookIcon: "bowl", cookHint: "육수, 떡, 고명 순서로 담아요",
    cookSteps: [["mix", "육수"], ["pudding", "떡"], ["berry", "고명"]], cookTimeLimit: 8,
  },  // ── 숨은 레시피 (매점 확장 ③): 실험실(tycoon-lab.mjs)에서 재료 조합으로 발견. secret 이라 발견 전엔 안 보임 ──
  {
    id: "hidden_jjapaguri", name: "짜파구리 (숨은 레시피)", unlockCost: 0, basePrice: 52, baseExp: 22, secret: true, hidden: true,
    desc: "짜장 라면과 매운 라면을 섞은 전설의 조합",
    cookMode: "timing", cookIcon: "bowl", cookHint: "두 면이 다 꼬들해지는 순간 멈추기",
    cookSpeed: 0.9, perfectRange: [39, 61], goodRange: [27, 73],
  },
  {
    id: "hidden_cheese_bomb", name: "치즈 폭탄 라면 (숨은 레시피)", unlockCost: 0, basePrice: 50, baseExp: 21, secret: true, hidden: true,
    desc: "치즈 두 장이 녹아내리는 꾸덕한 라면",
    cookMode: "timing", cookIcon: "bowl", cookHint: "치즈가 막 녹을 때 멈춰요",
    cookSpeed: 0.9, perfectRange: [39, 61], goodRange: [27, 73],
  },
  {
    id: "hidden_buldak_coolpis", name: "불닭 쿨피스 세트 (숨은 레시피)", unlockCost: 0, basePrice: 56, baseExp: 24, secret: true, hidden: true,
    desc: "매운 라면에 새콤한 유산균 음료를 곁들인 세트",
    cookMode: "pour", cookIcon: "tea", cookHint: "유산균 음료가 황금 라인에 닿으면 떼세요",
    cookSpeed: 0.64, perfectRange: [71, 84], goodRange: [55, 92],
  },
  {
    id: "hidden_egg_ramen", name: "계란 라면 정식 (숨은 레시피)", unlockCost: 0, basePrice: 48, baseExp: 20, secret: true, hidden: true,
    desc: "삶은 계란과 김가루를 올린 든든한 한 상",
    cookMode: "sequence", cookIcon: "bowl", cookHint: "라면, 계란, 김가루 순서로 올려요",
    cookSteps: [["bowl", "라면"], ["pudding", "계란"], ["sparkle", "김가루"]], cookTimeLimit: 8,
  },
];

export function isRecipeAvailable(state, def) {
  if (def.secret && !state.meta?.unlocks?.recipes?.includes(def.id)) return false;
  return limitedActive(state, def);
}

export function getCookingSpec(recipeId) {
  return RECIPES.find((r) => r.id === recipeId) || RECIPES[0];
}

function hasPlaced(state, itemId) {
  return (state.placedFurniture || []).some((f) => f.itemId === itemId);
}

/** 배치된 기능성 가구(인덕션·황금 국자)를 반영한 조리 판정 범위 */
export function getCookingSpecFor(state, recipeId) {
  const base = getCookingSpec(recipeId);
  const induction = hasPlaced(state, "induction");
  const ladle = hasPlaced(state, "golden_ladle");
  const cookBoost = state?.ads?.buffs?.cookBoostDay === state?.day;
  if (!induction && !ladle && !cookBoost) return base;
  const spec = { ...base };
  if (spec.goodRange && spec.perfectRange) {
    const gPad = (induction ? 3 : 0) + (cookBoost ? 6 : 0);
    const pPad = (ladle ? 2 : 0) + (cookBoost ? 4 : 0);
    spec.goodRange = [Math.max(0, base.goodRange[0] - gPad), Math.min(100, base.goodRange[1] + gPad)];
    spec.perfectRange = [Math.max(0, base.perfectRange[0] - pPad), Math.min(100, base.perfectRange[1] + pPad)];
  }
  if (spec.cookMode === "sequence" && (ladle || cookBoost)) {
    spec.cookTimeLimit = (base.cookTimeLimit || 3.4) + (ladle ? 0.4 : 0) + (cookBoost ? 0.5 : 0);
  }
  return spec;
}

export function evaluateCookingGauge(value, spec) {
  const [pMin, pMax] = spec?.perfectRange || [42, 58];
  const [gMin, gMax] = spec?.goodRange || [28, 72];
  if (value >= pMin && value <= pMax) return "perfect";
  if (value >= gMin && value <= gMax) return "good";
  return "miss";
}

/**
 * 튀김 건지기 (12-13): 기름 속 조각마다 익은 정도(0~100)를 건진 순간 값으로 판정한다.
 * 전부 황금 구간이면 대성공, 하나까지 놓쳐도 좋음, 둘 이상 놓치면 실패. 건지지 못하고 탄 조각은 100으로 넘긴다.
 */
export function evaluateCookingFry(values, spec) {
  const qs = (values || []).map((v) => evaluateCookingGauge(v, spec));
  const miss = qs.filter((q) => q === "miss").length;
  if (!qs.length || miss >= 2) return "miss";
  if (miss === 0 && qs.every((q) => q === "perfect")) return "perfect";
  return "good";
}

export function evaluateCookingSequence({ completed = false, mistakes = 0, remainingSec = 0, timeLimit = 3.5 } = {}) {
  if (!completed) return "miss";
  if (mistakes === 0 && remainingSec >= timeLimit * 0.22) return "perfect";
  return "good";
}

export function pcUpgradeCost(zone, tier) {
  return Math.round(BALANCE.pcUpgradeBase[tier === 1 ? 0 : 1] * zone.mult);
}

export function recipeUpgradeCost(def, lv) {
  return lv === 0 ? def.unlockCost : 140 + lv * 110;
}

export function recipeSellPrice(def, lv) {
  return def.basePrice + Math.max(0, lv - 1) * 8;
}

export const STAFF_MULTI_MULT = [1.0, 1.5, 2.0];

export const STAFF_TYPES = [
  { id: "cat_server", name: "알바냥", role: "자동 서빙", avatar: "100b60", baseCost: BALANCE.hireCost.cat_server, stepCost: BALANCE.hireStepCost.cat_server, maxLv: 3, wage: BALANCE.wage.cat_server, speed: 92, desc: "직접 돌아다니며 주문을 날라요" },
  { id: "bear_cleaner", name: "청소 곰돌이", role: "자동 청소", avatar: "200c70", baseCost: BALANCE.hireCost.bear_cleaner, stepCost: BALANCE.hireStepCost.bear_cleaner, maxLv: 3, wage: BALANCE.wage.bear_cleaner, speed: 92, desc: "손님이 떠난 자리를 찾아가 깨끗이 치워요" },
  { id: "tech_squirrel", name: "수리 다람쥐", role: "PC 수리", avatar: "800886", baseCost: BALANCE.hireCost.tech_squirrel, stepCost: BALANCE.hireStepCost.tech_squirrel, maxLv: 3, wage: BALANCE.wage.tech_squirrel, speed: 92, desc: "블루스크린 뜬 PC를 금방 고쳐요" },
  { id: "dog_manager", name: "매니저 강아지", role: "경영/홍보", avatar: "741a14", baseCost: BALANCE.hireCost.dog_manager, stepCost: BALANCE.hireStepCost.dog_manager, maxLv: 3, wage: BALANCE.wage.dog_manager, speed: 88, desc: "레벨마다 동시 손님 +1, 팁 +20%. 손님도 더 빨리 와요" },
];

export { staffDailyWage };

export const CUSTOMER_PERSONAS = {
  pro_gamer: {
    id: "pro_gamer",
    label: "고사양·정숙 선호",
    preferredZones: ["solo", "vip"],
    orderMult: 0.9,
    tipMult: 1.3,
    budgetSnacks: false,
  },
  budget_student: {
    id: "budget_student",
    label: "컵라면·가성비 선호",
    preferredZones: ["starter", "couple"],
    orderMult: 1.15,
    tipMult: 1.0,
    budgetSnacks: true,
  },
  party_snacker: {
    id: "party_snacker",
    label: "단체·간식 선호",
    preferredZones: ["guild", "island", "vip"],
    orderMult: 1.35,
    tipMult: 1.15,
    budgetSnacks: false,
  },
};

export const TOWN_CHARACTERS = [
  { id: "town:minji", name: "민지", role: "봄소풍 학생", persona: "budget_student", avatar: "010545", lines: ["오늘 PC 왜 이렇게 잘 돌아가요?", "여기 인테리어 진짜 아늑하다"] },
  { id: "town:ruby", name: "루비", role: "토끼 단골", persona: "pro_gamer", avatar: "300545", lines: ["1인 집중 부스 완전 내 취향~", "하트 러그 자리가 젤 좋아"] },
  { id: "town:coco", name: "코코", role: "밤샘 게이머", persona: "budget_student", avatar: "7009a3", lines: ["짜계치 냄새 땜에 또 옴", "여기 의자가 진짜 푹신하네"] },
  { id: "town:mochi", name: "모찌", role: "잠옷 아가씨", persona: "budget_student", avatar: "100350", lines: ["잠옷 입고 와도 편한 동네 PC방~", "고양이 알바 너무 귀엽잖아"] },
  { id: "town:bambi", name: "밤비", role: "캠핑 마니아", persona: "party_snacker", avatar: "800899", lines: ["사장님, 따뜻한 커피 하나요", "길드전은 여기서 해야겠다"] },
  { id: "town:jihoon", name: "지훈", role: "펭귄 프로그래머", persona: "pro_gamer", avatar: "942899", lines: ["코딩 막혀서 머리 식히러 왔어요", "모니터 색감 미쳤네"] },
  { id: "town:yujin", name: "유진", role: "돌고래 서퍼", persona: "pro_gamer", avatar: "a126d2", lines: ["바캉스는 무슨, PC방이 최고지", "얼박사 한 잔이면 승급전 각!"] },
  { id: "town:siwoo", name: "시우", role: "여우 셰프", persona: "party_snacker", avatar: "635b60", lines: ["여기 라면 퀄리티 실화냐", "아일랜드석에서 팟 구함~"] },
  { id: "town:taeyang", name: "태양", role: "기린 산타", persona: "party_snacker", avatar: "553fc3", lines: ["올 때마다 가게가 좋아지네요", "VIP 라운지 분위기 장난 아니다"] },
  { id: "town:yerin", name: "예린", role: "할로윈 곰돌이", persona: "party_snacker", avatar: "234eb8", lines: ["우리 길드 정모 여기서 하기로 함", "창밖 풍경 너무 예쁘다~"] },
  { id: "town:haru", name: "하루", role: "강아지 알바생", persona: "budget_student", avatar: "712a40", lines: ["컵라면은 역시 여기 국물이지", "여기 자리 편해서 매일 와요"] },
  { id: "town:sora", name: "소라", role: "토끼 일러레", persona: "pro_gamer", avatar: "364d34", lines: ["그림 그리다가 한 판만 하려고요", "아이스티 한 잔 더요"] },
  { id: "town:doyun", name: "도윤", role: "생쥐 복학생", persona: "budget_student", avatar: "401a01", lines: ["시험 기간인데… 과제만 하고 갈 거예요", "여기 키보드 타건감이 쫀득하네요"] },
  { id: "town:seoa", name: "서아", role: "고양이 스트리머", persona: "party_snacker", avatar: "125d27", lines: ["오늘 방송 텐션 미쳤다!", "아일랜드석 모니터 방송용으로 딱이네"] },
];
/** 단골·방문자까지 포함해 id 로 주민을 찾는다 (예고형 방문자는 평소 손님 풀에는 없다) */
export function townCharacter(id) {
  return TOWN_CHARACTERS.find((t) => t.id === id) || VISITORS.find((v) => v.id === id) || (id === SHEEP_GUEST.id ? SHEEP_GUEST : null);
}
setTownLookup(townCharacter);

/**
 * 단골 연재 스토리 선택지 고르기. 결말이면 인기도·특별 단골 등록·선물 가구 해금·가게 연표 기록까지 처리한다.
 */
export function advanceStory(state, choiceIdx) {
  const res = chooseStory(state, choiceIdx);
  if (!res.ok || !res.ending) return res;
  const e = res.ending;
  ensureMeta(state);
  const regs = state.meta.unlocks.regulars;
  if (!regs.includes(e.townId)) regs.push(e.townId);
  if (e.gift && !state.meta.unlocks.furniture.includes(e.gift)) state.meta.unlocks.furniture.push(e.gift);
  award(state, { hearts: e.hearts, toast: `「${e.storyTitle}」 이야기가 끝났어요. 인기도 +${e.hearts}`, icon: "heart" });
  ensureOccasions(state, occasionCtx(state)).timeline.push({ d: state.day || 1, key: `story:${e.storyId}`, t: `${e.storyTitle} · ${e.title}` });
  evaluateAchievements(state);
  return res;
}

/**
 * 제야의 종 타종 (실제 12/31 밤). 게임 속 자정·마감 정산(short)·실제 0시(real)에서 부른다.
 * 인기도는 해마다 한 번만 주고 가게 연표에 남긴다. 칠 때가 아니면 null.
 */
export function newYearBell(state, now = Date.now(), opts = {}) {
  syncNewYear(state, now);
  const ev = ringBell(state, now, opts);
  if (!ev) return null;
  if (ev.first) {
    award(state, { hearts: ev.hearts, toast: `제야의 종이 울렸어요. 인기도 +${ev.hearts}`, icon: "party" });
    ensureOccasions(state, occasionCtx(state)).timeline.push({ d: state.day || 1, key: `newyear:${ev.year}:bell`, t: `${ev.year}년 제야의 종을 함께 들음` });
  }
  return ev;
}

/** 새해 소원 한 줄 남기기 (새해 첫 주). 처음 남길 때 가게 연표에 기록한다 */
/** 정월대보름 부럼 깨기: 그날 1번, 인기도 + 그날 PC 고장 감소. 안 깨도 벌칙 없음 */
export function crackBureom(state) {
  if (!crackDue(state)) return { ok: false, reason: "closed" };
  markCracked(state);
  award(state, { hearts: BOREUM.crackHearts, toast: `부럼을 깼어요. 인기도 +${BOREUM.crackHearts}`, icon: "heart" });
  ensureOccasions(state, occasionCtx(state)).timeline.push({ d: state.day || 1, key: `boreum:${state.kdays.boreum.year}:crack`, t: `${state.kdays.boreum.year}년 정월대보름에 부럼을 깼어요` });
  return { ok: true, hearts: BOREUM.crackHearts };
}

/** 설 세뱃돈: 고용 중인 알바 1명당 SEOL.sebaePerStaff. 주면 전원 피로 0 + 오늘 결근 취소. 안 줘도 벌칙 없음 */
export function sebaeStaff(state) {
  const roster = Array.isArray(state.staffRoster) && state.staffRoster.length
    ? state.staffRoster.map((r) => r.mgmtKey || r.type)
    : STAFF_TYPES.filter((t) => state.staffHired?.[t.id]).map((t) => t.id);
  return [...new Set(roster)];
}
export function giveSebae(state) {
  if (!sebaeDue(state)) return { ok: false, reason: "closed" };
  const keys = sebaeStaff(state);
  if (!keys.length) return { ok: false, reason: "no-staff" };
  const cost = keys.length * SEOL.sebaePerStaff;
  if ((state.gold || 0) < cost) return { ok: false, reason: "gold", cost };
  state.gold -= cost;
  recordOutsideCash(state, "설 세뱃돈", -cost);
  for (const key of keys) {
    const rec = staffRecord(state, key);
    rec.fatigue = 0;
    if (rec.offDay === state.day) rec.offDay = null;
  }
  markSebae(state);
  ensureOccasions(state, occasionCtx(state)).timeline.push({ d: state.day || 1, key: `seol:${state.kdays.seol.year}:sebae`, t: `${state.kdays.seol.year}년 설에 알바 ${keys.length}명에게 세뱃돈을 줬어요` });
  return { ok: true, cost, count: keys.length };
}

export function makeNewYearWish(state, text) {
  const res = setWish(state, text);
  if (res.ok && res.first) {
    ensureOccasions(state, occasionCtx(state)).timeline.push({ d: state.day || 1, key: `newyear:${res.year}:wish`, t: `${res.year}년 새해 소원을 남김` });
  }
  return res;
}

/** 장기 이벤트(기념일·예고형 방문) 판정에 쓰는 가게 현황 */
export function occasionCtx(state) {
  return {
    rankTier: shopRankTier(state),
    decor: computeDecorScore(state),
    regulars: state.meta?.unlocks?.regulars || [],
    guests: state.meta?.stats?.guests || 0,
  };
}

const SEAT_MAP = new Map();
for (const z of ZONES) {
  for (const s of [...z.seats, ...(z.extraSeats || [])]) {
    SEAT_MAP.set(s.id, { ...s, zoneId: z.id, mult: z.mult });
  }
}

// ── 좌석 증설 ─────────────────────────────────────────────
const SE = () => BALANCE.seatExpansion;
/** 구역의 좌석 자리 전체 (기본 + 증설 가능 자리) */
export function zoneSeatSlots(zone) {
  return [...zone.seats, ...(zone.extraSeats || [])];
}
/** 이 구역에서 산 증설 횟수 (0 ~ 최대) */
export function seatExpansionLevel(state, zoneId) {
  const zone = typeof zoneId === "string" ? getZoneDef(zoneId) : zoneId;
  if (!zone) return 0;
  const max = Math.floor((zone.extraSeats || []).length / SE().perStep);
  const n = Math.floor(Number(state?.seatExpansions?.[zone.id]) || 0);
  return Math.max(0, Math.min(max, n));
}
/** 지금 쓰는 좌석 (기본 + 산 증설 자리) */
export function activeZoneSeats(state, zone) {
  const n = seatExpansionLevel(state, zone);
  return n ? [...zone.seats, ...zone.extraSeats.slice(0, n * SE().perStep)] : zone.seats;
}
/** 다음 증설 정보: { level, max, cost, seats(다음에 생길 자리), maxed } */
export function seatExpansionInfo(state, zoneId) {
  const zone = getZoneDef(zoneId);
  if (!zone) return null;
  const step = SE().perStep;
  const max = Math.floor((zone.extraSeats || []).length / step);
  const level = seatExpansionLevel(state, zone);
  const unit = SE().unit[zone.id] || 0;
  const maxed = level >= max || !unit;
  return {
    level, max, maxed,
    cost: maxed ? null : Math.round(unit * (1 + SE().growth * level)),
    seats: maxed ? [] : zone.extraSeats.slice(level * step, (level + 1) * step),
    remaining: maxed ? [] : zone.extraSeats.slice(level * step),
  };
}
/** 전 구역 증설 합계 (동시 손님 상한 보너스) */
export function totalSeatExpansions(state) {
  return ZONES.reduce((a, z) => a + (state.unlockedZones?.includes(z.id) ? seatExpansionLevel(state, z) : 0), 0);
}
/** 책상 + 의자가 차지하는 칸 (가구를 못 놓는 자리) — 의자 쪽으로만 늘린다 */
function seatBox(seat) {
  switch (seat.dir) {
    case "down": return { x: seat.deskX, y: seat.deskY - 18, w: 32, h: 42 };
    case "up": return { x: seat.deskX, y: seat.deskY, w: 32, h: 42 };
    case "right": return { x: seat.deskX - 18, y: seat.deskY, w: 38, h: 32 };
    default: return { x: seat.deskX, y: seat.deskY, w: 38, h: 32 }; // left
  }
}
const boxesOverlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
/** 좌석 증설 구매: 2석 + 동시 손님 +1. 그 자리에 가구가 있으면 먼저 치워야 한다 */
export function expandZoneSeats(state, zoneId) {
  const zone = getZoneDef(zoneId);
  if (!zone || !state.unlockedZones.includes(zoneId)) return { ok: false, reason: "locked" };
  const info = seatExpansionInfo(state, zoneId);
  if (info.maxed) return { ok: false, reason: "max" };
  for (const f of state.placedFurniture || []) {
    const def = FURNITURE_CATALOG.find((d) => d.id === f.itemId);
    const { w, h } = furnitureFootprint(def, f.rot);
    const fb = { x: f.tx * TILE, y: f.ty * TILE, w: w * TILE, h: h * TILE };
    if (info.seats.some((s) => boxesOverlap(fb, seatBox(s)))) return { ok: false, reason: "blocked", uid: f.uid };
  }
  if (state.gold < info.cost) return { ok: false, reason: "gold", cost: info.cost };
  state.gold -= info.cost;
  recordOutsideCash(state, "좌석 증설", -info.cost);
  state.seatExpansions = { ...(state.seatExpansions || {}), [zoneId]: info.level + 1 };
  const cx = info.seats.reduce((a, s) => a + s.x, 0) / info.seats.length;
  const cy = info.seats.reduce((a, s) => a + s.y, 0) / info.seats.length;
  award(state, { hearts: 6, exp: 30, x: cx, y: cy - 20, text: `+${info.seats.length}석 증설!`, icon: "party", sound: "level", fx: "unlock" });
  return { ok: true, level: info.level + 1, cost: info.cost, seats: info.seats };
}

export function getSeatDef(seatId) {
  return SEAT_MAP.get(seatId);
}

export function getZoneDef(zoneId) {
  return ZONES.find((z) => z.id === zoneId);
}

export const DEFAULT_AVATAR = "300545";

/**
 * Boss look: "cat" = the drawn tuxedo-cat sheet (public/assets/chars/boss/), "custom" = the wardrobe avatar.
 * Saves without the field keep the cat only while the avatar is still the untouched default.
 */
export function bossSkin(state) {
  if (state?.bossSkin === "cat" || state?.bossSkin === "custom") return state.bossSkin;
  return !state?.avatar || state.avatar === DEFAULT_AVATAR ? "cat" : "custom";
}

export function createCleanState({ shopName = "길모퉁이 PC방", ownerName = "사장님", avatar = DEFAULT_AVATAR, bossSkin: skin = null, meta = null, perksEquipped = null, dayPhase = "open", district = "home", relaxed = false, equippedTitle = "초보 사장님" } = {}) {
  const avatarCode = /^[0-9a-f]{6}([0-9a-f]{2})?$/i.test(avatar || "") ? avatar.toLowerCase() : DEFAULT_AVATAR;
  const phase = dayPhase === "prep" || dayPhase === "closing" ? dayPhase : "open";
  const state = {
    version: SAVE_VERSION,
    storeId: globalThis.crypto.randomUUID(),
    shopName,
    ownerName,
    avatar: avatarCode,
    bossSkin: skin === "cat" || skin === "custom" ? skin : (avatarCode === DEFAULT_AVATAR ? "cat" : "custom"),
    equippedTitle: typeof equippedTitle === "string" ? equippedTitle : "초보 사장님",
    gold: BALANCE.startGold,
    hearts: 30,
    level: 1,
    exp: 0,
    day: 1,
    seasonIndex: 0,
    minutes: 9 * 60,
    dayPhase: phase,
    speed: 1,
    totalEarned: 0, // 이 매장의 v3 누적 매출 (랭킹 점수)
    combo: 0,
    comboUntil: 0,
    unlockedZones: ["starter"],
    zonePcTier: { starter: 1, solo: 1, couple: 1, guild: 1, island: 1, vip: 1 },
    pcWear: {}, // 장기 스케일링: 구역별 장비 노후도 (tycoon-scaling.mjs)
    seatExpansions: {}, // zoneId -> 산 증설 횟수 (1회 = 2석)
    interior: freshInterior(), // 바닥재(구역별)·벽지 — 새 매장은 기본 흰 타일·흰 벽
    recipes: { cup_ramen: 1, iced_tea: 1 },
    layoutV: 2, // 구역 배치 판 (2 = 12-06 통로 2칸 통일). 옛 세이브는 tycoon-save.mjs 가 옮긴다
    placedFurniture: [
      { uid: "init-1", itemId: "bear_rug", tx: 24, ty: 26, paidGold: 0 },
      { uid: "init-2", itemId: "plant_pot", tx: 28, ty: 28, paidGold: 0 },
    ],
    staffHired: { cat_server: 0, bear_cleaner: 0, tech_squirrel: 0, dog_manager: 0 },
    staffRoster: [],
    staffFiredToday: {},
    firedWageToday: 0,
    staffEntities: [],
    seatStates: {}, // seatId -> { occupantId, need: "order"|"repair"|null, recipeId, vip, dirty: bool, progress: 0..1 }
    customers: [],
    boss: { x: 420, y: 486, dir: "down", targetX: 420, targetY: 486, path: [], task: null, carryingRecipeId: null },
    friendships: {},
    quests: rollQuests(1, 1),
    ledger: freshLedger(BALANCE.startGold),
    econ: freshEcon(1),
    stats: { served: 0, cleaned: 0, repaired: 0 },
    meta: meta || freshMeta(),
    perksEquipped: Array.isArray(perksEquipped) ? [...perksEquipped] : [],
    closure: null,
    // Phase 2
    pricing: freshPricing(),
    licenses: freshLicenses(),
    staffMgmt: freshStaffMgmt(),
    snack: freshSnack(),
    event: null,
    eventsMeta: freshEventsMeta(),
    esports: freshEsports(),
    awards: freshAwards(), // 올해의 동네 PC방 시상식 (tycoon-awards.mjs)
    noiseAcc: 0,
    // Phase C: 수동 정산 → 키오스크 자동화, 정전, 2층 복합 놀이공간
    upgrades: { autoKiosk: false },
    counterQueue: [],
    blackout: false,
    activeFloor: 1,
    floors: freshFloors(),
    events: [], // ephemeral popups pushed on state step for UI/renderer consumption
    spawnCooldown: 1.0,
    nextUid: 10,
    // v4: 상권·유행 게임·전용석, 경쟁 PC방, 느긋 모드(폐업 없음)
    market: freshMarket(district),
    rival: freshRival(1),
    relaxed: Boolean(relaxed),
    ads: freshAdState(1),
  };
  ensureMeta(state);
  state.meta.unlockDayRule = UNLOCK_DAY_RULE; // 새 가게는 해금 날짜 규칙을 처음부터 따른다 (tycoon-unlocks.mjs)
  ensureMarket(state);
  ensureOccasions(state, occasionCtx(state)); // 가게 기념일·예고형 방문 (tycoon-occasions.mjs)
  ensureStories(state); // 단골 연재 스토리 (tycoon-stories.mjs)
  ensureNewYear(state); // 제야의 종 · 신년 한정 (tycoon-newyear.mjs)
  ensureKdays(state); // 한국 특화 날짜 이벤트 (tycoon-kdays.mjs)
  for (const id of state.meta.unlocks.recipes || []) if (!state.recipes[id]) state.recipes[id] = 1;
  return state;
}

/** 폐업 후 새 매장: 업적·특성·해금·누적 통계·친밀도는 유지 */
export function startNewStore(prev, { shopName, ownerName, dayPhase = "open", district = null, relaxed = null } = {}) {
  // 2호점(tycoon-branches, 계획서 「폐업 후 새 매장」): 다른 가게가 있으면 지금 가게만 닫고 그 가게로 옮겨 간다.
  // 달력·사장님 기록·e스포츠 팀은 그대로. 빚은 닫은 가게를 정리하며 갚은 것으로 보고 잔고는 0부터 (검수 1: 새 매장으로 다시 시작하면 달력이 1일로 돌아가던 것)
  if (Array.isArray(prev.branches) && prev.branches.length) {
    const moved = closeActiveBranch(prev);
    if (moved.ok) {
      const next = moved.state;
      next.closure = null;
      next.gold = Math.max(0, Math.round(next.gold || 0));
      next.ledger = freshLedger(next.gold);
      return next;
    }
  }
  const meta = ensureMeta(prev);
  meta.stats.stores = (meta.stats.stores || 1) + 1;
  meta.migrationNotice = false;
  // 마지막 가게까지 닫고 새로 시작하면 랭킹 매출도 0부터 (닫은 가게 매출이 새 매장 랭킹에 남던 문제, 12-18 점검)
  if (meta.closedEarned) meta.closedEarned = 0;
  if (meta.holiday) meta.holiday.today = null; // 쉬는 날 도중 폐업해도 새 가게로 넘기지 않는다 (앨범은 남김)
  const next = createCleanState({
    shopName: shopName || prev.shopName,
    ownerName: ownerName || prev.ownerName,
    avatar: prev.avatar,
    bossSkin: prev.bossSkin,
    meta,
    perksEquipped: prev.perksEquipped,
    dayPhase,
    district: district || prev.market?.district || "home",
    relaxed: relaxed == null ? Boolean(prev.relaxed) : Boolean(relaxed),
    equippedTitle: prev.equippedTitle ?? "초보 사장님",
  });
  // 이긴 경쟁점 수는 새 매장에서도 이어진다 (다음 경쟁점이 더 세다)
  next.rival.defeated = prev.rival?.defeated || 0;
  next.friendships = prev.friendships || {};
  return next;
}

export function equipTitle(state, titleId) {
  if (!state) return { ok: false };
  ensureMeta(state);
  if (!titleId) {
    state.equippedTitle = "";
    return { ok: true, equippedTitle: "" };
  }
  if (!state.meta?.unlocks?.titles?.includes(titleId)) {
    return { ok: false, reason: "locked" };
  }
  state.equippedTitle = titleId;
  return { ok: true, equippedTitle: titleId };
}

const squirrelKeys = (state) => {
  const keys = (state.staffRoster || []).filter((r) => r.type === "tech_squirrel").map((r) => r.mgmtKey || r.type);
  return keys.length ? keys : ["tech_squirrel"];
};

/** 오픈 준비(prep) → 실시간 영업(open, 고정 1배속) 전환 */
export function startBusinessDay(state) {
  if (!state || state.closure || state.dayPhase === "closing") return { ok: false };
  if (onHoliday(state)) return { ok: false, reason: "holiday" }; // 쉬는 날엔 문을 열지 않는다
  state.dayPhase = "open";
  state.speed = 1;
  const paid = payOpeningCosts(state); // 하루 운영비는 문 열 때 낸다 (마감 때 빠지는 돈 없음)
  occasionsOnOpen(state, occasionCtx(state)); // 방문 당일이면 준비 체크리스트 확정
  // 패치를 안 받고 열었는데 수리 다람쥐가 있으면 문 열 때 알아서 받는다
  // (12-14 검수) 그날 출근해서 문 여는 시간에 일하는 다람쥐만
  if (patchPending(state) && state.staffHired?.tech_squirrel
    && squirrelKeys(state).some((k) => onShift(state, k))) finishPatch(state, "staff");
  state.spawnCooldown = Math.min(state.spawnCooldown || 1.0, 1.0);
  return { ok: true, day: state.day, paid: paid?.total || 0 };
}

export function expForLevel(lv) {
  return 80 + (lv - 1) * 55;
}

export function computeDecorScore(state) {
  let score = 0;
  for (const p of state.placedFurniture || []) {
    const def = FURNITURE_CATALOG.find((f) => f.id === p.itemId);
    if (!def) continue;
    score += def.decor;
    if (p.itemId === "season_prop") score += 10;
  }
  // 바닥재·벽지 (tycoon-interior.mjs)
  return score + interiorDecor(state);
}

/** 반경 내 특정 기능성/장식 가구 개수 */
export function furnitureNearSeat(state, seat, itemId) {
  if (!seat || !(state?.placedFurniture?.length)) return 0;
  const def = FURNITURE_CATALOG.find((f) => f.id === itemId);
  if (!def) return 0;
  const maxPx = (def.radiusTiles || 4) * TILE;
  let count = 0;
  for (const f of state.placedFurniture) {
    if (f.itemId !== itemId) continue;
    const { w, h } = furnitureFootprint(def, f.rot);
    const fx = (f.tx + w / 2) * TILE;
    const fy = (f.ty + h / 2) * TILE;
    if (Math.hypot(seat.x - fx, seat.y - fy) <= maxPx) count += 1;
  }
  return count;
}

export function reputationFactors(state) {
  const zonesScore = (state.unlockedZones?.length || 1) * 0.25;
  const decorBonus = Math.min(1.5, computeDecorScore(state) / 140);
  const heartBonus = Math.min(1.2, (state.hearts || 0) / 200);
  const sat = averageSat(state);
  const satBonus = sat === null ? 0 : Math.max(-0.5, Math.min(0.5, (sat - 65) / 40));
  const perk = hasPerk(state, "viral") ? 0.2 : 0;
  return { "구역": zonesScore, "인테리어": decorBonus, "인기도": heartBonus, "손님 만족도": satBonus, "장착 특성": perk };
}

export function computeReputation(state, factors = reputationFactors(state)) {
  const raw = Math.max(1.0, Math.min(5.0, 2.0 + Object.values(factors).reduce((sum, amount) => sum + amount, 0)));
  return Math.round(raw * 10) / 10;
}

/** 피크 타임 = 점심 러시(12–14시)·퇴근 피크(19–22시). 시간대 정의는 tycoon-market.mjs DAY_PARTS */
export function isPeakTime(minutes) {
  return Boolean(dayPartAt(minutes).peak);
}

export function getUnlockedSeats(state) {
  const set = new Set(state.unlockedZones || ["starter"]);
  const list = [];
  for (const z of ZONES) {
    if (set.has(z.id)) list.push(...activeZoneSeats(state, z).map((s) => ({ ...s, zoneId: z.id, mult: z.mult })));
  }
  return list;
}

/** 손님 동시 수용 상한 (좌석 증설 1회마다 +capPerStep) */
export function maxGuests(state) {
  const seats = getUnlockedSeats(state).length;
  const managerLv = state.staffHired?.dog_manager || 0;
  const rep = computeReputation(state);
  const expand = totalSeatExpansions(state) * BALANCE.seatExpansion.capPerStep;
  // 가게 등급이 오를수록 한꺼번에 받을 수 있는 손님이 늘어 자리가 찬다 (장기 스케일링 「손님 증가 = 용량 압박」)
  const rankCap = shopRankBonus(state).capBonus || 0;
  return Math.min(seats, 3 + Math.floor(state.level / 3) + managerLv + Math.max(0, Math.floor(rep - 2)) + expand + rankCap);
}

function zoneAtTile(tx, ty) {
  const cx = tx * TILE + 8, cy = ty * TILE + 8;
  return ZONES.find((z) => cx >= z.rect.x && cx < z.rect.x + z.rect.w && cy >= z.rect.y && cy < z.rect.y + z.rect.h)?.id || null;
}

function bluescreenChance(state, zoneId) {
  const tier = Math.max(1, Math.min(3, state.zonePcTier?.[zoneId] || 1));
  let p = BALANCE.bluescreenChance[tier - 1];
  const cooled = (state.placedFurniture || []).some((f) => f.itemId === "pro_cooler" && zoneAtTile(f.tx, f.ty) === zoneId);
  if (cooled) p *= 0.6;
  return p * wearBluescreenMult(state, zoneId); // 장기 스케일링: 낡은 장비일수록 자주 고장
}

function addEvent(state, ev) {
  if (!state.events) state.events = [];
  state.events.push({ id: "ev-" + (++state.nextUid), ...ev });
}

/** 보상 지급. inc 가 있으면 장부 수입·누적 매출에 기록 */
function award(state, { gold = 0, hearts = 0, exp = 0, inc = null, x = null, y = null, text = null, icon = null, sound = null, fx = null, auto = false, toast = null }) {
  state.gold += gold;
  // 인기도는 0 아래로 내려가지 않는다 (방치한 가게가 −7,000대까지 내려가 평점이 영영 바닥에 묶이던 문제)
  state.hearts = Math.max(0, (state.hearts || 0) + hearts);
  state.exp += exp;
  if (gold > 0 && inc) {
    ledgerIncome(state, inc, gold);
    state.totalEarned += gold;
    state.meta.stats.earned += gold;
  }
  while (state.exp >= expForLevel(state.level)) {
    state.exp -= expForLevel(state.level);
    state.level += 1;
    addEvent(state, { kind: "level", icon: "party", x: WORLD_W / 2, y: 180, text: `가게 Lv.${state.level} 달성!`, sound: "level", levelUp: state.level });
  }
  if (x !== null && y !== null && text) {
    addEvent(state, { kind: gold > 0 ? "gold" : "heart", icon, x, y, text, sound, ...(auto ? { auto: true } : {}), ...(fx ? { fx } : {}), ...(toast ? { toast } : {}) });
  } else if (toast) {
    // 위치 없는 알림만 있는 보상(세금 정산서·제야의 종·주간 미션 등): 예전엔 이벤트가 안 만들어져 알림이 뜨지 않았다 (12-09 수정)
    addEvent(state, { kind: "toast", icon, toast, ...(sound ? { sound } : {}) });
  }
}

export function unlockZone(state, zoneId) {
  const zone = getZoneDef(zoneId);
  if (!zone || state.unlockedZones.includes(zoneId)) return { ok: false, reason: "already" };
  if (scenarioRule(state, "noZone")) return { ok: false, reason: "scenario" }; // 시나리오 「작은 홀 하나로」
  if (state.gold < zone.cost) return { ok: false, reason: "gold" };
  state.gold -= zone.cost;
  recordOutsideCash(state, "구역 확장", -zone.cost);
  state.unlockedZones.push(zoneId);
  award(state, {
    hearts: 15,
    exp: 60,
    x: zone.rect.x + zone.rect.w / 2,
    y: zone.rect.y + zone.rect.h / 2,
    text: `${zone.name} 오픈!`,
    icon: "party",
    sound: "level",
    fx: "unlock",
  });
  evaluateAchievements(state);
  return { ok: true, zone };
}

export function furniturePlacementIssue(state, itemId, tx, ty, { rot = 0, ignoreUid = null } = {}) {
  const item = FURNITURE_CATALOG.find((f) => f.id === itemId);
  if (!item || !Number.isInteger(tx) || !Number.isInteger(ty)) return "bounds";
  const { w, h } = furnitureFootprint(item, rot);
  if (tx < 2 || ty < 4 || tx + w > GRID_COLS - 2 || ty + h > GRID_ROWS - 2) return "bounds";
  const box = { x: tx * TILE, y: ty * TILE, w: w * TILE, h: h * TILE };
  if (boxesOverlap(box, COUNTER_BOX)) return "counter";
  if (FIXED_OBSTACLES.some((ob) => boxesOverlap(box, ob))) return "fixture";
  if (furnitureOverlapsLockedZone(state, item, tx, ty, rot)) return "locked-zone";
  for (const z of ZONES) {
    if (!(state.unlockedZones || ["starter"]).includes(z.id)) continue;
    for (const seat of activeZoneSeats(state, z)) {
      if (boxesOverlap(box, seatBox(seat))) return "seat";
    }
  }
  for (const placed of state.placedFurniture || []) {
    if (ignoreUid != null && placed.uid === ignoreUid) continue;
    const pdef = FURNITURE_CATALOG.find((f) => f.id === placed.itemId);
    const size = furnitureFootprint(pdef, placed.rot);
    const pbox = { x: placed.tx * TILE, y: placed.ty * TILE, w: size.w * TILE, h: size.h * TILE };
    if (boxesOverlap(box, pbox)) return "furniture";
  }
  if (blocksFurnitureWalk(item)) {
    for (const actor of [state.boss, ...(state.customers || []), ...(state.staffEntities || [])]) {
      if (actor && actor.x >= box.x && actor.x < box.x + box.w && actor.y >= box.y && actor.y < box.y + box.h) return "occupied";
    }
  }
  return null;
}

export function furnitureOverlapsLockedZone(state, def, tx, ty, rot) {
  const { w, h } = furnitureFootprint(def, rot);
  const footprint = { x: tx * TILE, y: ty * TILE, w: w * TILE, h: h * TILE };
  const unlocked = state.unlockedZones || ["starter"];
  return ZONES.some((z) => !unlocked.includes(z.id) && boxesOverlap(footprint, z.rect));
}

export function canPlaceFurniture(state, itemId, tx, ty, options) {
  return furniturePlacementIssue(state, itemId, tx, ty, options) === null;
}

/**
 * 이 배치가 입구에서 좌석·계산대로 가는 길을 새로 끊는가. 길이 없으면 손님이 가구를 뚫고 직선으로 걷는다.
 * 지금도 닿지 않던 곳은 따지지 않는다 (이미 막힌 배치로 저장된 가게가 가구를 못 옮기게 되면 안 된다).
 * placeFurniture·moveFurniture 가 확정 직전에 한 번 부른다 (빈칸 찾기처럼 여러 번 도는 furniturePlacementIssue 에는 넣지 않는다).
 */
export function furnitureCutsRoute(state, itemId, tx, ty, { rot = 0, ignoreUid = null } = {}) {
  const item = FURNITURE_CATALOG.find((f) => f.id === itemId);
  if (!blocksFurnitureWalk(item)) return false;
  const next = (state.placedFurniture || []).filter((f) => f.uid !== ignoreUid);
  next.push({ itemId, tx, ty, rot: furnitureRotation(rot) });
  const gridNow = getStateNavGrid(state);
  const gridNext = buildNavGrid({ ...state, placedFurniture: next }, NAV_LAYOUT);
  const before = reachableTiles(gridNow, ENTRANCE.x, ENTRANCE.y);
  const after = reachableTiles(gridNext, ENTRANCE.x, ENTRANCE.y);
  const reached = (grid, seen, p) => {
    const raw = worldToTile(p.x, p.y);
    const t = nearestWalkableTile(grid, raw.tx, raw.ty);
    return seen[t.ty * grid.cols + t.tx] === 1;
  };
  for (const p of [COUNTER_CHECKOUT_POINT, ...getUnlockedSeats(state)]) {
    if (reached(gridNow, before, p) && !reached(gridNext, after, p)) return true;
  }
  return false;
}

function refreshFurniturePaths(state, item) {
  if (!blocksFurnitureWalk(item)) return;
  const grid = getStateNavGrid(state);
  const boss = state.boss;
  const bossGoal = boss && Math.hypot(boss.targetX - boss.x, boss.targetY - boss.y) > 2
    ? { x: boss.targetX, y: boss.targetY } : null;
  for (const actor of [state.boss, ...(state.customers || []), ...(state.staffEntities || [])]) {
    const target = actor?.path?.at(-1) || (actor === boss ? bossGoal : null);
    if (!target) continue;
    actor.path = findPath(grid, actor.x, actor.y, target.x, target.y);
    if (actor === boss) {
      const goal = actor.path.at(-1) || actor;
      boss.targetX = goal.x;
      boss.targetY = goal.y;
    }
  }
}

/** 한 가게에 놓을 수 있는 개수 (0 = 제한 없음). 시상식 트로피는 받은 개수만큼 */
export function furnitureLimit(state, item) {
  if (item?.award) return awardTrophyCount(state, item.id);
  return item?.limit || 0;
}

/** 쿠폰이 있으면 다음 가구 1개 무료 */
export function placeFurniture(state, itemId, tx, ty, { rot = 0 } = {}) {
  const item = FURNITURE_CATALOG.find((f) => f.id === itemId);
  if (!item) return { ok: false, reason: "invalid" };
  if (!isFurnitureUnlocked(state, item)) return { ok: false, reason: "locked" };
  const limit = furnitureLimit(state, item);
  if (limit && (state.placedFurniture || []).filter((f) => f.itemId === itemId).length >= limit) return { ok: false, reason: "limit" };
  const useCoupon = item.cost > 0 && (state.meta?.coupons || 0) > 0; // 무료 기념품에는 쿠폰을 쓰지 않는다
  if (!useCoupon && state.gold < item.cost) return { ok: false, reason: "gold" };
  if (!canPlaceFurniture(state, itemId, tx, ty, { rot })) return { ok: false, reason: "blocked" };
  if (furnitureCutsRoute(state, itemId, tx, ty, { rot })) return { ok: false, reason: "blocked", issue: "route" };
  if (useCoupon) state.meta.coupons -= 1;
  else {
    state.gold -= item.cost;
    recordOutsideCash(state, "가구 배치", -item.cost);
  }
  const entry = { uid: "f-" + (++state.nextUid), itemId, tx, ty, rot: furnitureRotation(rot), paidGold: useCoupon ? 0 : item.cost };
  state.placedFurniture.push(entry);
  state.recent = { ...(state.recent || {}), furniture: { id: itemId, day: state.day || 1 } }; // 축 14-3 단골 대사 「새 가구 들어왔네요」
  refreshFurniturePaths(state, item);
  award(state, { hearts: 3, exp: 15, x: tx * TILE + 8, y: ty * TILE, text: useCoupon ? `${item.name} (쿠폰)` : `+${item.name}`, icon: "hammer", sound: "coin" });
  evaluateAchievements(state);
  return { ok: true, entry, coupon: useCoupon };
}

export function moveFurniture(state, uid, tx, ty, rot) {
  const entry = state.placedFurniture?.find((f) => f.uid === uid);
  if (!entry) return { ok: false, reason: "invalid" };
  rot = furnitureRotation(rot ?? entry.rot);
  if (!canPlaceFurniture(state, entry.itemId, tx, ty, { rot, ignoreUid: uid })) return { ok: false, reason: "blocked" };
  if (furnitureCutsRoute(state, entry.itemId, tx, ty, { rot, ignoreUid: uid })) return { ok: false, reason: "blocked", issue: "route" };
  Object.assign(entry, { tx, ty, rot });
  refreshFurniturePaths(state, FURNITURE_CATALOG.find((f) => f.id === entry.itemId));
  return { ok: true, entry };
}

/** 배치된 가구를 월드 좌표(px)로 찾는다. 겹치면 바닥 러그보다 입체 가구 우선 */
export function findPlacedFurnitureAt(state, wx, wy, padTiles = 0.28) {
  const placed = state?.placedFurniture;
  if (!Array.isArray(placed) || !Number.isFinite(wx) || !Number.isFinite(wy)) return null;
  const px = wx / TILE;
  const py = wy / TILE;
  for (const passProps of [true, false]) {
    for (let i = placed.length - 1; i >= 0; i--) {
      const f = placed[i];
      const def = FURNITURE_CATALOG.find((item) => item.id === f.itemId);
      if (!def) continue;
      const isProp = def.category !== "rug";
      if (isProp !== passProps) continue;
      const { w, h } = furnitureFootprint(def, f.rot);
      if (px >= f.tx - padTiles && px <= f.tx + w + padTiles && py >= f.ty - padTiles && py <= f.ty + h + padTiles) {
        return f;
      }
    }
  }
  return null;
}

export function furnitureRefund(f) {
  const def = FURNITURE_CATALOG.find((item) => item.id === f.itemId);
  if (Number.isSafeInteger(f.paidGold) && f.paidGold >= 0) return Math.floor(f.paidGold * 0.6);
  return def ? Math.floor(def.cost * 0.6) : 20;
}

export function removeFurniture(state, uid) {
  const idx = (state.placedFurniture || []).findIndex((f) => f.uid === uid);
  if (idx < 0) return { ok: false };
  const [removed] = state.placedFurniture.splice(idx, 1);
  const refund = furnitureRefund(removed);
  state.gold += refund;
  recordOutsideCash(state, "가구 회수", refund);
  return { ok: true, refund };
}

export function upgradeZonePcs(state, zoneId) {
  if (!state.unlockedZones.includes(zoneId)) return { ok: false, reason: "locked" };
  const tier = state.zonePcTier[zoneId] || 1;
  if (tier >= 3) return { ok: false, reason: "max" };
  const zone = getZoneDef(zoneId);
  const cost = pcUpgradeCost(zone, tier);
  if (state.gold < cost) return { ok: false, reason: "gold" };
  state.gold -= cost;
  recordOutsideCash(state, "PC 업그레이드", -cost);
  state.zonePcTier[zoneId] = tier + 1;
  resetWear(state, zoneId); // 새 PC = 새 장비
  award(state, { hearts: 8, exp: 35, x: zone.rect.x + zone.rect.w / 2, y: zone.rect.y + 30, text: `${zone.name} PC Lv.${tier + 1}!`, icon: "star", sound: "level" });
  return { ok: true, tier: tier + 1 };
}

/**
 * PC 일괄 업그레이드 미리보기 (12-11 노션 「반복 작업 일괄 처리」 중 PC만, 사용자 결정).
 * 해금된 구역 중 Lv.3 이 아닌 곳을 한 단계씩 올린다 — 단건 버튼과 같은 가격·같은 효과(묶어서 누르는 것뿐).
 * 잔고 바닥 방지: 사고 나서 남는 돈이 「올린 뒤 하루 운영비」보다 적으면 살 수 없다
 * (시뮬: 여유 없이 전부 사면 보통 플레이 잔고가 −233G 까지 내려감).
 * → { zones:[{id,name,from,to,cost}], total, left, reserve, dailyUp, ok, reason }
 */
export function upgradeAllPlan(state) {
  const zones = [];
  const tiers = { ...(state.zonePcTier || {}) };
  for (const z of ZONES) {
    if (!state.unlockedZones.includes(z.id)) continue;
    const tier = state.zonePcTier?.[z.id] || 1;
    if (tier >= 3) continue;
    zones.push({ id: z.id, name: z.name, from: tier, to: tier + 1, cost: pcUpgradeCost(z, tier) });
    tiers[z.id] = tier + 1;
  }
  const total = zones.reduce((a, z) => a + z.cost, 0);
  const now = openingCosts(state).total;
  const reserve = openingCosts({ ...state, zonePcTier: tiers }).total;
  const left = state.gold - total;
  const reason = !zones.length ? "max" : zones.length < 2 ? "single" : left < reserve ? "reserve" : null;
  return { zones, total, left, reserve, dailyUp: reserve - now, ok: !reason, reason };
}

/** 전 구역 PC 를 한 단계씩 한 번에 올린다. 조건이 안 되면 하나도 사지 않는다 */
export function upgradeAllZonePcs(state) {
  const plan = upgradeAllPlan(state);
  if (!plan.ok) return { ok: false, reason: plan.reason, plan };
  for (const z of plan.zones) upgradeZonePcs(state, z.id);
  return { ok: true, total: plan.total, count: plan.zones.length };
}

/** 장기 스케일링: 낡은 구역 장비 정비 (노후도 0 · 「새로 정비한 장비」 만족 보너스) */
export function zoneServiceCost(state, zoneId) {
  const zone = getZoneDef(zoneId);
  return zone ? serviceCost(state, zoneId, activeZoneSeats(state, zone).length) : 0;
}

export function serviceZonePcs(state, zoneId) {
  if (!state.unlockedZones.includes(zoneId)) return { ok: false, reason: "locked" };
  if (!canService(state, zoneId)) return { ok: false, reason: "fresh" };
  const cost = zoneServiceCost(state, zoneId);
  if (state.gold < cost) return { ok: false, reason: "gold" };
  const zone = getZoneDef(zoneId);
  state.gold -= cost;
  recordOutsideCash(state, "장비 정비", -cost);
  resetWear(state, zoneId);
  award(state, { hearts: 2, exp: 10, x: zone.rect.x + zone.rect.w / 2, y: zone.rect.y + 30, text: `${zone.name} 장비를 손봤어요`, icon: "wrench", sound: "coin" });
  return { ok: true, cost };
}

/** 일괄 정비 미리보기: 정비할 수 있는 구역과 구역별 비용·합계 (정비할 게 없는 구역은 뺀다) */
export function serviceAllPlan(state) {
  const zones = [];
  for (const z of ZONES) {
    if (!state.unlockedZones.includes(z.id) || !canService(state, z.id)) continue;
    zones.push({ id: z.id, name: z.name, cost: zoneServiceCost(state, z.id) });
  }
  return { zones, total: zones.reduce((a, z) => a + z.cost, 0) };
}

/** 전 구역 장비를 한 번에 정비한다. 합계를 못 내면 하나도 하지 않는다 */
export function serviceAllZonePcs(state) {
  const plan = serviceAllPlan(state);
  if (!plan.zones.length) return { ok: false, reason: "fresh" };
  if (state.gold < plan.total) return { ok: false, reason: "gold", total: plan.total };
  for (const z of plan.zones) serviceZonePcs(state, z.id);
  return { ok: true, total: plan.total, count: plan.zones.length };
}

export function unlockOrUpgradeRecipe(state, recipeId) {
  const def = RECIPES.find((r) => r.id === recipeId);
  if (!def) return { ok: false };
  if (!isRecipeAvailable(state, def)) return { ok: false, reason: "locked" };
  const lv = state.recipes[recipeId] || 0;
  if (lv >= 5) return { ok: false, reason: "max" };
  const cost = recipeUpgradeCost(def, lv);
  if (state.gold < cost) return { ok: false, reason: "gold" };
  state.gold -= cost;
  recordOutsideCash(state, "레시피 강화", -cost);
  state.recipes[recipeId] = lv + 1;
  state.recent = { ...(state.recent || {}), recipe: { id: recipeId, day: state.day || 1 } }; // 축 14-3 단골 대사 「신메뉴·맛이 좋아졌어요」
  award(state, { hearts: 4, exp: 20, x: COUNTER_BOX.x + 80, y: COUNTER_BOX.y, text: `${def.name} Lv.${lv + 1}`, icon: "bowl", sound: "level" });
  evaluateAchievements(state);
  return { ok: true, level: lv + 1 };
}

/** 구형(1직군 1인) 세이브와 다중 고용 로스터 동기화 */
export function ensureStaffRoster(state) {
  if (!Array.isArray(state.staffRoster)) state.staffRoster = [];
  if (!state.staffFiredToday || typeof state.staffFiredToday !== "object") state.staffFiredToday = {};
  if (!Number.isFinite(state.firedWageToday)) state.firedWageToday = 0;
  if (!Array.isArray(state.staffEntities)) state.staffEntities = [];
  for (const t of STAFF_TYPES) {
    const entries = state.staffRoster.filter((r) => r.type === t.id);
    const hiredLv = state.staffHired?.[t.id] || 0;
    if (entries.length === 0 && hiredLv > 0) {
      const uid = "stf-" + t.id;
      const entry = { uid, type: t.id, mgmtKey: t.id, lv: hiredLv, hiredDay: state.day || 1 };
      state.staffRoster.push(entry);
      if (!state.staffEntities.some((e) => e.id === uid || e.type === t.id)) {
        state.staffEntities.push({
          id: uid, type: t.id, mgmtKey: t.id,
          x: 432 + (state.staffEntities.length * 24) % 72, y: 492, dir: "down", targetSeatId: null, workTimer: 0,
        });
      }
    }
  }
  for (const e of state.staffEntities) {
    if (!e.mgmtKey) {
      const match = state.staffRoster.find((r) => r.uid === e.id) || state.staffRoster.find((r) => r.type === e.type);
      e.mgmtKey = match?.mgmtKey || e.type;
    }
  }
  return state.staffRoster;
}

function syncStaffHired(state) {
  if (!state.staffHired) state.staffHired = { cat_server: 0, bear_cleaner: 0, tech_squirrel: 0, dog_manager: 0 };
  for (const t of STAFF_TYPES) {
    const list = (state.staffRoster || []).filter((r) => r.type === t.id);
    state.staffHired[t.id] = list.length ? Math.max(...list.map((r) => r.lv || 1)) : 0;
  }
}

/** 구역 확장에 따른 직군별 최대 고용 상한 (매니저는 1인 고정, 나머지는 기본 1 + 확장 존당 +1, 최대 3) */
export function maxStaffCount(state, typeId) {
  if (typeId === "dog_manager") return 1;
  const zones = Math.max(1, state?.unlockedZones?.length || 1);
  return Math.min(3, 1 + (zones - 1));
}

export function staffRosterOf(state, typeId) {
  return (state?.staffRoster || []).filter((r) => r.type === typeId);
}

export function staffInstanceDailyWage(state, entry) {
  if (!entry) return 0;
  const list = staffRosterOf(state, entry.type);
  const rank = Math.max(0, list.indexOf(entry));
  return Math.round(staffDailyWage(entry.type, entry.lv || 1) * (STAFF_MULTI_MULT[rank] || STAFF_MULTI_MULT[STAFF_MULTI_MULT.length - 1]));
}

export function staffFireSeverance(state, uid) {
  const entry = (state?.staffRoster || []).find((r) => r.uid === uid);
  if (!entry) return 0;
  return Math.round(staffInstanceDailyWage(state, entry) * 0.5);
}

export function hireAdditionalStaff(state, typeId) {
  const def = STAFF_TYPES.find((s) => s.id === typeId);
  if (!def) return { ok: false, reason: "invalid" };
  if (scenarioRule(state, "noStaff")) return { ok: false, reason: "scenario" }; // 시나리오 「알바 없이 일주일」
  ensureStaffRoster(state);
  if (state.staffFiredToday?.[typeId] === state.day) return { ok: false, reason: "fired_today" };
  const list = staffRosterOf(state, typeId);
  const cap = maxStaffCount(state, typeId);
  if (list.length >= cap) return { ok: false, reason: "cap" };
  const mult = STAFF_MULTI_MULT[list.length] || STAFF_MULTI_MULT[STAFF_MULTI_MULT.length - 1];
  const cost = Math.round(def.baseCost * mult);
  if (state.gold < cost) return { ok: false, reason: "gold" };
  state.gold -= cost;
  recordOutsideCash(state, "직원 채용·강화", -cost);
  const hasDefaultMgmt = list.some((r) => r.mgmtKey === typeId);
  const uid = !hasDefaultMgmt && !(state.staffEntities || []).some((e) => e.id === "stf-" + typeId)
    ? "stf-" + typeId
    : `stf-${typeId}-${++state.nextUid}`;
  const mgmtKey = !hasDefaultMgmt ? typeId : uid;
  const entry = { uid, type: typeId, mgmtKey, lv: 1, hiredDay: state.day || 1 };
  state.staffRoster.push(entry);
  state.staffEntities.push({
    id: uid,
    type: typeId,
    mgmtKey,
    x: 432 + (state.staffEntities.length * 24) % 72,
    y: 492,
    dir: "down",
    targetSeatId: null,
    workTimer: 0,
  });
  syncStaffHired(state);
  award(state, { hearts: 10, exp: 35, x: 452, y: 472, text: `${josa(def.name, "을/를")} 뽑았어요! 인기도 +10`, icon: "paw", sound: "level" });
  evaluateAchievements(state);
  return { ok: true, entry, level: 1, count: list.length + 1 };
}

export function upgradeStaffInstance(state, uid) {
  ensureStaffRoster(state);
  const entry = state.staffRoster.find((r) => r.uid === uid);
  if (!entry) return { ok: false, reason: "invalid" };
  const def = STAFF_TYPES.find((s) => s.id === entry.type);
  if (!def || entry.lv >= def.maxLv) return { ok: false, reason: "max" };
  const list = staffRosterOf(state, entry.type);
  const rank = Math.max(0, list.indexOf(entry));
  const mult = STAFF_MULTI_MULT[rank] || STAFF_MULTI_MULT[STAFF_MULTI_MULT.length - 1];
  const cost = Math.round((def.baseCost + entry.lv * def.stepCost) * mult);
  if (state.gold < cost) return { ok: false, reason: "gold" };
  state.gold -= cost;
  recordOutsideCash(state, "직원 채용·강화", -cost);
  entry.lv += 1;
  syncStaffHired(state);
  award(state, { hearts: 10, exp: 35, x: 452, y: 472, text: `${def.name} 승급 Lv.${entry.lv}`, icon: "paw", sound: "level" });
  evaluateAchievements(state);
  return { ok: true, entry, level: entry.lv };
}

export function fireStaff(state, uid) {
  ensureStaffRoster(state);
  const idx = state.staffRoster.findIndex((r) => r.uid === uid);
  if (idx < 0) return { ok: false, reason: "invalid" };
  const entry = state.staffRoster[idx];
  const dailyWage = staffInstanceDailyWage(state, entry);
  const mgmtKey = entry.mgmtKey || entry.type;
  const wf = wageFactor(state, mgmtKey);
  const owedToday = Math.round(dailyWage * wf);
  const severance = Math.round(dailyWage * 0.5);
  // 오늘 일급: 영업을 시작했으면 이미 운영비로 냈다. 영업 전이면 오늘 운영비에 얹는다
  if (!state.ledger?.openPaid) state.firedWageToday = (state.firedWageToday || 0) + owedToday;
  state.gold -= severance;
  recordOutsideCash(state, "알바 퇴직금", -severance);
  state.staffRoster.splice(idx, 1);
  // 관리 기록(피로·숙련·특성)도 지운다 — 남겨 두면 다시 뽑은 새 알바가 물려받고 기록이 계속 쌓인다
  if (state.staffMgmt && !state.staffRoster.some((r) => (r.mgmtKey || r.type) === mgmtKey)) delete state.staffMgmt[mgmtKey];
  state.staffEntities = (state.staffEntities || []).filter((e) => e.id !== uid);
  if (entry.type === "tech_squirrel") {
    for (const ss of Object.values(state.seatStates || {})) {
      if (ss?.repairLockedBy === uid || (ss?.repairLockedBy === "tech_squirrel" && !state.staffRoster.some((r) => r.type === "tech_squirrel"))) {
        ss.repairLockedBy = null;
      }
    }
  }
  state.staffFiredToday[entry.type] = state.day || 1;
  syncStaffHired(state);
  const def = STAFF_TYPES.find((s) => s.id === entry.type);
  addEvent(state, { kind: "heart", icon: "warn", x: 452, y: 472, text: `${josa(def?.name || "직원", "이/가")} 그만뒀어요. 퇴직금 ${severance}G`, sound: "tap" });
  return { ok: true, severance, owedToday, typeId: entry.type };
}

export function hireOrUpgradeStaff(state, typeId) {
  ensureStaffRoster(state);
  const list = staffRosterOf(state, typeId);
  if (list.length === 0) return hireAdditionalStaff(state, typeId);
  return upgradeStaffInstance(state, list[0].uid);
}

function customerAt(state, seatId) {
  const ss = state.seatStates[seatId];
  if (!ss?.occupantId) return null;
  return state.customers.find((c) => c.id === ss.occupantId) || null;
}

const clampSat = (v) => Math.max(0, Math.min(100, v));

export function resolveSeatAction(state, seatId, { byStaff = false, now = Date.now(), cookQuality = "good", skipMove = false, autoPriceMult = 1 } = {}) {
  const ss = state.seatStates[seatId];
  const seat = getSeatDef(seatId);
  if (!ss || !seat) return { ok: false };

  let comboMult = 1.0;
  if (!byStaff) {
    state.ledger.manual += 1;
    state.combo = now <= (state.comboUntil || 0) ? (state.combo || 0) + 1 : 1;
    state.comboUntil = now + 5500;
    if (state.combo >= 2) comboMult = Math.min(1.4, 1 + (state.combo - 1) * 0.1);
  }
  const moveBoss = (dy) => {
    if (byStaff || skipMove) return;
    state.boss.targetX = seat.x;
    state.boss.targetY = Math.min(WORLD_H - 32, seat.y + dy);
  };

  if (ss.need === "order") {
    const rec = RECIPES.find((r) => r.id === ss.recipeId) || RECIPES[0];
    const rLv = state.recipes[rec.id] || 1;
    const cust = customerAt(state, seatId);
    const vipMult = ss.vip ? BALANCE.vipOrderMult : 1.0;
    const regMult = cust?.regular ? BALANCE.regularOrderMult : 1.0;
    // 알바는 항상 GOOD, 피로 실수(cookQuality "miss")만 예외
    const qDef = byStaff ? (cookQuality === "miss" ? COOK_QUALITY.miss : COOK_QUALITY.good) : (COOK_QUALITY[cookQuality] || COOK_QUALITY.good);
    const basePrice = recipeSellPrice(rec, rLv);
    // 메뉴 가격 ±20% (원가는 기본가 기준이라 올린 만큼 마진이 붙는다)
    const price = Math.max(1, Math.round(basePrice * menuPriceMult(state, rec.id)));
    const setMult = ss.set ? BALANCE.snack.setDiscount : 1;
    const buildMult = hasPerk(state, "ramenhouse") ? BALANCE.builds.ramenhouse.snack : 1;
    const gold = Math.max(1, Math.round(price * setMult * vipMult * regMult * comboMult * qDef.mult * buildMult * autoPriceMult));
    const { cost: cogs } = orderCost(state, rec.id, basePrice);
    const hearts = Math.max(0, (ss.vip ? 9 : 4) + qDef.bonusHearts);
    const wasSet = Boolean(ss.set);
    ss.need = null;
    ss.recipeId = null;
    ss.vip = false;
    ss.set = false;
    ss.orderWaitSec = 0;
    state.ledger.served += 1;
    state.stats.served += 1;
    state.meta.stats.served += 1;
    if (isNight(state)) state.ledger.nightInc += gold;
    if (cust) {
      bumpSat(state, cust, "cook", BALANCE.sat.cook[qDef.id]);
      if (wasSet) bumpSat(state, cust, "set", BALANCE.snack.setSat);
      if (!wasSet) {
        const follow = setFollowUp(state, rec.id);
        if (follow) cust.followUp = { recipeId: follow, at: cust.elapsed + 2 };
      }
    }
    if (!byStaff && qDef.id === "perfect" && rec.id === "cup_ramen" && isNight(state)) state.meta.stats.midnightRamen = 1;
    if ((rec.id === "cup_ramen" || rec.id === "night_ramen") && isPeakTime(state.minutes)) {
      const list = Array.isArray(state.ledger.peakRamenTimes) ? state.ledger.peakRamenTimes : (state.ledger.peakRamenTimes = []);
      list.push(now);
      while (list.length > 0 && now - list[0] > 30_000) list.shift();
      if (list.length >= 5) state.meta.stats.ramenMaster = 1;
    }
    if (!byStaff) {
      const m = state.meta.stats;
      if (qDef.id === "perfect") {
        state.ledger.perfect += 1;
        m.perfectRun += 1;
        m.maxPerfectRun = Math.max(m.maxPerfectRun, m.perfectRun);
      } else {
        m.perfectRun = 0;
      }
    }
    const comboSuffix = !byStaff && state.combo >= 2 ? ` (${state.combo}콤보)` : "";
    const qualityPrefix = autoPriceMult < 1 ? "셀프 조리 " : qDef.id === "perfect" ? "PERFECT " : qDef.id === "miss" ? "살짝 탐 " : "";
    // 사장님이 직접 서빙한 판매는 화면 하단 토스트로도 금액을 남긴다 (QA5 재검수: 붓기 결과에 G 표시 없음)
    const qualityNote = qDef.id === "perfect" ? " (PERFECT라 140%)" : qDef.id === "miss" ? " (살짝 타서 60%)" : "";
    const saleToast = byStaff ? null : `${rec.name} 판매 +${gold}G${qualityNote}`;
    award(state, { toast: saleToast, gold, hearts, exp: rec.baseExp, inc: "snack", x: seat.x, y: seat.y - 26, text: autoPriceMult < 1 ? `셀프 +${gold}G` : byStaff ? `+${gold}G` : `${qualityPrefix}+${gold}G${comboSuffix}`, icon: byStaff ? "bowl" : ({ perfect: "sparkle", good: "check", miss: "poof" })[qDef.id], sound: qDef.sound, fx: "coin", auto: byStaff });
    payLive(state, "cogs", cogs);
    recordMenuSale(state, rec.id, gold, { bySet: wasSet });
    // 메뉴 숙련도 (축 3): 누적 판매로 단계가 오르고, 잘 키운 메뉴는 단골이 알아본다
    recordDongjiBowl(state, rec.id); // 동지 팥죽: 액운 방지 (그날 PC 고장 확률 감소)
    recordCoopSale(state, rec.id, now); // 서버 공동 목표 (축 14-8): 그 기간 목표 메뉴를 팔면 내 기여 +1
    const mastery = recordMenuMastery(state, rec.id);
    if (mastery.leveledUp) {
      award(state, { toast: `${rec.name} 메뉴 숙련도 ★${mastery.lv} 「${mastery.label}」!`, hearts: 3 + mastery.lv, x: seat.x, y: seat.y - 40, text: `★${mastery.lv} ${mastery.label}`, icon: "star", sound: "level" });
    }
    if (cust?.regular && menuMastery(state, rec.id).lv >= MASTERY_REGULAR_LV) bumpSat(state, cust, "mastery", MASTERY_REGULAR_SAT);
    if (cust) {
      recordQuestActivity(state, "serve", { customer: cust, recipeId: rec.id });
      if (cust.regularRequest?.id === "menu" && cust.regularRequest.recipeId === rec.id) {
        resolveRegularRequest(state, cust, null, true);
      }
    }
    let tip = 0;
    if (!byStaff && qDef.id === "perfect") {
      tip = BALANCE.tip.perfect;
      award(state, { gold: tip, inc: "tip" });
    }
    moveBoss(16);
    evaluateAchievements(state);
    return { ok: true, kind: "order", gold, cogs, tip, quality: qDef.id };
  }

  if (ss.need === "extend") return resolveExtend(state, seatId, { auto: byStaff });

  if (ss.need === "repair") {
    const issue = issueDef(ss.repairKind);
    ss.need = null;
    ss.repairLockedBy = null;
    ss.repairKind = null;
    const cust = customerAt(state, seatId);
    if (cust) cust.needChecked = true;
    state.ledger.repaired += 1;
    state.stats.repaired += 1;
    state.meta.stats.repaired += 1;
    award(state, { hearts: 4, exp: 18, x: seat.x, y: seat.y - 26, text: byStaff ? "수리 완료" : issue.fix, icon: issue.icon, sound: "clean", fx: "clean", auto: byStaff });
    moveBoss(16);
    return { ok: true, kind: "repair", gold: 0 };
  }

  if (ss.dirty && !ss.occupantId) {
    ss.dirty = false;
    ss.dirtyAt = 0;
    state.ledger.cleaned += 1;
    state.stats.cleaned += 1;
    state.meta.stats.cleaned += 1;
    if (!byStaff) state.meta.stats.bossCleaned = (state.meta.stats.bossCleaned || 0) + 1; // 칭호 「청소부 사장·청소왕」은 사장님 손으로 치운 것만
    award(state, { hearts: 3, exp: 14, x: seat.x, y: seat.y - 20, text: "청소 완료", icon: "broom", sound: "clean", fx: "clean", auto: byStaff });
    moveBoss(14);
    return { ok: true, kind: "clean", gold: 0 };
  }
  return { ok: false };
}

/**
 * 시간 충전 (12-13): 「연장?」 손님의 시간을 늘린다. 사장님은 카운터 PC에서, 키오스크가 있으면 손님이 스스로.
 * 요금은 따로 받지 않는다 — 퇴장 때 쓴 시간만큼 계산되니 더 머문 만큼 더 낸다.
 */
/** 패치 데이: 전 좌석 패치 끝. by = boss(카운터) | staff(다람쥐가 문 열 때) | auto(오전에 저절로) */
export function finishPatch(state, by = "boss") {
  const p = applyPatch(state, by);
  if (!p) return null;
  // 업적 「패치 완료」: 사장님이나 알바가 받은 패치만 (오전에 저절로 끝난 건 세지 않음)
  if (by !== "auto" && state.meta?.stats) state.meta.stats.patches = (state.meta.stats.patches || 0) + 1;
  // 이미 「패치 대기」로 멈춘 자리도 같이 풀린다 (안 받아도 손해는 작게, 12-14 검수)
  for (const ss of Object.values(state.seatStates || {})) {
    if (ss?.need === "repair" && ss.repairKind === "patch") {
      ss.need = null;
      ss.repairLockedBy = null;
      ss.repairKind = null;
    }
  }
  const name = gameDef(p.game)?.name || "게임";
  if (by === "auto") {
    addEvent(state, { kind: "toast", icon: "gear", toast: `${name} 패치가 다 받아졌어요` });
  } else {
    award(state, {
      hearts: by === "boss" ? PATCH_DAY.hearts : 0, x: COUNTER_CHECKOUT_POINT.x, y: COUNTER_CHECKOUT_POINT.y - 30, icon: "gear",
      text: "전 좌석 패치 완료",
      toast: by === "staff" ? `수리 다람쥐가 ${name} 패치를 받아 뒀어요. 오늘은 ${name} 손님이 몰려요` : `모든 자리에 ${name} 패치를 마쳤어요. 오늘은 ${name} 손님이 몰려요`,
    });
  }
  return p;
}

export function resolveExtend(state, seatId, { auto = false } = {}) {
  const ss = state.seatStates?.[seatId];
  const seat = getSeatDef(seatId);
  if (!ss || !seat || ss.need !== "extend") return { ok: false };
  ss.need = null;
  ss.extendWait = 0;
  const c = customerAt(state, seatId);
  if (!c) return { ok: false };
  const add = (c.baseStay || c.stayDuration) * EXTEND.addRatio;
  c.stayDuration += add;
  c.needChecked = false; // 더 머무는 손님은 출출해져 한 번 더 주문하거나(밤샘 라면), PC가 말썽일 수 있다 (확률은 EXTEND.againMult배)
  c.extendRoll = true;
  bumpSat(state, c, "extend", EXTEND.sat);
  const minutes = Math.max(10, Math.round((add * BALANCE.gameMinPerSec) / 10) * 10);
  state.ledger.extended = (state.ledger.extended || 0) + 1;
  if (state.meta?.stats) state.meta.stats.extends = (state.meta.stats.extends || 0) + 1; // 업적 「시간 연장 장인」
  award(state, { hearts: EXTEND.hearts, exp: 8, x: seat.x, y: seat.y - 26, text: `+${minutes}분 충전`, icon: "alarm", sound: "coin", auto });
  return { ok: true, kind: "extend", minutes };
}

/** 영업 중 달성형(count) 미션 보상 수령 */
export function claimQuest(state, questId) {
  const q = state.quests.find((item) => item.id === questId);
  const def = questDef(questId);
  if (!q || !def || q.claimed || def.kind !== "count") return { ok: false };
  if ((def.read(state.ledger) || 0) < (q.goal ?? def.goal)) return { ok: false };
  q.claimed = true;
  const rw = questReward(def);
  award(state, { gold: rw.gold, hearts: rw.hearts, exp: rw.exp, inc: "quest", x: 160, y: 120, text: `미션 달성 +${rw.gold}G`, icon: "quest", sound: "level" });
  return { ok: true };
}

/** 주간 미션 보상 수령 (축 5) */
export function claimWeeklyQuest(state, id) {
  const r = takeWeekly(state, id);
  if (!r) return { ok: false };
  award(state, { gold: r.gold, hearts: r.hearts, exp: r.exp, inc: "quest", x: 160, y: 120, toast: `주간 미션 「${r.title}」 달성! +${r.gold}G`, text: `주간 미션 +${r.gold}G`, icon: "quest", sound: "level" });
  return { ok: true, ...r };
}

/** 실제 날짜 기준 출석 (게임 일차와 무관). dateStr: "YYYY-MM-DD" */
export function claimAttendance(state, dateStr) {
  const a = state.meta.attendance;
  if (!dateStr || a.lastDate === dateStr) return { ok: false, reason: "today" };
  const prev = new Date(dateStr + "T00:00:00Z");
  prev.setUTCDate(prev.getUTCDate() - 1);
  const yesterday = prev.toISOString().slice(0, 10);
  a.streak = a.lastDate === yesterday ? a.streak + 1 : 1;
  a.lastDate = dateStr;
  const coupon = a.streak % BALANCE.attendance.couponEvery === 0;
  if (coupon) state.meta.coupons += 1;
  award(state, { gold: BALANCE.attendance.gold, hearts: 2, inc: "quest", x: 400, y: 160, text: `출석 ${a.streak}일째 +${BALANCE.attendance.gold}G`, icon: "gift", sound: "level" });
  return { ok: true, streak: a.streak, coupon };
}

export function talkToNpc(state, townId) {
  if (!state.friendships[townId]) state.friendships[townId] = { hearts: 1, talkedDay: 0, giftedDay: 0 };
  const f = state.friendships[townId];
  if (f.talkedDay < state.day) {
    f.talkedDay = state.day;
    f.hearts = Math.min(5, f.hearts + 1);
    award(state, { hearts: 4, exp: 14, x: state.boss.x, y: state.boss.y - 24, text: "더 친해졌어요", icon: "heart", sound: "heart", fx: "heart" });
    evaluateAchievements(state);
    return { ok: true, firstToday: true, hearts: f.hearts };
  }
  return { ok: true, firstToday: false, hearts: f.hearts };
}

export function giftNpc(state, townId) {
  if (state.gold < 25) return { ok: false, reason: "gold" };
  if (!state.friendships[townId]) state.friendships[townId] = { hearts: 1, talkedDay: 0, giftedDay: 0 };
  const f = state.friendships[townId];
  if (f.giftedDay >= state.day) return { ok: false, reason: "today" };
  state.gold -= 25;
  recordOutsideCash(state, "주민 선물", -25);
  f.giftedDay = state.day;
  f.hearts = Math.min(5, f.hearts + 1);
  award(state, { hearts: 8, exp: 25, x: state.boss.x, y: state.boss.y - 26, text: "감동! 인기도 +8", icon: "gift", sound: "level", fx: "heart" });
  evaluateAchievements(state);
  return { ok: true, hearts: f.hearts };
}

const NAV_LAYOUT = {
  zones: ZONES,
  counterBox: COUNTER_BOX,
  fixedObstacles: FIXED_OBSTACLES,
  entrance: ENTRANCE,
  kitchenAnchor: KITCHEN_ANCHOR,
  furnitureCatalog: FURNITURE_CATALOG,
  activeSeats: activeZoneSeats, // PC 책상을 길찾기 장애물로 막는다 (12-11 「책상 뚫고 지나감」)
};

export function getStateNavGrid(state) {
  return getNavGrid(state, NAV_LAYOUT);
}

function movePoint(entity, tx, ty, speed, dt) {
  const dx = tx - entity.x;
  const dy = ty - entity.y;
  const dist = Math.hypot(dx, dy);
  if (dist <= 2) {
    entity.x = tx;
    entity.y = ty;
    return true;
  }
  const step = Math.min(dist, speed * dt);
  entity.x += (dx / dist) * step;
  entity.y += (dy / dist) * step;
  entity.dir = Math.abs(dy) > Math.abs(dx) * 1.1 ? (dy < 0 ? "up" : "down") : (dx < 0 ? "left" : "right");
  return false;
}

/** A* 웨이포인트 배열을 따라 이동 (코너에서 남은 이동 거리를 다음 구간으로 자연스럽게 이어줌) */
function stepAlongPath(entity, speed, dt) {
  const path = entity.path;
  if (!Array.isArray(path) || path.length === 0) return true;
  let budget = speed * dt;
  while (path.length > 0 && budget > 0) {
    const wp = path[0];
    const dx = wp.x - entity.x;
    const dy = wp.y - entity.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= 1.5) {
      entity.x = wp.x;
      entity.y = wp.y;
      path.shift();
      continue;
    }
    entity.dir = Math.abs(dy) > Math.abs(dx) * 1.1 ? (dy < 0 ? "up" : "down") : (dx < 0 ? "left" : "right");
    if (budget >= dist) {
      entity.x = wp.x;
      entity.y = wp.y;
      budget -= dist;
      path.shift();
    } else {
      entity.x += (dx / dist) * budget;
      entity.y += (dy / dist) * budget;
      budget = 0;
    }
  }
  return path.length === 0;
}

function releaseRepairLock(state, owner) {
  for (const ss of Object.values(state.seatStates || {})) {
    if (ss && ss.repairLockedBy === owner) ss.repairLockedBy = null;
  }
}

export function isRepairActivelyAssigned(state, seatId) {
  const ss = state.seatStates?.[seatId];
  if (!ss || ss.need !== "repair") return false;
  if (state.boss?.task?.kind === "repair" && state.boss.task.seatId === seatId) return true;
  for (const stf of state.staffEntities || []) {
    const key = stf.mgmtKey || stf.type; // 결근·교대는 알바마다 다르다 (같은 종류 2명)
    if (stf.type === "tech_squirrel" && stf.targetSeatId === seatId && !isAbsent(state, key) && onShift(state, key)) {
      return true;
    }
  }
  return false;
}

/** 자동 정산 여부: 무인 키오스크 구매, 셀프 키오스크 가구 배치, 또는 매니저 강아지 고용 시 자동 정산 */
export function hasAutoCheckout(state) {
  return Boolean(
    state?.upgrades?.autoKiosk
    || (state?.staffHired?.dog_manager || 0) > 0
    || (state?.placedFurniture || []).some((f) => f.itemId === "self_kiosk"),
  );
}

/** 무인 결제 키오스크 구매 -> 즉시 자동 정산 전환 */
export function buyAutoKiosk(state) {
  if (!state.upgrades) state.upgrades = { autoKiosk: false };
  if (state.upgrades.autoKiosk) return { ok: false, reason: "already" };
  const cost = BALANCE.autoKioskCost || 450;
  if (state.gold < cost) return { ok: false, reason: "gold" };
  state.gold -= cost;
  recordOutsideCash(state, "무인 키오스크", -cost);
  state.upgrades.autoKiosk = true;
  award(state, {
    hearts: 8,
    exp: 35,
    x: KIOSK_POINT.x,
    y: KIOSK_POINT.y - 24,
    text: "무인 키오스크를 들였어요. 이제 계산은 알아서 돼요",
    icon: "star",
    sound: "level",
    fx: "unlock",
  });
  // 이미 카운터 대기 중인 손님 즉시 자동 정산
  resolveCounterCheckout(state, { byStaff: true });
  return { ok: true, cost };
}

/** 백업 회선 구매 (장애 지속 시간 60분 -> 10분) */
export function buyBackupLine(state) {
  if (!state.licenses) state.licenses = { night: false, backupLine: false };
  if (state.licenses.backupLine) return { ok: false, reason: "already" };
  const cost = BALANCE.events.outage.backupLineCost;
  if (state.gold < cost) return { ok: false, reason: "gold" };
  state.gold -= cost;
  recordOutsideCash(state, "백업 회선", -cost);
  state.licenses.backupLine = true;
  return { ok: true, cost };
}

/** 서빙 알바 숙련도 팁 보너스 (가장 숙련된 고양이 서버 기준) */
function serverTipBonus(state) {
  const keys = (state.staffRoster || []).filter((r) => r.type === "cat_server").map((r) => r.mgmtKey || r.type);
  if (!keys.length && state.staffHired?.cat_server) keys.push("cat_server");
  let best = 0;
  for (const k of keys) best = Math.max(best, staffProficiency(state, k).tipBonus || 0);
  return 1 + best;
}

function rollCheckoutTip(state, c, sat) {
  const seat = c?.seatId ? getSeatDef(c.seatId) : null;
  const catTipBonus = (seat && furnitureNearSeat(state, seat, "cat_tower") > 0) || (state.placedFurniture || []).some((f) => f.itemId === "cat_tower") ? 0.08 : 0;
  if (sat < BALANCE.tip.satThreshold || Math.random() >= (BALANCE.tip.chance + catTipBonus) || c.specGap || hasPerk(state, "turnover")) return;
  const managerLv = state.staffHired?.dog_manager || 0;
  const personaTip = (CUSTOMER_PERSONAS[c.persona]?.tipMult || 1)
    * (CROWDS[c.crowd]?.tip || 1)
    * (gameDef(c.game)?.tip || 1)
    * (districtOf(state).tip || 1);
  const raw = BALANCE.tip.min + Math.floor(Math.random() * (BALANCE.tip.max - BALANCE.tip.min + 1));
  award(state, { gold: Math.round(raw * (1 + managerLv * BALANCE.tip.managerBoostPerLv) * tipMult(state) * serverTipBonus(state) * personaTip), inc: "tip" });
}

function settlePendingCheckout(state, c, { auto = false, late = false } = {}) {
  const pc = c.pendingCheckout;
  if (!pc) return 0;
  const L = state.ledger;
  const fee = late ? Math.max(1, Math.round(pc.fee * (BALANCE.manualCheckout.lateFeeMult || 0.75))) : pc.fee;
  const sat = clampSat(c.sat ?? pc.sat ?? BALANCE.sat.start);
  L.satSum += sat;
  L.satN += 1;
  const heartDelta = late ? -2 : (sat < BALANCE.sat.lostBelow ? -3 : sat >= 70 ? (pc.tier >= 2 ? 3 : 2) : 1);
  if (pc.night) L.nightInc += fee;
  const px = COUNTER_CHECKOUT_POINT.x;
  const py = COUNTER_CHECKOUT_POINT.y - 24;
  award(state, {
    gold: fee,
    hearts: heartDelta,
    exp: late ? 5 : 12,
    inc: "pc",
    x: px,
    y: py,
    text: late ? `+${fee}G (대기 불만)` : (auto ? `+${fee}G` : `+${fee}G 정산!`),
    icon: late ? "warn" : "gold",
    sound: late ? "miss" : "coin",
    fx: late ? null : "coin",
    auto,
  });
  if (!late) rollCheckoutTip(state, c, sat);
  c.pendingCheckout = null;
  if (Array.isArray(state.counterQueue)) {
    state.counterQueue = state.counterQueue.filter((q) => q.customerId !== c.id);
  }
  c.state = "leaving";
  c.path = findPath(getStateNavGrid(state), c.x, c.y, ENTRANCE.x, ENTRANCE.y + 8);
  return fee;
}

/** 카운터 계산 대기 손님 일괄 정산 (사장님 수동 정산 또는 자동화 전환 시 호출) */
export function resolveCounterCheckout(state, { byStaff = false } = {}) {
  const waiting = (state.customers || []).filter((c) => c.state === "checkout_wait" && c.pendingCheckout);
  if (!waiting.length) {
    if (Array.isArray(state.counterQueue)) state.counterQueue = [];
    return { ok: false, count: 0, gold: 0 };
  }
  let totalGold = 0;
  for (const c of waiting) {
    totalGold += settlePendingCheckout(state, c, { auto: byStaff, late: false });
  }
  if (!byStaff) state.ledger.manual += waiting.length;
  return { ok: true, count: waiting.length, gold: totalGold };
}

/** 사장님 이동 지시 (A* 우회 경로 생성 + 기존 작업 취소) */
export function assignBossMove(state, tx, ty) {
  if (state.boss.task?.kind === "repair") releaseRepairLock(state, "boss");
  state.boss.task = null;
  state.boss.carryingRecipeId = null;
  state.boss.carryingItem = null;
  if ((state.activeFloor || 1) !== 1) {
    const gx = Math.max(24, Math.min(WORLD_W - 24, tx));
    const gy = Math.max(64, Math.min(WORLD_H - 24, ty));
    state.boss.path = [{ x: gx, y: gy }];
    state.boss.targetX = gx;
    state.boss.targetY = gy;
    return { ok: true, path: state.boss.path, target: { x: gx, y: gy } };
  }
  const grid = getStateNavGrid(state);
  const path = findPath(grid, state.boss.x, state.boss.y, tx, ty);
  const last = path[path.length - 1] || { x: state.boss.x, y: state.boss.y };
  state.boss.path = path;
  state.boss.targetX = last.x;
  state.boss.targetY = last.y;
  return { ok: true, path, target: last };
}

/**
 * 사장님 작업 지시 (A* 이동 후 도착 시 자동 실행):
 * - repair / clean: 좌석까지 이동 → 수리/청소 (수리는 즉시 타이머 정지)
 * - cook_order: 매점 조리대(KITCHEN_ANCHOR)로 이동 → 도착 시 조리 미니게임 오픈
 * - deliver_order: 조리 완료 음식 들고 손님 좌석으로 이동 → 도착 시 서빙 완료
 * - checkout: 카운터 계산대(COUNTER_CHECKOUT_POINT)로 이동 → 대기 손님 수동 정산
 * - fusebox: 배전반(FUSEBOX_POINT)으로 이동 → 정전 복구
 */
const STAFF_FOR_KIND = { order: "cat_server", cook_order: "cat_server", clean: "bear_cleaner", repair: "tech_squirrel" };

/**
 * 알바가 이미 맡아 가는 중인 좌석 작업이면 그 알바 종류를 돌려준다 (사용자 지시 12-06: 알바 처리 중 작업은 사장이 또 잡지 않게 잠금).
 * kind: "order" | "clean" | "repair" (cook_order 는 order 와 같다)
 */
export function staffHandlingSeat(state, seatId, kind) {
  const type = STAFF_FOR_KIND[kind];
  if (!type || !seatId) return null;
  const busy = (state.staffEntities || []).some((stf) => stf.type === type && stf.targetSeatId === seatId
    && !isAbsent(state, stf.mgmtKey || stf.type) && onShift(state, stf.mgmtKey || stf.type));
  if (busy) return type;
  if (kind === "repair" && state.seatStates?.[seatId]?.repairLockedBy === "tech_squirrel") return type;
  return null;
}

/** 사장님이 맡은 좌석(이동 중인 작업 대상이거나 조리 미니게임 중인 주문) — 알바·셀프 조리대가 가로채지 않는다 */
export function bossHoldsSeat(state, seatId) {
  const b = state.boss;
  if (!b || !seatId) return false;
  return b.task?.seatId === seatId || b.cookingSeatId === seatId;
}

export function assignBossTask(state, task) {
  const kind = task?.kind;
  const grid = getStateNavGrid(state);
  if (state.boss) state.boss.carryingItem = null; // 들고 있던 예비 헤드셋은 다른 일을 맡으면 내려놓는다

  if (kind === "checkout") {
    if (!(state.counterQueue?.length > 0)) return { ok: false, reason: "empty" };
    releaseRepairLock(state, "boss");
    state.boss.carryingRecipeId = null;
    const path = findPath(grid, state.boss.x, state.boss.y, COUNTER_CHECKOUT_POINT.x, COUNTER_CHECKOUT_POINT.y);
    const last = path[path.length - 1] || COUNTER_CHECKOUT_POINT;
    state.boss.task = { kind: "checkout" };
    state.boss.path = path;
    state.boss.targetX = last.x;
    state.boss.targetY = last.y;
    return { ok: true, kind, path };
  }

  if (kind === "patchday") {
    // 패치 데이: 카운터 PC에서 전 좌석 패치를 건다
    if (!patchPending(state)) return { ok: false, reason: "state" };
    releaseRepairLock(state, "boss");
    state.boss.carryingRecipeId = null;
    const path = findPath(grid, state.boss.x, state.boss.y, COUNTER_CHECKOUT_POINT.x, COUNTER_CHECKOUT_POINT.y);
    const last = path[path.length - 1] || COUNTER_CHECKOUT_POINT;
    state.boss.task = { kind: "patchday" };
    state.boss.path = path;
    state.boss.targetX = last.x;
    state.boss.targetY = last.y;
    return { ok: true, kind, path };
  }

  if (kind === "fusebox") {
    if (!state.blackout) return { ok: false, reason: "state" };
    releaseRepairLock(state, "boss");
    state.boss.carryingRecipeId = null;
    const path = findPath(grid, state.boss.x, state.boss.y, FUSEBOX_POINT.x, FUSEBOX_POINT.y);
    const last = path[path.length - 1] || FUSEBOX_POINT;
    state.boss.task = { kind: "fusebox" };
    state.boss.path = path;
    state.boss.targetX = last.x;
    state.boss.targetY = last.y;
    return { ok: true, kind, path };
  }

  const seatId = task?.seatId;
  const seat = getSeatDef(seatId);
  const ss = state.seatStates?.[seatId];
  if (!seat || !ss) return { ok: false, reason: "invalid" };
  if (kind === "repair" && ss.need !== "repair") return { ok: false, reason: "state" };
  if (kind === "clean" && (!ss.dirty || ss.occupantId)) return { ok: false, reason: "state" };
  if ((kind === "cook_order" || kind === "deliver_order") && ss.need !== "order") return { ok: false, reason: "state" };
  if (kind === "extend" && ss.need !== "extend") return { ok: false, reason: "state" };
  if (!["repair", "clean", "cook_order", "deliver_order", "extend"].includes(kind)) return { ok: false, reason: "kind" };
  const staffBusy = kind !== "deliver_order" && staffHandlingSeat(state, seatId, kind);
  if (staffBusy) return { ok: false, reason: "staff", staff: staffBusy };

  releaseRepairLock(state, "boss");
  if (kind === "repair") ss.repairLockedBy = "boss";

  if (kind === "cook_order" || kind === "deliver_order") {
    const server = (state.staffEntities || []).find((staff) => staff.type === "cat_server" && staff.targetSeatId === seatId);
    if (server) {
      server.targetSeatId = null;
      server.path = [];
    }
  }

  // 카운터로 가는 일: 시간 충전, 원격으로 고치는 PC 문제, 예비 헤드셋 챙기기 (12-13)
  const route = kind === "extend" ? "counter" : kind === "repair" ? issueDef(ss.repairKind).route : null;
  if (route === "counter" || route === "fetch") {
    state.boss.carryingRecipeId = null;
    const path = findPath(grid, state.boss.x, state.boss.y, COUNTER_CHECKOUT_POINT.x, COUNTER_CHECKOUT_POINT.y);
    const last = path[path.length - 1] || COUNTER_CHECKOUT_POINT;
    state.boss.task = { kind, seatId, stage: route === "fetch" ? "fetch" : "counter" };
    state.boss.path = path;
    state.boss.targetX = last.x;
    state.boss.targetY = last.y;
    return { ok: true, kind, seatId, path, route };
  }

  if (kind === "cook_order") {
    state.boss.carryingRecipeId = null;
    const path = findPath(grid, state.boss.x, state.boss.y, KITCHEN_ANCHOR.x, KITCHEN_ANCHOR.y);
    const last = path[path.length - 1] || KITCHEN_ANCHOR;
    state.boss.task = { kind: "cook_order", seatId };
    state.boss.path = path;
    state.boss.targetX = last.x;
    state.boss.targetY = last.y;
    return { ok: true, kind, seatId, path };
  }

  const goalX = seat.x;
  const goalY = Math.min(WORLD_H - 24, seat.y + 12);
  const path = findPath(grid, state.boss.x, state.boss.y, goalX, goalY);
  const last = path[path.length - 1] || { x: goalX, y: goalY };
  state.boss.task = kind === "deliver_order"
    ? { kind: "deliver_order", seatId, cookQuality: task.cookQuality || "good" }
    : kind === "clean" && task.zoneId ? { kind, seatId, zoneId: task.zoneId } : { kind, seatId };
  state.boss.carryingRecipeId = kind === "deliver_order" ? (ss.recipeId || "cup_ramen") : null;
  state.boss.path = path;
  state.boss.targetX = last.x;
  state.boss.targetY = last.y;
  return { ok: true, kind, seatId, path };
}

/** 구역 청소 다음 자리: 그 구역에서 사장님과 가장 가까운 「손님 없는 더러운 자리」 */
export function zoneCleanTarget(state, zoneId) {
  const zone = ZONES.find((z) => z.id === zoneId);
  if (!zone || !(state.unlockedZones || []).includes(zoneId)) return null;
  let best = null, bestDist = Infinity;
  for (const seat of activeZoneSeats(state, zone)) {
    const ss = state.seatStates?.[seat.id];
    if (!ss?.dirty || ss.occupantId || ss.need) continue;
    // 청소 곰돌이가 치우러 가는 자리는 건너뛴다 (사용자 제보 12-07: 알바가 청소 중인데 사장님 아이콘이 뜸)
    if (staffHandlingSeat(state, seat.id, "clean")) continue;
    const d = Math.hypot(seat.x - state.boss.x, seat.y - state.boss.y);
    if (d < bestDist) { best = seat; bestDist = d; }
  }
  return best;
}

/**
 * 빗자루 말풍선 한 번 = 그 구역 연속 청소. 한 자리를 치우면 같은 구역의 다음 더러운 자리로 이어 가고,
 * 남은 자리가 없으면 끝난다. 사장님에게 다른 지시(이동·주문·수리·키보드)를 하면 작업이 바뀌며 자동으로 풀린다.
 */
export function assignZoneClean(state, zoneId) {
  const seat = zoneCleanTarget(state, zoneId);
  if (!seat) {
    const zone = ZONES.find((z) => z.id === zoneId);
    const byStaff = zone && activeZoneSeats(state, zone).some((st) => state.seatStates?.[st.id]?.dirty && staffHandlingSeat(state, st.id, "clean"));
    return byStaff ? { ok: false, reason: "staff", staff: "bear_cleaner" } : { ok: false, reason: "empty" };
  }
  return assignBossTask(state, { kind: "clean", seatId: seat.id, zoneId });
}

/**
 * 청소 작업 진행 (영업 준비·마감·일시정지 중에도 — 빗자루는 그때 가장 많이 누른다).
 * 도착하면 치우고, 구역 청소면 다음 자리로. 그사이 직원이 치웠거나 손님이 앉았으면 건너뛴다.
 */
function stepBossClean(state, bossReached, now) {
  const task = state.boss.task;
  if (task?.kind !== "clean" || (state.activeFloor || 1) !== 1) return;
  const seat = getSeatDef(task.seatId);
  const ss = state.seatStates?.[task.seatId];
  const next = () => {
    const nextSeat = task.zoneId ? zoneCleanTarget(state, task.zoneId) : null;
    if (nextSeat) assignBossTask(state, { kind: "clean", seatId: nextSeat.id, zoneId: task.zoneId });
    else {
      state.boss.task = null;
      state.boss.path = [];
      state.boss.targetX = state.boss.x;
      state.boss.targetY = state.boss.y;
    }
  };
  if (!seat || !ss?.dirty || ss.occupantId) { next(); return; }
  const nearSeat = Math.hypot(seat.x - state.boss.x, Math.min(WORLD_H - 24, seat.y + 12) - state.boss.y) <= 24;
  if (!bossReached && !nearSeat) return;
  const act = resolveSeatAction(state, task.seatId, { byStaff: false, now, skipMove: true });
  if (act.ok) addEvent(state, { kind: "bossPose", pose: "serve_clean" });
  next();
}

/** 키보드(WASD/방향키) 연속 이동 + 내비게이션 그리드 벽면 슬라이딩 (코너 커팅 금지) */
export function moveBossByVector(state, vx, vy, dtSec, speed = BOSS_KEY_SPEED) {
  if (!state?.boss || (!vx && !vy)) return false;
  const mag = Math.hypot(vx, vy);
  if (mag < 1e-4) return false;
  const nxDir = vx / mag;
  const nyDir = vy / mag;
  const dt = Math.min(0.1, Math.max(0, dtSec));
  const dx = nxDir * speed * dt;
  const dy = nyDir * speed * dt;

  // 수동 키보드 이동 시 클릭 경로·작업 취소
  if (state.boss.task?.kind === "repair") releaseRepairLock(state, "boss");
  state.boss.task = null;
  state.boss.carryingRecipeId = null;
  state.boss.carryingItem = null;
  state.boss.path = [];

  const clampX = (x) => Math.max(20, Math.min(WORLD_W - 20, x));
  const clampY = (y) => Math.max(52, Math.min(WORLD_H - 20, y));
  const grid = (state.activeFloor || 1) !== 1 ? null : getStateNavGrid(state);
  const canAt = (x, y) => (grid ? isWalkablePixel(grid, x, y) : true);

  const curX = state.boss.x;
  const curY = state.boss.y;
  const candX = clampX(curX + dx);
  const candY = clampY(curY + dy);
  const isDiag = Math.abs(dx) > 1e-4 && Math.abs(dy) > 1e-4;
  const canDiag = canAt(candX, candY) && (!isDiag || (canAt(candX, curY) && canAt(curX, candY)));

  let moved = false;
  if (canDiag) {
    state.boss.x = candX;
    state.boss.y = candY;
    moved = true;
  } else if (Math.abs(dx) > 1e-4 && canAt(candX, curY)) {
    state.boss.x = candX;
    moved = true;
  } else if (Math.abs(dy) > 1e-4 && canAt(curX, candY)) {
    state.boss.y = candY;
    moved = true;
  } else if (!canAt(curX, curY)) {
    // 혹시 장애물 타일 위에 걸쳐 있을 경우 탈출 허용
    state.boss.x = candX;
    state.boss.y = candY;
    moved = true;
  }

  state.boss.dir = Math.abs(nyDir) > Math.abs(nxDir) * 1.1 ? (nyDir < 0 ? "up" : "down") : (nxDir < 0 ? "left" : "right");
  state.boss.targetX = state.boss.x;
  state.boss.targetY = state.boss.y;
  return moved;
}

/** 사장님 주변 최우선 상호작용 대상 탐색 (Space/E 키 + 1px 하이라이트 공용) */
export function findNearestInteractable(state, maxDist = 68) {
  if (!state?.boss) return null;
  const bx = state.boss.x;
  const by = state.boss.y;

  // 3층 등급 전용층: 계단만 (구역은 「경영」 카드나 공사 배지로 짓는다)
  if (state.activeFloor === 3) {
    const sd = Math.hypot(STAIRS_POINT.x - bx, STAIRS_POINT.y - by);
    return sd <= maxDist ? { kind: "stairs", toFloor: 1, x: STAIRS_POINT.x, y: STAIRS_POINT.y, dist: sd } : null;
  }
  // 2층 복합 놀이공간 상호작용
  if (state.activeFloor === 2) {
    const f2 = ensureFloors(state);
    const stairDist = Math.hypot(STAIRS_POINT.x - bx, STAIRS_POINT.y - by);
    if (stairDist <= maxDist) {
      return { kind: "stairs", toFloor: 1, x: STAIRS_POINT.x, y: STAIRS_POINT.y, dist: stairDist };
    }
    if ((f2.pendingGold || 0) >= 5) {
      let bestCol = null;
      for (const def of FLOOR2_FACILITIES) {
        if (!(f2.facilities[def.id] > 0)) continue;
        const cx = def.rect.x + def.rect.w / 2;
        const cy = def.rect.y + def.rect.h / 2;
        const d = Math.hypot(cx - bx, cy - by);
        if (d <= 120 && (!bestCol || d < bestCol.dist)) {
          bestCol = { kind: "floor2-collect", facilityId: def.id, x: cx, y: cy, dist: d };
        }
      }
      if (bestCol) return bestCol;
    }
    for (const def of FLOOR2_FACILITIES) {
      const cx = def.rect.x + def.rect.w / 2;
      const cy = def.rect.y + def.rect.h / 2;
      const d = Math.hypot(cx - bx, cy - by);
      if (d <= 110 && (f2.facilities[def.id] || 0) < def.maxLv) {
        return { kind: "floor2-upgrade", facilityId: def.id, x: cx, y: cy, dist: d };
      }
    }
    return null;
  }

  // 1층 최우선: 정전 배전반 복구
  if (state.blackout) {
    const fd = Math.hypot(FUSEBOX_POINT.x - bx, FUSEBOX_POINT.y - by);
    if (fd <= maxDist + 12) {
      return { kind: "fusebox", x: FUSEBOX_POINT.x, y: FUSEBOX_POINT.y - 10, dist: fd };
    }
  }

  const unlocked = new Set(state.unlockedZones || ["starter"]);
  const findBestSeatTask = (wantKind) => {
    let best = null;
    for (const z of ZONES) {
      if (!unlocked.has(z.id)) continue;
      for (const s of activeZoneSeats(state, z)) {
        const ss = state.seatStates?.[s.id];
        if (!ss) continue;
        const ok = wantKind === "repair"
          ? ss.need === "repair"
          : wantKind === "order"
            ? ss.need === "order"
            : wantKind === "extend"
              ? ss.need === "extend"
              : (ss.dirty && !ss.occupantId);
        if (!ok) continue;
        const d = Math.hypot(s.x - bx, s.y - by);
        if (d <= maxDist && (!best || d < best.dist)) {
          best = { kind: "seat-task", taskKind: wantKind, seatId: s.id, x: s.x, y: s.y, dist: d };
        }
      }
    }
    return best;
  };

  // 엄격 5단계 우선순위: 1. 블루스크린 수리 > 2. 간식 주문 서빙 > 3. 카운터 정산 > 4. 빈 자리 청소 > 5. 손님 대화
  const bestRepair = findBestSeatTask("repair");
  if (bestRepair) return bestRepair;

  const bestOrder = findBestSeatTask("order");
  if (bestOrder) return bestOrder;
  const bestExtend = findBestSeatTask("extend");
  if (bestExtend) return bestExtend;

  // 매점 조리대 앞에 서 있을 때 대기 중인 주문이 있으면 [E]로 바로 조리 시작
  if (Math.hypot(KITCHEN_ANCHOR.x - bx, KITCHEN_ANCHOR.y - by) <= 46) {
    for (const z of ZONES) {
      if (!unlocked.has(z.id)) continue;
      for (const s of activeZoneSeats(state, z)) {
        if (state.seatStates?.[s.id]?.need === "order") {
          return { kind: "seat-task", taskKind: "order", seatId: s.id, x: STOVE_POINT.x, y: STOVE_POINT.y, dist: Math.hypot(KITCHEN_ANCHOR.x - bx, KITCHEN_ANCHOR.y - by) };
        }
      }
    }
  }

  // 3순위: 카운터 수동 정산 (키오스크·매니저 미보유 시에만!)
  if (state.counterQueue?.length > 0 && !hasAutoCheckout(state)) {
    const cd = Math.hypot(COUNTER_CHECKOUT_POINT.x - bx, COUNTER_CHECKOUT_POINT.y - by);
    if (cd <= maxDist) {
      return { kind: "checkout", x: COUNTER_CHECKOUT_POINT.x, y: COUNTER_CHECKOUT_POINT.y - 12, dist: cd };
    }
  }

  // 4순위: 빈 자리 청소
  const bestClean = findBestSeatTask("clean");
  if (bestClean) return bestClean;

  // 5순위: 주변 손님 대화
  let bestNpc = null;
  for (const c of state.customers || []) {
    if (c.state === "leaving") continue;
    const d = Math.hypot(c.x - bx, c.y - by);
    if (d <= maxDist && (!bestNpc || d < bestNpc.dist)) {
      bestNpc = { kind: "npc", data: c, x: c.x, y: c.y, dist: d };
    }
  }
  if (bestNpc) return bestNpc;

  // 2.5순위: 위층 계단 포털 (2층이 열렸으면 2층, 아니면 3층 등급 전용층)
  if (isFloor2Unlocked(state) || isRankFloorOpen(state)) {
    const sd = Math.hypot(STAIRS_POINT.x - bx, STAIRS_POINT.y - by);
    if (sd <= maxDist) {
      return { kind: "stairs", toFloor: isFloor2Unlocked(state) ? 2 : 3, x: STAIRS_POINT.x, y: STAIRS_POINT.y, dist: sd };
    }
  }

  // 3순위: 잠긴 구역 해금 팻말
  let bestZone = null;
  for (const z of ZONES) {
    if (unlocked.has(z.id)) continue;
    const cx = z.rect.x + z.rect.w / 2;
    const cy = z.rect.y + z.rect.h / 2;
    const clampedX = Math.max(z.rect.x, Math.min(z.rect.x + z.rect.w, bx));
    const clampedY = Math.max(z.rect.y, Math.min(z.rect.y + z.rect.h, by));
    const edgeDist = Math.hypot(clampedX - bx, clampedY - by);
    if (edgeDist <= 42 && (!bestZone || edgeDist < bestZone.dist)) {
      bestZone = { kind: "unlock-zone", zoneId: z.id, x: cx, y: cy, dist: edgeDist };
    }
  }
  return bestZone;
}

function pickTownCharacter(state, crowdId = null) {
  const present = new Set(
    (state.customers || []).filter((c) => c.state === "entering" || c.state === "sitting").map((c) => c.townId),
  );
  const regs = state.meta?.unlocks?.regulars || [];
  const chance = BALANCE.regularPickChance * (hasPerk(state, "ledgerbook") ? 1.25 : 1) * occasionEffects(state).regularMult;
  if (regs.length && Math.random() < chance) {
    const avail = regs.filter((id) => !present.has(id));
    if (avail.length) {
      // 머무는 결말의 특별 단골은 더 자주 온다 (가중 추첨)
      let total = 0;
      for (const id of avail) total += storyPickWeight(state, id);
      let r = Math.random() * total, pick = avail[avail.length - 1];
      for (const id of avail) { r -= storyPickWeight(state, id); if (r < 0) { pick = id; break; } }
      const t = townCharacter(pick);
      if (t) return { town: t, regular: true };
    }
  }
  const fits = crowdId ? TOWN_CHARACTERS.filter((t) => (TOWN_CROWD[t.id] || []).includes(crowdId)) : [];
  const pool = fits.length ? fits : TOWN_CHARACTERS;
  const freePool = pool.filter((t) => !present.has(t.id));
  const allFree = freePool.length ? freePool : TOWN_CHARACTERS.filter((t) => !present.has(t.id));
  const finalPool = allFree.length ? allFree : pool;
  return { town: finalPool[Math.floor(Math.random() * finalPool.length)], regular: false };
}

/** 좌석 하나에 손님 입장 (일반 스폰·단체 예약 공용) */
export function spawnCustomerAt(state, seat, { sat = null, group = false, profile = null } = {}) {
  const prof = profile || rollArrival(state);
  const crowd = CROWDS[prof.crowd] || CROWDS.univ;
  const game = gameDef(prof.game);
  // 예고형 방문 당일: 오후 첫 빈자리에 방문자가 앉는다 (단체 예약 자리는 제외)
  const guest = group ? null : visitorDue(state);
  if (guest) markVisitorCame(state);
  // 단골 연재 스토리: 오늘 장면이 남아 있으면 주인공이 오전에 온다 (이미 가게에 있으면 다음 손님 때 다시 본다)
  let storyTown = null;
  if (!guest && !group) {
    const sid = storyGuestDue(state);
    if (sid && !(state.customers || []).some((x) => x.townId === sid)) {
      storyTown = townCharacter(sid);
      if (storyTown) markStoryGuestCame(state);
    }
  }
  // 양의 해 새해 첫 주: 양 손님이 하루(실제 날짜) 1번 들른다
  const sheep = !guest && !storyTown && !group && sheepDue(state);
  if (sheep) markSheepCame(state);
  const { town, regular } = guest ? { town: guest, regular: false }
    : sheep ? { town: SHEEP_GUEST, regular: false }
    : storyTown ? { town: storyTown, regular: (state.meta?.unlocks?.regulars || []).includes(storyTown.id) }
      : pickTownCharacter(state, prof.crowd);
  const uid = "cust-" + (++state.nextUid);
  state.seatStates[seat.id] = { occupantId: uid, need: null, recipeId: null, vip: false, dirty: false, progress: 0 };
  const decorSat = Math.min(BALANCE.sat.decorMax, computeDecorScore(state) / BALANCE.sat.decorDiv);
  const terms = arrivalTerms(state);
  const stay = (BALANCE.stay.min + Math.random() * BALANCE.stay.spread) * (terms.pass ? BALANCE.night.passStayMult : 1)
    * crowd.stay * (game?.stay || 1) * BALANCE.market.stayNorm * (hasPerk(state, "turnover") ? BALANCE.builds.turnover.stay : 1)
    * (calendarNow(state).stayMult || 1)
    * (furnitureNearSeat(state, seat, "gaming_chair") > 0 ? BALANCE.pcbangItems.chairStayMult : 1);
  const c = {
    id: uid,
    townId: town.id,
    name: town.name,
    role: town.role,
    persona: town.persona || "budget_student",
    avatar: town.avatar,
    lines: town.lines,
    regular,
    ...(guest ? { visitor: true } : {}),
    ...(storyTown ? { story: true } : {}),
    ...(sheep ? { sheep: true } : {}),
    group,
    crowd: crowd.id,
    game: game?.id || null,
    why: {},
    ...terms,
    seatId: seat.id,
    state: "entering",
    x: ENTRANCE.x + (Math.random() * 24 - 12),
    y: ENTRANCE.y,
    dir: "up",
    path: [],
    stayDuration: stay,
    elapsed: 0,
    needChecked: false,
    sat: clampSat(sat ?? BALANCE.sat.start),
  };
  if (sheep) award(state, { hearts: NEWYEAR.sheepHearts, toast: `양의 해 손님 ${josa(town.name, "이/가")} 왔어요! 인기도 +${NEWYEAR.sheepHearts}`, icon: "heart" });
  // 타종 뒤 첫 손님: 새해 첫 손님으로 기록하고, 동네 주민이면 단골이 된다
  if (!guest && !sheep && !group && claimFirstGuest(state, town.name)) {
    c.firstGuest = state.newYear.year;
    const regs = state.meta?.unlocks?.regulars;
    if (Array.isArray(regs) && TOWN_CHARACTERS.some((t) => t.id === town.id) && !regs.includes(town.id)) { regs.push(town.id); c.regular = true; }
    award(state, { hearts: NEWYEAR.firstGuestHearts, toast: `${state.newYear.year}년 첫 손님은 ${town.name}${hasBatchim(town.name) ? "이에요" : "예요"}! 인기도 +${NEWYEAR.firstGuestHearts}`, icon: "heart" });
    ensureOccasions(state, occasionCtx(state)).timeline.push({ d: state.day || 1, key: `newyear:${state.newYear.year}:first`, t: `${state.newYear.year}년 첫 손님 ${town.name}` });
  }
  // 설 연휴: 처음 온 단골이 덕담을 남긴다 (연휴 중 1번)
  if (regular && !guest && !group) {
    const line = claimDeokdam(state, town.name);
    if (line) {
      award(state, { hearts: SEOL.deokdamHearts, toast: `${josa(town.name, "이/가")} 덕담을 해 줬어요. 인기도 +${SEOL.deokdamHearts}`, icon: "heart" });
      ensureOccasions(state, occasionCtx(state)).timeline.push({ d: state.day || 1, key: `seol:${state.kdays.seol.year}:deokdam`, t: `${town.name}의 설 덕담` });
    }
  }
  // e스포츠 팬: 팀 유니폼을 입고 온다 (렌더러가 c.fan으로 옷을 바꾼다). 팬이 없으면 난수를 쓰지 않는다
  const fc = guest || sheep || storyTown || group ? 0 : fanChance(state);
  if (fc > 0 && Math.random() < fc) c.fan = true;
  if (sat == null) {
    if (c.fan) bumpSat(state, c, "fan", ESPORTS.fans.sat);
    bumpSat(state, c, "decor", decorSat);
    if (regular) bumpSat(state, c, "regular", BALANCE.sat.regularBonus);
    // 장기 스케일링: 이름난 가게일수록 기대치가 높고, 갓 정비한 장비는 반긴다
    const expect = rankExpectSat(state);
    if (expect) bumpSat(state, c, "expect", expect);
    if (isFreshGear(state, seat.zoneId)) bumpSat(state, c, "fresh", SCALING.wear.freshSat);
  }
  if (rivalMatch(state, "coupon")) bumpSat(state, c, "coupon", RIVAL.priceWar.couponSat);
  if (regular) rollRegularRequest(state, c);
  c.path = findPath(getStateNavGrid(state), c.x, c.y, seat.x, seat.y);
  state.customers.push(c);
  state.ledger.guests += 1;
  state.meta.stats.guests += 1;
  return c;
}

/** 손님 퇴장 정산: 시간 요금, 환불, 팁, 만족도 기록. 초반 수동 정산 시 카운터 대기열로 이동 */
function checkoutCustomer(state, c, seat, usedSec = null, { forceAuto = false, walkedOut = false } = {}) {
  const ss = state.seatStates[c.seatId];
  const L = state.ledger;
  // 끝까지 들어주지 못한 단골 요청은 퇴장 때 미달로 판정
  if (c.regularRequest?.status === "pending") resolveRegularRequest(state, c, seat, false);
  recordGuestGame(state, c); // 축 12: 단골 도감 주력 게임
  const tier = Math.max(1, Math.min(3, state.zonePcTier[seat.zoneId] || 1));
  // 회선 장애·정전 중이던 시간은 과금하지 않음
  const billedSec = Math.max(0, (usedSec ?? c.stayDuration) - (c.outageSec || 0));
  const hours = (billedSec * BALANCE.gameMinPerSec) / 60;
  const rate = BALANCE.zoneHourlyRate[seat.zoneId] || 10;
  const noiseMult = c.noiseHit ? (BALANCE.noise.complaintFeeMult ?? 1) : 1;
  const massageCount = furnitureNearSeat(state, seat, "massage_chair");
  const massageMult = 1 + Math.min(0.24, massageCount * 0.12);
  const fullFee = Math.round(rate * hours * BALANCE.pcTierFeeMult[tier - 1] * feeMult(state, seat.zoneId, c) * occasionEffects(state).feeMult * (calendarNow(state).zoneFee?.[seat.zoneId] || 1) * noiseMult * (c.fitFee || 1) * massageMult * rankFeeMult(state));
  addWear(state, seat.zoneId);
  const pendingNeed = ss?.need || null;
  const peak = isPeakTime(state.minutes);
  let fee = fullFee;
  let note = "";

  if (pendingNeed === "repair") {
    fee = 0;
    if (!walkedOut) { L.lost += 1; recordQuestActivity(state, "lost", { customer: c }); }
    L.lostBy.repair += 1;
    L.repairRefundGold = (L.repairRefundGold || 0) + fullFee;
    if (peak) L.peakNeglect += 1;
    note = " 환불";
  } else if (pendingNeed === "extend") {
    // 충전을 못 해 줘서 그냥 나간 손님 (손해는 더 받을 수 있었던 요금뿐)
    // 놓쳐도 탓하는 글자는 띄우지 않는다 (12-13 사용자 「피곤하거나 숙제처럼 느끼지 않게」)
    L.extendMissed = (L.extendMissed || 0) + 1;
  } else if (pendingNeed === "order") {
    if (!walkedOut) { L.lost += 1; recordQuestActivity(state, "lost", { customer: c }); }
    L.lostBy.order += 1;
    // 조용히 사라지지 않게 주문 놓침을 자리에 띄운다
    addEvent(state, { kind: "heart", icon: "warn", x: seat.x, y: seat.y - 30, text: "주문 놓침" });
  }

  const sat = clampSat(c.sat ?? BALANCE.sat.start);
  const heartDelta = sat < BALANCE.sat.lostBelow ? -3 : sat >= 70 ? (tier >= 2 ? 3 : 2) : 1;

  if (ss) {
    ss.occupantId = null;
    ss.need = null;
    ss.repairLockedBy = null;
    ss.repairKind = null;
    ss.extendWait = 0;
    ss.recipeId = null;
    ss.vip = false;
    ss.progress = 0;
    const firstDays = state.econ.openDay !== null && state.day - state.econ.openDay < 3;
    const purifierCut = furnitureNearSeat(state, seat, "air_purifier") > 0 ? 0.65 : 1;
    ss.dirty = Math.random() < (firstDays ? 0.4 : 0.65) * purifierCut;
    ss.dirtyAt = ss.dirty ? (state.minutes || 0) : 0;
  }
  if (!walkedOut && fee > 0 && (state.placedFurniture || []).some((f) => f.itemId === "charger_station") && Math.random() < 0.35) {
    award(state, { gold: 5, inc: "other", x: seat.x, y: seat.y - 34, text: "충전 +5G", icon: "bolt", sound: "coin", auto: true });
  }
  // 가구 21차: 출력용 프린터(학생·대학생), 담요 대여함(밤샘 게이머). 충전기처럼 작은 글자 한 번만
  if (!walkedOut && fee > 0) {
    const PI = BALANCE.pcbangItems;
    const has = (id) => (state.placedFurniture || []).some((f) => f.itemId === id);
    if ((c.crowd === "student" || c.crowd === "univ") && has("print_station") && Math.random() < PI.printChance) {
      award(state, { gold: PI.printGold, inc: "other", x: seat.x, y: seat.y - 46, text: `출력 +${PI.printGold}G`, icon: "gold", sound: "coin", auto: true });
    }
    if (c.crowd === "owl" && has("blanket_box") && Math.random() < PI.blanketChance) {
      award(state, { gold: PI.blanketGold, inc: "other", x: seat.x, y: seat.y - 46, text: `담요 +${PI.blanketGold}G`, icon: "gold", sound: "coin", auto: true });
    }
  }

  // 초반 수동 정산 모드(키오스크·매니저 미보유) && 정상 과금 시 카운터로 걸어가 계산 대기 (satSum은 정산 완료 시 반영)
  if (!forceAuto && fee > 0 && !hasAutoCheckout(state)) {
    c.pendingCheckout = {
      fee,
      heartDelta,
      sat,
      tier,
      seatZoneId: seat.zoneId,
      night: Boolean(c.night || isNight(state)),
      waitSec: 0,
      maxWaitSec: BALANCE.manualCheckout.maxWaitSec || 20,
    };
    return "manual";
  }

  L.satSum += sat;
  L.satN += 1;

  if (fee > 0) {
    if (c.night || isNight(state)) L.nightInc += fee;
    award(state, { gold: fee, hearts: heartDelta, exp: 10, inc: "pc", x: seat.x, y: seat.y - 24, text: `+${fee}G`, icon: "gold", sound: "coin", auto: true });
    if (hasAutoCheckout(state)) {
      addEvent(state, {
        kind: "kioskCoin",
        fromX: seat.x,
        fromY: seat.y - 16,
        toX: KIOSK_POINT.x,
        toY: KIOSK_POINT.y - 22,
        gold: fee,
        auto: true,
      });
    }
  } else {
    award(state, { hearts: heartDelta, exp: 4, x: seat.x, y: seat.y - 24, text: `블루스크린${note}`, icon: "warn", sound: "miss", auto: true });
  }

  rollCheckoutTip(state, c, sat);
  return "settled";
}

/** 진상 손님 대응: 해당 구역 PC 원격 강제종료 후 손님 전원 퇴장 처리 */
export function evictZoneCustomers(state, zoneId) {
  ensureMeta(state);
  const z = ZONES.find((x) => x.id === zoneId);
  const seatIds = new Set((z ? zoneSeatSlots(z) : []).map((s) => s.id));
  let evicted = 0;
  for (const c of state.customers || []) {
    if (!seatIds.has(c.seatId) || c.state === "leaving") continue;
    // 이미 자리를 비우고 계산하러 간 손님은 그대로 계산하게 둔다 (요금이 사라지고, 그 자리에 새로 앉은 손님 좌석까지 비워지던 문제)
    if ((c.state === "checkout_walk" || c.state === "checkout_wait") && c.pendingCheckout) continue;
    const ss = state.seatStates?.[c.seatId];
    if (ss) {
      ss.occupantId = null;
      ss.need = null;
      ss.repairLockedBy = null;
      ss.recipeId = null;
      ss.vip = false;
      ss.progress = 0;
      ss.dirty = false;
    }
    c.state = "leaving";
    c.pendingCheckout = null;
    c.path = findPath(getStateNavGrid(state), c.x, c.y, ENTRANCE.x, ENTRANCE.y);
    evicted += 1;
  }
  state.meta.stats.strictEvicts = (state.meta.stats.strictEvicts || 0) + Math.max(1, evicted);
  addEvent(state, { kind: "heart", icon: "bolt", x: z ? z.rect.x + z.rect.w / 2 : 400, y: z ? z.rect.y + 40 : 280, text: "원격으로 강제종료했어요. 모두 나가요!", sound: "tap", fx: "alert" });
  evaluateAchievements(state);
  return { ok: true, evicted };
}

// ── Phase 2 통합 헬퍼 ─────────────────────────────────────
const NEUTRAL_CAL = Object.freeze({ spawnMult: 1, stayMult: 1, drinkMult: 1, noodleMult: 1, powerMult: 1, bluescreenMult: 1, crowdMult: {} });
const CAL_KEYS = ["spawnMult", "stayMult", "powerMult", "bluescreenMult"];
let calNorm = null;
/**
 * 달력 배율의 장기 평균(계절 4개 × 7일 = 28일 주기). 매출 규모에 닿는 배율은 이 평균으로 나눠
 * 날마다 오르내림은 살리되 전체 경제 균형(파산·흑자 기준)은 그대로 둔다.
 */
function calendarNorm() {
  if (calNorm) return calNorm;
  const sum = Object.fromEntries(CAL_KEYS.map((k) => [k, 0]));
  let n = 0;
  for (let rep = 0; rep < 8; rep++) {
    for (let si = 0; si < SEASONS.length; si++) {
      for (let d = 1; d <= 7; d++) {
        const f = calendarEffects({ day: rep * 28 + si * 7 + d, seasonIndex: si });
        for (const k of CAL_KEYS) sum[k] += f[k];
        n += 1;
      }
    }
  }
  calNorm = Object.fromEntries(CAL_KEYS.map((k) => [k, sum[k] / n || 1]));
  return calNorm;
}
/** 정규화한 오늘의 달력 효과 (엔진 전용) */
let calNowRaw = null, calNowOut = null;
export function calendarNow(state) {
  const raw = calendarEffects(state);
  if (raw === calNowRaw) return calNowOut; // 같은 날이면 다시 계산하지 않는다 (읽기 전용)
  const norm = calendarNorm();
  const out = { ...raw };
  for (const k of CAL_KEYS) out[k] = raw[k] / norm[k];
  calNowRaw = raw;
  calNowOut = out;
  return out;
}
const calOf = (fx) => fx?.calendarNow || NEUTRAL_CAL;

/** 마케팅·달력의 손님층 배율로 도착 손님층을 기울인다 (1회 재추첨 방식) */
function rollArrivalBoosted(state, fx) {
  const mk = marketingEffects(state).crowdMult || {};
  const cal = calOf(fx).crowdMult || {};
  const kd = kdayEffects(state).crowdMult;
  const boost = (id) => (mk[id] ?? 1) * (cal[id] ?? 1) * (kd[id] ?? 1);
  const maxBoost = Math.max(1, ...Object.keys(CROWDS).map(boost));
  const first = rollArrival(state);
  if (maxBoost <= 1 || Math.random() < boost(first.crowd) / maxBoost) return first;
  return rollArrival(state);
}

/** 달력 날씨(음료·면류 선호)까지 반영한 메뉴 추첨 */
function pickOrderRecipe(state, owned, opts, fx) {
  if (!owned.length) return "cup_ramen";
  const cal = calOf(fx);
  const catMult = (id) => (RECIPE_CATEGORY[id] === "drink" ? cal.drinkMult : RECIPE_CATEGORY[id] === "noodle" ? cal.noodleMult : 1) || 1;
  const ws = owned.map((id) => recipeWeight(state, id, opts) * catMult(id));
  let r = Math.random() * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < owned.length; i++) { r -= ws[i]; if (r <= 0) return owned[i]; }
  return owned[owned.length - 1];
}

/** 손님 이탈을 장부·미션 기록에 함께 남긴다 */
function noteLost(state, customer = null) {
  recordQuestActivity(state, "lost", { customer });
}

export function stepSimulation(state, dtSec, now = Date.now()) {
  syncNewYear(state, now); // 실제 달력: 제야 · 새해 첫 주 (한정 파츠 지급 포함)
  syncKdays(state, now); // 실제 달력: 한국 특화 날짜 이벤트 (동지 등)
  stepFinals(state); // 협곡 결승 날: 관람 시작 응원 · 끝나면 결과 (해마다 한 번)
  if (state.closure) return { endOfDay: false };
  if (state.ledger && (state.ledger.minGold == null || state.gold < state.ledger.minGold)) {
    state.ledger.minGold = state.gold;
  }

  // 오픈 준비(prep) 단계에서도 사장님은 매장 안을 자유롭게 이동 가능
  const bossDt = Math.min(0.25, dtSec);
  let bossReached = false;
  if (Array.isArray(state.boss.path) && state.boss.path.length > 0) {
    bossReached = stepAlongPath(state.boss, BOSS_WALK_SPEED, bossDt);
    if (bossReached) {
      state.boss.targetX = state.boss.x;
      state.boss.targetY = state.boss.y;
    }
  } else if (Math.hypot(state.boss.targetX - state.boss.x, state.boss.targetY - state.boss.y) > 2) {
    bossReached = movePoint(state.boss, state.boss.targetX, state.boss.targetY, BOSS_WALK_SPEED, bossDt);
  } else {
    bossReached = true;
  }
  stepBossClean(state, bossReached, now);
  // 패치 받기는 오픈 준비 중(시계가 멈춰 있을 때)에도 카운터에 닿으면 끝난다
  if (state.boss.task?.kind === "patchday" && (bossReached || Math.hypot(COUNTER_CHECKOUT_POINT.x - state.boss.x, COUNTER_CHECKOUT_POINT.y - state.boss.y) <= 28)) {
    state.boss.task = null;
    state.boss.path = [];
    state.boss.targetX = state.boss.x;
    state.boss.targetY = state.boss.y;
    if (finishPatch(state, "boss")) addEvent(state, { kind: "bossPose", pose: "serve_clean" });
  }

  // 영업 준비가 아닌데 오늘 운영비를 안 냈으면 지금 낸다 (준비 단계 없이 바로 여는 날 · 옛 세이브)
  if (state.dayPhase !== "prep" && !state.ledger?.openPaid) payOpeningCosts(state);
  if (state.dayPhase === "prep" || state.dayPhase === "closing" || state.speed === 0) {
    return { endOfDay: false };
  }

  const effDt = Math.min(0.25, dtSec) * state.speed;
  const gameMin = effDt * BALANCE.gameMinPerSec;

  state.minutes += gameMin;
  const endAt = dayEndMinutes(state);
  if (state.minutes >= endAt) {
    state.minutes = endAt;
    state.dayPhase = "closing";
    state.speed = 0;
    return { endOfDay: true };
  }
  if (state.minutes >= 24 * 60) {
    if (!state.ledger.nightRan) {
      const nightPay = payNightCost(state); // 심야 수당은 자정을 넘기는 순간 낸다
      if (nightPay > 0) addEvent(state, { kind: "toast", icon: "gold", toast: `심야 수당 −${nightPay}G` });
    }
    if (bellDue(state)) newYearBell(state, now); // 제야의 종: 게임 속 자정을 넘기는 순간
  }

  if (patchPending(state) && state.minutes >= PATCH_DAY.autoAt) finishPatch(state, "auto");
  stepEvents(state);
  const fx = eventEffects(state);
  fx.calendarNow = calendarNow(state);
  const navGrid = getStateNavGrid(state);

  // 2층 복합 놀이공간 수익/손님 시뮬레이션
  stepFloor2(state, effDt, gameMin);
  // 3층 등급 전용층 (스튜디오·아레나) 손님·요금
  stepRankFloor(state, gameMin, { feeMult: rankFeeMult(state) });

  // Boss assigned task auto-resolves on arrival (clean / repair / cook_order / deliver_order / checkout / fusebox)
  if (state.boss.task && (state.activeFloor || 1) === 1) {
    const { kind, seatId, cookQuality } = state.boss.task;
    if (kind === "checkout") {
      if (!(state.counterQueue?.length > 0)) {
        state.boss.task = null;
      } else if (bossReached || Math.hypot(COUNTER_CHECKOUT_POINT.x - state.boss.x, COUNTER_CHECKOUT_POINT.y - state.boss.y) <= 28) {
        const res = resolveCounterCheckout(state, { byStaff: false });
        state.boss.task = null;
        state.boss.path = [];
        state.boss.targetX = state.boss.x;
        state.boss.targetY = state.boss.y;
        if (res.ok) addEvent(state, { kind: "bossPose", pose: "serve_clean" });
      }
    } else if (kind === "fusebox") {
      if (!state.blackout) {
        state.boss.task = null;
      } else if (bossReached || Math.hypot(FUSEBOX_POINT.x - state.boss.x, FUSEBOX_POINT.y - state.boss.y) <= 28) {
        // 도착하면 두꺼비집 미니게임을 연다 (조리와 같은 결). 화면이 없으면(시뮬·테스트) 바로 올린다
        state.boss.task = null;
        state.boss.path = [];
        state.boss.targetX = state.boss.x;
        state.boss.targetY = state.boss.y;
        addEvent(state, { kind: "openFusebox" });
      }
    } else if (kind === "cook_order") {
      const ss = state.seatStates[seatId];
      if (!ss || ss.need !== "order") {
        state.boss.task = null;
      } else if (bossReached || Math.hypot(KITCHEN_ANCHOR.x - state.boss.x, KITCHEN_ANCHOR.y - state.boss.y) <= 30) {
        state.boss.task = null;
        state.boss.path = [];
        state.boss.targetX = state.boss.x;
        state.boss.targetY = state.boss.y;
        addEvent(state, { kind: "openCook", seatId });
      }
    } else if (kind === "deliver_order") {
      const seat = getSeatDef(seatId);
      const ss = state.seatStates[seatId];
      if (!seat || !ss || ss.need !== "order") {
        state.boss.task = null;
        state.boss.carryingRecipeId = null;
      } else if (bossReached || Math.hypot(seat.x - state.boss.x, Math.min(WORLD_H - 24, seat.y + 12) - state.boss.y) <= 26) {
        const act = resolveSeatAction(state, seatId, { byStaff: false, now, cookQuality: cookQuality || "good", skipMove: true });
        state.boss.task = null;
        state.boss.carryingRecipeId = null;
        state.boss.path = [];
        state.boss.targetX = state.boss.x;
        state.boss.targetY = state.boss.y;
        if (act.ok) addEvent(state, { kind: "bossPose", pose: "serve_clean" });
      }
    } else if (kind === "extend") {
      const ss = state.seatStates[seatId];
      if (!ss || ss.need !== "extend") {
        state.boss.task = null;
      } else if (bossReached || Math.hypot(COUNTER_CHECKOUT_POINT.x - state.boss.x, COUNTER_CHECKOUT_POINT.y - state.boss.y) <= 28) {
        const act = resolveExtend(state, seatId);
        state.boss.task = null;
        state.boss.path = [];
        state.boss.targetX = state.boss.x;
        state.boss.targetY = state.boss.y;
        if (act.ok) addEvent(state, { kind: "bossPose", pose: "serve_clean" });
      }
    } else if (kind === "repair" && (state.boss.task.stage === "counter" || state.boss.task.stage === "fetch")) {
      // 카운터 PC에서 원격으로 고치거나(패치·로그인), 예비 헤드셋을 챙겨 자리로 간다
      const seat = getSeatDef(seatId);
      const ss = state.seatStates[seatId];
      if (!seat || !ss || ss.need !== "repair") {
        if (ss?.repairLockedBy === "boss") ss.repairLockedBy = null;
        state.boss.task = null;
      } else if (bossReached || Math.hypot(COUNTER_CHECKOUT_POINT.x - state.boss.x, COUNTER_CHECKOUT_POINT.y - state.boss.y) <= 28) {
        if (state.boss.task.stage === "counter") {
          const act = resolveSeatAction(state, seatId, { byStaff: false, now, skipMove: true });
          state.boss.task = null;
          state.boss.path = [];
          state.boss.targetX = state.boss.x;
          state.boss.targetY = state.boss.y;
          if (act.ok) addEvent(state, { kind: "bossPose", pose: "serve_clean" });
        } else {
          const goalY = Math.min(WORLD_H - 24, seat.y + 12);
          const path = findPath(navGrid, state.boss.x, state.boss.y, seat.x, goalY);
          const last = path[path.length - 1] || { x: seat.x, y: goalY };
          state.boss.task = { kind: "repair", seatId, stage: "carry" };
          state.boss.carryingItem = "headset";
          addEvent(state, { kind: "heart", icon: "hat_headset", x: COUNTER_CHECKOUT_POINT.x, y: COUNTER_CHECKOUT_POINT.y - 30, text: "예비 헤드셋 챙김" });
          state.boss.path = path;
          state.boss.targetX = last.x;
          state.boss.targetY = last.y;
        }
      }
    } else if (kind === "repair") {
      // 청소(clean)는 위 stepBossClean 에서 처리
      const seat = getSeatDef(seatId);
      const ss = state.seatStates[seatId];
      const valid = seat && ss && ss.need === "repair";
      if (!valid) {
        if (ss?.repairLockedBy === "boss") ss.repairLockedBy = null;
        state.boss.task = null;
        state.boss.carryingItem = null;
      } else {
        const nearSeat = Math.hypot(seat.x - state.boss.x, Math.min(WORLD_H - 24, seat.y + 12) - state.boss.y) <= 24;
        if (bossReached || nearSeat) {
          const act = resolveSeatAction(state, seatId, { byStaff: false, now, skipMove: true });
          state.boss.task = null;
          state.boss.carryingItem = null;
          state.boss.path = [];
          state.boss.targetX = state.boss.x;
          state.boss.targetY = state.boss.y;
          if (act.ok) addEvent(state, { kind: "bossPose", pose: "serve_clean" });
        }
      }
    }
  }

  const unlockedSeats = getUnlockedSeats(state);
  const managerLv = state.staffHired?.dog_manager || 0;
  const cap = maxGuests(state);
  const peak = isPeakTime(state.minutes);

  // Spawn customers at entrance (요금 탄력성으로 좌석 선택 가중, 단체 예약석은 제외)
  state.spawnCooldown -= effDt;
  const activeGuests = state.customers.filter((c) => c.state === "entering" || c.state === "sitting").length;
  // 칭호 「풀하우스」: 열어 둔 자리가 한 번이라도 전부 찬 날
  if (!state.ledger.fullHouse && unlockedSeats.length > 0 && state.customers.filter((c) => c.state === "sitting").length >= unlockedSeats.length) state.ledger.fullHouse = true;
  if (state.spawnCooldown <= 0 && activeGuests < cap) {
    let familyExtra = 0;
    const freeSeats = unlockedSeats.filter((s) => {
      if (fx.reservedZone && s.zoneId === fx.reservedZone) return false;
      const ss = state.seatStates[s.id];
      return !ss || (!ss.occupantId && !ss.dirty);
    });
    if (freeSeats.length > 0) {
      // 손님은 먼저 "무슨 게임을 하러 왔는지"가 정해지고, 그 게임에 맞는 구역(사양·전용석·분위기)을 고른다
      const profile = rollArrivalBoosted(state, fx);
      const weights = freeSeats.map((s) => zoneDemand(state, s.zoneId) * seatAffinity(state, s.zoneId, profile.game));
      let r = Math.random() * weights.reduce((a, b) => a + b, 0);
      let pick = freeSeats[freeSeats.length - 1];
      for (let k = 0; k < freeSeats.length; k++) { r -= weights[k]; if (r <= 0) { pick = freeSeats[k]; break; } }
      spawnCustomerAt(state, pick, { profile });
      if (peak) state.ledger.peakGuests += 1;
      // 설 당일: 가족끼리 같이 들어온다 (같은 구역 빈자리 1~2명). 유입 총량은 그대로 — 아래에서 다음 손님 간격을 인원만큼 늘린다
      if (seolMainDay(state) && Math.random() < SEOL.familyChance) {
        const room = Math.min(cap - activeGuests - 1, 1 + Math.floor(Math.random() * 2));
        const near = freeSeats.filter((s) => s !== pick && s.zoneId === pick.zoneId).slice(0, Math.max(0, room));
        for (const s of near) {
          spawnCustomerAt(state, s, { profile });
          const fam = state.customers[state.customers.length - 1];
          if (fam) fam.family = true;
          if (peak) state.ledger.peakGuests += 1;
          familyExtra += 1;
        }
        if (near.length) { const first = state.customers[state.customers.length - 1 - near.length]; if (first) first.family = true; }
      }
    } else if (unlockedSeats.some((s) => s.zoneId !== fx.reservedZone && state.seatStates[s.id]?.dirty && !state.seatStates[s.id]?.occupantId)) {
      // 자리는 있는데 치우지 않아 못 앉음 → 돌아간 손님
      state.ledger.lost += 1;
      state.ledger.lostBy.dirty += 1;
      noteLost(state);
    } else {
      // 자리가 꽉 차서 그냥 돌아간 손님 (벌칙 없음, 좌석 증설 신호로만 보여 준다)
      state.ledger.fullTurned = (state.ledger.fullTurned || 0) + 1;
    }
    // 유입 간격 = 기본 간격 ÷ (시간대 × 상권 배율). 점심·하교·퇴근에 몰리고 오전·심야 전은 한산하다
    const base = BALANCE.spawn.offPeak / Math.max(0.2, partRate(state));
    const rate = spawnRateMult(state, state.unlockedZones || ["starter"], fx.spawnMult * calOf(fx).spawnMult * (shopRankBonus(state).spawnMult || 1) * rankFloorSpawnMult(state) * esportsSpawnMult(state) * awardsSpawnMult(state) * occasionEffects(state).spawnMult * kdayEffects(state, { arena: isRankZoneActive(state, "esports_arena") }).spawnMult);
    state.spawnCooldown = Math.max(BALANCE.spawn.min, base - managerLv * BALANCE.spawn.managerCutPerLv) / Math.max(0.2, rate) * (1 + familyExtra);
  }

  // 소음: 게임 1분마다 반영
  state.noiseAcc = (state.noiseAcc || 0) + gameMin;
  if (state.noiseAcc >= 1) {
    const noise = applyNoise(state, state.noiseAcc, clampSat);
    // 소음 초과가 계속되면 경고 → 민원 확산 (새로 2단계가 된 구역 손님만 한 번 만족도 하락)
    const esc = noiseEscalation(state, { gameMin: state.noiseAcc, noise, apply: true });
    if (esc.targets.length) {
      state.ledger.noiseEscalations = (state.ledger.noiseEscalations || 0) + 1;
      addEvent(state, { kind: "level", icon: "warn", x: WORLD_W / 2, y: 200, text: "소음 민원이 옆 구역까지 번졌어요", sound: "tap" });
    }
    state.noiseAcc = 0;
  }

  const kioskCut = (state.placedFurniture || []).some((f) => f.itemId === "self_kiosk") ? 0.8 : 1;
  const ownedRecipes = Object.keys(state.recipes).filter((k) => state.recipes[k] > 0
    && isRecipeAvailable(state, RECIPES.find((r) => r.id === k) || RECIPES[0]));

  // Step every customer AI
  for (let i = state.customers.length - 1; i >= 0; i--) {
    const c = state.customers[i];
    const seat = getSeatDef(c.seatId);
    if (!seat) { state.customers.splice(i, 1); continue; }

    if (c.state === "entering") {
      if (!Array.isArray(c.path) || c.path.length === 0) {
        c.path = findPath(navGrid, c.x, c.y, seat.x, seat.y);
      }
      const reached = stepAlongPath(c, 72, effDt);
      if (reached) {
        c.x = seat.x;
        c.y = seat.y;
        c.path = [];
        c.state = "sitting";
        c.dir = seat.dir;
        // 자리에 앉는 순간: 게임 권장 사양 vs 이 구역 PC, 전용석, 유행
        const fit = seatFit(state, seat.zoneId, c.game);
        for (const [key, delta] of fit.sat) bumpSat(state, c, key, delta);
        c.specGap = fit.specGap;
        c.fitFee = fit.fee;
        c.bsMult = fit.bluescreen;
        if (furnitureNearSeat(state, seat, "massage_chair") > 0) bumpSat(state, c, "decor", 4);
        if (furnitureNearSeat(state, seat, "cat_tower") > 0) bumpSat(state, c, "decor", 3);
        if ((c.crowd === "worker" || c.crowd === "owl") && furnitureNearSeat(state, seat, "headset_stand") > 0) {
          bumpSat(state, c, "decor", BALANCE.pcbangItems.headsetSat);
        }
        if ((c.crowd === "student" || c.crowd === "univ" || c.persona === "pro_gamer") && furnitureNearSeat(state, seat, "figure_case") > 0) {
          bumpSat(state, c, "decor", 6);
        }
        recordQuestActivity(state, "guest", { customer: c });
        const req = c.regularRequest;
        if (req?.status === "pending" && (req.id === "zone" || req.id === "quiet")) resolveRegularRequest(state, c, seat);
      }
    } else if (c.state === "sitting") {
      const ss = state.seatStates[c.seatId];
      const repairPaused = ss?.need === "repair" && isRepairActivelyAssigned(state, c.seatId);
      const task = state.boss?.task;
      const bossServingOrder = ss?.need === "order" && (state.boss?.cookingSeatId === c.seatId || (task?.seatId === c.seatId &&
        (task.kind === "cook_order" || task.kind === "deliver_order")));
      // 사장님이 충전하러 카운터로 가는 중이면 손님이 기다려 준다 (12-13)
      const bossExtending = ss?.need === "extend" && task?.kind === "extend" && task.seatId === c.seatId;
      if (!repairPaused && !bossServingOrder && !bossExtending) {
        const elapsedScale = ss?.need === "repair" ? (BALANCE.stay.repairTimeScale ?? 0.38) : 1;
        c.elapsed += effDt * elapsedScale;
      }
      if (fx.outage) {
        c.outageSec = (c.outageSec || 0) + effDt;
        if (fx.outageSatPerHour) bumpSat(state, c, "outage", -fx.outageSatPerHour * (gameMin / 60));
      }
      if (ss) {
        ss.progress = Math.min(1, c.elapsed / c.stayDuration);
        if (ss.need === "order" && !bossServingOrder) {
          ss.orderWaitSec = (ss.orderWaitSec || 0) + effDt;
          const catEnRoute = (state.staffEntities || []).some(
            (stf) => stf.type === "cat_server" && stf.targetSeatId === seat.id && !isAbsent(state, stf.mgmtKey || stf.type) && onShift(state, stf.mgmtKey || stf.type),
          );
          if (ss.recipeId === "cup_ramen" && !catEnRoute && ss.orderWaitSec >= 8 && (state.placedFurniture || []).some((f) => f.itemId === "self_ramen")) {
            resolveSeatAction(state, seat.id, { byStaff: true, now, cookQuality: "good", autoPriceMult: 0.75 });
          } else {
            const orderDecayScale = catEnRoute ? 0.35 : 1;
            const bellCut = furnitureNearSeat(state, seat, "call_bell") > 0 ? BALANCE.pcbangItems.bellOrderCut : 1;
            bumpSat(state, c, "order", -BALANCE.sat.neglectPer5Min.order * kioskCut * bellCut * orderDecayScale * (gameMin / 5));
          }
        } else if (ss.need === "repair" && !repairPaused) bumpSat(state, c, "repair", -BALANCE.sat.neglectPer5Min.repair * (gameMin / 5));
        // 패치 데이에 패치를 안 받았으면 그 게임 손님 일부가 앉자마자 「패치 대기」 (카운터에서 원격으로 풀어 준다)
        if (!c.patchChecked && !ss.need) {
          c.patchChecked = true;
          if (patchSitIssue(state, c)) {
            ss.need = "repair";
            ss.repairKind = "patch";
            ss.repairLockedBy = null;
            state.ledger.patchWaits = (state.ledger.patchWaits || 0) + 1;
            addEvent(state, { kind: "fx", fx: "alert", x: seat.x, y: seat.y - 44 });
          }
        }
        // 세트 메뉴 후속 주문
        if (c.followUp && !ss.need && c.elapsed >= c.followUp.at && c.elapsed < c.stayDuration * 0.9) {
          ss.need = "order";
          ss.recipeId = c.followUp.recipeId;
          ss.vip = false;
          ss.set = true;
          c.followUp = null;
          addEvent(state, { kind: "fx", fx: "steam", x: STOVE_POINT.x, y: STOVE_POINT.y });
        }
        if (!c.needChecked && !ss.need && c.elapsed > c.stayDuration * 0.36) {
          c.needChecked = true;
          const roll = Math.random();
          const pDef = CUSTOMER_PERSONAS[c.persona] || null;
          const cDef = CROWDS[c.crowd] || null;
          const again = c.extendRoll ? EXTEND.againMult : 1;
          const ease = BALANCE.earlyOrderEase, dayNo = state.day || 1;
          const early = dayNo <= ease.untilDay ? ease.mult : dayNo <= ease.rampUntil ? ease.rampMult : 1;
          const orderChance = again * early * Math.min(0.8, BALANCE.orderChance * (pDef?.orderMult || 1) * (cDef?.order || 1) * (gameDef(c.game)?.order || 1) * BALANCE.market.orderNorm);
          const pRepair = again * bluescreenChance(state, seat.zoneId) * fx.bluescreenMult * calOf(fx).bluescreenMult * (c.bsMult || 1) * kdayBluescreenMult(state);
          if (roll < orderChance) {
            // 단골의 "먹고 싶은 메뉴" 요청이 있으면 그 메뉴를 시킨다
            const wanted = c.regularRequest?.status === "pending" && c.regularRequest.id === "menu" ? c.regularRequest.recipeId : null;
            const recipeId = wanted && ownedRecipes.includes(wanted)
              ? wanted
              : pickOrderRecipe(state, ownedRecipes, { heatwave: fx.heatwave, budgetSnacks: Boolean(pDef?.budgetSnacks || cDef?.budget) }, fx);
            // 메뉴 가격을 올렸으면 손님층 민감도에 따라 주문을 포기할 수 있다
            const walkChance = wanted ? 0 : menuWalkoutChance(state, c.crowd, recipeId);
            if (walkChance > 0 && Math.random() < walkChance) {
              recordPriceWalkout(state, { crowdId: c.crowd, recipeId });
              noteLost(state, c);
              bumpSat(state, c, "price", -6);
              addEvent(state, { kind: "heart", icon: "warn", auto: true, x: seat.x, y: seat.y - 30, text: "가격이 부담돼요" });
            } else {
              ss.need = "order";
              ss.recipeId = recipeId;
              ss.vip = peak ? Math.random() < 0.34 : Math.random() < 0.16;
              // fx-only event (no text): steam over the snack counter's stove
              addEvent(state, { kind: "fx", fx: "steam", x: STOVE_POINT.x, y: STOVE_POINT.y });
            }
          } else if (roll < orderChance + pRepair) {
            ss.need = "repair";
            ss.repairKind = pickIssue();
            state.ledger.breakdowns = (state.ledger.breakdowns || 0) + 1;
            ss.repairLockedBy = null;
            addEvent(state, { kind: "fx", fx: "alert", x: seat.x, y: seat.y - 44 });
          }
        }
      }
      // 시간 충전 (12-13): 남은 시간이 얼마 안 남으면 한 번 「연장?」. 키오스크가 있으면 손님이 스스로 충전한다
      if (ss && !c.extendAsked && !ss.need && c.elapsed >= c.stayDuration * EXTEND.at && c.elapsed < c.stayDuration) {
        c.extendAsked = true;
        const curfewSoon = c.crowd === "student" && state.minutes >= CURFEW_MINUTES - EXTEND.curfewGapMin;
        const p = curfewSoon || c.group ? 0 : extendChance({ crowdStay: CROWDS[c.crowd]?.stay || 1, gameStay: gameDef(c.game)?.stay || 1, regular: c.regular });
        if (p > 0 && Math.random() < p) {
          c.baseStay = c.baseStay || c.stayDuration;
          ss.need = "extend";
          ss.extendWait = 0;
        }
      }
      if (ss?.need === "extend") {
        ss.extendWait = (ss.extendWait || 0) + effDt;
        if (hasAutoCheckout(state) && ss.extendWait >= EXTEND.kioskSec) resolveExtend(state, c.seatId, { auto: true });
      }
      // 밤 10시: 청소년 손님은 이용한 만큼만 계산하고 귀가
      if (c.crowd === "student" && state.minutes >= CURFEW_MINUTES && c.elapsed < c.stayDuration && !repairPaused && !bossServingOrder) {
        if (ss && ss.need === "order") { ss.need = null; ss.recipeId = null; ss.vip = false; }
        if (state.market.curfewDay !== state.day) {
          state.market.curfewDay = state.day;
          addEvent(state, { kind: "level", icon: "moon", x: WORLD_W / 2, y: 200, text: "밤 10시, 청소년 손님은 집에 갈 시간이에요", sound: "tap" });
        }
        c.stayDuration = Math.max(0.1, c.elapsed);
      }
      const walkout = !repairPaused && !bossServingOrder && c.sat <= BALANCE.sat.walkoutAt && c.elapsed >= c.stayDuration * BALANCE.sat.walkoutMinProgress;
      if (walkout && c.elapsed < c.stayDuration) {
        state.ledger.lost += 1;
        state.ledger.lostBy.walkout = (state.ledger.lostBy.walkout || 0) + 1;
        noteLost(state, c);
        checkoutCustomer(state, c, seat, c.elapsed, { forceAuto: true, walkedOut: true });
        c.state = "leaving";
        c.path = findPath(navGrid, c.x, c.y, ENTRANCE.x, ENTRANCE.y + 8);
      } else if (!repairPaused && !bossServingOrder && c.elapsed >= c.stayDuration) {
        const mode = checkoutCustomer(state, c, seat);
        if (mode === "manual") {
          c.state = "checkout_walk";
          c.path = findPath(navGrid, c.x, c.y, COUNTER_CHECKOUT_POINT.x, COUNTER_CHECKOUT_POINT.y);
        } else {
          c.state = "leaving";
          c.path = findPath(navGrid, c.x, c.y, ENTRANCE.x, ENTRANCE.y + 8);
        }
      }
    } else if (c.state === "checkout_walk") {
      if (!Array.isArray(c.path) || c.path.length === 0) {
        c.path = findPath(navGrid, c.x, c.y, COUNTER_CHECKOUT_POINT.x, COUNTER_CHECKOUT_POINT.y);
      }
      const arrived = stepAlongPath(c, 78, effDt) || Math.hypot(COUNTER_CHECKOUT_POINT.x - c.x, COUNTER_CHECKOUT_POINT.y - c.y) <= 14;
      if (arrived) {
        c.state = "checkout_wait";
        c.dir = "right";
        c.path = [];
        if (!Array.isArray(state.counterQueue)) state.counterQueue = [];
        if (!state.counterQueue.some((q) => q.customerId === c.id)) {
          state.counterQueue.push({
            customerId: c.id,
            name: c.name,
            fee: c.pendingCheckout?.fee || 0,
            waitSec: 0,
            maxWaitSec: c.pendingCheckout?.maxWaitSec || 20,
          });
        }
      }
    } else if (c.state === "checkout_wait") {
      const pc = c.pendingCheckout;
      if (!pc) {
        c.state = "leaving";
        c.path = findPath(navGrid, c.x, c.y, ENTRANCE.x, ENTRANCE.y + 8);
      } else if (hasAutoCheckout(state)) {
        settlePendingCheckout(state, c, { auto: true, late: false });
      } else {
        pc.waitSec = (pc.waitSec || 0) + effDt;
        const qEntry = state.counterQueue?.find((q) => q.customerId === c.id);
        if (qEntry) qEntry.waitSec = pc.waitSec;
        if (pc.waitSec > (BALANCE.manualCheckout.warnSec || 7)) {
          bumpSat(state, c, "checkout", -(BALANCE.manualCheckout.satDropPerSec || 2.2) * effDt);
        }
        if (pc.waitSec >= (pc.maxWaitSec || 20)) {
          settlePendingCheckout(state, c, { auto: true, late: true });
        }
      }
    } else if (c.state === "leaving") {
      if (!Array.isArray(c.path) || c.path.length === 0) {
        c.path = findPath(navGrid, c.x, c.y, ENTRANCE.x, ENTRANCE.y + 8);
      }
      const done = stepAlongPath(c, 82, effDt);
      if (done) state.customers.splice(i, 1);
    }
  }

  // Step physically walking Staff Entities (피로·교대·결근·파티션 동선·A* 우회·다중고용 비중복 타겟 반영)
  const slowZones = zonesWithPartitions(state);
  for (const stf of state.staffEntities || []) {
    const def = STAFF_TYPES.find((s) => s.id === stf.type);
    const mgmtKey = stf.mgmtKey || stf.type;
    const rosterEntry = (state.staffRoster || []).find((r) => r.uid === stf.id);
    const lv = rosterEntry?.lv || state.staffHired[stf.type] || 1;
    if (isAbsent(state, mgmtKey)) {
      if (stf.type === "tech_squirrel" && stf.targetSeatId && state.seatStates[stf.targetSeatId]?.repairLockedBy === "tech_squirrel") {
        state.seatStates[stf.targetSeatId].repairLockedBy = null;
      }
      stf.targetSeatId = null;
      stf.path = [];
      continue;
    }
    const working = onShift(state, mgmtKey);
    const here = zoneContaining(stf.x, stf.y);
    const detour = here && slowZones.has(here) ? BALANCE.noise.staffSlowInPartitionZone : 1;
    const spd = (def?.speed || 62) * (1 + (lv - 1) * 0.25) * staffSpeedMult(state, mgmtKey) * detour;

    if (!working) {
      if (stf.type === "tech_squirrel" && stf.targetSeatId && state.seatStates[stf.targetSeatId]?.repairLockedBy === "tech_squirrel") {
        state.seatStates[stf.targetSeatId].repairLockedBy = null;
      }
      stf.targetSeatId = null;
      const restX = def.id === "cat_server" ? KITCHEN_ANCHOR.x : (412 + STAFF_TYPES.indexOf(def) * 14);
      const restY = def.id === "cat_server" ? KITCHEN_ANCHOR.y : 510;
      if (Math.hypot(restX - stf.x, restY - stf.y) > 4) {
        if (!Array.isArray(stf.path) || stf.path.length === 0) stf.path = findPath(navGrid, stf.x, stf.y, restX, restY);
        stepAlongPath(stf, spd * 0.6, effDt);
      }
      staffRest(state, mgmtKey, gameMin, { offShift: true });
      continue;
    }

    // 수리 다람쥐: 정전이면 좌석 수리보다 먼저 두꺼비집을 올리러 간다 (출근한 첫 다람쥐 한 마리만)
    if (stf.type === "tech_squirrel" && state.blackout && (state.activeFloor || 1) === 1
      && (state.staffEntities || []).find((o) => o.type === "tech_squirrel" && !isAbsent(state, o.mgmtKey || o.type) && onShift(state, o.mgmtKey || o.type)) === stf) {
      if (stf.targetSeatId) {
        if (state.seatStates[stf.targetSeatId]?.repairLockedBy === "tech_squirrel") state.seatStates[stf.targetSeatId].repairLockedBy = null;
        stf.targetSeatId = null;
        stf.path = [];
      }
      const near = Math.hypot(FUSEBOX_POINT.x - stf.x, FUSEBOX_POINT.y - stf.y) <= 28;
      if (!near && (!stf.fuseGo || !Array.isArray(stf.path) || stf.path.length === 0)) {
        stf.fuseGo = true;
        stf.path = findPath(navGrid, stf.x, stf.y, FUSEBOX_POINT.x, FUSEBOX_POINT.y);
      }
      if (near || stepAlongPath(stf, spd, effDt)) {
        stf.fuseGo = false;
        stf.path = [];
        stf.idleTimer = 3.0;
        restoreBlackout(state, { how: "staff", x: stf.x, y: stf.y });
      }
      continue;
    }
    if (stf.fuseGo) { stf.fuseGo = false; stf.path = []; }

    if (stf.type === "dog_manager") {
      const PATROL_POINTS = [
        { x: 400, y: 456 },
        { x: 400, y: 312 },
        { x: 400, y: 208 },
        { x: 208, y: 208 },
        { x: 208, y: 392 },
        { x: 400, y: 392 },
      ];
      if (!stf.patrolTarget) {
        stf.patrolIdx = 0;
        stf.patrolTarget = PATROL_POINTS[0];
        stf.path = findPath(navGrid, stf.x, stf.y, stf.patrolTarget.x, stf.patrolTarget.y);
      }
      if (!Array.isArray(stf.path) || stf.path.length === 0) {
        stf.path = findPath(navGrid, stf.x, stf.y, stf.patrolTarget.x, stf.patrolTarget.y);
      }
      if (stepAlongPath(stf, spd, effDt)) {
        stf.workTimer += effDt;
        if (stf.workTimer >= 2.2) {
          stf.workTimer = 0;
          stf.patrolIdx = ((stf.patrolIdx || 0) + 1) % PATROL_POINTS.length;
          stf.patrolTarget = PATROL_POINTS[stf.patrolIdx];
          stf.path = findPath(navGrid, stf.x, stf.y, stf.patrolTarget.x, stf.patrolTarget.y);
        }
      }
      continue;
    }

    if (!stf.targetSeatId) {
      const wantKind = stf.type === "cat_server" ? "order" : stf.type === "tech_squirrel" ? "repair" : "clean";
      const busyByPeer = new Set(
        (state.staffEntities || [])
          .filter((other) => other !== stf && other.type === stf.type && other.targetSeatId)
          .map((other) => other.targetSeatId),
      );
      const candidates = unlockedSeats.filter((s) => {
        if (busyByPeer.has(s.id)) return false;
        const ss = state.seatStates[s.id];
        if (!ss) return false;
        // 사장님이 맡은 좌석(조리 미니게임 중 포함)은 같은 작업을 다시 잡지 않는다 — 중복 처리·이중 이동 방지
        if (wantKind !== "repair" && bossHoldsSeat(state, s.id)) return false;
        return wantKind === "clean" ? (ss.dirty && !ss.occupantId) : (ss.need === wantKind);
      });
      if (candidates.length > 0) {
        if (stf.type === "cat_server") {
          const satOf = (seatId) => {
            const occ = state.seatStates[seatId]?.occupantId;
            return (occ && state.customers?.find((c) => c.id === occ)?.sat) ?? 70;
          };
          // 알바냥: 먼저 들어온 주문부터 (사용자 지적 12-06: 접수 순 원칙) → 같은 시각이면 만족도 낮은 손님 → 가까운 순
          candidates.sort((a, b) => {
            const waitDiff = (state.seatStates[b.id]?.orderWaitSec || 0) - (state.seatStates[a.id]?.orderWaitSec || 0);
            if (Math.abs(waitDiff) >= 0.5) return waitDiff;
            const satDiff = satOf(a.id) - satOf(b.id);
            if (satDiff !== 0) return satDiff;
            return Math.hypot(a.x - stf.x, a.y - stf.y) - Math.hypot(b.x - stf.x, b.y - stf.y);
          });
        } else if (stf.type === "bear_cleaner") {
          // 청소 곰돌이: 같은 구역 빈 좌석 우선 → 오래 방치된 자리 → 가까운 순
          candidates.sort((a, b) => {
            const aZone = here && a.zoneId === here ? 0 : 1;
            const bZone = here && b.zoneId === here ? 0 : 1;
            if (aZone !== bZone) return aZone - bZone;
            const aAge = state.minutes - (state.seatStates[a.id]?.dirtyAt ?? state.minutes);
            const bAge = state.minutes - (state.seatStates[b.id]?.dirtyAt ?? state.minutes);
            if (Math.abs(aAge - bAge) >= 45) return bAge - aAge;
            return Math.hypot(a.x - stf.x, a.y - stf.y) - Math.hypot(b.x - stf.x, b.y - stf.y);
          });
        } else {
          // 가장 가까운 좌석 우선 (이미 사장님이 수리하러 가는 중인 좌석은 후순위)
          candidates.sort((a, b) => {
            const aBoss = wantKind === "repair" && state.seatStates[a.id]?.repairLockedBy === "boss" ? 1 : 0;
            const bBoss = wantKind === "repair" && state.seatStates[b.id]?.repairLockedBy === "boss" ? 1 : 0;
            if (aBoss !== bBoss) return aBoss - bBoss;
            return Math.hypot(a.x - stf.x, a.y - stf.y) - Math.hypot(b.x - stf.x, b.y - stf.y);
          });
        }
        const pick = candidates[0];
        stf.targetSeatId = pick.id;
        stf.idleTimer = 0;
        stf.path = findPath(navGrid, stf.x, stf.y, pick.x, Math.min(WORLD_H - 24, pick.y + 12));
        if (stf.type === "tech_squirrel") {
          const ssPick = state.seatStates[pick.id];
          if (ssPick && !ssPick.repairLockedBy) ssPick.repairLockedBy = "tech_squirrel";
        }
      } else {
        if ((stf.idleTimer || 0) > 0) {
          stf.idleTimer = Math.max(0, stf.idleTimer - effDt);
        } else {
          const homeX = stf.type === "cat_server" ? KITCHEN_ANCHOR.x : 444;
          const homeY = stf.type === "cat_server" ? KITCHEN_ANCHOR.y : 492;
          if (Math.hypot(homeX - stf.x, homeY - stf.y) > 4) {
            if (!Array.isArray(stf.path) || stf.path.length === 0) stf.path = findPath(navGrid, stf.x, stf.y, homeX, homeY);
            stepAlongPath(stf, spd * 0.7, effDt);
          }
        }
        staffRest(state, mgmtKey, gameMin);
      }
    } else {
      const targetSeat = getSeatDef(stf.targetSeatId);
      const ss = state.seatStates[stf.targetSeatId];
      const stillValid = targetSeat && ss && (
        (stf.type === "cat_server" && ss.need === "order") ||
        (stf.type === "tech_squirrel" && ss.need === "repair") ||
        (stf.type === "bear_cleaner" && ss.dirty && !ss.occupantId)
      );
      if (!stillValid) {
        if (stf.type === "tech_squirrel" && ss?.repairLockedBy === "tech_squirrel") ss.repairLockedBy = null;
        stf.targetSeatId = null;
        stf.path = [];
      } else {
        const goalY = Math.min(WORLD_H - 24, targetSeat.y + 12);
        if (!Array.isArray(stf.path) || stf.path.length === 0) {
          stf.path = findPath(navGrid, stf.x, stf.y, targetSeat.x, goalY);
        }
        const arrived = stepAlongPath(stf, spd, effDt) || Math.hypot(targetSeat.x - stf.x, goalY - stf.y) <= 18;
        if (arrived) {
          const { mistake, leveledUp, profLv } = staffWorked(state, mgmtKey);
          if (leveledUp) {
            addEvent(state, { kind: "level", icon: "staff", auto: true, x: stf.x, y: stf.y - 30, text: `${STAFF_TYPES.find((t) => t.id === stf.type)?.name || "알바"} 숙련도 Lv.${profLv}!`, sound: "level" });
          }
          if (!mistake) {
            resolveSeatAction(state, stf.targetSeatId, { byStaff: true, now });
          } else if (stf.type === "cat_server") {
            resolveSeatAction(state, stf.targetSeatId, { byStaff: true, now, cookQuality: "miss" });
            addEvent(state, { kind: "heart", icon: "warn", auto: true, x: stf.x, y: stf.y - 24, text: "피곤해서 실수!" });
          } else {
            if (stf.type === "tech_squirrel" && ss.repairLockedBy === "tech_squirrel") ss.repairLockedBy = null;
            addEvent(state, { kind: "heart", icon: "warn", auto: true, x: stf.x, y: stf.y - 24, text: "피곤해서 헛걸음..." });
          }
          stf.targetSeatId = null;
          stf.idleTimer = stf.type === "bear_cleaner" ? 4.5 : 3.0;
          stf.path = [];
        }
      }
    }
  }

  return { endOfDay: false };
}

/**
 * 영업 마감: 아직 앉아 있는 손님은 이용한 시간만큼 결제하고 퇴장, 오는 중이던 손님은 돌려보냄.
 * 정산 화면을 띄우기 전에 호출 (completeDay 도 호출하므로 중복 호출해도 안전).
 */
export function closeShop(state) {
  for (const c of state.customers || []) {
    if ((c.state === "checkout_walk" || c.state === "checkout_wait") && c.pendingCheckout) {
      settlePendingCheckout(state, c, { auto: true, late: false });
      continue;
    }
    const seat = getSeatDef(c.seatId);
    if (!seat) continue;
    if (c.state === "sitting") checkoutCustomer(state, c, seat, Math.max(0, c.elapsed || 0), { forceAuto: true });
    else if (c.state === "entering" && state.seatStates[c.seatId]) {
      state.seatStates[c.seatId].occupantId = null;
      state.seatStates[c.seatId].need = null;
    }
  }
  state.customers = [];
  state.counterQueue = [];
  state.blackout = false;
  if (state.floors?.[2]?.unlocked && (state.floors[2].pendingGold || 0) >= 1) {
    collectFloor2Revenue(state, { bonus: false });
  }
  closeRankFloor(state);
  closeEsportsDay(state); // e스포츠 팀: 훈련·손님 재능·대회 날 리그 경기
  if (state.boss) {
    state.boss.task = null;
    state.boss.carryingRecipeId = null;
    state.boss.carryingItem = null; // 들고 가던 예비 헤드셋도 마감 때 내려놓는다
    state.boss.path = [];
  }
  for (const stf of state.staffEntities || []) {
    stf.targetSeatId = null;
    stf.path = [];
  }
  for (const ss of Object.values(state.seatStates || {})) {
    if (ss) ss.repairLockedBy = null;
  }
}

/** 자동 마감과 조기 마감 모두 정산 대기 상태로 저장할 수 있게 한다. */
export function beginDaySettlement(state) {
  if (state.closure || state.dayPhase === "prep") return false;
  state.dayPhase = "closing";
  state.speed = 0;
  closeShop(state);
  return true;
}

/** 정산 미리보기 (상태 변경 없음): 손익계산서 + 마감 판정 미션 + 진단 */
export function computeDaySummary(state) {
  const pre = previewBooks(state, []);
  const closeQuests = judgeCloseQuests(state, pre);
  const s = previewBooks(state, closeQuests);
  s.season = SEASONS[state.seasonIndex % SEASONS.length];
  s.reputation = computeReputation(state);
  return s;
}

/**
 * 정산 확정 → 다음 날. 반환: { summary, closure, achievements }
 * closure 가 true 면 state.closure 가 채워지고 UI 는 폐업 화면을 띄운다 (day 는 넘기지 않음).
 */
export function completeDay(state, { nextPhase = "open", holiday = false } = {}) {
  ensureMeta(state);
  closeShop(state);
  // 제야인데 심야 영업을 안 한 가게: 마감 정산 때 짧은 타종으로 대신한다
  const newYear = bellDue(state) ? newYearBell(state, Date.now(), { short: true }) : null;
  // 쉬는 날(tycoon-holiday): 문을 안 열었으니 운영비가 없고, 장부·연속 기록·누적 통계에 하루를 남기지 않는다
  if (holiday && state.ledger) { state.ledger.openPaid = true; state.ledger.open = null; state.ledger.holiday = true; }
  else payOpeningCosts(state); // 운영비를 안 낸 날(엔진을 직접 부른 경우)도 마감 전에 낸다
  const summary = computeDaySummary(state);
  summary.holiday = Boolean(holiday);
  if (!holiday) for (const q of summary.quests) {
    const sq = state.quests.find((x) => x.id === q.id);
    if (sq && q.ok) {
      sq.claimed = true;
      award(state, { hearts: q.hearts, exp: q.exp });
    }
  }
  const { closure } = holiday ? { closure: false } : applyBooks(state, summary);

  // 누적 통계 / 업적 판정용 기록
  if (!holiday) {
  const m = state.meta.stats;
  m.days += 1;
  if (bossSkin(state) === "cat") m.catDays += 1;
  if (summary.peakGuests >= 5 && summary.peakNeglect === 0) m.cleanPeakDays += 1;
  const quietZones = ["solo", "guild"].every((z) => state.unlockedZones.includes(z));
  if (quietZones && summary.guests >= 15 && summary.noiseComplaints === 0) m.quietDays += 1;
  // 칭호 사다리 (TITLE_LADDER) 판정용 하루 기록
  m.bestDayGuests = Math.max(m.bestDayGuests || 0, summary.guests || 0);
  if (state.rival?.status === "open" && !state.rival.disabled && marketShare(state) >= 0.6) m.leadDays = (m.leadDays || 0) + 1;
  if ((summary.guests || 0) >= 10 && (summary.lost || 0) === 0) m.noLossDays = (m.noLossDays || 0) + 1;
  if (summary.nightRan) m.nightDays = (m.nightDays || 0) + 1;
  if (summary.fullHouse) m.fullHouseDays = (m.fullHouseDays || 0) + 1;
  const crisisToday = ["blackout", "outage"].includes(state.event?.id) && state.event.day === state.day && state.event.status !== "scheduled";
  if ((summary.guests || 0) >= 10 && !summary.breakdowns && !crisisToday) m.safeDays = (m.safeDays || 0) + 1;
  if (state.event?.id === "blackout" && state.event.day === state.day && state.event.status !== "scheduled" && summary.net > 0) m.blackoutWins = (m.blackoutWins || 0) + 1;
  const econ = state.econ;
  econ.recoveredFast = false;
  if (econ.negSinceDay != null && state.gold >= 0) {
    econ.recoveredFast = state.day - econ.negSinceDay <= 3;
    econ.negSinceDay = null;
  }
  }
  const achievements = evaluateAchievements(state, { trigger: "dayClose", summary });
  let scenario = state.scenario ? scenarioDayClose(state, summary, { closure }) : null; // 축 14-2 시나리오 판정
  // 시나리오에서 처음 파산하면 가게를 닫지 않고 다음 날로 넘긴다: 화면이 회생·재도전을 고르게 한다 (14-6 가드레일 ③)
  const scenarioRescuable = closure && scenario?.status === "bankrupt" && canRescue(state);

  if (closure && !scenarioRescuable) {
    state.closure = { reason: "debt", day: state.day, gold: state.gold, debtLimit: summary.debtLimit };
    state.speed = 0;
    return { summary, closure: true, achievements, rankUps: [], scenario };
  }

  // 가게 장기 등급: 정산이 끝난 장부(히스토리)로 승급 판정 + 등급별 매일 인기도 보너스
  const rankUps = evaluateShopRank(state);
  const rankHearts = shopRankBonus(state).heartsPerDay || 0;
  if (rankHearts > 0) state.hearts += rankHearts;

  const absentNext = staffOvernight(state);
  const snackNight = snackOvernight(state);
  weeklyAddDay(state); // 오늘 장부를 이번 주 합계에 (주간 미션)
  // 세금 신고 (축 11): 오늘 매출·순이익·지출 항목을 이번 시즌 기록에. 쉬는 날은 영업일 대신 쉰 날로 센다
  {
    const L = state.ledger || {};
    taxAddDay(state, holiday ? { holiday: true } : {
      rev: Object.values(L.inc || {}).reduce((a, v) => a + (Number(v) || 0), 0),
      net: summary.net || 0, wage: L.exp?.wage || 0, outsideLog: L.outsideLog,
    });
  }

  // 경쟁점 판정에 쓸 오늘 점유율: 날짜가 넘어가면 오늘까지인 캠페인·맞불 대회가 빠지므로 지금 잰다
  const rivalShareToday = state.rival?.status === "open" ? marketShare(state) : null;
  // 시상식 (28일마다): 쉬는 날은 기록 없이 판정만. 경쟁점을 이겨 문 닫게 한 뒤는 점유율 100%로 센다
  const awards = awardsDayClose(state, summary, {
    holiday,
    rivalShare: rivalShareToday ?? (state.rival?.status === "closed" && (state.rival?.defeated || 0) > 0 ? 1 : null),
  });
  state.day += 1;
  // 장기 이벤트: 어제 끝난 기념일·방문 정산, 오늘 기념일 시작, 방문 예고 (인기도는 여기서 지급)
  const occasions = occasionsRollover(state, occasionCtx(state), { regularName: (id) => townCharacter(id)?.name || "", holiday });
  for (const a of occasions.awards) award(state, { hearts: a.hearts, toast: a.text, icon: "party" });
  occasions.stories = storiesRollover(state, occasionCtx(state)).announced; // 단골 연재 스토리 예고
  resetDailyAdBuffs(state);
  state.firedWageToday = 0;
  for (const [k, d] of Object.entries(state.staffFiredToday || {})) {
    if (d < state.day) delete state.staffFiredToday[k];
  }
  if ((state.day - 1) % 7 === 0) state.seasonIndex = (state.seasonIndex + 1) % SEASONS.length;
  state.minutes = 9 * 60;
  state.dayPhase = nextPhase === "prep" ? "prep" : "open";
  state.speed = 1;
  for (const ss of Object.values(state.seatStates)) if (ss && !ss.occupantId) ss.dirty = false;
  // 2호점: 비워 둔 가게의 하루 수입 (tycoon-branches). 새 장부를 열기 전에 넣어 오늘 장부 시작 잔고에 들어간다
  if (state.branches?.length) settleAwayBranches(state, { holiday });
  state.ledger = freshLedger(state.gold);
  // 세금: 기한 지난 정산서 자동 신고 → 새 시즌이면 정산서 (납부 기록은 오늘 장부에)
  const tax = taxRollover(state, { rankTier: shopRankTier(state) });
  if (tax.filed) {
    const f = tax.filed;
    award(state, { toast: f.paid + f.fee + f.penalty > 0 ? `세금을 자동으로 신고했어요. −${f.paid + f.fee + f.penalty}G${f.penalty ? " (가산세 포함)" : ""}` : "세금을 자동으로 신고했어요. 낼 세금은 없어요", icon: "stats" });
  }
  if (tax.billed) award(state, { toast: `${taxSeasonName(tax.billed)} 세금 정산서가 왔어요. 3일 안에 경영 탭에서 신고하세요`, icon: "stats" });
  // 정산서 오기 전날 한 줄 예고 (12-09 사용자): 시즌마다 1번, 낼 세금이 있을 때만. 예상은 지금 잔고 기준(15% 한도 적용)
  const taxNext = taxSummary(state);
  if (taxNext.kind === "season" && taxNext.daysToBill === 1 && taxNext.estimate > 0) {
    award(state, { toast: `내일 마감 때 세금 정산서가 와요. ${taxNext.estimate}G쯤 나올 것 같아요`, icon: "stats" });
  }
  // 크리스마스 시즌(실제 12/18~12/31): 영업 마감마다 한정 파츠·데코를 하나씩 (팔지 않음)
  const xmas = grantXmasDayGift(state);
  if (xmas) award(state, { toast: `크리스마스 선물 ${josa(xmas.name, "이/가")} ${xmas.kind === "part" ? "옷장" : "배치 탭"}에 들어왔어요. ${xmas.left ? `남은 선물은 ${xmas.left}개예요` : "선물을 모두 받았어요"}`, icon: "party" });
  state.quests = rollQuests(state.level, state.day, summary, questFeatures(state));
  // 주가 바뀌면 달성하고 못 받은 주간 미션 보상을 지급하고 새 주 미션을 뽑는다
  const weekly = weeklyRollover(state);
  for (const p of weekly.paid) {
    award(state, { gold: p.gold, hearts: p.hearts, exp: p.exp, inc: "quest", toast: `지난주 미션 「${p.title}」 보상 +${p.gold}G`, icon: "quest" });
  }
  rollTrends(state);
  const marketNight = marketOvernight(state);
  const trendShift = triggerSuddenTrendShift(state); // 주 중반(4~6일차) 하루짜리 돌발 유행
  // 패치 데이: 그 주 신작이 있으면 신작, 아니면 유행 게임에 대규모 업데이트 (12-13)
  const mk = state.market || {};
  const patchDay = rollPatchDay(mk, state.day, (mk.trend?.release?.until >= state.day && mk.trend.release.game) || mk.trend?.hot);
  if (patchDay) award(state, { toast: `오늘은 ${gameDef(patchDay.game)?.name || "인기 게임"} 대규모 패치 날이에요. 문 열기 전에 카운터에서 받아 두면 손님이 몰려요`, icon: "gear" });
  rollDailyEvent(state);
  rivalOvernight(state, Math.random, { share: rivalShareToday }); // 경쟁점 소식이 있으면 오늘의 이벤트를 대신한다
  if (scenario) scenario = scenarioLateCheck(state, scenario); // 「길 건너 맞불」「명소 달리기」: 등급·경쟁점이 바뀐 뒤에 본다
  state.ledger.targets = buildDailyTargets(state); // 오늘 목표는 개점 시점에 고정
  return {
    summary, closure: false, achievements, absentNext, wastedUnits: snackNight.wastedUnits, trendChanged: marketNight.trendChanged,
    rankUps, trendShift, patchDay, weeklyPaid: weekly.paid, weekRolled: weekly.rolled, occasions, newYear, tax, xmas, scenario, awards,
  };
}

/** 자발적 폐업 (설정 탭) → 새 매장 상태를 돌려줌 */
export function closeStoreVoluntarily(state, opts = {}) {
  return startNewStore(state, opts);
}
