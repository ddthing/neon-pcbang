# 길모퉁이 PC방 — 멀티 에이전트 작업 분리 가이드 (Phase 1 마무리 + Phase 2 병렬 개발)

작성일: 2026-12-04  
기준 `main` 커밋: `3641beb` (Round 2 배포본)

이 문서는 **Phase 1(1~4번: 길가·광장 정리, 표정 5~7번, 헤어·드레스룸 3D 미리보기, 3D 아트 6종) 마무리**와 **Phase 2(5~6번: 경영·재미 시스템 고도화)**를 여러 에이전트가 **파일 충돌 없이 병렬로 작업**하고, 마지막에 한 명이 안전하게 통합하도록 나눈 작업 명세서 겸 복붙용 프롬프트 핸드북이다.

---

## 1. 개요 및 현재 기준점

### 1.1 현재 저장소 상태
- `main` (`3641beb`): 운영 배포 상태. 모든 에이전트는 완료·검증·사용자 승인 전까지 **`main`에 직접 커밋·푸시·병합하지 않는다.**
- `feat/art-dressroom-polish` (로컬 생성, 미푸시): Phase 1(1~4번) 코드 구현 완료 상태.
  - 수정 완료 파일: `public/tycoon-wardrobe.mjs`, `public/tycoon-renderer.js`, `public/tycoon-v2.js`, `public/tycoon-v2.css`.
  - 최근 `node --test tests/*.test.mjs` 결과: **273개 중 272개 통과, 1건 실패**.
    - 유일한 실패는 `tests/tycoon-v3-phase3.test.mjs:178`의 `AVATAR_WARDROBE.expressions.length === 5` 단언(표정이 5종→7종으로 늘어남에 따른 예상 실패).
  - 남은 작업: 위 단언 `5 -> 7` 갱신, `tests/tycoon-art-phase1.test.mjs` 추가, `static-preview` 브라우저 E2E QA (`1280×800`, `390×844`), `artifacts/game-progress.md` 갱신 후 `feat/art-dressroom-polish` 푸시.

### 1.2 충돌 제로(Zero-Conflict) 분업 원칙
1. **병렬 워커(A·B·C·D)는 공용 통합 파일을 수정하지 않는다.**
   - 공용 파일(`public/tycoon-engine.mjs`, `public/tycoon-save.mjs`, `public/tycoon-balance.mjs`, `public/tycoon-v2.js`, `public/tycoon-v2.css`)은 Agent B·C·D에서 절대 건드리지 않는다(`public/tycoon-v2.js`, `public/tycoon-v2.css`는 Phase 1 분이 들어 있는 Agent A만 독점).
2. **신규 `public/tycoon-*.mjs` 파일을 만들지 않는다.**
   - 기존 테스트가 `public/tycoon-*.mjs` 전체와 `live-smoke` 목록을 검사하므로, 새 파일 추가 시 공용 테스트/설정 파일 충돌이 생긴다. 대신 각 워커가 독점 소유한 기존 `.mjs` 파일 내부에 순수 함수와 설정 테이블을 `export`로 추가한다.
3. **Agent B·C·D는 자기 도메인의 순수 함수 API + 단위 테스트만 완성한다.**
   - 엔진 틱(`stepDay`), 주문/정산 루프 연결, 세이브 마이그레이션(`tycoon-save.mjs`), UI/차트 렌더링(`tycoon-v2.js`, `tycoon-v2.css`)은 모든 병렬 워커가 끝난 뒤 **Agent E**가 단독으로 연결한다.

---

## 2. 에이전트별 브랜치·파일 소유권 매트릭스

### 1단계: 병렬 작업 (Agent A · B · C · D 동시 실행 가능)

