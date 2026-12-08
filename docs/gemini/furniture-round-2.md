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

## 이번 차수 대상 — 2차 「손님 가구」 (9종)

| id | 이름 | 바닥 칸 (가로×깊이) | 높이 | 게임 속 설명 |
|---|---|---|---|---|
| `bookshelf` | 원목 만화 책장 | 2×2 | 1.65 | 만화책과 공략집이 꽂힌 우드 책장 |
| `arcade_cab` | 레트로 오락기 | 1×2 | 1.65 | 기다리는 손님이 덜 지루해하고 팁도 잘 나와요 |
| `vending` | 파스텔 자판기 | 1×2 | 1.75 | 매점 인기도가 올라가는 음료 자판기 |
| `rest_sofa` | 휴게실 소파 | 2×1 | 0.95 | 배치하면 알바 피로 회복 속도 ×2 |
| `massage_chair` | 안마의자석 | 2×2 | 1.25 | 주변 좌석 요금 +12%(최대 +24%) · 만족도 +4 |
| `figure_case` | 피규어 진열장 | 1×2 | 1.72 | 주변 학생·게이머 손님 만족도 +6 |
| `cat_tower` | 상주 고양이·캣타워 | 2×2 | 1.65 | 주변 만족도 +3 · 팁 확률 +8% |
| `self_kiosk` | 셀프 키오스크 | 1×2 | 1.85 | 주문 대기로 깎이는 만족도 −20% |
| `charger_station` | 충전기 대여함 | 1×1 | 1.45 | 나가는 손님 35%가 충전기를 빌려 가요 (+5G) |

### 지금 코드 (참고용 — 이걸 더 풍성하게 다시 만든다)

지금 코드는 `furnitureModel(b, itemId, cx, cz, w, d, M, P)` 안의 `switch` 조각이다. `PALETTE` = `K.PALETTE`, `boxAt` = `K.boxAt`, `softShadow` = `K.softShadow`, `plant` = `K.plant`.

