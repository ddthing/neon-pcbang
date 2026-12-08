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
    case "bookshelf":
      boxAt(b, PALETTE.woodWarm, cx, cz, w * 0.9, 1.6, 0.5, 0, 0, null, M);
      for (let row = 0; row < 3; row++) {
        for (let i = 0; i < 6; i++) {
          b.add("box", P, ["#F4A7B9", PALETTE.mint, PALETTE.butter, PALETTE.lavender, "#A8CCE6", "#F6C9A8"][(i + row * 2) % 6], cx - w * 0.36 + i * (w * 0.72 / 5), 0.32 + row * 0.48, cz + 0.08, 0.16, 0.34 - (i % 2) * 0.06, 0.34);
        }
      }
      break;

    case "arcade_cab":
      if (M === "std") arcadeCab(b, cx, cz, 0); else boxAt(b, PALETTE.pink, cx, cz, 0.8, 1.6, 0.7, 0, 0, null, M);
      break;

    case "vending":
      if (M === "std") vending(b, cx, cz, 0); else boxAt(b, PALETTE.pink, cx, cz, 0.9, 1.7, 0.75, 0, 0, null, M);
      break;

    case "rest_sofa":
      if (M === "std") sofa(b, cx, cz, w * 0.9, PALETTE.mint); else boxAt(b, PALETTE.mint, cx, cz, w * 0.9, 0.9, 0.9, 0, 0, null, M);
      break;

    case "massage_chair":
      if (M === "std") softShadow(b, cx, cz, 1.5, 1.5);
      b.add("box", P, "#DFD2EC", cx, 0.38, cz + 0.12, 1.35, 0.48, 1.05);
      b.add("box", P, "#C8B6E2", cx, 0.86, cz - 0.36, 1.28, 0.85, 0.42, 0, -0.25);
      b.add("box", P, PALETTE.cream, cx, 0.22, cz + 0.68, 1.1, 0.26, 0.42);
      break;

    case "figure_case":
      if (M === "std") softShadow(b, cx, cz, 0.95, 1.35);
      boxAt(b, PALETTE.woodWarm, cx, cz, 0.82, 1.68, d * 0.82, 0, 0, null, M);
      b.add("box", M === "std" ? "glass" : M, "#DFF3FB", cx, 0.94, cz + 0.04, 0.68, 1.2, d * 0.7);
      for (let i = 0; i < 3; i++) b.add("ball", P, [PALETTE.pink, PALETTE.butter, PALETTE.mint][i], cx - 0.15 + i * 0.15, 0.56 + (i % 2) * 0.42, cz + 0.08, 0.2, 0.24, 0.2);
      break;

    case "cat_tower":
      if (M === "std") softShadow(b, cx, cz, 1.5, 1.5);
      b.add("box", P, PALETTE.woodWarm, cx, 0.16, cz, 1.35, 0.32, 1.35);
      b.add("cyl", P, PALETTE.cream, cx - 0.24, 0.7, cz, 0.26, 0.9, 0.26);
      b.add("cyl", P, PALETTE.cream, cx + 0.28, 0.52, cz + 0.16, 0.24, 0.56, 0.24);
      b.add("disc", P, PALETTE.pink, cx - 0.24, 1.18, cz, 0.72, 0.1, 0.72);
      b.add("ball", P, "#F5DFC6", cx - 0.24, 1.36, cz, 0.34, 0.26, 0.32); // 상주 고양이
      b.add("ball", P, "#F5DFC6", cx - 0.14, 1.5, cz + 0.12, 0.22, 0.2, 0.22);
      break;

    case "self_kiosk":
      if (M === "std") kiosk(b, cx, cz); else boxAt(b, PALETTE.lavender, cx, cz, 0.7, 1.8, 0.6, 0, 0, null, M);
      break;

    case "charger_station":
      if (M === "std") softShadow(b, cx, cz, 0.9, 0.9);
      boxAt(b, PALETTE.cream, cx, cz, 0.72, 1.35, 0.64, 0, 0, null, M);
      b.add("box", M === "std" ? "glow" : M, PALETTE.mint, cx, 0.96, cz + 0.33, 0.48, 0.28, 0.02);
      for (let i = 0; i < 3; i++) b.add("cyl", P, PALETTE.butter, cx - 0.16 + i * 0.16, 0.56, cz + 0.33, 0.08, 0.18, 0.08);
      break;
