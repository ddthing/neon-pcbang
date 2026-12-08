# 기본 메뉴 12종 아이콘 그림 설명서 (그림 생성용, 2026-12-08)

매점 기본 메뉴 12종의 아이콘을 그림 생성으로 뽑을 때 쓰는 설명서다. 메뉴 이름과 설명은 게임 코드(`public/tycoon-engine.mjs`의 `RECIPES`)와 맞췄다.

이 아이콘이 쓰이는 곳:
- 손님 주문 말풍선 (화면에서 약 28px)
- 매점 탭 메뉴 카드 (약 14~20px)
- 조리 미니게임 가운데 (약 56px)
- 사장님이 들고 가는 음식 이름표

**아주 작게 보이는 아이콘이다. 메뉴마다 그릇 모양과 대표 색만 보고도 구별되는 게 가장 중요하다.**

## 1. 공통 규칙 (12장 모두 같게)

| 항목 | 규칙 |
|---|---|
| 화풍 | 부드러운 매트 3D. 봉제인형이나 점토 미니어처 느낌의 코지 파스텔 로우폴리. 광택, 금속 반사, 사실적인 사진풍은 쓰지 않는다 |
| 외곽선 | 얇은 소프트 플럼색 외곽선 `#4A3A48` (기존 UI 아이콘과 같은 색). 순검정은 쓰지 않는다 |
| 빛 | 왼쪽 위에서 오는 부드러운 햇빛. 그늘은 검정을 섞지 않고 같은 색을 조금 어둡게 |
| 배경 | 투명(PNG 알파). 바닥 그림자도 넣지 않는다 (말풍선 안에 들어가기 때문) |
| 구도 | 정사각형 화면 한가운데에 음식 하나만. 위아래 여백은 10% 정도 |
| 크기 | 512×512로 뽑고, 게임에는 128×128로 줄여서 넣는다 |
| 넣지 말 것 | 글자, 숫자, 상표·로고, 실제 브랜드 캔·병 디자인, 사람 손, 수저 여러 개, 배경 소품 |
| 김·얼음 | 뜨거운 메뉴는 김 2줄, 차가운 메뉴는 각진 얼음 2~3개로 표시한다. 작게 봐도 「뜨거움·차가움」이 구별되게 |

**보여 줄 각도** (12장이 한 세트로 보이도록 세 가지만 쓴다)

| 각도 이름 | 설명 | 쓰는 메뉴 |
|---|---|---|
| A. 위에서 30° | 그릇 안 내용물이 보이도록 위에서 비스듬히. 게임 화면의 아이소메트릭 시점과 같다 | 라면·덮밥·짜계치 같은 그릇 음식 |
| B. 거의 옆에서 15° | 컵 속 색 층이 보이도록 거의 정면, 컵 입구만 살짝 보이게 | 투명 컵 음료 |
| C. 위에서 45° | 납작한 음식이 모양을 알아보게 위에서 많이 내려다봄 | 붕어빵·호떡처럼 납작한 간식 |

**모든 생성에 앞에 붙일 공통 문구** (영어 생성기용)

```
cute cozy pastel low-poly game icon, soft matte clay plushie 3D style, thin soft plum outline (#4A3A48), soft light from top-left, no black shadows, single item centered, transparent background, no text, no logo, no hands, simple readable silhouette for small size
```

## 2. 메뉴별 설명

대표 색은 기존 UI 아이콘 팔레트(`public/ui-icons.mjs` `ICON_PALETTE`)에서 골랐다. 그림이 게임 색과 어울리게 하려는 것이다.

### P1-1. 김치 컵라면 — `food_cup_ramen.png`
- **게임 설명**: PC방 영원한 스테디셀러 (처음부터 판매, 가장 많이 보임)
- **그릇**: 종이 컵라면 용기. 위가 넓고 아래가 좁은 원통형이고, 뚜껑은 반쯤 뒤로 접혀 있다
- **내용물**: 주황빛 빨간 국물, 꼬불꼬불한 면, 김치 조각 2~3개, 파 조각 약간
- **대표 색**: 용기 크림 `#FFF8F0` + 빨간 띠 `#EC8E8E`, 국물 `#F2A477`, 면 `#F7D478`
- **각도**: A (위에서 30°). 면과 국물이 보이게
- **표시**: 김 2줄. 나무젓가락 한 쌍을 용기 위에 걸쳐도 된다
- **다른 메뉴와 구별점**: 「종이 컵 용기 + 빨간 띠」. 야식 라면(냄비)과 헷갈리지 않게 꼭 컵 모양으로
- **프롬프트**: `instant cup noodle in a cream paper cup with a red band, lid half peeled back, orange-red kimchi broth, curly yellow noodles, a few kimchi pieces and green onion, two wisps of steam, wooden chopsticks resting on top, viewed from 30 degrees above`

