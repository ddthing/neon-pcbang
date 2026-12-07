# 길모퉁이 PC방 타이쿤 — 진행 기록

## ▶ 다음 작업자 인계 (최신 · 2026-12-07)

- **축 10 2차: 단골 연재 스토리(10-2) + 계절 시즌(10-4) (12-07, 사용자 「제안대로 진행해」 · 수치 전부 사용자 확정)**: ① 스토리 — 새 모듈 `public/tycoon-stories.mjs`(대본 3편: 코코·지훈·서아, 편당 5장면·선택지 2개·결말 2갈래), 저장 `state.stories`. 동네 가게 + 단골 1명부터, 하루 전 예고, 하루 1장면(주인공이 11시 이후 손님으로 옴 `c.story`, 머리 위 「이야기」 말풍선 → 대화창에서 선택), 못 보면 다음 날 이어짐, 편 사이 7일. 결말 공통 인기도 +300·특별 단골(금테), 머무는 결말은 단골 추첨 가중 1.5배(`storyPickWeight`), 떠나는 결말은 선물 가구(`story_*`, 무료·1개). 엔진 `advanceStory`가 지급·단골 등록·가게 연표 기록. 신규 칭호는 넣지 않음. 손님 도감이 없어 금테는 「기념일 · 방문 예고」 시트의 단골 이야기 책장 + 대화창·이름표 금테로 표시. ② 계절 시즌 — `CALENDAR_EVENTS`에 `theme` 4종(시험 기간 봄·가을 1~3일차 / 장마 여름 1~3일차 / 폭염 여름 4~7일차 / 연말 겨울 4~7일차), `minRankTier: 2`(동네 명소)·`toDayInSeason`·`fx.zoneFee`(구역 요금 배율) 추가. 등급 정보 없는 가상 날짜(장기 평균 계산)에서는 빠지므로 평소 영업을 깎지 않는 순수 보너스. 한정 메뉴 4종(합격 기원 토스트·김치전·수박 화채·연말 파티 플래터), 입구 현수막·소품(`seasonThemeProps`). 예고 배너·시트는 1차 것을 같이 씀(`longForecast`). 테스트 `tests/tycoon-stories-seasons.test.mjs` 9개. 3차(동네 변화·라이벌 아크)는 미착수.

- **축 10 장기 이벤트 1차: 가게 기념일(10-6) + 예고형 방문(10-3) (12-07, 노션 「축 10」 행 스펙 · 사용자 「제안대로 진행해」)**: 규칙은 새 모듈 `public/tycoon-occasions.mjs`(엔진을 import 하지 않고 `occasionCtx(state)` 값을 받음), 저장은 `state.occasions`. ① 기념일 — 개업 30·100·200·365일(3일 전 예고), 누적 손님 1,000·5,000·10,000명(달성 다음 날), 첫 단골 1주년, 전국구 달성 100·365일. 당일 인기도 지급 + 기념 액자(`anniv_*` 가구, 무료·종류별 1개, `limit`) 해금 + 단골 확률 2배 + 기념 세일 선택(요금 −20%·손님 +25%, 하루 한 번). 하루에 하나만 열리고 겹치면 다음 날로. 기존 가게는 지난 기념일 소급 없음, 첫 단골·전국구는 기록 시작일 기준. ② 예고형 방문 — 동네 명소부터 14일마다, 3일 전 예고, 체크리스트 3개(준비 3일 평균 만족도 75%·당일 재고 종류별 5개·꾸미기 점수)로 인기도 100/200/350/600(유튜버 절반·대형 2배)과 방송 뒤 3일 손님 +5/8/12/15%, 3개 다 채우면 방문자가 단골. 벌칙 없음. ③ 화면 — 시간대 필 아래 예고 배너(`#tv2-occasion`), 「기념일 · 방문 예고」 시트(체크리스트·세일 선택·가게 연표), 축하 카드는 전설 칭호 카드 틀 재사용, 효과음 `notice`·`fanfare`(기존 합성음 방식), 기념일 당일 입구 풍선·화환·케이크(`anniversaryProps`, 정적 배치). 엔진 연결: `completeDay`(하루 넘김·인기도 지급, 반환값 `occasions`), 유입 배율·요금·단골 확률, `spawnCustomerAt`(방문자 `c.visitor`). **사용자 확정(12-07 「제안대로 확정」)**: 꾸미기 기준 150/250/400점, 첫 단골 1주년 1,000·전국구 100일 300·365일 1,000 인기도, 기념 액자 데코 +12. 테스트 `tests/tycoon-occasions.test.mjs` 12개, 전체 524/524. **1차 보강(같은 날, 사용자 「안한건 왜 안했어?」)**: 방문자 전용 외형(`lookForVisitor`: 등급별 색 후드 + 고양이 귀 RGB 헤드셋)·이름표(`.tv3-name.is-visitor`, 앉으면 「방송 중」)·자리 뒤 촬영 장비(`visitorRig`: 삼각대 카메라, 중견 이상 링 조명, 대형은 붐 마이크), 상황별 배경음 변주(`BGM_THEMES` party=기념일 당일 / live=방문 당일 영업 중, 마디 경계에서 교체, 기존 배경음 켜기/끄기 설정 그대로). 2·3차(주간 미션 연계·시즌·라이벌 아크 등)는 미착수.

- **성능·접근성·보안 점검 후 1차 수정 (12-07, 사용자 「추천 순서대로」)**: ① 보안 — 랭킹 열(`day`·`total_earned`)을 서버가 실제 흐른 시간으로 자름(`lib/cafe-tycoon.mjs` `clampRankProgress`·`RANK_GUARD`: 45초에 하루, 하루 20,000G, 첫 저장 30일 남짓. 저장 본문은 안 건드림). 칭호는 게임 목록(`lib/tycoon-title-ids.mjs`, 테스트가 `TITLES`+`TITLE_LADDER`와 대조 — **칭호를 추가하면 이 파일에도 넣을 것**)에 있는 것만 랭킹에 표시, 얼리 테스터는 파싱한 값으로 검사, 베타 졸업생은 정식 전환+명단 확인. ② 접근성 — 시트 `role=dialog`·열 때 포커스 이동·Tab 가두기(시트+하단 메뉴)·닫으면 연 버튼으로 복귀, 하단 탭 `aria-pressed`, 작은 버튼 누르는 영역 확대(`::after`). ③ 성능 — 길 건너 손님은 최대 10명만 그림(`RIVAL_PATRON_DRAW_MAX`, Lv.3 삼각형 23.5만 → 20.4만). **장비 일괄 정비 버튼(12-08, 유저 의견)**: 가게 탭 구역 목록 위 한 줄 버튼. 정비할 구역만 모아 합계 표시 → 확인창(구역별 비용·합계·정비 후 잔고) → 한 번에 정비. 골드가 합계보다 적으면 비활성 + 부족액, 정비할 구역이 없으면 비활성 안내. 엔진 `serviceAllPlan`·`serviceAllZonePcs`(합계를 못 내면 하나도 안 함), 테스트 `tests/tycoon-service-all.test.mjs`. staging·main 미배포.

**테스트 서버 검수(12-07)**: 로그인 전 구간(초대·관리자 로그인 양식, 토큰 교차 사용·재사용 거절, 보안 헤더, 비로그인 API 401)은 테스트 서버에서 직접 확인. 게임 화면은 staging 코드를 로컬에 띄워 30·70·110일차 가게로 1~3층·모든 탭·정산서·경쟁점 터치를 확인(오류 0). 찾아서 고친 것: 층이 2개 이상 열린 가게는 좁은 화면(≤412px)에서 층 이동 버튼이 배속 버튼(1×·2×)을 덮음 → 좁은 화면은 층수(`3F`)만 표시(`data-short`), 시계·배속 폭 조정. 이 수정은 staging·main 미배포. 로그인 뒤 서버 구간은 staging 코드(8be0189)를 로컬 워커+로컬 D1로 띄워 확인: 관리자 로그인·초대 코드 발급·입장·저장·재접속 복원, 위조 저장(500일차·1억 → 3일차·6만으로 잘림, 없는 칭호·베타 졸업생 제거), 오락기 30회·대전 방 30회 뒤 429, 기기 연결 코드, 건의함(쿨다운·관리 화면 표시·스크립트 글자 그대로 표시), 알림 토큰 `enc1:` 봉인 저장. 남은 것: 저장의 `level`은 위조 값(Lv.99)이 그대로 들어감(랭킹 동점 정렬·표시용). 로컬 실행 메모: 빌드 결과의 `MAIN_HTML_CSP` 이름 내보내기를 지워야 로컬 workerd가 뜬다(운영은 무관).

④ 보안 2차 — 횟수 제한 주소 키를 IPv6 /64로 묶음(`clientIpKey`), HSTS, 오락기 점수 제출(1분 30회)·대전 방 만들기/들어가기(10분 30회) 제한(`consumeIpRateLimit`, 제한 표 오류 시에는 통과), 기기 연결 코드 전체 실패 상한(15분 200회), 본문 크기 선검사(`readTextCapped`), 워커 예외 시에도 보안 헤더, 양식 토큰을 초대·로그인·관리로 구분, 건의함 알림 토큰 봉인 저장(`enc1:`, 금고 키 없으면 예전처럼 평문), 관리 화면 알림 설명 문구 정정, `role=main`. **안 고친 것과 이유**: 캐릭터 1명 약 3,300 삼각형(모양이 바뀌는 3D 모델 작업이라 제미나이와 협의 필요, 이 환경에선 실기기 프레임을 못 잼) / 오락기 `mode` 허용 목록(게임별 모드 목록 확인 필요) / 화면 읽기 프로그램으로 게임 화면 조작(캔버스 게임의 구조적 한계 — 키보드는 WASD·방향키 이동, Space·E 상호작용이 이미 있음). 테스트 478/478. staging·main 미배포.

- **경쟁 PC방 크기 차등 + 길 건너 동네 풍경 + 클릭 연결 (12-07, 사용자 「크기별로 있어야 / 휑한 들판」)**: ① 건물 폭이 레벨별로 다르다 — `tycoon-rival-art.mjs` `rivalHalfWidth(level)` Lv.1 10.3 → Lv.2 12.5 → Lv.3 14.5 (쇼윈도 2·3·4칸, 차양·바닥 타일·공사장·폐업 셔터도 같이 늘어남). 카운터는 왼쪽 벽, 입구는 오른쪽 벽에 붙어 움직이고 알바·서 있는 손님 자리는 `rivalClerkSpot(lv)`·`rivalVisitorSpots(lv)`. 대지 `STREET.rival`은 Lv.3 기준 x −11.9~3.1로 넓힘. ② 길 건너가 빈 잔디밭이던 것 → `STREET.lots`에 `far*` 주택 4·빌라 2 추가, `farSide()`가 뒷길·쌈지공원(연못·벤치·꽃밭)·주차장·생울타리·가로등·나무를 정적 배치로 채움(프레임 루프 무관). ③ 길 건너 건물을 누르면 경영 탭이 열리고 경쟁점 카드(`.tv2-rival-card`)로 스크롤 + 깜빡임. 테스트 469/469. **2차(사용자 「그래도 너무 쪼마남」)**: 디오라마 전체 `RIVAL_SCALE` 1.2배(손님이 0.84배 미니어처 → 본 매장과 같은 크기) + PC섬을 2·3·3줄로 늘려 좌석 12·24·30석(예전 6·8·10). 실제 크기 Lv.1 12.4×11.9 → Lv.2 15×17.2 → Lv.3 17.4×17.2, 대지 `STREET.rival` x −13.5~4.7 · z 33~50.8, 건물 원점은 `RIVAL_ORIGIN`(도로 쪽 벽 고정, 안쪽으로 깊어짐). 앉은 손님 수는 좌석의 45~65%(행사 +20%p). 길 건너 주택·뒷길은 대지 밖으로 재배치. 테스트 469/469. **staging 미배포(사용자 확인 후).**

- **칭호 24종 조건을 확정안으로 교체 (12-07, 노션 「칭호 사다리 확장 (E-6 보강)」 수치 대조표, 사용자 확정)**: `TITLE_LADDER` 수치·조건 전부 교체(테스트가 24종 목표 수치를 고정). 새 기록 `meta.stats` 5종: `bossCleaned`(사장 직접 청소, `resolveSeatAction` `byStaff` 아님) · `fullHouseDays`(열린 자리가 한 번이라도 전부 찬 날, `ledger.fullHouse`) · `safeDays`(손님 10명 이상 + 고장 0건 + 정전·회선 장애 없는 날, `ledger.breakdowns`) · `blackoutFixed`(`restoreBlackout`) · `rudeSolved`(진상 환불·퇴장·타이르기 성공). 라면 장인 = `meta.menuMastery` 최댓값. 존버·불사조 = `econ.lowestGold ≤ −400`(또는 H-02). 시즌 입상자 = 상위 10%: 서버 `listSeasonAwards`가 시즌 참가 수 `total`을 같이 주고 `grantSeasonAwards`가 `meta.seasonTop`에 기록(10위 밖이어도 상위 10%면 인정). 베타 졸업생 = 조건형 아님: 정식 전환 때 `cafe_tycoon_meta`에 `launched_at`을 넣으면 load 응답 `betaGraduate` → `grantBetaGraduate`. 전설 축하 카드: 정산서·공지에 가려 있으면 버려지던 것을 대기열(`pendingLegendTitles`)로. **확인 필요**: ① 동네 명물 「단골 30명」은 주민이 14명뿐이라 지금은 달성 불가 ② 풀하우스 「만석 5일」은 45일 시뮬에서 0~2일(일반 등급인데 희귀보다 어려움) ③ 「우위 N승」은 점유율 60% 이상인 날(`leadDays`)로 해석 ④ 무사고 7일은 누적(연속 아님) ⑤ 야행성 사장은 「유지」라 그대로 둠 ⑥ 기존 기록은 새 기록 5종이 0부터 시작(청소 횟수 등 이전 불가).

- **명소 구간 난이도 재조정 (12-07, 뮤즈 재검수 「명소가 동네 가게보다 돈이 느리게 쌓임」 → 사용자 목표 450~500G/일)**: 원인 = 임대료 ×1.5가 완벽 플레이 시뮬로만 맞춰져 있었음. 보통 플레이(새 시뮬 `long-mid`: 75% 대응·5초 반응·알바 고용)로 돌리면 명소 영업 이익 167G/일, 8시드 중 5곳 폐업. 고정비는 손이 느릴수록 아프다. 수정: `SCALING.rentMult` [1,1,1.1,1.3,1.5], `feeMult` [1,1,1.15,1.18,1.22](등급값을 요금으로 돌려줌), 노후 속도 `perSession` [0,0,0.5,0.65,0.8], 고장 최대 배율 1.8→1.5, 회선 장애·정전은 한 번 겪으면 3일 쉼(`BALANCE.events.powerRestDays`, `eventsMeta.lastPowerDay`). 결과(8시드 50일, 홍보 캠페인 지출 제외): 보통 명소 448G/일·폐업 0, 완벽 명소 1,442G/일(동네 가게 구간 1,282G). 지역 대표·전국구 수치는 같은 비율로 내렸지만 시뮬이 그 등급까지 못 가서 미검증. **만석이 안 되는 이유**: 하루 손님 35~55명 대 좌석 25~31석이라 수용 상한이 아니라 손님 수가 모자람(상한에 닿은 적 없음). 채우려면 유입을 올려야 하고 그만큼 돈이 빨라져서 손대지 않음 → 사용자 결정 필요. 시뮬 순이익에는 홍보 캠페인(1,800~2,400G)이 섞이니 비교할 땐 빼고 볼 것.
- **3층 팬 라운지·벽 장식 배치 (12-07, 제미나이 `feat/f3-lounge-wall-props` bdecff1 체리픽)**: `F3_LOUNGE`(렌더러) 왼쪽 벽을 따라 선수 사인 벽(y352)·응원 간식 매대(y400)·굿즈 판매대(y470), 앞쪽 하이라이트 TV+빈백(104,506). 벽 장식: 뒷벽 깃발 줄 2개(팀 창단하면 우리 팀 색)·대회 포스터 2장·스폰서 현수막(팀 색), 왼쪽 벽 네온 띠·포스터. 3층 채우기 A·B·C·D 모두 끝.
- **후반 빠듯함 완화 (12-07, 사용자 「후반 빠듯한 것도 검토해 줘」)**: 원인(runLong mid 3시드 80일): ① 경쟁점 2호(고사양형)의 평판이 매일 +0.02씩 끝까지 올라 보통 플레이는 점유율 50% 안팎에서 못 이김 → 손님 −17%가 30일 넘게 이어지고, 6일마다 홍보 캠페인 1,800G를 써도 못 뒤집음. ② 임대료가 등급 ×1.3/×1.5 + 좌석 증설로 전국구 1,260G/일(명소 594). 그래서 보통 플레이 명소 894 → 지역 대표 628 → 전국구 437G/일, 3곳 중 1곳 폐업. 수정: `SCALING.rentMult` [1,1,1.1,1.3,1.5] → [1,1,1.1,1.2,1.3], `rivalMult` [..1.08,1.12] → [..1.03,1.05], `RIVAL.repGrowsWhenBehindOnly`(경쟁점 평판은 우리 점유율이 60% 이상일 때만 오름). 결과: 보통 930 · 940 · 1,210G/일, 폐업 0 / 완벽 1,500 · 2,630 · 3,210G/일(후반에 남는 돈은 3층·e스포츠 팀이 소진처). 홍보 캠페인 효과(+22%) 상향은 효과가 작아 안 함.
- **3층 밸런스: 평소엔 돈이 나가고 대회 날 크게 버는 층 (12-07, 사용자 「장기전이니 어떻게 해야 해?」→ 추천안 확정)**: 측정해 보니 상금 포함 3층+팀이 주 +4,000G로 돈이 쌓이기만 함 → 장기전 소진처로 재조정. `F3_ECON`(tycoon-rank-floor.mjs): 평일 아레나 연습석 요금 ×0.35, 대회 선수석 ×0.3(옛 ×1.3), 관객 응원 간식 시간당 0.5G(경기 중 2G, `inc.snack`), 경기 중 우리 팀 굿즈 시간당 0.25 + 리그 단계×2.5 + 우승 배너×0.25(최대 4) G/관객(`inc.other`). 아레나 기본 유지비 700→450, 관람석 증설 유지비 30→110(다 지으면 그대로, 처음 지었을 때 함정 방지). e스포츠 상금 400/900/1,800 → 150/550/1,400. 시뮬(전부 증설, 8주): 평일 −145~−220G/일, 대회 날 아마추어 1,210 / 세미프로 1,870 / 프로 2,840~3,800G, 주간 아마추어 +260~350 / 세미프로 +760 / 프로 +1,560~2,460, 팀 없음 +930, 처음 지은 직후(증설 전) −380. 경영 탭 3층 카드에 「어제 간식·굿즈」 칩. 참고: 전국구 전체 순이익(runLong, 3층 포함·팀 없음) 보통 플레이 61G/일, 완벽 1,995G/일 — 보통 플레이 후반이 빠듯함(별도 검토 거리).
- **3층 팬 라운지 소품 4종 + 프로층 벽 장식 4종 3D 모델 (12-07, 제미나이 `feat/f3-lounge-wall-props` → 클로드 인계)**:
  - `origin/staging`(`bf459b9`) 분기. `public/tycoon-rank-art.mjs`의 `RANK_FLOOR_PROPS`·`drawRankFloorProp(b, id, cx, cz, ry, opts)`에 8종 추가(`floor3Static` 본 씬·엔진·렌더러 코드 미수정, `opts.y` 오프셋 지원).
  - **A. 팬 라운지 바닥 소품 4종** (`STYLE_GUIDE` NDS 매트 파스텔 · `ry=0` 정면 `+Z`): ① `fan_snack_bar` (`w:3.0, d:1.4, h:2.25`, 권장 `ry:0` — 치킨 박스·에이드 디스펜서·컵 3잔·스트라이프 차양) ② `merch_stall` (`w:2.5, d:1.3, h:2.15`, 권장 `ry:0` — 응원봉 4종·머플러 3종·포토카드 6종) ③ `signature_wall` (`w:3.0, d:0.3, h:2.35`, 권장 `ry:0` 뒷벽 또는 `Math.PI/2` 왼쪽 벽 밀착 `cx≈-24.85` — 사인 액자 5종·하트/별 스티커·펜 선반) ④ `highlight_tv` (`w:3.5, d:2.6, h:2.3`, 권장 `ry:0` — 16:9 하이라이트 TV 스탠드 + 앞 빈백 2개·러그)
  - **B. 프로층 벽 장식 4종** (내장 높이 `y≈1.44~2.64`, 벽 부착면 `-Z`, 뒷벽 `ry:0` · `cz≈SZ(BACK_WALL_Y)+0.15` / 왼쪽 벽 `ry:Math.PI/2` · `cx≈-25.0+0.15`): ⑤ `pennant_string` (`w:4.8, d:0.24, h:2.6`, `{ length, colors, night, y }`) ⑥ `tourney_poster` (`w:1.24, d:0.22, h:2.64`, `{ variant: 0|1|2, night, y }`) ⑦ `sponsor_banner` (`w:4.2, d:0.22, h:2.6`, `{ width, color, night, y }`) ⑧ `neon_strip` (`w:4.4, d:0.16, h:2.58`, 낮 매트·밤 발광 `{ length, color, subColor, night, y }`)
  - 검증: `tests/tycoon-rank-art.test.mjs` 단위/규격 테스트 추가, `node --check public/tycoon-rank-art.mjs` 및 `node --test tests/*.test.mjs` **505/505 통과**(`fail 0`, `skipped 0`, `cancelled 0`), 헤드리스 Chrome WebGL(`createRankFloorPropPreview` 및 simulated 3F 벽 배경) 24장면 실사 검수 완료(콘솔/페이지 에러 0건).
- **3층 채우기 1차 (12-07, 사용자 「3층 다 꾸민게 저거야?」→「다 해 줘」)**: ① 아레나 오른쪽 = 이번 시즌 리그 상대 팀(`opponentTeamColor`: 시즌·리그마다 다른 색, 우리 색 제외) — 리그 단계만큼의 키보드·게이밍 의자와 깃발. ② 바닥 안내 카펫 `F3_RUNNERS`(`f3Runners`): 계단(240,452) → 가운데 복도 y312 → 스튜디오 입구(176) / 아레나 관람석 통로(560), 지은 구역 쪽만. ③ 왼쪽 아래 팬 라운지 소품 4종·프로층 벽 장식은 새 3D 모델이라 노션 제미나이 행 「3층 팬 라운지 소품 + 프로층 벽 장식 3D 모델」로 맡김 → 돌아오면 클로드가 배치.
- **나머지 화면도 줄글 → 칩·그림 (12-07, 사용자 「다른 화면도 같은 방식으로」)**: `tycoon-v2.js`만(엔진·수치 그대로). 브리핑: 요일·D-n 행사 문장 → 「화요일 [학원 휴강일] 학생 ▲20% 직장인 ▼10%」 칩 줄(`fxChips`·`labeledRow`, 설명은 마우스 올리면), 손님 흐름 설명은 ⓘ. 가게 등급: 혜택·압박·다음 보상 → 초록/빨강 칩. 경쟁점: 상태 아이콘 줄, 점유율 막대에 기준선(60%), 우위 6칸 칸채움, 「지금」 칩, 규칙 문단은 ⓘ. 마케팅·요금 줄: 이름 + 칩. 구역 카드: 설명 괄호 속 시간당·임대료 → 아이콘 칩, 「Lv.1 → Lv.2 요금 ×·고장 %·전기↑」 칩. 메뉴: 조리 방식·PERFECT·실패 칩. 알바: 일급·2번째 +50%·3번째 +100% 칩(강아지 매니저는 효과 칩). 헬퍼 `statChip`·`splitDescStats`·`staffFactsHTML`. 가구·업적 설명(꾸밈 글)은 그대로.
- **e스포츠 팀 장비 3종(Lv.1~3)·팀 깃발 3D 모델 (12-07, 제미나이 `feat/esports-team-gear` → 클로드 인계)**:
  - `origin/staging`(`82771dd`) 분기. `public/tycoon-rank-art.mjs`에 `STYLE_GUIDE` NDS 매트 파스텔 기준으로 `TEAM_GEAR_CATALOG`·`TEAM_GEAR_BY_ID`·`drawTeamGear(b, gearId, level, cx, cz, ry, { color, night, y, pick })`·`drawTeamBanner(b, cx, cz, ry, { color, banners, night, y, pick })` 추가(`tycoon-esports.mjs` 미import, `color`는 `TEAM_COLORS`의 `{ body, sub, trim }` 인자 수신, 엔진·본 씬 미수정).
  - 장비 3종(Lv.1~3 단계별 파츠·발광·장식 증가): `keyboard`(컴팩트 매트·텐키리스 → 손목받침·충전독·RGB 바 → 골드 베젤·코일 케이블·매크로패드·후광 독), `headset`(원형 받침·기본 헤드셋 → RGB 링 받침·발광 이어컵·마이크 → 유리 라이트블레이드·듀얼 링·별 크라운·윙 핀), `chair`(5발 레이싱 체어 → 4D 팔걸이·목/허리 쿠션·퀼팅 → 골드 베이스·발광 엣지·챔피언십 별 문장). `drawTeamBanner`는 `banners` 개수(0~10)만큼 1~2줄 황금 별·술 장식.
  - 아레나 좌측 우리 팀 배치 가이드: 책상 위(`keyboard`·`headset`)는 `y: 0.98, ry: -Math.PI / 2`, 의자(`chair`)는 `y: 0.22, ry: Math.PI / 2`, 깃발 배너는 `y: 0.22`(무대 위) 또는 `y: 0`(바닥).
  - `public/tycoon-renderer.js`에는 `createTeamGearPreview(canvas)`만 추가. `tests/tycoon-rank-art.test.mjs` 포함 `node --test tests/*.test.mjs` **501/501 통과**, 헤드리스 Chrome `createTeamGearPreview` 20장면 실사 검수(콘솔 에러 0건).
  - **배치 완료(클로드 12-07)**: 렌더러 `arenaTeamKit` — 창단한 팀이면 아레나 왼쪽 5석마다 산 단계의 키보드(책상 cx−3.32)·헤드셋(자리 사이)·게이밍 의자(cx−4.55, 모델 의자 위), 무대 뒤 왼쪽에 팀 깃발(우승 배너 수만큼 별). 팀 색·장비 단계·배너가 바뀌면 3층 정적 레이어를 다시 그림(`f3Key`). 대회 중 선수는 그 의자에 앉음. 제미나이 c17c4c6 체리픽.
