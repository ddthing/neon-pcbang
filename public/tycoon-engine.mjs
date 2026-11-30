// Pure Tycoon v2 Simulation Engine (shared by Browser Runtime & Node Unit Tests)

export const WORLD_W = 800;
export const WORLD_H = 560;
export const TILE = 16;
export const GRID_COLS = WORLD_W / TILE; // 50
export const GRID_ROWS = WORLD_H / TILE; // 35

export const ENTRANCE = { x: 400, y: 530 };
export const KITCHEN_ANCHOR = { x: 452, y: 492 };
export const COUNTER_BOX = { x: 464, y: 448, w: 176, h: 80 };
export const KIOSK_POINT = { x: 352, y: 486 };
// Top of the ramen stove drawn in tycoon-renderer.js (COUNTER_BOX + 44..80, +24): steam rises from here
export const STOVE_POINT = { x: COUNTER_BOX.x + 62, y: COUNTER_BOX.y + 26 };

export const SEASONS = [
  { id: "spring", name: "봄", icon: "🌸", bonusDesc: "벚꽃 피크닉 (+매점 팁)" },
  { id: "summer", name: "여름", icon: "🌻", bonusDesc: "시원한 바캉스 (+아이스 음료)" },
  { id: "autumn", name: "가을", icon: "🍁", bonusDesc: "단풍 캠핑 (+좌석 집중 보너스)" },
  { id: "winter", name: "겨울", icon: "❄️", bonusDesc: "포근한 겨울 (+장시간 이용)" },
];

export const ZONES = [
  {
    id: "starter",
    name: "스타터 홀",
    cost: 0,
    mult: 1.0,
    desc: "포근한 6석 기본 PC존 & 오픈키친",
    rect: { x: 424, y: 216, w: 168, h: 204 },
    style: "starter",
    seats: [
      { id: "st-0", deskX: 448, deskY: 238, dir: "down", x: 464, y: 234 },
      { id: "st-1", deskX: 520, deskY: 238, dir: "down", x: 536, y: 234 },
      { id: "st-2", deskX: 448, deskY: 270, dir: "up", x: 464, y: 314 },
      { id: "st-3", deskX: 520, deskY: 270, dir: "up", x: 536, y: 314 },
      { id: "st-4", deskX: 448, deskY: 356, dir: "up", x: 464, y: 400 },
      { id: "st-5", deskX: 520, deskY: 356, dir: "up", x: 536, y: 400 },
    ],
  },
  {
    id: "solo",
    name: "1인 집중 부스",
    cost: 900,
    mult: 1.35,
    desc: "프라이빗 파스텔 핑크 1인실 (4석 · 수익 1.35×)",
    rect: { x: 24, y: 58, w: 176, h: 248 },
    style: "solo",
    seats: [
      { id: "so-0", deskX: 56, deskY: 88, dir: "right", x: 48, y: 120 },
      { id: "so-1", deskX: 144, deskY: 88, dir: "left", x: 168, y: 120 },
      { id: "so-2", deskX: 56, deskY: 208, dir: "right", x: 48, y: 240 },
      { id: "so-3", deskX: 144, deskY: 208, dir: "left", x: 168, y: 240 },
    ],
  },
  {
    id: "couple",
    name: "2인 커플존",
    cost: 1800,
    mult: 1.45,
    desc: "민트 파스텔 커플 트윈 부스 (4석 · 수익 1.45×)",
    rect: { x: 612, y: 58, w: 164, h: 248 },
    style: "couple",
    seats: [
      { id: "cp-0", deskX: 636, deskY: 96, dir: "up", x: 652, y: 138 },
      { id: "cp-1", deskX: 704, deskY: 96, dir: "up", x: 720, y: 138 },
      { id: "cp-2", deskX: 636, deskY: 212, dir: "up", x: 652, y: 254 },
      { id: "cp-3", deskX: 704, deskY: 212, dir: "up", x: 720, y: 254 },
    ],
  },
  {
    id: "guild",
    name: "5인 길드 원형 테이블",
    cost: 3200,
    mult: 1.55,
    desc: "다 같이 모여 게임하는 5인 팔각 테이블 (수익 1.55×)",
    rect: { x: 218, y: 216, w: 160, h: 160 },
    style: "guild",
    seats: [
      { id: "gd-0", deskX: 282, deskY: 272, dir: "down", x: 298, y: 246 },
      { id: "gd-1", deskX: 254, deskY: 288, dir: "right", x: 242, y: 292 },
      { id: "gd-2", deskX: 312, deskY: 288, dir: "left", x: 356, y: 292 },
      { id: "gd-3", deskX: 262, deskY: 306, dir: "up", x: 268, y: 348 },
      { id: "gd-4", deskX: 302, deskY: 306, dir: "up", x: 328, y: 348 },
    ],
  },
  {
    id: "island",
    name: "6인 그룹 아일랜드",
    cost: 5200,
    mult: 1.65,
    desc: "북측 대형 6인 아일랜드석 & LAN 허브 (수익 1.65×)",
    rect: { x: 218, y: 58, w: 368, h: 140 },
    style: "island",
    seats: [
      { id: "is-0", deskX: 270, deskY: 112, dir: "down", x: 286, y: 98 },
      { id: "is-1", deskX: 386, deskY: 112, dir: "down", x: 402, y: 98 },
      { id: "is-2", deskX: 502, deskY: 112, dir: "down", x: 518, y: 98 },
      { id: "is-3", deskX: 270, deskY: 128, dir: "up", x: 286, y: 174 },
      { id: "is-4", deskX: 386, deskY: 128, dir: "up", x: 402, y: 174 },
      { id: "is-5", deskX: 502, deskY: 128, dir: "up", x: 518, y: 174 },
    ],
  },
  {
    id: "vip",
    name: "VIP 파티 라운지",
    cost: 8500,
    mult: 1.85,
    desc: "하트·별·곰돌이 러그와 최상급 6인 파티룸 (수익 1.85×)",
    rect: { x: 24, y: 322, w: 184, h: 208 },
    style: "vip",
    seats: [
      { id: "vp-0", deskX: 38, deskY: 350, dir: "up", x: 54, y: 390 },
      { id: "vp-1", deskX: 98, deskY: 350, dir: "up", x: 114, y: 390 },
      { id: "vp-2", deskX: 158, deskY: 350, dir: "up", x: 174, y: 390 },
      { id: "vp-3", deskX: 38, deskY: 452, dir: "up", x: 54, y: 492 },
      { id: "vp-4", deskX: 98, deskY: 452, dir: "up", x: 114, y: 492 },
      { id: "vp-5", deskX: 158, deskY: 452, dir: "up", x: 174, y: 492 },
    ],
  },
];