| 에이전트 | 브랜치 (출발점) | 담당 범위 | 독점 수정 가능 파일 (그 외 수정 금지) |
|---|---|---|---|
| **Agent A**<br>아트·드레스룸 마무리 | `feat/art-dressroom-polish`<br>*(기존 로컬 브랜치 이어서 진행)* | • 1번 길가·광장 소품 정리<br>• 2번 표정 5~7번<br>• 3번 인간형 헤어 7종 + 드레스룸 3D 썸네일<br>• 4번 3D 의상 껍질·지붕 4종·이웃 간판·간판 자간·미해금 구역 5종·소품 디테일·포스터/트로피 | `public/tycoon-renderer.js`<br>`public/tycoon-wardrobe.mjs`<br>`public/tycoon-v2.js` *(Phase 1분)*<br>`public/tycoon-v2.css` *(Phase 1분)*<br>`tests/tycoon-v3-phase3.test.mjs`<br>`tests/tycoon-art-phase1.test.mjs`<br>`artifacts/game-progress.md` *(Phase 1 섹션)* |
| **Agent B**<br>가격·통계·정산·마케팅 | `feat/biz-pricing-marketing`<br>*(`main`에서 새 브랜치)* | • **5-1** 메뉴 가격 ±20% 조정 + 손님층별 민감도·이탈 판정<br>• **5-2** 메뉴별 판매량 + 기간별(최근 7일/14일) 추이 집계<br>• **5-3** 일일 목표 생성 및 정산서 목표 대비 대조 + 가격 이탈 집계<br>• **5-4** 능동 마케팅 액션(SNS·쿠폰·전단지) 비용/쿨타임/유입 배율 | `public/tycoon-pricing.mjs`<br>`public/tycoon-snackbar.mjs`<br>`public/tycoon-economy.mjs`<br>`tests/tycoon-biz-pricing-marketing.test.mjs` |
| **Agent C**<br>직원·달력 이벤트·가게 등급 | `feat/biz-staff-events-rank`<br>*(`main`에서 새 브랜치)* | • **5-5** 직원 숙련도(경험치/레벨), 피로도 연동 강화, 피크 시간대 교대(`peak`) 추가<br>• **5-6** 달력 기반 시즌/날씨/방학·대회 이벤트 + 효과 통합<br>• **5-7** 가게 장기 등급(`골목 가게 -> 동네 명소 -> 지역 대표`) 판정 및 보상 | `public/tycoon-staffmgmt.mjs`<br>`public/tycoon-events.mjs`<br>`public/tycoon-achievements.mjs`<br>`tests/tycoon-biz-staff-rank.test.mjs` |
| **Agent D**<br>재미 구조 (미션·목표·변수) | `feat/fun-quests-goals`<br>*(`main`에서 새 브랜치)* | • **6-1** 단기 미션 갈래 확장(시간대별 목표·손님층 특수 주문·유행 메뉴 목표)<br>• **6-2** 구역 해금 직후 다음 중기 목표 자동 체이닝 API<br>• **6-3** 계획을 흔드는 변수 규칙(단골 특별 요청·주간 유행 급변·소음 민원 단계 에스컬레이션) | `public/tycoon-quests.mjs`<br>`public/tycoon-guide.mjs`<br>`public/tycoon-market.mjs`<br>`public/tycoon-noise.mjs`<br>`tests/tycoon-fun-quests-goals.test.mjs` |

### 2단계: 최종 통합 (Agent A·B·C·D 완료 후 1명이 단독 수행)

| 에이전트 | 브랜치 | 담당 범위 | 수정 가능 파일 |
|---|---|---|---|
| **Agent E**<br>엔진·UI 통합 및 E2E | `feat/phase2-integration`<br>*(A -> B -> C -> D 순 머지)* | • A·B·C·D 머지 및 충돌 점검<br>• `tycoon-engine.mjs`: 주문 가격/이탈/판매량, 마케팅 배율, 직원 숙련도·피크 교대, 달력 이벤트, 가게 등급, 단골 요청/유행 급변/소음 에스컬레이션 연결<br>• `tycoon-save.mjs`: 신규 필드 정규화 및 구세이브 호환<br>• `tycoon-v2.js` / `tycoon-v2.css`: 메뉴 가격 UI, 기간 추이 그래프, 정산서 목표·이탈 비교, 마케팅·피크 배치·등급·중기 목표 HUD 구현<br>• 전체 테스트 + 브라우저 E2E QA | `public/tycoon-engine.mjs`<br>`public/tycoon-save.mjs`<br>`public/tycoon-v2.js`<br>`public/tycoon-v2.css`<br>`tests/tycoon-phase2-integration.test.mjs`<br>`artifacts/game-progress.md` |

---

## 3. 공통 제약 조건 (모든 에이전트 필독)

1. **금지 파일 침범 금지**: 위 표의 독점 파일 외에는 수정하지 않는다. `public/tycoon-balance.mjs` 역시 충돌 방지를 위해 Agent B·C·D는 수정하지 않고, 필요한 상수는 자기 모듈 안의 `const` 테이블로 선언한다.
2. **이모지 금지**: `public/tycoon-*.mjs`와 `public/tycoon-*.js`에는 유니코드 이모지(`\p{Extended_Pictographic}`)를 절대 넣지 않는다(`tycoon-v3-phase3.test.mjs`, `tycoon-v4-market.test.mjs`가 자동 차단). 아이콘 키가 필요하면 기존 `pixel-icons.mjs` 키 문자열만 사용한다.
3. **만족도 변경 규칙**: 손님 만족도는 `c.sat`을 직접 더하거나 빼지 말고 반드시 `tycoon-market.mjs`의 `bumpSat(state, c, key, delta)`를 사용한다.
4. **구세이브 안전성**: 새로 추가하는 `state` 필드는 반드시 `ensure*(state)` 또는 방어적 초기화(`state.foo ??= ...`)를 제공해 기존 세이브(`undefined`)에서도 크래시 없이 동작해야 한다.
5. **순환 참조(TDZ) 주의**: `tycoon-engine.mjs`, `tycoon-market.mjs`, `tycoon-economy.mjs`, `tycoon-pricing.mjs`는 서로 import한다. **파일 최상위(top-level) 평가 시점에 상대 모듈의 값이나 함수를 호출하지 않는다.** 반드시 함수 내부에서 읽는다.
6. **디자인 규칙 (`STYLE_GUIDE.md`)**: UI·렌더러 수정 시 뉴트럴 95% + 차콜 `#23211f` 단일 강조, 순흑(`#000000` / `#000`) 금지, `Noto Sans KR` + 포인트 `MabinogiClassic` 준수.
7. **커밋·배포 전 확인**: 작업 완료 전 반드시 `node --test tests/*.test.mjs`가 **100% 통과**해야 하며, `main` 브랜치에는 절대 push/merge 하지 않는다.