- **e스포츠 팀 유니폼·장비 + 명소 PC 경고 (12-07, 사용자 「팀 옷이든 장비가 따로 있어야」·「추천안대로」)**: ① 유니폼: `TEAM_COLORS` 6색(창단 때 고르고 언제든 무료로 바꿈, `setTeamColor`), 렌더러 `lookForPlayer(code, color, pattern)` = 손님 외형 + 팀 색 후드·헤드셋·우승 무늬(`teamPattern`: 배너마다 무늬). 직원 탭 선수 얼굴과, 대회 중(`isMatchLive`) 아레나 앞 5석(우리 팀, 선수 5명일 때)에 씀. ② 장비: 키보드·마우스 / 헤드셋 / 게이밍 의자 각 Lv.0~3(800·1,800·3,500G), 단계마다 팀 전력 +1(`gearPower`, 최대 +9). ③ 명소 이상인데 PC Lv.1 구역이 있으면 브리핑 맨 위 경고(`lowPcWarning`): 최근 3일 PC 요금을 구역 몫으로 나눠 「Lv.2로 올리면 하루 약 +N G」, 3일 연속 적자면 「3일째 적자예요!」. 수치는 안 바꿈. 3D 장비 소품·팀 깃발은 제미나이 행.
- **e스포츠 상주 팀 1단계: 육성 + NPC 리그 (12-07, 노션 「e스포츠 축 (컨텐츠 확장 축 9)」, 사용자 선택: 지역 대표부터 · 핵심만)**: 새 모듈 `public/tycoon-esports.mjs` (`state.esports`). 창단 1,500G(3층과 같은 지역 대표부터), 선수 5명. 영입 3경로: 단골 숨은 재능(마감 때 25%, 3일 안, 300G, 잠재력 높음) · 스카우트(1,200/1,800/2,600G, 바로 강함) · 유스(250G, 약하지만 가장 빨리 큼). 매일 마감(`closeShop` → `closeEsportsDay`, 하루 한 번) 훈련: (잠재력−실력)×5%×출신 배율, 스튜디오 있으면 ×1.3. 연봉 8+실력×0.4 G/일 → 정산 인건비(`computeFixedCosts` wage). 7일마다 리그 경기(`isLeagueDay`, 아레나 없어도), 3판 2선승, 승률 = 로지스틱((전력−상대)/6), 상대 40/57/74±8, 상금 400/900/1,800G(`inc.other`, 아레나 홈 ×1.25·스튜디오 중계 ×1.1). 4경기 시즌: 3승 승격 · 1승 이하 강등 · 프로 3승 이상 우승 배너(1층 손님 +3%씩 최대 +12%), 이긴 다음 날 손님 +5%(`esportsSpawnMult`). 직원 탭 안 「e스포츠 팀」 화면(사용자 「한 탭에 너무 많아」 → 경영 탭에서 옮김. 12-07 「줄글 말고 시각화」: 팀 엠블럼·리그 계단·시즌 승패 점·D-day와 우리 vs 상대 전력 막대·승률·아이콘 칩·영입 타일(실력·성장 막대)·장비 단계 점·PC 경고 카드(Lv.1→Lv.2·+N G/일·바로가기). 선수는 알바처럼 얼굴 흉상 + 실력·잠재력 막대, 창단·방출 두 번 누르기·숨은 재능·영입). 시뮬(데이터만): 16주에 세미프로~프로 오르내림, 연봉 약 170~200G/일. 다음 차수: 이적·은퇴 뒤 코치·해설, 유저 배틀(정식), 스토브리그.
- **3층 소품 배치 (12-07, 제미나이 `feat/f3-floor-props` a1fadcc 병합)**: 아레나 관람석을 제미나이 `drawArenaStands({ openRows, night })`로 교체(옛 `arenaStands` 삭제, 좌표 1:1이라 관객 착석 그대로). 소품 `drawRankFloorProp`: 트로피 벽(344,58 뒷벽, 원래 자판기 자리 → 자판기는 오른쪽 벽 772,420), 포토존(344,340), 굿즈 진열대(344,430), 스튜디오를 지으면 앞에 2단 팬석(96,318, ry=π). 자리는 `F3_PROPS`.
- **명소 돈 속도 재조정 2차 + 강제 정전 쉼 (12-07, 뮤즈 재검수 「명소 +196G/일, 24일차 정전 → 27일차 재발」)**: ① 정전: 매일 뽑기는 3일 쉼을 지키고 있었음(24일차 정전 → 25~27일 2,000번 중 0번). 검수용 강제 발동(`triggerCrisisEvent`)이 `eventsMeta.lastPowerDay`를 안 남겨서 쉼이 시작되지 않았음 → 강제 정전·회선 장애도 기록. ② 돈 속도: 보통 플레이(`runLong` mid, 8시드 50일, 명소 날만, 영업 이익) PC를 올리면 384G/일, PC Lv.1 그대로면 156G/일(뮤즈 가게와 비슷, 차이는 거의 PC 요금 691 vs 1,312). `SCALING.feeMult` [1,1,1.15,1.18,1.22] → [1,1,1.25,1.28,1.32]. 결과: 보통 483G/일·폐업 0, 완벽 1,467G/일, PC Lv.1 고정은 183G/일·8곳 중 2곳 명소에서 폐업(사양 안내는 이미 있음, 안전망은 사용자 결정). 시뮬 옵션 `pcCap` 추가.
- **3층 프로층 전용 소품 3D 모델 + 아레나 증설형 관람석 모듈 (12-07, 제미나이 `feat/f3-floor-props` → 클로드 인계)**:
  - `public/tycoon-rank-art.mjs`에 `STYLE_GUIDE` NDS 매트 파스텔·기존 `RANK_PALETTE` 기준으로 `RANK_FLOOR_PROPS`, `RANK_FLOOR_PROP_BY_ID`, `drawRankFloorProp(b, id, cx, cz, ry, opts)` 및 `drawArenaStandTier`·`drawArenaStands` 추가(`THREE` 직접 참조·엔진·본 씬 배치 미수정).
  - 소품 5종(기본 `ry = 0`은 정면 `+Z`, 아레나 방향 `-Z` 배치는 `ry = Math.PI`): ① `bleachers`(폭 6×2.8, 2단 단독 관람 벤치·중앙 계단·팀 깃발) ② `arena_stands`(18.8×10.0, 1~4단 32석 증설 모듈) ③ `merch_display`(3.4×1.5, 유리 장·로즈/스카이 저지 2벌·봉제인형 3종) ④ `trophy_wall`(4.4×1.0, 뒷벽 2단 선반·트로피 7종) ⑤ `photo_zone`(4.4×2.2, 아치 배경판·후광 링·소프트박스 조명 2개).
  - 아레나 증설 교체용 `drawArenaStands(b, { openRows, night })`는 `tycoon-rank-floor.mjs`의 `ARENA_STANDS` 좌·우 중심(`4.5`, `15.5`)·단별 Z(`4.0, 6.5, 9.0, 11.5`)·착석 높이(`rowH + 0.45`)와 1:1 호환되어 `floor3Static`의 `arenaStands`를 1줄로 대체 가능.
  - `public/tycoon-renderer.js`에는 `createRankFloorPropPreview(canvas)`만 추가. `tests/tycoon-rank-art.test.mjs` 7개 포함 전체 `node --test tests/*.test.mjs` **481/481 통과**, 헤드리스 Chrome SwiftShader WebGL(`createRankFloorPropPreview`) 낮/밤/회전 14장면 실사 확인(콘솔 에러 0건).
  - 남은 일(클로드): `floor3Static` 끝 소품 자리에 `drawRankFloorProp` 배치(필요 시 `arenaStands` → `drawArenaStands` 교체) 및 `staging` 배포 후 뮤즈 검수.
- **3층 증설: 방송 부스·관람석 (12-07, 사용자 「가는 길 말고 스트리머 손님을 더 받고 관객 의자도 늘려」, 커밋 808e958, staging 배포)**: 안내 러그(`F3_RUG_PATH`)와 아레나 앞 소파는 뺐다. 스튜디오는 부스 자리 8곳(기본 4, +2부스 ×2, 2,000G·유지 +80G), 아레나는 앞마당 관람석 4단 32석(기본 8, +8석 ×3, 1,500G·유지 +30G). 관객은 `f3.crowd`로 시간당 3G 입장료를 낸다(대회 저녁 90%, 대회 날 35%, 평일 저녁 30%). 증설은 준비 시간에만, 두 번 눌러 확정(`confirmRankExpand`, 3층 배지와 배치 탭 카드 버튼). 회수는 부스 약 15일, 관람석 약 27일. 시뮬(5시드 90일) 마지막 20일 순이익 2,033 → 2,140, 폐업 0. 제미나이 「관람석 단」 모델이 오면 `arenaStands`를 바꾸면 된다.
- **3층 프로층 디자인 보강 (12-07, 사용자 「3층 디자인 아까 그게 다임?」 → 「둘 다 해 줘」)**: 렌더러만(상태는 읽기만). 지은 구역에 낮은 칸막이(좌·우·앞, 뒤는 제미나이 모델 뒷벽) + 앞 가운데 입구 아치(`zoneFence`). (안내 러그는 12-07 증설 때 제거.) 3층 벽은 별빛 벽지 고정, 바닥은 회보라 `F3_FLOOR`(따뜻한 조명 때문에 옅은 회색은 분홍으로 보여서 주기색을 진하게). 움직임(`f3Motion`, 매 프레임): 방송 중이면 ON AIR 간판 0.6초 깜빡, 방송 없으면 꺼진 회색, 대회 중(`isMatchLive`: 대회 날 17~23시)에는 전광판을 가로지르는 빛줄기 + 관람객 7명(아레나 앞 소파 4명 앉음·러그 위 3명 콩콩 응원). 새 소품 모델(관람석 단·굿즈 진열대·트로피 벽·포토존)은 노션 새 행으로 제미나이에게 넘김 → 받으면 `floor3Static` 끝 소품 자리에 배치.

- **3층 프로층: 상위 구역 2종 기능 (12-07, 사용자 「상위 구역 2종 기능 붙여 줘」)**: 제미나이 모델(`tycoon-rank-art.mjs` `RANK_ZONE_PROPOSALS`·`drawRankZoneModel`·`drawRankZoneConstruction`)에 규칙을 붙임. 1층 6구역은 꽉 차 있어서 계단으로 올라가는 **3층**(`state.floors[3]`, 새 모듈 `public/tycoon-rank-floor.mjs`). 지역 대표=스트리머 스튜디오(4석·3,200G·시간당 21G·유지 320G/일, 방송 중이면 1층 손님 +6%), 전국구=e스포츠 아레나(10석·6,500G·시간당 24G·유지 700G/일, 평일은 5석만, 7일마다 대회 날 17~23시 10석 만석·요금 ×1.3·1층 손님 +12%). 요금은 PC 매출(`ledger.inc.pc`), 유지비는 정산 관리비. 등급이 내려가면 쉼(유지비도 없음). 공사는 준비 시간에 두 번 눌러야(`confirmRankZoneBuild`). 층 버튼은 1→2→3 순환(`availableFloors`·`nextFloor`), 1층 계단은 2층이 닫혀 있으면 3층으로. 3층 손님은 의자에 앉아 있음(`addCharacter` `opts.y`). 시뮬(`runLong` 새 옵션 `rankZones`·`rankAt`, 5시드 90일, 40일 지역 대표·60일 전국구 강제): 마지막 20일 순이익 664 → 약 1,100G, 폐업 0, 회수 스튜디오 약 22일·아레나 약 27일. 실제 시뮬은 단골 조건 때문에 지역 대표에 못 오름(기존과 같음).

- **칭호 24종 조건을 확정안으로 교체 (12-07, 노션 「칭호 사다리 확장 (E-6 보강)」 수치 대조표, 사용자 확정)**: `TITLE_LADDER` 수치·조건 전부 교체(테스트가 24종 목표 수치를 고정). 새 기록 `meta.stats` 5종: `bossCleaned`(사장 직접 청소, `resolveSeatAction` `byStaff` 아님) · `fullHouseDays`(열린 자리가 한 번이라도 전부 찬 날, `ledger.fullHouse`) · `safeDays`(손님 10명 이상 + 고장 0건 + 정전·회선 장애 없는 날, `ledger.breakdowns`) · `blackoutFixed`(`restoreBlackout`) · `rudeSolved`(진상 환불·퇴장·타이르기 성공). 라면 장인 = `meta.menuMastery` 최댓값. 존버·불사조 = `econ.lowestGold ≤ −400`(또는 H-02). 시즌 입상자 = 상위 10%: 서버 `listSeasonAwards`가 시즌 참가 수 `total`을 같이 주고 `grantSeasonAwards`가 `meta.seasonTop`에 기록(10위 밖이어도 상위 10%면 인정). 베타 졸업생 = 조건형 아님: 정식 전환 때 `cafe_tycoon_meta`에 `launched_at`을 넣으면 load 응답 `betaGraduate` → `grantBetaGraduate`. 전설 축하 카드: 정산서·공지에 가려 있으면 버려지던 것을 대기열(`pendingLegendTitles`)로. **사용자 결정(12-07)**: ① 동네 명물 = 주민 14명 모두 단골(30명은 주민이 14명뿐이라 불가, 테스트가 `TOWN_CHARACTERS.length`와 같게 고정) ② 풀하우스 = 만석 하루(5일은 45일 시뮬에서 0~2일이라 희귀보다 어려웠음) ③ 「우위 N승」 = 점유율 60% 이상인 날(`leadDays`) 그대로 ④ 무사고 7일 = 누적 그대로 ⑤ 야행성 사장은 「유지」라 그대로 ⑥ 새 기록 5종은 0부터 시작(청소 횟수 등 이전 불가).

- **명소 구간 난이도 재조정 (12-07, 뮤즈 재검수 「명소가 동네 가게보다 돈이 느리게 쌓임」 → 사용자 목표 450~500G/일)**: 원인 = 임대료 ×1.5가 완벽 플레이 시뮬로만 맞춰져 있었음. 보통 플레이(새 시뮬 `long-mid`: 75% 대응·5초 반응·알바 고용)로 돌리면 명소 영업 이익 167G/일, 8시드 중 5곳 폐업. 고정비는 손이 느릴수록 아프다. 수정: `SCALING.rentMult` [1,1,1.1,1.3,1.5], `feeMult` [1,1,1.15,1.18,1.22](등급값을 요금으로 돌려줌), 노후 속도 `perSession` [0,0,0.5,0.65,0.8], 고장 최대 배율 1.8→1.5, 회선 장애·정전은 한 번 겪으면 3일 쉼(`BALANCE.events.powerRestDays`, `eventsMeta.lastPowerDay`). 결과(8시드 50일, 홍보 캠페인 지출 제외): 보통 명소 448G/일·폐업 0, 완벽 명소 1,442G/일(동네 가게 구간 1,282G). 지역 대표·전국구 수치는 같은 비율로 내렸지만 시뮬이 그 등급까지 못 가서 미검증. **만석이 안 되는 이유**: 하루 손님 35~55명 대 좌석 25~31석이라 수용 상한이 아니라 손님 수가 모자람(상한에 닿은 적 없음). 채우려면 유입을 올려야 하고 그만큼 돈이 빨라져서 손대지 않음 → 사용자 결정 필요. 시뮬 순이익에는 홍보 캠페인(1,800~2,400G)이 섞이니 비교할 땐 빼고 볼 것.

- **경쟁 PC방 크기 차등 + 길 건너 동네 풍경 + 클릭 연결 (12-07, 사용자 「크기별로 있어야 / 휑한 들판」)**: ① 건물 폭이 레벨별로 다르다 — `tycoon-rival-art.mjs` `rivalHalfWidth(level)` Lv.1 10.3 → Lv.2 12.5 → Lv.3 14.5 (쇼윈도 2·3·4칸, 차양·바닥 타일·공사장·폐업 셔터도 같이 늘어남). 카운터는 왼쪽 벽, 입구는 오른쪽 벽에 붙어 움직이고 알바·서 있는 손님 자리는 `rivalClerkSpot(lv)`·`rivalVisitorSpots(lv)`. 대지 `STREET.rival`은 Lv.3 기준 x −11.9~3.1로 넓힘. ② 길 건너가 빈 잔디밭이던 것 → `STREET.lots`에 `far*` 주택 4·빌라 2 추가, `farSide()`가 뒷길·쌈지공원(연못·벤치·꽃밭)·주차장·생울타리·가로등·나무를 정적 배치로 채움(프레임 루프 무관). ③ 길 건너 건물을 누르면 경영 탭이 열리고 경쟁점 카드(`.tv2-rival-card`)로 스크롤 + 깜빡임. 테스트 469/469. **2차(사용자 「그래도 너무 쪼마남」)**: 디오라마 전체 `RIVAL_SCALE` 1.2배(손님이 0.84배 미니어처 → 본 매장과 같은 크기) + PC섬을 2·3·3줄로 늘려 좌석 12·24·30석(예전 6·8·10). 실제 크기 Lv.1 12.4×11.9 → Lv.2 15×17.2 → Lv.3 17.4×17.2, 대지 `STREET.rival` x −13.5~4.7 · z 33~50.8, 건물 원점은 `RIVAL_ORIGIN`(도로 쪽 벽 고정, 안쪽으로 깊어짐). 앉은 손님 수는 좌석의 45~65%(행사 +20%p). 길 건너 주택·뒷길은 대지 밖으로 재배치. 테스트 469/469. **staging 미배포(사용자 확인 후).**

- **길건너 경쟁점(번개 PC존 등) 3D 컷어웨이 디오라마 에셋 제작 (`feat/rival-pcbang-3d-art`, 제미나이 → 클로드 인계)**:
  - 새 모듈 `public/tycoon-rival-art.mjs` (NDS Soft Low-Poly Plushie 매트 셰이더 톤, 순수 데이터 + `Batch.add()` 헬퍼 · `THREE` 직접 참조 금지):
    - `open` 상태: `-Z` 정면 유리 쇼윈도·출입문·줄무늬 차양 + `-X` 포스터·벽시계·무드바 + `+Z/+X` 낮은 컷어웨이 유리 난간으로 내부가 훤히 보이는 인형집 디오라마. 왼쪽 L자 카운터(POS·라면·음료)+투명 유리 음료 냉장고, 중앙 2열 PC섬(Lv.1 6석 / Lv.2 8석 / Lv.3+ 10석, 고사양/3티어 듀얼 모니터·RGB 본체·게이밍 의자), 우측 대기 벤치/키오스크, 옥상 양면 입체 조형 간판(번개/제로핑 링/황금 별 왕관 + 티어 별 배지), 성격 3종(`budget`·`tech`·`showman`)·프로모(`pricewar`·`opening`·`event`·`tourney`)·사고(`mishap` 먹구름·경고 콘) 연출 포함.
    - `announced`(철골·안전 가림막·안전 콘·천 덮인 책상·설계도·미니 크레인)·`closed`(셔터·먼지 천·이사 박스·임대 현수막) 포함, 모든 파츠가 `STREET.rival` 경계 내부에 정렬.
  - `public/tycoon-renderer.js` 읽기 전용 훅: `drawRivalBuildingModel` 연결, `RIVAL_PICK = { kind: "rival" }` 건물/캐릭터 전체 피킹 적용, `rivalLife`(영업 중 착석 손님 3~10명·카운터 직원·입구 방문객 / 공사 중 곰돌이 인부, 프레임당 할당 0), `rivalKey`에 `style`·`promo` 반영, HTML 배지 `.tv3-label.is-rival` 위치 상향, `createRivalPreview(canvas)` 내보내기 추가.
  - 테스트·검증: `tests/tycoon-rival-art.test.mjs` 추가 및 `smoke-live-game.mjs`·`tycoon-v3-phase3.test.mjs` 등록. `node --test tests/*.test.mjs` 459/461 통과(실패 2건은 기존 Windows `URL.pathname` 선행 `/` 경로 문제인 `tycoon-beta-reset.test.mjs:300`·`tycoon-qa5c.test.mjs:64`; `node --check` 개별 통과). 헤드리스 크롬(`static-preview.mjs`) 실사로 Lv.1 낮/밤+가격전쟁/Lv.3+대회/공사/폐업 5장면, `createRivalPreview`, `hitTest` 3지점(`center`·`counter`·`sign` → `{ kind: "rival" }`), 콘솔 에러 0건 확인.
  - 남은 일(클로드): `tycoon-v2.js`에서 `hit?.kind === "rival"` 클릭 시 경쟁점 상세 팝업/시트 바로 열기(`openSheet("stats")` 자동 스크롤 또는 전용 상세 모달 + 선택 사항 `createRivalPreview` 연결), 테스트 서버(`staging`) 반영 후 뮤즈 재검수.

- **시트 반응형 정리 (12-07, 사용자 「알바 창 깨짐」)**: 원인 = `.tv2-item-card`가 단일 grid 열이라 긴 줄(시간표·버튼)이 열 폭을 밀어 카드 밖으로 넘침 → `grid-template-columns: minmax(0, 1fr)`. 알바 카드는 한 칸 360px 미만이면 1열. 등급 사다리 배지 줄바꿈·취소선 제거. 꾸미기 이름 2줄 허용, 토스트 줄바꿈(폰에서 화면 밖으로 나가던 것), 배치·경영 고정 탭 위로 글 비침 막음. 검사기 `scripts/dev/sheet-overflow-audit.cjs`: 360~1600px 7가지 폭 × 모든 탭에서 넘침 0건.

- **등급 손님 보너스 상향 (12-07, 사용자 「자리 차게」 → 「돈 너무 빨리 쌓이면 안 됨」)**: 원인 = 손님 유입이 좌석 수와 무관해 구역을 늘릴수록 빈자리가 늘었음. `SHOP_RANKS` `spawnMult` 1.08/1.2/1.35/1.5 + 새 `capBonus` 2/5/9/14(`maxGuests`). 돈이 몰리지 않게 `SCALING.rentMult` [1,1,1.5,1.8,2.1], 명소 `rivalMult` 1.04→1.0(3호점 시험 통과용). 시뮬(full, 5시드, 50~70일): 하루 순이익 평균 269 → 약 650G, 폐업 0. 임대료 ×1.65 이상이면 승급 직후 폐업 나옴(×1.9는 5시드 중 2곳 폐업). 만석 손님은 `ledger.fullTurned` → 정산 진단 「자리를 늘릴 때예요」.

- **등급 보너스 표시 + 말투 다듬기 (12-07)**: 뮤즈 스케일링 부분 2건. 요금제 줄 시간당 요금에 등급 요금 배율을 넣고 「(등급 +5%)」 표시. 브리핑 칩에 「가게 등급 덕에 손님 +N%」, 「옆 가게에 뺏긴 손님 −N%」. 수치는 그대로(이미 적용돼 있었고 화면에만 없었음). 게임 문구 30여 곳에서 대시(—)·화살표(→)·딱딱한 말(고려해 보세요, 니즈, 병목, 소급, 레거시)을 말하듯 바꿈.

