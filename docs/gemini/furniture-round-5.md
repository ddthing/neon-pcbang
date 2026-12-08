# 가구 3D 모델 품질 업그레이드 지시서 (웹 제미나이용)

길모퉁이 PC방 타이쿤의 기본 가구 28종을 다시 만든다. 지금 모델은 상자·원통 몇 개를 겹친 수준이라 허접하다는 사용자 평가가 있었다. 제미나이가 만든 3층 프로층 가구(트로피 진열탑, 캡슐 휴식 포드, 응원 매대 등) 수준의 디테일로 끌어올리는 것이 목표다.

저장소를 볼 수 없으니 필요한 것은 이 문서에 전부 들어 있다. 맨 아래 「이번 차수 대상」에 지금 코드와 크기가 있다.

## 1. 결과물 형식 (반드시 이 모양)

자바스크립트 코드 블록 **하나**로 답한다. `import`·`export`·`class`·`THREE`는 쓰지 않는다.

```js
const MODELS = {
  bear_rug(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;   // 빛나는 부분 (화면·전구·네온)
    const GL = M === "std" ? "glass" : M; // 반투명 유리
    if (M === "std") K.softShadow(b, cx, cz, w * 0.9, d * 0.9);
    b.add("disc", P, "#CFA484", cx, 0.02, cz, w * 0.8, 0.03, d * 0.75);
    // ...
  },
  heart_rug(b, cx, cz, w, d, M, P, K, season) { /* ... */ },
};
```

- 이번 차수 대상 id를 **빠짐없이** 넣는다. 함수 이름이 곧 가구 id다.
- 함수 하나가 가구 하나다. 함수 안에서 작은 도우미 상수나 함수를 만들어 써도 된다. 다른 가구 함수를 부르지 않는다.
- 코드 블록 다음에 가구마다 한 줄씩 「무엇을 바꿨는지」를 적는다. 예: `bear_rug — 귀·주둥이·발바닥 무늬를 단차로 쌓고 테두리 바느질 점선`.

## 2. 좌표와 크기

- 단위: 1 = 바닥 1칸. 바닥은 `y = 0`이고 위가 `+Y`다.
- **앞 = +Z** (손님과 카메라 쪽), 오른쪽 = +X. 화면은 위에서 비스듬히 내려다보는 아이소메트릭이라 윗면과 앞면이 잘 보이고 뒷면은 거의 안 보인다.
- `cx, cz` = 차지하는 바닥 사각형의 중심, `w` = 가로(X) 칸 수, `d` = 깊이(Z) 칸 수.
- 모든 부품은 `cx ± w/2`, `cz ± d/2` 안에 들어가야 한다 (옆 가구·손님 길과 겹치면 안 됨). 0.05 정도 여유를 둔다.
- 높이는 「이번 차수 대상」 표의 높이에서 ±15% 안으로 맞춘다. 사장님 캐릭터 키가 약 1.5다.

## 3. 그리는 함수 — `b.add` 하나뿐

```js
b.add(shape, mat, color, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0)
```

- `x, y, z` = 도형 **중심** 위치. `sx, sy, sz` = 크기 배율. 회전 순서는 Y → X → Z(라디안)이다. **인자 순서가 ry, rx, rz인 것에 주의한다.**
- `color` = `"#RRGGBB"` 문자열.

### 도형 (shape)

| 이름 | 기본 모양 (배율 1일 때) |
|---|---|
| `box` | 1×1×1 상자, 중심 기준 |
| `cyl` | 지름 1·높이 1 원통 (10각), 축 = Y |
| `cyl6` | 같은 원통 8각 (각진 기둥) |
| `cyl5` | 오각기둥 (별 모양 깔개 바탕 등) |
| `disc` | 지름 1·높이 1 원통 16각. 납작하게 눌러 깔개·접시·뚜껑으로 쓴다 |
| `cone` | 지름 1·높이 1 원뿔, 꼭짓점 +Y |
| `ball` | 지름 1 구 |
| `pill` | 캡슐 (지름 0.64·전체 높이 1.08), 축 = Y. 쿠션·손잡이·둥근 막대 |
| `dome` | 반구, 아랫면 납작 (y=0 근처가 바닥). 버튼·전등갓·쿠션 윗면 |
| `bush` | 몽글몽글한 구름 덩어리. 나뭇잎·솜·거품 |
| `star` | 통통한 오각 별, 앞 +Z, 두께 Z |
| `heart` | 통통한 하트, 앞 +Z, 두께 Z |
| `flame` | 물방울·불꽃, 끝이 +Y |
| `ring` | 도넛 (지름 1, 두께 0.12), XY 평면에 서 있음 (구멍이 Z를 봄). 눕히려면 `rx = Math.PI/2` |
| `arch` | 위쪽 반 도넛 (두께 0.18), XY 평면 |
| `band` | 위쪽 반 도넛 (두께 0.14), XY 평면. 손잡이·헤어밴드 |