export const FURNITURE_CATALOG = [
  { id: "bear_rug", name: "곰돌이 러그", category: "rug", cost: 60, decor: 8, w: 2, h: 2, desc: "바닥 아무 곳에나 놓을 수 있는 포근한 곰돌이 러그" },
  { id: "heart_rug", name: "하트 러그", category: "rug", cost: 75, decor: 10, w: 2, h: 2, desc: "사랑스러운 베이비 핑크 하트 러그" },
  { id: "star_rug", name: "별빛 러그", category: "rug", cost: 85, decor: 12, w: 2, h: 2, desc: "버터 옐로우 반짝 별 러그" },
  { id: "paw_trail", name: "고양이 발바닥 데코", category: "rug", cost: 40, decor: 5, w: 1, h: 1, desc: "복도에 놓으면 귀여운 🐾 발자국 타일" },
  { id: "plant_pot", name: "몬스테라 화분", category: "prop", cost: 55, decor: 7, w: 1, h: 2, desc: "매장 공기를 상쾌하게 해주는 화분" },
  { id: "floor_lamp", name: "달빛 플로어 램프", category: "prop", cost: 90, decor: 11, w: 1, h: 2, desc: "밤·노을 시간대에 따스한 불빛을 밝혀요" },
  { id: "bookshelf", name: "원목 만화 책장", category: "prop", cost: 130, decor: 15, w: 2, h: 2, desc: "만화책과 공략집이 꽂힌 우드 책장" },
  { id: "arcade_cab", name: "레트로 오락기", category: "prop", cost: 180, decor: 20, w: 1, h: 2, desc: "손님 대기 지루함을 줄이고 팁 확률 상승!" },
  { id: "vending", name: "파스텔 자판기", category: "prop", cost: 160, decor: 18, w: 1, h: 2, desc: "음료 자판기 배치 시 매점 인기도 보너스" },
  { id: "garland_set", name: "파스텔 가랜드 전구", category: "rug", cost: 110, decor: 14, w: 2, h: 1, desc: "매장 상단에 알록달록 가랜드와 야간 꼬마전구 장식" },
];

export const COOK_QUALITY = {
  perfect: { id: "perfect", mult: 1.4, bonusHearts: 3, label: "✨ PERFECT!", sound: "level" },
  good: { id: "good", mult: 1.0, bonusHearts: 0, label: "👍 GOOD!", sound: "coin" },
  miss: { id: "miss", mult: 0.6, bonusHearts: -1, label: "💨 살짝 탐", sound: "clean" },
};