```js
  bookshelf(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 1.8, 1.75);
    // 뒤쪽 원목 만화 책장 본체
    const bz = cz - 0.38;
    b.add("box", M, "#B88A65", cx, 0.05, bz, 1.74, 0.1, 0.56);
    b.add("box", M, "#D4AD8A", cx, 0.82, bz - 0.24, 1.68, 1.44, 0.05);
    b.add("box", M, K.PALETTE.woodWarm, cx - 0.82, 0.82, bz, 0.08, 1.46, 0.52);
    b.add("box", M, K.PALETTE.woodWarm, cx + 0.82, 0.82, bz, 0.08, 1.46, 0.52);
    b.add("box", M, K.PALETTE.woodWarm, cx, 0.8, bz, 0.06, 1.38, 0.46);
    for (let r = 0; r < 4; r++) {
      b.add("box", M, K.PALETTE.woodWarm, cx, 0.12 + r * 0.46, bz, 1.72, 0.05, 0.52);
    }
    b.add("box", M, K.PALETTE.woodDeep, cx, 1.56, bz, 1.8, 0.05, 0.58);
    // 3단 선반 만화책 묶음 + 끝부분 기울어진 책
    const cols = ["#F4A7B9", K.PALETTE.mint, K.PALETTE.butter, K.PALETTE.lavender, K.PALETTE.sky, K.PALETTE.peach];
    for (let row = 0; row < 3; row++) {
      const sy = 0.31 + row * 0.46;
      for (let i = 0; i < 4; i++) {
        const bx = cx - 0.6 + i * 0.4 + (i >= 2 ? 0.04 : -0.04);
        const bh = 0.32 - ((i + row) % 2) * 0.05;
        b.add("box", P, cols[(i + row * 2) % 6], bx, sy - (0.32 - bh) * 0.5, bz + 0.04, 0.24, bh, 0.34);
      }
    }
    b.add("box", P, "#F4A7B9", cx - 0.22, 0.77, bz + 0.06, 0.1, 0.3, 0.32, 0, 0, 0.28);
    b.add("box", P, K.PALETTE.sky, cx + 0.22, 1.23, bz + 0.06, 0.1, 0.28, 0.32, 0, 0, -0.26);
    // 책장 윗면 소품 (미니 화분 · 곰돌이 북엔드 · 공략집 2권 · 클립 조명)
    b.add("cyl", M, K.PALETTE.mint, cx - 0.62, 1.66, bz + 0.04, 0.18, 0.16, 0.18);
    b.add("bush", P, K.PALETTE.leafDeep, cx - 0.62, 1.78, bz + 0.04, 0.22, 0.16, 0.22);
    b.add("ball", P, "#D6AA88", cx - 0.12, 1.68, bz + 0.02, 0.2, 0.2, 0.18);
    b.add("ball", P, "#C49370", cx - 0.19, 1.77, bz + 0.02, 0.08, 0.08, 0.08);
    b.add("ball", P, "#C49370", cx - 0.05, 1.77, bz + 0.02, 0.08, 0.08, 0.08);
    b.add("box", P, K.PALETTE.pink, cx + 0.26, 1.61, bz + 0.04, 0.28, 0.05, 0.22, 0.12);
    b.add("box", P, K.PALETTE.sky, cx + 0.28, 1.66, bz + 0.04, 0.24, 0.045, 0.2, -0.15);
    b.add("cyl", M, K.PALETTE.butter, cx + 0.68, 1.68, bz - 0.06, 0.04, 0.2, 0.04, 0, 0.3, 0);
    b.add("ball", G, "#FFF3C4", cx + 0.68, 1.77, bz + 0.02, 0.11, 0.11, 0.11);
    // 앞쪽 독서 코너 (러그 · 만화 상자 · 민트 방석 · 펼쳐진 책)
    const fz = cz + 0.44;
    b.add("disc", P, K.PALETTE.cream, cx, 0.015, fz, 1.36, 0.025, 0.78);
    b.add("box", M, K.PALETTE.woodDeep, cx - 0.44, 0.14, fz + 0.04, 0.4, 0.24, 0.34);
    b.add("box", P, "#F4A7B9", cx - 0.5, 0.24, fz + 0.04, 0.09, 0.22, 0.24);
    b.add("box", P, K.PALETTE.butter, cx - 0.38, 0.24, fz + 0.04, 0.09, 0.2, 0.24, 0, 0, -0.18);
    b.add("dome", P, K.PALETTE.mint, cx + 0.36, 0.025, fz + 0.02, 0.5, 0.16, 0.5);
    b.add("ring", P, K.PALETTE.white, cx + 0.36, 0.05, fz + 0.02, 0.5, 0.5, 0.28, 0, Math.PI / 2, 0);
    b.add("ball", P, K.PALETTE.butter, cx + 0.36, 0.185, fz + 0.02, 0.07, 0.045, 0.07);
    b.add("box", P, K.PALETTE.white, cx - 0.04, 0.04, fz + 0.14, 0.16, 0.025, 0.2, 0.2, 0, 0.14);
    b.add("box", P, K.PALETTE.white, cx + 0.1, 0.04, fz + 0.11, 0.16, 0.025, 0.2, 0.2, 0, -0.14);
  },

  arcade_cab(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.9, 1.75);
    const az = cz - 0.26;
    // 하단 코인 도어 + 캐비닛 본체 + 측면 라벤더 몰딩
    b.add("box", M, K.PALETTE.plum, cx, 0.06, az, 0.78, 0.12, 0.64);
    b.add("box", M, "#F4B8CC", cx, 0.54, az, 0.8, 0.86, 0.66);
    b.add("box", M, "#7A6B8F", cx, 0.44, az + 0.34, 0.42, 0.42, 0.04);
    b.add("box", G, "#FFE58F", cx - 0.08, 0.5, az + 0.365, 0.07, 0.09, 0.02);
    b.add("box", G, "#FFE58F", cx + 0.08, 0.5, az + 0.365, 0.07, 0.09, 0.02);
    b.add("box", M, K.PALETTE.lavender, cx - 0.41, 0.92, az, 0.04, 1.54, 0.7);
    b.add("box", M, K.PALETTE.lavender, cx + 0.41, 0.92, az, 0.04, 1.54, 0.7);
    // 조작부 데크 + 조이스틱 + 버튼 4개
    b.add("box", M, K.PALETTE.lavender, cx, 0.93, az + 0.24, 0.82, 0.11, 0.36, 0, 0.14, 0);
    b.add("cyl", M, K.PALETTE.white, cx - 0.2, 1.04, az + 0.28, 0.028, 0.12, 0.028);
    b.add("ball", P, "#E87A96", cx - 0.2, 1.11, az + 0.28, 0.09, 0.09, 0.09);
    const btnPos = [[0.04, 0.26, K.PALETTE.butter], [0.15, 0.24, K.PALETTE.mint], [0.09, 0.34, K.PALETTE.sky], [0.22, 0.32, "#F49BB8"]];
    for (let i = 0; i < 4; i++) {
      b.add("dome", M, btnPos[i][2], cx + btnPos[i][0], 0.99, az + btnPos[i][1], 0.075, 0.038, 0.075);
    }
    // 비스듬한 CRT 화면 + 레트로 도형 그래픽
    b.add("box", M, K.PALETTE.plum, cx, 1.24, az + 0.1, 0.76, 0.5, 0.2, 0, -0.22, 0);
    b.add("box", G, "#C8EAF7", cx, 1.24, az + 0.19, 0.62, 0.38, 0.04, 0, -0.22, 0);
    b.add("star", G, "#FFF099", cx - 0.12, 1.28, az + 0.22, 0.14, 0.14, 0.025, 0, -0.22, 0);
    b.add("heart", G, "#F49BB8", cx + 0.14, 1.32, az + 0.22, 0.09, 0.09, 0.025, 0, -0.22, 0);
    b.add("heart", G, "#F49BB8", cx + 0.23, 1.32, az + 0.22, 0.09, 0.09, 0.025, 0, -0.22, 0);
    b.add("box", G, K.PALETTE.leafDeep, cx, 1.11, az + 0.24, 0.52, 0.06, 0.02, 0, -0.22, 0);
    // 상단 마키 간판 + 발광 패널 + 지붕 스피커/음료 캔
    b.add("box", M, "#A993D1", cx, 1.58, az + 0.02, 0.84, 0.24, 0.72);
    b.add("box", G, "#FFEAB8", cx, 1.58, az + 0.38, 0.68, 0.14, 0.03);
    b.add("star", G, "#F4A8C4", cx, 1.58, az + 0.4, 0.11, 0.11, 0.02);
    b.add("ball", G, K.PALETTE.mint, cx - 0.22, 1.58, az + 0.4, 0.055, 0.055, 0.055);
    b.add("ball", G, K.PALETTE.sky, cx + 0.22, 1.58, az + 0.4, 0.055, 0.055, 0.055);
    b.add("box", M, K.PALETTE.plum, cx, 1.71, az + 0.02, 0.54, 0.03, 0.12);
    b.add("cyl", M, K.PALETTE.butter, cx + 0.28, 1.76, az - 0.14, 0.08, 0.12, 0.08);
    b.add("disc", M, K.PALETTE.white, cx + 0.28, 1.825, az - 0.14, 0.07, 0.012, 0.07);
    // 앞쪽 전용 아케이드 원형 스툴 + 매트
    const sz = cz + 0.56;
    b.add("disc", P, K.PALETTE.cream, cx, 0.012, sz, 0.68, 0.02, 0.68);
    b.add("ring", M, "#D8D2DC", cx, 0.04, sz, 0.38, 0.38, 0.2, 0, Math.PI / 2, 0);
    b.add("cyl", M, "#D8D2DC", cx, 0.27, sz, 0.06, 0.46, 0.06);
    b.add("ring", M, "#B5A8C4", cx, 0.2, sz, 0.3, 0.3, 0.16, 0, Math.PI / 2, 0);
    b.add("cyl", P, K.PALETTE.mint, cx, 0.52, sz, 0.42, 0.1, 0.42);
    b.add("ring", P, K.PALETTE.white, cx, 0.52, sz, 0.43, 0.43, 0.2, 0, Math.PI / 2, 0);
    b.add("dome", P, "#C9EBDF", cx, 0.56, sz, 0.4, 0.07, 0.4);
  },

  vending(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.9, 1.78);
    const vz = cz - 0.18;
    // 받침 발 4개 + 파스텔 핑크 본체 + 상단 크림 캡
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        b.add("cyl", M, K.PALETTE.plum, cx + sx * 0.32, 0.035, vz + sz * 0.26, 0.09, 0.07, 0.09);
      }
    }
    b.add("box", M, "#F4B8CC", cx, 0.87, vz, 0.86, 1.62, 0.72);
    b.add("box", M, K.PALETTE.white, cx, 1.71, vz, 0.88, 0.08, 0.74);
    b.add("box", G, "#FFE8A3", cx, 1.61, vz + 0.365, 0.66, 0.09, 0.03);
    // 내부 조명 진열창 + 유리창 + 3단 음료 캔 진열
    b.add("box", G, "#EEF8FF", cx - 0.1, 1.08, vz + 0.33, 0.54, 0.88, 0.06);
    b.add("box", GL, K.PALETTE.sky, cx - 0.1, 1.08, vz + 0.38, 0.56, 0.9, 0.02);
    const rowCols = [
      ["#F4A7B9", K.PALETTE.mint, K.PALETTE.butter],
      [K.PALETTE.sky, K.PALETTE.peach, K.PALETTE.lavender],
      [K.PALETTE.lavender, K.PALETTE.butter, K.PALETTE.mint],
    ];
    for (let r = 0; r < 3; r++) {
      const cy = 1.35 - r * 0.27;
      b.add("box", M, K.PALETTE.white, cx - 0.1, cy - 0.1, vz + 0.355, 0.52, 0.025, 0.04);
      for (let i = 0; i < 3; i++) {
        b.add("cyl", P, rowCols[r][i], cx - 0.25 + i * 0.15, cy, vz + 0.355, 0.09, 0.16, 0.09);
      }
    }
    // 우측 결제 패널 (액정 · 카드 패드 · 투입구)
    b.add("box", M, K.PALETTE.cream, cx + 0.29, 1.02, vz + 0.365, 0.18, 0.56, 0.04);
    b.add("box", G, K.PALETTE.mint, cx + 0.29, 1.2, vz + 0.388, 0.12, 0.09, 0.02);
    b.add("box", M, K.PALETTE.lavender, cx + 0.29, 1.02, vz + 0.388, 0.12, 0.14, 0.02);
    b.add("disc", M, K.PALETTE.plum, cx + 0.29, 0.85, vz + 0.388, 0.07, 0.02, 0.07, 0, Math.PI / 2, 0);
    // 하단 음료 꺼내는 칸
    b.add("box", M, K.PALETTE.cream, cx - 0.08, 0.32, vz + 0.365, 0.56, 0.24, 0.05);
    b.add("box", M, K.PALETTE.plum, cx - 0.08, 0.31, vz + 0.39, 0.46, 0.14, 0.03);
    // 지붕 위 마스코트 미니 음료캔 장식
    b.add("cyl", M, K.PALETTE.mint, cx - 0.22, 1.82, vz, 0.14, 0.16, 0.14);
    b.add("disc", M, K.PALETTE.white, cx - 0.22, 1.905, vz, 0.12, 0.016, 0.12);
    // 앞쪽 1x2 공간: 발판 매트 + 우측 캔 분리수거통 + 좌측 음료 박스
    b.add("box", P, K.PALETTE.sky, cx, 0.012, cz + 0.52, 0.78, 0.022, 0.46);
    b.add("cyl", M, K.PALETTE.mint, cx + 0.22, 0.26, cz + 0.68, 0.32, 0.5, 0.32);
    b.add("disc", M, K.PALETTE.white, cx + 0.22, 0.52, cz + 0.68, 0.35, 0.04, 0.35);
    b.add("disc", M, K.PALETTE.plum, cx + 0.22, 0.542, cz + 0.68, 0.15, 0.015, 0.15);
    b.add("cyl", P, "#F4A7B9", cx + 0.22, 0.55, cz + 0.68, 0.07, 0.11, 0.07, 0, 0.3, 0.2);
    b.add("box", M, K.PALETTE.butter, cx - 0.22, 0.12, cz + 0.68, 0.28, 0.22, 0.26);
    b.add("cyl", P, K.PALETTE.sky, cx - 0.27, 0.24, cz + 0.66, 0.07, 0.14, 0.07);
    b.add("cyl", P, K.PALETTE.pink, cx - 0.17, 0.24, cz + 0.7, 0.07, 0.14, 0.07);
  },

  rest_sofa(b, cx, cz, w, d, M, P, K, season) {
    if (M === "std") K.softShadow(b, cx, cz, 1.84, 0.88);
    // 원목 다리 4개 + 하부 원목 프레임
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        b.add("cyl", M, "#B58A68", cx + sx * 0.74, 0.055, cz + sz * 0.29, 0.09, 0.11, 0.09);
      }
    }
    b.add("box", M, "#D6B28E", cx, 0.14, cz, 1.7, 0.07, 0.76);
    // 민트 패브릭 몸통 + 둥근 등받이
    b.add("box", P, "#A9D8C7", cx, 0.28, cz, 1.72, 0.22, 0.78);
    b.add("box", P, K.PALETTE.mint, cx, 0.58, cz - 0.28, 1.68, 0.48, 0.22);
    b.add("pill", P, "#C7E8DC", cx, 0.84, cz - 0.28, 0.24, 1.68, 0.24, 0, 0, Math.PI / 2);
    // 좌우 둥근 팔걸이
    for (let s = -1; s <= 1; s += 2) {
      b.add("box", P, "#A9D8C7", cx + s * 0.77, 0.44, cz + 0.02, 0.18, 0.26, 0.74);
      b.add("pill", P, K.PALETTE.mint, cx + s * 0.77, 0.58, cz + 0.02, 0.26, 0.74, 0.26, 0, Math.PI / 2, 0);
    }
    // 2인 크림 좌석 방석 + 볼록한 등쿠션과 단추
    for (let s = -1; s <= 1; s += 2) {
      const qx = cx + s * 0.34;
      b.add("box", P, K.PALETTE.cream, qx, 0.43, cz + 0.06, 0.66, 0.12, 0.62);
      b.add("dome", P, K.PALETTE.white, qx, 0.48, cz + 0.06, 0.62, 0.06, 0.58);
      b.add("dome", P, K.PALETTE.white, qx, 0.58, cz - 0.1, 0.6, 0.28, 0.24, 0, 0.35, 0);
      b.add("ball", P, K.PALETTE.butter, qx, 0.66, cz - 0.06, 0.06, 0.06, 0.04);
    }
    // 우측 팔걸이에 걸친 복숭아색 담요
    b.add("box", P, K.PALETTE.peach, cx + 0.77, 0.68, cz + 0.1, 0.22, 0.04, 0.34);
    b.add("box", P, "#F0B892", cx + 0.87, 0.48, cz + 0.1, 0.04, 0.38, 0.34);
    b.add("box", P, K.PALETTE.white, cx + 0.875, 0.36, cz + 0.1, 0.045, 0.05, 0.34);
    // 포인트 쿠션 2개 (좌: 버터 쿠션, 우: 분홍 하트 쿠션) + 놓인 책
    b.add("ball", P, K.PALETTE.butter, cx - 0.54, 0.6, cz - 0.02, 0.24, 0.26, 0.26, 0.3, 0, 0.2);
    b.add("heart", P, "#F4B8CC", cx + 0.52, 0.6, cz - 0.02, 0.28, 0.26, 0.1, -0.35, -0.25, 0);
    b.add("box", P, K.PALETTE.lavender, cx - 0.24, 0.54, cz + 0.16, 0.18, 0.035, 0.22, 0.35);
    b.add("box", P, K.PALETTE.white, cx - 0.24, 0.56, cz + 0.16, 0.12, 0.01, 0.14, 0.35);
  },

  massage_chair(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 1.72, 1.72);
    // 바닥 전용 원형 러그 + 플럼 베이스
    b.add("disc", P, K.PALETTE.cream, cx, 0.012, cz, 1.66, 0.024, 1.66);
    b.add("disc", M, K.PALETTE.plum, cx, 0.08, cz, 1.12, 0.12, 1.24);
    // 좌우 곡선 코쿤 사이드 쉘 + 은은한 LED 라인
    for (let s = -1; s <= 1; s += 2) {
      b.add("box", M, "#E6DCEF", cx + s * 0.52, 0.56, cz - 0.02, 0.14, 0.72, 1.12);
      b.add("pill", M, K.PALETTE.lavender, cx + s * 0.52, 0.92, cz - 0.02, 0.18, 1.08, 0.18, 0, Math.PI / 2, 0);
      b.add("pill", G, K.PALETTE.sky, cx + s * 0.6, 0.58, cz + 0.04, 0.04, 0.76, 0.04, 0, Math.PI / 2, 0);
    }
    // 좌석 퀼팅 쿠션 + 리클라이닝 등받이 3단 롤러
    b.add("box", P, "#D8C9EE", cx, 0.38, cz + 0.08, 0.88, 0.26, 0.86);
    b.add("pill", P, "#E8DFF5", cx, 0.5, cz + 0.22, 0.14, 0.82, 0.14, 0, 0, Math.PI / 2);
    b.add("pill", P, "#E8DFF5", cx, 0.5, cz - 0.02, 0.14, 0.82, 0.14, 0, 0, Math.PI / 2);
    b.add("box", P, K.PALETTE.lavender, cx, 0.76, cz - 0.38, 0.88, 0.86, 0.26, 0, -0.28, 0);
    for (let i = 0; i < 3; i++) {
      b.add("pill", P, "#E8DFF5", cx, 0.62 + i * 0.2, cz - 0.22 - i * 0.06, 0.14, 0.78, 0.14, 0, 0, Math.PI / 2);
    }
    // 헤드 쿠션 + 양쪽 어깨 에어백 포드
    b.add("dome", P, K.PALETTE.white, cx, 1.14, cz - 0.46, 0.46, 0.14, 0.26, 0, 0.2, 0);
    b.add("ball", P, K.PALETTE.cream, cx - 0.24, 1.16, cz - 0.42, 0.16, 0.14, 0.16);
    b.add("ball", P, K.PALETTE.cream, cx + 0.24, 1.16, cz - 0.42, 0.16, 0.14, 0.16);
    b.add("pill", P, "#B5A0D0", cx - 0.44, 0.94, cz - 0.24, 0.18, 0.36, 0.22, 0, -0.25, 0);
    b.add("pill", P, "#B5A0D0", cx + 0.44, 0.94, cz - 0.24, 0.18, 0.36, 0.22, 0, -0.25, 0);
    // 팔걸이 안마 채널 + 우측 리모컨 거치대
    for (let s = -1; s <= 1; s += 2) {
      b.add("box", P, "#D8C9EE", cx + s * 0.42, 0.62, cz + 0.16, 0.16, 0.18, 0.62);
      b.add("pill", P, K.PALETTE.cream, cx + s * 0.42, 0.72, cz + 0.16, 0.12, 0.56, 0.12, 0, Math.PI / 2, 0);
    }
    b.add("box", M, K.PALETTE.plum, cx + 0.54, 0.76, cz + 0.36, 0.14, 0.06, 0.22, 0, 0.25, 0);
    b.add("box", G, K.PALETTE.mint, cx + 0.54, 0.795, cz + 0.33, 0.1, 0.015, 0.1, 0, 0.25, 0);
    b.add("ball", M, K.PALETTE.pink, cx + 0.51, 0.79, cz + 0.41, 0.03, 0.02, 0.03);
    b.add("ball", M, K.PALETTE.butter, cx + 0.57, 0.79, cz + 0.41, 0.03, 0.02, 0.03);
    // 종아리 · 발 안마기 유닛
    b.add("box", M, "#DFD2EC", cx, 0.3, cz + 0.56, 0.84, 0.42, 0.34, 0, 0.32, 0);
    for (let s = -1; s <= 1; s += 2) {
      b.add("cyl", M, K.PALETTE.plum, cx + s * 0.2, 0.34, cz + 0.6, 0.22, 0.34, 0.22, 0, 0.32, 0);
      b.add("ring", P, K.PALETTE.cream, cx + s * 0.2, 0.48, cz + 0.64, 0.24, 0.24, 0.22, 0, Math.PI / 2 + 0.32, 0);
    }
    // 옆에 가지런히 놓인 실내 슬리퍼 한 켤레
    for (let i = 0; i < 2; i++) {
      const sx = cx - 0.72 + i * 0.14;
      b.add("pill", P, K.PALETTE.pink, sx, 0.04, cz + 0.44, 0.11, 0.24, 0.05, 0.15, Math.PI / 2, 0);
      b.add("dome", P, K.PALETTE.white, sx, 0.055, cz + 0.42, 0.1, 0.05, 0.11);
    }
  },

  figure_case(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.9, 1.72);
    // 하단 원목 수납장 + 문 장식 + 골드 손잡이
    b.add("box", M, "#B88A65", cx, 0.03, cz, 0.74, 0.06, 1.44);
    b.add("box", M, K.PALETTE.woodWarm, cx, 0.24, cz, 0.8, 0.38, 1.5);
    b.add("box", M, K.PALETTE.cream, cx, 0.24, cz + 0.755, 0.66, 0.28, 0.02);
    b.add("ball", M, K.PALETTE.butter, cx + 0.22, 0.24, cz + 0.775, 0.05, 0.05, 0.05);
    b.add("box", M, K.PALETTE.cream, cx + 0.405, 0.24, cz, 0.02, 0.28, 1.32);
    b.add("ball", M, K.PALETTE.butter, cx + 0.425, 0.24, cz + 0.48, 0.05, 0.05, 0.05);
    // 유리 진열장 프레임 기둥 4개 + 지붕 + 천장 LED 스포트라이트 2개
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        b.add("cyl", M, K.PALETTE.woodDeep, cx + sx * 0.36, 1.03, cz + sz * 0.7, 0.045, 1.22, 0.045);
      }
    }
    b.add("box", M, K.PALETTE.woodWarm, cx, 1.67, cz, 0.84, 0.09, 1.56);
    b.add("disc", G, "#FFF4C8", cx, 1.615, cz - 0.36, 0.2, 0.025, 0.2);
    b.add("disc", G, "#FFF4C8", cx, 1.615, cz + 0.36, 0.2, 0.025, 0.2);
    b.add("box", GL, "#DFF3FB", cx, 1.03, cz, 0.72, 1.18, 1.4);
    b.add("box", M, K.PALETTE.white, cx, 0.82, cz, 0.68, 0.03, 1.36);
    b.add("box", M, K.PALETTE.white, cx, 1.22, cz, 0.68, 0.03, 1.36);
    // 1단 피규어: 민트 메카(뒤) + 분홍 고양이(앞)
    b.add("disc", M, K.PALETTE.plum, cx, 0.45, cz - 0.34, 0.26, 0.03, 0.26);
    b.add("box", M, K.PALETTE.mint, cx, 0.56, cz - 0.34, 0.16, 0.16, 0.14);
    b.add("box", M, K.PALETTE.sky, cx, 0.69, cz - 0.34, 0.14, 0.12, 0.14);
    b.add("box", G, "#FFE58F", cx, 0.7, cz - 0.26, 0.1, 0.04, 0.02);
    b.add("disc", M, K.PALETTE.plum, cx, 0.45, cz + 0.34, 0.26, 0.03, 0.26);
    b.add("cone", P, K.PALETTE.pink, cx, 0.55, cz + 0.34, 0.18, 0.18, 0.18);
    b.add("ball", P, K.PALETTE.pink, cx, 0.68, cz + 0.34, 0.16, 0.15, 0.16);
    b.add("cone", P, "#F4A8BC", cx - 0.05, 0.77, cz + 0.34, 0.05, 0.07, 0.05);
    b.add("cone", P, "#F4A8BC", cx + 0.05, 0.77, cz + 0.34, 0.05, 0.07, 0.05);
    // 2단 피규어: 골드 스타 트로피(뒤) + 라벤더 마법사(앞)
    b.add("disc", M, K.PALETTE.plum, cx, 0.85, cz - 0.34, 0.26, 0.03, 0.26);
    b.add("cyl", M, K.PALETTE.lavender, cx, 0.94, cz - 0.34, 0.12, 0.14, 0.12);
    b.add("star", G, K.PALETTE.butter, cx, 1.09, cz - 0.34, 0.2, 0.2, 0.06);
    b.add("disc", M, K.PALETTE.plum, cx, 0.85, cz + 0.34, 0.26, 0.03, 0.26);
    b.add("ball", P, K.PALETTE.lavender, cx, 0.97, cz + 0.34, 0.18, 0.2, 0.18);
    b.add("cone", P, K.PALETTE.plum, cx, 1.12, cz + 0.34, 0.22, 0.16, 0.22);
    // 3단 피규어: 하늘색 공룡(뒤) + 천사 아이돌(앞)
    b.add("disc", M, K.PALETTE.plum, cx, 1.25, cz - 0.34, 0.26, 0.03, 0.26);
    b.add("pill", P, "#9BC8E6", cx, 1.37, cz - 0.34, 0.18, 0.2, 0.18);
    b.add("ball", P, K.PALETTE.sky, cx, 1.49, cz - 0.3, 0.15, 0.14, 0.15);
    b.add("disc", M, K.PALETTE.plum, cx, 1.25, cz + 0.34, 0.26, 0.03, 0.26);
    b.add("cone", P, K.PALETTE.cream, cx, 1.36, cz + 0.34, 0.18, 0.2, 0.18);
    b.add("ball", P, K.PALETTE.peach, cx, 1.49, cz + 0.34, 0.14, 0.14, 0.14);
    b.add("ring", G, "#FFE58F", cx, 1.58, cz + 0.34, 0.14, 0.14, 0.14, 0, Math.PI / 2, 0);
    // 지붕 위 한정판 피규어 박스
    b.add("box", M, K.PALETTE.pink, cx, 1.8, cz - 0.3, 0.32, 0.18, 0.24, 0.15);
    b.add("box", GL, "#DFF3FB", cx, 1.8, cz - 0.17, 0.22, 0.12, 0.02, 0.15);
  },

  cat_tower(b, cx, cz, w, d, M, P, K, season) {
    if (M === "std") K.softShadow(b, cx, cz, 1.72, 1.72);
    // 2단 폭신한 하부 발판
    b.add("box", P, K.PALETTE.woodWarm, cx, 0.06, cz, 1.48, 0.12, 1.44);
    b.add("box", P, K.PALETTE.cream, cx, 0.135, cz, 1.36, 0.04, 1.32);
    // 우측 뒤 고양이 숨숨집 + 아치 입구 + 고양이 귀 지붕
    b.add("box", P, K.PALETTE.pink, cx + 0.3, 0.4, cz - 0.24, 0.62, 0.5, 0.58);
    b.add("dome", M, K.PALETTE.plum, cx + 0.3, 0.22, cz + 0.055, 0.28, 0.28, 0.05);
    b.add("cone", P, "#F4A8BC", cx + 0.12, 0.72, cz - 0.06, 0.14, 0.15, 0.14);
    b.add("cone", P, "#F4A8BC", cx + 0.48, 0.72, cz - 0.06, 0.14, 0.15, 0.14);
    // 사이잘 스크래처 기둥 2개 + 경사 스크래처
    b.add("cyl", P, "#EFE0C8", cx - 0.3, 0.68, cz - 0.18, 0.24, 1.08, 0.24);
    b.add("ring", P, "#DFC8A6", cx - 0.3, 0.5, cz - 0.18, 0.26, 0.26, 0.2, 0, Math.PI / 2, 0);
    b.add("ring", P, "#DFC8A6", cx - 0.3, 0.86, cz - 0.18, 0.26, 0.26, 0.2, 0, Math.PI / 2, 0);
    b.add("cyl", P, "#EFE0C8", cx + 0.34, 0.42, cz + 0.32, 0.2, 0.56, 0.2);
    b.add("box", P, "#DFC8A6", cx - 0.3, 0.32, cz + 0.36, 0.26, 0.54, 0.08, 0, -0.62, 0);
    // 중간 민트 발판 + 매달린 폼폼 장난감
    b.add("disc", P, K.PALETTE.mint, cx + 0.34, 0.72, cz + 0.32, 0.58, 0.08, 0.58);
    b.add("cyl", P, K.PALETTE.cream, cx + 0.54, 0.56, cz + 0.44, 0.018, 0.24, 0.018);
    b.add("ball", P, K.PALETTE.butter, cx + 0.54, 0.42, cz + 0.44, 0.11, 0.11, 0.11);
    // 중앙 하늘색 해먹 바구니
    b.add("dome", P, K.PALETTE.sky, cx + 0.02, 0.9, cz - 0.2, 0.46, 0.18, 0.44, 0, Math.PI, 0);
    b.add("ring", M, K.PALETTE.woodWarm, cx + 0.02, 0.9, cz - 0.2, 0.48, 0.48, 0.22, 0, Math.PI / 2, 0);
    // 최상단 푹신한 전망대 침대
    b.add("disc", P, K.PALETTE.pink, cx - 0.3, 1.24, cz - 0.18, 0.76, 0.08, 0.76);
    b.add("ring", P, "#F7D2DF", cx - 0.3, 1.31, cz - 0.18, 0.72, 0.72, 0.56, 0, Math.PI / 2, 0);
    b.add("disc", P, K.PALETTE.cream, cx - 0.3, 1.29, cz - 0.18, 0.58, 0.06, 0.58);
    // 전망대 위 상주 치즈 고양이 (식빵 자세 · 무늬 · 귀 · 눈코 · 꼬리)
    b.add("ball", P, "#F5D8B8", cx - 0.32, 1.42, cz - 0.2, 0.36, 0.24, 0.34);
    b.add("dome", P, "#D69F72", cx - 0.34, 1.46, cz - 0.22, 0.22, 0.11, 0.22);
    b.add("ball", P, "#F5D8B8", cx - 0.24, 1.54, cz - 0.06, 0.24, 0.22, 0.23);
    b.add("cone", P, "#D69F72", cx - 0.32, 1.66, cz - 0.06, 0.07, 0.1, 0.07, 0, 0, 0.2);
    b.add("cone", P, "#D69F72", cx - 0.16, 1.66, cz - 0.06, 0.07, 0.1, 0.07, 0, 0, -0.2);
    b.add("ball", M, K.PALETTE.ink, cx - 0.29, 1.55, cz + 0.05, 0.032, 0.032, 0.032);
    b.add("ball", M, K.PALETTE.ink, cx - 0.19, 1.55, cz + 0.05, 0.032, 0.032, 0.032);
    b.add("ball", P, "#F4A8BC", cx - 0.24, 1.52, cz + 0.06, 0.036, 0.028, 0.028);
    b.add("arch", P, "#D69F72", cx - 0.44, 1.42, cz - 0.12, 0.22, 0.2, 0.2, 0.6, Math.PI / 2, 0);
    // 바닥 밥그릇 · 물그릇 · 실타래 공
    b.add("disc", M, K.PALETTE.butter, cx - 0.58, 0.04, cz + 0.66, 0.22, 0.07, 0.22);
    b.add("dome", P, "#B58463", cx - 0.58, 0.07, cz + 0.66, 0.16, 0.05, 0.16);
    b.add("disc", M, K.PALETTE.sky, cx - 0.3, 0.04, cz + 0.68, 0.22, 0.07, 0.22);
    b.add("disc", M, "#9AD5E8", cx - 0.3, 0.076, cz + 0.68, 0.16, 0.012, 0.16);
    b.add("ball", P, K.PALETTE.lavender, cx + 0.56, 0.09, cz + 0.64, 0.18, 0.18, 0.18);
  },

  self_kiosk(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.88, 1.75);
    const kz = cz - 0.24;
    // 2단 받침대 + 크림 기둥 + 측면 라벤더 몰딩
    b.add("box", M, "#6E6182", cx, 0.04, kz, 0.74, 0.08, 0.64);
    b.add("box", M, K.PALETTE.lavender, cx, 0.11, kz, 0.66, 0.06, 0.56);
    b.add("box", M, K.PALETTE.cream, cx, 0.56, kz, 0.38, 0.86, 0.28);
    b.add("pill", M, K.PALETTE.lavender, cx - 0.2, 0.56, kz, 0.08, 0.82, 0.22);
    b.add("pill", M, K.PALETTE.lavender, cx + 0.2, 0.56, kz, 0.08, 0.82, 0.22);
    // 결제 선반 + 카드 리더기 + 영수증 출력구 + QR 스캐너
    b.add("box", M, K.PALETTE.white, cx, 0.92, kz + 0.18, 0.66, 0.06, 0.26);
    b.add("box", M, K.PALETTE.plum, cx - 0.18, 0.98, kz + 0.2, 0.16, 0.08, 0.18);
    b.add("ring", G, K.PALETTE.mint, cx - 0.18, 1.025, kz + 0.2, 0.08, 0.08, 0.12, 0, Math.PI / 2, 0);
    b.add("box", M, K.PALETTE.lavender, cx - 0.18, 0.98, kz + 0.295, 0.1, 0.025, 0.02);
    b.add("box", M, K.PALETTE.plum, cx + 0.16, 0.97, kz + 0.22, 0.16, 0.05, 0.1);
    b.add("box", P, K.PALETTE.white, cx + 0.16, 1.01, kz + 0.26, 0.1, 0.07, 0.015, 0, 0.4, 0);
    b.add("box", G, K.PALETTE.sky, cx, 0.955, kz + 0.22, 0.1, 0.02, 0.1);
    // 상단 기울어진 대형 터치스크린 + 컬러 메뉴 타일 UI
    b.add("box", M, K.PALETTE.lavender, cx, 1.38, kz + 0.04, 0.74, 0.82, 0.16, 0, -0.16, 0);
    b.add("box", M, K.PALETTE.plum, cx, 1.38, kz + 0.11, 0.66, 0.74, 0.04, 0, -0.16, 0);
    b.add("box", G, "#E3F7F0", cx, 1.38, kz + 0.132, 0.6, 0.68, 0.02, 0, -0.16, 0);
    const uiCards = [
      [-0.14, 1.53, K.PALETTE.pink], [0.14, 1.53, K.PALETTE.butter],
      [-0.14, 1.33, K.PALETTE.sky], [0.14, 1.33, K.PALETTE.peach],
    ];
    for (let i = 0; i < 4; i++) {
      b.add("box", G, uiCards[i][2], cx + uiCards[i][0], uiCards[i][1], kz + 0.145 + (1.4 - uiCards[i][1]) * 0.16, 0.22, 0.15, 0.015, 0, -0.16, 0);
    }
    b.add("box", G, K.PALETTE.leafDeep, cx, 1.14, kz + 0.185, 0.48, 0.1, 0.015, 0, -0.16, 0);
    // 상단 상태 표시등 헤더 + 옆면 안내 리플릿 포켓
    b.add("box", M, "#B5A0D0", cx, 1.82, kz + 0.02, 0.72, 0.1, 0.2);
    b.add("pill", G, K.PALETTE.mint, cx, 1.88, kz + 0.08, 0.06, 0.44, 0.06, 0, 0, Math.PI / 2);
    b.add("box", M, K.PALETTE.butter, cx + 0.36, 0.74, kz, 0.08, 0.22, 0.18);
    b.add("box", P, K.PALETTE.white, cx + 0.36, 0.84, kz, 0.04, 0.14, 0.14);
    // 앞쪽 1x2 대기 발판 매트 + 발자국 안내
    const mz = cz + 0.52;
    b.add("box", P, "#DFD2EC", cx, 0.01, mz, 0.74, 0.02, 0.64);
    b.add("box", P, K.PALETTE.cream, cx, 0.015, mz, 0.64, 0.02, 0.54);
    b.add("pill", P, K.PALETTE.mint, cx - 0.12, 0.028, mz + 0.04, 0.11, 0.22, 0.025, 0, Math.PI / 2, 0);
    b.add("pill", P, K.PALETTE.mint, cx + 0.12, 0.028, mz + 0.04, 0.11, 0.22, 0.025, 0, Math.PI / 2, 0);
    b.add("star", P, K.PALETTE.butter, cx, 0.03, mz - 0.16, 0.14, 0.14, 0.02, 0, -Math.PI / 2, 0);
  },

  charger_station(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.88, 0.88);
    // 받침 + 크림 타워 본체 + 민트 사이드 패널 + 버터 지붕 캡
    b.add("box", M, K.PALETTE.plum, cx, 0.04, cz, 0.72, 0.08, 0.64);
    b.add("box", M, K.PALETTE.cream, cx, 0.7, cz, 0.7, 1.24, 0.6);
    b.add("box", M, K.PALETTE.mint, cx - 0.355, 0.7, cz, 0.04, 1.16, 0.52);
    b.add("box", M, K.PALETTE.mint, cx + 0.355, 0.7, cz, 0.04, 1.16, 0.52);
    b.add("box", M, K.PALETTE.butter, cx, 1.35, cz, 0.74, 0.08, 0.64);
    b.add("dome", G, K.PALETTE.mint, cx, 1.39, cz, 0.24, 0.1, 0.24);
    // 상단 안내 액정 + 충전 게이지 바 3칸
    b.add("box", M, K.PALETTE.plum, cx, 1.08, cz + 0.3, 0.56, 0.34, 0.04);
    b.add("box", G, "#C9F2E4", cx, 1.08, cz + 0.322, 0.5, 0.28, 0.02);
    for (let i = 0; i < 3; i++) {
      b.add("box", G, "#FFF099", cx - 0.12 + i * 0.12, 1.08, cz + 0.335, 0.08, 0.16, 0.015);
    }
    // NFC 태그 패드 + 발광 링
    b.add("box", M, K.PALETTE.lavender, cx, 0.83, cz + 0.305, 0.38, 0.1, 0.03);
    b.add("ring", G, K.PALETTE.white, cx, 0.83, cz + 0.325, 0.07, 0.07, 0.08);
    // 2단 보조배터리 대여 슬롯 (윗줄 3개 꽂힘 + 아랫줄 4개 중 1개 돌출)
    b.add("box", M, K.PALETTE.plum, cx, 0.61, cz + 0.29, 0.56, 0.16, 0.06);
    b.add("box", M, K.PALETTE.plum, cx, 0.39, cz + 0.29, 0.56, 0.16, 0.06);
    const topCols = [K.PALETTE.butter, K.PALETTE.pink, K.PALETTE.sky];
    for (let i = 0; i < 3; i++) {
      const bx = cx - 0.21 + i * 0.14;
      b.add("pill", P, topCols[i], bx, 0.61, cz + 0.32, 0.08, 0.12, 0.12, 0, Math.PI / 2, 0);
      b.add("ball", G, K.PALETTE.mint, bx, 0.675, cz + 0.33, 0.025, 0.025, 0.025);
    }
    const botCols = [K.PALETTE.mint, K.PALETTE.lavender, K.PALETTE.peach, K.PALETTE.butter];
    for (let i = 0; i < 4; i++) {
      const bx = cx - 0.21 + i * 0.14;
      const pop = i === 2 ? 0.04 : 0;
      b.add("pill", P, botCols[i], bx, 0.39, cz + 0.32 + pop, 0.08, 0.14, 0.12, 0, Math.PI / 2, 0);
      b.add("ball", G, "#FFE58F", bx, 0.455, cz + 0.33, 0.025, 0.025, 0.025);
    }
    // 하단 통풍구 + 우측 감긴 충전 케이블 걸이
    b.add("box", M, "#D9CFC7", cx, 0.18, cz + 0.305, 0.48, 0.08, 0.025);
    b.add("disc", M, K.PALETTE.plum, cx + 0.38, 0.9, cz + 0.06, 0.08, 0.03, 0.08, 0, 0, Math.PI / 2);
    b.add("ring", M, K.PALETTE.plum, cx + 0.39, 0.78, cz + 0.06, 0.18, 0.22, 0.14, Math.PI / 2, 0, 0);
  },
```

