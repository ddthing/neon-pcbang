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

## 이번 차수 대상 — 1차 「바닥 깔개·장식」 (10종)

| id | 이름 | 바닥 칸 (가로×깊이) | 높이 | 게임 속 설명 |
|---|---|---|---|---|
| `bear_rug` | 곰돌이 러그 | 2×2 | 0.25 | 바닥 아무 곳에나 놓을 수 있는 포근한 곰돌이 러그 |
| `heart_rug` | 하트 러그 | 2×2 | 0.25 | 베이비 핑크색 하트 러그 |
| `star_rug` | 별빛 러그 | 2×2 | 0.25 | 버터 옐로우 반짝 별 러그 |
| `paw_trail` | 고양이 발바닥 데코 | 1×1 | 0.25 | 복도에 놓으면 귀여운 발자국 타일 |
| `red_carpet` | VIP 레드카펫 | 2×2 | 0.25 | 고급스러운 레드카펫 (인테리어 +30) |
| `garland_set` | 파스텔 가랜드 전구 | 2×1 | 1.9 | 천장에 거는 알록달록 가랜드. 밤엔 꼬마전구가 켜져요 |
| `plant_pot` | 몬스테라 화분 | 1×2 | 1.15 | 매장 공기를 상쾌하게 해 주는 화분 |
| `floor_lamp` | 달빛 플로어 램프 | 1×2 | 2 | 밤·노을 시간대에 따스한 불빛을 밝혀요 |
| `neon_sign` | RGB 네온 간판 | 2×1 | 1.7 | 18시 이후 손님 유입 +10% (최대 +20%) |
| `season_prop` | 계절 테마 소품 | 1×1 | 1.55 | 계절마다 모습이 바뀌고 제철 데코 +10 |

### 지금 코드 (참고용 — 이걸 더 풍성하게 다시 만든다)

지금 코드는 `furnitureModel(b, itemId, cx, cz, w, d, M, P)` 안의 `switch` 조각이다. `PALETTE` = `K.PALETTE`, `boxAt` = `K.boxAt`, `softShadow` = `K.softShadow`, `plant` = `K.plant`.