export const RECIPES = [
  {
    id: "cup_ramen", name: "김치 컵라면", unlockCost: 0, basePrice: 24, baseExp: 12,
    desc: "PC방 영원한 스테디셀러",
    cookMode: "timing", cookIcon: "🍜", cookHint: "황금 불조절 구간에 딱 맞춰 멈추세요!",
    cookSpeed: 1.05, perfectRange: [42, 58], goodRange: [28, 72],
  },
  {
    id: "iced_tea", name: "복숭아 아이스티", unlockCost: 0, basePrice: 22, baseExp: 10,
    desc: "달콤 시원한 기본 샷추 음료",
    cookMode: "pour", cookIcon: "🧋", cookHint: "꾹 눌러서 황금 눈금선에 맞춰 떼세요!",
    cookSpeed: 0.62, perfectRange: [70, 84], goodRange: [54, 92],
  },
  {
    id: "jjagyechi", name: "짜계치 (짜파+계란+치즈)", unlockCost: 280, basePrice: 40, baseExp: 18,
    desc: "황금 레시피 고단가 시그니처 메뉴",
    cookMode: "timing", cookIcon: "🍳", cookHint: "반숙 계란 황금 타이밍에 멈추세요!",
    cookSpeed: 1.25, perfectRange: [44, 56], goodRange: [30, 70],
  },
  {
    id: "bungeoppang", name: "슈크림 붕어빵", unlockCost: 440, basePrice: 44, baseExp: 20,
    desc: "바삭하고 달콤한 힐링 간식",
    cookMode: "sequence", cookIcon: "🐟", cookHint: "표시된 3단계를 순서대로 톡톡 탭하세요!",
    cookSteps: [["🥣", "반죽"], ["🍮", "슈크림"], ["🔥", "뒤집기"]], cookTimeLimit: 3.6,
  },
  {
    id: "chicken_mayo", name: "치킨마요 덮밥", unlockCost: 680, basePrice: 56, baseExp: 24,
    desc: "든든한 한 끼로 높은 수익!",
    cookMode: "timing", cookIcon: "🍗", cookHint: "바삭한 치킨 황금 불조절에 멈추세요!",
    cookSpeed: 1.35, perfectRange: [44, 56], goodRange: [31, 69],
  },
  {
    id: "eolbaksa", name: "얼박사 (에너지 콤보)", unlockCost: 860, basePrice: 52, baseExp: 22,
    desc: "밤샘 게이머들이 찾는 필수 드링크",
    cookMode: "pour", cookIcon: "⚡", cookHint: "얼음+박카스+사이다 황금 비율에 떼세요!",
    cookSpeed: 0.72, perfectRange: [72, 84], goodRange: [56, 92],
  },
  {
    id: "ashatchu", name: "아샷추 얼음가득", unlockCost: 1050, basePrice: 54, baseExp: 24,
    desc: "고정 팬층이 두터운 스페셜 음료",
    cookMode: "pour", cookIcon: "☕", cookHint: "에스프레소 샷 황금 라인에 맞춰 떼세요!",
    cookSpeed: 0.76, perfectRange: [73, 85], goodRange: [58, 92],
  },
  {
    id: "seasonal_special", name: "계절 한정 스페셜", unlockCost: 1450, basePrice: 80, baseExp: 32,
    desc: "계절마다 바뀌는 스페셜 메뉴 (최고 수익!)",
    cookMode: "sequence", cookIcon: "✨", cookHint: "스페셜 토핑 3단계를 순서대로 완성하세요!",
    cookSteps: [["🍽️", "접시"], ["🍓", "제철토핑"], ["✨", "마무리"]], cookTimeLimit: 3.3,
  },
];

export function getCookingSpec(recipeId) {
  return RECIPES.find((r) => r.id === recipeId) || RECIPES[0];
}

export function evaluateCookingGauge(value, spec) {
  const [pMin, pMax] = spec?.perfectRange || [42, 58];
  const [gMin, gMax] = spec?.goodRange || [28, 72];
  if (value >= pMin && value <= pMax) return "perfect";
  if (value >= gMin && value <= gMax) return "good";
  return "miss";
}

export function evaluateCookingSequence({ completed = false, mistakes = 0, remainingSec = 0, timeLimit = 3.5 } = {}) {
  if (!completed) return "miss";
  if (mistakes === 0 && remainingSec >= timeLimit * 0.22) return "perfect";
  return "good";
}

export function pcUpgradeCost(zone, tier) {
  return tier === 1 ? Math.round(450 * zone.mult) : Math.round(1100 * zone.mult);
}

export function recipeUpgradeCost(def, lv) {
  return lv === 0 ? def.unlockCost : 140 + lv * 110;
}

export function recipeSellPrice(def, lv) {
  return def.basePrice + Math.max(0, lv - 1) * 8;
}

export const STAFF_TYPES = [
  { id: "cat_server", name: "알바냥", role: "자동 서빙", avatar: "100b60", baseCost: 480, stepCost: 390, maxLv: 3, wage: 75, speed: 68, desc: "직접 걸어다니며 손님 주문을 서빙해요!" },
  { id: "bear_cleaner", name: "청소 곰돌이", role: "자동 청소", avatar: "200c70", baseCost: 420, stepCost: 350, maxLv: 3, wage: 65, speed: 62, desc: "빈 좌석의 쓰레기를 찾아가 반짝 청소해요!" },
  { id: "tech_squirrel", name: "수리 다람쥐", role: "PC 수리", avatar: "800886", baseCost: 560, stepCost: 450, maxLv: 3, wage: 90, speed: 70, desc: "고장난 블루스크린 PC를 빠르게 수리해요!" },
  { id: "dog_manager", name: "매니저 강아지", role: "경영/홍보", avatar: "741a14", baseCost: 750, stepCost: 550, maxLv: 3, wage: 120, speed: 54, desc: "손님 팁 +20% 및 추가 단골 손님 유치!" },
];