지금 코드가 부르는 매장 공용 함수 (새 모델에선 부르지 말고 함수 안에 직접 그린다. 시그니처 `(b, x, z, ry, hex, pick)`의 ry·pick은 무시):

```js
function vending(b, x, z, ry = 0, hex = PALETTE.pink, pick = null) {
  softShadow(b, x, z, 1.3, 1.15);
  boxAt(b, hex, x, z, 0.96, 1.74, 0.78, 0, ry, pick);
  const c = Math.cos(ry), s = Math.sin(ry);
  const off = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  let p = off(-0.1, 0.39);
  b.add("box", "glow", "#EDF7FF", p[0], 1.1, p[1], 0.56, 0.96, 0.04, ry, 0, 0, pick);
  const rows = [
    ["#F4A7B9", PALETTE.mint, PALETTE.butter, PALETTE.lavender],
    [PALETTE.sky, "#F7C59F", "#F2A8B8", PALETTE.cream],
    [PALETTE.lavender, PALETTE.mint, PALETTE.butter, "#B8DDF2"],
  ];
  for (let r = 0; r < rows.length; r++) {
    const cy = 1.38 - r * 0.28;
    p = off(-0.1, 0.415);
    b.add("box", "std", PALETTE.white, p[0], cy - 0.11, p[1], 0.52, 0.025, 0.04, ry, 0, 0, pick);
    p = off(-0.1, 0.432);
    b.add("box", "glow", PALETTE.butter, p[0], cy - 0.125, p[1], 0.48, 0.035, 0.02, ry, 0, 0, pick);
    for (let i = 0; i < 4; i++) {
      const cp = off(-0.1 + (i - 1.5) * 0.115, 0.42);
      b.add("cyl", "plush", rows[r][i], cp[0], cy, cp[1], 0.082, 0.16, 0.082, 0, 0, 0, pick);
    }
  }
  p = off(0.31, 0.4);
  b.add("box", "std", PALETTE.cream, p[0], 1.02, p[1], 0.18, 0.52, 0.03, ry, 0, 0, pick);
  p = off(0.31, 0.42);
  b.add("box", "glow", PALETTE.butter, p[0], 1.2, p[1], 0.11, 0.06, 0.02, ry, 0, 0, pick);
  p = off(-0.08, 0.4);
  b.add("box", "std", PALETTE.cream, p[0], 0.3, p[1], 0.54, 0.18, 0.05, ry, 0, 0, pick);
  p = off(-0.08, 0.425);
  b.add("box", "std", "#6D625E", p[0], 0.29, p[1], 0.44, 0.1, 0.03, ry, 0, 0, pick);
}
```