배율은 굵기까지 같이 늘어난다. 예를 들어 `ring`을 2배로 키우면 테두리도 두꺼워진다.

### 재질 (mat)

| 재질 | 쓰는 곳 |
|---|---|
| `M` (함수 인자) | 딱딱한 표면: 나무·금속·플라스틱·기계 몸통 |
| `P` (함수 인자) | 푹신한 표면: 천·쿠션·깔개·인형·나뭇잎 |
| `G` (`M === "std" ? "glow" : M`) | 스스로 빛나는 것: 모니터 화면, 전구, 네온, LED. 조명을 안 받아 색 그대로 보인다 |
| `GL` (`M === "std" ? "glass" : M`) | 반투명(30%) 유리: 진열장 유리, 자판기 앞창, 공기청정기 창 |

- 재질 이름을 `"std"`, `"plush"`처럼 글자로 직접 쓰지 않는다. 배치 미리보기 때 `M`이 반투명 유령 재질로 바뀌기 때문에 꼭 `M`·`P`·`G`·`GL` 변수를 쓴다.
- 그림자: `if (M === "std") K.softShadow(b, x, z, 가로, 깊이)`. 바닥에 부드러운 원형 그림자를 깐다. 가구마다 하나씩 맨 처음에 깐다.

### 도우미 `K`

- `K.PALETTE` = 게임 공용 색: cream `#F7EFE5`, woodWarm `#E6CCB2`, woodDeep `#C89F7B`, lavender `#C8B6E2`, pink `#F4C2D7`, mint `#B8E0D2`, butter `#F7D478`, peach `#F6C9A8`, sky `#CFE6F5`, plum `#5E5370`, ink `#4A3A48`, leaf `#A8D5B9`, leafDeep `#85BE9E`, white `#FFFDF8`
- `K.boxAt(b, color, x, z, w, h, d, y0 = 0, ry = 0, pick = null, mat = "std")` = 바닥(y0)부터 높이 h만큼 세운 상자. **mat 자리에 M을 넣는다.**
- `K.softShadow(b, x, z, w, d)` = 바닥 그림자 (위 참고)
- `K.plant(b, x, z, scale = 1, tall = false)` = 작은 화분 (소품으로 곁들일 때만)

`season` = 0 봄 · 1 여름 · 2 가을 · 3 겨울. 지금은 `season_prop`(계절 테마 소품)만 쓴다.

## 4. 스타일 규칙 (게임 STYLE_GUIDE.md 요약)

- **NDS 소프트 로우폴리 봉제인형** 느낌: 매트 파스텔, 플라스틱 광택 없음, 모서리는 단차(겹친 상자·얇은 테두리)나 `pill`·`dome`으로 둥글게 보이게 한다.
- **순흑 금지.** 가장 어두운 색은 `#4A3A48`(잉크)·`#5E5370`(자두색)이다. 회색은 보라·베이지 기가 도는 따뜻한 회색을 쓴다.
- 파스텔 2~3톤 겹치기: 몸통 색 + 한 단계 진한 테두리·밑단 + 밝은 윗면 하이라이트.
- 글자·숫자·로고·이모지·실제 상표는 넣지 않는다. 간판·화면은 색 띠·아이콘 모양(별·하트·도형)으로 표현한다.
- 빛나는 재질(G)은 실제 광원에만 쓴다. 장식 전체를 빛나게 하지 않는다.

## 5. 품질 목표 (무엇이 「허접함」이었나)

1. **실루엣**: 위에서 내려다봐도 무엇인지 한눈에 읽혀야 한다. 기능을 말해 주는 대표 부품(자판기의 버튼판·꺼내는 칸, 책장의 책 등, 오락기의 조이스틱·화면)을 크게 또렷하게 둔다.
2. **단차와 테두리**: 큰 면 하나로 끝내지 않는다. 받침대, 몸통, 윗판, 테두리 띠, 손잡이처럼 2~4층으로 나눈다.
3. **작은 소품 2~5개**: 쓰던 흔적을 남긴다. 컵, 쿠션, 리모컨, 스티커 모양 원판, 전선, 꽂힌 만화책 등.
4. **윗면을 신경 쓴다**: 카메라가 위에서 보니 윗면의 무늬·소품이 제일 잘 보인다.
5. 기존 모델의 색 방향(파스텔 톤)과 이름이 주는 느낌은 유지하고, 모양만 풍성하게 한다.

## 6. 성능 제한 (지키지 않으면 반려)

- 가구 하나당 `b.add` 호출: 깔개 류 ≤ 20, 나머지 ≤ 45. 반복문으로 만든 부품도 다 센다.
- `Math.random`, 시간(`Date`, `performance`)을 쓰지 않는다. 같은 입력이면 늘 같은 모양이어야 한다 (정적 묶음이라 움직이지 않는다).
- `new`를 쓰지 않는다. `b.add`와 `K` 도우미, 숫자 계산만 쓴다.