---

## 4. 에이전트별 상세 인터페이스 계약 (API & State)

Agent B·C·D가 구현하고 Agent E가 소비할 정확한 심볼과 `state` 키 규칙이다.

### 4.1 Agent B (`tycoon-pricing.mjs`, `tycoon-snackbar.mjs`, `tycoon-economy.mjs`)
- **`public/tycoon-snackbar.mjs`**:
  - `MENU_PRICE_RANGE = { min: 0.8, max: 1.2, step: 0.05 }`
  - `CROWD_PRICE_SENSITIVITY = { student: 1.4, univ: 1.2, owl: 0.9, worker: 0.7 }`
  - `ensureSnackPricing(state)`: `state.snack.priceMult` (`{ [recipeId]: 1 }`) 기본 보장
  - `setMenuPrice(state, recipeId, mult)`: 범위 `[0.8, 1.2]` 클램프(`0.05` 단위) 후 `{ ok, mult }` 반환
  - `menuPriceMult(state, recipeId)`: 현재 메뉴 가격 배율(기본 `1`) 및 `effectiveMenuPrice(state, recipeId, basePrice)`
  - `menuWalkoutChance(state, crowdId, recipeId)`: 가격 배율 `> 1`일 때 손님층 민감도에 비례한 구매 포기·이탈 확률(`[0, 0.45]`) 반환
  - `recordMenuSale(state, recipeId, amount, { bySet = false } = {})`: `state.ledger.menuSales[recipeId] = { qty, rev, bySet }` 누적
- **`public/tycoon-economy.mjs`**:
  - `freshLedger` 확장 필드(구세이브 방어 포함):
    - `menuSales: {}` (`{ [recipeId]: { qty, rev, bySet } }`)
    - `lostBy.price = 0` (`lostBy` 안에 `price` 추가)
    - `targets: null` (당일 목표 스냅샷)
  - `recordPriceWalkout(state, { crowdId, recipeId } = {})`: `ledger.lostBy.price += 1`, `ledger.lost += 1`
  - `periodTrend(state, days = 7)`: `state.econ.history` 최근 `days`일 기반 일별 매출·순이익·손님수·만족도 배열 + 합계/전일 대비 증감 반환
  - `buildDailyTargets(state)`: 당일 개점/정산 기준 목표(`revGoal`, `guestsGoal`, `satGoal`, `snackGoal`) 생성
  - `compareSettlementToTargets(state, preview)`: 목표 대비 실적(`pct`, `achieved`, `delta`)과 `priceLost`("가격 때문에 떠난 손님" 수)를 포함한 정산 대조 요약 반환
- **`public/tycoon-pricing.mjs`**:
  - `MARKETING_ACTIONS`: `sns`(SNS 홍보), `coupon`(할인·서비스 쿠폰), `flyer`(동네 전단지) 정의 (`id`, `name`, `cost`, `durationDays`, `cooldownDays`, `spawnBoost`, `crowdBonus`)
  - `ensureMarketing(state)`: `state.marketing = { active: null, cooldownUntil: {} }` 초기화
  - `launchMarketing(state, actionId)`: 비용 차감(`recordOutsideCash`), 쿨다운·중복 검사 후 활성화
  - `marketingEffects(state)`: 현재 유효 마케팅 배율 및 손님층별 보너스 `{ spawnMult, crowdMult }` 반환
  - 기존 `spawnRateMult(state, ...)` 내부에 `marketingEffects(state).spawnMult` 반영

### 4.2 Agent C (`tycoon-staffmgmt.mjs`, `tycoon-events.mjs`, `tycoon-achievements.mjs`)
- **`public/tycoon-staffmgmt.mjs`**:
  - `SHIFTS.peak`: `{ label: "피크", desc: "12:00-14:00 · 19:00-22:00" }` 추가 및 `onShift(state, typeId)`에서 `(m >= 12*60 && m < 14*60) || (m >= 19*60 && m < 22*60)` 판정, `wageFactor` 반영(기본 대비 `0.75` 배)
  - `PROFICIENCY_LEVELS`: Lv `0..5` 숙련도 단계별 필요 XP 및 보너스(처리 속도, 피로 저항, 팁 보너스)
  - `staffProficiency(state, typeId)`: `{ xp, lv, nextXp, speedMult, fatigueMult, tipBonus }` 반환 (`staffRecord` 기본값 `xp: 0, lv: 0` 보장)
  - `staffWorked(state, typeId, rand)` 확장: 작업 1건마다 `xp += 1` 적립 및 레벨업, `staffSpeedMult`에 숙련도 속도 배율 반영
