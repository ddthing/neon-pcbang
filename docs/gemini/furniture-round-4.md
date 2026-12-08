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

## 이번 차수 대상 — 4차 「PC 자리」 (1종)

| id | 이름 | 바닥 칸 (가로×깊이) | 높이 | 게임 속 설명 |
|---|---|---|---|---|
| `pc_seat` | PC 자리 (책상·모니터·본체·키보드·게이밍 의자) | 책상 2×1.5 (세로 좌석은 2×1.25 · 길드는 1.5×0.9) + 앞쪽 의자 | 1.5 | 매장에서 제일 많이 보이는 손님 자리. 구역색·PC 등급색으로 바뀜 |

### PC 자리(`pc_seat`)만 다른 점 — 꼭 읽기

- 함수 인자가 하나 더 있다: `pc_seat(b, cx, cz, w, d, M, P, K, season, o)`. 게임이 좌석 방향에 맞게 돌려서 부르니 **앞(+Z) = 의자 쪽**으로만 그리면 된다.
- `w` = 책상 가로 폭(의자에 앉아서 본 폭), `d` = 책상 깊이. 좌석마다 다르다: 가로 좌석 2×1.5, 세로 좌석 2×1.25, 길드 원형 테이블 1.5×0.9. **숫자를 고정하지 말고 w·d 비율로** 그린다.
- 의자 중심은 `z = cz + d/2 + 0.5`. 의자는 책상 바닥 칸 밖(앞쪽)에 있다. 의자·러그는 앞쪽으로 `d/2 + 1.3`까지, 옆으로 `±w/2 + 0.15`까지 써도 된다 (뒤쪽 파티션은 `-(d/2 + 0.1)`까지).
- `o` = 좌석 옵션. `o.tier`(PC 등급 1~3: 높을수록 장비가 좋아 보이게, 2부터 헤드셋), `o.tint`(등급색: 본체·의자 쿠션), `o.accent`(구역색: 책상 옆판·파티션), `o.rug`(의자 밑 러그색), `o.solo`(1인 부스: 양옆 칸막이 벽 + 스탠드 조명), `o.round`(길드 원형 테이블: 책상판·옆판·파티션 없이 모니터·키보드·본체·의자만 — 큰 원형 테이블은 게임이 따로 그림), `o.night`(밤: 스탠드 조명만 켜짐).
- **게임이 위에 따로 그리는 것 (자리 비워 두기)**: 모니터 화면 = 중심 `(cx, 1.16, cz - 0.2*d)`, 크기 0.86×0.5, 앞뒤 ±0.045에 빛나는 판이 붙는다 → 모니터 베젤은 이 위치에 가로 0.95~1.05·세로 0.58~0.66·두께 0.07 이하로 두고, 화면 앞을 가리지 않는다. 본체 LED = `(cx + 0.32*w, 0.48, cz + 0.24)` → 본체 앞면이 이 근처에 오게(본체 위치·크기 비슷하게). 앉은 손님 = 의자 중심, 엉덩이 높이 약 0.45 → 의자 방석 윗면 0.5~0.58.
- 한 매장에 수십 개가 깔리므로 `b.add` 는 **최대 45개**(1인 부스·헤드셋 포함한 가장 많은 경우 기준).
- 아래 지금 코드의 `softShadow` = `K.softShadow`, `PALETTE` = `K.PALETTE`, `CHAIR_GAP` = 0.5. 결과는 다른 가구처럼 `const MODELS = { pc_seat(b, cx, cz, w, d, M, P, K, season, o) { ... } }`.
- 작업대에서 구역·PC 등급·밤을 바꿔 가며 확인한다.

### 지금 코드 (참고용 — 이걸 더 풍성하게 다시 만든다)

지금 코드는 게임 렌더러의 함수 하나다. `PALETTE` = `K.PALETTE`, `boxAt` = `K.boxAt`, `softShadow` = `K.softShadow`, `plant` = `K.plant`.

