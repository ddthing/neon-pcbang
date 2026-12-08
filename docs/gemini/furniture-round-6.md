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

## 이번 차수 대상 — 6차 「매점 먹자리」 (7종)

| id | 이름 | 바닥 칸 (가로×깊이) | 높이 | 게임 속 설명 |
|---|---|---|---|---|
| `snack_shelf` | 먹자리 라면 진열대 (3단, 2개 놓임) | 1.8×0.55 | 1.5 | 셀프 코너 컵라면·과자 진열대. 두 번째는 o.alt 색 |
| `snack_microwave` | 먹자리 전자레인지 (하부장 포함) | 1.66×0.86 | 1.56 | 셀프 코너 전자레인지 |
| `snack_water` | 먹자리 정수기 | 0.66×0.62 | 2 | 물통을 얹은 냉온 정수기 + 컵 |
| `snack_sign` | 오늘의 메뉴 입간판 | 1×1 | 1.1 | 먹자리 입구에 기대 세운 메뉴판. 판은 서쪽(-X) |
| `snack_return` | 쟁반 반납대 + 잔반 통 | 1×2.2 | 1.9 | 쟁반 꽂는 3단 랙(+Z 쪽)과 잔반 통(-Z 쪽). 판은 서쪽(-X) |
| `snack_bar` | 먹자리 벽 바 테이블 + 스툴 5 | 7.5×2 | 1.3 | 북쪽 벽에 붙은 긴 바. 스툴은 앞(+Z) |
| `snack_table` | 먹자리 높은 원형 테이블 + 스툴 2 | 2.5×1.25 | 1.15 | 가운데 러그 위 4세트 |

### 매점 먹자리 설비만 다른 점 — 꼭 읽기

- 카탈로그 가구가 아니라 1층 매점 옆 먹자리에 **늘 서 있는 고정 설비 7종**이다. 게임은 돌리지 않고 제자리로 옮겨서만 부른다 (진열대는 2번, 원형 테이블은 4번 부름). 함수 모양은 다른 가구와 같다: `snack_bar(b, cx, cz, w, d, M, P, K, season)`. `w`·`d`는 늘 표의 값.
- `snack_shelf`만 인자가 하나 더 있다: `snack_shelf(b, cx, cz, w, d, M, P, K, season, o)`. `o.alt`가 참이면 두 번째 진열대라 상품 색 조합을 다르게 한다.
- **방향**: +Z = 카메라 쪽(남쪽 외벽), -Z = 북쪽(커플존 벽), -X = 서쪽(매점 주방·손님이 들어오는 쪽).
- **배치**:
  - 북쪽 벽: 바 테이블.
  - 가운데 러그 위: 원형 테이블 4개.
  - 남쪽 외벽에 붙어 한 줄: 진열대 → 진열대 → 전자레인지 → 정수기 (셀프 코너, 앞 = +Z).
  - 서쪽 입구: 입간판.
  - 동쪽 벽: 반납대.
- **표의 가로×깊이 = 손님이 못 지나가는 충돌 상자**와 같다. 그 밖으로 나가면 손님이 설비를 뚫고 걷는다. 셀프 코너는 옆 설비와 0.2~0.4밖에 안 떨어져 있으니 특히 폭을 지킨다.
- **게임이 따로 그리는 것 (자리 비워 두기)**: 바 테이블 위에 펜던트 조명 3개(높이 2.6, z = cz + 0.1)와 가랜드 전구 줄(높이 2.1~2.35, z = cz - 0.1)이 걸린다 → 바 위 소품은 높이 1.9 이하.
- 스툴은 바·원형 테이블 함수 안에서 직접 그린다 (공용 도우미 없음). 바 스툴 5개는 `z = cz + 0.85`, 원형 테이블 스툴은 `x = cx ± 0.75` 자리를 지킨다.
- 각 설비 `b.add` **최대 45개** (바 테이블은 스툴 5개 포함). 계절(`season`)은 쓰지 않아도 된다.
- 결과는 `const MODELS = { snack_shelf(...) {...}, snack_microwave(...) {...}, snack_water(...) {...}, snack_sign(...) {...}, snack_return(...) {...}, snack_bar(...) {...}, snack_table(...) {...} }`.