- **`public/tycoon-events.mjs`**:
  - `CALENDAR_EVENTS`: 달력/계절 기반 캘린더 이벤트 정의(`vacation` 방학 시즌, `esports_season` 대회 시즌, `rainy_day` 비/눈 날씨 등)
  - `calendarEventsForDay(state)`: `(state.day, state.seasonIndex)` 기반 결정적 판정 함수 `{ seasonBonus, weather, active }` 반환
  - `calendarEffects(state)`: 손님 유입, 체류시간, 매점 음료/면류 선호, 전기·고장 보정치 반환 및 기존 `eventEffects(state)`에 통합
- **`public/tycoon-achievements.mjs`**:
  - `SHOP_RANKS`: 장기 가게 등급 테이블
    - `alley`: `골목 가게` (시작 기본)
    - `hotspot`: `동네 명소` (누적 영업일/레벨/해금 구역/평균 만족도/순이익 조건)
    - `landmark`: `지역 대표` (상위 구역 해금/경쟁점 승리 또는 고매출/높은 평판 조건)
  - `evaluateShopRank(state)` / `shopRankSummary(state)`: 현재 등급, 다음 등급까지 남은 조건별 진행도 반환 (`state.meta.shopRank` 갱신)

### 4.3 Agent D (`tycoon-quests.mjs`, `tycoon-guide.mjs`, `tycoon-market.mjs`, `tycoon-noise.mjs`)
- **`public/tycoon-quests.mjs`**:
  - `QUEST_POOL`에 `branch` 메타 추가(`"core" | "time_slot" | "crowd_order" | "trend_menu"`):
    - 시간대별 목표(점심 러시/퇴근 피크 서빙·무이탈)
    - 손님층별 특수 주문 목표(학생 간식 주문, 직장인 아메리카노/오픈월드, 밤샘 게이머 심야 세트 등)
    - 유행 메뉴/인기 게임 목표(주간 유행 게임 손님 또는 오늘 트렌드 메뉴 판매)
  - `rollQuests(level, day, previous)` 확장: 같은 `(level, day)` 입력에 대해 결정적(deterministic)으로 동작하되 **서로 다른 갈래(`branch`)가 섞인 3개**를 반환 (기존 `b_*/s_*/g_*` ID 계약 및 `listQuests`/`judgeCloseQuests` 호환 유지)
- **`public/tycoon-guide.mjs`**:
  - `MID_TERM_MILESTONES` 및 `nextMilestoneGoal(state)`:
    - 구역 해금 직후 또는 첫날 안내 종료(`finished`/`skipped`) 후 비어 있지 않고 **바로 다음 중기 목표**(예: 다음 구역 해금, Lv 도달, PC 업그레이드, 2F 개방, 가게 등급 승급, 경쟁점 방어)를 우선순위대로 1개 반환 (`{ id, title, hint, current, target, progressPct, actionTarget }`)
- **`public/tycoon-market.mjs` & `public/tycoon-noise.mjs`**:
  - `public/tycoon-market.mjs`:
    - `REGULAR_REQUESTS`: 단골 손님 특별 요청(원하는 좌석 구역/메뉴/조용한 환경) 생성 `rollRegularRequest(state, c, rand)` 및 달성/미달 판정 `resolveRegularRequest(state, c, seat, fulfilled)` (만족도는 반드시 `bumpSat` 호출)
    - `triggerSuddenTrendShift(state, rand)`: 주 중간(예: 4일차 이후 1일 지속 돌발 붐) 유행 급변 이벤트 적용 및 일일 정리 `marketOvernight` 연동
    - `SAT_REASONS`에 가격 불만/단골 요청 등 신규 원인 키 추가
  - `public/tycoon-noise.mjs`:
    - `noiseEscalation(state)`: 구역 소음이 임계치를 연속 초과할 때 단계별 경고(`warningLevel: 0|1|2`) 및 민원 전파 대상 계산 헬퍼 (실제 `bumpSat` 적용 가능)

---

## 5. 복붙용 에이전트 지시 프롬프트

각 에이전트 세션을 열 때 아래 해당 블록 전체를 그대로 복사해 전달하면 된다.

### Agent A 프롬프트 (Phase 1 마무리 — `feat/art-dressroom-polish`)