## 7. 확인 방법

사용자가 결과 코드를 「가구 모델 작업대」 페이지에 붙여 넣으면, 게임과 똑같은 셰이더로 지금 모델과 새 모델이 나란히 3D로 보인다. 사장님 키 비교, 회전, 계절 전환도 된다. 사용자가 사진이나 의견을 가져오면 그에 맞춰 고친다.

---

## 이번 차수 대상 — 5차 「매점 주방」 (5종)

| id | 이름 | 바닥 칸 (가로×깊이) | 높이 | 게임 속 설명 |
|---|---|---|---|---|
| `snack_pickup` | 매점 픽업 카운터 (홀을 보는 긴 카운터 + 위 소품) | 10×0.9 | 1.4 | 손님이 음식을 받아 가는 곳. 위에 쟁반·호출벨·라면·음료·메뉴 스탠드 |
| `snack_pos` | 매점 POS 계산대 + 세로 요금판 | 1.12×1.12 (요금판은 뒤로 0.44) | 2.8 | 정산하는 곳. 화면은 줄 선 손님 쪽(서쪽 -X) |
| `snack_cookline` | 매점 조리 라인 (스토브 3구·도마·컵라면) | 7.5×1.1 | 1.4 | 사장님이 요리하는 긴 작업대 |
| `snack_backbench` | 매점 뒤 작업대 (싱크·재료 통·박스·접시) | 7.75×0.85 | 1.85 | 외벽에 붙은 준비대 |
| `snack_fridge` | 매점 유리 냉장고 | 1.1×0.8 | 1.9 | 음료가 보이는 유리문 냉장고 |

### 매점 주방 설비만 다른 점 — 꼭 읽기

- 카탈로그 가구가 아니라 매장 1층 매점 주방에 **늘 서 있는 고정 설비 5개**다. 게임은 돌리지 않고 제자리로 옮겨서만 부른다. 함수 모양은 다른 가구와 같다: `snack_pickup(b, cx, cz, w, d, M, P, K, season)`. `w`·`d`는 늘 표의 값으로 온다.
- **방향**: +Z = 카메라 쪽(주방 안·남쪽), -Z = 홀(북쪽, 손님 쪽), -X = 서쪽(매점 입구·계산 줄).
- 위치 관계 (북→남): 픽업 카운터(z 0) → 사장님이 서는 통로 → 조리 라인(픽업보다 +2.8) → 뒤 작업대(+5.4, 그 뒤는 외벽). POS는 픽업 카운터 서쪽 끝(픽업 중심에서 x -5.5), 냉장고는 동쪽 끝. 설비끼리 닿지 않게 **표의 가로×깊이 안**에서 그린다 (소품은 위로만).
- **게임이 따로 그리는 것 (자리 비워 두기)**:
  - 픽업 카운터 위 2.35 높이에 펜던트 조명 3개(카운터 중심 x -4.1·0·+4.1)가 내려온다 → 카운터 소품은 높이 1.9 이하.
  - 조리 라인: 사장님 조리 자리 = 스토브 가운데 `(cx - 2.25, cz)`. 주문이 오면 여기서 김이 오르고, 그 앞(+Z 0.6) 높이 1.3에 노란 「조리」 표시판(2.2×1.1)이 깜빡인다 → **스토브 3구는 `x = cx - 2.87 / -2.25 / -1.63`, 윗면 높이 1.1~1.3 그대로**, 그 위(x -3.4~-1.1)는 비워 둔다.
  - POS: 계산 줄 손님은 `(cx - 1.25, cz + 0.6)`에 서서 +X를 본다 → 화면·카드 단말기는 서쪽(-X)을 보고, 몸통은 x -0.6보다 서쪽으로 나오지 않게. 요금판은 사장님 머리 위로 보이게 높게(지금 2.0~2.8).
- 각 설비 `b.add` **최대 45개**. 계절(`season`)은 쓰지 않아도 된다.
- 결과는 `const MODELS = { snack_pickup(...) {...}, snack_pos(...) {...}, snack_cookline(...) {...}, snack_backbench(...) {...}, snack_fridge(...) {...} }`.

### 지금 코드 (참고용 — 이걸 더 풍성하게 다시 만든다)

지금 코드는 게임 렌더러의 함수 하나다. `PALETTE` = `K.PALETTE`, `boxAt` = `K.boxAt`, `softShadow` = `K.softShadow`, `plant` = `K.plant`.