```

지금 코드가 부르는 매장 공용 함수 (새 모델에선 부르지 말고 함수 안에 직접 그린다. 시그니처 `(b, x, z, ry, hex, pick)`의 ry·pick은 무시):

```js
function arcadeCab(b, x, z, ry = 0, hex = PALETTE.pink, pick = null) {
  softShadow(b, x, z, 1.2, 1.1);
  boxAt(b, hex, x, z, 0.8, 1.5, 0.7, 0, ry, pick);
  const fx = Math.sin(ry) * 0.36, fz = Math.cos(ry) * 0.36;
  b.add("box", "std", PALETTE.lavender, x + fx * 0.6, 1.0, z + fz * 0.6, 0.82, 0.12, 0.5, ry, -0.5, 0, pick);
  b.add("box", "glow", "#C8EAF7", x + fx, 1.18, z + fz, 0.6, 0.42, 0.04, ry, -0.12, 0, pick);
  b.add("box", "std", "#A993D1", x, 1.6, z, 0.84, 0.22, 0.74, ry, 0, 0, pick);
  b.add("box", "glow", "#FFEAB8", x + fx, 1.6, z + fz, 0.6, 0.12, 0.04, ry, 0, 0, pick);
  b.add("ball", "plush", "#F296A6", x + fx * 1.25, 0.98, z + fz * 1.25, 0.12, 0.12, 0.12, 0, 0, 0, pick);
}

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

function sofa(b, x, z, w, hex, ry = 0, pick = null) {
  const c = Math.cos(ry), s = Math.sin(ry);
  const off = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  softShadow(b, x, z, w + 0.45, 1.35);
  let p = off(0, 0); boxAt(b, hex, p[0], p[1], w, 0.3, 0.88, 0.09, ry, pick, "plush");
  p = off(0, -0.35); boxAt(b, hex, p[0], p[1], w, 0.58, 0.24, 0.32, ry, pick, "plush");
  p = off(-w / 2 + 0.11, 0); b.add("pill", "plush", hex, p[0], 0.54, p[1], 0.36, 0.78, 0.46, ry, Math.PI / 2, 0, pick);
  p = off(w / 2 - 0.11, 0); b.add("pill", "plush", hex, p[0], 0.54, p[1], 0.36, 0.78, 0.46, ry, Math.PI / 2, 0, pick);
  const seatW = w / 2 - 0.18;
  p = off(-w / 4, 0.04); boxAt(b, PALETTE.cream, p[0], p[1], seatW, 0.12, 0.72, 0.38, ry, pick, "plush");
  p = off(w / 4, 0.04); boxAt(b, PALETTE.cream, p[0], p[1], seatW, 0.12, 0.72, 0.38, ry, pick, "plush");
  p = off(-w / 4, -0.14); b.add("ball", "plush", PALETTE.white, p[0], 0.62, p[1], seatW * 0.9, 0.34, 0.32, ry, 0.2, 0, pick);
  p = off(w / 4, -0.14); b.add("ball", "plush", PALETTE.white, p[0], 0.62, p[1], seatW * 0.9, 0.34, 0.32, ry, 0.2, 0, pick);
  p = off(-w / 2 + 0.28, 0.05); b.add("ball", "plush", PALETTE.butter, p[0], 0.54, p[1], 0.26, 0.28, 0.34, ry, 0, 0.22, pick);
  p = off(w / 2 - 0.28, 0.05); b.add("ball", "plush", PALETTE.pink, p[0], 0.54, p[1], 0.26, 0.28, 0.34, ry, 0, -0.22, pick);
  for (const [lx, lz] of [[-w / 2 + 0.16, -0.32], [w / 2 - 0.16, -0.32], [-w / 2 + 0.16, 0.32], [w / 2 - 0.16, 0.32]]) {
    p = off(lx, lz);
    b.add("cyl", "std", "#B58A68", p[0], 0.05, p[1], 0.1, 0.1, 0.1, 0, 0, 0, pick);
  }
}

function kiosk(b, x, z, pick = null) {
  softShadow(b, x, z, 1.1, 1.0);
  b.add("box", "std", PALETTE.lavender, x, 0.06, z, 0.7, 0.12, 0.6, 0, 0, 0, pick);
  b.add("box", "std", PALETTE.lavender, x, 0.7, z, 0.18, 1.2, 0.18, 0, 0, 0, pick);
  b.add("box", "std", "#B9A5D6", x, 1.35, z + 0.05, 0.7, 0.9, 0.16, 0, -0.18, 0, pick);
  b.add("box", "glow", "#D4F4E7", x, 1.36, z + 0.14, 0.56, 0.72, 0.03, 0, -0.18, 0, pick);
}
```