```text
너는 길모퉁이 PC방 타이쿤 프로젝트의 [Agent A: 아트·드레스룸 Phase 1 마무리] 담당자다.

[작업 브랜치]
- 이미 생성된 로컬 브랜치 `feat/art-dressroom-polish` 에서 이어서 작업한다.
- 절대 `main` 브랜치에 push/merge 하지 마라.

[배경 및 현재 상태]
- Phase 1 (1번 길가·광장 소품 정리, 2번 표정 5~7번 교체/추가, 3번 인간형 헤어 7종 + 드레스룸 3D 썸네일 미리보기, 4번 3D 의상 껍질·이웃 건물 지붕 4종·이웃 간판·가게 간판 자간·미해금 구역 5종 차별화·소품 디테일·대형 포스터/트로피) 코드 수정은 `public/tycoon-wardrobe.mjs`, `public/tycoon-renderer.js`, `public/tycoon-v2.js`, `public/tycoon-v2.css`에 이미 반영돼 있다.
- 직전 테스트 결과 273개 중 272개 통과, `tests/tycoon-v3-phase3.test.mjs:178` (`AVATAR_WARDROBE.expressions.length === 5`) 1건만 표정 확장(7종) 때문에 실패 중이다.

[네가 수정할 파일 (독점)]
- `tests/tycoon-v3-phase3.test.mjs`
- `tests/tycoon-art-phase1.test.mjs` (신규 생성)
- `artifacts/game-progress.md`
- 검증 중 발견되는 Phase 1 버그가 있을 때만 `public/tycoon-renderer.js`, `public/tycoon-wardrobe.mjs`, `public/tycoon-v2.js`, `public/tycoon-v2.css` 수정 허용

[하지 말아야 할 일]
- Phase 2 (5번 경영 시스템, 6번 재미 구조)는 절대 손대지 마라.
- `public/tycoon-engine.mjs`, `public/tycoon-save.mjs` 수정 금지.
- `settlement-fix/` 폴더는 스테이징/커밋하지 마라.
- 순흑(`#000`, `#000000`) 및 유니코드 이모지 금지 (`STYLE_GUIDE.md`, `AGENTS.md` 준수).

[할 일]
1. `tests/tycoon-v3-phase3.test.mjs` 178행의 표정 개수 단언을 `5` -> `7`로 수정하고 관련 표정 테스트가 7종(`cute`, `happy`, `cool`, `sleepy`, `wink`, `starry`, `surprised`)을 반영하도록 정리한다.
2. `tests/tycoon-art-phase1.test.mjs`를 작성해 1~4번 구현을 모두 검증한다:
   - Item 1: 도로/펜스 앞 소파·페인트 통·중복 3D 입간판 제거, 키오스크 `hasAutoCheckout` 조건부 노출, 우측 라운지 `island` 조건부 노출
   - Item 2: 표정 7종 정의, `EXPR_MATS`, `drawCuteFace` 내 `wink`/`starry`/`surprised` 렌더링
   - Item 3: 인간형 7종 헤어(`hs === 0..6`) 3D 분기, 드레스룸 `head`/`outfit` 3D 썸네일(`.is-previews`, `getCachedChibiDataUrl`)
   - Item 4: `createOutfitShellGeometry` + `outfitShell`, `SHOP_LOOK` 4종 지붕·이웃 간판(`.tv3-neighbor-sign`), 가게 간판 자간·위치, 5종 공사 구역(`ZONE_CONST_THEME`), 자판기/소파/화분 디테일, 벽면 대형 포스터·트로피·진열장, `staticKey` 키오스크 추적
3. `node --check` 및 `node --test tests/*.test.mjs` 100% 통과 확인.
4. `node scripts/dev/static-preview.mjs "$(pwd)" 8791` 로 데몬을 띄워 `1280x800` 및 `390x844` 뷰포트에서 콘솔 에러 0, 가로 오버플로우 0, 3D 화면·드레스룸(헤어 7종, 표정 7종, 의상 껍질 3D 썸네일) 시각 검증 완료 후 데몬 종료.
5. `artifacts/game-progress.md` 맨 위 인계 메모 갱신 후 `feat/art-dressroom-polish` 브랜치 커밋 및 `git push -u origin feat/art-dressroom-polish`.
```

### Agent B 프롬프트 (Phase 2 경영: 가격·통계·정산·마케팅 — `feat/biz-pricing-marketing`)

```text
너는 길모퉁이 PC방 타이쿤 프로젝트의 [Agent B: 가격·통계·정산·마케팅 도메인] 담당자다.

[브랜치 시작 명령]
git checkout main
git checkout -b feat/biz-pricing-marketing

[독점 수정 파일 (이 외 파일 절대 수정 금지)]
- `public/tycoon-pricing.mjs`
- `public/tycoon-snackbar.mjs`
- `public/tycoon-economy.mjs`
- `tests/tycoon-biz-pricing-marketing.test.mjs` (신규 생성)

[절대 수정 금지 파일]
- `public/tycoon-engine.mjs`, `public/tycoon-save.mjs`, `public/tycoon-v2.js`, `public/tycoon-v2.css`, `public/tycoon-balance.mjs`, `public/tycoon-renderer.js`
- 새로운 `public/tycoon-*.mjs` 파일 생성 금지 (live-smoke 테스트 충돌 방지).
- 통합 연결(엔진/UI/세이브)은 Agent E가 맡으므로, 너는 순수 도메인 API + 단위 테스트만 완성한다.