```js
  snack_pickup(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz, w + 0.4, 1.35);
    // 긴 라벤더·크림 픽업 카운터 본체 + 상판 + 걸레받이
    b.add("box", M, K.PALETTE.plum, cx, 0.06, cz, w - 0.12, 0.12, 0.78);
    b.add("box", M, K.PALETTE.lavender, cx, 0.55, cz, w - 0.04, 0.86, 0.84);
    b.add("box", M, K.PALETTE.woodWarm, cx, 0.97, cz, w, 0.03, 0.88);
    b.add("box", M, K.PALETTE.cream, cx, 1.02, cz, w, 0.08, 0.9);
    // 홀(-Z) 쪽 파스텔 포인트 패널 + 주방(+Z) 쪽 수납장 문 2개
    b.add("box", M, "#B5A0D0", cx, 0.54, cz - 0.425, w - 0.24, 0.62, 0.025);
    const tileCols = [K.PALETTE.pink, K.PALETTE.butter, K.PALETTE.mint, K.PALETTE.sky];
    for (let i = 0; i < 4; i++) {
      b.add("box", M, tileCols[i], cx - w / 2 + 1.3 + (i * (w - 2.6)) / 3, 0.54, cz - 0.442, 0.72, 0.46, 0.02);
    }
    for (let s = -1; s <= 1; s += 2) {
      b.add("box", M, K.PALETTE.cream, cx + s * 2.4, 0.52, cz + 0.425, 3.6, 0.66, 0.02);
      b.add("pill", M, K.PALETTE.woodDeep, cx + s * 2.4, 0.66, cz + 0.445, 0.035, 0.36, 0.035, 0, 0, Math.PI / 2);
    }
    // 좌측 서빙 쟁반 + 라면 그릇 + 아이스 음료 + 냅킨 통
    b.add("box", M, K.PALETTE.woodWarm, cx - 2.5, 1.08, cz, 1.54, 0.035, 0.62);
    b.add("box", P, K.PALETTE.cream, cx - 2.5, 1.1, cz, 1.38, 0.014, 0.5);
    b.add("cyl", M, "#F7A889", cx - 2.86, 1.19, cz - 0.02, 0.42, 0.18, 0.42);
    b.add("disc", M, "#FFE099", cx - 2.86, 1.285, cz - 0.02, 0.36, 0.02, 0.36);
    b.add("ball", P, K.PALETTE.white, cx - 2.8, 1.3, cz + 0.03, 0.11, 0.04, 0.11);
    b.add("ball", P, K.PALETTE.leafDeep, cx - 2.94, 1.3, cz - 0.06, 0.08, 0.04, 0.08);
    b.add("pill", M, K.PALETTE.woodDeep, cx - 2.86, 1.31, cz + 0.12, 0.022, 0.38, 0.022, 0.2, 0, Math.PI / 2);
    b.add("cyl", GL, K.PALETTE.sky, cx - 2.02, 1.21, cz + 0.08, 0.18, 0.24, 0.18);
    b.add("cyl", P, "#A8CCE6", cx - 2.02, 1.19, cz + 0.08, 0.14, 0.18, 0.14);
    b.add("cyl", M, K.PALETTE.pink, cx - 1.99, 1.36, cz + 0.08, 0.02, 0.14, 0.02, 0, 0, -0.2);
    b.add("box", M, K.PALETTE.mint, cx - 3.85, 1.16, cz, 0.28, 0.2, 0.22);
    b.add("box", P, K.PALETTE.white, cx - 3.85, 1.24, cz, 0.22, 0.12, 0.14);
    // 중앙 호출벨 + 진동벨 충전기 + 기울어진 메뉴 스탠드
    b.add("disc", M, K.PALETTE.plum, cx - 0.65, 1.08, cz + 0.1, 0.26, 0.04, 0.26);
    b.add("dome", M, K.PALETTE.butter, cx - 0.65, 1.1, cz + 0.1, 0.21, 0.11, 0.21);
    b.add("ball", M, K.PALETTE.white, cx - 0.65, 1.215, cz + 0.1, 0.05, 0.03, 0.05);
    b.add("box", M, K.PALETTE.plum, cx - 0.05, 1.09, cz + 0.06, 0.34, 0.06, 0.26);
    b.add("disc", M, K.PALETTE.pink, cx - 0.05, 1.14, cz + 0.06, 0.22, 0.035, 0.22);
    b.add("disc", M, K.PALETTE.pink, cx - 0.05, 1.18, cz + 0.06, 0.22, 0.035, 0.22);
    b.add("ball", G, K.PALETTE.mint, cx + 0.08, 1.13, cz + 0.16, 0.035, 0.035, 0.035);
    b.add("box", M, K.PALETTE.woodWarm, cx + 1.0, 1.28, cz, 0.84, 0.44, 0.08, 0, -0.24, 0);
    b.add("box", G, "#FFF4D2", cx + 1.0, 1.29, cz - 0.046, 0.72, 0.34, 0.02, 0, -0.24, 0);
    b.add("box", M, K.PALETTE.pink, cx + 0.84, 1.34, cz - 0.06, 0.28, 0.07, 0.015, 0, -0.24, 0);
    b.add("box", M, K.PALETTE.mint, cx + 1.16, 1.24, cz - 0.06, 0.28, 0.07, 0.015, 0, -0.24, 0);
    // 우측 유리 베이커리 돔 쇼케이스 + 빵 2종 + 미니 화분
    b.add("disc", M, K.PALETTE.woodWarm, cx + 2.85, 1.08, cz, 0.62, 0.04, 0.62);
    b.add("ball", P, K.PALETTE.peach, cx + 2.74, 1.16, cz - 0.04, 0.24, 0.14, 0.2);
    b.add("dome", P, "#F4B8CC", cx + 2.96, 1.1, cz + 0.06, 0.2, 0.14, 0.2);
    b.add("dome", GL, "#DFF3FB", cx + 2.85, 1.1, cz, 0.56, 0.32, 0.56);
    b.add("ball", M, K.PALETTE.butter, cx + 2.85, 1.43, cz, 0.07, 0.06, 0.07);
    b.add("cyl", M, K.PALETTE.cream, cx + 4.25, 1.16, cz, 0.22, 0.2, 0.22);
    b.add("bush", P, K.PALETTE.leaf, cx + 4.25, 1.32, cz, 0.3, 0.22, 0.3);
  },

  snack_pos(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz, 1.28, 1.28);
    // 계산대 본체 (서쪽 -0.56 이내 유지)
    b.add("box", M, K.PALETTE.plum, cx, 0.05, cz, 0.98, 0.1, 0.98);
    b.add("box", M, K.PALETTE.lavender, cx, 0.54, cz, 1.04, 0.88, 1.04);
    b.add("box", M, K.PALETTE.cream, cx, 0.54, cz + 0.525, 0.84, 0.66, 0.02);
    b.add("box", M, K.PALETTE.cream, cx - 0.525, 0.54, cz, 0.02, 0.66, 0.84);
    b.add("box", M, K.PALETTE.cream, cx, 1.02, cz, 1.12, 0.08, 1.12);
    // 금전함 + 양면 POS 모니터 (손님 화면: 서쪽 -X)
    b.add("box", M, K.PALETTE.plum, cx + 0.12, 1.11, cz, 0.48, 0.1, 0.54);
    b.add("pill", M, K.PALETTE.cream, cx + 0.37, 1.11, cz, 0.03, 0.22, 0.03, 0, Math.PI / 2, 0);
    b.add("cyl", M, K.PALETTE.plum, cx + 0.1, 1.24, cz, 0.1, 0.18, 0.1);
    b.add("box", M, K.PALETTE.plum, cx + 0.08, 1.38, cz, 0.16, 0.36, 0.48);
    b.add("box", G, "#C9F2E4", cx - 0.005, 1.38, cz, 0.025, 0.28, 0.4);
    b.add("box", G, "#FFE58F", cx - 0.02, 1.44, cz, 0.015, 0.06, 0.3);
    b.add("box", G, K.PALETTE.sky, cx + 0.165, 1.38, cz, 0.025, 0.26, 0.36);
    // 서쪽(-X) 카드 단말기 + 영수증 프린터 + 사탕 유리병 + 바코드 스캐너
    b.add("box", M, "#F4A7B9", cx - 0.32, 1.11, cz + 0.26, 0.22, 0.08, 0.2, 0, 0, 0.24);
    b.add("box", G, "#FFF3CF", cx - 0.33, 1.155, cz + 0.26, 0.12, 0.02, 0.12, 0, 0, 0.24);
    b.add("box", M, K.PALETTE.white, cx - 0.28, 1.12, cz - 0.14, 0.18, 0.12, 0.18);
    b.add("box", P, K.PALETTE.white, cx - 0.34, 1.2, cz - 0.14, 0.02, 0.09, 0.11, 0, 0, 0.35);
    b.add("cyl", GL, "#DFF3FB", cx - 0.32, 1.16, cz - 0.36, 0.16, 0.18, 0.16);
    b.add("ball", P, K.PALETTE.butter, cx - 0.32, 1.14, cz - 0.36, 0.11, 0.1, 0.11);
    b.add("pill", M, K.PALETTE.plum, cx + 0.24, 1.1, cz + 0.34, 0.06, 0.2, 0.06, 0.4, 0, Math.PI / 2);
    // 사장님 머리 위로 높게 세운 세로 요금판 (y = 2.0 ~ 2.86)
    const bx = cx + 0.34;
    const bz = cz - 0.42;
    b.add("cyl", M, K.PALETTE.cream, bx - 0.26, 1.6, bz, 0.065, 1.12, 0.065);
    b.add("cyl", M, K.PALETTE.cream, bx + 0.26, 1.6, bz, 0.065, 1.12, 0.065);
    b.add("box", M, K.PALETTE.woodDeep, bx, 2.42, bz, 1.04, 0.82, 0.09);
    b.add("box", M, K.PALETTE.plum, bx, 2.42, bz + 0.02, 0.94, 0.72, 0.07);
    b.add("box", G, "#FFF3DA", bx, 2.42, bz + 0.056, 0.86, 0.64, 0.02);
    b.add("box", M, K.PALETTE.pink, bx, 2.84, bz + 0.04, 1.06, 0.07, 0.18);
    b.add("ball", G, "#FFF2B2", bx - 0.28, 2.79, bz + 0.09, 0.07, 0.06, 0.07);
    b.add("ball", G, "#FFF2B2", bx + 0.28, 2.79, bz + 0.09, 0.07, 0.06, 0.07);
    const rowCols = [K.PALETTE.mint, K.PALETTE.butter, K.PALETTE.pink];
    for (let i = 0; i < 3; i++) {
      const ry = 2.6 - i * 0.19;
      b.add("box", M, rowCols[i], bx - 0.22, ry, bz + 0.07, 0.3, 0.09, 0.015);
      b.add("box", M, "#CFC6D8", bx + 0.19, ry, bz + 0.07, 0.34, 0.05, 0.015);
    }
  },

  snack_cookline(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, w + 0.35, 1.45);
    // 긴 스틸·크림 조리대 본체 + 전면 수납장 3칸 + 화구 다이얼 3개
    b.add("box", M, K.PALETTE.plum, cx, 0.05, cz, w - 0.16, 0.1, 0.96);
    b.add("box", M, K.PALETTE.cream, cx, 0.51, cz, w - 0.06, 0.82, 1.04);
    b.add("box", M, "#DDE3EA", cx, 0.95, cz, w, 0.06, 1.1);
    for (let i = -1; i <= 1; i++) {
      b.add("box", M, "#EFE3D3", cx + i * 2.2, 0.48, cz + 0.525, 1.9, 0.64, 0.02);
      b.add("pill", M, "#B8C4D0", cx + i * 2.2, 0.64, cz + 0.545, 0.035, 0.34, 0.035, 0, 0, Math.PI / 2);
    }
    for (let i = 0; i < 3; i++) {
      const sx = cx - 2.25 + (i - 1) * 0.62;
      b.add("cyl", M, "#F7A889", sx, 0.85, cz + 0.535, 0.08, 0.04, 0.08, 0, Math.PI / 2, 0);
    }
    // 스토브 3구 (위치 고정: cx - 2.87 / -2.25 / -1.63, 윗면 높이 1.1~1.3, 위쪽 비움)
    b.add("box", M, K.PALETTE.ink, cx - 2.25, 0.995, cz, 2.06, 0.03, 0.84);
    const potCols = ["#F4A7B9", K.PALETTE.butter, "#F7A889"];
    const soupCols = ["#FFE499", "#FFB866", "#FFF3CF"];
    for (let i = 0; i < 3; i++) {
      const sx = cx - 2.25 + (i - 1) * 0.62;
      b.add("ring", G, "#F7A889", sx, 1.02, cz, 0.42, 0.42, 0.18, 0, Math.PI / 2, 0);
      b.add("cyl", M, potCols[i], sx, 1.12, cz, 0.38, 0.18, 0.38);
      b.add("disc", M, soupCols[i], sx, 1.215, cz, 0.33, 0.02, 0.33);
      b.add("pill", M, K.PALETTE.plum, sx, 1.16, cz + 0.25, 0.038, 0.2, 0.038, 0, Math.PI / 2, 0);
    }
    // 중앙 원목 도마 + 채소 + 식칼 + 뒤쪽 양념통 랙
    b.add("box", M, K.PALETTE.woodWarm, cx + 0.7, 1.005, cz + 0.06, 1.1, 0.05, 0.64);
    b.add("bush", P, K.PALETTE.leaf, cx + 0.42, 1.09, cz + 0.04, 0.26, 0.16, 0.24);
    b.add("disc", P, "#F7A889", cx + 0.68, 1.045, cz + 0.16, 0.13, 0.025, 0.13);
    b.add("disc", P, "#F28B9B", cx + 0.84, 1.045, cz + 0.12, 0.13, 0.025, 0.13);
    b.add("box", M, "#DDE3EA", cx + 1.02, 1.04, cz + 0.04, 0.1, 0.015, 0.26, 0.2);
    b.add("pill", M, K.PALETTE.plum, cx + 0.99, 1.045, cz + 0.22, 0.04, 0.14, 0.04, 0.2, Math.PI / 2, 0);
    b.add("box", M, K.PALETTE.woodDeep, cx + 0.7, 1.04, cz - 0.36, 0.76, 0.12, 0.2);
    b.add("cyl", M, K.PALETTE.butter, cx + 0.52, 1.14, cz - 0.36, 0.13, 0.18, 0.13);
    b.add("cyl", M, K.PALETTE.pink, cx + 0.86, 1.14, cz - 0.36, 0.13, 0.18, 0.13);
    // 우측 피라미드 컵라면 6개 + 전기포트
    const cupCols = ["#F28B9B", K.PALETTE.butter, K.PALETTE.peach];
    for (let i = 0; i < 3; i++) {
      b.add("cyl", P, cupCols[i], cx + 2.02 + i * 0.34, 1.1, cz + 0.14, 0.27, 0.24, 0.27);
    }
    b.add("cyl", P, K.PALETTE.butter, cx + 2.19, 1.34, cz + 0.1, 0.26, 0.24, 0.26);
    b.add("cyl", P, K.PALETTE.peach, cx + 2.53, 1.34, cz + 0.1, 0.26, 0.24, 0.26);
    b.add("cyl", P, "#F28B9B", cx + 2.36, 1.1, cz - 0.22, 0.27, 0.24, 0.27);
    b.add("cyl", M, K.PALETTE.white, cx + 3.28, 1.14, cz, 0.28, 0.32, 0.28);
    b.add("dome", M, K.PALETTE.mint, cx + 3.28, 1.3, cz, 0.24, 0.08, 0.24);
    b.add("band", M, K.PALETTE.plum, cx + 3.44, 1.16, cz, 0.18, 0.18, 0.14, 0, 0, -Math.PI / 2);
  },

  snack_backbench(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, w + 0.3, 1.05);
    // 긴 뒤 작업대 본체 + 스틸 상판 + 뒤 벽 백스플래시 + 상부 벽 선반
    b.add("box", M, K.PALETTE.plum, cx, 0.05, cz, w - 0.14, 0.1, 0.74);
    b.add("box", M, K.PALETTE.cream, cx, 0.5, cz, w - 0.04, 0.8, 0.8);
    b.add("box", M, "#DDE3EA", cx, 0.93, cz, w, 0.06, 0.85);
    b.add("box", M, "#CFD8E2", cx, 1.08, cz + 0.405, w, 0.24, 0.04);
    b.add("box", M, K.PALETTE.woodWarm, cx + 0.7, 1.64, cz + 0.24, 4.2, 0.05, 0.32);
    b.add("box", M, K.PALETTE.plum, cx - 1.0, 1.56, cz + 0.34, 0.08, 0.16, 0.14);
    b.add("box", M, K.PALETTE.plum, cx + 2.4, 1.56, cz + 0.34, 0.08, 0.16, 0.14);
    b.add("pill", G, "#FFF2C2", cx + 0.7, 1.6, cz + 0.22, 0.04, 2.8, 0.04, 0, 0, Math.PI / 2);
    // 좌측 싱크대 + 곡선 수전 + 세제/스펀지 + 식기 건조대
    b.add("box", M, "#B8C8D8", cx - 2.65, 0.965, cz - 0.02, 1.26, 0.04, 0.56);
    b.add("disc", M, K.PALETTE.plum, cx - 2.65, 0.988, cz - 0.02, 0.14, 0.015, 0.14);
    b.add("cyl", M, "#C8D4E0", cx - 2.65, 1.14, cz + 0.28, 0.06, 0.36, 0.06);
    b.add("arch", M, "#C8D4E0", cx - 2.65, 1.32, cz + 0.18, 0.22, 0.22, 0.18, Math.PI / 2, 0, 0);
    b.add("cyl", M, K.PALETTE.mint, cx - 3.45, 1.07, cz + 0.12, 0.12, 0.2, 0.12);
    b.add("box", P, K.PALETTE.butter, cx - 3.45, 0.99, cz - 0.14, 0.16, 0.06, 0.11);
    b.add("box", M, K.PALETTE.white, cx - 1.56, 1.02, cz, 0.56, 0.12, 0.44);
    b.add("disc", M, K.PALETTE.white, cx - 1.66, 1.14, cz, 0.34, 0.03, 0.34, 0, 0, Math.PI / 2);
    b.add("disc", M, K.PALETTE.white, cx - 1.46, 1.14, cz, 0.34, 0.03, 0.34, 0, 0, Math.PI / 2);
    // 중앙 파스텔 밀폐 재료통 3개 + 뚜껑
    const tubCols = [K.PALETTE.mint, K.PALETTE.pink, K.PALETTE.butter];
    for (let i = 0; i < 3; i++) {
      const tx = cx - 0.55 + i * 0.62;
      b.add("cyl", P, tubCols[i], tx, 1.1, cz, 0.4, 0.28, 0.4);
      b.add("disc", M, K.PALETTE.white, tx, 1.25, cz, 0.43, 0.035, 0.43);
    }
    // 우측 식자재 박스 3단 + 쌓인 도자기 접시 4장
    const boxCols = [K.PALETTE.peach, "#F28B9B", K.PALETTE.butter];
    for (let i = 0; i < 3; i++) {
      b.add("box", M, boxCols[i], cx + 1.85, 1.09 + i * 0.26, cz, 0.88 - i * 0.06, 0.24, 0.56, i * 0.08, 0, 0);
    }
    for (let i = 0; i < 4; i++) {
      b.add("disc", M, K.PALETTE.white, cx + 3.22, 0.99 + i * 0.055, cz, 0.48, 0.045, 0.48);
    }
    // 상부 선반 소스병 3개 + 수납 바구니 2개
    b.add("cyl", M, "#F4A7B9", cx - 0.8, 1.78, cz + 0.22, 0.14, 0.24, 0.14);
    b.add("cyl", M, K.PALETTE.butter, cx - 0.52, 1.77, cz + 0.22, 0.14, 0.22, 0.14);
    b.add("cyl", M, K.PALETTE.mint, cx - 0.24, 1.78, cz + 0.22, 0.14, 0.24, 0.14);
    b.add("box", P, K.PALETTE.woodWarm, cx + 1.05, 1.77, cz + 0.22, 0.72, 0.2, 0.26);
    b.add("box", P, K.PALETTE.lavender, cx + 2.0, 1.77, cz + 0.22, 0.72, 0.2, 0.26);
  },

  snack_fridge(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz, 1.25, 0.96);
    // 속이 빈 민트 냉장고 캐비닛 (앞쪽을 비워 유리문 너머로 음료가 또렷이 보이게 구성)
    b.add("box", M, K.PALETTE.plum, cx, 0.07, cz, 1.06, 0.14, 0.76);
    b.add("box", M, "#8A7D9E", cx, 0.07, cz + 0.385, 0.86, 0.06, 0.025);
    b.add("box", M, K.PALETTE.mint, cx, 1.02, cz - 0.33, 1.1, 1.76, 0.14);
    b.add("box", G, "#F2FAFF", cx, 0.96, cz - 0.25, 0.88, 1.48, 0.02);
    b.add("box", M, K.PALETTE.mint, cx - 0.5, 1.02, cz, 0.1, 1.76, 0.76);
    b.add("box", M, K.PALETTE.mint, cx + 0.5, 1.02, cz, 0.1, 1.76, 0.76);
    b.add("box", M, K.PALETTE.mint, cx, 1.8, cz, 1.1, 0.2, 0.8);
    b.add("box", G, "#FFF4CC", cx, 1.81, cz + 0.405, 0.88, 0.1, 0.025);
    b.add("box", M, K.PALETTE.white, cx, 0.17, cz + 0.04, 0.9, 0.06, 0.62);
    // 내부 선반 3단 + 음료병 12개 + 최상단 병뚜껑 4개
    const bottles = ["#F4A7B9", K.PALETTE.butter, "#A8CCE6", K.PALETTE.lavender];
    for (let row = 0; row < 3; row++) {
      const sy = 0.22 + row * 0.47;
      b.add("box", M, K.PALETTE.white, cx, sy, cz + 0.06, 0.88, 0.025, 0.54);
      for (let i = 0; i < 4; i++) {
        const bx = cx - 0.31 + i * 0.205;
        b.add("cyl", P, bottles[(i + row) % 4], bx, sy + 0.16, cz + 0.12, 0.12, 0.29, 0.12);
      }
    }
    for (let i = 0; i < 4; i++) {
      b.add("disc", M, K.PALETTE.white, cx - 0.31 + i * 0.205, 1.47, cz + 0.12, 0.075, 0.03, 0.075);
    }
    // 전면 유리문 프레임 4변 + 투명 유리판 + 세로 손잡이
    b.add("box", M, K.PALETTE.white, cx - 0.44, 0.94, cz + 0.38, 0.06, 1.5, 0.04);
    b.add("box", M, K.PALETTE.white, cx + 0.44, 0.94, cz + 0.38, 0.06, 1.5, 0.04);
    b.add("box", M, K.PALETTE.white, cx, 1.68, cz + 0.38, 0.94, 0.06, 0.04);
    b.add("box", M, K.PALETTE.white, cx, 0.2, cz + 0.38, 0.94, 0.06, 0.04);
    b.add("box", GL, "#E8F7FF", cx, 0.94, cz + 0.38, 0.84, 1.42, 0.025);
    b.add("pill", M, "#D8D2DC", cx - 0.43, 0.96, cz + 0.415, 0.045, 0.44, 0.045);
    // 냉장고 지붕 위 미니 음료 박스 + 병 2개
    b.add("box", M, K.PALETTE.woodWarm, cx + 0.16, 1.97, cz - 0.04, 0.44, 0.14, 0.36);
    b.add("cyl", P, "#F4A7B9", cx + 0.06, 2.08, cz - 0.04, 0.1, 0.16, 0.1);
    b.add("cyl", P, K.PALETTE.mint, cx + 0.24, 2.08, cz - 0.04, 0.1, 0.16, 0.1);
  },
```