- **칭호 사다리 확장 (12-07, 노션 「칭호 사다리 확장」)**: `tycoon-achievements.mjs` `TITLE_LADDER` 24종 (7계열: 돈·일·손님·경쟁·생존·패턴·시즌). 일반=며칠·희귀=몇 주·전설=시즌 단위. 칭호만 주고 특성·골드 없음. 판정은 `evaluateAchievements` 끝에서 `evaluateTitleLadder`(retro 는 조용히). 하루 기록 5종(`bestDayGuests·leadDays·noLossDays·nightDays·blackoutWins`)은 `completeDay`. 전설만 금테 축하 카드(`showLegendTitle`). 드레스룸 칭호 칸에 조건·진행도(숨은 전설 2종은 「잠김」·조건 비공개). 수치는 원본 문서(로컬 E-6 보강)를 못 봐서 임의로 정함 → 사용자 확인 필요. 기존 칭호는 그대로 둠(길모퉁이 재벌·라면 마스터 등).

**▶ 12-07 클로드: 드레스룸 「꾸미기 파츠」 탭을 「모자」·「악세사리」로 통합 (사용자 요청)**
- 머리 파츠 → 모자 탭, 얼굴·목·등·몸·귀·꼬리 파츠 → 악세사리 탭 뒤쪽(안 산 건 가격 표시). 저장은 그대로(`state.meta.cosmeticParts`).
- 같은 자리는 하나만(`tycoon-cosmetic-shop.mjs` `ACCESSORY_PART_SLOT`·`wardrobeWithoutConflict`·`clearPartsInSlot`): 머리 파츠를 끼면 모자, 얼굴·목·등·몸 파츠를 끼면 같은 자리 악세사리를 벗기고, 반대로 모자·악세사리를 고르면 같은 자리 파츠를 뺀다. 「해제」는 그 탭의 파츠까지. 랜덤 코디도 같은 규칙. 통합 전엔 마녀모자+꿀단지 모자가 겹쳐 그려졌다(화면 확인).
- 모자·악세사리 목록도 아이콘 대신 그것 하나만 걸친 3D 썸네일(얼굴 악세사리는 상반신, 등 악세사리는 뒷모습). 탭 첫 열기 약 1초(이후 캐시).
- 썸네일 구도(`thumbFraming`): 얼굴 = 상반신, 목·몸·손 = 몸통 확대(렌더러 `createChibiPreview` framing "body" 추가, `BODY_FRAME`), 나머지 = 전신. 피크닉 가방은 렌더러가 등에 그리므로 자리를 "back"으로.
- 3D 모델이 없던 악세사리 추가(`tycoon-renderer.js`, 사용자 승인 「클로드가 만들기」): 7 마이크(오른손) · 8 뱀파이어 망토(등·옆자락) + 호박 바구니(왼손) · 9 텀블러(왼손) · 11 볼 홍조 + 반짝이 별 · 5 등 바구니 가방 + 가슴 카메라. 4 나비넥타이는 사장님 기본 리본보다 크게·의상 포인트 색, 3 목도리는 벽돌빛 니트(분홍 위에서 안 보이던 것). 손 소품은 빗자루·쟁반을 들면 생략. 제미나이 품질 검수 권장.
- 썸네일 등 파츠·악세사리도 몸통 확대.
- 남은 점: 통합 전에 둘 다 끼워 저장한 테스트 서버 세이브는 매장 화면에서 겹칠 수 있음(드레스룸에서 아무거나 다시 고르면 정리됨).

**▶ 12-07 클로드: 화면 설명문 줄이기 적용 (사용자 「진행」)**
- `docs/ui-text-diet.md` 29개 + 목록 밖 6곳. 긴 설명은 한 줄 + ⓘ(`infoNote`), 해금 전 기능은 자물쇠 + Lv, 매점 트렌드는 ▲·▼ 태그, 추이 범례는 색 점, 캠페인 안내문 삭제(버튼 상태로 충분). 개업 화면 문단 1줄·동네 설명 삭제(`app/cafe.html`).
- 뮤즈 재검수 필요: 처음 하는 사람이 줄어든 문장으로 이해되는지.

**▶ 12-07 클로드: 개업 화면 기기 연결 버튼 문구 정리 (사용자 요청)**
- `app/cafe.html`: 「다른 기기에서 하던 가게가 있어요」 → 「(선택) 내 다른 폰·PC에서 하던 가게 불러오기」, 펼친 안내는 한 줄. 파츠 탭 안내문 2개 → 「눌러서 미리 입어 보기」 한 줄 + 「다른 종족 전용 +N」 태그. 게임 전체 설명문 줄이기는 목록(`docs/ui-text-diet.md`) 확인 후 진행. 초대코드 공유 시 기기 연결 강제·얼리 테스터 오지급 없음을 코드로 확인(변경 없음).

**▶ 12-07 클로드: 건의함 알림에 미리보기 + 누르면 해당 건의로 이동 (사용자 요청)**
- `lib/cafe-feedback.mjs`: ntfy·텔레그램 알림 본문 = `[분류] 내용 앞 40자…` + 도착 안내(`feedbackPreviewText`). 가게 이름·초대 ID·기기 정보는 계속 제외. ntfy `Click` 헤더(텔레그램은 본문 링크)로 `/admin?fbStatus=all#fb-<id>`(`feedbackAdminLink`, https만). 테스트 알림은 그대로.
- `lib/invite-gate.ts`: 건의 카드에 `id="fb-<id>"`와 `:target` 강조, 안내 문구 갱신. 최근 60건 밖의 건의는 목록 맨 위로 열린다.

**▶ 12-07 클로드: 꾸미기 파츠 미리보기 안 보임 수정 (사용자 피드백)**
- 원인: 파츠 목록 썸네일이 「머리」·「등」 글자뿐이고, 목록을 내려 파츠를 누르면 큰 3D 미리보기는 화면 위로 스크롤돼 있어 안 보였다. 등·꼬리 파츠는 정면이라 큰 미리보기에서도 거의 안 보였다.
- 수정(`tycoon-v2.js`): 파츠 썸네일을 그 파츠 하나만 입힌 3D 모습으로(의상 탭과 같은 `getCachedChibiDataUrl`, `cosmeticParts` 옵션·캐시 키 추가). 등·꼬리 파츠는 썸네일·큰 미리보기 모두 뒷모습.

**▶ 12-07 제미나이: `[PC방] 건의함 — DB 저장 + ntfy 알림` 검수 수정 반영 및 테스트 서버 재배포 (브랜치 `feat/feedback-box` → `staging`, 뮤즈 재검수 대기)**
- D1 마이그레이션 `drizzle/0018_feedback_box.sql`: `cafe_feedback`, `cafe_feedback_rate_limits`, `cafe_feedback_config` 3개 표 추가 (`cafe_early_testers` 등 기존 테이블 무변경).
- 도배 방지·쿨다운(`lib/cafe-feedback.mjs`, `app/api/feedback/route.ts`, `public/tycoon-feedback.mjs`): 초대ID당 **60초 연속 전송 쿨다운**(1회) + 10분 최대 5회 + IP당 10분 10회, 429 응답 시 `Retry-After` 헤더와 남은 초(`약 N초 뒤`) 안내 반환.
- 설정·게시판 UI(`public/tycoon-v2.js`, `public/tycoon-v2.css`): 3D HUD 무변경, **설정 상단 `건의함` 전용 구역 카드** + **게시판 하단**(`buildFeedbackEntryCard`) 양쪽 모두 배치해 첫 화면에서 바로 진입 가능.
- 알림 진단·우회(`lib/invite-gate.ts`, `lib/cafe-feedback.mjs`): `/admin` `ntfy 도착 알림 설정`에서 **모바일 앱 `+` 구독용 토픽 이름 복사**와 **전체 구독 주소 복사**를 분리 표기, 발송 실패 시 최근 HTTP 응답 코드·`42908`(Cloudflare Workers 공유 IP의 `ntfy.sh` 일일 250건 소진) 원인 진단 배너 표시, 개인 https ntfy 서버+토큰 및 도착 전용 텔레그램 봇 보조 알림 설정(SSRF 차단·비밀값 비노출·전 POST CSRF 검증) 추가.
- 검증: `node --check`, `npm run build`, `node --test tests/*.test.mjs` **450/450** 통과, Headless Chrome 데스크톱/모바일 설정·건의함·`/admin` 스크린샷 재확인 완료.

**▶ 12-07 클로드: 뮤즈 재검수 반영 (말풍선 토스트·등급 만족도·파츠 안내)**
- 알바 처리 중 말풍선 토스트: 로컬에선 마우스·아이폰 터치 모두 6/6 정상. 테스트 서버 무반응은 옛 JS 캐시가 원인으로 판단 — 게임 코드 주소에 버전이 없고 `max-age=600 + stale-while-revalidate=86400`이라 배포 직후 옛 파일이 쓰였다. `worker/index.ts`에서 `.js/.mjs/.css`는 `private, no-cache`(매번 확인, 안 바뀌면 304)로 변경. 이미지·폰트·three 벤더는 그대로.
- 가게 등급 평점 기준 완화(`tycoon-achievements.mjs`): 동네 65→60 · 명소 70→66 · 지역 대표 80→72 · 전국구 85→76. 시뮬 7일 평균 만족도가 완벽 플레이 76~78%, 절반 플레이 60~65%라 지역 대표(80%)는 완벽 플레이도 못 닿고, 절반 플레이는 동네 가게까지 20~40일 걸렸다. 바꾼 뒤 절반 플레이 동네 가게 10일쯤·명소 40일쯤, 완벽 플레이는 평점이 아니라 구역·경쟁점 조건이 관문. `runLong` 행에 `sat7` 열 추가.
- 꾸미기 파츠 탭: 다른 동물 전용 파츠 수 안내 한 줄(`hiddenSpeciesPartCount`). 10개 = 공용 8 + 지금 종족 전용 2는 설계대로.
- 참고: 절반 플레이 시드 11은 80일 안에 폐업(기존 66일 → 59일). 기준 완화 전에도 있던 현상이라 다음 밸런스 과제로 남김.

**▶ 12-07 클로드: 장기 유저 스케일링 (컨텐츠 확장 축 1 보강, 사용자 승인) — 상위 구역 2종은 사용자 지시로 미룸**
- 새 모듈 `public/tycoon-scaling.mjs` (`SCALING` 표 한 곳에서 조절). 압박은 「동네 명소」(2단계)부터 — 동네 가게는 4일차쯤 올라 초반을 누르지 않게.
- 단계별(명소/지역 대표/전국구): 입장 만족도 −2/−3/−5(원인 「높아진 기대치」) · 요금 +5/8/12% · 임대료 ×1.08/1.15/1.25 · 경쟁점 매력 ×1.04/1.08/1.12. 손님 증가는 기존 등급 유입 보너스.
- 시설 노후화: 손님 퇴장마다 구역 `state.pcWear` 증가(120이면 최대) → 고장 확률 최대 ×1.5(12-07 완화). 구역 카드 「장비 정비 (NG)」(좌석수 × PC 등급별 단가 × 노후도)로 0, PC 업그레이드도 0. 노후 20% 미만이면 손님 만족 +2(「새로 정비한 장비」). 정비비는 장부 「장비 정비」. 벌금형 소진 없음.
- 화면: 경영 탭 등급 카드 「등급 압박: …」 줄, 혜택에 요금 +%. 저장: `pcWear` 정리(`tycoon-save.mjs`).
- 80일 시뮬(시드 7·9·11): 완벽 플레이 경쟁점 3/3/3곳 승리(기존 3/2/2), 절반 플레이 기존과 동일(80일 안에 명소 미도달). 지역 대표 이상은 80일 안에 도달하지 않아 수치 검증은 테스트 서버 플레이로.
- 소음 시뮬(`runNoiseScenario`)은 비교 변수 고정을 위해 노후도를 매 스텝 0으로. `runLong`은 노후 50%(완벽)/80%(절반)에서 정비.

**▶ 12-07 클로드: 꾸미기 파츠 판매·장착 연결 + 소음 길목 안내 (제미나이 866f437 병합)**
- 새 모듈 `public/tycoon-cosmetic-shop.mjs`: 산 파츠 = `meta.unlocks.cosmetics`(업적 코스메틱과 같은 목록), 장착 = `meta.cosmeticParts`(부위당 1개). `buyCosmeticPart`(골드 차감·장부 「꾸미기 파츠」·바로 장착), `equip/unequipCosmeticPart`, `partsForSpecies`(공용 + 지금 종족 전용, 여우 = `tiger`). 사장님 기록이라 새 매장에도 유지, 저장·불러오기 확인.
- 옷장 「꾸미기 파츠」 탭: 누르면 미리보기(안 산 것도), 카드에서 「사서 장착 (NG)」/「장착」/「장착 해제」. 렌더러는 `state.meta.cosmeticParts`도 읽는다(읽기 전용 한 줄).
- 소음(뮤즈 재검수): 파티션 놓는 중 소음 길목(두 구역 중심을 잇는 선)을 바닥 노란 점선으로 그림, 길목 밖이면 고스트 노란색 + 「가까운 길목 N칸」 안내 + 놓은 뒤 경고 토스트. 구역 카드에 「내는 소음 · 허용 소음」 칩(해금 전에도). `tycoon-noise.mjs` `noisePathSegments`·`zoneNoiseProfile` 추가(계산식 그대로).

**▶ 12-07 클로드: 축 1 등급 가구 판매 연결 (브랜치 `claude/clever-hawking-kgk5hc`, 제미나이 d86138f 병합)**
- `tycoon-engine.mjs` `FURNITURE_CATALOG` 끝에 `RANK_FURNITURE_ITEMS` 20종을 합침 (가격 = `suggestedCost`, 데코 = `decor`, `reqRankTier` = 등급 단계). `shopRankTier(state)` 새로 내보냄. `isFurnitureUnlocked`가 지금 등급 단계 < `reqRankTier`면 잠금 → `placeFurniture`는 `reason: "locked"`.
- 건설 탭: 잠긴 등급 가구는 숨기지 않고 흐린 카드 + 「가게 등급 「X」에서 열려요」 비활성 버튼. 카테고리 칩은 「데코」. 저장 스키마 변경 없음(배치 가구는 기존 `placedFurniture`).
- 상위 구역 2종(`streaming_studio`·`esports_arena`)은 **미연결 — 사용자 결정 대기**: 1층은 6구역으로 꽉 찼고 2층은 놀이시설 전용이라, 좌석이 있는 구역을 넣으려면 층별 손님 이동·좌석 시스템이 새로 필요(대수술). 3D 모델·바닥 팔레트는 렌더러에 들어가 있어 `ZONES`에 같은 id로 넣으면 바로 그려진다.
- 테스트 `tests/tycoon-rank-furniture.test.mjs` 추가, `tycoon-rank-art.test.mjs` 충돌 검사를 기본 가구 기준으로 조정. 전체 427/427.

**▶ 12-07 제미나이: 컨텐츠 확장 축 3 보강 — 꾸미기 파츠 20종(공용 8·종족 전용 12) 3D 모델 (브랜치 `feat/gemini-content-art`)**
- 새 모듈 `public/tycoon-cosmetic-parts.mjs` (`COSMETIC_PARTS_CATALOG` 20종, 모두 상시 판매 `limited: false`, 순수 데이터 + `Batch.add()` 헬퍼 · Three.js 직접 참조 금지).
- 공용 8종(300~800G): `cp_univ_star_halo`·`cp_univ_propeller_cap`·`cp_univ_star_shades`·`cp_univ_monocle_chain`·`cp_univ_cloud_cape`·`cp_univ_star_backpack`·`cp_univ_angel_wings`·`cp_univ_plush_ribbon_back`.
- 인기 종족 전용 12종(500~1,200G): 곰(`bear` 2종)·고양이(`cat` 2종)·다람쥐(`squirrel` 2종)·여우(내부 키 `tiger` 2종)·토끼(`bunny` 2종)·펭귄(`penguin` 2종). `isPartCompatibleWithSpecies`·`normalizeCosmeticPartIds`로 종족 검증/필터링.
- `public/tycoon-renderer.js` 읽기 전용 훅: `addCharacter`에 몸·꼬리·머리(`earLagY` 이전)·귀(`earLagY` 내부) 파츠 렌더 연결, `createChibiPreview` `cosmeticParts` 옵션 + 상단 여백(`tallTop`) 확장, `render()` 사장님 `state.boss?.cosmeticParts || state.cosmeticParts` 읽기. 96×96 실루엣 구분 검증 + `tests/tycoon-cosmetic-parts.test.mjs` 추가(판매 로직은 클로드 인계).

**▶ 12-07 제미나이: 컨텐츠 확장 축 1 — 가게 등급 5단계 전용 가구(20종)·상위 구역(2종) 3D 모델 (브랜치 `feat/gemini-content-art`)**
- 새 모듈 `public/tycoon-rank-art.mjs` (NDS Soft Low-Poly Plushie 매트 셰이더 톤, Three.js 직접 참조 금지 · `Batch.add()` 순수 헬퍼).
- 등급별 전용 가구 세트 5종 × 4점 = 20종 (`rk_<rankId>_*`, 기존 `FURNITURE_CATALOG`와 무충돌): `rank_alley`(골목길 레트로), `rank_town`(동네 아지트 우드), `rank_hotspot`(명소 포토스팟), `rank_landmark`(지역 대표 크리에이터), `rank_national`(전국구 플래그십 아레나).
- 상위 등급 신규 구역 외형 제안·모델 2종 (`RANK_ZONE_PROPOSALS`): `streaming_studio`(지역 대표 · `16×12`, 4석 제안) 및 `esports_arena`(전국구 · `22×14`, 10석 5v5 무대 제안). 해금/미해금 공사 중 모델 모두 지원.
- `public/tycoon-renderer.js` 확장: 공용 봉제 지오메트리 4종(`star`·`heart`·`dome`·`flame`) `shared()` 등록, `getFurnitureDef`/`drawRankFurnitureModel`/`drawRankZoneModel`/`drawRankZoneConstruction` 읽기 전용 연결, `createRankZonePreview` 내보내기 추가. 엔진·저장 스키마 미변경(해금·판매 연결은 클로드 인계). 테스트 `tests/tycoon-rank-art.test.mjs` 추가.

**▶ 12-07 클로드: 뮤즈 검수 반영 — 말풍선 토스트 재발 · 가게 등급 보강**
- 알바 처리 중(점선) 주문 말풍선 무반응: 실제 마우스 클릭 재현(자연 플레이 10회 중 2회 무반응). 주문 경로가 `staffHandlingSeat`(근무 중·결근 판정)와 렌더러의 점선 판정(알바 목표 좌석)이 달라, 엔진이 사장님 조리를 거절해도 안내가 없었다. 수정: 점선 말풍선(`hit.staff`)은 사장님 작업을 시도하지 않고 바로 안내, `cook_order` 실패도 `bossTaskOrNotice`로 안내, 주문 자리 클릭이 실패하면 알바 목표 좌석이면 안내.
- 가게 등급: 조건을 계획서대로 「누적 매출 + 평점(최근 7일 평균 만족도) + 단골 수」 3축으로 통일(영업일·레벨·순이익 조건 삭제), 상위는 구역·경쟁점 승리 추가. 단골 = 단골 해금 주민 + 친밀도 3 이상 주민. 동네 가게 3,000G·65%·1명 / 동네 명소 15,000G·70%·2명·3구역 / 지역 대표 50,000G·80%·3명·5구역·1승 / 전국구 200,000G·85%·5명·6구역·2승. 등급 카드에 5단계 전체 사다리(달성·지금·다음 표시, 조건 요약). 테스트 421/421.

**▶ 12-07 클로드: 컨텐츠 확장 축 5 — 요일 이벤트 + 주간 미션 (테스트 서버 먼저)**
- 새 모듈 `public/tycoon-weekly.mjs`. 한 주 = 게임 7일(1일차 = 월요일, 계절 주기와 같음).
- 요일 이벤트 `WEEKDAYS`: 월요병·학원 휴강일·수요 회식·목요 공강·불금·주말 러시·느긋한 일요일. `calendarEffects`에 곱해지며 **손님층 비중과 음료·면류 선호만** 바꾼다(유입량·체류 배율은 넣지 않음 — 넣었더니 「절반 플레이」 50일 장기 시뮬이 시드에 따라 파산해서 뺐다. 한 주 평균 손님층 배율 0.95~1.06 테스트로 고정).
- 주간 미션: 주마다 7종 풀(서빙·면/밥·손님·PERFECT·음료·청소·매출)에서 3개, 레벨 구간별 목표·보상(150/400/900G). 진행도 = 이번 주 마감된 날 합계(`state.weekly.counts`, 마감 때 `weeklyAddDay`) + 오늘 장부. 패널에서 「+nG 받기」(`claimWeeklyQuest`), 못 받고 주가 넘어가면 다음 날 자동 지급(`weeklyRollover`, `completeDay` 결과 `weeklyPaid`).
- 화면: 오늘의 미션 패널 아래 「이번 주 미션 · n일 남음」, 시계 태그 부제·브리핑 주간 달력에 요일, 브리핑에 「오늘은 금요일 「불금」 — …」. 테스트 419/419 (`tests/tycoon-weekly.test.mjs`).

**▶ 12-07 클로드: 컨텐츠 확장 축 3 — 기간 한정 메뉴 + 메뉴 숙련도 (테스트 서버 먼저)**
- 새 모듈 `public/tycoon-menu.mjs`. 한정 메뉴 4종(`RECIPES`의 `limited: { event, season? }`): 팥빙수(여름방학)·어묵탕(겨울방학)·응원 치킨 박스·응원 에이드(지역 e스포츠 대회 시즌, 계절 5일째부터). 달력 이벤트가 열린 날만 해금·강화·주문(`isRecipeAvailable` → `limitedActive`), 열린 동안 주문 가중치 ×1.6. 해금한 레벨은 남아서 다음 시즌에 그대로 판다.
- 메뉴 숙련도: 메뉴별 누적 판매(사장님 기록 `state.meta.menuMastery`, 새 매장에도 유지)로 ★1 익숙한 메뉴(30)·★2 단골 메뉴(100)·★3 간판 메뉴(250)·★4 전설의 메뉴(500). 단계당 주문 +8%, ★2부터 단골에게 내면 만족도 +3(원인 「단골이 아는 맛」), 단골의 「먹고 싶은 메뉴」 요청은 절반 확률로 가장 잘 키운 메뉴. 단계 오를 때 토스트·하트. 골드 보너스는 없음(인플레 방지).
- 화면: 매점 탭 카드에 「여름방학 한정 · 지금 판매 중 / 지금은 쉬는 중」 태그, 기간 밖이면 「…에 다시 열려요」 비활성 버튼, 숙련도 막대. 소음 밸런스 시뮬은 숙련도를 최고 단계로 고정. 테스트 412/412 (`tests/tycoon-menu-expansion.test.mjs`).

**▶ 12-07 클로드: 컨텐츠 확장 축 4 — 알바 교대 근무 시간표 (테스트 서버 먼저)**
- `tycoon-staffmgmt.mjs`: 하루를 브리핑 시간대(`DAY_PARTS`와 같은 경계, `SHIFT_BLOCKS`)로 나누고 알바마다 근무 블록을 고른다. 프리셋 풀타임·피크·**주간 전담(9–19시)**·**심야 전담(22시–마감)**, 시간표 막대를 누르면 `toggleShiftBlock`으로 직접 편성(`shift:"custom"`, `rec.blocks`). 프리셋과 같은 조합이 되면 프리셋으로 돌아감. 옛 오전·오후 교대는 그대로 동작(고른 알바만 칩 표시).
- 일급: 풀타임 1.0·피크 0.75·오전 0.5·오후 0.6은 그대로. 주간·심야·직접 편성은 근무 시간 ÷ 15시간, 22시 이후는 심야 수당 ×1.5(심야 영업 블록은 심야 허가+심야 영업일 때만 계산).
- 피로: 쉬지 않고 8시간 넘게 이어서 일하면 피로 쌓임 ×1.2(`continuousWorkMinutes`) — 풀타임 1명보다 교대 편성·추가 고용 동기. 쉬는 블록 회복은 기존 비번 회복 그대로.
- 화면: 직원 카드에 프리셋 칩 + 시간표 막대(폭=시간, 지금 시간대 밑줄, 심야 블록은 짙게) + 「일급 ×N (심야 수당 포함)」 + 같은 역할 알바가 모두 비운 「빈 시간대」 안내. 테스트 405/405 (`tests/tycoon-shift-blocks.test.mjs`).
- 남은 것: 축 1 등급별 구역·가구 세트, 꾸미기 파츠 3D는 제미나이 행으로 넘김(노션 작업 보드). 축 3 레시피·축 5 주간 미션 미착수.