### 지금 코드 (참고용 — 이걸 더 풍성하게 다시 만든다)

지금 코드는 게임 렌더러의 함수 하나다. `PALETTE` = `K.PALETTE`, `boxAt` = `K.boxAt`, `softShadow` = `K.softShadow`, `plant` = `K.plant`.

```js
  snack_shelf(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const alt = !!(o && o.alt);
    if (M === "std") K.softShadow(b, cx, cz, w, d + 0.14);
    // 3단 오픈 원목 진열대 프레임 (앞 = +Z)
    b.add("box", M, "#B88A65", cx, 0.04, cz, w - 0.04, 0.08, d - 0.04);
    b.add("box", M, "#D4AD8A", cx, 0.77, cz - d / 2 + 0.035, w - 0.06, 1.38, 0.05);
    for (let s = -1; s <= 1; s += 2) {
      b.add("box", M, K.PALETTE.woodWarm, cx + s * (w / 2 - 0.04), 0.77, cz, 0.07, 1.42, d - 0.02);
    }
    const shelfYs = [0.14, 0.56, 0.98, 1.44];
    for (let i = 0; i < 4; i++) {
      b.add("box", M, K.PALETTE.cream, cx, shelfYs[i], cz + 0.01, w - 0.12, 0.045, d - 0.08);
    }
    // 상단 파스텔 헤더 + 선반 앞 가격표 띠 3줄
    b.add("box", M, alt ? K.PALETTE.mint : K.PALETTE.pink, cx, 1.5, cz + d / 2 - 0.06, w - 0.08, 0.09, 0.06);
    for (let r = 0; r < 3; r++) {
      b.add("box", M, alt ? K.PALETTE.sky : K.PALETTE.butter, cx, shelfYs[r] - 0.005, cz + d / 2 - 0.035, w - 0.18, 0.03, 0.02);
    }
    // 3단 진열 상품 (1단 과자 상자 · 2단 뚜껑 컵라면 · 3단 스낵 통 + 지붕 여분 팩)
    const cols = alt
      ? [K.PALETTE.mint, K.PALETTE.sky, K.PALETTE.peach, K.PALETTE.lavender, K.PALETTE.butter]
      : ["#F4A7B9", K.PALETTE.butter, K.PALETTE.peach, "#E8929E", K.PALETTE.mint];
    for (let i = 0; i < 5; i++) {
      const ix = cx - w / 2 + 0.24 + (i * (w - 0.48)) / 4;
      b.add("box", P, cols[i % 5], ix, 0.29, cz + 0.05, 0.22, 0.25, 0.24);
      b.add("cyl", P, cols[(i + 1) % 5], ix, 0.69, cz + 0.06, 0.21, 0.21, 0.21);
      b.add("disc", M, K.PALETTE.white, ix, 0.805, cz + 0.06, 0.22, 0.022, 0.22);
      b.add("cyl", P, cols[(i + 2) % 5], ix, 1.13, cz + 0.05, 0.19, 0.26, 0.19);
    }
    for (let i = 0; i < 3; i++) {
      b.add("box", P, cols[(i + 3) % 5], cx - 0.46 + i * 0.46, 1.54, cz - 0.04, 0.28, 0.15, 0.22, (i - 1) * 0.12);
    }
  },

  snack_microwave(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz, 1.66, 0.9);
    // 하부장 캐비닛 (문 2개 + 손잡이 + 크림 상판)
    b.add("box", M, K.PALETTE.plum, cx, 0.04, cz, 1.54, 0.08, 0.74);
    b.add("box", M, K.PALETTE.woodWarm, cx, 0.49, cz, 1.6, 0.82, 0.8);
    for (let s = -1; s <= 1; s += 2) {
      b.add("box", M, K.PALETTE.cream, cx + s * 0.38, 0.49, cz + 0.405, 0.68, 0.66, 0.02);
      b.add("pill", M, K.PALETTE.woodDeep, cx + s * 0.12, 0.56, cz + 0.425, 0.03, 0.18, 0.03);
    }
    b.add("box", M, K.PALETTE.cream, cx, 0.93, cz, 1.66, 0.06, 0.86);
    // 전자레인지 본체 (4발 · 크림 바디 · 상단 통풍구 3줄)
    const mx = cx - 0.16;
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        b.add("cyl", M, K.PALETTE.plum, mx + sx * 0.44, 0.975, cz + sz * 0.24, 0.07, 0.03, 0.07);
      }
    }
    b.add("box", M, K.PALETTE.white, mx, 1.25, cz, 1.06, 0.54, 0.64);
    for (let i = -1; i <= 1; i++) {
      b.add("box", M, "#D8D2DC", mx - 0.12, 1.525, cz + i * 0.1, 0.54, 0.015, 0.04);
    }
    // 오목한 조리실 창 (따뜻한 조명 · 회전 접시/그릇 · 투명 유리 · 세로 손잡이)
    b.add("box", M, K.PALETTE.ink, mx - 0.14, 1.25, cz + 0.32, 0.66, 0.44, 0.03);
    b.add("box", G, "#FFE1A0", mx - 0.14, 1.25, cz + 0.335, 0.54, 0.34, 0.02);
    b.add("disc", M, K.PALETTE.white, mx - 0.14, 1.13, cz + 0.345, 0.34, 0.02, 0.12);
    b.add("cyl", P, "#F4A7B9", mx - 0.14, 1.19, cz + 0.345, 0.2, 0.1, 0.1);
    b.add("box", GL, "#DFF3FB", mx - 0.14, 1.25, cz + 0.355, 0.56, 0.36, 0.02);
    b.add("pill", M, "#C8D0DC", mx + 0.15, 1.25, cz + 0.375, 0.045, 0.34, 0.045);
    // 우측 조작부 (녹색 타이머 액정 · 회전 다이얼 · 버튼 2개)
    b.add("box", M, "#DDE3EA", mx + 0.36, 1.25, cz + 0.325, 0.24, 0.44, 0.03);
    b.add("box", G, "#9EE6B8", mx + 0.36, 1.39, cz + 0.342, 0.18, 0.08, 0.018);
    b.add("cyl", M, K.PALETTE.plum, mx + 0.36, 1.23, cz + 0.35, 0.11, 0.05, 0.11, 0, Math.PI / 2, 0);
    b.add("disc", M, K.PALETTE.white, mx + 0.36, 1.23, cz + 0.378, 0.075, 0.012, 0.075, 0, Math.PI / 2, 0);
    b.add("box", M, "#F4A7B9", mx + 0.31, 1.1, cz + 0.342, 0.08, 0.06, 0.02);
    b.add("box", M, K.PALETTE.mint, mx + 0.41, 1.1, cz + 0.342, 0.08, 0.06, 0.02);
    // 옆쪽 소품 (민트 티슈통 · 소스병 · 전자레인지 위 주방장갑)
    b.add("box", M, K.PALETTE.mint, cx + 0.58, 1.03, cz + 0.08, 0.28, 0.14, 0.32);
    b.add("dome", P, K.PALETTE.white, cx + 0.58, 1.1, cz + 0.08, 0.14, 0.08, 0.1);
    b.add("cyl", M, "#F28B9B", cx + 0.58, 1.06, cz - 0.24, 0.11, 0.2, 0.11);
    b.add("cone", M, "#F28B9B", cx + 0.58, 1.19, cz - 0.24, 0.07, 0.08, 0.07);
    b.add("box", P, K.PALETTE.pink, mx - 0.22, 1.54, cz - 0.04, 0.26, 0.04, 0.32, 0.15);
  },

  snack_water(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.7, 0.66);
    // 냉온 정수기 본체 (폭 0.50 + 우측 컵디스펜서 포함 0.66 이내 유지)
    const wx = cx - 0.05;
    b.add("box", M, K.PALETTE.plum, wx, 0.04, cz, 0.48, 0.08, 0.5);
    b.add("box", M, K.PALETTE.white, wx, 0.4, cz, 0.5, 0.64, 0.52);
    b.add("box", M, K.PALETTE.cream, wx, 0.38, cz + 0.265, 0.38, 0.48, 0.02);
    b.add("pill", M, "#C8D0DC", wx, 0.54, cz + 0.285, 0.025, 0.18, 0.025, 0, 0, Math.PI / 2);
    // 오목한 취수구 공간 + 물받이 그릴 + 온수(분홍)/냉수(하늘) 레버 + 종이컵
    b.add("box", M, "#D6E4F0", wx, 0.9, cz - 0.08, 0.48, 0.36, 0.32);
    b.add("box", M, K.PALETTE.white, wx - 0.21, 0.9, cz + 0.16, 0.08, 0.36, 0.2);
    b.add("box", M, K.PALETTE.white, wx + 0.21, 0.9, cz + 0.16, 0.08, 0.36, 0.2);
    b.add("box", M, "#B8C4D0", wx, 0.72, cz + 0.17, 0.42, 0.04, 0.2);
    b.add("box", M, K.PALETTE.plum, wx, 0.745, cz + 0.17, 0.34, 0.015, 0.14);
    b.add("cyl", M, "#F28B9B", wx - 0.1, 1.02, cz + 0.14, 0.06, 0.09, 0.06);
    b.add("box", M, "#F28B9B", wx - 0.1, 0.99, cz + 0.19, 0.05, 0.08, 0.02);
    b.add("cyl", M, "#6FA8DC", wx + 0.1, 1.02, cz + 0.14, 0.06, 0.09, 0.06);
    b.add("box", M, "#6FA8DC", wx + 0.1, 0.99, cz + 0.19, 0.05, 0.08, 0.02);
    b.add("cyl", P, K.PALETTE.white, wx + 0.1, 0.81, cz + 0.18, 0.1, 0.12, 0.1);
    b.add("disc", M, "#A8DFF8", wx + 0.1, 0.865, cz + 0.18, 0.08, 0.012, 0.08);
    // 상단 캡 + 냉온 LED + 생수통 받침 칼라
    b.add("box", M, K.PALETTE.white, wx, 1.16, cz, 0.5, 0.16, 0.54);
    b.add("ball", G, "#F28B9B", wx - 0.1, 1.16, cz + 0.275, 0.04, 0.04, 0.03);
    b.add("ball", G, "#8FD8FF", wx + 0.1, 1.16, cz + 0.275, 0.04, 0.04, 0.03);
    b.add("cyl", M, K.PALETTE.sky, wx, 1.27, cz, 0.28, 0.08, 0.28);
    // 투명 파란 생수통 (어깨 경사 · 리브 2줄 · 내부 수위 · 공기방울 · 둥근 바닥)
    b.add("cone", GL, "#7EC8F0", wx, 1.37, cz, 0.46, 0.16, 0.46, 0, Math.PI, 0);
    b.add("cyl", GL, "#7EC8F0", wx, 1.69, cz, 0.46, 0.5, 0.46);
    b.add("ring", GL, "#AEE2FA", wx, 1.56, cz, 0.47, 0.47, 0.16, 0, Math.PI / 2, 0);
    b.add("ring", GL, "#AEE2FA", wx, 1.79, cz, 0.47, 0.47, 0.16, 0, Math.PI / 2, 0);
    b.add("cyl", M, "#94D5F6", wx, 1.62, cz, 0.38, 0.36, 0.38);
    b.add("ball", G, "#E8F8FF", wx + 0.06, 1.72, cz + 0.08, 0.07, 0.07, 0.07);
    b.add("dome", GL, "#7EC8F0", wx, 1.93, cz, 0.46, 0.09, 0.46);
    // 우측 벽걸이 종이컵 디스펜서 튜브
    b.add("cyl", GL, "#DFF3FB", cx + 0.26, 0.96, cz, 0.11, 0.38, 0.11);
    b.add("cyl", P, K.PALETTE.white, cx + 0.26, 0.94, cz, 0.08, 0.28, 0.08);
    b.add("disc", M, K.PALETTE.mint, cx + 0.26, 1.155, cz, 0.12, 0.03, 0.12);
  },

  snack_sign(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.86, 0.86);
    // 서쪽(-X)을 향한 원목 A형 입간판 이젤
    b.add("box", M, K.PALETTE.woodWarm, cx - 0.14, 0.54, cz, 0.07, 1.06, 0.74, 0, 0, -0.18);
    b.add("box", M, K.PALETTE.woodDeep, cx + 0.16, 0.53, cz, 0.06, 1.04, 0.7, 0, 0, 0.18);
    b.add("pill", M, K.PALETTE.plum, cx, 0.24, cz - 0.32, 0.03, 0.36, 0.03, 0, 0, Math.PI / 2);
    b.add("pill", M, K.PALETTE.plum, cx, 0.24, cz + 0.32, 0.03, 0.36, 0.03, 0, 0, Math.PI / 2);
    b.add("pill", M, K.PALETTE.woodDeep, cx + 0.01, 1.05, cz, 0.1, 0.78, 0.1, 0, Math.PI / 2, 0);
    // 서쪽(-X) 칠판 면 + 별 아이콘 + 3줄 파스텔 메뉴 + 분필 받침대
    b.add("box", M, K.PALETTE.plum, cx - 0.18, 0.58, cz, 0.03, 0.84, 0.62, 0, 0, -0.18);
    b.add("star", G, "#FFE58F", cx - 0.25, 0.85, cz, 0.15, 0.15, 0.025, -Math.PI / 2, 0, 0);
    const cols = [K.PALETTE.pink, K.PALETTE.butter, K.PALETTE.mint];
    for (let i = 0; i < 3; i++) {
      const ly = 0.68 - i * 0.16;
      const lx = cx - 0.225 + i * 0.028;
      b.add("box", M, cols[i], lx, ly, cz + 0.05, 0.015, 0.075, 0.36, 0, 0, -0.18);
      b.add("ball", M, K.PALETTE.cream, lx, ly, cz - 0.2, 0.035, 0.055, 0.055);
    }
    b.add("box", M, K.PALETTE.woodDeep, cx - 0.14, 0.17, cz, 0.09, 0.04, 0.56, 0, 0, -0.18);
    b.add("pill", P, K.PALETTE.white, cx - 0.16, 0.2, cz - 0.1, 0.025, 0.1, 0.025, 0, Math.PI / 2, 0);
    b.add("pill", P, K.PALETTE.pink, cx - 0.16, 0.2, cz + 0.08, 0.025, 0.09, 0.025, 0.2, Math.PI / 2, 0);
    // 상단 리프 장식 + 옆쪽 미니 화분
    b.add("bush", P, K.PALETTE.leaf, cx + 0.01, 1.09, cz - 0.28, 0.18, 0.13, 0.18);
    b.add("ball", P, K.PALETTE.pink, cx - 0.05, 1.11, cz - 0.22, 0.08, 0.08, 0.08);
    b.add("cyl", M, K.PALETTE.pink, cx + 0.28, 0.1, cz + 0.3, 0.2, 0.2, 0.2);
    b.add("bush", P, K.PALETTE.leaf, cx + 0.28, 0.25, cz + 0.3, 0.26, 0.2, 0.26);
  },

  snack_return(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.96, 2.12);
    // +Z 쪽 3단 원목 쟁반 반납 랙
    const rz = cz + 0.44;
    b.add("box", M, "#B88A65", cx, 0.04, rz, 0.86, 0.08, 1.16);
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        b.add("cyl", M, K.PALETTE.woodWarm, cx + sx * 0.38, 0.8, rz + sz * 0.52, 0.07, 1.52, 0.07);
      }
    }
    b.add("box", M, "#D4AD8A", cx + 0.39, 0.8, rz, 0.05, 1.44, 1.1);
    const trayCols = [K.PALETTE.mint, K.PALETTE.pink, K.PALETTE.butter];
    for (let i = 0; i < 3; i++) {
      const sy = 0.22 + i * 0.46;
      b.add("box", M, K.PALETTE.cream, cx, sy, rz, 0.82, 0.045, 1.1);
      b.add("box", P, trayCols[i], cx - 0.02, sy + 0.05, rz, 0.64, 0.035, 0.88);
      b.add("box", P, trayCols[(i + 1) % 3], cx - 0.02, sy + 0.095, rz, 0.62, 0.035, 0.86);
    }
    b.add("cyl", M, K.PALETTE.cream, cx - 0.06, 0.8, rz - 0.18, 0.24, 0.14, 0.24);
    b.add("cyl", M, K.PALETTE.cream, cx - 0.04, 1.26, rz + 0.18, 0.22, 0.14, 0.22);
    b.add("box", M, K.PALETTE.woodWarm, cx, 1.56, rz, 0.88, 0.06, 1.18);
    // 상단 서쪽(-X) 반납 안내 간판
    b.add("box", M, K.PALETTE.plum, cx, 1.75, rz, 0.08, 0.32, 0.96);
    b.add("box", G, "#FFE6A8", cx - 0.045, 1.75, rz, 0.02, 0.22, 0.84);
    b.add("box", M, K.PALETTE.plum, cx - 0.06, 1.79, rz, 0.015, 0.05, 0.5);
    b.add("box", M, K.PALETTE.plum, cx - 0.06, 1.7, rz - 0.08, 0.015, 0.04, 0.34);
    // -Z 쪽 분리수거·잔반 처리대 (랙에 가리지 않게 키를 키우고 상단 투입구·후드 강조)
    const bz = cz - 0.62;
    b.add("box", M, K.PALETTE.plum, cx, 0.04, bz, 0.78, 0.08, 0.74);
    b.add("box", M, "#9ED4B1", cx, 0.45, bz, 0.82, 0.76, 0.78);
    b.add("box", M, K.PALETTE.plum, cx - 0.415, 0.6, bz, 0.04, 0.28, 0.5);
    b.add("box", M, K.PALETTE.pink, cx - 0.415, 0.36, bz, 0.03, 0.08, 0.56);
    b.add("box", M, K.PALETTE.cream, cx, 0.86, bz, 0.86, 0.06, 0.82);
    b.add("disc", M, K.PALETTE.plum, cx - 0.04, 0.895, bz - 0.14, 0.38, 0.03, 0.38);
    b.add("ring", M, "#6FBF97", cx - 0.04, 0.91, bz - 0.14, 0.4, 0.4, 0.18, 0, Math.PI / 2, 0);
    b.add("cyl", M, K.PALETTE.butter, cx - 0.04, 0.98, bz + 0.2, 0.2, 0.18, 0.2);
    b.add("box", M, "#6FBF97", cx + 0.36, 1.06, bz, 0.12, 0.34, 0.78);
    b.add("disc", M, K.PALETTE.butter, cx + 0.295, 1.1, bz - 0.16, 0.14, 0.02, 0.14, 0, 0, Math.PI / 2);
    b.add("disc", M, K.PALETTE.pink, cx + 0.295, 1.1, bz + 0.16, 0.14, 0.02, 0.14, 0, 0, Math.PI / 2);
  },

  snack_bar(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz - 0.1, w + 0.2, 1.2);
    // 북쪽 벽 긴 바 테이블 (앞 +Z, 소품 높이 1.9 이하 유지)
    b.add("box", M, K.PALETTE.plum, cx, 0.05, cz - 0.18, w - 0.14, 0.1, 0.52);
    b.add("box", M, K.PALETTE.peach, cx, 0.53, cz - 0.18, w - 0.04, 0.86, 0.56);
    for (let i = -1; i <= 1; i++) {
      b.add("box", M, K.PALETTE.cream, cx + i * 2.3, 0.54, cz + 0.105, 1.9, 0.62, 0.02);
    }
    b.add("pill", M, "#E6BE68", cx, 0.2, cz + 0.16, 0.045, w - 0.24, 0.045, 0, 0, Math.PI / 2);
    b.add("box", M, K.PALETTE.woodWarm, cx, 1.02, cz - 0.06, w, 0.09, 0.82);
    b.add("box", M, K.PALETTE.woodDeep, cx, 1.09, cz - 0.44, w, 0.08, 0.06);
    b.add("pill", G, "#FFF2C2", cx, 0.96, cz + 0.16, 0.035, w - 0.4, 0.035, 0, 0, Math.PI / 2);
    // 앞쪽(+Z 0.85) 바 스툴 5개
    const stoolCols = [K.PALETTE.pink, K.PALETTE.mint, K.PALETTE.butter, K.PALETTE.lavender, K.PALETTE.pink];
    const sz = cz + 0.85;
    for (let i = 0; i < 5; i++) {
      const sx = cx - w / 2 + 0.875 + (i * (w - 1.75)) / 4;
      if (M === "std") K.softShadow(b, sx, sz, 0.48, 0.48, 0.02);
      b.add("disc", M, "#B58A68", sx, 0.02, sz, 0.36, 0.04, 0.36);
      b.add("cyl", M, "#B58A68", sx, 0.32, sz, 0.065, 0.6, 0.065);
      b.add("ring", M, "#E6BE68", sx, 0.22, sz, 0.32, 0.32, 0.16, 0, Math.PI / 2, 0);
      b.add("dome", P, stoolCols[i], sx, 0.61, sz, 0.42, 0.13, 0.42);
    }
    // 바 상판 먹거리 소품 (라면 · 아이스 음료 · 중앙 냅킨/화병 · 토스트 접시)
    const s0 = cx - w / 2 + 0.875;
    const step = (w - 1.75) / 4;
    b.add("cyl", P, K.PALETTE.cream, s0, 1.15, cz + 0.04, 0.32, 0.16, 0.32);
    b.add("disc", M, "#FFB866", s0, 1.235, cz + 0.04, 0.26, 0.02, 0.26);
    b.add("pill", M, K.PALETTE.woodDeep, s0, 1.255, cz + 0.14, 0.02, 0.32, 0.02, 0.2, 0, Math.PI / 2);
    b.add("cyl", GL, "#BFE6F5", s0 + step, 1.18, cz + 0.04, 0.16, 0.24, 0.16);
    b.add("cyl", M, K.PALETTE.pink, s0 + step + 0.02, 1.33, cz + 0.04, 0.018, 0.12, 0.018, 0, 0, -0.2);
    b.add("box", M, K.PALETTE.woodDeep, cx - 0.14, 1.14, cz - 0.14, 0.28, 0.16, 0.22);
    b.add("box", P, K.PALETTE.white, cx - 0.14, 1.22, cz - 0.14, 0.2, 0.12, 0.12);
    b.add("cyl", M, K.PALETTE.pink, cx + 0.2, 1.15, cz - 0.16, 0.14, 0.18, 0.14);
    b.add("bush", P, K.PALETTE.leaf, cx + 0.2, 1.28, cz - 0.16, 0.22, 0.16, 0.22);
    b.add("disc", M, K.PALETTE.white, s0 + step * 3, 1.08, cz + 0.04, 0.38, 0.03, 0.38);
    b.add("box", P, K.PALETTE.butter, s0 + step * 3, 1.125, cz + 0.04, 0.22, 0.06, 0.22, 0.3);
    b.add("cyl", P, K.PALETTE.pink, s0 + step * 4 - 0.12, 1.15, cz + 0.04, 0.3, 0.16, 0.3);
    b.add("disc", M, "#FFE099", s0 + step * 4 - 0.12, 1.235, cz + 0.04, 0.24, 0.02, 0.24);
    b.add("cyl", GL, "#BFE6F5", s0 + step * 4 + 0.18, 1.18, cz + 0.06, 0.15, 0.22, 0.15);
  },

  snack_table(b, cx, cz, w, d, M, P, K, season) {
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz, 1.15, 1.15, 0.02);
    // 높은 원형 비스트로 테이블 (2단 원목 받침 · 브라스 발판 링 · 원목 테두리 크림 상판)
    b.add("disc", M, "#A97E5D", cx, 0.025, cz, 0.62, 0.05, 0.62);
    b.add("disc", M, "#E6BE68", cx, 0.065, cz, 0.26, 0.04, 0.26);
    b.add("cyl", M, K.PALETTE.woodDeep, cx, 0.49, cz, 0.13, 0.84, 0.13);
    b.add("ring", M, "#E6BE68", cx, 0.22, cz, 0.48, 0.48, 0.18, 0, Math.PI / 2, 0);
    b.add("disc", M, "#B58A68", cx, 0.89, cz, 0.56, 0.04, 0.56);
    b.add("disc", M, K.PALETTE.woodWarm, cx, 0.93, cz, 1.08, 0.06, 1.08);
    b.add("disc", P, K.PALETTE.cream, cx, 0.955, cz, 0.98, 0.04, 0.98);
    // 상판 소품 (중앙 냅킨/미니 화병 · 좌측 음료컵 · 우측 디저트 접시)
    b.add("box", M, K.PALETTE.woodDeep, cx - 0.08, 1.03, cz - 0.12, 0.22, 0.12, 0.16);
    b.add("box", P, K.PALETTE.white, cx - 0.08, 1.09, cz - 0.12, 0.16, 0.08, 0.09);
    b.add("cyl", M, K.PALETTE.pink, cx + 0.14, 1.04, cz - 0.14, 0.11, 0.14, 0.11);
    b.add("bush", P, K.PALETTE.leaf, cx + 0.14, 1.14, cz - 0.14, 0.16, 0.12, 0.16);
    b.add("cyl", GL, "#BFE6F5", cx - 0.22, 1.07, cz + 0.14, 0.15, 0.2, 0.15);
    b.add("cyl", P, K.PALETTE.mint, cx - 0.22, 1.05, cz + 0.14, 0.11, 0.14, 0.11);
    b.add("cyl", M, K.PALETTE.pink, cx - 0.2, 1.19, cz + 0.14, 0.016, 0.1, 0.016, 0, 0, -0.2);
    b.add("disc", M, K.PALETTE.white, cx + 0.2, 0.985, cz + 0.14, 0.3, 0.025, 0.3);
    b.add("dome", P, K.PALETTE.peach, cx + 0.2, 0.998, cz + 0.14, 0.2, 0.11, 0.2);
    // 좌우 원형 스툴 2개 (x = cx ± 0.75 유지)
    const seats = [[-0.75, K.PALETTE.butter], [0.75, K.PALETTE.lavender]];
    for (let i = 0; i < 2; i++) {
      const sx = cx + seats[i][0];
      const col = seats[i][1];
      if (M === "std") K.softShadow(b, sx, cz, 0.5, 0.5, 0.02);
      b.add("disc", M, "#B58A68", sx, 0.02, cz, 0.38, 0.04, 0.38);
      b.add("cyl", M, K.PALETTE.woodDeep, sx, 0.32, cz, 0.07, 0.6, 0.07);
      b.add("ring", M, "#E6BE68", sx, 0.2, cz, 0.34, 0.34, 0.16, 0, Math.PI / 2, 0);
      b.add("cyl", P, col, sx, 0.64, cz, 0.42, 0.1, 0.42);
      b.add("ring", P, K.PALETTE.white, sx, 0.64, cz, 0.43, 0.43, 0.18, 0, Math.PI / 2, 0);
      b.add("dome", P, col, sx, 0.68, cz, 0.4, 0.07, 0.4);
    }
  },
```
