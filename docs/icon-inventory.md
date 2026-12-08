# 길모퉁이 PC방 아이콘 전체 목록 (2026-12-08 기준, 코드 조사)

## 읽는 법

- **지금 상태**
  - **있음**: 그 뜻 전용 아이콘이 이미 있음. 지금 아이콘은 모두 `public/ui-icons.mjs`의 로우폴리 벡터(SVG)라서, PNG가 필요하면 그대로 내보내면 된다.
  - **임시**: 다른 뜻의 아이콘을 빌려 쓰는 중(예: 메뉴 30여 개가 그릇 하나를 같이 씀), 이모지, 또는 `×`·`◀` 같은 글자.
  - **없음**: 아이콘 자리 없이 글자만 있음.
- **우선순위** (자주 보이는 순서)
  - **P1**: 영업 중 늘 화면에 있음 (상단 HUD, 하단 독, 손님 말풍선)
  - **P2**: 자주 여는 시트 (매점, 배치, 직원, 옷장, 경영)
  - **P3**: 가끔 (이벤트, 계절 한정, 설정)
  - **P4**: 드묾 (기념품, 숨은 레시피, 오락기 미니게임)
- **모델 렌더로 가능**: 게임 안에 3D 모델이 있어서, 렌더러로 찍어 아이콘을 만들 수 있음. 가구는 이미 `renderFurnitureDataUrl`로 3D 썸네일을 찍어 쓰고, 직원 얼굴과 옷장도 캐릭터를 렌더해서 쓴다.
  - **주의: 매점 음식은 3D 모델이 없다.** 직원 쟁반 위의 색 공 하나뿐이라 음식 아이콘은 새로 그려야 한다.
- **파일명 규칙**: 코드 id를 그대로 써서 바로 이어 붙일 수 있게 했다.
  - 기능 아이콘: `icon_<id>.png`
  - 음식: `food_<메뉴 id>.png`
  - 아이템: `item_<종류>_<id>.png`
  - 권장 크기: 기능 아이콘 64×64(화면에선 14~28px), 음식·아이템 128×128. 배경은 투명.
  - 스타일: `STYLE_GUIDE.md`, 기존 아이콘과 같은 왼쪽 위 햇빛, 잉크색 `#4A3A48` 외곽선.

---

## 1. 기능 아이콘

### 1-1. 상단 HUD · 재화 (P1)

| 우선 | 파일명 | 용도 | 들어갈 자리 | 상태 |
|---|---|---|---|---|
| P1 | icon_gold.png | 돈(G) | 상단 골드 필, 가격, 수거 말풍선, 보상 | 있음 |
| P1 | icon_heart.png | 인기도 | 상단 하트 필, 보상 칩, 손님 친밀도 | 있음 |
| P1 | icon_heart_empty.png | 빈 하트 | 손님 친밀도 5칸, 방명록 좋아요 | 있음 |
| P1 | icon_star.png | 평점 | 상단 평점 필, 준비 시간 표시 | 있음 |
| P1 | icon_calendar.png | 달력·기념일 | 오늘의 브리핑 「오늘의 달력」, 「기념일 · 가게 연표」 버튼 (상단 날짜는 계절 아이콘 유지) | 있음 (12-08 추가) |
| P1 | icon_season_spring.png | 봄 | 날짜 앞, 계절 이벤트 | 있음 (`spring`) |
| P1 | icon_season_summer.png | 여름 | 〃 | 있음 (`summer`) |
| P1 | icon_season_autumn.png | 가을 | 〃 | 있음 (`autumn`) |
| P1 | icon_season_winter.png | 겨울 | 〃 | 있음 (`winter`) |
| P1 | icon_clock.png | 시간대 | 상단 시간대 필 (피크는 불꽃, 심야는 달 그대로) | 있음 (12-08 추가) |
| P1 | icon_exp.png | 경험치·레벨 | 상단 Lv 배지 | 있음 (12-08 추가) |
| P1 | icon_pause.png | 일시정지 | 배속 버튼 | 있음 |
| P1 | icon_play.png | 1배속·영업 시작 | 배속 버튼, 밀어서 확인 손잡이 | 있음 |
| P1 | icon_ff.png | 2배속 | 배속 버튼 | 있음 |
| P1 | icon_eye.png | 보기 모드(HUD 숨기기) | 상단 작은 버튼 | 있음 |
| P1 | icon_quest.png | 오늘의 미션 | 미션 카드 제목 | 있음 |
| P1 | icon_floor.png | 층 이동 | 층 이동 버튼 | 있음 (12-08 추가) |