**▶ 12-07 클로드: 컨텐츠 확장 축 2 — 시즌제 랭킹 (테스트 서버 먼저)**
- 서버(`lib/cafe-tycoon.mjs`, `drizzle/0017_season_rank.sql`): 매월 1일 0시(KST) 시즌 교체. 시즌 매출 = `total_earned - season_base`. 시즌이 바뀐 뒤 첫 요청(`ensureSeason`)이 지난 시즌 순위를 `cafe_season_results`에 굳히고 기준점을 다시 잡는다(시즌제 배포 전 매출은 첫 시즌에 세지 않음). 새 매장으로 누적이 기준점 아래로 내려가면 기준점 0.
- 응답 `season: { key, endsAt, rankings(season_earned), awards }`(GET·load·rankings). 상위 10위는 「2026년 12월 시즌 1위 / TOP 3 / TOP 10」 칭호 — 클라 `grantSeasonAwards`(한 번만, 등급 legendary/rare/normal), 서버는 실제 순위가 없는 매장이 시즌 칭호를 달면 랭킹에서 지운다.
- 화면: 명예의 전당에 「이번 시즌 / 누적 매출」 전환(기본 이번 시즌, 남은 날 표시), 칭호 첫 지급 토스트. 테스트 399/399 (`tests/tycoon-season-rank.test.mjs`).

**▶ 12-07 클로드: 컨텐츠 확장 축 1 — 가게 등급 5단계 (노션 「[PC방] 컨텐츠 확장 계획」)**
- `SHOP_RANKS`(`tycoon-achievements.mjs`): 골목 가게 → **동네 가게(신규, tier1)** → 동네 명소 → 지역 대표 → **전국구(신규, tier4)**. 동네 가게 = 영업 5일·Lv.3·누적 매출 3,000G·만족도 65, 전국구 = 영업 80일·6구역·누적 매출 200,000G·만족도 85·단골 3명·경쟁점 2승(칭호 「전국구 사장님」, 유입 +15%·인기도 +3/일). 기존 두 등급 조건은 그대로.
- 승급 알림에 다음 등급 이름을 바로 붙이고(목표 공백 금지), 첫 시작 안내 `shop_rank` 목표도 5단계로. 소음 밸런스 시뮬(`runNoiseScenario`)은 승급 날이 두 경우에서 갈리지 않게 등급을 지역 대표로 고정.
- 남은 것: 계획의 '등급별 신규 구역·전용 가구 세트'는 그래픽 작업이 필요해 보류, 축 2 시즌제는 서버(D1) 변경이라 사용자 확인 대기. 테스트 395/395.

**▶ 12-07 클로드: 알바 처리 중 말풍선 클릭 안내 (뮤즈 재검수 '안 됨' 1건)**
- 원인: 자리를 직접 누르면 자리 위 플로팅 글씨만 뜨고 토스트가 없었고, 누르는 사이 알바가 일을 끝내면(엔진 판정 `empty`/`state`) 아무 반응이 없었다. 알바 이름표는 클릭 대상이 아니었다.
- 수정: `staffBusyNotice`가 항상 토스트를 띄운다(1.2초 쓰로틀). 점선 말풍선 클릭 정보에 맡은 알바(`staff`)를 실어 엔진이 이미 끝냈다고 해도 안내한다. 일하러 가는 알바 이름표에 `staff-busy` 클릭 추가. 프리뷰에서 구역 말풍선·자리·이름표 3경로 토스트 확인. 테스트 394/394.

**▶ 12-07 클로드: 1인 부스 소음 완화 + 경쟁 PC방 변칙 (qa5i)**
- **1인 부스**: 허용 소음 1 → 2(`BALANCE.noise.tol.solo`). 파티션을 고르면 꾸미기 바 안내에 "1인 부스·아일랜드 사이 소음 45% 차단" / "소음 길목이 아니에요"가 붙는다(`partitionPaths` in `tycoon-noise.mjs`). 소음은 두 구역 중심을 잇는 선분 위 파티션만 흡수하는 규칙 그대로.
- **경쟁점**: 성격 3종(`RIVAL_STYLES` 저가형·고사양형·이벤트형, 직전과 다른 성격), 내 약점 노리기(`rivalMoveWeights`: 비싼 요금 → 가격 전쟁 ×1.6, 내 PC ≥ 경쟁점 → 교체 ×1.5), 새 수 「유행 게임 대회」(같은 날 내 대회 이벤트로 상쇄), 사고 7%(2일 매력 ×0.7). 수치는 `docs/tycoon-v4-market.md` 4.1. 장기 시뮬 테스트 그대로 통과.
- 테스트 393/393 (`tests/tycoon-rival-styles.test.mjs` 신규, phase2 파티션 밸런스 기준 1인 부스 만족도 +5 → +3으로 완화).

**▶ 12-07 클로드: 얼리 테스터 칭호 + 알바 처리 중 표시 (qa5h, 브랜치 `claude/quirky-mccarthy-gwk4gv`)**
- **얼리 테스터**: 예전에는 모든 새 매장이 기본으로 받았는데, 이제는 서버 명단 `cafe_early_testers`(`drizzle/0016_early_testers.sql`)가 확인한 매장만 받는다. 초대 전용(`site_access='invite'`) 기간에 초대·운영자 세션으로 `load`하면 `m:기기해시`·`p:증표해시`·`i:초대id`를 적고, 공개 뒤에는 조회만 한다. 클라이언트 증표 `gilmotungi-early-proof`와 표시 `gilmotungi-early-tester`는 `clearAllPlayRecords`가 지우지 않으므로 **공개 전환 때 플레이 데이터를 초기화해도 칭호는 다시 붙는다.** ⚠ 공개 초기화 마이그레이션에서 `cafe_early_testers`는 절대 지우지 말 것. 명단에 없는 매장이 칭호를 달고 저장하면 랭킹 `equipped_title`은 비운다.
- **알바 처리 중 표시**: 흐리게만 하던 말풍선을 점선 테두리와 알바 아이콘·문구(「곰돌이 청소 중」 발바닥, 「알바냥 서빙 중」, 「다람쥐 수리 중」)로 바꿨고, 누르면 "청소 곰돌이가 치우는 중이에요" 식으로 알려 준다(조사 버그 "알바냥가"도 수정).
- 테스트 387/387 (`tests/tycoon-early-tester.test.mjs` 신규).

**▶ 12-06 22:10 KST: 성능 병목 개선 + 보안 강화 + 사용자 제보 2건 수정 (`feat/perf-security-hardening` → `main` 병합·운영 배포 진행)**
- **D1 랭킹·세이브 최적화 및 스키마 (`drizzle/0015_tycoon_perf_security.sql`, `lib/cafe-tycoon.mjs`)**: `cafe_tycoon_saves`에 `save_version`·`equipped_title` 컬럼과 부분 인덱스 `cafe_tycoon_v3_rank (total_earned DESC, level DESC) WHERE save_version >= 3` 추가(기존 db 호환용 순차 `ALTER TABLE` + backfill 포함). `EXPLAIN QUERY PLAN` 기준 `SCAN cafe_tycoon_saves USING INDEX cafe_tycoon_v3_rank` 적용(550행 로컬 SQLite 기준 100회 평균 `0.0749 ms`). `save` 응답에서 `rankings` 제외, `action: "rankings"` 신설, `peek`는 `updated_at`만 조회(`loadTycoonSaveMeta`), `public/tycoon-v2.js`는 30초 쓰로틀(`refreshCloudRankings`)로 통계·게시판 진입 및 정산 직후에만 갱신.
- **API 보안·악용 방지 (`lib/cafe-tycoon.mjs`, `lib/cafe-pvp.mjs`, `lib/cafe-arcade.mjs`, `public/pvp.js`)**:
  - `RANKING_SQL`에서 `store_id` 제거 및 응답에서 `member_id`/`store_id` 스트립 후 서버 판별 `isMine` 반환(타인 `storeId` 위장 탈취 방지).
  - `cafe_tycoon_rate_limits` 기반 IP 레이트 리밋(`RATE_LIMITS`: write 40/60s, newStore 10/15m, linkCreate 10/10m → `429`), 1일차/JSON 대비 `totalEarned`·`level`·`day` 경제 상한 보정, `hasValidLinkSecret` 32자 미만 시 fail-closed `503`, `Origin` 불일치 `403`, JSON 파싱 오류 `400`, 500 에러 `detail` 제거, 만료된 `attempt` 정리.
  - `lib/cafe-pvp.mjs`(`Origin` + `seat` regex 검증)·`lib/cafe-arcade.mjs`(`Origin` + `metric` 정제)·`public/pvp.js`(`textContent` DOM 구성으로 XSS 차단) 보강.
  - 미사용 레거시 엔드포인트 5종(`/api/presence`, `/api/snacks`, `/api/cafe-board`, `/api/weather`, `/world.js`) `410 Gone` + `Cache-Control: no-store` 전환.
- **게이트 캐시 & 보안 헤더 (`lib/invite-gate.ts`, `lib/security-headers.mjs`, `worker/index.ts`)**: `invite-gate.ts`에서 캐시 가능 정적 자산 요청(`/api/`·`/world.js`·`/invite-admin.js`·`/version.json` 제외)에 한해 15초 TTL 메모리 캐시(`accessModeCache` + 상한 200개 `staticSessionCache`, 인증/모드/해제/회수 시 즉시 무효화) 및 만료 세션·로그인 시도 정리 추가; HTML·API는 매 요청 D1 실시간 검증 유지. `lib/security-headers.mjs` + `worker/index.ts`로 CSP(`MAIN_HTML_CSP`), `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy` 및 정적 자산 `private, max-age` 적용.
- **초기 로딩 CSS 지연 로드 & 60fps 렌더러·저장 압축 (`app/cafe.html`, `public/app.js`, `public/tycoon-v2.css`, `public/tycoon-renderer.js`, `public/tycoon-noise.mjs`, `public/tycoon-save.mjs`, `public/tycoon-v2.js`)**:
  - `app/cafe.html` 부트 CSS를 `tycoon-v2.css` 1개(`114,570B`, gzip `23,155B`)로 축소하고 `modulepreload` 13개 배치; 오락기 10종 CSS(`133,841B`, gzip `35,128B`)는 `app.js` `ensureArcadeStyles()`로 미니게임 열 때만 `tycoon-v2.css` 앞에 지연 삽입.
  - `tycoon-renderer.js`: `ResizeObserver` 리사이즈, `lookForAvatar` `LOOK_CACHE`(최대 512), 빈 `Batch.end` 스킵, `badge()`/`drawBubbles()` `--p`·`data-low` 직접 갱신, `render()` 내 `JSON.stringify`·배열/Set 할당 제거. `tycoon-noise.mjs` 지연 `getFurnitureDef` 맵 및 `PARTITION_ZONES_CACHE` WeakMap 추가. `tycoon-v2.js` `#tv2-quests` `ResizeObserver` 캐시.
  - `tycoon-save.mjs`: 빈 `seatStates` 생략(`compactSeatStates`) + 로드 시 복원 및 `visitedShops` 단계별 축소(`compactVisitedShops`)로 63석 풀확장·40가구·30일 기록·10방명록·20손님 상태 직렬화 크기 `17,421자`(`19,615B`) 유지(`SAVE_SOFT_LIMIT` `22,000` / `CLOUD_STATE_LIMIT` `24,000` 이내).
- **사용자 제보 2건 수정 (`public/tycoon-v2.css`, `public/tycoon-renderer.js`, `tests/tycoon-mobile-name-and-hair.test.mjs`)**:
  - **모바일 손님 상세 팝업 이름 잘림**: `.tv2-dlg-role`을 전역 `flex-shrink: 0` 목록에서 분리하고 `.tv2-dlg-head strong`을 `flex: 0 0 auto`로 보호했으며, `@media (max-width: 768px)`에서 `.tv2-dlg-head`를 2행 그리드(1행 이름 · 2행 역할 · 우측 닫기 버튼)로 배치해 `360px`/`390px` 모바일에서도 `'서아'` 이름이 잘리지 않게 수정.
  - **사람 캐릭터 이동 시 머리 윗부분 깨짐**: `addCharacter`에서 `hairAndHatParts(b, look, t, headY - 1.06)`를 걷기 스트레치(`bodySx`/`bodySy`)가 적용된 머리 `_root` 행렬에 직접 결합해 정수리 관통·분리를 차단(동물 귀 `earParts`는 기존 2차 지연 유지). `hairAndHatParts` 기본 헤어 돔 여유(`0.665 × 0.65 × 0.655`) 확대 및 `hs === 5` 비니 크라운/커프·`!look.hat` 폼폼·`hs === 6` 리본/머리핀 위치 보정.
- **검증**: `node --check` 전체 통과, `tests/perf-security-hardening.test.mjs`(10건) 및 `tests/tycoon-mobile-name-and-hair.test.mjs`(2건) 포함 `node --test tests/*.test.mjs` **380/380 통과(0 실패)**. `static-preview`(`127.0.0.1:8799`) 헤드리스 크롬 실사에서 초기 CSS `1개`·`cafeOpenGame("pvp")` 후 `11개`·`360x740`/`390x844` 모바일 `#tv2-dialogue` 이름/역할 미잘림(`nameScrollW === nameClientW`, 겹침 0)·보행 스트레치(`bodySy=1.075`) 및 각도별 인간 헤어 7종 + 모자 7종 시트 관통/비니 깨짐 0건·예상 외 콘솔/네트워크 에러 `0건` 확인.

**▶ 12-06 오후: 뮤즈 재검수 잔여 2건 + 사용자 지시 2건 수정 (`fix/qa5g-seat-confirm-chip-reset-auth` → `main` 병합·운영 배포 완료)**
- **좌석 증설 배지 2단 확인 (`public/tycoon-v2.js`)**: 매장 바닥의 `+2석 500G` 배지(`hit.kind === "seat-expand"`)에 `confirmSeatExpand()` 2단계 확인(준비 중 첫 클릭 안내 플로팅·토스트, 4초 내 재클릭 시 구매, 영업 중 차단) 추가. 건설 시트 내 버튼은 기존대로 1회 클릭 유지.
- **가구 옮기기 칩 10초 자동 닫힘 및 러그 클릭 판정 보강 (`public/tycoon-v2.js`)**: `showFurnitureChip`(.tv2-furn-chip)에 `Date.now()` 기준 `furnChipWallAt`·타이머 해제·`openSheet`/`enterBuildMode` 즉시 닫기·`visibilitychange` 복귀 검사 추가, 일반 화면 가구 클릭 시 `findPlacedFurnitureAt(state, wx, wy, 0)` 폴백 추가. 꾸미기 모드 하단 편집 바(`#tv2-buildbar`)는 배치 편의상 자동 닫힘 없이 유지.
- **설정 완전 초기화 시 초대 인증 해제 (`lib/invite-gate.ts`, `lib/cafe-tycoon.mjs`, `app/api/tycoon/route.ts`, `public/tycoon-v2.js`)**: `clearUserInviteSession()` + `tycoonApi` `onReset` 연결로 `저장 데이터 완전 초기화`(`action: "reset"`) 실행 시 일반 사용자 `invite_sessions`와 `cafe_access` 쿠키를 함께 만료해 `/invite`로 복귀(1회용 코드 `uses` 복구 없음, 관리자 세션·매장 폐업 재개업은 유지).
- **문구 통일 (`public/tycoon-v2.js`)**: `FURNITURE_ISSUES.counter`를 `fixture`와 같은 `"매점·주방 설비와 겹침"`으로 통일.
- **검증**: `tests/tycoon-qa5g-followups.test.mjs` 추가 포함 `node --test tests/*.test.mjs` **368/368 통과** + `800G` 프리뷰(`127.0.0.1:8796`) 실사에서 `+2석 500G` 1클릭 미차감(`800 G`)·안내 토스트 및 2클릭(`300 G`) 차감(헤드리스 크롬 실사)과 `곰돌이 러그` 칩 10초 자동 닫힘(크롬 10.6초·브라우저 서브에이전트 11.5초, 콘솔·네트워크 에러 0) 확인.

**▶ 12-06 밤: 베타 모집 준비 통합 배포 완료 (`main` 병합·운영 배포)**
- **베타 초기화 + 옛 테스트 코드 회수 (`feat/beta-reset-device-and-invites`)**:
  - **서버 초기화 (`drizzle/0013_beta_play_reset.sql`)**: 플레이 기록 테이블 11종(`cafe_tycoon_saves`, `cafe_device_links`, `cafe_device_link_attempts`, `cafe_board_posts`, `cafe_leaderboard`, `cafe_pvp_matches`, `cafe_orders`, `cafe_visitors`, `cafe_loyalty`, `cafe_chat_messages`, `cafe_chat_rate_limits`)을 비우고 `cafe_tycoon_meta.play_reset_at`에 초기화 시각(ms) 기록. 초대·관리자 테이블(`invite_*`) 미변경.
  - **옛 테스트 코드·세션 회수 (`drizzle/0014_beta_revoke_test_invites.sql`)**: 미회수 `invite_codes.revoked_at` 일괄 채움 + `invite_sessions`의 `role = 'user'` 세션 정리(관리자 세션·`invite_settings` 유지). **운영 반영으로 기존 테스터(뮤즈 포함)는 새 초대코드가 필요함.**
  - **기기 초기화 연동 (`lib/cafe-tycoon.mjs`, `public/tycoon-cloud.mjs`, `public/tycoon-v2.js`, `public/tycoon-v2.css`)**: `loadServerResetAt()` + API(`GET`/`load`/`peek`/`reset`/`save`) 응답 `resetAt` 포함 및 초기화 미반영 구 탭 저장 `409 reset` 차단(`newShop: true` 개업 첫 저장 허용), `ensureTycoonTable()` 동시 호출 `initializingDbs` 단일화. 클라이언트는 `SERVER_RESET_AT_KEY`·`shouldResetLocalForServer`로 구 로컬 저장 삭제(미니게임 키 4종 포함) 후 자동 새로고침하고 1회 안내 토스트 + `#tv2-beta-reset-banner` 표시. `tick()` 8초 자동 저장에 `!rootEl?.classList.contains("is-pregame")` 가드 추가.
- **하단 탭 이름 불일치 수정 (`fix/dock-tab-snack-label`)**: `app/cafe.html` 하단 5탭 두 번째 버튼(`data-tab="menu"`) 라벨 `'손님'` → `'매점'` 변경 및 `tests/tycoon-qa5d.test.mjs` 갱신.
- **관리 화면 초대코드 개별·일괄 삭제 (`feat/admin-invite-delete`)**: `lib/invite-gate.ts` `adminPanel`에 행별 `삭제`(`POST /auth/invite-delete`) 및 `발급 목록 일괄 삭제`(`POST /auth/invite-purge`, `scope=closed|all`, 확인 체크 필수) 추가. D1 외래키 순서(`invite_sessions` → `invite_code_vault` → `invite_codes`)로 `db.batch` 삭제, 관리자 세션·`invite_settings` 유지. `tests/invite-gate.test.mjs` 외래키 테스트 추가.
- **통합 검증**: `node --test tests/*.test.mjs` **364/364** 통과(신규 `tycoon-beta-reset` 5건 + `invite-gate` 삭제 테스트 1건 포함).

**▶ 12-06 밤: 초대 페이지 정비 (베타 모집 준비)**
- 입장 화면(`lib/invite-gate.ts` `entryDocument`·`invitePage`, `public/invite-entry.css`): 옛 2D 픽셀 배경 `pcbang-cozy-hall.png`(2.5MB, 흡연구역 표지) 삭제 → 3D 매장 캡처 `public/invite-hall-3d.webp`(117KB). 스타일 가이드 톤 플로팅 카드.
- 관리 화면(`adminPanel`): 요약 3칸(쓸 수 있는 코드·입장한 기기·회수/만료), 여러 장 한 번에 발급(`sheets` 1~50, 같은 `created_at`=묶음 → `/admin?batch=`), 초대 문구 복사. `invite-admin.js`는 `data-copy` 공용 복사.
- 코드: 새 발급은 12자리 `XXXX-XXXX-XXXX`(0·O·1·I·L 제외 31자), `normalizeInviteCode()`가 소문자·공백·하이픈 없이도 받음, 예전 24자리도 그대로 사용 가능. 초대코드 입력은 IP당 15분 10회 실패 제한(`invite-redeem`).

**▶ 12-06 저녁: 탭 전환·뮤즈 재검수 부분 8건 (패치노트 qa5f, 브랜치 — 배포는 사용자 확인 후)**
- 7d70805 배포 완료: 서브탭 세그먼트(`.tv2-subtabs`), 꾸미기·광고 버튼 줄(`.tv2-build-top`), 탭·필터 전환 `is-swap` 애니메이션(동작 줄이기 시 끔), 명예의 전당 1등 떨림 수정.
- 배치 헤더: `FURNITURE_ISSUES.fixture` 추가, 모르는 이유는 「놓을 수 없는 자리」(예전엔 '배치 가능'으로 떨어짐).
- 가구 칩: 10초 타이머 + 프레임 루프(350ms HUD 동기화)에서 한 번 더 닫음, 바깥 클릭 리스너 정리.
- 셀프 코너 전자레인지(유리문·버튼판)·정수기(파란 물통·꼭지)·반납대(쟁반 랙·표지판·잔반 통) 형태 보강(이름표 없이), 주방 칸막이 키 1.2·나무 상판·기둥, 스윙 도어 반쪽 문 두 짝.
- 이름표 정리(사용자 12-06 「정신사나워」): 이웃 가게 6곳·매점·먹자리·셀프 코너 이름표 삭제, `.tv3-neighbor-sign` CSS 삭제. 남은 글자 = 가게 간판·오락기·해금/증설·계단·소음/예약·사람 이름표.
- 확인만: PERFECT 31G/보통 22G/실패 13G(아이스티) 테스트로 고정, 알바 처리 중 안내·구역 두 번 눌러 구매는 코드 존재, 가게 탭 재누름은 12회 실클릭 재현 안 됨. 테스트 `tycoon-qa5e`·`tycoon-tabs-motion`, 357/357.

**▶ 12-06 오후: 매장 배치 정리 (브랜치 `claude/quirky-mccarthy-gwk4gv`, 패치노트 qa5e, main 미병합 — 사용자 확인 후 배포)**
- 구역 사이 통로 전부 2칸(32px) · 경계 16px 칸 정렬. `ZONES` rect·좌석 상수(ST_X/SO_Y/CP_X·CP_Y/IS_X/VP_X·VP_Y, 길드 좌석)를 새 좌표로, 렌더러 `GUILD_TABLE` (304,306).
- 커플존 아래 = 매점 먹자리 `SNACK_HALL`(x640~784·y336~552): 바+스툴·러그 위 원형 테이블 4·셀프 코너(진열대·전자레인지·정수기)·입간판·반납대·화분·가랜드 (`snackLounge()`). 옛 셀프바 소품·아일랜드 해금 소파는 제거.
- 주방 ㄷ자(서 칸막이+스윙도어 / 동 칸막이 / 외벽 뒤 작업대), 주방·먹자리 바닥은 앞 외벽(552)까지 — 그림만, 엔진 `COUNTER_BOX`는 그대로.
- 충돌: 엔진 `FIXED_OBSTACLES` 한 곳이 원본 → 길찾기(`NAV_LAYOUT.fixedObstacles`)·가구 배치(`"fixture"`) 모두 사용. 그림 위치를 바꾸면 여기도 같이.
- 옛 세이브: `layoutV` 없으면 `migrateZoneLayout()`(tycoon-save) — 구역 안 가구는 구역 이동량만큼, 소품·좌석과 겹치면 4칸 안 빈칸, 없으면 환불. 앉은 손님은 새 좌석으로. 한 번 토스트 `meta.layoutNotice`.
- 테스트 `tests/tycoon-layout-v2.test.mjs`(통로 2칸·좌석 포함·입구→전 좌석 길·이전). 옛 좌표 기준 테스트 4개 갱신. 348/348.