[구현 요구사항]
1. 메뉴 가격 조정 (±20%) + 손님층별 민감도 + 가격 이탈:
   - `public/tycoon-snackbar.mjs`에 `MENU_PRICE_RANGE = { min: 0.8, max: 1.2, step: 0.05 }`, `CROWD_PRICE_SENSITIVITY` (`student > univ > owl > worker`), `ensureSnackPricing(state)`, `setMenuPrice(state, recipeId, mult)`, `menuPriceMult(state, recipeId)`, `effectiveMenuPrice(state, recipeId, basePrice)`, `menuWalkoutChance(state, crowdId, recipeId)` 구현.
   - `public/tycoon-economy.mjs` `freshLedger()`에 `lostBy.price = 0`, `menuSales = {}`, `targets = null` 추가(구세이브 `undefined` 방어 포함) 및 `recordPriceWalkout(state, meta)` 구현.
2. 메뉴별 판매량 & 기간별 추이 데이터:
   - `public/tycoon-snackbar.mjs`: `recordMenuSale(state, recipeId, amount, opts)` 구현 (`ledger.menuSales[recipeId]` 누적) + `menuSalesSummary(state)` 반환.
   - `public/tycoon-economy.mjs`: `periodTrend(state, days = 7)` 구현 (`state.econ.history` 최근 N일 일별 매출·순이익·손님·만족도 추이 및 전기간 대비 요약).
3. 정산서 목표 대비 결과 대조 + 가격 이탈 보고:
   - `public/tycoon-economy.mjs`: `buildDailyTargets(state)` (당일 매출·손님·만족도·매점 목표)와 `compareSettlementToTargets(state, preview)` (목표 vs 실적, 달성률 %, 가격 때문에 떠난 손님 수 `priceLost` 포함) 구현. `previewBooks`/`applyBooks` 반환 객체에 호환 필드로 함께 노출한다.
4. 능동 마케팅 액션 (SNS 홍보·쿠폰·전단지):
   - `public/tycoon-pricing.mjs`: `MARKETING_ACTIONS` (`sns`, `coupon`, `flyer`), `ensureMarketing(state)`, `launchMarketing(state, actionId)`, `marketingEffects(state)` 구현.
   - 기존 `spawnRateMult`에 `marketingEffects(state).spawnMult`를 반영하되 기존 테스트 수치/하위 호환을 깨지 않도록 비활성 시 `1.0` 반환.

[주의사항 & 검증]
- `AGENTS.md` 준수, 유니코드 이모지 절대 사용 금지, 순환 import 시 top-level에서 타 모듈 함수/상수 접근 금지.
- 기존 `main`의 `node --test tests/*.test.mjs`가 전부 통과하는 상태를 유지하고, `tests/tycoon-biz-pricing-marketing.test.mjs`를 추가해 경계값·구세이브(`undefined`) 호환·이탈/정산 수치를 전부 검증한다.
- 완료 후 커밋하고 `git push -u origin feat/biz-pricing-marketing` 까지만 수행한다 (`main` 푸시 금지).
```

### Agent C 프롬프트 (Phase 2 경영: 직원·달력 이벤트·가게 등급 — `feat/biz-staff-events-rank`)

```text
너는 길모퉁이 PC방 타이쿤 프로젝트의 [Agent C: 직원·달력 이벤트·가게 등급 도메인] 담당자다.

[브랜치 시작 명령]
git checkout main
git checkout -b feat/biz-staff-events-rank

[독점 수정 파일 (이 외 파일 절대 수정 금지)]
- `public/tycoon-staffmgmt.mjs`
- `public/tycoon-events.mjs`
- `public/tycoon-achievements.mjs`
- `tests/tycoon-biz-staff-rank.test.mjs` (신규 생성)

[절대 수정 금지 파일]
- `public/tycoon-engine.mjs`, `public/tycoon-save.mjs`, `public/tycoon-v2.js`, `public/tycoon-v2.css`, `public/tycoon-balance.mjs`, `public/tycoon-renderer.js`
- 새로운 `public/tycoon-*.mjs` 파일 생성 금지.

[구현 요구사항]
1. 직원 깊이 확장 (숙련도·피로도·피크 시간대 배치) — `public/tycoon-staffmgmt.mjs`:
   - `SHIFTS`에 `peak: { label: "피크", desc: "12:00-14:00 · 19:00-22:00" }` 추가. `onShift()`에서 점심(12~14시)·저녁(19~22시) 구간 판정, `wageFactor()`는 피크 교대 시 합리적 배율(예: 0.75) 반환.
   - 직원 숙련도 시스템: `PROFICIENCY_LEVELS`, `staffProficiency(state, typeId)` (`xp`, `lv` 0~5, 속도·피로 저항·팁 보너스 계산) 구현.
   - `staffWorked()` 호출 시 숙련도 `xp` 누적 및 레벨업 처리, `staffSpeedMult()`에 숙련도 속도 가산 반영. 기존 직원 데이터에 `xp`/`lv`가 없는 구세이브도 안전하게 동작.