```js
  bear_rug(b, cx, cz, w, d, M, P, K, season) {
    if (M === "std") K.softShadow(b, cx, cz, w * 0.92, d * 0.9);
    // 밑단 진한 테두리 + 메인 푹신한 얼굴 판
    b.add("disc", P, "#B58463", cx, 0.015, cz, w * 0.82, 0.025, d * 0.76);
    b.add("disc", P, "#D6AA88", cx, 0.03, cz, w * 0.76, 0.03, d * 0.7);
    // 둥근 귀 + 분홍 귓속
    for (let s = -1; s <= 1; s += 2) {
      b.add("disc", P, "#C49370", cx + s * w * 0.29, 0.024, cz - d * 0.3, 0.5, 0.03, 0.5);
      b.add("disc", P, "#F4C8D4", cx + s * w * 0.29, 0.04, cz - d * 0.3, 0.3, 0.022, 0.3);
    }
    // 볼록한 주둥이 + 코
    b.add("dome", P, "#FAF0E2", cx, 0.034, cz + d * 0.1, 0.6, 0.075, 0.44);
    b.add("dome", P, "#5E464C", cx, 0.075, cz + d * 0.03, 0.18, 0.045, 0.13);
    // 단추 눈 + 분홍 볼터치
    for (let s = -1; s <= 1; s += 2) {
      b.add("dome", M, "#4A3A48", cx + s * 0.24, 0.042, cz - 0.1, 0.1, 0.038, 0.1);
      b.add("disc", P, "#F4B5C8", cx + s * 0.39, 0.046, cz + 0.04, 0.2, 0.014, 0.14);
    }
    // 아래 양옆 곰 발바닥 장식 + 크림 패드
    for (let s = -1; s <= 1; s += 2) {
      b.add("disc", P, "#C49370", cx + s * 0.52, 0.022, cz + 0.36, 0.34, 0.028, 0.28);
      b.add("disc", P, "#FAF0E2", cx + s * 0.52, 0.038, cz + 0.36, 0.18, 0.018, 0.14);
    }
    // 왼쪽 귀 리본 포인트
    const rx = cx - w * 0.29 + 0.12;
    const rz = cz - d * 0.3 + 0.15;
    b.add("pill", P, "#F4A8BC", rx - 0.09, 0.06, rz, 0.12, 0.16, 0.08, 0.35, 0, Math.PI / 2);
    b.add("pill", P, "#F4A8BC", rx + 0.09, 0.06, rz, 0.12, 0.16, 0.08, -0.35, 0, Math.PI / 2);
    b.add("ball", P, "#FFE082", rx, 0.065, rz, 0.09, 0.07, 0.09);
  },

  heart_rug(b, cx, cz, w, d, M, P, K, season) {
    if (M === "std") K.softShadow(b, cx, cz, w * 0.9, d * 0.88);
    // 3단 겹침 하트 러그
    b.add("heart", P, "#E292AE", cx, 0.015, cz, w * 0.86, d * 0.82, 0.025, 0, -Math.PI / 2, 0);
    b.add("heart", P, "#F7C2D5", cx, 0.03, cz, w * 0.78, d * 0.74, 0.03, 0, -Math.PI / 2, 0);
    b.add("heart", P, "#FDE8F0", cx, 0.046, cz - 0.02, w * 0.52, d * 0.5, 0.022, 0, -Math.PI / 2, 0);
    b.add("heart", P, K.PALETTE.butter, cx, 0.058, cz - 0.02, 0.38, 0.36, 0.018, 0, -Math.PI / 2, 0);
    // 가장자리 크림 레이스 프릴
    const frills = [
      [-0.56, -0.44], [-0.26, -0.58], [0.26, -0.58], [0.56, -0.44],
      [-0.64, -0.08], [0.64, -0.08], [-0.42, 0.34], [0.0, 0.66],
    ];
    for (let i = 0; i < frills.length; i++) {
      b.add("dome", P, K.PALETTE.white, cx + frills[i][0], 0.02, cz + frills[i][1], 0.16, 0.045, 0.16);
    }
    // 우측 하단 푹신한 라벤더 방석 소품
    const px = cx + 0.44;
    const pz = cz + 0.28;
    b.add("dome", P, K.PALETTE.lavender, px, 0.036, pz, 0.44, 0.16, 0.44);
    b.add("ring", P, K.PALETTE.white, px, 0.056, pz, 0.44, 0.44, 0.3, 0, Math.PI / 2, 0);
    b.add("ball", P, K.PALETTE.butter, px, 0.19, pz, 0.08, 0.05, 0.08);
    // 왼쪽 폼폼 장식 2개
    b.add("ball", P, "#F4A8BC", cx - 0.56, 0.065, cz + 0.22, 0.11, 0.09, 0.11);
    b.add("ball", P, K.PALETTE.white, cx - 0.46, 0.06, cz + 0.32, 0.09, 0.08, 0.09);
  },

  star_rug(b, cx, cz, w, d, M, P, K, season) {
    if (M === "std") K.softShadow(b, cx, cz, w * 0.9, d * 0.9);
    // 3단 별 러그 + 중앙 메달리온
    b.add("star", P, "#E6B85C", cx, 0.015, cz, w * 0.88, d * 0.88, 0.025, 0, -Math.PI / 2, 0);
    b.add("star", P, K.PALETTE.butter, cx, 0.03, cz, w * 0.8, d * 0.8, 0.03, 0, -Math.PI / 2, 0);
    b.add("star", P, "#FFF4C8", cx, 0.045, cz, w * 0.52, d * 0.52, 0.022, 0, -Math.PI / 2, 0);
    b.add("disc", P, K.PALETTE.lavender, cx, 0.056, cz, 0.38, 0.02, 0.38);
    b.add("star", P, K.PALETTE.white, cx, 0.068, cz, 0.24, 0.24, 0.018, 0, -Math.PI / 2, 0);
    // 5개 별 꼭짓점 파스텔 폼폼 + 안쪽 스티치 점
    const pomCols = [K.PALETTE.pink, K.PALETTE.sky, K.PALETTE.mint, K.PALETTE.lavender, K.PALETTE.white];
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      b.add("ball", P, pomCols[i], cx + Math.cos(a) * 0.74, 0.055, cz + Math.sin(a) * 0.74, 0.12, 0.09, 0.12);
      const a2 = a + Math.PI / 5;
      b.add("disc", P, pomCols[(i + 2) % 5], cx + Math.cos(a2) * 0.42, 0.058, cz + Math.sin(a2) * 0.42, 0.09, 0.014, 0.09);
    }
    // 우측 상단 초승달 쿠션 + 작은 별 참
    b.add("arch", P, K.PALETTE.sky, cx + 0.42, 0.085, cz - 0.32, 0.38, 0.38, 0.52, 0.55, Math.PI / 2, 0);
    b.add("star", P, "#F7D478", cx + 0.54, 0.08, cz - 0.2, 0.15, 0.15, 0.04, 0.2, -Math.PI / 2, 0);
  },

  paw_trail(b, cx, cz, w, d, M, P, K, season) {
    if (M === "std") K.softShadow(b, cx, cz, w * 0.88, d * 0.88);
    // 둥근 우븐 코스터 바닥 타일
    b.add("disc", P, "#DFC3A8", cx, 0.012, cz, 0.86, 0.022, 0.86);
    b.add("disc", P, "#FAF1E6", cx, 0.025, cz, 0.78, 0.022, 0.78);
    // 볼록한 3엽 손바닥 젤리 + 하이라이트
    b.add("dome", P, "#F2B5BA", cx, 0.032, cz + 0.08, 0.36, 0.06, 0.28);
    b.add("dome", P, "#F2B5BA", cx - 0.11, 0.032, cz + 0.14, 0.2, 0.054, 0.18);
    b.add("dome", P, "#F2B5BA", cx + 0.11, 0.032, cz + 0.14, 0.2, 0.054, 0.18);
    b.add("disc", P, "#FAD4D8", cx, 0.064, cz + 0.09, 0.18, 0.012, 0.12);
    // 아치형 발가락 젤리 4개 + 하이라이트
    const toes = [
      [-0.24, -0.07], [-0.09, -0.19], [0.09, -0.19], [0.24, -0.07],
    ];
    for (let i = 0; i < toes.length; i++) {
      b.add("dome", P, "#F2B5BA", cx + toes[i][0], 0.032, cz + toes[i][1], 0.14, 0.05, 0.16);
      b.add("disc", P, "#FAD4D8", cx + toes[i][0], 0.058, cz + toes[i][1] - 0.01, 0.07, 0.01, 0.08);
    }
    // 타일 테두리 4방향 스티치 포인트
    const dots = [[0, -0.34], [0, 0.34], [-0.34, 0], [0.34, 0]];
    for (let i = 0; i < 4; i++) {
      b.add("disc", P, i % 2 === 0 ? K.PALETTE.butter : K.PALETTE.mint, cx + dots[i][0], 0.038, cz + dots[i][1], 0.07, 0.012, 0.07);
    }
  },

  red_carpet(b, cx, cz, w, d, M, P, K, season) {
    if (M === "std") K.softShadow(b, cx, cz, w * 0.94, d * 0.94);
    // 3단 벨벳 카펫 + 골드 브레이드 테두리
    b.add("box", P, "#B85A6E", cx, 0.015, cz, w * 0.9, 0.03, d * 0.86);
    b.add("box", M, "#F2C96B", cx, 0.028, cz, w * 0.8, 0.024, d * 0.76);
    b.add("box", P, "#DC7B8E", cx, 0.038, cz, w * 0.72, 0.024, d * 0.68);
    // 중앙 VIP 골드 메달리온 + 별 문장
    b.add("disc", M, K.PALETTE.butter, cx, 0.052, cz, 0.56, 0.016, 0.56);
    b.add("disc", P, "#C76378", cx, 0.058, cz, 0.42, 0.016, 0.42);
    b.add("star", M, "#FFF0B8", cx, 0.068, cz, 0.3, 0.3, 0.018, 0, -Math.PI / 2, 0);
    // 앞뒤 골드 술(프린지) 띠
    b.add("box", P, "#F2C96B", cx, 0.016, cz - d * 0.45, w * 0.86, 0.022, 0.05);
    b.add("box", P, "#F2C96B", cx, 0.016, cz + d * 0.45, w * 0.86, 0.022, 0.05);
    // 양쪽 세로 골드 라인
    b.add("box", M, K.PALETTE.butter, cx - w * 0.31, 0.05, cz, 0.03, 0.016, d * 0.54);
    b.add("box", M, K.PALETTE.butter, cx + w * 0.31, 0.05, cz, 0.03, 0.016, d * 0.54);
    // 4모서리 골드 장식 스터드 + 진주 중앙
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        b.add("disc", M, K.PALETTE.butter, cx + sx * w * 0.35, 0.044, cz + sz * d * 0.31, 0.16, 0.022, 0.16);
        b.add("dome", M, K.PALETTE.white, cx + sx * w * 0.35, 0.055, cz + sz * d * 0.31, 0.07, 0.026, 0.07);
      }
    }
  },

  garland_set(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, w * 0.92, d * 0.72);
    const halfX = w / 2 - 0.2;
    // 좌우 원목 스탠드 기둥 (2단 받침 + 골드 링 + 상단 둥근 장식 + 고리)
    for (let s = -1; s <= 1; s += 2) {
      const px = cx + s * halfX;
      b.add("disc", M, "#B88A65", px, 0.035, cz, 0.28, 0.07, 0.28);
      b.add("disc", M, K.PALETTE.woodWarm, px, 0.09, cz, 0.2, 0.05, 0.2);
      b.add("cyl", M, K.PALETTE.woodDeep, px, 0.94, cz, 0.075, 1.72, 0.075);
      b.add("ring", M, K.PALETTE.butter, px, 1.68, cz, 0.13, 0.13, 0.16, 0, Math.PI / 2, 0);
      b.add("ball", M, K.PALETTE.woodWarm, px, 1.84, cz, 0.14, 0.14, 0.14);
      b.add("pill", M, K.PALETTE.butter, px - s * 0.06, 1.72, cz, 0.04, 0.12, 0.04, 0, 0, Math.PI / 2);
    }
    // 늘어진 전선 줄 (6분절)
    const span = halfX * 2 - 0.08;
    const x0 = cx - span / 2;
    for (let i = 0; i < 6; i++) {
      const t1 = i / 6;
      const t2 = (i + 1) / 6;
      const x1 = x0 + span * t1;
      const x2 = x0 + span * t2;
      const y1 = 1.72 - Math.sin(t1 * Math.PI) * 0.28;
      const y2 = 1.72 - Math.sin(t2 * Math.PI) * 0.28;
      const ang = Math.atan2(y2 - y1, x2 - x1);
      b.add("pill", M, K.PALETTE.plum, (x1 + x2) / 2, (y1 + y2) / 2, cz, 0.028, span / 6 + 0.03, 0.028, 0, 0, ang - Math.PI / 2);
    }
    // 파스텔 삼각 가랜드 깃발 7장
    const flagCols = [K.PALETTE.pink, K.PALETTE.butter, K.PALETTE.mint, K.PALETTE.lavender, K.PALETTE.sky, K.PALETTE.peach, K.PALETTE.pink];
    for (let i = 0; i < 7; i++) {
      const t = (i + 0.5) / 7;
      const fx = x0 + span * t;
      const fy = 1.62 - Math.sin(t * Math.PI) * 0.28;
      b.add("cone", P, flagCols[i], fx, fy, cz - 0.02, 0.19, 0.22, 0.04, 0, Math.PI, 0);
    }
    // 앞쪽 아치 꼬마전구 7개 + 소켓 캡
    const bulbCols = ["#FFF3C4", "#FFD1E2", "#C9F2E4", "#FFE699"];
    for (let i = 0; i < 7; i++) {
      const t = (i + 0.5) / 7;
      const bx = x0 + span * t;
      const by = 1.5 - Math.sin(t * Math.PI) * 0.3;
      b.add("cyl", M, K.PALETTE.plum, bx, by + 0.065, cz + 0.05, 0.045, 0.04, 0.045);
      b.add("ball", G, bulbCols[i % 4], bx, by, cz + 0.05, 0.11, 0.11, 0.11);
    }
    // 기둥 밑단 미니 소품 (좌: 원목 바구니, 우: 미니 화분)
    b.add("cyl", M, K.PALETTE.woodWarm, cx - halfX + 0.18, 0.11, cz + 0.12, 0.22, 0.22, 0.22);
    b.add("disc", P, K.PALETTE.cream, cx - halfX + 0.18, 0.22, cz + 0.12, 0.2, 0.04, 0.2);
    b.add("cyl", M, K.PALETTE.pink, cx + halfX - 0.18, 0.09, cz + 0.12, 0.18, 0.18, 0.18);
    b.add("bush", P, K.PALETTE.leaf, cx + halfX - 0.18, 0.23, cz + 0.12, 0.22, 0.18, 0.22);
  },

  plant_pot(b, cx, cz, w, d, M, P, K, season) {
    if (M === "std") K.softShadow(b, cx, cz, w * 0.86, d * 0.92);
    // 1x2 원목 플랜트 트레이 받침대 (발 4개 + 프레임 + 안쪽 판)
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        b.add("cyl", M, "#B88A65", cx + sx * 0.28, 0.035, cz + sz * 0.68, 0.09, 0.07, 0.09);
      }
    }
    b.add("box", M, K.PALETTE.woodWarm, cx, 0.095, cz, 0.74, 0.055, 1.62);
    b.add("box", M, "#D4AD8A", cx, 0.128, cz, 0.64, 0.02, 1.52);

    // 메인 몬스테라 도자기 화분 (뒤쪽 중심)
    const mz = cz - 0.24;
    b.add("cyl", M, "#E4B293", cx, 0.28, mz, 0.44, 0.3, 0.44);
    b.add("cyl", M, "#F2C9AE", cx, 0.46, mz, 0.52, 0.22, 0.52);
    b.add("ring", M, K.PALETTE.white, cx, 0.56, mz, 0.54, 0.54, 0.45, 0, Math.PI / 2, 0);
    b.add("disc", M, "#5E4A46", cx, 0.55, mz, 0.46, 0.03, 0.46);
    // 흙 위 조약돌 3개
    b.add("ball", M, "#D9D2CA", cx - 0.1, 0.57, mz + 0.08, 0.08, 0.04, 0.07);
    b.add("ball", M, "#C7BEB6", cx + 0.11, 0.57, mz + 0.06, 0.07, 0.04, 0.06);
    b.add("ball", M, "#E6DFD7", cx + 0.02, 0.57, mz - 0.1, 0.09, 0.04, 0.07);

    // 몬스테라 줄기 6개 + 넓은 하트형 잎 6장
    const leaves = [
      [0.0, 0.24, 0.94, 0.36, 0.34, 0.0, 0.95, "#85BE9E"],
      [-0.22, 0.12, 0.88, 0.34, 0.32, -1.1, 0.9, "#6EA888"],
      [0.22, 0.12, 0.9, 0.34, 0.32, 1.1, 0.9, "#A8D5B9"],
      [-0.2, -0.2, 0.98, 0.35, 0.33, -2.3, 0.85, "#85BE9E"],
      [0.2, -0.2, 1.0, 0.35, 0.33, 2.3, 0.85, "#6EA888"],
      [0.0, -0.1, 1.1, 0.38, 0.36, 0.15, 1.25, "#A8D5B9"],
    ];
    for (let i = 0; i < leaves.length; i++) {
      const lf = leaves[i];
      const lx = cx + lf[0];
      const lz = mz + lf[1];
      const ly = lf[2];
      b.add("pill", M, "#6AA684", (cx + lx) * 0.5, (0.56 + ly) * 0.5, (mz + lz) * 0.5, 0.04, ly - 0.5, 0.04, lf[5], 0.35, 0);
      b.add("heart", P, lf[7], lx, ly, lz, lf[3], lf[4], 0.04, lf[5], -lf[6], 0);
    }
    // 안쪽 새순 잎 3장
    b.add("heart", P, "#BCE3C9", cx - 0.09, 0.8, mz + 0.05, 0.2, 0.2, 0.03, -0.6, -1.1, 0);
    b.add("heart", P, "#BCE3C9", cx + 0.1, 0.84, mz - 0.04, 0.2, 0.2, 0.03, 0.9, -1.1, 0);
    b.add("heart", P, "#C8EBCE", cx, 0.92, mz + 0.04, 0.18, 0.18, 0.03, 0.0, -1.2, 0);

    // 화분 관리 팻말
    b.add("cyl", M, K.PALETTE.woodWarm, cx + 0.15, 0.65, mz + 0.14, 0.02, 0.2, 0.02);
    b.add("box", M, K.PALETTE.white, cx + 0.15, 0.74, mz + 0.14, 0.1, 0.07, 0.02, -0.3);

    // 앞쪽 좌측: 미니 민트 다육이 화분
    const sx = cx - 0.13;
    const sz = cz + 0.48;
    b.add("cyl", M, K.PALETTE.mint, sx, 0.24, sz, 0.24, 0.2, 0.24);
    b.add("disc", M, K.PALETTE.white, sx, 0.34, sz, 0.26, 0.03, 0.26);
    b.add("disc", M, "#5E4A46", sx, 0.355, sz, 0.2, 0.02, 0.2);
    b.add("bush", P, K.PALETTE.leafDeep, sx, 0.42, sz, 0.22, 0.14, 0.22);
    b.add("dome", P, "#C2E8D0", sx, 0.44, sz, 0.14, 0.09, 0.14);
    b.add("ball", P, K.PALETTE.pink, sx + 0.03, 0.51, sz + 0.02, 0.06, 0.05, 0.06);

    // 앞쪽 우측: 버터색 미니 물뿌리개
    const wx = cx + 0.16;
    const wz = cz + 0.56;
    b.add("cyl", M, K.PALETTE.butter, wx, 0.23, wz, 0.18, 0.18, 0.18);
    b.add("disc", M, "#FFE8A3", wx, 0.32, wz, 0.16, 0.02, 0.16);
    b.add("pill", M, K.PALETTE.butter, wx - 0.11, 0.26, wz - 0.05, 0.04, 0.18, 0.04, 0.4, 0, 0.95);
    b.add("cone", M, "#E6B85C", wx - 0.18, 0.31, wz - 0.08, 0.07, 0.06, 0.07, 0.4, 0, 0.95);
    b.add("band", M, "#E6B85C", wx + 0.08, 0.24, wz + 0.04, 0.14, 0.14, 0.14, 0.3, 0, -Math.PI / 2);
  },

  floor_lamp(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz, w * 0.85, d * 0.88);
    const lz = cz - 0.28;
    // 2단 원목 받침대 + 브라스 칼라
    b.add("disc", M, "#A97E5D", cx, 0.035, lz, 0.56, 0.07, 0.56);
    b.add("disc", M, K.PALETTE.woodDeep, cx, 0.085, lz, 0.42, 0.05, 0.42);
    b.add("cyl", M, "#F2C96B", cx, 0.14, lz, 0.14, 0.08, 0.14);
    // 바닥 풋스위치 + 전선
    b.add("pill", M, K.PALETTE.plum, cx + 0.22, 0.02, lz + 0.26, 0.03, 0.24, 0.03, -0.5, Math.PI / 2, 0);
    b.add("disc", M, K.PALETTE.cream, cx + 0.28, 0.028, lz + 0.34, 0.13, 0.04, 0.13);
    b.add("dome", M, K.PALETTE.pink, cx + 0.28, 0.048, lz + 0.34, 0.07, 0.03, 0.07);
    // 기둥 (하단 원목 + 브라스 링 + 상단 브라스대)
    b.add("cyl", M, K.PALETTE.woodDeep, cx, 0.62, lz, 0.065, 0.92, 0.065);
    b.add("disc", M, "#F2C96B", cx, 1.09, lz, 0.11, 0.04, 0.11);
    b.add("cyl", M, "#E6BE68", cx, 1.38, lz, 0.045, 0.58, 0.045);
    // 기둥 부착 미니 사이드 트레이 + 머그컵 + 책
    const ty = 0.72;
    const tz = lz + 0.16;
    b.add("disc", M, K.PALETTE.woodWarm, cx, ty, tz, 0.44, 0.04, 0.44);
    b.add("ring", M, K.PALETTE.woodDeep, cx, ty + 0.022, tz, 0.44, 0.44, 0.22, 0, Math.PI / 2, 0);
    b.add("cyl", M, K.PALETTE.pink, cx + 0.09, ty + 0.075, tz + 0.04, 0.1, 0.11, 0.1);
    b.add("band", M, K.PALETTE.pink, cx + 0.14, ty + 0.075, tz + 0.04, 0.07, 0.07, 0.07, 0, 0, -Math.PI / 2);
    b.add("disc", M, "#8C6258", cx + 0.09, ty + 0.125, tz + 0.04, 0.08, 0.015, 0.08);
    b.add("box", M, K.PALETTE.sky, cx - 0.08, ty + 0.036, tz + 0.02, 0.15, 0.03, 0.19, 0.25);
    b.add("box", M, K.PALETTE.white, cx - 0.08, ty + 0.053, tz + 0.02, 0.11, 0.008, 0.13, 0.25);
    // 상단 곡선 아치 목 + 패브릭 전등갓 + 달빛 전구
    b.add("arch", M, "#E6BE68", cx, 1.68, lz + 0.12, 0.26, 0.34, 0.22, Math.PI / 2, 0, 0);
    const sz = lz + 0.24;
    b.add("cone", P, "#F7DF9C", cx, 1.76, sz, 0.6, 0.38, 0.6);
    b.add("dome", M, "#E6BE68", cx, 1.94, sz, 0.12, 0.08, 0.12);
    b.add("ring", P, "#FFF5D6", cx, 1.58, sz, 0.6, 0.6, 0.22, 0, Math.PI / 2, 0);
    b.add("ball", G, "#FFF4C8", cx, 1.58, sz, 0.19, 0.19, 0.19);
    b.add("dome", GL, K.PALETTE.white, cx, 1.5, sz, 0.28, 0.14, 0.28, 0, Math.PI, 0);
    // 당김 스위치 별 참 + 상단 초승달 포인트
    b.add("cyl", M, "#E6BE68", cx + 0.12, 1.44, sz + 0.08, 0.014, 0.24, 0.014);
    b.add("star", G, "#FFE58F", cx + 0.12, 1.3, sz + 0.08, 0.11, 0.11, 0.035);
    b.add("arch", M, K.PALETTE.butter, cx - 0.16, 1.9, sz, 0.2, 0.2, 0.18, 0.2, 0, 0.7);
    b.add("ball", G, "#FFF8DC", cx - 0.14, 1.88, sz, 0.07, 0.07, 0.07);
    // 앞쪽 공간: 니트 원형 푸프 방석 + 미니 별 쿠션
    const pz = cz + 0.44;
    b.add("disc", P, "#B5A0D0", cx, 0.04, pz, 0.62, 0.08, 0.62);
    b.add("cyl", P, K.PALETTE.lavender, cx, 0.16, pz, 0.64, 0.2, 0.64);
    b.add("dome", P, "#D8C9EE", cx, 0.25, pz, 0.62, 0.12, 0.62);
    b.add("ring", P, K.PALETTE.cream, cx, 0.16, pz, 0.65, 0.65, 0.26, 0, Math.PI / 2, 0);
    b.add("ball", P, K.PALETTE.butter, cx, 0.365, pz, 0.08, 0.05, 0.08);
    b.add("star", P, K.PALETTE.butter, cx - 0.14, 0.4, pz - 0.12, 0.24, 0.24, 0.08, 0.35, -0.5, 0.2);
  },

  neon_sign(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz, w * 0.92, d * 0.72);
    // 2단 플럼 받침대 + 고무 발 4개 + 지지 기둥 2개
    b.add("box", M, K.PALETTE.ink, cx, 0.05, cz, w * 0.86, 0.1, 0.56);
    b.add("box", M, "#6E6182", cx, 0.13, cz, w * 0.78, 0.06, 0.46);
    for (let sx = -1; sx <= 1; sx += 2) {
      b.add("cyl6", M, K.PALETTE.plum, cx + sx * (w * 0.34), 0.32, cz, 0.1, 0.34, 0.1);
      for (let sz = -1; sz <= 1; sz += 2) {
        b.add("disc", M, K.PALETTE.ink, cx + sx * (w * 0.38), 0.015, cz + sz * 0.22, 0.12, 0.03, 0.12);
      }
    }
    // 우측 하단 전원 어댑터 + 초록 LED + 전선
    b.add("box", M, K.PALETTE.plum, cx + 0.54, 0.21, cz + 0.12, 0.2, 0.1, 0.14);
    b.add("ball", G, K.PALETTE.mint, cx + 0.6, 0.23, cz + 0.19, 0.038, 0.038, 0.038);
    b.add("pill", M, K.PALETTE.ink, cx + 0.4, 0.175, cz + 0.14, 0.028, 0.16, 0.028, 0.2, 0, Math.PI / 2);
    // 간판 본체 프레임 + 어두운 백보드 + 상단 챙(바이저) + 전면 유리
    b.add("box", M, K.PALETTE.plum, cx, 1.02, cz, w * 0.86, 1.12, 0.24);
    b.add("box", M, K.PALETTE.ink, cx, 1.02, cz + 0.11, w * 0.78, 0.98, 0.05);
    b.add("box", M, "#7A6B8F", cx, 1.6, cz + 0.04, w * 0.9, 0.07, 0.34);
    b.add("box", GL, K.PALETTE.sky, cx, 1.02, cz + 0.2, w * 0.78, 0.98, 0.02);
    // 상단 지붕 RGB 포인트 전구 4개
    const topCols = [K.PALETTE.pink, K.PALETTE.butter, K.PALETTE.mint, K.PALETTE.sky];
    for (let i = 0; i < 4; i++) {
      b.add("dome", G, topCols[i], cx - 0.54 + i * 0.36, 1.635, cz + 0.08, 0.12, 0.065, 0.12);
    }
    // 외곽 RGB 네온 튜브 테두리 4변
    const nz = cz + 0.16;
    b.add("pill", G, K.PALETTE.pink, cx, 1.46, nz, 0.05, w * 0.72, 0.05, 0, 0, Math.PI / 2);
    b.add("pill", G, K.PALETTE.mint, cx, 0.58, nz, 0.05, w * 0.72, 0.05, 0, 0, Math.PI / 2);
    b.add("pill", G, K.PALETTE.lavender, cx - w * 0.36, 1.02, nz, 0.05, 0.84, 0.05);
    b.add("pill", G, K.PALETTE.sky, cx + w * 0.36, 1.02, nz, 0.05, 0.84, 0.05);
    // 중앙 네온 아이콘 3종 (별 · 하트 · 링)
    b.add("star", G, "#F7D478", cx - 0.45, 1.18, nz, 0.3, 0.3, 0.045);
    b.add("heart", G, "#F4A8C4", cx, 1.18, nz, 0.32, 0.3, 0.045);
    b.add("ring", G, "#9CE2CF", cx + 0.45, 1.18, nz, 0.28, 0.28, 0.24);
    b.add("ball", G, K.PALETTE.sky, cx + 0.45, 1.18, nz, 0.08, 0.08, 0.08);
    // 하단 이퀄라이저 네온 바 5개
    const eqH = [0.18, 0.28, 0.22, 0.3, 0.16];
    const eqC = [K.PALETTE.pink, K.PALETTE.butter, K.PALETTE.mint, K.PALETTE.sky, K.PALETTE.lavender];
    for (let i = 0; i < 5; i++) {
      b.add("pill", G, eqC[i], cx - 0.44 + i * 0.22, 0.72 + eqH[i] * 0.5, nz, 0.06, eqH[i], 0.05);
    }
    // 4모서리 메탈 고정 클립
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sy = -1; sy <= 1; sy += 2) {
        b.add("box", M, "#8A7D9E", cx + sx * 0.64, 1.02 + sy * 0.38, cz + 0.145, 0.06, 0.06, 0.04);
      }
    }
  },

  season_prop(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const s = ((season || 0) % 4 + 4) % 4;
    if (M === "std") K.softShadow(b, cx, cz, 0.86, 0.86);

    if (s === 0) {
      // 봄: 벚꽃 분재 트리 + 봄등불 + 파스텔 작은 새
      b.add("disc", M, "#D9C3B0", cx, 0.04, cz, 0.58, 0.08, 0.58);
      b.add("cyl6", M, K.PALETTE.cream, cx, 0.26, cz, 0.54, 0.38, 0.54);
      b.add("ring", M, K.PALETTE.pink, cx, 0.43, cz, 0.56, 0.56, 0.36, 0, Math.PI / 2, 0);
      b.add("dome", P, K.PALETTE.leaf, cx, 0.44, cz, 0.48, 0.08, 0.48);
      // 굽은 분재 줄기와 가지
      b.add("pill", M, "#9E7358", cx - 0.02, 0.68, cz, 0.15, 0.48, 0.15, 0, 0, -0.18);
      b.add("pill", M, "#9E7358", cx + 0.11, 0.94, cz + 0.04, 0.1, 0.34, 0.1, 0.2, 0, -0.55);
      b.add("pill", M, "#9E7358", cx - 0.12, 0.96, cz - 0.04, 0.1, 0.32, 0.1, -0.2, 0, 0.5);
      // 3톤 벚꽃 구름 잎 7덩이
      const puffs = [
        [0, 1.36, 0, 0.42, 0.34, "#F7C6D6"],
        [-0.22, 1.18, 0.08, 0.34, 0.28, "#F4A8C0"],
        [0.22, 1.16, 0.1, 0.34, 0.28, "#FCE4EC"],
        [-0.16, 1.22, -0.18, 0.32, 0.26, "#F7C6D6"],
        [0.18, 1.24, -0.16, 0.32, 0.26, "#F4A8C0"],
        [0.02, 1.08, 0.2, 0.28, 0.22, "#FCE4EC"],
        [0.0, 1.48, -0.02, 0.26, 0.2, "#FCE4EC"],
      ];
      for (let i = 0; i < puffs.length; i++) {
        const pf = puffs[i];
        b.add("bush", P, pf[5], cx + pf[0], pf[1], cz + pf[2], pf[3], pf[4], pf[3]);
      }
      // 매달린 미니 봄등불 2개
      for (let side = -1; side <= 1; side += 2) {
        const lx = cx + side * 0.24;
        const lz = cz + 0.16;
        b.add("cyl", M, K.PALETTE.woodDeep, lx, 1.0, lz, 0.05, 0.03, 0.05);
        b.add("pill", G, "#FFF2C2", lx, 0.92, lz, 0.1, 0.12, 0.1);
      }
      // 떨어진 꽃잎 4장
      const petals = [[-0.14, 0.14], [0.16, 0.1], [-0.08, -0.15], [0.06, 0.2]];
      for (let i = 0; i < 4; i++) {
        b.add("disc", P, "#F4B5C8", cx + petals[i][0], 0.5, cz + petals[i][1], 0.07, 0.012, 0.05, i * 0.8);
      }
      // 가지 위 파스텔 새
      b.add("ball", P, K.PALETTE.sky, cx - 0.18, 1.08, cz + 0.2, 0.12, 0.11, 0.12);
      b.add("dome", P, "#9BC8E6", cx - 0.23, 1.07, cz + 0.2, 0.08, 0.06, 0.09, 0, 0, 0.5);
      b.add("cone", M, K.PALETTE.butter, cx - 0.11, 1.08, cz + 0.23, 0.04, 0.06, 0.04, 0, 0, -Math.PI / 2);
    } else if (s === 1) {
      // 여름: 파스텔 해변 파라솔 + 미니 야자 화분 + 비치볼
      b.add("cyl", M, K.PALETTE.woodWarm, cx, 0.24, cz, 0.56, 0.48, 0.56);
      b.add("ring", M, K.PALETTE.woodDeep, cx, 0.46, cz, 0.58, 0.58, 0.36, 0, Math.PI / 2, 0);
      b.add("dome", P, "#F5E1BE", cx, 0.46, cz, 0.52, 0.09, 0.52);
      // 비스듬한 파스텔 파라솔 기둥 + 줄무늬 갓
      b.add("cyl", M, K.PALETTE.white, cx - 0.04, 0.94, cz - 0.02, 0.05, 0.96, 0.05, 0, 0, 0.12);
      b.add("cone", P, "#8FC9E6", cx - 0.1, 1.38, cz - 0.02, 0.78, 0.26, 0.78, 0, 0, 0.12);
      b.add("ball", M, K.PALETTE.butter, cx - 0.12, 1.53, cz - 0.02, 0.09, 0.09, 0.09);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        b.add("dome", P, i % 2 === 0 ? K.PALETTE.white : K.PALETTE.pink, cx - 0.1 + Math.cos(a) * 0.24, 1.25, cz - 0.02 + Math.sin(a) * 0.24, 0.26, 0.09, 0.26);
      }
      b.add("ball", G, "#FFF3C4", cx - 0.06, 1.2, cz + 0.04, 0.11, 0.11, 0.11);
      // 미니 야자잎 3장 + 코코넛 2개
      const palms = [[0.2, 0.06, 1.1], [0.12, -0.18, 2.4], [0.16, 0.2, 0.4]];
      for (let i = 0; i < 3; i++) {
        b.add("heart", P, K.PALETTE.leafDeep, cx + palms[i][0], 0.78, cz + palms[i][1], 0.32, 0.28, 0.035, palms[i][2], -1.0, 0);
      }
      b.add("ball", M, "#9E7358", cx + 0.1, 0.62, cz + 0.02, 0.11, 0.11, 0.11);
      b.add("ball", M, "#B58463", cx + 0.18, 0.6, cz - 0.04, 0.1, 0.1, 0.1);
      // 모래 위 비치볼 + 불가사리
      b.add("ball", P, K.PALETTE.pink, cx - 0.14, 0.59, cz + 0.14, 0.17, 0.17, 0.17);
      b.add("ring", P, K.PALETTE.butter, cx - 0.14, 0.59, cz + 0.14, 0.17, 0.17, 0.2, 0.4, 0.6, 0);
      b.add("star", P, "#F6A888", cx + 0.12, 0.54, cz + 0.18, 0.14, 0.14, 0.03, 0.3, -Math.PI / 2, 0);
    } else if (s === 2) {
      // 가을: 오크통 단풍나무 + 호박 + 가을 랜턴
      b.add("cyl", M, "#B58463", cx, 0.25, cz, 0.56, 0.5, 0.56);
      b.add("ring", M, "#E5B855", cx, 0.14, cz, 0.57, 0.57, 0.28, 0, Math.PI / 2, 0);
      b.add("ring", M, "#E5B855", cx, 0.4, cz, 0.57, 0.57, 0.28, 0, Math.PI / 2, 0);
      b.add("disc", M, "#5E4A46", cx, 0.49, cz, 0.48, 0.03, 0.48);
      // 단풍 줄기와 가지
      b.add("pill", M, "#8C624A", cx, 0.72, cz - 0.02, 0.15, 0.48, 0.15);
      b.add("pill", M, "#8C624A", cx - 0.11, 0.96, cz, 0.1, 0.3, 0.1, 0, 0, 0.48);
      b.add("pill", M, "#8C624A", cx + 0.12, 0.94, cz + 0.04, 0.1, 0.32, 0.1, 0, 0, -0.5);
      // 3톤 단풍 잎 7덩이
      const fallPuffs = [
        [0, 1.38, 0, 0.42, 0.34, "#E58D5C"],
        [-0.22, 1.2, 0.08, 0.34, 0.28, "#F2A679"],
        [0.22, 1.18, 0.08, 0.34, 0.28, K.PALETTE.butter],
        [-0.16, 1.24, -0.18, 0.32, 0.26, "#D97A4E"],
        [0.16, 1.24, -0.16, 0.32, 0.26, "#F2A679"],
        [0.0, 1.1, 0.2, 0.28, 0.22, K.PALETTE.butter],
        [0.0, 1.5, -0.02, 0.24, 0.18, "#F7D478"],
      ];
      for (let i = 0; i < fallPuffs.length; i++) {
        const fp = fallPuffs[i];
        b.add("bush", P, fp[5], cx + fp[0], fp[1], cz + fp[2], fp[3], fp[4], fp[3]);
      }
      // 오크통 위 통통한 호박
      const px = cx - 0.13;
      const pz = cz + 0.13;
      b.add("ball", P, "#EC965C", px, 0.58, pz, 0.2, 0.16, 0.18);
      b.add("ball", P, "#E08650", px - 0.04, 0.58, pz, 0.15, 0.16, 0.19);
      b.add("ball", P, "#F2A66E", px + 0.04, 0.58, pz, 0.15, 0.16, 0.19);
      b.add("pill", M, "#7A9E7E", px, 0.67, pz, 0.035, 0.08, 0.035, 0, 0, 0.2);
      // 매달린 가을 랜턴
      b.add("cyl6", G, "#FFE699", cx + 0.22, 0.9, cz + 0.14, 0.11, 0.14, 0.11);
      b.add("cone", M, K.PALETTE.plum, cx + 0.22, 1.0, cz + 0.14, 0.16, 0.08, 0.16);
      // 낙엽 4장
      const fallen = [[0.14, 0.14], [0.18, -0.08], [-0.16, -0.12], [0.04, 0.2]];
      for (let i = 0; i < 4; i++) {
        b.add("disc", P, i % 2 === 0 ? "#E58D5C" : K.PALETTE.butter, cx + fallen[i][0], 0.51, cz + fallen[i][1], 0.08, 0.012, 0.05, i * 0.9);
      }
    } else {
      // 겨울: 3단 파스텔 크리스마스 트리 + 별 꼭대기 + 선물상자
      b.add("cyl", M, "#E28A9B", cx, 0.22, cz, 0.54, 0.44, 0.54);
      b.add("ring", M, K.PALETTE.butter, cx, 0.36, cz, 0.56, 0.56, 0.3, 0, Math.PI / 2, 0);
      b.add("dome", P, K.PALETTE.white, cx, 0.43, cz, 0.52, 0.09, 0.52);
      // 3단 상록수 트리 + 눈 화환 링
      b.add("cone", P, "#7BB892", cx, 0.72, cz, 0.74, 0.54, 0.74);
      b.add("cone", P, "#8CC7A1", cx, 1.02, cz, 0.58, 0.46, 0.58);
      b.add("cone", P, "#9ED6B2", cx, 1.28, cz, 0.4, 0.38, 0.4);
      b.add("ring", P, K.PALETTE.white, cx, 0.78, cz, 0.52, 0.52, 0.22, 0, Math.PI / 2, 0);
      b.add("ring", P, K.PALETTE.white, cx, 1.06, cz, 0.38, 0.38, 0.2, 0, Math.PI / 2, 0);
      // 빛나는 별 꼭대기
      b.add("star", G, "#FFE582", cx, 1.54, cz, 0.22, 0.22, 0.06);
      // 빛나는 파스텔 오너먼트 6개
      const orn = [
        [0.24, 0.68, 0.16, K.PALETTE.pink],
        [-0.24, 0.7, 0.14, K.PALETTE.sky],
        [0.0, 0.66, -0.26, "#FFE582"],
        [0.18, 0.98, 0.12, "#FFE582"],
        [-0.16, 1.0, 0.14, K.PALETTE.pink],
        [0.02, 1.22, 0.14, K.PALETTE.sky],
      ];
      for (let i = 0; i < orn.length; i++) {
        b.add("ball", G, orn[i][3], cx + orn[i][0], orn[i][1], cz + orn[i][2], 0.09, 0.09, 0.09);
      }
      // 눈 위 미니 선물상자 2개
      b.add("box", M, K.PALETTE.pink, cx - 0.18, 0.53, cz + 0.2, 0.14, 0.12, 0.14, 0.25);
      b.add("box", M, K.PALETTE.white, cx - 0.18, 0.535, cz + 0.2, 0.146, 0.126, 0.035, 0.25);
      b.add("box", M, K.PALETTE.sky, cx + 0.18, 0.52, cz + 0.2, 0.12, 0.1, 0.12, -0.3);
      b.add("box", M, K.PALETTE.butter, cx + 0.18, 0.525, cz + 0.2, 0.126, 0.106, 0.032, -0.3);
    }
  },
```