**▶ 브랜치 `claude/quirky-mccarthy-gwk4gv` (main 미병합 — 사용자 확인 후 배포) — 뮤즈 12-06 재검수 잔여 + 사용자 제보 12-05~06**
- **판매 금액 불일치(PERFECT 84G 기대 → 54G)**: 조리 미니게임 중에는 `boss.task`가 비어 알바냥·셀프 라면이 같은 주문을 GOOD으로 먼저 처리함 → `state.boss.cookingSeatId`(저장 안 함) 잠금, 엔진 `bossHoldsSeat()`로 알바 후보·셀프 조리·만족도 감소에서 제외.
- **알바 작업 중복**: `staffHandlingSeat()` — 알바가 맡은 주문·청소·수리는 `assignBossTask`가 `{ reason: "staff" }`로 거절, UI 「○○가 처리 중이에요」, 말풍선 흐리게 「알바 처리 중」.
- **주문 순서**: 알바냥 정렬을 VIP·만족도 → `orderWaitSec`(오래 기다린 순)으로, 주문 칩도 가장 오래된 주문부터, 말풍선에 접수 순번 `.tv3-order-no`.
- **심야 미션**: `rollQuests(level, day, prev, features)` + `questFeatures(state)`(심야 허가) — `requires: "night"` 미션은 허가 전엔 안 뽑고, 저장에 남은 것도 `keepTodayQuests`가 교체.
- **구역 구매 카드**: 영업 중엔 1층 구역·2층 시설 구매 배지 숨김, 준비 중엔 `confirmZoneBuy` 두 번 눌러야 구매.
- **키오스크 2대**: 셀프 키오스크 가구 배치 시 `hasAutoCheckout` 때문에 로비 고정 키오스크도 그려짐 → 로비 키오스크는 `upgrades.autoKiosk` 이고 셀프 키오스크가 없을 때만(매니저 고용만으로는 안 그림).
- **모바일 소리 꺼짐**: iOS `interrupted` 상태를 깨우지 못함 → `ensureAudio()`(running 아니면 resume, closed면 재생성), 터치마다 깨움.
- **기타**: 옷별 몸통 실루엣 `OUTFIT_SHAPE`(멜빵 짧게·후드/방한복 넉넉·우비/요정/피크닉 밑단 원뿔), 모자·토끼 전신 미리보기 여백 +0.14, 시상대 캐릭터 상반신 84px, 레벨업 배너는 정산서·공지·장부가 닫힌 뒤(`pendingLevelUp`), 토스트 CSS 애니메이션이 1.7초에 투명해지던 것 → `--toast-ms`(2.8~6초)·누르면 닫힘, 배치 패널 버튼 그리드(완료 고립 해소), 꾸미기 하단 목록 마감재 칩(바닥·벽지 견본), 가구 칩 10초·바깥 누르면 닫힘, 놓을 수 없는 칸 반투명 빨간 기둥, 패치노트 최신 항목 항상 NEW. 디버그 핸들 `enterBuild(id)` 추가.
- **보류 2건 반영(사용자 지시 12-06)**: 하단 7탭 → 5탭(`가게`=build·stats / `손님`=menu / `직원` / `꾸미기` / `게시판`=board·achv). 독 버튼 `data-group`, 시트 위 묶음 칩 `renderSubtabs()`, 새 화면 `board`(stats 분기 재사용 — 이웃 방문·방명록·명예의 전당만, stats 는 장부·추이·운영만). 보기 버튼은 상단 `.tv2-ctrl-row`. 단축키 5=게시판·6=경영·7=업적. 달력: `CALENDAR_EVENTS.names/short`(여름·겨울방학, 봄 리그·가을 대회), `calendarAhead(state, n)` 7일 달력(엔진 7일 계절 진행과 같은 규칙), 브리핑 주간 달력·D-n, 영업 시작 날 이벤트 시작 토스트, 상단 시간대 필에 이벤트 이름. 경제 수치 변화 없음. 패치노트 `qa5d`.
- **12·16 반영(사용자 지시 12-06)**: 명예의 전당 — `ranked`(시즌 매출 0G 제외)로 시상대·목록, 같은 이름 가게는 「가게 · 사장님」, 4위 아래 `<details class="tv2-rank-more">`, 내 순위가 4위 아래면 「내 순위」 줄 고정, 0G면 안내. 모바일 상단 HUD — `@media (max-width: 768px)` 끝 블록에서 두 카드를 두 줄·전체 폭으로(1줄 프로필·이름(말줄임)·레벨·골드·하트, 2줄 날짜·시간·배속·버튼), 영업 버튼은 `data-short`(오픈/마감/정산) 짧은 글자, ≤360px 보기 버튼 숨김, 하단 탭 격자 7→5칸(데스크톱 포함). 아이폰 13·SE 실사.
- **남은 것**: 테스트 데이터 초기화(추후, 공지 → 완전 백지). 매니저 깜빡임·방명록은 기존 구현 — 재검수만.
- **검증**: 341/341(신규 `tests/tycoon-qa5d.test.mjs` 7개, 기존 2개는 바뀐 사양대로 갱신). 프리뷰 실사: 토끼+마녀모자 5방향, 옷 6종 실루엣, 시상대 캐릭터, 빨간 기둥, 배치 패널 버튼 줄, 무인 키오스크 1대, 콘솔 에러 0(`/world.js` 404 제외).

## 이전 인계 (2026-12-05 오후)

**▶ 브랜치 `claude/quirky-mccarthy-gwk4gv` → 사용자 승인으로 `main` 병합·운영 배포 (2026-12-05 저녁) — QA5 후속 · 사용자 피드백 · 제안 · 잔여 항목**
- **뮤즈 후속 4건**: 붓기·조리 판매 시 `${메뉴} 판매 +NG` 골드 토스트(`award({ toast })` → `flushEvents`), 장부 「오늘 받은 수입 (마감 미션 보상은 정산 때 지급)」 — `receivedIncome = incTotal − questGold`로 내역 합계에서 미지급 미션 보상을 뺌, 매점 탭 매출 배율 안내 문구, 주문 놓치기 직전 말풍선 `is-urgent`(남은 체류 ≤8초 또는 만족도 이탈선+10 이하 → 「곧 떠나요 N초」) + 놓친 순간 「주문 놓침」 플로팅.
- **사용자 피드백 6건**: 윙크 눈 `<` 방향, 새침(cool) 눈꺼풀 좌우 대칭, 펭귄 흰 얼굴이 표정 바꾸면 사라지던 것(표정 텍스처를 종족 마스크별로 따로 생성 `face_${expr}_${penguin|muzzle}`), 호랑이 → 여우(귀 높게·흰 속귀, 흰 끝 꼬리, 이름 「여우」 · 종족 id `tiger` 유지), 드레스룸 「○○귀」 → 동물 이름, 모던 마감재 바닥 3(콘크리트·와이드 오크·그레이지 타일)·벽 3(그레이지·화이트 우드·마이크로시멘트).
- **제안 2건**: 건설 탭 카테고리 칩 전체/가구/설비/데코/마감재(`FURN_CAT` 매핑, `localStorage tv2.buildCategory`에 기억, 시트·꾸미기 트레이 모두 적용 — 트레이는 마감재 칩 없음). 패치노트: 자동 팝업은 최신 1개(최대 5줄, `[신규]/[개선]/[수정]` 태그 칩) + [자세히], 전체 보기는 `<details>` 아코디언(최신만 펼침, 지난 버전 월별 묶음), `NOTES_SEEN_KEY` 기준 NEW 배지. 설정에서 열면 바로 전체 보기. `RELEASE_NOTES`에 `qa5b` 추가.
- **검증**: `node --test tests/*.test.mjs` **328/328**(신규 `tests/tycoon-qa5b.test.mjs` 5개). 정적 프리뷰 실사: 패치노트 팝업·아코디언·NEW 1개·월 헤더, 건설 칩별 섹션/카드 수(가구 6·설비 19·데코 11·마감재 19), 새로고침 후 칩 유지, 트레이 데코 필터, 와이드 오크·콘크리트·화이트 우드 3D 렌더, 콘솔 에러 0.

**▶ 같은 브랜치 추가분 (2026-12-05 저녁) — 이전 잔여 항목 처리**
- **중4 미션 당일 교체**: 저장을 읽을 때 미션 하나라도 사라졌으면 3개를 통째로 다시 뽑던 것(`tycoon-save.mjs`) → `keepTodayQuests()`로 없어진 것만 채우고 진행·완료 유지, `meta.questSwapNotice`로 접속 시 안내 토스트.
- **중5 대기 작업 칩 클릭 실패**: 숫자가 바뀔 때마다 버튼을 갈아 끼우던 `renderTaskbar` → 종류별 버튼을 한 번만 만들고 글자만 갱신, 누른 순간 `taskSnapshot()`으로 대상 재선정, 버튼 38px. 집계도 말풍선(`bubbleList`)과 같은 해금 구역 좌석만 → 칩·말풍선 개수 불일치 해소.
- **하**: 배경 음악(WebAudio 로파이 루프, 기본 꺼짐, 설정 토글 `BGM_KEY`) / 잠긴 코스메틱은 「미리보기」 점선 표시(장착처럼 안 보임) / 주요 구매 버튼 「· nG 부족」(`goldShort`) / 방명록 기본 문구 통일·빈 답글 안내 / 「매니저 보기」 카드로 스크롤+깜빡임+미고용 안내 / 영업 중 일시정지·1×·2× (`#tv2-speed`, 엔진 `state.speed`) / 레벨업 배너(새로 열린 기능 표시, 엔진 이벤트 `levelUp`) / 드레스룸 전신 미리보기 카메라 여유(키 큰 모자 잘림). 패치노트 재접속 미표시는 「본 팝업은 다시 안 띄움」 제안대로 의도(설정에서 다시 보기).
- **오후 제보**: 가구 카드 「보유 n개」·트레이 수량, 일반 화면에서 놓인 가구를 누르면 「옮기기·회전·팔기」 칩 → 배치 모드 선택 상태로 진입, 배치 격자선 진하게 + 놓일 칸 진한 테두리.
- **4차 잔여 일부**: 랭킹 상위 3 시상대(캐릭터 스냅샷), 정산서 메뉴별 판매 전체 표(접기). 남은 결정: 하단 5탭 재편, 달력 명명 이벤트(방학·대회). 몸통 옷 껍질 메시는 Phase 1에서 이미 배포됨 → 재확인 필요. 카운터·자판기 이동 불가·기본 장식 환불 0G는 설계(무료 지급분).
- **검증**: 334/334(신규 `tests/tycoon-qa5c.test.mjs` 6개 — 문법 검사 포함: 글자 검사 테스트만 통과하고 화면이 안 뜨는 문법 오류를 한 번 냈음). 프리뷰 실사: 일시정지 시 시계 정지·2배속, 레벨업 배너, 청소 칩=말풍선 2, 골드 부족 사유, 배경 음악 버튼, 드레스룸 귀 여백, 가구 칩 → 배치 모드, 콘솔 에러 0.

## 이전 인계 (2026-12-05 오전)

**▶ 브랜치 `claude/quirky-mccarthy-gwk4gv` → 사용자 승인으로 `main` 병합·운영 배포 (2026-12-05)**: 노션 작업 보드의 뮤즈 QA5 버그리포트(2026-12-05 09:45 기준) 상 3건 + 중 7건(4·5 제외) 반영.
- **상1 이름 중복**: `ownerNameBesideTitle()`(`tycoon-achievements.mjs`) — 칭호가 이름으로 끝나면 이름을 생략(「초보 사장님 사장님」 → 「초보 사장님」). 명찰(렌더러)·프로필·방명록 미리보기·랭킹 공통. 랭킹 SQL에 `store_id`를 내려 `isMyRankRow()`로 내 가게 판정, 내 행에 「내 가게」 배지·강조.
- **상2 장부 합계**: 상세 내역이 「순이익(미지급 비용까지 차감)」에서 즉시 지출을 또 빼서 합이 안 맞던 것 → 「오늘 영업 수입」으로 바꾸고 `내역 합계 = 현재 보유 골드` 행(`ledgerTrailTotal`) 추가. 블루스크린 환불은 `ledger.repairRefundGold`로 금액 기록, 임대 절감·광고 지원과 함께 「참고」 줄로 분리.
- **상3 붓기**: 게이지를 프레임 누적이 아니라 누른 실제 시간(`syncPourFill`)으로 계산 + 50ms 보조 타이머 + `setPointerCapture`. 실패 사유(덜/너무 많이 부음 n%), 결과 표시 1.3~1.6초 후 결과 토스트.
- **중**: 6 패치노트 확인 시 설정으로 복귀 / 7 이웃 간식 「사먹기 · 20G」, 구매가 방명록을 대신 쓰지 않음 / 8 매점 카드 판매가(가격 배율 반영)·원가·마진 크게 / 9 이벤트 선택 시한 30→46분(≈10초)·카드에 포인터·포커스 있으면 시한 연장, 일반 토스트 길이 비례 1.7~5초 / 10 모달 `max-height` 뷰포트 기준(정산서 하단 잘림) / 11 계산 대기 감점 `warnSec 7→10`·`satDropPerSec 2.2→1.6`(1회 최대 ≈−16점), 카운터 말풍선 「급해요!」.
- **안 한 것**: 중4(미션 당일 교체)·중5(대기 작업 패널 리렌더), 하 항목 전부, 4차 미해결 아트·기능. 매점 매출 ≠ 단가×개수는 버그 아님(조리 품질 PERFECT 1.4/실패 0.6·VIP·알바 자동 0.75 배율) → 매점 카드에 배율 안내 문구 추가.
- **검증**: `node --test tests/*.test.mjs` **323/323**(신규 `tests/tycoon-qa5-fixes.test.mjs` 5개). 정적 프리뷰 `1280×800` 실사: 명찰 「초보 사장님」, 붓기 홀드 중 게이지 실반영·GOOD 결과·토스트, 정산서 장부 합계 일치·확정 버튼 보임, 콘솔 에러 0.

## 이전 인계 (2026-12-04)

**▶ 운영 상태: Phase 2 통합본 `feat/phase2-integration`을 사용자 승인으로 `main`에 병합·운영 배포 (2026-12-04)**. A(`feat/art-dressroom-polish`)·B(`feat/biz-pricing-marketing`)·C(`feat/biz-staff-events-rank`)·D(`feat/fun-quests-goals`) 네 브랜치를 머지하고 엔진·세이브·UI를 연결했다 ([분업 가이드](../docs/multi-agent-split.md) Agent E).
- **엔진**: 메뉴 가격 배율(원가는 기본가 기준)·가격 이탈(`recordPriceWalkout` + `bumpSat "price"`)·메뉴별 판매 기록, 미션 활동 기록(`recordQuestActivity` guest/serve/lost), 달력·날씨 효과(손님·체류·전력·고장·면/음료 선호; `calendarNow`가 28일 평균으로 정규화해 장기 경제는 그대로), 마케팅·가게 등급 유입 보너스, 알바 숙련도 레벨업 토스트·서빙 팁 보너스, 단골 요청(구역·조용한 자리·메뉴), 소음 확산, `completeDay`의 등급 평가·하트·돌발 유행·내일 목표(`ledger.targets`).
- **세이브**: `snack.priceMult`·`marketing`·알바 xp/lv·`meta.shopRank`·`ledger.menuSales/targets/questActivity`·`noiseEscalation` 기본값 보정(옛 세이브 호환).
- **UI**: 매점 메뉴 가격 ±(Lv.3+), 경영 탭 가게 등급 카드·마케팅·7/14일 추이 차트, 브리핑 달력·돌발 유행 칩, 정산서 목표 대비·가격 이탈 경고·메뉴 TOP3, 알바 숙련도 바, 미션 아래 「다음 목표」 줄(시작 안내 중엔 숨김).
- **밸런스 수정(D 파일)**: 분기 미션이 연결되자 미션 골드가 main 대비 3.4배가 되어 반쯤 플레이에서 조기 과확장 파산 3/16 → 보상만 축소(count 15/35/70G, 무손실 45/80G). 0/16, 미션 골드 64 G/일(main 43).
- **A 버그 수정**: `tycoon-renderer.js` `seatsAndZones`의 `cx is not defined`(첫 화면에서 렌더러가 멈춤) 수정.
- **검증**: `node --test tests/*.test.mjs` **318/318 통과**(신규 `tests/tycoon-phase2-integration.test.mjs` 10개). 브라우저 실사(`static-preview.mjs`, `1280×800`·`390×844`): 온보딩→개업→영업→정산(목표 대비·가격 이탈·TOP2)→경영(등급·마케팅 집행·추이)→매점 가격→직원 숙련도→미션 목표 줄→드레스룸(헤어 7·표정 7) 확인, 콘솔 에러 0(정적 서버 `/api` 404 제외), 가로 오버플로 0.
- **다음 할 일**: 운영에서 실제 며칠 플레이하며 가격 이탈 빈도·마케팅 체감·등급 승급 속도 확인.

**이전 브랜치 `feat/art-dressroom-polish` (위 통합본에 포함되어 운영 배포됨)**: 아트·드레스룸 Phase 1(요청 1~4번) 구현.
- 1번 길가·광장 정리: 보도 소파·분홍 드럼통·펜스 앞 소파 세트·공사장 페인트 통/코너 드럼·잠긴 구역 3D 입간판 제거. 키오스크는 `hasAutoCheckout(state)`일 때만, 오른쪽 라운지는 `island` 해금 뒤에만 표시(`staticKey`에 키오스크 조건 추가). 잠긴 구역 클릭(`unlock-zone`)은 공사 소품 전체로 유지.
- 2번 표정: 7종(`cute`·`happy`·`cool`·`sleepy`·`wink`·`starry`·`surprised`). 옛 `sparkle`은 `wink`로 매핑.
- 3번 헤어·드레스룸: 사람 헤어 7종(`hairStyle` 0~6) 실루엣 분리, 드레스룸 「종족·헤어」「의상」 탭 썸네일을 3D 캐릭터 스냅샷(`getCachedChibiDataUrl`)으로 교체.
- 4번 아트: 몸통 옷을 별도 껍질 메시(`outfitShell`)로 분리, 이웃 건물 지붕 4종(`gable`/`stepped`/`terrace`/`rooftop`) + 앞줄 6곳 `.tv3-neighbor-sign` 간판, 가게 간판 보드 확대 + 이름 배지를 보드 위치(`0, 2.55, zb + 0.18`)·자간 `0.08em`으로, 잠긴 구역 5곳 구역별 톤·미리보기 소품(`ZONE_CONST_THEME`), 자판기 3단 음료·가격표, 화분 흙·잎, 소파 쿠션·다리, 대형 포스터·트로피 선반·유리 진열장.
- **검증**: `node --test tests/*.test.mjs` **277/277 통과**(신규 `tests/tycoon-art-phase1.test.mjs` 4개 포함). **브라우저 실사 QA는 아직 안 함**(브라우저 에이전트 사용량 한도로 중단, 사용자 결정으로 화면 확인 없이 브랜치 푸시). `main` 병합 전에 `static-preview.mjs`로 데스크톱·모바일 화면 확인이 필요하다.
- **다음 작업**: 경영·재미 시스템(요청 5~6번)은 여러 에이전트로 나눠 진행한다. 분업표·인터페이스·복붙용 프롬프트는 [멀티 에이전트 작업 분리 가이드](../docs/multi-agent-split.md).

**▶ 운영 상태**: Round 2 UI/기능 개선 통합본(**`feat/round2-ui-and-fixes`**)을 사용자 승인으로 `main`에 병합하고 운영 배포했다 (2026-12-04, `public/version.json` `dfff77f`). 이전 배포본(`polish/staff-nameplate-roles` `dd0a182`, `feat/all-fixes-a-to-h` `592f07a`)도 운영 반영 완료.
- **자동 검증**: 최종 CSS 보정 포함 전체 수정 후 `node --test tests/*.test.mjs` **273/273 통과** (실패·스킵 없음; 신규 `tests/tycoon-round2.test.mjs` 4개 포함, `tycoon-qa-followups`·`tycoon-renderer-3d`·`tycoon-v3-phase3` 이모지·아이콘 규칙 모두 통과).
- **브라우저 실사 QA (`static-preview.mjs` `127.0.0.1:8791`)**: 데스크톱(`1280×800`)·모바일(`390×844`) 실사 검증에서 ① 미온보딩·이전 버전 접속 시 패치노트 모달 자동 표시 및 확인 후 재표시 억제(C-5), ② 꾸미기 모드 고정 매장 시설(카운터·소파·자판기·진열대 등) 클릭 시 안내 토스트 및 기본 가구 피킹(C-4), ③ 좌측 상단 `#tv2-profile-btn` + `#tv2-profile-dot` 프로필·영구 특성 시트 분리 및 업적 배너·딥링크, ④ 전용 드레스룸(`꾸미기`, 중앙 3D 회전·랜덤 코디·8개 카테고리 칩·선택 슬롯 `"해제"`·3등급 `"칭호"` 탭·`"기본 토끼 사장님"` 버튼 제거), ⑤ `배치` 카드·`.tv2-build-tray` 3D 가구 썸네일(28종), 3D 확대 모달 + 1:1 `사장님 크기 비교` 토글, 선택 즉시 반투명 3D 고스트 배치 위치 자동 선택, ⑥ 마이홈형 `.tv2-gb-card` 방명록(풀바디 스냅샷·모바일 `<= 560px` 상반신 크롭·작성 폼 실시간 미리보기·작성 시점 스냅샷 불변 보존·좋아요/답글·가로 오버플로우 0·콘솔/페이지 에러 0건) 모두 확인(단, 정적 서버 특성상 `/api/tycoon` 404 및 `page.evaluate` 미지원 환경에서 `localStorage` 강제 리셋 테스트는 단위 테스트로 대체).
- **다음 할 일**: 운영 사이트 배포 반영 확인(패치노트 자동 표시 `version.json` `dfff77f`·C-4 고정 시설 토스트·드레스룸·3D 가구 미리보기·카드 방명록) 및 실제 환경에서 D1 `RANKING_SQL` 아바타/칭호 응답과 보상형 광고·기기 연결 최종 확인.

**이전 운영 상태**: QA3 리포트 + 확장 검수 수정 통합본 **`fix/tycoon-qa3-overhaul`**은 `main`에 병합·운영 배포 완료 (2026-12-04).
- 폰·PC 기기 연결 코드는 운영 배포 완료. 남은 검수는 실제 폰과 PC로 코드 교환 후 같은 가게를 여는지 확인하는 것이다. 구현·검증 범위는 [기기 연결 계획서](../docs/device-link-plan.md) 8장을 참고한다.
- 관리자 페이지(`/admin`, `lib/invite-gate.ts` 초대코드 발급·공개 설정)는 개발자 두 명만 쓴다. 지금 방식(공용 비밀번호·12시간 세션)을 유지하고 손대지 않는다.

**이전 진행**: ① 화면 정리·② 꾸미기 모드·1층 동선 정리, ③ 첫 시작 안내(아래 `feat/first-start-guide`)는 운영 배포 완료. 오락기 코너(`feat/boss-arcade`, `feat/arcade-edge-marker`)도 운영 배포 완료. 그 밖의 후보는 [업그레이드 계획서](../docs/tycoon-next-upgrades.md) 「그 뒤 후보」와 잠긴 구역 셔터·카메라 조정.

**먼저 읽을 것**: 이 절 → `STYLE_GUIDE.md`(3D·UI 규칙 · §6 뉴트럴 95% + 은은한 파스텔 포인트 5% 이내 허용) → `docs/tycoon-v4-market.md`(v4 설계·수치·함정 11가지, 8장 남은 일).

### 브랜치 상태
- **`feat/round2-ui-and-fixes`** (2026-12-04, **사용자 승인으로 `main` 병합 · 운영 배포**): Round 2 UI/기능 개선 4종 통합 구현 (`version.json` `dfff77f`).
  - **C-5 · C-4**: `scripts/write-version.mjs`·`public/version.json` round2 내역 추가 및 비온보딩 버전 불일치 시 패치노트 모달 자동 표시(`pendingPatchNotes`·`VERSION_SEEN_KEY`); `public/tycoon-renderer.js` `FIXED_PROP` 피킹 보강(`sofa`·`coffeeTable`·`vending`·`kiosk`·`shelfRack`·`glassFridge`·카운터 전면/조리대/냉장고) + `public/tycoon-v2.js` `COUNTER_BOX` 폴백 및 스로틀 경고 토스트.
  - **프로필 분리 · 전용 드레스룸**: `app/cafe.html` 좌측 상단 `#tv2-profile-btn` + `#tv2-profile-dot` 및 하단 독 `꾸미기` 탭; `renderProfileTab`으로 영구 특성 이동(`renderAchievementsTab` 배너·딥링크 추가); `renderDressroomTab` 전용 UI(중앙 168×196 3D 치비 회전/랜덤 코디·8개 카테고리 칩·선택 슬롯 `"해제"`·3등급 `"칭호"` 탭·`"기본 토끼 사장님"` 버튼 제거; `.tv2-sheet.is-dressroom .tv2-sheet-body` 블록 흐름 및 칩 hover 우선순위 보정).
  - **3D 가구 미리보기 · 크기 비교 · 즉시 고스트**: `public/tycoon-renderer.js` `createFurniturePreview`(회전/오빗·1:1 `withBoss` 비교)·캐시된 `renderFurnitureDataUrl` 내보내기; `배치` 카드·`.tv2-build-tray` 3D 썸네일 및 `openFurniturePreviewModal` 모달; `findInitialFurnitureTile`로 선택 즉시 3D 반투명 배치 고스트 표시.
  - **카드형 방명록 · 스냅샷 캐시 · 랭킹 아바타**: `lib/cafe-tycoon.mjs` `RANKING_SQL`에 `$.avatar`·`$.equippedTitle` 추출 추가; `getCachedChibiDataUrl` 캐시·`NEIGHBOR_SHOPS` 아바타/칭호/방명록 시드; `.tv2-gb-card` 카드형 UI·작성 폼 실시간 미리보기·작성 시점 `snapshot` 불변 저장·좋아요/답글·모바일(`<= 560px`) 상반신 크롭(`object-fit: cover; object-position: top center`).