2. 달력 기반 이벤트 (방학·대회 시즌·날씨) — `public/tycoon-events.mjs`:
   - `CALENDAR_EVENTS` (방학 시즌, 지역 e스포츠 대회 시즌, 비/눈/맑음 날씨 등) 정의.
   - `calendarEventsForDay(state)`와 `calendarEffects(state)` 구현(유입·체류시간·매점 음료/면류 선호·전기/고장 배율 등).
   - 기존 `eventEffects(state)`에 달력/날씨 효과를 자연스럽게 합성하되 기존 돌발 이벤트 테스트 기대치를 깨지 않도록 주의.
3. 가게 장기 등급 시스템 (`골목 가게 -> 동네 명소 -> 지역 대표`) — `public/tycoon-achievements.mjs`:
   - `SHOP_RANKS` 3단계(`alley`, `hotspot`, `landmark`) 조건(해금 구역 수, 영업일, 레벨, 평균 만족도/순이익/경쟁점 성과 등)과 보너스 정의.
   - `evaluateShopRank(state)` 및 UI 요약용 `shopRankSummary(state)` 구현 (`state.meta.shopRank` 안전 초기화 포함).

[주의사항 & 검증]
- `c.sat` 직접 수정 금지 (필요한 만족도 로직이 있다면 `bumpSat` 사용), 유니코드 이모지 절대 금지.
- 기존 `node --test tests/*.test.mjs` 전체 통과 + `tests/tycoon-biz-staff-rank.test.mjs` 추가로 피크 교대 시간 경계, 숙련도 레벨업, 달력/날씨 결정론, 3단계 가게 등급 승급 검증.
- 완료 후 커밋 및 `git push -u origin feat/biz-staff-events-rank` 까지만 수행 (`main` 푸시 금지).
```

### Agent D 프롬프트 (Phase 2 재미 구조: 단기 갈래·중기 연결·변수 — `feat/fun-quests-goals`)

```text
너는 길모퉁이 PC방 타이쿤 프로젝트의 [Agent D: 재미 구조(미션·중기 목표·변수 규칙) 도메인] 담당자다.

[브랜치 시작 명령]
git checkout main
git checkout -b feat/fun-quests-goals

[독점 수정 파일 (이 외 파일 절대 수정 금지)]
- `public/tycoon-quests.mjs`
- `public/tycoon-guide.mjs`
- `public/tycoon-market.mjs`
- `public/tycoon-noise.mjs`
- `tests/tycoon-fun-quests-goals.test.mjs` (신규 생성)

[절대 수정 금지 파일]
- `public/tycoon-engine.mjs`, `public/tycoon-save.mjs`, `public/tycoon-v2.js`, `public/tycoon-v2.css`, `public/tycoon-balance.mjs`, `public/tycoon-renderer.js`
- 새로운 `public/tycoon-*.mjs` 파일 생성 금지.

[구현 요구사항]
1. 단기 목표 갈래 다양화 — `public/tycoon-quests.mjs`:
   - `QUEST_POOL` 항목에 `branch` (`"core" | "time_slot" | "crowd_order" | "trend_menu"`)를 부여하고 다음 갈래 미션을 추가:
     - 시간대별 목표(예: 점심/저녁 피크 집중 서빙·응대)
     - 손님층별 특수 주문 목표(학생/직장인/대학생/밤샘 맞춤 응대)
     - 유행 메뉴·유행 게임 목표
   - `rollQuests(level, day, previous)`는 같은 `(level, day)`에서 항상 같은 결과(결정적)를 반환하면서 가급적 서로 다른 `branch`의 미션 3개가 섞이도록 개선. 기존 `listQuests`/`judgeCloseQuests` 및 기존 테스트(`tycoon-v3-phase3.test.mjs`, `tycoon-v4-market.test.mjs`) 계약 100% 유지.
2. 중기 목표 끊김 방지 — `public/tycoon-guide.mjs`:
   - `MID_TERM_MILESTONES` 및 `nextMilestoneGoal(state)` 구현: 구역을 해금한 직후나 첫날 안내가 끝난 뒤에도 목표가 비지 않도록 다음 중기 목표(예: 다음 구역 해금, PC 등급 달성, 직원 채용/교육, 2층 개방, 가게 등급 목표)를 즉시 계산해 `{ id, title, hint, current, target, progressPct, actionTarget }` 반환.
3. 계획을 흔드는 규칙 (단골 특별 요청·유행 급변·소음 민원 연동) — `public/tycoon-market.mjs`, `public/tycoon-noise.mjs`:
   - `tycoon-market.mjs`: `REGULAR_REQUESTS`, `rollRegularRequest(state, c, rand)`, `resolveRegularRequest(state, c, seat, fulfilled)` 구현, `triggerSuddenTrendShift(state, rand)` (주중 돌발 유행 급변) 및 `marketOvernight` 정리, `SAT_REASONS` 확장. **모든 만족도 변동은 반드시 `bumpSat(state, c, key, delta)`만 사용.**
   - `tycoon-noise.mjs`: 구역 소음 누적 초과 시 경고·민원 파급 단계(`noiseEscalation(state)`) 헬퍼 추가(기존 `applyNoise` 테스트 통과 유지).