### P1-2. 복숭아 아이스티 — `food_iced_tea.png`
- **게임 설명**: 얼음을 넣은 달콤한 복숭아 아이스티 (처음부터 판매)
- **컵**: 투명 플라스틱 테이크아웃 컵에 돔 뚜껑, 빨대 1개
- **내용물**: 복숭아색 음료, 각진 얼음 3개, 컵 앞에 복숭아 조각 1개
- **대표 색**: 음료 `#F6C9A8`, 빨대 민트 `#86C7AE`, 복숭아 조각 `#F4C2D7`
- **각도**: B (거의 옆에서 15°)
- **표시**: 얼음 3개, 컵 표면 물방울 2~3개
- **구별점**: 「복숭아색 + 민트 빨대」. 아샷추(갈색 층)와 색이 확실히 달라야 한다
- **프롬프트**: `iced peach tea in a clear plastic takeaway cup with dome lid and mint green straw, light peach colored drink, three cube ice pieces, a small peach slice, tiny water droplets, viewed almost from the side slightly above`

### P1-3. 야식 라면 (비밀 레시피) — `food_night_ramen.png`
- **게임 설명**: 히든 업적으로 얻는 심야 한정 비밀 레시피
- **그릇**: 노란 양은 냄비(손잡이 두 개)와 그 위에 얹힌 냄비 뚜껑 조각. 컵라면과 다르게 「냄비 라면」으로 보이게
- **내용물**: 진한 빨간 국물, 면, 반숙 계란 반 개, 파, 작은 초승달 장식(심야 느낌)
- **대표 색**: 냄비 `#F7D478`/`#E9B949`, 국물 `#EC8E8E`, 계란 노른자 `#F2A477`, 초승달 라벤더 `#A895CF`
- **각도**: A (위에서 30°)
- **표시**: 김 2줄. 냄비 옆에 작은 별이나 초승달 하나 (비밀·심야 느낌)
- **구별점**: 「노란 양은 냄비 + 반숙 계란」
- **프롬프트**: `korean ramen in a small yellow aluminum pot with two handles, deep red broth, noodles, half soft-boiled egg, green onion, two wisps of steam, a tiny lavender crescent moon floating beside it, viewed from 30 degrees above`

### P1-4. 아이스 아메리카노 — `food_iced_americano.png`
- **게임 설명**: 낮에 대학생·직장인이 꼭 찾는 아아
- **컵**: 투명 테이크아웃 컵에 납작한 뚜껑, 빨대, 가운데에 크림색 종이 슬리브
- **내용물**: 진한 커피색 음료, 각진 얼음 3~4개(커피 위로 보이게)
- **대표 색**: 커피 `#9A7058`, 슬리브 `#E6CCB2`, 얼음 `#DCEEF8`
- **각도**: B (거의 옆에서 15°)
- **표시**: 얼음 여러 개, 물방울
- **구별점**: 「진한 갈색 한 가지 색 + 종이 슬리브」. 아샷추는 두 층, 아메리카노는 한 층
- **프롬프트**: `iced americano in a clear plastic cup with flat lid, straw and a kraft paper sleeve, dark brown coffee, several ice cubes visible, water droplets, viewed almost from the side slightly above`

### P1-5. 에너지드링크 — `food_energy_drink.png`
- **게임 설명**: 심야·게이머 손님이 즐겨 찾는 각성 드링크
- **용기**: 날씬한 알루미늄 캔 1개, 따개가 열려 있음. **실제 상표 디자인은 쓰지 않는다**
- **무늬**: 캔 몸통에 노란 번개 모양 1개만
- **대표 색**: 캔 라벤더 `#C8B6E2` + 민트 `#86C7AE` 띠, 번개 `#F7D478`
- **각도**: B (거의 옆에서 15°). 캔이 살짝 기울어져도 된다
- **표시**: 차가운 물방울 2~3개, 작은 반짝임 하나
- **구별점**: 「캔 + 번개」. 12종 중 유일한 캔
- **프롬프트**: `slim aluminum energy drink can with open pull tab, pastel lavender can with a mint stripe and a single yellow lightning bolt symbol, no brand, no text, cold droplets, small sparkle, viewed almost from the side`