- **`polish/staff-nameplate-roles`** (2026-12-04, **사용자 승인으로 `main` 병합 · 운영 배포**): 알바 이름표를 일반 시설 라벨·사장님 아웃라인 이름표와 시각적으로 구분되도록 역할별 은은한 파스텔 알약 틴트 적용 (`서빙` 피치 `.is-role-cat_server` · `청소` 민트 `.is-role-bear_cleaner` · `수리` 스카이 `.is-role-tech_squirrel` · `매니저` 라벤더 `.is-role-dog_manager`, 내부 `이동 중` 배지는 반투명 아이보리 틴트). `node --test tests/*.test.mjs` **269/269 통과** 및 정적 프리뷰(`1280×800`)에서 `서빙`·`청소`·사장님·`매점 · SNACK` 동시 표시 실사 확인 완료(콘솔/페이지 에러 0건).
- **`feat/all-fixes-a-to-h`** (2026-12-04, **사용자 승인으로 `main` 병합 · 운영 배포**)
  - **Sprint 1 (`2a73999`, P0·재검수)**: 초기화 클라우드 덮어쓰기 방지(`RESET_AT_KEY`·멤버ID 회전·`pagehide` 플러시·강제 동기화), 꾸미기 2D 판정 폴백·직접 드래그 이동·불필요 고정 바닥 화분 4개 제거, 정산 장부 `Escape`/`Space` 단축키 및 항목별 변동 상세(`<details>`), 조리 `1150ms` 실패 피드백·성공 팝, 걷는 손님 2D 클릭 폴백, 모바일 상단 우측 HUD 카드 압축, `/version.json` 폴링(`4분`+`visibilitychange`)·설정 패치노트 모달·`GET /` 및 `/version.json` `no-cache` 헤더.
  - **Sprint 2 (`0a4fe2e`, 기능성/장식 가구·시즌 메뉴·반경)**: 가구 8종(`charger_station`, `air_purifier`, `self_ramen`, `massage_chair`, `neon_sign`, `figure_case`, `cat_tower`, `season_prop`) 및 효과·반경·`.tv2-stat-chip` 배지, 계절 메뉴 3종(`winter_hotteok`, `energy_drink`, `iced_americano`)·세트 메뉴, 3D NDS 매트 모델 및 `decorate` 모드 반경 링.
  - **Sprint 3 (`50dd250`, 알바 다중 고용·해고)**: 역할별 최대 3명 다중 고용(`dog_manager` 1명 고정), 추가 배수 일급(`1.0×/1.5×/2.0×`), 당일 재고용 제한 및 50% 퇴직금 해고, 인스턴스별 승급/교대/교육 및 중복 타깃 방지, 3D 인스턴스 배지(`#2`/`#3`).
  - **Sprint 4 (`ccbff04`, 옷장 3D 메시·코스메틱·3등급 칭호)**: 악세사리 `12..15`(`하트 선글라스`, `골드 앞치마 조끼`, `RGB 고양이귀 바이저`, `VIP 사장님 제복`) 및 업적(`M-02`/`M-04`/`C-02`/`C-08`) 연동 해금, `TITLES` 3등급(`normal`/`rare`/`legendary`) 카탈로그·기본 칭호·사장님 이름표/랭킹 표시, 3D 안경·선글라스·바이저·조끼·제복·RGB 고양이귀 헤드셋 메시(`shared()` 재사용), 미해금 미리보기 전용 가드.
  - **Sprint 5 (`958a5ba`, 선택형 보상형 광고 H-1~H-4)**: `public/tycoon-ads.mjs`(비현금 6종: 손님 유입 부스트·즉시 청소·이자 최대 50G 감면·알바 급여 최대 150G 지원·조리 판정 확대·코스메틱 상자, 1일 6회·5분 쿨다운·중단 무보상), 심사 중 모의 3초 미리보기 모달 + `window.aiptag` AdinPlay 런타임 어댑터, `경영`/`배치`/`정산서(조건부)` 진입 버튼, 직렬화 크기 한도 유지.
  - **후속 레이아웃 보완 (`5ca6133`)**: 데스크톱 `직원` 시트 카드 가로 오버플로우 및 정원 배지 겹침 수정(`.tv2-grid.is-staff` + 세로 헤더 스택).
  - **UI 타이포그래피·이름표·라벨 다듬기 (`app/cafe.html`·`tycoon-v2.css`·`tycoon-v2.js`)**: ① 검은색 주요 CTA와 일반 버튼 혼용 시 버튼 폰트(`Noto Sans KR`) 일괄 통일, ② `.mono`가 `#tv2-clock`·숫자 필에 폰트 혼선을 주던 점 해결(`body.tycoon-v2-mode .mono`를 본문체+`tabular-nums`로 지정, `.tv2-lv-badge`만 포인트체 유지), ③ 사장님 이름표 검은 캡슐 제거 및 앞쪽 칭호 배지(`얼리 테스터` 등) + 흰색 아웃라인 이름(`paint-order: stroke fill`), ④ 하단 탭 `옷장` → `사장님` · 시트 제목 `사장님 정보 · 꾸미기`로 변경, ⑤ `동물 아르바이트 채용` → `아르바이트 채용` 정리. (`node --test tests/*.test.mjs` 269/269 통과 · 데스크톱 `1280×800` 브라우저 실사 확인 완료)
- **`fix/tycoon-qa3-overhaul`** (2026-12-04, 사용자 승인으로 `main` 병합 · 운영 배포 — Phase 1·2·3 및 확장 검수 A1~A9)
  - **Phase 1 (P0)**: `tycoon-guide.mjs` 보상 골드(`+20G`/`+10G`)를 `ledgerIncome(state, "quest")`에 기록해 `outsideLedger −230G` 누락 제거; `recordOutsideCash()`로 모든 영업 외 현금 출입(가구·PC업글·알바·교육·인테리어·2층·백업·간식·대출)을 `outsideItems`로 항목화해 장부에 풀어 표시; `computeFixedCosts()`에 상권/특성 할인 태그(`rentFactors`/`powerFactors`) 노출; `showLedgerModal()`에서 실시간/정산 잔고 브리지를 먼저 보여주고 `Enter` 확정/`Escape` 닫기 및 `#tv2-ledger-next` 기본 포커스; `maxGuests` 기본 상한 `2→3` + 입장/착석(`entering`/`sitting`) 손님 기준 스폰 판정; `newStoreRentFactor` 4일 완화 `[0,0,0.4,0.8]` + 초반 일급·`guild` 비용(`700G`) 하향 + `offPeak: 8.8` (couple `1800G`); `isOverlayOpen()`에서 `closing` 잠금 제거(Audit A1).
  - **Phase 2 (P1)**: 알바 이동 속도 상향(`84~92`), 작업 후 3초 대기(`idleTimer`), `cat_server` VIP·저만족 손님 우선 및 이동 중 주문 만족도 감소 `0.35×` 완화, 3D `"이동 중"` 배지; 조리 `COOK_QUALITY.miss.sound="miss"` 및 `perfectRange` 완화(`[39,61]`), WebAudio 게인 `0.13`, 3모드 `.tv2-cook-timer-bar`, 팝/쉐이크 피드백·`850ms` 닫기·조리 직후 4초 코치 카드 유예·`theme` 힌트 `prep` 이동; 배지 히트박스 `52px` + `tapStart.hit` 폴백 + 스마트 카메라 임계값; 겹침 없는 `.tv2-toast-stack`(최대 2개); 독 오해 배지 3종 제거(Audit A4) 및 클릭 가능한 `#tv2-taskbar` 바로가기 필 추가; `경영` 탭 내 요금제/프로모션 상단 배치; `STYLE_GUIDE.md` §6 은은한 저채도 파스텔 포인트(5% 이내) 반영.
  - **Phase 3 (P2 + 확장 검수)**: 주민 4종 추가(총 14종) 및 착석·입장 중 `townId` 중복 방지; 잠긴 구역 외곽 경계바/안전콘 보강; 온보딩 배경 블러 `1.5px` 완화; `rollCheckoutTip()` 공용화 및 수동 정산 완료 시점으로 `satSum`/`satN` 지연 반영(Audit A2/A3); 실버 미션 `s_perfect10`/`s_cogs38`/`s_noise0` 현실화(Audit A5); `link-create` 전 `syncCloud("save")` 성공 확인(Audit A7); `63석` 표기 통일(Audit A9).