### 1-2. 하단 독 · 큰 메뉴 (P1)

| 우선 | 파일명 | 용도 | 들어갈 자리 | 상태 |
|---|---|---|---|---|
| P1 | icon_build.png | 배치 | 하단 독 탭 | 있음 |
| P1 | icon_menu.png | 매점 메뉴 | 하단 독 탭 | 있음 |
| P1 | icon_staff.png | 직원 | 하단 독 탭, 시간대 필 | 있음 |
| P1 | icon_wardrobe.png | 옷장 | 하단 독 탭 | 있음 |
| P1 | icon_stats.png | 경영 | 하단 독 탭 | 있음 |
| P1 | icon_achv.png | 업적·랭킹 | 하단 독 탭 | 있음 |
| P1 | icon_gear.png | 설정 | 하단 독·상단 버튼 | 있음 |
| P2 | icon_owner.png | 사장님 정보 | 프로필 시트 제목, 크기 비교 | 있음 |
| P2 | icon_store.png | 가게(이름·임대료) | 첫 화면 가게 이름 칸, 임대료 칩 | 있음 |

### 1-3. 손님·작업 말풍선 (P1)

| 우선 | 파일명 | 용도 | 들어갈 자리 | 상태 |
|---|---|---|---|---|
| P1 | icon_bowl.png | 주문 | 손님 주문 말풍선 | 임시 (모든 메뉴가 그릇 하나를 같이 씀. 2장 음식 아이콘이 생기면 주문한 메뉴로 바꿀 수 있다) |
| P1 | icon_crown.png | VIP 주문 | VIP 말풍선, 경쟁점, 승리 | 있음 |
| P1 | icon_broom.png | 청소 | 청소 말풍선, 청소 보상 | 있음 |
| P1 | icon_wrench.png | 수리 | 수리 말풍선, 수리 다람쥐 작업 | 있음 |
| P1 | icon_bolt.png | 두꺼비집·전기 | 두꺼비집 말풍선 | 있음 (PC 사양·에너지드링크에도 빌려 씀) |
| P1 | icon_cat.png | 알바냥 서빙 중 | 직원 작업 말풍선 | 있음 |
| P1 | icon_paw.png | 곰돌이 청소 중·채용 | 직원 작업 말풍선, 채용 보상 | 있음 |
| P1 | icon_pin.png | 처리 중·위치 | 직원 작업, 테마 선택 | 있음 |

### 1-4. 상태 · 조작 (P2)