export const TOWN_CHARACTERS = [
  { id: "town:minji", name: "민지", role: "봄소풍 학생", avatar: "010545", lines: ["오늘 여기 PC 너무 부드러운데요?", "인테리어 진짜 포근해요!"] },
  { id: "town:ruby", name: "루비", role: "토끼 단골", avatar: "300545", lines: ["1인 집중 부스 완전 내 취향~🌸", "하트 러그 위가 제일 포근해!"] },
  { id: "town:coco", name: "코코", role: "밤샘 게이머", avatar: "7009a3", lines: ["짜계치 냄새 때문에 또 왔어요!", "여기 의자가 진짜 푹신하네"] },
  { id: "town:mochi", name: "모찌", role: "잠옷 아가씨", avatar: "100350", lines: ["잠옷 입고 와도 편한 동네 PC방~", "고양이 알바생 너무 귀여워요!"] },
  { id: "town:bambi", name: "밤비", role: "캠핑 마니아", avatar: "800899", lines: ["따뜻한 커피 한 잔 부탁해요☕", "5인 길드전 여기서 해야겠어요!"] },
  { id: "town:jihoon", name: "지훈", role: "펭귄 프로그래머", avatar: "942899", lines: ["코딩하다 막혀서 게임하러 왔어요", "모니터 색감이 너무 좋네요!"] },
  { id: "town:yujin", name: "유진", role: "돌고래 서퍼", avatar: "a126d2", lines: ["여름 바캉스 튜브 어때요?", "얼박사 한 잔이면 승급전 각!"] },
  { id: "town:siwoo", name: "시우", role: "호랑이 셰프", avatar: "635b60", lines: ["오픈키친 라면 퀄리티 실화냐!", "6인 아일랜드에서 팟 구해요~"] },
  { id: "town:taeyang", name: "태양", role: "기린 산타", avatar: "553fc3", lines: ["사장님 센스가 날마다 좋아지네요!", "VIP 라운지 분위기 최고예요✨"] },
  { id: "town:yerin", name: "예린", role: "할로윈 곰돌이", avatar: "234eb8", lines: ["우리 길드 다 여기로 모이기로 했어요!", "단풍잎/벚꽃 뷰가 너무 예쁘다~"] },
];

export const QUEST_TEMPLATES = [
  { id: "serve", title: "손님 간식 주문 서빙", goal: 3, gold: 55, hearts: 8, exp: 35 },
  { id: "clean", title: "빈 자리 반짝 청소", goal: 2, gold: 45, hearts: 6, exp: 25 },
  { id: "talk", title: "손님과 수다 떨기", goal: 2, gold: 50, hearts: 10, exp: 30 },
  { id: "repair", title: "고장난 PC 점검 수리", goal: 1, gold: 60, hearts: 7, exp: 35 },
  { id: "decor", title: "가구 배치 또는 업그레이드", goal: 1, gold: 75, hearts: 10, exp: 40 },
];