### P1-6. 짜계치 (짜파+계란+치즈) — `food_jjagyechi.png`
- **게임 설명**: 황금 레시피 고단가 시그니처 메뉴
- **그릇**: 얕고 넓은 흰 접시형 그릇(국물 없음)
- **내용물**: 짜장 소스에 비빈 짙은 갈색 면, 위에 계란 프라이 1개, 녹아 흐르는 노란 치즈 한 장
- **대표 색**: 짜장 면 `#9A7058`, 계란 흰자 `#FFF8F0` + 노른자 `#F2A477`, 치즈 `#F7D478`, 그릇 `#CFE6F5`
- **각도**: A (위에서 30°). 계란과 치즈가 위에서 잘 보이게
- **표시**: 김 1~2줄, 치즈가 면 위로 흘러내린 모습
- **구별점**: 「짙은 갈색 면 + 노른자 + 녹은 치즈」. 국물 라면과 다르게 국물이 없다
- **프롬프트**: `jjapaguri style black bean sauce noodles in a shallow wide bowl, matte dark brown noodles topped with a sunny-side-up fried egg and a melting slice of yellow cheese, light steam, viewed from 30 degrees above`

### P1-7. 겨울 호떡·붕어빵 — `food_winter_hotteok.png`
- **게임 설명**: 겨울이면 주문이 더 들어오는 길거리 간식 콤보
- **그릇**: 종이컵 모양 길거리 종이 봉투(작은 갈색 종이 홀더)
- **내용물**: 노릇한 호떡 1개(납작하고 둥근 모양, 가운데가 살짝 터져 흑설탕 시럽이 보임) + 그 뒤에 붕어빵 1마리가 비스듬히
- **대표 색**: 호떡 `#E9B949`, 시럽 `#9A7058`, 종이 홀더 `#E6CCB2`
- **각도**: C (위에서 45°)
- **표시**: 김 2줄 (따뜻한 겨울 간식)
- **구별점**: 「둥근 호떡이 주인공」. 붕어빵 단품(P1-8)과 헷갈리지 않게 호떡을 앞에 크게
- **프롬프트**: `korean street snack combo in a small kraft paper holder, a golden round hotteok pancake in front with a little brown sugar syrup peeking out, one fish-shaped bungeoppang tucked behind it, two wisps of steam, viewed from 45 degrees above`

### P1-8. 슈크림 붕어빵 — `food_bungeoppang.png`
- **게임 설명**: 바삭하고 달콤한 힐링 간식
- **그릇**: 없음 (작은 흰 종이 한 장 위에 얹어도 됨)
- **내용물**: 물고기 모양 붕어빵 1마리. 몸통이 한입 베어 물려 있고, 그 안으로 노란 슈크림이 보인다
- **대표 색**: 빵 `#E9B949`/`#F7D478`, 슈크림 `#FFF8F0` + 연노랑, 비늘 결 `#C89F7B`
- **각도**: C (위에서 45°). 물고기 옆모습이 또렷하게, 머리는 왼쪽
- **표시**: 김 1줄
- **구별점**: 「물고기 실루엣 + 베어 문 자리의 크림」. 실루엣만으로 알아볼 수 있게
- **프롬프트**: `single fish-shaped korean bungeoppang pastry, golden crispy crust with scale pattern, a bite taken from the body showing pale yellow custard cream filling, head facing left, one wisp of steam, viewed from 45 degrees above`

### P1-9. 치킨마요 덮밥 — `food_chicken_mayo.png`
- **게임 설명**: 든든한 한 끼
- **그릇**: 둥글고 깊은 덮밥 그릇(민트색)
- **내용물**: 흰 밥 위에 노릇한 치킨 조각 4~5개, 스크램블 에그, 마요네즈 지그재그 선, 김가루 약간
- **대표 색**: 그릇 `#B8E0D2`, 치킨 `#F2A477`, 계란 `#F7D478`, 마요 선 `#FFF8F0`
- **각도**: A (위에서 30°)
- **표시**: 김 1줄
- **구별점**: 「민트 그릇 + 하얀 마요 지그재그」
- **프롬프트**: `chicken mayo rice bowl in a round deep mint bowl, white rice topped with golden fried chicken pieces, scrambled egg, white mayonnaise zigzag drizzle, a pinch of seaweed flakes, light steam, viewed from 30 degrees above`

### P1-10. 얼박사 (에너지 콤보) — `food_eolbaksa.png`
- **게임 설명**: 밤샘 게이머들이 찾는 필수 드링크 (얼음 + 피로회복 음료 + 사이다)
- **컵**: 투명 컵에 얼음 가득, 빨대. 컵 옆에 작은 갈색 유리병 1개(상표 없음)
- **내용물**: 맑은 노란빛 탄산 음료, 위로 올라가는 기포
- **대표 색**: 음료 `#F7D478`, 갈색 병 `#C89F7B`, 얼음 `#DCEEF8`
- **각도**: B (거의 옆에서 15°)
- **표시**: 얼음 가득, 기포 점 4~5개
- **구별점**: 「노란 탄산 + 옆에 갈색 작은 병」. 아이스티(복숭아색)와 확실히 다른 노란색으로
- **프롬프트**: `clear glass full of ice with bright yellow fizzy soda drink and a straw, rising bubbles, a small plain brown glass tonic bottle with no label standing beside it, viewed almost from the side slightly above`