| 우선 | 파일명 | 용도 | 들어갈 자리 | 상태 |
|---|---|---|---|---|
| P2 | icon_check.png | 완료 | 미션, 해금, 레시피 발견 | 있음 |
| P2 | icon_lock.png | 잠김 | 구역 해금 필요, 숨은 레시피 | 있음 |
| P2 | icon_warn.png | 경고 | 오류·위기 이벤트·패배 | 있음 |
| P2 | icon_sparkle.png | 특별·PERFECT | 조리 결과 칩, 실험실, 보상 | 있음 |
| P2 | icon_poof.png | 실패 | 조리 결과 칩 | 있음 |
| P2 | icon_fire.png | 피크·유행·지금 멈추기 | 시간대 필, 유행 탭, 조리 버튼 | 있음 |
| P2 | icon_arrow_l.png | 이전·왼쪽 회전 | 가구 회전, 옷장 회전, 넘기기 | 있음 |
| P2 | icon_arrow_r.png | 다음·오른쪽 회전 | 〃 | 있음 |
| P2 | icon_close.png | 닫기 | 시트·대화창·조리 창·가구 미리보기 닫기 (오락기 미니게임 창은 `×` 그대로) | 있음 (12-08 추가) |
| P2 | icon_pc.png | PC 사양 | 「렉 걸려…」 안내 카드 | 있음 (12-08 추가) |
| P2 | icon_noise.png | 소음 | 「시끄러워!」 안내 카드 | 있음 (12-08 추가) |
| P2 | icon_rival.png | 경쟁 PC방 | 「길 건너 경쟁 PC방」 안내 카드 | 있음 (12-08 추가) |
| P2 | icon_chat.png | 건의·이야기 | 건의 보내기, 단골 이야기 | 있음 |
| P2 | icon_hammer.png | 설치·제작 | 가구 설치 보상, 기념 액자 | 있음 |
| P3 | icon_sound.png | 효과음 켜짐 | 설정 스위치 | 있음 |
| P3 | icon_mute.png | 소리 꺼짐 | 설정 스위치 | 있음 |
| P3 | icon_trash.png | 초기화·삭제 | 설정 「저장 데이터 초기화」 | 있음 |
| P3 | icon_dice.png | 랜덤·대전 | 옷장 랜덤 코디, 유저 배틀 | 있음 |
| P3 | icon_none_slot.png | 비어 있음 | 옷장 「착용 안 함」 칸 | 있음 |

### 1-5. 이벤트 · 알림 (P3)

| 우선 | 파일명 | 용도 | 들어갈 자리 | 상태 |
|---|---|---|---|---|
| P3 | icon_party.png | 축하·이벤트 | 그랜드 오픈, 새해, 우승 회식 | 있음 |
| P3 | icon_gift.png | 선물 | 선물 상자 카드, 새해 선물 | 있음 |
| P3 | icon_ad.png | 광고 보고 혜택 | 매점·경영 탭 광고 버튼 | 임시 (gift를 빌려 씀. 광고는 승인 전이라 지금 숨김) |
| P3 | icon_alarm.png | 카운트다운 | 새해 카운트다운 | 있음 |
| P3 | icon_moon.png | 밤·심야 | 밤 10시 알림, 심야 시간대 | 있음 |
| P3 | icon_drop.png | 비·장마·붓기 | 장마 이벤트, 음료 붓기 조리 | 있음 |
| P3 | icon_ice.png | 얼음·스토브리그 | 냉면 조리, e스포츠 스토브리그 | 있음 |
| P3 | icon_joystick.png | 오락기·게임 | 휴식 오락기 시트, 인기 게임 | 있음 |

---

## 2. 매점 메뉴 · 음식 아이콘

> **모든 메뉴의 지금 상태는 「임시」다.** 메뉴마다 공용 조리 아이콘(그릇·컵·팬 등 13종)을 같이 쓴다. 예를 들어 그릇 아이콘(`bowl`)은 13개 메뉴가 함께 쓴다.
> **모델 렌더로는 만들 수 없다.** 3D 음식 모델이 없다.
> 메뉴 아이콘이 들어갈 자리:
> ① 매점 탭 메뉴 카드
> ② 영업 중 메뉴 칩
> ③ 조리 미니게임 가운데 큰 아이콘(2배 크기)
> ④ 사장님이 들고 가는 음식 이름표
> ⑤ 손님 주문 말풍선(지금은 그릇 하나로 통일. 바꾸면 효과가 가장 크다)

### 2-1. 기본 메뉴 (P1 — 주문 말풍선·조리에 매일 나옴)

