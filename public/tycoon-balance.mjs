// 타이쿤 v3 밸런스 상수 — 수치 튜닝은 이 파일에서만 한다 (docs/tycoon-v3-design.md 1-3, v1.1 보완표).

export const BALANCE = Object.freeze({
  startGold: 300,

  // ── 수입 ──────────────────────────────────────────────
  /** 구역별 PC 시간당 요금 (G/h). 이용시간 = 체류(실초) × 게임분/초 ÷ 60 */
  zoneHourlyRate: { starter: 10, solo: 14, couple: 13, guild: 12, island: 12, vip: 22 },
  /** PC 티어 1/2/3 요금 배율 */
  pcTierFeeMult: [1.0, 1.25, 1.55],
  /** 티어별 블루스크린 확률 */
  bluescreenChance: [0.16, 0.09, 0.04],
  orderChance: 0.5,
  cogsRate: 0.40,
  masterRecipeCogsCut: 0.08,
  regularOrderMult: 1.1,
  vipOrderMult: 1.6,
  tip: { perfect: 4, satThreshold: 85, chance: 0.3, min: 3, max: 8, managerBoostPerLv: 0.2 },

  // ── 손님 흐름 ─────────────────────────────────────────
  spawn: { offPeak: 5.5, peak: 3.1, min: 2.2, managerCutPerLv: 0.35 },
  stay: { min: 15, spread: 11 }, // 실초
  gameMinPerSec: 4.6,
  regularPickChance: 0.25,

  // ── 만족도 ────────────────────────────────────────────
  sat: {
    start: 70,
    cook: { perfect: 10, good: 5, miss: -10 },
    /** 니즈 방치 시 게임 5분당 감소 */
    neglectPer5Min: { order: 2, repair: 4 },
    decorDiv: 15, decorMax: 10,
    regularBonus: 5,
    lostBelow: 40,
  },

  // ── 지출 (일일) ───────────────────────────────────────
  rent: { starter: 160, solo: 70, couple: 90, guild: 120, island: 160, vip: 240 },
  powerBasePerSeat: [4, 6, 9],
  powerPerSession: [2.0, 3.5, 5.5],
  maintPerSeat: [3, 5, 8],
  wage: { cat_server: 90, bear_cleaner: 70, tech_squirrel: 85, dog_manager: 130 },
  wageLvStep: 0.4,

  // ── 비용(구매) ────────────────────────────────────────
  zoneCost: { starter: 0, solo: 900, couple: 1600, guild: 2600, island: 4200, vip: 7000 },
  hireCost: { cat_server: 300, bear_cleaner: 250, tech_squirrel: 320, dog_manager: 600 },
  hireStepCost: { cat_server: 330, bear_cleaner: 280, tech_squirrel: 360, dog_manager: 480 },
  pcUpgradeBase: [400, 1000],

  // ── 부채·폐업 (v1.1) ─────────────────────────────────
  debtLimit: -500,
  negInterestRate: 0.05,
  loan: { amount: 400, perDay: 60, days: 8 },

  // ── 유예 ─────────────────────────────────────────────
  /** 새 매장 n일차 임대료 배율 (index 0 = 1일차) */
  newStoreRentFactor: [0, 0, 0.5],
  /** v2 마이그레이션 후 n번째 정산의 고정비 배율 */
  migrationCostFactor: [0.5, 0.75],

  // ── 특성 슬롯 ─────────────────────────────────────────
  perkSlotsBase: 2,
  perkSlotsMax: 3,

  // ── 출석 (실제 날짜) ──────────────────────────────────
  attendance: { gold: 20, couponEvery: 7 },

  historyDays: 14,
});

export const SAVE_VERSION = 3;