### P1-11. 아샷추 얼음가득 — `food_ashatchu.png`
- **게임 설명**: 한번 맛들이면 계속 찾게 되는 음료 (아이스티에 에스프레소 샷 추가)
- **컵**: 투명 테이크아웃 컵에 돔 뚜껑, 빨대
- **내용물**: **두 층**. 아래는 복숭아색 아이스티, 위는 진한 갈색 에스프레소가 퍼지는 모습. 얼음 가득
- **대표 색**: 아래 층 `#F6C9A8`, 위 층 `#9A7058`, 빨대 `#EE9BB5`
- **각도**: B (거의 옆에서 15°). 층이 나뉜 모습이 잘 보이게
- **표시**: 얼음 4개
- **구별점**: 「복숭아색 위에 갈색 층」. 아이스티·아메리카노 사이에서 두 층이라는 점이 핵심
- **프롬프트**: `iced peach tea with an espresso shot, clear plastic cup with dome lid and pink straw, two distinct layers: light peach tea at the bottom and dark brown espresso swirling on top, lots of ice cubes, viewed almost from the side slightly above`

### P2-12. 계절 한정 스페셜 — `food_seasonal_special.png`
- **게임 설명**: 계절마다 바뀌는 메뉴. 매점에서 제일 많이 남는다 (디저트 분류)
- **그릇**: 굽이 있는 파르페 유리잔
- **내용물**: 크림·과일·시리얼이 층층이 쌓인 디저트, 위에 반짝이는 별 장식 하나
- **대표 색**: 크림 `#FFF8F0`, 딸기 `#F4C2D7`, 시리얼 `#E6CCB2`, 별 `#F7D478`
- **각도**: B (거의 옆에서 15°). 층이 보이게
- **표시**: 작은 반짝임 2개 (「스페셜」 느낌)
- **구별점**: 「굽 있는 유리잔 + 별 장식」
- **선택 작업**: 계절마다 바꾸고 싶으면 위 장식만 바꿔 4장을 더 뽑는다
  - `food_seasonal_special_spring.png`: 딸기와 벚꽃
  - `food_seasonal_special_summer.png`: 수박과 빙수 얼음
  - `food_seasonal_special_autumn.png`: 밤과 단풍잎
  - `food_seasonal_special_winter.png`: 귤과 눈송이
- **프롬프트**: `layered dessert parfait in a footed glass cup, layers of white cream, pink strawberry and beige cereal crunch, a small yellow star decoration on top, two tiny sparkles, viewed almost from the side slightly above`

## 3. 한눈에 구별되는지 확인하기

뽑은 12장을 28×28px로 줄여 한 줄로 놓고, 아래가 바로 구별되면 통과다.

| 헷갈리기 쉬운 짝 | 구별 기준 |
|---|---|
| 김치 컵라면 ↔ 야식 라면 | 종이 컵 용기 ↔ 노란 양은 냄비 |
| 복숭아 아이스티 ↔ 아샷추 | 한 층 복숭아색 ↔ 복숭아색 위에 갈색 층 |
| 아샷추 ↔ 아이스 아메리카노 | 두 층 ↔ 한 층 진갈색 + 종이 슬리브 |
| 얼박사 ↔ 복숭아 아이스티 | 노란 탄산 + 갈색 병 ↔ 복숭아색 + 민트 빨대 |
| 겨울 호떡·붕어빵 ↔ 슈크림 붕어빵 | 둥근 호떡이 주인공 + 종이 홀더 ↔ 물고기 한 마리 |
| 짜계치 ↔ 치킨마요 덮밥 | 갈색 면 + 노른자 ↔ 흰 밥 + 마요 지그재그 + 민트 그릇 |

## 4. 다 뽑은 뒤

파일 12장을 위 파일명 그대로 보내 주면, `public/assets/food/`에 넣고 아래 세 곳에 연결한다. 그림이 없는 메뉴는 지금처럼 공용 아이콘을 그대로 쓴다.
- 손님 주문 말풍선 (지금은 모든 메뉴가 그릇 하나로 통일)
- 매점 탭 메뉴 카드
- 조리 미니게임 가운데 아이콘