| 우선 | 파일명 | 메뉴 | 지금 빌려 쓰는 아이콘 | 모델 렌더 |
|---|---|---|---|---|
| P1 | food_cup_ramen.png | 김치 컵라면 (처음부터) | bowl | 불가 |
| P1 | food_iced_tea.png | 복숭아 아이스티 (처음부터) | tea | 불가 |
| P1 | food_night_ramen.png | 야식 라면 (비밀 레시피) | bowl | 불가 |
| P1 | food_iced_americano.png | 아이스 아메리카노 | coffee | 불가 |
| P1 | food_energy_drink.png | 에너지드링크 | bolt | 불가 |
| P1 | food_jjagyechi.png | 짜계치 | pan | 불가 |
| P1 | food_winter_hotteok.png | 겨울 호떡·붕어빵 | fish | 불가 |
| P1 | food_bungeoppang.png | 슈크림 붕어빵 | fish | 불가 |
| P1 | food_chicken_mayo.png | 치킨마요 덮밥 | drumstick | 불가 |
| P1 | food_eolbaksa.png | 얼박사 | bolt | 불가 |
| P1 | food_ashatchu.png | 아샷추 얼음가득 | coffee | 불가 |
| P2 | food_seasonal_special.png | 계절 한정 스페셜 | sparkle | 불가 |

### 2-2. 기간 한정 메뉴 (P3 — 그 시즌에만)

| 우선 | 파일명 | 메뉴 | 지금 | 모델 렌더 |
|---|---|---|---|---|
| P3 | food_summer_bingsu.png | 팥빙수 (여름방학) | sparkle | 불가 |
| P3 | food_winter_odeng.png | 어묵탕 (겨울방학) | bowl | 불가 |
| P3 | food_cheer_chicken.png | 응원 치킨 박스 (대회 시즌) | drumstick | 불가 |
| P3 | food_cheer_ade.png | 응원 에이드 (대회 시즌, 팀 색 컵) | tea | 불가 |
| P3 | food_spring_strawberry_latte.png | 딸기라떼 (봄) | berry | 불가 |
| P3 | food_spring_egg_sandwich.png | 달걀 샌드위치 (봄) | plate | 불가 |
| P3 | food_summer_bibim_ramen.png | 비빔 컵라면 (여름) | bowl | 불가 |
| P3 | food_autumn_goguma.png | 군고구마 (가을) | fire | 불가 |
| P3 | food_autumn_hoppang.png | 호빵 (가을) | pudding | 불가 |
| P3 | food_heat_naengmyeon.png | 물냉면 컵 (폭염) | ice | 불가 |
| P3 | food_heat_sikhye.png | 식혜 (폭염) | tea | 불가 |
| P3 | food_heat_hwachae.png | 수박 화채 (폭염) | tea | 불가 |
| P3 | food_exam_toast.png | 합격 기원 토스트 (시험 기간) | bowl | 불가 |
| P3 | food_monsoon_jeon.png | 김치전 (장마) | bowl | 불가 |
| P3 | food_yearend_platter.png | 연말 파티 플래터 | sparkle | 불가 |
| P4 | food_boreum_ogokbap.png | 오곡밥 (대보름) | bowl | 불가 |
| P4 | food_dongji_patjuk.png | 동지 팥죽 | bowl | 불가 |
| P4 | food_newyear_tteokguk.png | 새해 떡국 (새해 첫 주) | bowl | 불가 |

### 2-3. 숨은 레시피 · 실험실 재료 (P4)

| 우선 | 파일명 | 이름 | 들어갈 자리 | 지금 | 모델 렌더 |
|---|---|---|---|---|---|
| P4 | food_hidden_jjapaguri.png | 짜파구리 | 실험실 결과·메뉴 카드 | bowl | 불가 |
| P4 | food_hidden_cheese_bomb.png | 치즈 폭탄 라면 | 〃 | bowl | 불가 |
| P4 | food_hidden_buldak_coolpis.png | 불닭 쿨피스 세트 | 〃 | tea | 불가 |
| P4 | food_hidden_egg_ramen.png | 계란 라면 정식 | 〃 | bowl | 불가 |
| P4 | food_ing_ramen.png | 재료: 라면 | 실험실 재료 고르기 | bowl | 불가 |
| P4 | food_ing_jjajang.png | 재료: 짜장 라면 | 〃 | bowl | 불가 |
| P4 | food_ing_spicy.png | 재료: 매운 라면 | 〃 | fire | 불가 |
| P4 | food_ing_cheese.png | 재료: 치즈 | 〃 | plate | 불가 |
| P4 | food_ing_egg.png | 재료: 삶은 계란 | 〃 | pudding | 불가 |
| P4 | food_ing_seaweed.png | 재료: 김가루 | 〃 | sparkle | 불가 |
| P4 | food_ing_yogurt.png | 재료: 유산균 음료 | 〃 | tea | 불가 |