- **`fix/tycoon-qa-followups`** (2026-12-04, 운영 배포)
  - 정산 커밋 `cb6801e`를 포함한 `f2234b4`를 배포했다. [Actions 47255280742](https://github.com/ddthing/neon-pcbang/actions/runs/47255280742/attempts/2)에서 운영 로그인과 게임 파일 해시 검증까지 통과했다. 첫 실행에서 `tycoon-economy.mjs`가 이전 배포 파일과 일치해 검증이 실패했다. 운영 사이트 HTTP 200 및 파일 70개 일치를 확인한 뒤 재실행이 성공했다.
  - 잠긴 구역과 경계에 걸치는 가구를 차단한다. 기존 잠긴 구역의 가구는 회수하고 저장에 기록된 지불액을 환불한다. 구형 가구는 카탈로그 가격을 쓰고 기본 제공 가구는 무료로 처리한다. 개방 구역의 빈 증설 자리는 가구 배치가 가능하며 좌석을 증설하기 전에는 가구를 옮겨야 한다.
  - 미수령 달성 미션은 정산에 포함한다. 첫날 안내의 선택 단계는 2일차에도 이어진다. 조리는 최대 8–10초 동안 영업 시간을 멈추고, 결과를 표시한 뒤 같은 주문을 서빙한다. 직접 서빙과 자동 서빙은 같은 매점 매출 장부를 쓴다.
  - 개업 첫 3일의 좌석 청소 발생률을 65%에서 40%로 낮췄다. 다음 날에는 빈자리를 정리하고 시작한다. 세 가지 시드의 방치 시뮬레이션에서 영업일마다 손님이 입장했고 폐업은 7–9일차에 발생했다. 일반 플레이 정책은 세 시드에서 8일차까지 흑자를 유지했다(2일차부터).
  - 경영·배치 좌석 수의 기준을 통일했다. 전일 실적을 기준으로 매출·이탈 미션의 목표를 정한다. 랭킹은 같은 매장 ID가 담긴 복수 저장 중 최신 것만 집계한다. 매장 ID가 없는 기존 랭킹에서 이름만 같은 행은 동일 가게로 판단할 수 없다.
  - 청소·주문·계산 대기 배지, 청소 완료 표시, 대출·폐업·초기화 확인창, 시트 간 이동, 카메라 복원, 옷장 방향, 이벤트 선택 시간과 조작 문구를 정리했다. 실제 브라우저 입력에서 효과음이 시작되도록 연결했다.
  - 테스트 240/240 및 `npm run build` 통과. Edge 정적 미리보기에서 모바일 미션 수령·시트 이동·초기화 취소, PC 스페이스/마우스 조리와 매점 매출, 정산 미션 보상과 대출 취소, 말풍선 클릭으로 손님 정산·청소, 우클릭 회전과 정산 후 복원, 이벤트 타이머와 탭 정지 후 복귀를 확인했다.
- **`fix/tycoon-day-settlement`** (2026-12-04, QA 수정 통합본으로 운영 배포): 자정·조기 마감 직후 정산 대기를 저장한다. ESC·배경·「나중에」로 닫을 수 있고 새로고침 뒤에도 HUD의 「정산 다시 열기」로 돌아온다. 영업 중 HUD에 「영업 종료」를 노출하며 조기 마감은 확인 후 진행한다.
  - 손익계산서 맨 아래에 시작 잔고, 순이익, 장부 밖 골드 변동, 정산 후 잔고를 표시한다. 시작 잔고 정보가 없는 저장은 현재 잔고와 정산 시 지급·차감 내역으로 설명한다. 마이너스 이자는 차감 전 잔고를 표시하고, 느긋 모드 부채 조정도 최종 잔고에 포함한다.
  - 테스트 233/233 및 `npm run build` 통과. Edge 정적 미리보기에서 자정·조기 마감, 새로고침, 키보드·배경·버튼 닫기, 모바일 390×844, 중복 확정, 대출 사용 후 폐업을 검증했다. 보고된 3일차 원본 세이브는 확보되지 않아 269G 장부 밖 변동은 별도 세이브로 검증했다.
- **`feat/device-link`**: 기기 연결 코드(폰·PC 이어하기). 테스트 228/228 · 빌드 통과. **2026-12-03 사용자 승인으로 `main` 병합(fast-forward 3316bbb) = 운영 배포 (Actions 47089657216 성공).** 운영에서 새 모듈 서빙, GET 랭킹, POST `peek`, 저장 없는 기기의 `link-create` → `nosave`(= 운영 D1에 새 테이블이 만들어짐)까지 확인. 실제 폰·PC 두 기기로 코드를 주고받는 것은 사용자 확인 필요. 계획 0~3단계와 충돌 규칙을 모두 구현했다. 만든 것·계획과 달라진 점·검증 범위는 [docs/device-link-plan.md](../docs/device-link-plan.md) 8장. 요약: 기기 ID를 주소에서 뺌(POST `load`), 시작할 때 서버 저장 확인(빈 기기면 서버 가게로 시작), 다른 기기가 더 진행했으면 칩(「그 가게 불러오기」/「이 기기 걸로 계속」), 오래된 저장은 서버가 거절(409 `stale`), 설정 → 「다른 기기에서 이어하기」에서 6자리 코드(10분·1회용·10회 틀리면 15분 차단), 개업 카드에서 코드 입력. 로컬 D1 서버에서 두 기기 흐름을 실제로 진행해 확인. 
- **`chore/remove-guest-pc-shell`**: 더 이상 열 길이 없는 옛 손님용 PC 화면 코드 정리. 테스트 219/219 · 빌드 통과. **2026-12-03 사용자 승인으로 `main` 병합(fast-forward da59a15) = 운영 배포 (Actions 47065752972 성공).**
  1. **삭제**: `app/cafe.html`의 손님용 PC 바탕화면(`#pc-desktop`)·게임 런처(`#pc-launcher`)·바탕화면 설정·책상 꾸미기 상점·집중 모드·매점 2.0·간식 쏘기·주문표·단골 쿠폰 대화상자(약 240줄). `public/app.js`는 590줄 → 50줄: 집중 타이머·일일 미션(`cafe-mission`)·책상 소품 상점(정의된 적 없는 `cafeSpendPoints`/`cafeEarnPoints`를 부르던 죽은 코드)·런처·시계를 걷어내고 미니게임 지연 로더만 남겼다. `cafe-lucian.js`의 런처 필터(`mountLauncher`, #292)와 그 CSS, `public/wallpaper.js`, 안 쓰는 이미지 `pc-wallpaper-cozy.png`·`sprites/launcher-icons.png` 삭제.
  2. **새 진입점**: `window.cafeOpenGame(id)`(app.js). 오락기 시트(`tycoon-v2.js` `renderArcadeSheet`)가 숨은 런처 버튼을 대신 누르던 방식 대신 이 함수를 직접 부른다. 게임 창 열기·처음 한 번 지연 로딩·로딩 중 inert/aria-busy·실패 문구는 그대로.
  3. **검증**: `minigames-renewal`·`tycoon-arcade-settings`·`upgrade-v2` 테스트를 새 구조로 갱신(옛 대화상자·`data-open` 버튼이 다시 생기면 실패). 정적 미리보기에서 11종 모두 `cafeOpenGame`으로 열림·로딩 완료 확인, 화면 가장자리 「오락기」 → 라벨 → 시트 → 솔리테어 카드 클릭으로 실제 열림 확인. 404는 정적 서버에 없는 `/api/tycoon`뿐.
  4. **남은 것**: `pc.css`·`cafe-interface.css`에 `#pc-desktop`·`.pc-launcher`용 규칙이 일부 남아 있다(대상이 없어 화면에 영향 없음. 미니게임 규칙과 한 파일에 섞여 있어 이번엔 손대지 않음).
- **`feat/arcade-edge-marker`**: 좁은 화면에서 오락기 찾기. 테스트 219/219 · 빌드 통과. **2026-12-03 사용자 승인으로 `main` 병합(fast-forward 1688454) = 운영 배포 (Actions 47061841677 성공).** 오락기 코너가 카메라 밖이면 화면 가장자리에 「◀ 오락기」 표시(`drawArcadeEdge`, `tv3-edge is-arcade`), 누르면 바로 오락기 시트. 영업 준비 중에만 띄운다(영업 중 가장자리는 주문·청소 화살표 자리). 작업 화살표와 겹치지 않게 아래쪽에 둔다. 510×766 미리보기에서 표시 확인 → 탭 → 시트 열림.
- **`feat/boss-arcade`**: 휴식 오락기를 설정에서 매장으로 옮기고 설정·라이선스 정리. 테스트 218/218 · 빌드 통과. **2026-12-03 사용자 승인으로 `main` 병합(fast-forward 5b64a03) = 운영 배포 (Actions 47060072912 성공).**
  1. **문제 (사용자 지적)**: 설정 → 「사장님 휴식 오락기」가 예전 손님용 PC 바탕화면(`#pc-desktop`, 픽셀 화풍)을 그대로 열었다. 좌석 관리·이용 시간·자리 반납·흡연구역·간식 쏘기·따로 노는 150G 지갑과 미션 등 사장님과 무관한 기능이 섞여 있어 어떻게 쓰는지 알 수 없었다. 설정에는 오픈소스 크레딧이 줄줄이 붙어 있었다.
  2. **수정**: 매장 입구 왼쪽 오락기 코너(캐비닛 2대)를 누르면(라벨 「휴식 오락기」 포함) 새 「사장님 휴식 오락기」 시트가 열린다 — 미니게임 11종 카드만(`ARCADE_GAMES`). 게임은 `#pc-launcher`의 기존 `[data-open]` 버튼을 대신 눌러 불러온다(app.js 로더 재사용). 게임 창이 열려 있으면 매장 시간이 멈추고(`isAutoPaused`), 키 입력이 사장님 이동·단축키로 새지 않는다(ESC는 게임 창만 닫음, 원래는 설정까지 열렸다). 게임 창 테두리·제목·닫기 버튼은 HUD 톤(둥근 22px·중립 테두리·마비옛체 제목)으로, 게임 안쪽은 그대로. 설정 제목은 「게임 설정」, 오락기 버튼 삭제, 크레딧은 맨 아래 「오픈소스 라이선스」 작은 링크 → 별도 시트(three.js MIT·Noto Sans KR OFL·마비옛체·README 링크, 「← 설정으로」). three.js MIT 문구는 `vendor/three/three.min.js` 첫 줄에 있다.
  3. **검증**: `tests/tycoon-arcade-settings.test.mjs` 4개 + `minigames-renewal` 갱신. 정적 미리보기: 11종 모두 열림(대국장은 AI 대국 가능), 1280×800에서 라벨 클릭 → 시트 → 블록 드롭 열림, ESC로 게임만 닫힘, 설정·라이선스 시트 확인.
  4. **남은 점**: 좁은 화면(모바일 기본 카메라)에서는 오락기 코너가 화면 왼쪽 밖이라 끌어서 봐야 보인다. `#pc-desktop`·책상 꾸미기·집중 모드·손님 미션 코드(app.js·cafe.html)는 더 이상 열 길이 없지만 아직 남아 있다(정리 후보).
- **`feat/first-start-guide`**: ③ 첫 시작 안내. 테스트 214/214 · 빌드 통과. **2026-12-03 사용자 승인으로 `main` 병합(fast-forward 7f72417) = 운영 배포 (Actions 47057491444 성공).**
  1. **흐름 (`public/tycoon-guide.mjs` 새 모듈)**: 개업 카드 「오픈」(`#tv2-ob-open`)에서만 `startGuide` → `state.guide`. 기존 세이브·v2 이전·재개업(`startNewStore`)에는 안내가 없다. 단계: 영업 시작(필수) → 주문 처리 +20G → 빈자리 청소 +10G → 가구 옮기기 하트 +5 → 첫 정산(필수). 주문·청소·가구는 선택 — 해 보면 체크되고, 정산 확정만 누르면 안내가 끝난다(방치 첫날 테스트로 확인).
  2. **판정**: 매 틱 `updateGuide`가 상태에서 다시 계산(영업 단계, `stats.served/cleaned` 시작값 대비, 가구 위치 서명 변화, 날짜·`meta.stats.days`). 보상은 `done[id]`가 없을 때만 → 매 틱 호출·새로고침에도 한 번. 장부를 비우는 `completeDay`와 무관하게 누적 통계로 본다.
  3. **가리키기**: 오늘의 미션 필 바로 아래 안내 칩(단계 5개 + 할 일 한 줄 + 건너뛰기). 누를 곳에 `is-nudge` 차콜 링 — 영업 시작 버튼, 주문·VIP 말풍선 중 첫 번째, 구역 청소 말풍선, 독 「배치」 탭과 시트 「꾸미기」 버튼, 장부 「정산 확정」. 렌더러 옵션 `nudge`("order"|"clean"). 첫 주문 전에는 꾸미기를 권하지 않는다(꾸미기는 시간을 멈춰서 첫 손님이 오는 사이에 권하면 어색). 꾸미기 모드·2층에서는 칩이 숨는다. 안내 중에는 코치 카드가 쉰다.
  4. **보상 규모**: 골드 합계 30G. 시드 80회 직접 처리 첫날 수입 368~714G의 4~8%, 실제 화면에서 반쯤 손댄 첫날(수입 152G)의 20%. 처음 50G로 잡았다가 실제 첫날 152G에서 33%가 나와 줄였다. 방치하면 골드 보상 없음.
  5. **검증**: `tests/tycoon-guide.test.mjs` 10개(새 매장만·재개업 없음, 영업 시작, 보상 1회, 초점 순서, 러그 옮기기, 방치 첫날도 정산에서 끝, 건너뛰기, 저장·불러오기 후 중복 지급 없음, 보상 예산, UI 연결). 정적 미리보기에서 저장을 비우고 개업 카드부터 정산까지 실제로 진행: 칩 0/5 → 영업 시작 클릭 → 빗자루 말풍선 링·클릭(골드 지급 확인, 보상을 줄이기 전이라 +20G) → VIP 주문 말풍선 링 → 배치 탭·꾸미기 버튼 링 → 장부 정산 확정 링·클릭 → 「첫날 완료!」, 2일차 칩 없음. 조리 미니게임은 자동 클릭으로 붓기가 안 돼서 주문 완료만 상태로 대신 처리했다.
- **`feat/shop-floor-flow`**: 1층 인테리어·동선 1차. 테스트 204/204 · 빌드 통과. **2026-12-03 사용자 승인으로 `main` 병합(fast-forward cc1fbe9) = 운영 배포 (Actions 47055708314 성공).**
  1. **문제 (측정 `findPath`)**: 열린 구역마다 서서 걷는 높이의 파스텔 난간이 있었지만 길찾기는 난간을 막지 않았다. 그래서 손님과 사장님이 난간을 그대로 뚫고 지나갔다. 1인석+길드에서 주요 동선 23개 중 13개, 전체 해금 시 63개 중 48개였다. 모서리에 짧은 난간만 남겨도 63개 중 15개가 뚫렸다. 또 1인석 민트 깔개가 구역 전체를 덮어 사 놓은 바닥재가 1인석에서만 보이지 않았다.
  2. **수정 (`public/tycoon-renderer.js`만, 엔진·저장 스키마 손대지 않음)**: ① 열린 구역 난간 → 바닥에 박힌 구역색 띠 4줄(폭 0.16, 높이 0.02). 잠긴 구역 펜스는 실제로 막혀 있으니 그대로. ② 1인석 민트 깔개 제거(화분은 유지). ③ 책상: 키보드 하나 → 어두운 장패드 + 크림 키보드 + 흰 말랑 마우스. ④ 계산대: 픽업 쟁반 + 호출 벨, 포스 뒤 요금판(기둥 + 자두색 판 + 빛나는 면 + 색 줄 3개, 클릭 = 계산대). ⑤ 입구 오른쪽 매장 앞 PC 돌출 간판(양면 모니터 아이콘, 밤에는 화면이 빛남).
  3. **검증**: `tests/tycoon-shop-floor.test.mjs` 3개(구역 난간 없음·띠 4줄, 민트 깔개 없음, 간판·요금판). 정적 미리보기 화면 확인(준비 단계 1인석+길드, 전체 해금). 렌더 비용: 1인석+길드 draw call 43 · 삼각형 114k, 전체 해금 44 · 127k.
- **`fix/zone-clean`**: 구역 청소(빗자루 ×N) 버그 수정. 테스트 201/201 · 빌드 통과. **2026-12-03 사용자 승인으로 `main` 병합(fast-forward cba925a) = 운영 배포 (Actions 47053829921 성공).**
  1. **원인 (엔진 재현 `stepSimulation`)**: ① 영업 준비·마감·일시정지 중에는 `stepSimulation`이 작업 처리 전에 반환해서, 빗자루를 누르면 사장님이 자리까지 걸어가 **청소하지 않고 서 있었다**(작업이 영원히 남음). ② 영업 중에도 한 번 누르면 **한 자리만** 치우고 멈췄다(3자리 중 2자리 남음). 이어서 E/Space나 좌석 탭으로 치우려 하면 `findNearestInteractable` 우선순위(수리 > 주문 > 정산 > 청소 > 대화) 때문에 옆 손님 주문이나 대화로 넘어갔다 — 제보된 증상. 이동 중 새 주문이 생겨도 엔진이 작업을 바꾸지는 않았다(재현 결과).
  2. **수정 (`public/tycoon-engine.mjs`)**: `assignZoneClean(state, zoneId)` / `zoneCleanTarget` 추가 — 작업에 `zoneId`를 달아 한 자리를 치우면 같은 구역의 가장 가까운 「손님 없는 더러운 자리」로 이어 가고, 없으면 끝. 청소 처리(`stepBossClean`)를 단계 검사 앞으로 옮겨 준비·마감·일시정지 중에도 동작. 그사이 직원이 치웠거나 손님이 앉은 자리는 건너뛰고 보상은 실제로 치운 자리만. 사장님에게 다른 지시(이동·주문·수리·키보드)를 하면 작업이 바뀌며 구역 청소가 풀리고 저절로 재개되지 않는다. UI(`tycoon-v2.js`)는 빗자루 클릭을 `assignZoneClean`으로 넘긴다.
  3. **검증**: `tests/tycoon-zone-clean.test.mjs` 6개(영업·준비·마감 각각 3→2→1→0 + 옆 구역 유지 + 보상 3회, 직원·손님 건너뛰기, 새 주문에 안 끌려감, 주문 직접 지시 시 해제·미재개, UI 연결). 정적 미리보기 준비 단계에서 실제 클릭으로 길드 ×3 → 2 → 1 → 0, 배지 사라짐 확인.
  4. **참고**: 브라우저 창이 가려져 있으면 프레임이 거의 안 돌아서 배지 클릭 영역이 이전 카메라 위치에 머문다(줌 직후 클릭이 엉뚱한 곳에 맞음). 실제 플레이에선 해당 없음.
- **`feat/zone-unlock-order`**: 구역 해금 순서를 계산대에서 가까운 순으로. 테스트 195/195 · 빌드 통과. **2026-12-03 사용자 승인으로 `main` 병합(fast-forward 8fee514) = 운영 배포 (Actions 47051893274 성공).**
  1. **문제**: 첫 해금이던 1인 부스가 계산대에서 평균 29칸으로 여섯 구역 중 가장 멀었다(스타터 12칸). 직원이 없는 초반에 사장님이 가장 먼 구석까지 왕복했다. 계산대 기준 평균 거리: 길드 14.9 · VIP 22.3 · 아일랜드 23.9 · 커플 25.5 · 1인 29.2칸.
  2. **변경**: 위치는 그대로, 순서만 길드 900G → 커플 1,600G → 1인 부스 2,600G → 아일랜드 4,200G → VIP 7,000G (`BALANCE.zoneCost`, `ZONES` 배열 순서 = 해금·카드 순서). 1인 부스는 소음에 가장 예민해서(허용 1) 길드·아일랜드와 떨어진 왼쪽 끝 자리가 맞으므로 위치 교체는 하지 않았다.
  3. **밸런스 (runLong 5시드×40일, 이동 시간 미포함)**: 완벽 플레이 10일 잔고 1,307 → 1,739G, 30일 잔고 17,473 → 15,789G, 해금 날짜 2·3·8·13·19일(기존 2·5·9·13·18일), 1호점 격파 7일 그대로. 절반 플레이 1호점 격파 10 → 11일, 폐업 0. 길드-1인-커플, 길드-VIP-… 순서도 비교했지만 거리 순서인 이 안을 택했다.
  4. **테스트**: `tests/tycoon-zone-order.test.mjs`(비용 오름차순 + 초반 세 구역이 계산대 기준 가까운 순, 첫 해금 < 20칸), `tests/tycoon-v2.test.mjs` 첫 해금을 길드로. 기존 세이브는 연 구역이 그대로라 영향 없음.
- **`feat/tycoon-decorate-mode`** — ② 꾸미기 모드. **2026-12-03 사용자 승인으로 `ddthing` 계정에서 `main`에 병합(`fd25e5b`)해 운영 배포 완료**. [Actions 47035307191](https://github.com/ddthing/neon-pcbang/actions/runs/47035307191) 성공. 운영 HTTP 200 및 변경된 게임 파일 7개의 SHA-256 일치 확인.
  1. **편집 흐름** — 배치 시트 「꾸미기」 또는 기존 가구 카드에서 시작한다. 영업 시간이 멈추고 월드 배지가 숨는다. 1칸 격자, 유효/불가 미리보기, 마우스 R 또는 「회전」, 탭으로 칸 선택 후 「놓기」를 사용한다. 기존 가구는 3D 모델을 눌러 선택한다. 편집 종료 시 카메라와 보기 설정을 복원하고, 모바일에서 코치·이벤트 카드가 편집 바를 덮지 않게 했다.
  2. **회전 전파** — `tycoon-pathfind.mjs`의 `furnitureFootprint`가 좌상단 앵커의 가로·세로 칸을 결정한다. 엔진의 배치·증설 검사, 길찾기, 방음, 3D 본체·고스트가 사용한다. 방향을 두 캐시 키에 포함한다. 일반 가구는 캐릭터가 서 있는 칸을 막을 수 없고, 편집 확정 후 이동 경로를 다시 계산한다. 파티션은 예전처럼 통과 가능하다.
  3. **저장·가격** — 같은 UID로 무료 이동, 새 가구는 `rot`(0~3)와 `paidGold`를 저장한다. 새 구매의 환불은 실제 낸 골드의 60%를 내림한다. 새 매장의 기본 지급품과 쿠폰 가구는 0G, 지불 이력이 없는 구형 가구는 기존 정가 60%를 적용한다. 방향이 없는 세이브는 0으로 읽는다.
  4. **바닥·벽지** — `previewInterior`는 UI에서 렌더러에 전달하는 임시 견본이다. 마감재를 탭하면 시트가 접히며 바에서 다른 견본으로 바꿀 수 있다. 실제 구매는 「시공」에서만 엔진의 기존 시공 함수를 호출한다.
  5. **검증** — 단위 테스트 194개와 빌드 5단계 통과. 회전 후 길찾기 캐시와 방음 변화, 과거 세이브 방향 기본값과 쿠폰 환불을 테스트했다. 정적 미리보기 1280×800과 390×844에서 회전, 후보 선택만으로는 미결제, 구매, 이동 취소 및 확정, 판매, 바닥 미리보기 취소 및 시공을 확인했다. 후보 선택 중 정적 매장 재빌드도 없었다. 1920×1080과 390×844에서 벽지 시공 버튼 연타 시 한 번 결제, 새로고침 후 벽지와 가구 방향 유지, 지뢰찾기 첫 칸 열기를 확인했다.
  6. **③ 인계** — 즉시 처리 80회와 수동 처리 생략 80회를 비교했다. 모든 회차에서 주문·청소 기회가 있었고 수동 처리를 생략한 쪽은 전부 정산 전 400G 미만이었다. 계획서에 본 플레이에서 재현할 장면, 정산을 필수 흐름으로 두는 제안, 기존 첫날·재개업 세이브와 보상 중복 지급의 검수 기준을 기록했다.
- **`feat/tycoon-screen-cleanup`**: ① 화면 정리. **2026-12-03 사용자 승인으로 `ddthing` 계정에서 `main`에 병합(`68ed573`)해 운영 배포 완료**. [Actions 47031872514](https://github.com/ddthing/neon-pcbang/actions/runs/47031872514) 성공. 운영 게임 HTTP 200과 변경한 게임 파일 4종의 SHA-256 일치 확인.
  1. **청소**: 열린 구역에서 사용 중인 빈 좌석의 쓰레기를 구역당 빗자루 `×N` 하나로 표시한다. 화면 밖 화살표도 구역 기준이다. 말풍선을 누르면 해당 구역에서 가장 가까운 청소 대상 좌석으로 이동한다. 곰 청소부 고용 시 배지를 옅게 하고, 주문·VIP·수리는 계속 좌석마다 표시한다.
  2. **보기·증설**: 하단 독의 「보기」 버튼은 월드 배지와 해당 배지의 클릭 영역을 숨긴다. 토글은 저장하지 않는다. 증설 배지는 준비·마감 중 골드가 충분하고 배치 시트가 닫힌 경우에 표시한다. 마감 청소 중에는 작업을 먼저 표시하고, 겹치는 증설 가격표는 위아래로 옮긴다. 빈자리가 있을 때 이름·간판·증설 배지를 화면 배지 12개 안에서 표시한다.
  3. **밤**: 기존 NDS 매트 셰이더에서 매장 안은 따뜻하게, 거리 쪽은 서늘하고 어둡게 표현한다. 기존 창문·가로등 발광과 정전 조명을 유지한다. `STREET.store` 경계를 쓰므로 조명용 메시 추가가 없다.
  4. **검증**: 테스트 191/191 · 빌드 5단계 통과. 1280×800 줌아웃에서 마감 상태를 재현해 더러운 31석은 배지 12개, 63석은 9개, 보기 모드는 0개. 청소·증설 배지 겹침 없음, 실제 클릭·터치로 청소 작업 지정과 보기 복귀 확인. 낮·노을·밤·정전 캡처에서 7종 바닥을 한 매장에 적용해 비교했고, 밤에 원목·대리석·카펫을 구분할 수 있다. 동일 야간 화면 draw calls 48 · 삼각형 132,378. FHD·390×844에서 지뢰찾기 첫 칸 열기 성공, 정적 미리보기용 API/`world.js` 404 외 콘솔·런타임 오류 0건.
  5. **이전 문서 커밋**: GitHub Actions API에서 `448c88a` 실행 0건 확인. `deploy.yml`의 경로 필터 대상에 문서 변경 3건이 들어가지 않는다. 직전 운영 배포는 `13d8b6c`(Actions 47024821227, 성공)였다.
- **`feat/floor-wallpaper-shop`**: 바닥·벽지 상점. 테스트 190/190 · 빌드 · 캔버스 캡처 6종·실제 구매 클릭 확인. **2026-12-03 사용자 승인으로 `main` 병합(fast-forward 13d8b6c) = 운영 배포 (Actions 47024821227 성공).** 새 작업은 `main`에서 새 브랜치로.
  1. **규칙 (`public/tycoon-interior.mjs`, 순수 모듈)**: 새 매장은 전부 「기본 흰 타일」·「기본 흰 벽」. 바닥은 로비·복도(647칸) + 구역마다 따로, 벽지는 매장 전체. 바닥 7종(흰 타일 0 · 파스텔 200 · 원목 450 · 카펫 900 · 헤링본 1,400 · 테라조 2,500 · 대리석 4,000 / 데코 0~40), 시공비 = 기준가 × max(0.6, 칸/150). 벽지 6종(흰 벽 0 · 라벤더 300 · 스트라이프 700 · 물방울 1,200 · 원목 패널 2,000 · 별빛 3,200 / 데코 0~28). 흰 타일·흰 벽으로 되돌리기는 무료.
  2. **효과**: 인테리어 점수 += 연 구역+로비 바닥 데코의 칸 수 가중 평균 + 벽지 데코 (`computeDecorScore`). 카펫 구역은 소음 방출 ×0.85 (`floorEmitMult`, `tycoon-noise.mjs`).
  3. **세이브**: `state.interior = { floors: {areaId: style}, wall }`. 필드가 없는 예전 세이브는 `legacyInterior()` = 지금까지 보던 모습(로비 따뜻한 체크 · 구역 파스텔 · 라벤더 벽) 그대로. 모르는 값은 버림.
  4. **화면 (`public/tycoon-renderer.js`)**: `paintCell`(카펫·엇갈린 원목·헤링본 ±45°·테라조 조각·대리석 2×2 판+결·체크), `lobbyFloor`/`zoneFloor`, `shellWalls(…, wallStyle)` = `WALL_LOOK`(웨인스코팅 색·높이, 원목 패널은 허리 위까지, 스트라이프·물방울·별 무늬). 정적 재빌드 키에 interior 포함. 헤링본 전체 기준 draw calls 48 · 삼각형 14.6만.
  5. **UI (`public/tycoon-v2.js` `renderInteriorShop`)**: 건설 시트 소음 패널 아래 「바닥·벽지 시공」 — 구역 칩(현재 바닥 표시) → 바닥 카드 7장(CSS 견본·칸 수 반영 가격·데코), 벽지 카드 6장. 테스트 `tests/tycoon-interior.test.mjs`.
- **`feat/seat-rows-expansion`**: 좌석 열 배치 + 좌석 증설 구매. 테스트 183/183 · 빌드 · 캔버스 캡처·구매 클릭 확인. **2026-12-03 사용자 승인으로 `main` 병합(fast-forward) = 운영 배포.** 새 작업은 `main`에서 새 브랜치로.
  1. **열 배치 (`public/tycoon-engine.mjs` `ZONES`, `seatAt`/`seatList`)**: 구역 넓이 대비 좌석이 좌석당 20~43칸으로 3~5배 성겨 「책상이 덜렁 있다」는 지적. 기본 31석(id 그대로)을 실제 PC방처럼 나란히·등을 맞댄 열로 다시 놓음. 스타터 4열×등맞댐 2블록, 1인 부스 양쪽 벽 세로 책상 5칸씩, 커플 2인 쌍 2개×3줄, 아일랜드 2×2 팟 3개, VIP 4열×2줄, 길드는 원형 테이블 그대로.
  2. **증설 자리 (`extraSeats`)**: 구역마다 남는 열 = 앞으로 살 자리. 2석씩 구매, 최대 63석(길드 제외). `seatExpansionInfo/expandZoneSeats/activeZoneSeats/zoneSeatSlots/totalSeatExpansions`. 저장 필드 `seatExpansions {zoneId: 횟수}` (`normalizeV3`가 정리, 예전 세이브 = 0).
  3. **가격·효과 (`BALANCE.seatExpansion`)**: 비용 = unit × (1 + 0.5n), unit 스타터 500 · 1인 700 · 커플 800 · 아일랜드 1,200 · VIP 3,000 (전부 ≈22,000G). 1회 = 손님 유입 +2% + 동시 손님 상한 +1, 좌석당 전기 기본료·유지비 증가. **실측 근거**: 처음엔 「상한 +1」만 줬는데 40일 시뮬에서 상한에 닿는 시간이 0% (평균 동시 손님 10.7명, 상한 19) — 손님은 유입 간격이 막는다. 그래서 상한만 올리면 유지비만 늘어 후반 순이익이 1,167 → 535G/일로 손해. 유입 보너스 스윕(완벽 60일·시드 3개): 1.5% = 투자 회수 못 함(60일 잔고 −16,000G), 2% = 잔고 비슷(회수) + 중후반 순이익 상승, 2.5%↑ = 후반 순이익 두 배 가까이(「다 사는 날」만 앞당김) → 2%.
  4. **화면 (`public/tycoon-renderer.js`)**: 산 좌석만 그림(`activeZoneSeats`), 안 산 자리는 바닥 ㄱ자 테이프, 바로 다음 2석은 반투명 책상·모니터·의자(클릭 = 구매), 그 위 「+2석 ○G」 배지(영업 준비·마감 때만). 건설 시트 구역 카드에 「좌석 +2석 증설」 버튼 + 「현재/최대석」. VIP 러그·아일랜드 LAN 바를 새 열에 맞춰 옮김.
  5. **가구**: 열린 구역의 증설 자리에는 가구를 못 놓음(`canPlaceFurniture`, 책상 방향별 칸). 예전 세이브에 이미 그 자리에 가구가 있으면 구매가 「blocked」로 막히고 토스트로 안내(골드 안 나감).
  6. **함께 고친 것**: 좌석 수를 쓰던 곳(전기·유지비, 유입 가중, 경쟁점 매력, 소음 점유율, 위생 점검, 구역 손님 찾기, 길찾기 개방)을 산 좌석 기준으로. 테스트 3B는 좌석 좌표를 엔진 표에서 읽게, 경쟁점 장기전 「절반 플레이 1호점 ≥10일」은 한 시드(main에서도 9~10일로 흔들림) 대신 시드 5개 중앙값으로. 시뮬 `runLong({ expandSeats })` 옵션 추가(기본 끔).
  7. **다음**: 바닥·벽지 상점, 첫 시작 동선, 꾸미기 모드(그리드·R 회전) — 꾸미기 모드에서 증설 자리 미리보기와 같은 고스트 표시를 재사용할 수 있다.
- **`feat/street-layout`**: 거리 배치 재구성 · 좌석 간격 · 생동감 · 바닥 맞춤 · 매점 재배치(아래 1~15). 테스트 177/177 · 빌드 · 캔버스 캡처 확인. **2026-12-03 사용자 승인으로 `main` 병합(fast-forward) = 운영 배포.** 새 작업은 `main`에서 새 브랜치로.
- `feat/plushie-body-and-swatches`(2e31a39)는 이미 `main` 병합·운영 배포 완료.
- 배포 규칙: 새 브랜치에서 작업 → 테스트·빌드·브라우저 확인 → **사용자 확인을 받고** main 병합(= 운영 배포).

### 비판 점검 (2026-12-03, 사용자 지적: 시작 동선 불편 · 배경/인테리어 부족 · 이웃 건물이 도로 위)
고칠 순서: ① 거리 배치(이번 브랜치) → ② 첫 시작 동선 → ③ 인테리어 채우기 → (그다음) 꾸미기 모드(격자·회전).
- ② 시작 동선: 게임 화면 전에 창 2개(외형 5줄 + 이름 2칸, 동네) · 첫 화면에서 공사 구역이 8할 · 사장님이 입구 밖에서 시작 · 영업 시작 후 첫 30초 할 일 없음 · 모바일에 키보드 안내 `E` 표시 · 모바일 잠긴 구역 가격표가 크고 간판과 겹침.
- ③ 인테리어: 시작 구역은 책상 6개 + 민트 바닥 + 낮은 울타리뿐, PC방 소품(포스터·천장 조명·정수기·신발장·러그) 없음, 바닥이 전부 같은 체크무늬, 벽이 낮고 뒤·왼쪽에만.

### 이번 브랜치 변경 (`feat/street-layout`)
1. **거리 배치 표 `STREET` (`public/tycoon-renderer.js`, export)**: 매장·차도·보도·골목·건물 자리(lots)·경쟁점 자리를 씬 단위 사각형 한 곳에. 원인이던 손 좌표 상자(오른쪽 뒤 건물 x 20~34가 옆 보도 26~31·차도 31~38을 덮음)를 없앰. 도로·보도는 ±300까지, 교차로 차선 비움, 연석은 차도에 닿는 모든 보도 가장자리, 옆 차도 횡단보도 추가.
2. **이웃 가게 `streetShop()`**: 뒷골목 상가(꽃집·편의점·분식집·세탁소) + 왼쪽 골목(주택·카페·학원) + 두 번째 줄 아파트 5동. 줄무늬 차양·간판 업종 아이콘(글자 없음)·진열창·위층 창/발코니·카메라 쪽 옆면 창·옥상 물탱크/실외기, 밤엔 창 조명.
3. **소품**: 옆 보도 버스 정류장, 옆 차도 건너 작은 공원(생울타리·나무·화단), 길 건너 가로수, 상가 뒤 나무 줄.
4. **카메라**: 정사영 카메라 거리 60 → 220, far 400 → 700. 모바일 세로 최대 줌아웃에서 화면 아래 땅이 근평면에 잘려 빈칸이 보이던 문제(기존부터 있던 것) 해결. 잔디 바닥 190×180 → 600×600.
5. **테스트**: `tests/tycoon-renderer-3d.test.mjs`에 「건물이 차도·보도·골목·매장·다른 건물과 겹치지 않음」 + 경쟁점 자리 = `RIVAL_X/Z` + 손 좌표 상자 금지 (177/177).
6. **측정**: 1280×800 줌아웃 draw calls 41 · 삼각형 9.4만 (모바일 한도 150 / 30만 이내). Raycaster 좌석 선택 정상.
7. **좌석 간격 통일 (`seatLayout`, `CHAIR_GAP = 0.5`)**: 의자를 엔진 좌석 좌표(손님이 걸어가는 지점)에 두던 탓에 책상~의자 간격이 0.1~1.48칸으로 제각각이고 1인 부스·길드는 비스듬했다. 이제 의자는 책상 정면 축에 똑바로, 모든 좌석 같은 간격·책상 가운데 정렬 (테스트가 검사).
8. **길드 원형 테이블 (`GUILD_TABLE`, `guildSeatLayout`)**: 엔진의 길드 책상 사각형이 서로·테이블과 겹쳐 있어, 둥근 테이블 가장자리에 모니터 5대 + 바깥에 의자(같은 간격)로 다시 그림. 저장·엔진 좌표는 그대로.
9. **인테리어 디테일**: 의자 밑 둥근 러그(구역별 색 `ZONE_RUG`), PC Lv.2부터 책상 옆판 헤드셋, 1인 부스 칸막이 벽 + 스탠드 조명(밤에 켜짐), 구역 모서리 화분·휴지통(책상·의자와 안 겹치는 모서리만).
10. **생동감**: 보도를 걷는 행인 6명(두 줄, 반대 방향, 앞 보도 → 모퉁이 → 옆 보도), 차선마다 자동차 1대(교차로 통과 시각을 서로 다른 칸에 둬 겹치지 않음, 밤엔 전조등), 게임 중인 손님 키보드 위 눌린 키 불빛.
11. **측정(전 구역 개방·영업 중)**: draw calls 47 · 삼각형 13.9만 · 프레임 CPU 평균 ~1ms.
12. **바닥·벽 맞춤**: 구역 바닥 색을 16px 타일 단위로 칠하던 탓에 칸막이와 최대 0.65칸 어긋나 색이 칸막이 밖으로 새거나 모자랐다. 이제 구역·매점 바닥은 사각형에 딱 맞는 판(`zonePlate`, 체크 무늬는 구역 원점부터, 줄눈색 `ZONE_GROUT`)이고 그 아래 나무 타일은 생략. 오른쪽 보도 `x0` 26 → 25.55 (외벽 바깥면에 붙여 잔디 틈 제거).
13. **매점 재배치 (엔진 좌표 변경 — 사용자 승인)**: `KITCHEN_ANCHOR` (512,486) → (488,472). 길찾기는 매점 상자를 막고 **서쪽 입구 한 줄(ty29, tx29~31)만** 연다(북쪽 출입구 제거). 계산대(`COUNTER_CHECKOUT_POINT`, 상자 바로 서쪽) ↔ 조리 위치 경로 **144px → 36px**, 스타터 좌석 → 조리 76~243px(전 95~276). 화면: 북쪽 = 홀을 보는 픽업 카운터, 서쪽 끝 = POS 계산대, 남쪽 = 조리 라인(스토브 3구 `STOVE_POINT`·도마·컵라면), 동쪽 끝 = 유리 냉장고, 주방 흰·연분홍 체크 바닥 + 통로 매트, 입구 → 계산대 러너와 줄 발자국. 테스트 3A를 서쪽 입구/짧은 경로/픽업대 막힘 검사로 교체.
14. **측정(전 구역 개방)**: draw calls 45 · 삼각형 13.1만 · 프레임 평균 1.5ms. 177/177, 빌드 통과.
15. **다음 제안(미착수)**: 바닥·벽지 상점(흰 바닥에서 시작 → 색·무늬 바닥을 사서 꾸미기 점수, 카펫은 소음 감소), 첫 시작 동선(온보딩), 꾸미기 모드(그리드·R 회전·고스트 미리보기).

### 이번 브랜치 변경 (`feat/plushie-body-and-swatches`)
1. **캐릭터 몸 퀄리티 추가 개선 (`public/tycoon-renderer.js`)**: `STYLE_GUIDE.md` §1(NDS 매트 셰이더, Smooth Shading, `flatShading` 금지, 공유 지오메트리/인스턴싱) 준수.
   - **종별 몸 실루엣 (`SPECIES_BODY`)**: 11종족별 가로·세로·깊이 비율 및 팔/발/꼬리 앵커 차별화 (예: 곰·펭귄은 통통, 고양이·기린은 날씬/키 큼).
   - **꼬리 형태 개선 (`createPlushTailCurveGeometry`, `tailParts`)**: 뒤로 부드럽게 뻗어 올라가는 공용 곡선 꼬리(`tailCurve`)로 고양이·호랑이(줄무늬 마디 포함)·강아지·생쥐·기린(끝 털술 포함) 꼬리 개편, 다람쥐 복슬 꼬리·펭귄 짧은 꼬리·돌고래 수평 지느러미 보완.
   - **옷 종류별 3D 디테일 (`outfitDetailParts`)**: 16종 의상(`lookForAvatar` 의 `outfitStyle`/`outfitSub` 전달)에 맞춰 멜빵 끈·단추·포켓, 후드 카라·끈·캥거루 포켓, 우비 플랩, 교복·아이돌 세일러 칼라·타이, 잠옷·요리사 카라/더블단추, 겨울·크리스마스 퍼 트리밍·토글, 요정 꽃잎/보석, 피크닉 허리리본, 캠핑 스카프 등을 추가.
   - **앉았을 때 발바닥 젤리 패드 (`createPawPadTexture`, `sole`, `paw_pad`)**: 동물 종족이 의자에 앉아 발을 들었을 때 발바닥 앞면에 핑크 봉제 젤리 패드(메인 패드 1 + 발가락 콩 3)가 보이도록 추가.
2. **표정·모자·악세사리 옵션 줄 견본 (`public/tycoon-renderer.js`, `public/ui-icons.mjs`, `public/tycoon-v2.js`, `public/tycoon-v2.css`)**:
   - `drawCuteFace` 공용 함수 추출 → 온보딩·옷장 **표정** 줄에 종 피부색 바탕 위 2D 얼굴 캔버스 견본(`.tv2-ob-swatch.is-face`) 표시.
   - `ui-icons.mjs`에 `none_slot` 및 `acc_*` / `hat_*` 로우폴리 벡터 아이콘 18종 추가 → 온보딩 **악세사리** 및 옷장 **모자**·**악세사리** 줄에 아이콘 견본(`.tv2-ob-swatch.is-icon`) 표시.
3. **검증**:
   - `node --test tests/*.test.mjs`: **176 / 176 통과** (체형·꼬리·의상·젤리 패드·표정/아이콘 견본 계약 2건 추가).
   - `npm run build`: 5단계 빌드 통과.
   - 브라우저 QA (`http://127.0.0.1:8791/`, 데스크톱 `1280×800` 및 모바일 `390×844`): 온보딩 5줄·옷장 6줄 견본·곰(기본 멜빵) 정면·고양이(후드) 옆/뒷모습 곡선 꼬리·실영업 손님 착석 화면 확인, 비-API 콘솔/네트워크 에러 0건. (브라우저 샌드박스 정책상 게스트 JS `evaluate` 실행은 차단되어 캔버스 직접 주입 클로즈업 그리드·`window.tycoonV2.layerStats` 콘솔 수치는 미측정, 옷장 UI 회전·실영업 화면으로 검증함.)

### 이전 패스 커밋 (모두 `main` 병합·배포 완료)
| 커밋 | 내용 | 측정 근거 |
|---|---|---|
| a34ed8c | 공정한 개업: 두 등급 이상 모자란 게임 손님은 항상 돌아감, 개업 2일간 한 등급 모자라도 90% 돌아감 (`FIT.openingTurnAway`, `openingDays`) | 1일차 「렉」 손님 13~41% → 0~13%, 만족도 70~73 → 74~75 |
| 89c9ba1 | 카메라가 운영 중인 영역(연 구역 + 로비·카운터)에 맞춤, 구역 해금마다 줌아웃 (`setFocusRect`, `focusZoom`) | 새 매장 데스크톱 기본 줌 1.0× → 1.83× |
| 2254dd4 | 1일차 「첫 영업」 코치 카드(바로 시작 버튼) + 「영업 시작」 펄스 | |
| 6f72c12 | 모바일 정산서 「정산 확정」 버튼 하단 고정 | 390×844 에서 버튼이 화면 밖(top 839) |
| eaede68 | 시트·대화·요리·정산이 열려 있으면 코치 카드 대기 | |
| e965ebc | 오피스가 상권 조정 (임대료 ×1.1, 점심 ×1.55, 퇴근 ×1.45) | 50일 잔고 39k → 53k (주택 56k·학원 61k·대학 63k) |
| 02d3d8b | 운영 방식 특성 균형 (라면 매점 ×1.4, 박리다매 유입 ×1.2·체류 ×0.8) | 30일 누적 순이익: 라면 +29% → +13%, 박리다매 +24% → +16% |
| 4904721 | **홍보 캠페인** (경영 탭 경쟁점 카드 버튼, `startCampaign`, 600+600×레벨 G, 3일 매력 ×1.22, 2일 재정비) | 캠페인 없으면 만렙 매장도 3호점 33일간 못 이김 → 12~18일 |
| 61fb9a1 | 캐릭터: 몸 무늬를 몸통 표면 텍스처로(`drawBodyPattern`, 재질 `body_p0..5`), 기본 몸 배털·솔기, 봉제 발(평평한 바닥·발가락 박음선)·벙어리장갑 손 / 생성창·옷장: 옵션 이름 대신 견본+n/N, 무늬 ON/OFF 토글 제거, 모바일 미리보기 상단 고정 | 사용자 피드백(손발이 동그라미, 무늬가 따로 놂, 모바일 실시간 미리보기 불가) |
| fe76892 | 진행 기록 | |

### 사용자 요청/피드백 중 남은 것 (우선순위 순)
1. **장기 목표/프레스티지** (설계 결정 필요 · 사용자와 상의): 「자발적 폐업」을 「2호점 진출/프랜차이즈」로 재구성 + 성과 기반 영구 보너스. 살 수 있는 모든 것 합계 ≈ 66,000G 라 잘하는 플레이는 40~50일이면 다 산다.
2. 상권별 고유 이벤트(학원가 시험 기간·오피스가 회식), 시간대 요금제.
3. **사람이 직접 하루를 끝까지 플레이한 체감 확인은 아직 아무도 안 했다** — 수치는 전부 시뮬레이션.

### 검증·도구
- 테스트 `node --test tests/*.test.mjs` (175건, 장기 시뮬 포함 ~30초), 빌드 `npm run build`.
- 로컬 화면 `node scripts/dev/static-preview.mjs "$(pwd)" 8791` (초대 게이트 없이 타이쿤만, `/api/*` 404 는 정상).
- 밸런스: `node scripts/sim-balance.mjs long 50 7 [district]`, `long-half`, `noise 7 7`, 그리고 `runLong({ days, seed, play: "full"|"half", district, perk })` / `summarizeLong(rows)`.
- 렌더 계측: 브라우저 콘솔 `window.__THREE_GAME_DIAGNOSTICS__.sampleCanvas()` (색 엔트로피·엣지 밀도·대비·draw calls). 캐릭터 확대 확인: `(await import('/tycoon-renderer.js')).createChibiPreview(canvas).render(code, { look, dir, pose, framing: "full" })`.
- 탭이 가려지면 게임 루프가 느려진다 → 시간 빨리 감기는 `E = await import('/tycoon-engine.mjs'); E.stepSimulation(state, 0.1, now)` 반복.
- `public/`에 모듈을 추가하면 `tests/smoke-live-game.mjs`와 `tests/tycoon-v3-phase3.test.mjs` 이모지 목록에 넣는다 (`tests/module-registry.test.mjs`가 빠뜨리면 실패시킴). 시스템 이모지·특수 화살표(◀▶ 등)는 소스에 쓰지 말 것(테스트가 잡음).

---
## 이전 기록: 전면 개편 (`motoongpc_overhaul_spec.md`)

> 브랜치: `feat/motoongpc-overhaul` (main 에 push 하면 `.github/workflows/deploy.yml` 이 운영 배포하므로, 검증 후 사용자 확인을 받아 main 병합).

## 의도 / 제약
- 렌더러는 **NDS Soft Low-Poly Plushie (`STYLE_GUIDE.md` §1~§5)** 스타일 Three.js 아이소메트릭 3D 디오라마, UI는 **모던 미니멀 플로팅 HUD (`STYLE_GUIDE.md` §6)** 원칙을 따른다.
- **고정 타이포그래피**: 본문·일반 UI·수치 `Noto Sans KR`(`--font-body`) + 포인트 타이틀·간판·상단 매장명·배지·모달/시트 헤더·주요 CTA·플로팅 배너 **마비옛체(`MabinogiClassic`, `--font-accent`, `font-display: swap`)** 영구 고정.
- `AGENTS.md`·`GEMINI.md` 최상단에 3D 그래픽 및 UI 작업 시 루트 `STYLE_GUIDE.md` 필수 준수 지침 유지.
- 모바일 60fps: `MAX_PIXEL_RATIO = 1.5`, 지오메트리·머티리얼·텍스처 `shared()` 1회 생성·재사용, `InstancedMesh`(`Batch`), 프레임 루프 내 `new THREE.*` 금지, `dispose()` 완전 해제.

## 완료 (`feat/motoongpc-overhaul`)
### 1. 글로벌 고정 규칙 · 브랜딩 · 크레딧 정리
- **폰트 시스템**: `public/tycoon-v2.css`, `public/invite-entry.css`, `STYLE_GUIDE.md`, `DESIGN_SYSTEM.md`, `README.md` 에 `MabinogiClassic` (`font-display: swap`) + `Noto Sans KR` 분리 적용(`TtukttakGamja` 제거).
- **네이밍 통일**: `길모퉁이PC방` → `길모퉁이 PC방` (`app/cafe.html`, `lib/invite-gate.ts`, `public/lucian-motion.js`).
- **하단 크레딧 이관**: 인게임 우측 하단 `.tv2-page-credits` 푸터(`3D: three.js (MIT)`) 제거 → `설정 > 오픈소스 라이선스 / 크레딧` 영역으로 통합.

### 2. [P0] WebGL 초기화 크래시 격리 · 폴백/복구 · 초기 더미 HUD 차단
- `public/tycoon-v2.js`: `createTycoonRenderer()` 생성을 `try-catch`로 격리 + `createFallbackRenderer()` 제공(`?force_webgl_fail=1` 검증 경로 포함). WebGL 실패 시 `#tv2-webgl-fallback` 안내 배너 + 재시도/설정 열기 버튼을 표시하고, 캐릭터 생성·HUD·설정 등 모든 UI는 정상 초기화.
- `public/tycoon-renderer.js`: `webglcontextlost` / `webglcontextrestored` 복구 콜백 연결, `createChibiPreview()` WebGL 실패 시 2D 캔버스 치비 폴백(`drawFallbackChibi2d`) 추가.
- `app/cafe.html` · `public/tycoon-v2.css` · `public/tycoon-v2.js`: `#tycoon-v2-root.is-pregame` 으로 온보딩 완료 전 상단 더미 HUD(`300 G`, `별 2.3` 등)·하단 독·배지 오버레이 노출 차단.

### 3. [P1] 캐릭터 생성 화면 · 외형 · 생동감 모션
- **5파츠 커스터마이징 + 랜덤 (`public/tycoon-wardrobe.mjs`, `public/tycoon-v2.js`, `app/cafe.html`)**: `머리`(종족·헤어), `몸통`(의상), `몸 무늬`(ON/OFF 토글 + 5종 패턴), `표정`(5종), `악세사리` 개별 조작 + `전체 랜덤`. 기존 6-hex 세이브 호환 유지 및 8-hex(`pattern`·`expression`) 확장(`lib/cafe-tycoon.mjs`, `public/tycoon-engine.mjs`). 옷장 탭에도 `헤어`·`머리색`·`몸 무늬`·`표정` 연동.
- **PC방·사장님 이름 UX**: `lp-icon` SVG 라벨(`store`, `owner`), 예시 placeholder, 실시간 글자수 카운터·특수문자/공백 유효성 검증, 프리뷰 내 실시간 간판(`#tv2-ob-signboard`) 및 머리 위 명찰(`#tv2-ob-nametag`) 마비옛체 반영.
- **눈 확대 & 모션 (`public/tycoon-renderer.js`)**: 캐릭터 눈 크기 확대 + 다중 하이라이트·5종 표정, 3D 몸 무늬(`bodyPatternParts`), 걷기 스쿼시&스트레치·교차 스윙·위상차 2차 지연 모션(머리/귀/모자)·발밑 먼지 파티클(`dust`), 대기 호흡·2.6~4.7초 눈 깜빡임·두리번거림, 모바일 우측 가장자리 `.tv3-badge` 클램핑·웹폰트 로드 후 재측정.

### 4. [P2] 조작감 · 상황형 업적 · 동네 PC방 놀러가기
- **단축키**: `WASD`/방향키, 클릭 이동, 우클릭 회전, 휠 줌, `E`/`Space` 상호작용 외에 `B`(배치 모드 토글), `1~6`(독 탭 열기), `ESC`(열린 팝업 닫기 / 기본 상태에서 설정 열기) 추가.
- **상황형 업적 & 이벤트**: `C-06 기사회생`(잔고 10G 이하 위기 극복 포함), `C-09 라면 마스터`, `C-10 단호한 사장님`(진상 손님 `"evict"` 원격 강제종료·퇴장 선택지 추가), `C-11 24시 무정전`, `C-12 골목 단골손님`.
- **1단계 비동기 소셜**: `경영(stats)` 탭 내 **동네 PC방 놀러가기**(매장 방문 · 간식 사먹기 · 1~5★ 별점 · 방명록 작성) 구현.

### 5. 테스트 · 빌드 · 브라우저 QA
- `node --test tests/*.test.mjs`: **149 / 149 전원 통과**.
- `npm run build` (vinext 5단계 프로덕션 빌드): 통과.
- 브라우저 QA(`http://127.0.0.1:8791/`, 콘솔/페이지 에러 0건, 비-API 네트워크 에러 0건):
  - `?force_webgl_fail=1`, `?qa=1` 데스크톱 `1280×800` (`calls 29`, `triangles 48,766`), 모바일 `390×844` (`calls 27`, `triangles 48,534`, `#tv2-settings-btn` `44×44px`, `.tv3-badge` 우측 가장자리 클램핑 검증 완료).

## 남은 일
- 사용자 화면 최종 확인 후 `main` 병합(= 운영 배포) 진행.

## 알려진 이슈 (이번 작업 전부터 있던 것)
- 미니게임 셸의 `#snacks` 계열 대화상자는 비어 있고, `pc-break` 버튼·데스크샵 구매는 동작하지 않음(`corner-shop.js`·`window.cafeWorld`·`cafeSpendPoints` 가 원래부터 로드되지 않음)
- `/renewal-slice` 픽셀 프로토타입 페이지는 `worker/index.ts:12` 가 서빙 → 삭제 여부는 사용자 결정 필요
- `public/pc-wallpaper-cozy.png`(2.8MB) 등 미니게임 셸이 쓰는 픽셀 이미지는 남아 있음(셸 리디자인 시 함께 교체)
- 로컬에선 초대 게이트(D1·관리자 비밀번호) 때문에 실서버 대신 정적 미리보기로만 검증함

## 코드 감사 후속 정리 (2026-12-02, 사용자 확인 후 `main` 직접 반영)
외부 감사 리포트(`neon_pcbang_code_audit.md`)를 코드와 대조한 뒤 확인된 항목만 반영.
- **모달 스크롤**: `openSheet()` 에서 탭을 바꿔 열 때 `#tv2-sheet-body` 스크롤을 맨 위로 초기화. 옷장 파츠 변경 재렌더 시에는 스크롤 위치 유지.
- **마비옛체 자체 호스팅**: `public/fonts/MabinogiClassicR.woff2` 추가, `tycoon-v2.css` `@font-face` 1순위 로컬 + CDN 폴백, `cafe.html` 에 `preload`. (초대 화면 `invite-entry.css` 는 CSP `font-src` 때문에 CDN 유지)
- **옷장 = 온보딩 5파츠 구조**: `머리`(`HEAD_PRESETS` 공유) / `몸통` / `몸 무늬`(ON·OFF) / `표정` / `모자`·`악세사리`. 사람일 때만 `머리색` 추가. 제목의 "11종족 × 16의상" 제거. 기존 조합은 전부 그대로 선택 가능.
- **기본 사장님 = 토끼로 문구 통일**: 히든 업적 `H-01` → "토끼가 사장". 저장 키 `bossSkin: "cat"` 과 `catDays` 는 세이브 호환을 위해 유지.
- **띄어쓰기**: "파티라운지" → "파티 라운지" (`cafe.html`, `NEIGHBOR_SHOPS`).
- **앱 아이콘**: `favicon.ico`, `favicon-16x16/32x32.png`, `apple-touch-icon.png`, `icon-192/512.png`, `site.webmanifest` 추가 및 `cafe.html` `<head>` 연결, `theme-color` `#b7dcfa`.
- **반영하지 않은 감사 항목**: "미사용 36개 파일 삭제"(실제로는 `/renewal-slice`·초대 게이트·매점 API·테스트가 참조, 지울 파일 없음), `H-04` 깨진 문자(코드에는 없음), `badge()` 리플로우(이미 캐시됨). 3D 에셋 교체·실제 유저 매장 방문은 보류.
- **수리 말풍선이 화면을 날아다니던 버그**: `.tv3-bubble.is-repair`/`.is-fusebox` 의 `tv3-alert` 키프레임이 `transform` 을 써서 배지 위치(인라인 `translate3d`)를 덮어썼음 → 위치와 무관한 `box-shadow` 링 깜빡임으로 교체 (`tycoon-v2.css`).
- **강아지 귀가 거꾸로 달린 버그**: `earParts()` 의 강아지 귀 기울기 부호가 반대여서 윗끝이 바깥으로 벌어졌음 → 윗끝이 머리 쪽, 아랫끝이 바깥으로 처지도록 수정 (`tycoon-renderer.js`).

## v4 — 손님이 "왜" 오는가 (2026-12-02, 사용자 요청으로 `main` 직접 반영)
설계·수치: `docs/tycoon-v4-market.md`.
- **신규 모듈**: `public/tycoon-market.mjs`(게임 7종·손님층 4종·시간대 6구간·상권 4종·주간 유행 차트·구역 전용석·놓친 수요·만족도 원인 기록), `public/tycoon-rival.mjs`(길 건너 경쟁 PC방: 점유율·가격 전쟁·폐업 보상·다음 체인점).
- **엔진 연결**: 손님 입장 시 `rollArrival`로 손님층·게임 결정 → 자리 선택 가중치(`seatAffinity`) → 착석 시 사양·전용석 궁합(`seatFit`) → 체류·주문·팁·고장률·소음 방출/민감도에 반영. 만족도 변경은 전부 `bumpSat`(원인 키 기록). 밤 10시 학생 귀가. `isPeakTime` = 점심·퇴근.
- **경제**: 상권 임대료 배율, 느긋 모드(폐업 없음), 정산 요약에 `missed`·`satLoss` + 진단 문구.
- **특성**: 라면 맛집·프리미엄 라운지·박리다매·e스포츠 성지(장단 동반). 새 게임은 특성 포인트 1 지급. 업적 C-13 골목의 승자·C-14 체인점 킬러.
- **이벤트**: `rival_news`(정보)·`rival_pricewar`(맞불 할인/쿠폰/버티기). 신작 출시가 유행 차트의 신작 게임과 연결.
- **UI**: 우측 상단 시간대·유행 필(누르면 브리핑), 경영 탭 「오늘의 브리핑」·「길 건너 경쟁 PC방」, 배치 탭 구역 카드 전용석 칩, 손님 대화창 원인 칩, 불만 한마디 배지(`.tv3-mood.is-gripe`), 길 건너 경쟁점 배지, 온보딩 2단계(상권·느긋 모드), 재개업 시 상권 선택, 설정 느긋 모드 토글.
- **저장 켬**: `TEST_SERVER_NO_SAVE = false`. 이전 세이브는 v4 필드 기본값으로 보정.
- **테스트**: `tests/tycoon-v4-market.test.mjs` 15건 추가(전체 164건 통과). 소음 시나리오가 다음 날 돌발 이벤트까지 격리하도록 수정, 파티션 회귀 테스트는 시드 8개 합계 기준으로 변경.
- **하지 않은 것**: 좌석 자유 배치(구역 합성 모델·고정 좌석 맵이라 범위 밖 → 전용석으로 대체).
- **브라우저 확인(로컬 프리뷰)**: 온보딩 2단계 → 개업, 새로고침 후 이어하기, 브리핑·경쟁점 카드, 전용석 지정, 손님 대화창 원인 칩, 불만 배지, 경쟁점 소식·가격 전쟁 카드.

## v4 후속 (`feat/v4-followups`, 2026-12-02) — `docs/tycoon-v4-market.md` 8장 처리
- 코드 정리: e스포츠 성지가 `BALANCE.builds.esports` 값을 읽음, 안 쓰던 `BALANCE.spawn.peak` 삭제
- 장기 시뮬레이션: `scripts/sim-balance.mjs` `runLong`/`summarizeLong` (`node scripts/sim-balance.mjs long 50 7`, `long-half`)
- 경쟁점 곡선: 우위가 점유율에 비례해 쌓임(52%→0, 60%→+1), 62% 이상이면 경쟁점 반격 앞당김. 완벽 1호점 7~8일·2호점 9~12일 / 절반 1호점 12~14일 또는 못 이김
- 파티션 이득: complaintFeeMult 0.72→0.6, 흡수 0.35→0.45(II 0.55→0.65) → 순이익 +6.6%·불만 −71%
- 첫 안내 코치 카드 6종(`COACH_HINTS`, `meta.hints`)
- 3D: 길 건너 경쟁점 건물(예고·영업·폐업 상태별), 모니터 = 손님 게임 색(`GAME_SCREEN`) + 사양 미달 끊김, 브리핑 색 범례, 길드 테이블 X자 칸막이 결함 수정
- 모바일(390×844): 브리핑 시간대 라벨 3줄화, 전용석 칩 접기/펼치기
- 검증: 테스트 172/172, `npm run build` 통과, 정적 미리보기 1280×800·390×844 확인(콘솔 에러 = 오프라인 `/api/tycoon` 404뿐), 렌더 34 calls·60k tris
- 남은 일: 사람이 직접 플레이하며 체감 조정(`FIT.turnAwayChance`·`specSatPerGap`), 후반 골드 사용처(장기 목표·2호점), 상권별 장기 밸런스

## 비판적 점검 후속 (`feat/v4-followups`, 2026-12-02 · main 미병합)
측정 → 수정 → 커밋마다 브랜치 push. 앞선 v4 후속(fd3b8b7)은 main 병합·운영 배포 완료(Actions 46835420474 성공).
1. a34ed8c 공정한 개업: 1일차 "렉" 손님 13~41% → 0~13% (두 등급 이상 모자라면 항상 돌아감, 개업 2일간 한 등급 모자라도 90% 돌아감)
2. 89c9ba1 카메라가 운영 중인 영역을 맞춤 (새 매장 데스크톱 기본 줌 1.0× → 1.83×, 구역 해금마다 서서히 줌아웃)
3. 2254dd4 첫 행동 안내: 1일차 「영업 시작」 코치 카드(바로 시작 버튼) + 버튼 펄스
4. 6f72c12 모바일 정산서 「정산 확정」 버튼이 화면 밖(매일 스크롤) → 하단 고정
5. eaede68 코치 카드가 시트·대화·요리·정산 뒤에 가려져 사라지던 문제
6. e965ebc 오피스가 장기 잔고가 다른 상권보다 30% 낮던 것 (39k → 53k)
7. 02d3d8b 운영 방식 특성: 라면 맛집 +29%·박리다매 +24%로 지배적 → 모두 ±16% 안
8. 4904721 홍보 캠페인: 후반 골드 사용처 + 3호점 넘을 수 없는 벽 해소 (완벽 플레이 3호점 12~18일)
측정했지만 문제없던 것: 하루 업무 밀도(5→13건/분, 최장 공백 12~13초)
남은 제안(설계 결정 필요): 장기 목표·프레스티지(2호점/프랜차이즈), 상권별 고유 이벤트, 시간대 요금제