```js
  pc_seat(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    const tier = o.tier || 1;
    const tint = o.tint || K.PALETTE.lavender;
    const accent = o.accent || K.PALETTE.lavender;
    const chz = cz + d / 2 + 0.5;

    // 1. 책상 · 뒤쪽 파티션 · 음료 소품 (원형 테이블이 아닐 때)
    if (!o.round) {
      if (M === "std") K.softShadow(b, cx, cz, w + 0.5, d + 0.45);
      b.add("box", M, K.PALETTE.woodWarm, cx, 0.74, cz, w * 0.96, 0.075, d * 0.9);
      for (let side = -1; side <= 1; side += 2) {
        b.add("box", M, accent, cx + w * 0.44 * side, 0.36, cz, 0.08, 0.7, d * 0.8);
      }
      b.add("box", M, K.PALETTE.plum, cx, 0.24, cz - d * 0.34, w * 0.86, 0.14, 0.06);
      // 뒤쪽 흡음 파티션 + 상단 크림 레일 + 중앙 패브릭 보드
      const pz = cz - (d / 2 + 0.05);
      b.add("box", P, accent, cx, 0.96, pz, w * 0.96, 0.98, 0.07);
      b.add("box", M, K.PALETTE.cream, cx, 1.47, pz, w, 0.06, 0.11);
      b.add("box", P, K.PALETTE.cream, cx, 1.18, pz + 0.042, w * 0.82, 0.34, 0.02);
      // 일반 좌석 왼쪽 코너 아이스 음료컵 + 빨대
      if (!o.solo) {
        const dx = cx - w * 0.36;
        const dz = cz - d * 0.16;
        b.add("cyl", M, K.PALETTE.pink, dx, 0.845, dz, 0.1, 0.14, 0.1);
        b.add("cyl", M, K.PALETTE.white, dx + 0.01, 0.94, dz, 0.018, 0.1, 0.018, 0, 0, -0.18);
      }
    }

    // 2. 모니터 (게임 화면 위치: cx, 1.16, cz - 0.2*d / 두께 0.07 이하 유지)
    const mz = cz - d * 0.2;
    b.add("disc", M, K.PALETTE.plum, cx, 0.79, mz, 0.42, 0.03, 0.26);
    b.add("cyl6", M, K.PALETTE.plum, cx, 0.9, mz - 0.02, 0.09, 0.24, 0.09);
    b.add("box", M, K.PALETTE.plum, cx, 1.16, mz, 1.0, 0.62, 0.065);
    b.add("box", M, tier >= 2 ? tint : K.PALETTE.cream, cx, 0.865, mz + 0.004, 0.98, 0.035, 0.068);
    if (tier >= 3) {
      b.add("pill", G, tint, cx, 1.485, mz + 0.015, 0.045, 0.56, 0.045, 0, 0, Math.PI / 2);
    }

    // 3. 장패드 · 기계식 키보드 · 게이밍 마우스
    const kz = cz + d * 0.24;
    const padW = Math.min(1.26, w * 0.78);
    const padD = Math.min(0.4, d * 0.36);
    const kbW = Math.min(0.66, w * 0.42);
    b.add("box", P, "#4A4560", cx + 0.06, 0.785, kz, padW, 0.015, padD);
    b.add("box", M, tier >= 2 ? K.PALETTE.plum : K.PALETTE.cream, cx - 0.1, 0.805, kz, kbW, 0.032, 0.21);
    b.add("box", tier >= 3 ? G : P, tier >= 3 ? tint : K.PALETTE.white, cx - 0.1, 0.824, kz, kbW * 0.9, 0.018, 0.16);
    const mx = cx + padW * 0.5 - 0.14;
    b.add("pill", M, K.PALETTE.white, mx, 0.81, kz, 0.11, 0.14, 0.06, 0, Math.PI / 2, 0);
    b.add("ball", tier >= 2 ? G : M, tint, mx, 0.835, kz - 0.03, 0.035, 0.025, 0.035);

    // 4. PC 본체 (게임 LED 위치: cx + 0.32*w, 0.48, cz + 0.24 기준 정렬)
    const tx = cx + w * 0.32;
    const tz = cz - 0.05;
    b.add("box", M, tint, tx, 0.31, tz, 0.3, 0.6, 0.54);
    b.add("box", M, K.PALETTE.plum, tx, 0.615, tz, 0.24, 0.02, 0.44);
    b.add("box", M, K.PALETTE.ink, tx, 0.31, tz + 0.27, 0.24, 0.52, 0.02);
    b.add("box", GL, "#DFF3FB", tx - 0.155, 0.33, tz, 0.02, 0.46, 0.42);
    if (tier >= 2) {
      b.add("ring", G, tint, tx, 0.22, tz + 0.282, 0.15, 0.15, 0.12);
    }
    if (tier >= 3) {
      b.add("ring", G, K.PALETTE.butter, tx, 0.39, tz + 0.282, 0.15, 0.15, 0.12);
    }

    // 5. 헤드셋 (Lv.2 이상, 책상 옆판 거치)
    if (tier >= 2 && !o.round) {
      const hx = cx + w * 0.44 + 0.06;
      b.add("band", M, K.PALETTE.plum, hx, 0.5, cz, 0.28, 0.28, 0.18, Math.PI / 2, 0, 0);
      b.add("ball", P, tint, hx + 0.02, 0.41, cz, 0.11, 0.15, 0.15);
    }

    // 6. 1인 집중 부스 (양옆 칸막이 벽 + 밤에 켜지는 스탠드 조명)
    if (o.solo) {
      const len = d + 0.5 + 0.75;
      const mid = len / 2 - d / 2;
      for (let side = -1; side <= 1; side += 2) {
        const wx = cx + (w / 2 + 0.06) * side;
        b.add("box", P, accent, wx, 0.68, cz + mid, 0.09, 1.36, len);
        b.add("box", M, K.PALETTE.cream, wx, 1.38, cz + mid, 0.15, 0.06, len + 0.04);
      }
      const lx = cx - w * 0.34;
      const lz = cz - d * 0.16;
      b.add("cyl", M, K.PALETTE.cream, lx, 0.8, lz, 0.18, 0.04, 0.18);
      b.add("pill", M, K.PALETTE.cream, lx, 1.03, lz, 0.045, 0.46, 0.045);
      b.add("cone", o.night ? G : P, o.night ? "#FFE7B0" : K.PALETTE.butter, lx, 1.29, lz, 0.3, 0.18, 0.3);
    }

    // 7. 의자 밑 둥근 러그 + 게이밍 의자 (방석 윗면 y ≈ 0.55)
    b.add("disc", P, o.rug || K.PALETTE.cream, cx, 0.022, chz, Math.min(1.56, w * 0.85), 0.018, 1.5);
    if (M === "std") K.softShadow(b, cx, chz, 1.05, 1.05, 0.045);
    b.add("cyl5", M, K.PALETTE.plum, cx, 0.055, chz, 0.68, 0.06, 0.68);
    b.add("cyl", M, K.PALETTE.ink, cx, 0.24, chz, 0.09, 0.34, 0.09);
    b.add("box", M, K.PALETTE.plum, cx, 0.41, chz, 0.64, 0.06, 0.6);
    b.add("dome", P, tint, cx, 0.43, chz, 0.7, 0.12, 0.66);
    for (let side = -1; side <= 1; side += 2) {
      b.add("pill", M, K.PALETTE.plum, cx + side * 0.36, 0.58, chz + 0.04, 0.1, 0.42, 0.1, 0, Math.PI / 2, 0);
    }
    b.add("box", P, tint, cx, 0.86, chz + 0.28, 0.58, 0.78, 0.14, 0, 0.1, 0);
    b.add("box", P, K.PALETTE.cream, cx, 0.84, chz + 0.255, 0.3, 0.62, 0.12, 0, 0.1, 0);
    b.add("pill", P, K.PALETTE.white, cx, 1.15, chz + 0.27, 0.16, 0.42, 0.16, 0, 0.1, Math.PI / 2);
    if (tier >= 2) {
      for (let side = -1; side <= 1; side += 2) {
        b.add("pill", P, K.PALETTE.plum, cx + side * 0.29, 0.9, chz + 0.25, 0.12, 0.66, 0.14, 0, 0.1, 0);
      }
    }
  },
```