### 2-4. 오락기 미니게임 음식 (P4 — 붕어빵 포차·매점 러시)

지금은 이모지와 옛 16px 도트 그림(`public/food-pixels.js`, `public/assets/`)을 섞어 쓴다.

| 우선 | 파일명 | 이름 | 지금 |
|---|---|---|---|
| P4 | food_mini_redbean.png | 통팥 붕어빵 | 임시 (🫘 이모지) |
| P4 | food_mini_custard.png | 슈크림 붕어빵 | 임시 (🍮 이모지) |
| P4 | food_mini_pizza.png | 피자 붕어빵 | 임시 (🧀 이모지) |
| P4 | food_mini_cola.png · food_mini_cider.png · food_mini_pastry.png · food_mini_peach.png · food_mini_cheese.png | 매점 러시 음식 5종 | 임시 (옛 도트 그림) |

---

## 3. 아이템 아이콘

### 3-1. 가구 61종 (P2) — 모델 렌더로 가능

배치 시트의 썸네일(64×48)과 상점 카드(160×112)는 **이미 3D 렌더로 그리고 있다**(`renderFurnitureDataUrl`). 그래서 지금 상태는 「있음」이다. PNG 파일이 필요하면 같은 함수로 한 번에 찍어 내면 되고, 새로 그릴 필요는 없다.