[주의사항 & 검증]
- 유니코드 이모지 절대 금지. `c.sat` 직접 수정 금지(`bumpSat` 전용).
- 기존 `node --test tests/*.test.mjs` 전부 통과 + `tests/tycoon-fun-quests-goals.test.mjs` 추가로 미션 갈래 다양성·결정론, 구역 해금 직후 목표 체이닝, 단골 요청/유행 급변/소음 에스컬레이션 검증.
- 완료 후 커밋 및 `git push -u origin feat/fun-quests-goals` 까지만 수행 (`main` 푸시 금지).
```

### Agent E 프롬프트 (2단계 최종 통합 & E2E — `feat/phase2-integration`)

```text
너는 길모퉁이 PC방 타이쿤 프로젝트의 [Agent E: Phase 1+2 최종 통합 및 E2E QA] 담당자다.
Agent A·B·C·D 브랜치가 모두 원격에 푸시되고 테스트 통과가 확인된 뒤에 실행한다.

[브랜치 준비]
git checkout -b feat/phase2-integration main
git merge origin/feat/art-dressroom-polish --no-edit
git merge origin/feat/biz-pricing-marketing --no-edit
git merge origin/feat/biz-staff-events-rank --no-edit
git merge origin/feat/fun-quests-goals --no-edit
(충돌이 없어야 정상이지만, 만약 발생하면 각 도메인 브랜치의 의도를 모두 보존해 해결)

[네가 수정하는 파일]
- `public/tycoon-engine.mjs`
- `public/tycoon-save.mjs`
- `public/tycoon-v2.js`
- `public/tycoon-v2.css`
- `tests/tycoon-phase2-integration.test.mjs` (신규 생성)
- `artifacts/game-progress.md`

[할 일]
1. 엔진 연결 (`public/tycoon-engine.mjs`):
   - 주문 가격 계산 및 `menuWalkoutChance` 가격 이탈 판정(`recordPriceWalkout` + `bumpSat`), `recordMenuSale` 연결
   - `stepDay` / `closeDay`에서 달력·날씨 효과(`calendarEffects`), 직원 피크 교대/숙련도(`staffProficiency`), 단골 요청(`rollRegularRequest`/`resolveRegularRequest`), 유행 급변(`triggerSuddenTrendShift`), 소음 에스컬레이션(`noiseEscalation`), 가게 등급 승급(`evaluateShopRank`) 연결
2. 세이브 호환 (`public/tycoon-save.mjs`):
   - B·C·D가 추가한 상태 필드(`snack.priceMult`, `marketing`, `staffMgmt`의 `xp`/`lv`, `meta.shopRank`, `market`의 돌발 유행/요청 등)가 구세이브 로딩 시 안전하게 정규화·보존되도록 보강.
3. UI·시각화 (`public/tycoon-v2.js`, `public/tycoon-v2.css`):
   - `STYLE_GUIDE.md`(뉴트럴 95% + `#23211f` 단일 강조, `Noto Sans KR` + `MabinogiClassic`, 순흑·이모지 금지) 준수
   - 메뉴 가격 ±20% 슬라이더/버튼, 메뉴별 판매량 & 기간별 추이 SVG/HTML 차트, 마케팅 액션 버튼(SNS·쿠폰·전단지), 직원 피크 교대·숙련도 표시, 달력·날씨 배너, 가게 등급 뱃지, 정산서 목표 대조 & "가격 때문에 떠난 손님" 표시, 구역 해금 직후 중기 목표 배너 구현
4. 통합 테스트 & 브라우저 E2E QA:
   - `tests/tycoon-phase2-integration.test.mjs` 작성 및 `node --test tests/*.test.mjs` 100% 통과 확인
   - `node scripts/dev/static-preview.mjs "$(pwd)" 8791` 로 `1280x800` 및 `390x844` 라이브 E2E QA (콘솔 에러 0, 오버플로우 0, 주요 시트/정산서/차트 확인)
5. `artifacts/game-progress.md` 최신화 후 커밋 & `git push -u origin feat/phase2-integration` (`main` 병합/배포는 사용자 확인 후에만 수행).
```

---

## 6. 머지 순서 및 최종 배포 체크리스트

1. Agent A(`feat/art-dressroom-polish`) 완료 확인 및 푸시 (또는 우선 `main` 배포 검토 가능)
2. Agent B(`feat/biz-pricing-marketing`), Agent C(`feat/biz-staff-events-rank`), Agent D(`feat/fun-quests-goals`) 완료 확인 및 각각 테스트 100% 통과 후 푸시
3. Agent E(`feat/phase2-integration`)에서 A -> B -> C -> D 순 머지 후 엔진·세이브·UI 통합
4. 통합 후 전체 회귀 체크:
   - `node --check public/tycoon-*.js public/tycoon-*.mjs`
   - `node --test tests/*.test.mjs` (0 실패)
   - `static-preview.mjs` 데스크톱(`1280×800`) + 모바일(`390×844`) E2E 검증
5. `artifacts/game-progress.md` 갱신 후 사용자에게 통합 결과 보고 -> 사용자 승인 시 `main` 병합 및 운영 배포
