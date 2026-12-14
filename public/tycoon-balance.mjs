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
  // 초반(알바 들이기 전) 손이 바쁘지 않게: 1~5일째는 주문이 30% 덜 뜬다 (12-13 뮤즈 체감 「일 쌓이면 손 바쁨」 → 사용자 2안)
  // 6~7일째는 중간(0.85)으로 이어서 6일째에 갑자기 바빠지는 턱을 없앤다
  earlyOrderEase: { untilDay: 5, mult: 0.7, rampUntil: 7, rampMult: 0.85 },
  cogsRate: 0.40,
  masterRecipeCogsCut: 0.08,
  regularOrderMult: 1.1,
  vipOrderMult: 1.6,
  tip: { perfect: 4, satThreshold: 85, chance: 0.3, min: 3, max: 8, managerBoostPerLv: 0.2 },

  // ── 손님 흐름 ─────────────────────────────────────────
  // 기본 스폰 간격(실초). v4부터 시간대 배율(tycoon-market.mjs DAY_PARTS.rate)로 나눈다 → 별도 피크 값 없음
  spawn: { offPeak: 8.8, min: 2.2, managerCutPerLv: 0.35 },
  stay: { min: 15, spread: 11, repairTimeScale: 0.38 }, // 실초 (블루스크린 중 경과속도 0.38× -> 수리 제한시간 ~2.6× 여유)
  gameMinPerSec: 4.6,
  regularPickChance: 0.25,

  // ── 만족도 ────────────────────────────────────────────
  sat: {
    start: 70,
    cook: { perfect: 10, good: 5, miss: -10 },
    /** 니즈 방치 시 게임 5분당 감소 (블루스크린은 이동 시간을 감안해 완화 + 작업 지정 시 일시정지) */
    neglectPer5Min: { order: 2, repair: 1.5 },
    decorDiv: 15, decorMax: 10,
    regularBonus: 5,
    lostBelow: 40,
    /** 이 이하로 떨어지면 남은 시간을 포기하고 나감 (이용 시간만 결제, 이탈 집계) */
    walkoutAt: 30, walkoutMinProgress: 0.2,
  },

  // ── 지출 (일일) ───────────────────────────────────────
  rent: { starter: 160, solo: 70, couple: 90, guild: 120, island: 160, vip: 240 },
  // 전기: 좌석당 하루 정액 (12-09: 손님 1명당 사용량 2/3.5/5.5G를 합침 — 시뮬 실측 좌석당 하루 약 6/10/10G. 예전 기본료 4/6/9)
  powerBasePerSeat: [10, 16, 19],
  maintPerSeat: [3, 5, 8],
  wage: { cat_server: 65, bear_cleaner: 50, tech_squirrel: 65, dog_manager: 110 },
  wageLvStep: 0.4,

  // ── 비용(구매) ────────────────────────────────────────
  // 해금 순서 = 계산대·주방에서 가까운 순 (길드 15칸 → 커플 25칸 → 1인 부스 29칸). 1인 부스가 첫 해금이던 때는
  // 직원 없는 초반에 사장님이 가장 먼 구석까지 왕복해야 했다. 순서만 바꾼 시뮬(5시드×40일)에서 해금 날짜·경쟁점 격파일은 같다.
  zoneCost: { starter: 0, guild: 700, couple: 1800, solo: 2400, island: 4000, vip: 6800 },
  hireCost: { cat_server: 300, bear_cleaner: 250, tech_squirrel: 320, dog_manager: 600 },
  hireStepCost: { cat_server: 330, bear_cleaner: 280, tech_squirrel: 360, dog_manager: 480 },
  pcUpgradeBase: [400, 1000],
  // 좌석 증설: 한 번에 2석 + 손님 유입 +spawnPerStep + 동시 손님 상한 +capPerStep.
  // (시뮬 실측: 손님 수는 상한이 아니라 유입 간격이 막는다 — 상한만 올리면 유지비만 늘어 손해였다.
  //  완벽 플레이 60일 · 시드 3개 평균: 16번 다 사면(≈22,000G) 60일째 잔고가 안 산 쪽과 비슷 = 투자금 회수.
  //  1.5%는 회수 못 함(−16,000G), 2.5% 이상은 후반 순이익이 두 배 가까이 돼 「다 사는 날」만 앞당긴다)
  // n번째(0부터) 증설 비용 = unit × (1 + growth × n). 좌석이 늘면 전기 기본료·유지비(좌석당)도 는다.
  // 길드는 원형 테이블이라 증설 없음
  seatExpansion: {
    perStep: 2,
    capPerStep: 1,
    spawnPerStep: 0.02,
    growth: 0.5,
    unit: { starter: 500, solo: 700, couple: 800, island: 1200, vip: 3000 },
  },

  // ── 부채·폐업 (v1.1) ─────────────────────────────────
  debtLimit: -500,
  loan: { amount: 400, perDay: 60, days: 8 },

  // ── 유예 ─────────────────────────────────────────────
  /** 새 매장 n일차 임대료 배율 (index 0 = 1일차) */
  newStoreRentFactor: [0, 0, 0], // 첫 3일 임대료 없음, 4일차부터 전액 (12-09: 40%·80% 단계 삭제)
  /** v2 마이그레이션 후 n번째 정산의 고정비 배율 */
  migrationCostFactor: [0.5, 0.75],

  // ── 특성 슬롯 ─────────────────────────────────────────
  perkSlotsBase: 2,
  perkSlotsMax: 3,

  // ── 출석 (실제 날짜) ──────────────────────────────────
  attendance: { gold: 20, couponEvery: 7 },

  historyDays: 14,

  // ══════════ Phase 2 & C ══════════
  /** 기능 해금 레벨 (초반 템포 개선: 요금제 Lv.2 · 매점 운영 Lv.3 · 알바 관리 Lv.4 · 2층 확장 Lv.5 · 심야 Lv.6) */
  unlockLevel: { pricing: 2, snackOps: 3, staffMgmt: 4, floor2: 5, night: 6 },
  /**
   * 기능 해금 일차 (12-14 개선 계획 ①, docs/tycoon-improve-plan.md). 레벨과 일차를 둘 다 채워야 열린다.
   * 레벨이 빨라서(1일 끝 Lv.4, 3일 끝 Lv.7~9) 위 다섯 개가 1~3일째에 몰려 열리던 것을 첫 주에 하루 하나씩 편다.
   * 2층은 7일째 경쟁점 예고와 겹치지 않게 9일째. missions = 실버 미션, missionsGold = 골드 미션.
   * 한 번 열린 기능(해금 안내 meta.unlockSeen 에 남은 것)은 날짜가 모자라도 다시 잠그지 않는다 (tycoon-unlocks.mjs).
   */
  unlockDay: { pricing: 2, snackOps: 3, staffMgmt: 4, missions: 5, night: 6, missionsGold: 7, floor2: 9 },

  /** 수동 정산 → 키오스크 자동화 */
  autoKioskCost: 450,
  // QA5: 계산 대기 한 번에 최대 −28점(10명이면 −283점)까지 떨어져 완화 → 최대 약 −16점
  manualCheckout: { maxWaitSec: 20, warnSec: 10, satDropPerSec: 1.6, lateFeeMult: 0.75 },

  // ── 소음 ──────────────────────────────────────────────
  noise: {
    emit: { starter: 2, solo: 0, couple: 1, guild: 5, island: 4, vip: 3 },
    // 1인 부스 허용 1 → 2 (12-07): 시끄러운 세 구역에 둘러싸여 파티션 두 겹으로도 못 막던 구조 완화
    tol: { starter: 6, solo: 2, couple: 3, guild: 6, island: 6, vip: 3 },
    falloffPx: 240,
    crowdMin: 3, crowdMult: 1.5, // 길드 3명 이상 = 보이스챗
    satPerHourPerExcess: 4,
    complaintExcess: 1,          // 초과 1 이상을 겪은 손님 = 소음 불만 1건
    absorbCap: 0.8,
    panelRadiusPx: 48, panelEmitCut: 1,
    whiteNoiseTol: 1,
    quietPerkMult: 0.85,
    staffSlowInPartitionZone: 0.92,
    // 소음 불만 손님 요금 배율. 0.72 → 0.6 (+ 파티션 흡수 35→45%): 바쁜 후반 매장에서 파티션 3개 = 순이익 +6.6%·불만 −71%
    // (scripts/sim-balance.mjs noise, 8시드 × 7일 합계. 0.72 일 땐 +2.4%로 설계 목표 +6~10%에 못 미쳤다)
    complaintFeeMult: 0.6,
  },
  /** 소음·기능성 가구 일일 유지비 (P&L exp.maint / exp.power) */
  furnitureUpkeep: { partition: 6, partition2: 6, sound_panel: 10, self_ramen: 6, massage_chair: 5, print_station: 4, blanket_box: 4 },
  /** PC방다운 가구 6종 (가구 21차, 수치 사용자 확정 2026-12-14) */
  pcbangItems: {
    bellOrderCut: 0.85,       // 좌석 호출벨: 3칸 안 주문 대기 만족도 감소 ×0.85 (셀프 키오스크 0.8과 곱하면 0.68)
    printChance: 0.3, printGold: 4,     // 출력용 프린터: 나가는 학생·대학생
    chairStayMult: 1.08,      // 게이밍 의자 세트: 2칸 안 체류 (겹쳐도 1번)
    headsetSat: 4,            // 헤드셋 거치대: 3칸 안 직장인·밤샘 게이머 만족
    nightBoardOwlMult: 1.3, nightBoardFromHour: 22, // 심야 정액 요금판: 22시 이후 밤샘 게이머 가중치 (1개만)
    blanketChance: 0.4, blanketGold: 6, // 담요 대여함: 나가는 밤샘 게이머
  },
  furniturePower: { white_noise: 6, air_purifier: 4, neon_sign: 5 },

  // ── 요금제 ────────────────────────────────────────────
  pricing: {
    multMin: 0.5, multMax: 1.5, multStep: 0.1,
    elasticity: { starter: 1.2, solo: 0.9, couple: 1.0, guild: 0.8, island: 0.8, vip: 0.5 },
    happy: { feeMult: 0.7, spawnMult: 1.8, hearts: 8 },
    tournament: { feeMult: 1.2, noiseMult: 1.5, zones: ["guild", "island"] },
  },
  night: {
    license: 1200, endMinutes: 26 * 60,
    powerMult: 1.3, wageAllowance: 0.2, spawnMult: 1.0,
    passSpawnMult: 1.4, passStayMult: 1.5, passFeeMult: 0.8,
    nightowlMult: 1.2,
  },

  // ── 알바 관리 ─────────────────────────────────────────
  staff: {
    fatiguePerTask: 3, fatigueLv3Mult: 0.67, kindPerkMult: 0.8, staminaTraitMult: 0.7,
    recoverPer10Min: 1, sofaRecoverMult: 2, offShiftRecoverMult: 2, overnightRecover: 50,
    slowAt: 70, slowMult: 0.7, mistakeAt: 90, mistakeChance: 0.1, absentAt: 100,
    fastTraitMult: 1.2, charmTipMult: 1.15,
    shiftWage: { full: 1.0, am: 0.5, pm: 0.6 },
    trainCostBase: 150, trainCostPerLv: 100,
  },

  // ── 매점 운영 ─────────────────────────────────────────
  snack: {
    /** 대량 선구매: 자동 발주 원가 1G어치 재료를 0.7G에 산다 → 실효 원가율 40% × 0.7 = 28% */
    bulkPriceRate: 0.7,
    packs: [50, 100],
    emergencyRate: 0.55,
    trendUp: 1.5, trendDown: 0.6, heatwaveDrink: 2,
    setFollowChance: 0.25, setDiscount: 0.9, setSat: 5, maxSets: 2,
  },

  // ── 돌발 이벤트 (Phase C 고난도 위기 3종 포함) ─────────
  events: {
    fromDay: 4, powerRestDays: 3, decideWindowMin: 46, // 46분 ≈ 실제 10초 (버튼 있는 안내는 최소 8초 유지)
    chance: {
      inspection: 0.08, rude: 0.10, outage: 0.07, booking: 0.12, heatwave: 0.16,
      absent_staff: 0.10, patch_rush: 0.12, blackout: 0.10,
    },
    booking: { bonus: 350, hearts: 15, failHearts: -20, reserveFrom: 18 * 60, at: 19 * 60, sat: 80 },
    rude: { refund: 20, warnFailSat: -15, ignoreSat: -10 },
    outage: { minutes: 60, squirrelMinutes: 30, backupMinutes: 10, apology: 30, satPerHour: 6, backupLineCost: 2000 },
    inspection: { at: 15 * 60, fine: 150, dirtyLimit: 2, cleanHearts: 15 },
    heatwave: { powerMult: 1.4 },
    release: { days: 3, spawnMult: 1.5, bluescreenMult: 1.5 },
    absent_staff: { subCost: 90 },
    patch_rush: { spawnMult: 1.8, bluescreenMult: 2.2, coolCost: 120, coolBluescreenMult: 1.2 },
    blackout: { satPerHour: 14, rewardHearts: 6 },
  },

  // ══════════ v4: 게임·손님층·상권·경쟁점 ══════════
  /** 손님층·게임 배율을 얹어도 기본 상권(주택가) 평균이 v3 와 같도록 맞추는 보정값 */
  market: { stayNorm: 1.0, orderNorm: 0.93 },
  /** 플레이 방식을 바꾸는 특성 (얻는 것과 잃는 것이 함께 있다) */
  // 30일 누적 순이익(시드 5개, scripts/sim-balance.mjs runLong perk) 기준 특성 없음 대비:
  // 라면 맛집 완벽 +13%·절반 −8% · 박리다매 +16%·−2% · 프리미엄 −3%·+9% · e스포츠 +8%·+5%
  // (원래 값은 라면 +29%·박리다매 +24% 로 둘이 지배적이었다)
  builds: {
    ramenhouse: { snack: 1.4, fee: 0.8 },                  // 라면 맛집: 매점 +40%, PC 요금 −20% (조리 실력형)
    premium: { fee: 1.3, spawn: 0.8, noiseSens: 1.4 },     // 프리미엄 라운지: 요금 +30%, 손님 −20%, 소음에 예민 (여유형)
    turnover: { stay: 0.8, spawn: 1.2 },                   // 박리다매: 체류 −20%·유입 +20%, 팁 없음 (바쁜 운영형)
    esports: { hotWeight: 1.5, hotFee: 1.3, otherFee: 0.9 }, // e스포츠 성지: 유행 게임 손님 쏠림·요금 +30%, 그 외 −10%
  },
});

export const SAVE_VERSION = 3;