| 우선 | 파일명 | 이름 | 상태 | 모델 렌더 |
|---|---|---|---|---|
| P2 | item_furn_bear_rug.png | 곰돌이 러그 | 있음(3D) | 가능 |
| P2 | item_furn_heart_rug.png | 하트 러그 | 있음(3D) | 가능 |
| P2 | item_furn_star_rug.png | 별빛 러그 | 있음(3D) | 가능 |
| P2 | item_furn_paw_trail.png | 고양이 발바닥 데코 | 있음(3D) | 가능 |
| P2 | item_furn_plant_pot.png | 몬스테라 화분 | 있음(3D) | 가능 |
| P2 | item_furn_floor_lamp.png | 달빛 플로어 램프 | 있음(3D) | 가능 |
| P2 | item_furn_bookshelf.png | 원목 만화 책장 | 있음(3D) | 가능 |
| P2 | item_furn_arcade_cab.png | 레트로 오락기 | 있음(3D) | 가능 |
| P2 | item_furn_vending.png | 파스텔 자판기 | 있음(3D) | 가능 |
| P2 | item_furn_garland_set.png | 파스텔 가랜드 전구 | 있음(3D) | 가능 |
| P2 | item_furn_induction.png | 업소용 인덕션 | 있음(3D) | 가능 |
| P2 | item_furn_golden_ladle.png | 황금 국자 | 있음(3D) | 가능 |
| P2 | item_furn_pro_cooler.png | 고성능 쿨러 | 있음(3D) | 가능 |
| P2 | item_furn_self_kiosk.png | 셀프 키오스크 | 있음(3D) | 가능 |
| P2 | item_furn_red_carpet.png | VIP 레드카펫 | 있음(3D) | 가능 |
| P2 | item_furn_rest_sofa.png | 휴게실 소파 | 있음(3D) | 가능 |
| P2 | item_furn_sound_panel.png | 흡음 패널 | 있음(3D) | 가능 |
| P2 | item_furn_partition.png | 방음 파티션 | 있음(3D) | 가능 |
| P2 | item_furn_partition2.png | 방음 파티션 II | 있음(3D) | 가능 |
| P2 | item_furn_white_noise.png | 화이트노이즈 기계 | 있음(3D) | 가능 |
| P2 | item_furn_charger_station.png | 충전기 대여함 | 있음(3D) | 가능 |
| P2 | item_furn_air_purifier.png | 공기청정기 | 있음(3D) | 가능 |
| P2 | item_furn_self_ramen.png | 셀프 라면 조리기 | 있음(3D) | 가능 |
| P2 | item_furn_massage_chair.png | 안마의자석 | 있음(3D) | 가능 |
| P2 | item_furn_neon_sign.png | RGB 네온 간판 | 있음(3D) | 가능 |
| P2 | item_furn_figure_case.png | 피규어 진열장 | 있음(3D) | 가능 |
| P2 | item_furn_cat_tower.png | 상주 고양이·캣타워 | 있음(3D) | 가능 |
| P2 | item_furn_season_prop.png | 계절 테마 소품 (계절마다 모양 바뀜) | 있음(3D) | 가능 (계절 4장) |
| P3 | item_furn_rk_alley_chalkboard.png · rk_alley_milk_crate · rk_alley_comic_rack · rk_alley_retro_fan | 골목 가게 등급 보상 4종 | 있음(3D) | 가능 |
| P3 | item_furn_rk_town_noticeboard.png · rk_town_coffee_cart · rk_town_wood_bench · rk_town_pendant_arch | 동네 가게 등급 보상 4종 | 있음(3D) | 가능 |
| P3 | item_furn_rk_hotspot_photo_wall.png · rk_hotspot_plush_claw · rk_hotspot_balloon_arch · rk_hotspot_snack_island | 동네 명소 등급 보상 4종 | 있음(3D) | 가능 |
| P3 | item_furn_rk_landmark_trophy_case.png · rk_landmark_ring_booth · rk_landmark_lounge_pod · rk_landmark_banner_stand | 지역 대표 등급 보상 4종 | 있음(3D) | 가능 |
| P3 | item_furn_rk_national_fountain.png · rk_national_stage_arch · rk_national_holo_monolith · rk_national_royal_lounge | 전국구 등급 보상 4종 | 있음(3D) | 가능 |
| P4 | item_furn_story_coco_plant.png · story_jihoon_cab · story_seoa_sign | 단골 이야기 보상 3종 | 있음(3D) | 가능 |
| P4 | item_furn_anniv_open30.png 외 9종 (`anniv_open100` `anniv_open200` `anniv_open365` `anniv_guests1000` `anniv_guests5000` `anniv_guests10000` `anniv_regular365` `anniv_national100` `anniv_national365`) | 기념 액자 10종 | 있음(3D) | 가능 |

(묶어서 적은 줄의 파일명도 모두 `item_furn_<id>.png` 형식이다.)

### 3-2. 직원 4종 (P2) — 모델 렌더로 가능

| 우선 | 파일명 | 이름 | 들어갈 자리 | 상태 |
|---|---|---|---|---|
| P2 | item_staff_cat_server.png | 알바냥 | 직원 시트 얼굴 칸 | 있음 (3D 캐릭터 렌더) |
| P2 | item_staff_bear_cleaner.png | 청소 곰돌이 | 〃 | 있음 (3D 캐릭터 렌더) |
| P2 | item_staff_tech_squirrel.png | 수리 다람쥐 | 〃 | 있음 (3D 캐릭터 렌더) |
| P2 | item_staff_dog_manager.png | 매니저 강아지 | 〃 | 있음 (3D 캐릭터 렌더) |

### 3-3. 옷장 (P2) — 모델 렌더로 가능 (캐릭터에 입힌 모습)