const SEAT_MAP = new Map();
for (const z of ZONES) {
  for (const s of z.seats) {
    SEAT_MAP.set(s.id, { ...s, zoneId: z.id, mult: z.mult });
  }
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

export function createCleanState({ shopName = "길모퉁이 PC방", ownerName = "사장님", avatar = DEFAULT_AVATAR, bossSkin: skin = null } = {}) {
  const avatarCode = /^[0-9a-f]{6}$/i.test(avatar) ? avatar.toLowerCase() : DEFAULT_AVATAR;
  return {
    version: 2,
    shopName,
    ownerName,
    avatar: avatarCode,
    bossSkin: skin === "cat" || skin === "custom" ? skin : (avatarCode === DEFAULT_AVATAR ? "cat" : "custom"),
    gold: 200,
    hearts: 30,
    level: 1,
    exp: 0,
    day: 1,
    seasonIndex: 0,
    minutes: 9 * 60,
    speed: 1,
    totalEarned: 0,
    combo: 0,
    comboUntil: 0,
    unlockedZones: ["starter"],
    zonePcTier: { starter: 1, solo: 1, couple: 1, guild: 1, island: 1, vip: 1 },
    recipes: { cup_ramen: 1, iced_tea: 1 },
    placedFurniture: [
      { uid: "init-1", itemId: "bear_rug", tx: 24, ty: 26 },
      { uid: "init-2", itemId: "plant_pot", tx: 28, ty: 28 },
    ],
    staffHired: { cat_server: 0, bear_cleaner: 0, tech_squirrel: 0, dog_manager: 0 },
    staffEntities: [],
    seatStates: {}, // seatId -> { occupantId, need: "order"|"repair"|null, recipeId, vip, dirty: bool, progress: 0..1 }
    customers: [],
    boss: { x: 420, y: 486, dir: "down", targetX: 420, targetY: 486 },
    friendships: {},
    quests: [
      { ...QUEST_TEMPLATES[0], progress: 0, claimed: false },
      { ...QUEST_TEMPLATES[1], progress: 0, claimed: false },
      { ...QUEST_TEMPLATES[2], progress: 0, claimed: false },
    ],
    dayLedger: { seats: 0, orders: 0, repairClean: 0, bonus: 0, staffWage: 0, served: 0, cleaned: 0, repaired: 0 },
    stats: { served: 0, cleaned: 0, repaired: 0, attendanceDay: 0 },
    events: [], // ephemeral popups pushed on state step for UI/renderer consumption
    spawnCooldown: 1.0,
    nextUid: 10,
  };
}

export function expForLevel(lv) {
  return 80 + (lv - 1) * 55;
}

export function computeDecorScore(state) {
  let score = 0;
  for (const p of state.placedFurniture || []) {
    const def = FURNITURE_CATALOG.find((f) => f.id === p.itemId);
    if (def) score += def.decor;
  }
  return score;
}

export function computeReputation(state) {
  const zonesScore = (state.unlockedZones?.length || 1) * 0.25;
  const decorBonus = Math.min(1.5, computeDecorScore(state) / 140);
  const heartBonus = Math.min(1.2, (state.hearts || 0) / 250);
  const raw = Math.max(1.0, Math.min(5.0, 2.0 + zonesScore + decorBonus + heartBonus));
  return Math.round(raw * 10) / 10;
}

export function isPeakTime(minutes) {
  const h = Math.floor(minutes / 60) % 24;
  return (h >= 13 && h < 15) || (h >= 19 && h <= 21);
}

export function getUnlockedSeats(state) {
  const set = new Set(state.unlockedZones || ["starter"]);
  const list = [];
  for (const z of ZONES) {
    if (set.has(z.id)) list.push(...z.seats.map((s) => ({ ...s, zoneId: z.id, mult: z.mult })));
  }
  return list;
}

function addEvent(state, ev) {
  if (!state.events) state.events = [];
  state.events.push({ id: "ev-" + (++state.nextUid), ...ev });
}

function award(state, { gold = 0, hearts = 0, exp = 0, ledgerKey = null, x = null, y = null, text = null, sound = null, fx = null }) {
  state.gold += gold;
  state.hearts += hearts;
  state.exp += exp;
  if (gold > 0) state.totalEarned += gold;
  if (ledgerKey && gold > 0) state.dayLedger[ledgerKey] = (state.dayLedger[ledgerKey] || 0) + gold;
  while (state.exp >= expForLevel(state.level)) {
    state.exp -= expForLevel(state.level);
    state.level += 1;
    addEvent(state, { kind: "level", x: WORLD_W / 2, y: 180, text: `🎉 카페 Lv.${state.level} 달성!`, sound: "level" });
  }
  if (x !== null && y !== null && text) {
    addEvent(state, { kind: gold > 0 ? "gold" : "heart", x, y, text, sound, ...(fx ? { fx } : {}) });
  }
}

function bumpQuest(state, id, n = 1) {
  const q = state.quests?.find((item) => item.id === id);
  if (!q || q.claimed) return;
  q.progress = Math.min(q.goal, q.progress + n);
}

export function unlockZone(state, zoneId) {
  const zone = getZoneDef(zoneId);
  if (!zone || state.unlockedZones.includes(zoneId)) return { ok: false, reason: "already" };
  if (state.gold < zone.cost) return { ok: false, reason: "gold" };
  state.gold -= zone.cost;
  state.unlockedZones.push(zoneId);
  award(state, {
    hearts: 15,
    exp: 60,
    x: zone.rect.x + zone.rect.w / 2,
    y: zone.rect.y + zone.rect.h / 2,
    text: `✨ ${zone.name} 오픈!`,
    sound: "level",
    fx: "unlock",
  });
  bumpQuest(state, "decor", 1);
  return { ok: true, zone };
}

export function canPlaceFurniture(state, itemId, tx, ty) {
  const item = FURNITURE_CATALOG.find((f) => f.id === itemId);
  if (!item) return false;
  if (tx < 2 || ty < 4 || tx + item.w > GRID_COLS - 2 || ty + item.h > GRID_ROWS - 2) return false;
  const px = tx * TILE, py = ty * TILE, pw = item.w * TILE, ph = item.h * TILE;
  const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  if (overlap({ x: px, y: py, w: pw, h: ph }, COUNTER_BOX)) return false;
  for (const seat of getUnlockedSeats(state)) {
    const sbox = { x: seat.deskX - 4, y: seat.deskY - 12, w: 40, h: 48 };
    if (overlap({ x: px, y: py, w: pw, h: ph }, sbox)) return false;
  }
  for (const placed of state.placedFurniture || []) {
    const pdef = FURNITURE_CATALOG.find((f) => f.id === placed.itemId);
    const pbox = { x: placed.tx * TILE, y: placed.ty * TILE, w: (pdef?.w || 1) * TILE, h: (pdef?.h || 1) * TILE };
    if (overlap({ x: px, y: py, w: pw, h: ph }, pbox)) return false;
  }
  return true;
}

export function placeFurniture(state, itemId, tx, ty) {
  const item = FURNITURE_CATALOG.find((f) => f.id === itemId);
  if (!item) return { ok: false, reason: "invalid" };
  if (state.gold < item.cost) return { ok: false, reason: "gold" };
  if (!canPlaceFurniture(state, itemId, tx, ty)) return { ok: false, reason: "blocked" };
  state.gold -= item.cost;
  const entry = { uid: "f-" + (++state.nextUid), itemId, tx, ty };
  state.placedFurniture.push(entry);
  award(state, { hearts: 3, exp: 15, x: tx * TILE + 8, y: ty * TILE, text: `+${item.name} ✨`, sound: "coin" });
  bumpQuest(state, "decor", 1);
  return { ok: true, entry };
}

export function removeFurniture(state, uid) {
  const idx = (state.placedFurniture || []).findIndex((f) => f.uid === uid);
  if (idx < 0) return { ok: false };
  const [removed] = state.placedFurniture.splice(idx, 1);
  const def = FURNITURE_CATALOG.find((f) => f.id === removed.itemId);
  const refund = def ? Math.floor(def.cost * 0.6) : 20;
  state.gold += refund;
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
  state.zonePcTier[zoneId] = tier + 1;
  award(state, { hearts: 8, exp: 35, x: zone.rect.x + zone.rect.w / 2, y: zone.rect.y + 30, text: `🖥️ ${zone.name} Lv.${tier + 1}!`, sound: "level" });
  bumpQuest(state, "decor", 1);
  return { ok: true, tier: tier + 1 };
}

export function unlockOrUpgradeRecipe(state, recipeId) {
  const def = RECIPES.find((r) => r.id === recipeId);
  if (!def) return { ok: false };
  const lv = state.recipes[recipeId] || 0;
  if (lv >= 5) return { ok: false, reason: "max" };
  const cost = recipeUpgradeCost(def, lv);
  if (state.gold < cost) return { ok: false, reason: "gold" };
  state.gold -= cost;
  state.recipes[recipeId] = lv + 1;
  award(state, { hearts: 4, exp: 20, x: COUNTER_BOX.x + 80, y: COUNTER_BOX.y, text: `🍜 ${def.name} Lv.${lv + 1}`, sound: "level" });
  return { ok: true, level: lv + 1 };
}

export function hireOrUpgradeStaff(state, typeId, now = Date.now()) {
  const def = STAFF_TYPES.find((s) => s.id === typeId);
  if (!def) return { ok: false };
  const lv = state.staffHired[typeId] || 0;
  if (lv >= def.maxLv) return { ok: false, reason: "max" };
  const cost = def.baseCost + lv * def.stepCost;
  if (state.gold < cost) return { ok: false, reason: "gold" };
  state.gold -= cost;
  state.staffHired[typeId] = lv + 1;
  if (lv === 0) {
    state.staffEntities.push({
      id: "stf-" + typeId,
      type: typeId,
      x: 432 + (state.staffEntities.length * 24) % 72,
      y: 492,
      dir: "down",
      targetSeatId: null,
      workTimer: 0,
    });
  }
  award(state, { hearts: 10, exp: 35, x: 452, y: 472, text: `🐾 ${def.name} ${lv === 0 ? "채용!" : "Lv." + (lv + 1)}`, sound: "level" });
  return { ok: true, level: lv + 1 };
}

export function resolveSeatAction(state, seatId, { byStaff = false, now = Date.now(), cookQuality = "good" } = {}) {
  const ss = state.seatStates[seatId];
  const seat = getSeatDef(seatId);
  if (!ss || !seat) return { ok: false };

  const peakMult = isPeakTime(state.minutes) ? 1.3 : 1.0;
  let comboMult = 1.0;
  if (!byStaff) {
    state.combo = now <= (state.comboUntil || 0) ? (state.combo || 0) + 1 : 1;
    state.comboUntil = now + 5500;
    if (state.combo >= 2) comboMult = Math.min(1.4, 1 + (state.combo - 1) * 0.1);
  }

  if (ss.need === "order") {
    const rec = RECIPES.find((r) => r.id === ss.recipeId) || RECIPES[0];
    const rLv = state.recipes[rec.id] || 1;
    const vipMult = ss.vip ? 1.6 : 1.0;
    const qDef = byStaff ? COOK_QUALITY.good : (COOK_QUALITY[cookQuality] || COOK_QUALITY.good);
    const gold = Math.max(1, Math.round(recipeSellPrice(rec, rLv) * vipMult * peakMult * comboMult * qDef.mult));
    const hearts = Math.max(0, (ss.vip ? 9 : 4) + qDef.bonusHearts);
    ss.need = null;
    ss.recipeId = null;
    ss.vip = false;
    state.dayLedger.served += 1;
    state.stats.served += 1;
    bumpQuest(state, "serve", 1);
    const comboSuffix = !byStaff && state.combo >= 2 ? ` (🔥${state.combo}콤보!)` : "";
    const qualityPrefix = qDef.id === "perfect" ? "✨PERFECT! " : qDef.id === "miss" ? "💨살짝 탐 " : "";
    const label = `${qualityPrefix}+${gold}G${comboSuffix}`;
    award(state, { gold, hearts, exp: rec.baseExp, ledgerKey: "orders", x: seat.x, y: seat.y - 26, text: label, sound: qDef.sound, fx: "coin" });
    if (!byStaff) {
      state.boss.targetX = seat.x;
      state.boss.targetY = Math.min(WORLD_H - 32, seat.y + 16);
    }
    return { ok: true, kind: "order", gold, quality: qDef.id };
  }

  if (ss.need === "repair") {
    const gold = Math.round(18 * peakMult * comboMult);
    ss.need = null;
    state.dayLedger.repaired += 1;
    state.stats.repaired += 1;
    bumpQuest(state, "repair", 1);
    award(state, { gold, hearts: 4, exp: 18, ledgerKey: "repairClean", x: seat.x, y: seat.y - 26, text: `🔧 수리 +${gold}G`, sound: "clean", fx: "coin" });
    if (!byStaff) {
      state.boss.targetX = seat.x;
      state.boss.targetY = Math.min(WORLD_H - 32, seat.y + 16);
    }
    return { ok: true, kind: "repair", gold };
  }

  if (ss.dirty && !ss.occupantId) {
    const gold = Math.round(12 * comboMult);
    ss.dirty = false;
    state.dayLedger.cleaned += 1;
    state.stats.cleaned += 1;
    bumpQuest(state, "clean", 1);
    award(state, { gold, hearts: 3, exp: 14, ledgerKey: "repairClean", x: seat.x, y: seat.y - 20, text: `🧹 반짝 +${gold}G`, sound: "clean", fx: "clean" });
    if (!byStaff) {
      state.boss.targetX = seat.x;
      state.boss.targetY = Math.min(WORLD_H - 32, seat.y + 14);
    }
    return { ok: true, kind: "clean", gold };
  }
  return { ok: false };
}

export function claimQuest(state, questId) {
  const q = state.quests.find((item) => item.id === questId);
  if (!q || q.claimed || q.progress < q.goal) return { ok: false };
  q.claimed = true;
  award(state, { gold: q.gold, hearts: q.hearts, exp: q.exp, ledgerKey: "bonus", x: 160, y: 120, text: `🎯 미션 완료! +${q.gold}G`, sound: "level" });
  return { ok: true };
}

export function talkToNpc(state, townId) {
  if (!state.friendships[townId]) state.friendships[townId] = { hearts: 1, talkedDay: 0, giftedDay: 0 };
  const f = state.friendships[townId];
  if (f.talkedDay < state.day) {
    f.talkedDay = state.day;
    f.hearts = Math.min(5, f.hearts + 1);
    bumpQuest(state, "talk", 1);
    award(state, { hearts: 4, exp: 14, x: state.boss.x, y: state.boss.y - 24, text: "♥ 친밀도 UP!", sound: "heart", fx: "heart" });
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
  f.giftedDay = state.day;
  f.hearts = Math.min(5, f.hearts + 1);
  bumpQuest(state, "talk", 1);
  award(state, { hearts: 8, exp: 25, x: state.boss.x, y: state.boss.y - 26, text: "🎁 감동! ❤️+8", sound: "level", fx: "heart" });
  return { ok: true, hearts: f.hearts };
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

export function stepSimulation(state, dtSec, now = Date.now()) {
  if (state.speed === 0) return { endOfDay: false };
  const effDt = Math.min(0.25, dtSec) * state.speed;

  // Advance clock (~2.2 sec real = 10 in-game mins at 1x -> 1 day 09:00..24:00 takes ~3.3 min)
  state.minutes += effDt * 4.6;
  if (state.minutes >= 24 * 60) {
    state.minutes = 24 * 60;
    state.speed = 0;
    return { endOfDay: true };
  }

  // Boss walking smoothly toward clicked target
  if (Math.hypot(state.boss.targetX - state.boss.x, state.boss.targetY - state.boss.y) > 2) {
    movePoint(state.boss, state.boss.targetX, state.boss.targetY, 130, Math.min(0.25, dtSec));
  }

  const unlockedSeats = getUnlockedSeats(state);
  const managerLv = state.staffHired?.dog_manager || 0;
  const maxGuests = Math.min(unlockedSeats.length, 3 + state.level + managerLv * 2 + Math.floor(computeDecorScore(state) / 40));

  // Spawn customers at entrance cleanly
  state.spawnCooldown -= effDt;
  if (state.spawnCooldown <= 0 && state.customers.length < maxGuests) {
    const freeSeats = unlockedSeats.filter((s) => {
      const ss = state.seatStates[s.id];
      return !ss || (!ss.occupantId && !ss.dirty);
    });
    if (freeSeats.length > 0) {
      const pick = freeSeats[Math.floor(Math.random() * freeSeats.length)];
      const town = TOWN_CHARACTERS[Math.floor(Math.random() * TOWN_CHARACTERS.length)];
      const uid = "cust-" + (++state.nextUid);
      state.seatStates[pick.id] = { occupantId: uid, need: null, recipeId: null, vip: false, dirty: false, progress: 0 };
      state.customers.push({
        id: uid,
        townId: town.id,
        name: town.name,
        role: town.role,
        avatar: town.avatar,
        lines: town.lines,
        seatId: pick.id,
        state: "entering",
        x: ENTRANCE.x + (Math.random() * 24 - 12),
        y: ENTRANCE.y,
        dir: "up",
        stayDuration: 15 + Math.random() * 11,
        elapsed: 0,
        needChecked: false,
      });
    }
    state.spawnCooldown = Math.max(1.8, (isPeakTime(state.minutes) ? 2.4 : 4.2) - managerLv * 0.45);
  }

  // Step every customer AI cleanly
  for (let i = state.customers.length - 1; i >= 0; i--) {
    const c = state.customers[i];
    const seat = getSeatDef(c.seatId);
    if (!seat) { state.customers.splice(i, 1); continue; }

    if (c.state === "entering") {
      // Walk up central aisle first if crossing halves, then smoothly to chair cushion
      const reached = movePoint(c, seat.x, seat.y, 72, effDt);
      if (reached) {
        c.state = "sitting";
        c.dir = seat.dir;
      }
    } else if (c.state === "sitting") {
      c.elapsed += effDt;
      const ss = state.seatStates[c.seatId];
      if (ss) {
        ss.progress = Math.min(1, c.elapsed / c.stayDuration);
        if (!c.needChecked && c.elapsed > c.stayDuration * 0.36) {
          c.needChecked = true;
          const roll = Math.random();
          if (roll < 0.56) {
            const ownedRecipes = Object.keys(state.recipes).filter((k) => state.recipes[k] > 0);
            ss.need = "order";
            ss.recipeId = ownedRecipes[Math.floor(Math.random() * ownedRecipes.length)] || "cup_ramen";
            ss.vip = isPeakTime(state.minutes) ? Math.random() < 0.34 : Math.random() < 0.16;
            // fx-only event (no text): steam over the snack counter's stove
            addEvent(state, { kind: "fx", fx: "steam", x: STOVE_POINT.x, y: STOVE_POINT.y });
          } else if (roll < 0.72) {
            ss.need = "repair";
            addEvent(state, { kind: "fx", fx: "alert", x: seat.x, y: seat.y - 44 });
          }
        }
      }
      if (c.elapsed >= c.stayDuration) {
        const tier = state.zonePcTier[seat.zoneId] || 1;
        const pcMult = tier === 1 ? 1.0 : tier === 2 ? 1.4 : 2.0;
        const mgrBoost = 1 + managerLv * 0.18;
        const peakMult = isPeakTime(state.minutes) ? 1.3 : 1.0;
        const decorTip = Math.floor(computeDecorScore(state) / 35);
        const baseSeatFee = Math.round((18 * seat.mult * pcMult * mgrBoost * peakMult) + decorTip);
        const ssRef = state.seatStates[c.seatId];
        const neglected = Boolean(ssRef?.need);
        const seatFee = neglected ? Math.round(baseSeatFee * 0.4) : baseSeatFee;
        const heartDelta = neglected ? -3 : (tier >= 2 ? 3 : 2);
        award(state, {
          gold: seatFee,
          hearts: heartDelta,
          exp: 10,
          ledgerKey: "seats",
          x: seat.x,
          y: seat.y - 24,
          text: neglected ? `+${seatFee}G (아쉬움💔)` : `+${seatFee}G`,
          sound: "coin",
        });
        if (ssRef) {
          ssRef.occupantId = null;
          ssRef.need = null;
          ssRef.recipeId = null;
          ssRef.vip = false;
          ssRef.progress = 0;
          ssRef.dirty = Math.random() < 0.65;
        }
        c.state = "leaving";
      }
    } else if (c.state === "leaving") {
      const done = movePoint(c, ENTRANCE.x, ENTRANCE.y + 8, 82, effDt);
      if (done) state.customers.splice(i, 1);
    }
  }

  // Step physically walking Staff Entities
  for (const stf of state.staffEntities || []) {
    const def = STAFF_TYPES.find((s) => s.id === stf.type);
    const lv = state.staffHired[stf.type] || 1;
    const spd = (def?.speed || 62) * (1 + (lv - 1) * 0.25);

    if (stf.type === "dog_manager") {
      if (!stf.patrolTarget) stf.patrolTarget = { x: 400 + (Math.random() * 140 - 70), y: 240 + (Math.random() * 140 - 70) };
      if (movePoint(stf, stf.patrolTarget.x, stf.patrolTarget.y, spd, effDt)) {
        stf.workTimer += effDt;
        if (stf.workTimer >= 2.2) {
          stf.workTimer = 0;
          stf.patrolTarget = { x: 260 + Math.random() * 280, y: 120 + Math.random() * 320 };
        }
      }
      continue;
    }

    if (!stf.targetSeatId) {
      const wantKind = stf.type === "cat_server" ? "order" : stf.type === "tech_squirrel" ? "repair" : "clean";
      const candidates = unlockedSeats.filter((s) => {
        const ss = state.seatStates[s.id];
        if (!ss) return false;
        return wantKind === "clean" ? (ss.dirty && !ss.occupantId) : (ss.need === wantKind);
      });
      if (candidates.length > 0) {
        stf.targetSeatId = candidates[0].id;
      } else {
        movePoint(stf, KITCHEN_ANCHOR.x + (stf.type === "cat_server" ? 0 : -26), KITCHEN_ANCHOR.y, spd * 0.7, effDt);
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
        stf.targetSeatId = null;
      } else if (movePoint(stf, targetSeat.x, targetSeat.y + 12, spd, effDt)) {
        resolveSeatAction(state, stf.targetSeatId, { byStaff: true, now });
        stf.targetSeatId = null;
      }
    }
  }

  return { endOfDay: false };
}

export function computeDaySummary(state) {
  let staffWage = 0;
  for (const s of STAFF_TYPES) {
    const lv = state.staffHired?.[s.id] || 0;
    if (lv > 0) staffWage += s.wage * lv;
  }
  const unlocked = state.unlockedZones || ["starter"];
  let pcTierSum = 0;
  for (const id of unlocked) pcTierSum += state.zonePcTier?.[id] || 1;
  const upkeep = unlocked.length * 45 + pcTierSum * 20;
  const decorBonus = Math.max(15, Math.round(computeDecorScore(state) * 0.5));
  const L = state.dayLedger || {};
  const gross = (L.seats || 0) + (L.orders || 0) + (L.repairClean || 0) + (L.bonus || 0) + decorBonus;
  const net = gross - staffWage - upkeep;
  return {
    day: state.day,
    season: SEASONS[state.seasonIndex % SEASONS.length],
    seats: L.seats || 0,
    orders: L.orders || 0,
    repairClean: L.repairClean || 0,
    bonus: (L.bonus || 0) + decorBonus,
    decorBonus,
    staffWage,
    upkeep,
    net,
    reputation: computeReputation(state),
  };
}

export function completeDay(state) {
  const summary = computeDaySummary(state);
  state.gold = Math.max(0, state.gold + summary.decorBonus - summary.staffWage - summary.upkeep);
  state.totalEarned += summary.decorBonus;
  state.day += 1;
  if ((state.day - 1) % 7 === 0) state.seasonIndex = (state.seasonIndex + 1) % SEASONS.length;
  state.minutes = 9 * 60;
  state.speed = 1;
  state.dayLedger = { seats: 0, orders: 0, repairClean: 0, bonus: 0, staffWage: 0, served: 0, cleaned: 0, repaired: 0 };
  // Rotate 3 daily missions cleanly
  const offset = state.day % QUEST_TEMPLATES.length;
  state.quests = [0, 1, 2].map((i) => ({
    ...QUEST_TEMPLATES[(offset + i) % QUEST_TEMPLATES.length],
    progress: 0,
    claimed: false,
  }));
  return summary;
}