| 우선 | 파일명 | 이름 | 상태 |
|---|---|---|---|
| P2 | item_outfit_0.png ~ item_outfit_15.png | 옷 16벌 (기본 멜빵 ~ 크리스마스) | 있음 (캐릭터 렌더 썸네일) |
| P2 | item_hat_headset.png | 게이밍 헤드셋 | 있음 |
| P2 | item_hat_catphone.png | 고양이귀 헤드폰 | 있음 |
| P2 | item_hat_beret.png | 아기자기 베레모 | 있음 |
| P2 | item_hat_chefhat.png | 꼬마 셰프 모자 | 있음 |
| P2 | item_hat_strawhat.png | 새싹 밀짚모자 | 있음 |
| P2 | item_hat_beanie.png | 가을 털 비니 | 있음 |
| P2 | item_hat_witch.png | 할로윈 마녀모자 | 있음 |
| P2 | item_hat_santa.png | 산타 모자 | 있음 |
| P2 | item_hat_flower.png | 봄날 꽃 화관 | 임시 (봄 아이콘을 빌려 씀) |
| P2 | item_hat_sleepcap.png | 수면 나이트캡 | 임시 (달을 빌려 씀) |
| P2 | item_hat_safari.png | 사파리 탐험모 | 임시 (밀짚모자를 같이 씀) |
| P2 | item_hat_earmuffs.png | 겨울 방한 귀마개 | 임시 (헤드셋을 같이 씀) |
| P2 | item_hat_bucket.png | 바캉스 버킷햇 | 임시 (밀짚모자를 같이 씀) |
| P2 | item_hat_rainhood.png | 우비 후드 | 임시 (비니를 같이 씀) |
| P2 | item_hat_crown.png | 아이돌 미니 왕관 | 임시 (기능 아이콘 crown을 같이 씀) |
| P2 | item_acc_1.png ~ item_acc_8.png, item_acc_10.png | 동글 안경, 선글라스·튜브, 목도리, 나비넥타이, 피크닉 가방, 배낭, 마이크, 망토, 요정 날개 | 있음 |
| P2 | item_acc_9.png | 가을 따뜻한 텀블러 | 임시 (커피를 빌려 씀) |
| P2 | item_acc_11.png | 사탕 홍조 스파클 | 임시 (sparkle을 빌려 씀) |
| P2 | item_acc_12.png | 하트 선글라스 | 임시 (선글라스를 같이 씀) |
| P2 | item_acc_13.png | 골드 앞치마 조끼 | 임시 (리본을 같이 씀) |
| P2 | item_acc_14.png | RGB 고양이귀 바이저 | 임시 (sparkle을 빌려 씀) |
| P2 | item_acc_15.png | VIP 사장님 제복 | 임시 (crown을 빌려 씀) |

### 3-4. 좌석 구역 · 인테리어 (P2~P3) — 모델 렌더로 가능

| 우선 | 파일명 | 이름 | 상태 |
|---|---|---|---|
| P2 | item_zone_starter.png · guild · couple · solo · island · vip | 좌석 구역 6종 (스타터 홀 ~ VIP 파티 라운지) | 없음 (구역 카드는 글자와 수치만) |
| P3 | item_floor_<id>.png (13종) | 바닥 스타일 | 견본 색 칸 (텍스처 렌더 가능) |
| P3 | item_wall_<id>.png (12종) | 벽 스타일 | 견본 색 칸 (텍스처 렌더 가능) |
| P3 | item_light_<id>.png (5종) | 구역 조명 | 견본 색 칸 |
| P3 | item_set_rgb.png · item_set_industrial.png · item_set_hanok.png | 프리미엄 세트 3종 | 견본 색 칸 (모델 렌더 가능) |

---

## 요약: 새로 그려야 하는 것 (먼저 할 순서)

1. **기본 메뉴 음식 12종 (P1)** — 그림 설명서는 `docs/menu-icon-brief.md`: 3D 모델이 없어 새로 그려야 한다. 손님 주문 말풍선과 조리 화면에 매일 나오니 효과가 가장 크다.
2. ~~기능 아이콘 빈자리 8개~~: 12-08 기존 벡터 스타일로 코드에 추가했다 (`public/ui-icons.mjs`)
3. **옷장 임시 13종 (P2)**: 캐릭터 렌더로 찍거나, 모자·소품만 따로 그린다.
4. **한정·숨은 메뉴 21종, 실험실 재료 7종 (P3~P4)**: 새로 그려야 한다.
5. **가구·직원·옷**: 이미 3D 렌더 썸네일이 있다. PNG가 꼭 필요할 때만 렌더러로 한 번에 내보낸다.
