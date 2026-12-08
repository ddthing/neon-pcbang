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

## 이번 차수 대상 — 7차 「공사 중 소품·3층 라운지」 (5종)

| id | 이름 | 바닥 칸 (가로×깊이) | 높이 | 게임 속 설명 |
|---|---|---|---|---|
| `build_crate` | 공사 터 나무 상자 | 0.66×0.66 (크기 배율 0.8~1로 옴) | 0.62 | 잠긴 구역·2층 공사 터에 2개씩 놓임 |
| `build_cone` | 라바콘 | 0.42×0.42 | 0.67 | 잠긴 구역 모서리에 놓임 |
| `build_fence` | 공사 울타리 한 칸 | 가로 w(1.2~1.8)×0.14 | 0.9 | 잠긴 구역 둘레에 여러 칸을 이어 둘러침 |
| `lounge_sofa` | 3층 대기 라운지 소파 | 2.6×0.9 | 0.9 | 커피 테이블을 사이에 두고 마주 보는 소파 2개 (라벤더·분홍) |
| `lounge_table` | 3층 라운지 커피 테이블 + 러그 | 러그 2.4×1.7 | 0.6 | 소파 사이 낮은 원형 테이블 |

### 이번 차수만 다른 점 — 꼭 읽기

- 카탈로그 가구가 아니라 게임이 **늘 깔아 두는 소품 5종**이다.
  - 공사 소품(상자·라바콘·울타리)은 처음 시작하면 잠긴 구역마다 보인다. 게임에서 가장 먼저 눈에 띄는 소품이다.
  - 라운지 소파·테이블은 3층 계단 옆 대기 라운지에 놓인다.
- 함수 모양은 다른 가구와 같다: `build_crate(b, cx, cz, w, d, M, P, K, season)`. 게임이 방향을 돌리고 자리를 옮겨 부르니 **앞 = +Z**로만 그린다.
- **크기가 바뀌어 오는 것 — 숫자를 고정하지 말고 w 비율로 그린다**:
  - `build_crate`: `w = d = 0.66 × 배율`(배율 0.8~1). 높이도 같은 배율로 줄인다.
  - `build_fence`: 울타리 **한 칸**이다. 가로 `w`(1.2~1.8)가 X 방향으로 뻗고, 게임이 여러 칸을 이어 붙여 구역 둘레를 두른다.
    - 칸 **왼쪽 끝(-X)에 기둥** 하나를 세운다. `o.end`가 참이면 마지막 칸이라 오른쪽 끝(+X)에도 기둥을 세운다.
    - `o.i` = 몇 번째 칸인지. 홀짝으로 줄무늬 색을 번갈아 써도 된다.
    - 시그니처는 `build_fence(b, cx, cz, w, d, M, P, K, season, o)`. 이웃 칸과 이어지니 가로대는 `cx ± w/2`까지 꽉 채운다. 두께(Z)는 0.3 이하.
  - `lounge_sofa(b, cx, cz, w, d, M, P, K, season, o)`: `o.hex` = 천 색(라벤더 또는 분홍). 등받이는 뒤(-Z), 앉는 쪽은 앞(+Z, 테이블 쪽). 하나는 게임이 180° 돌려 마주 보게 놓는다.
- 각 설비 `b.add` 최대: 상자·라바콘 **12개**, 울타리 한 칸 **10개**, 소파·테이블 **45개**. 상자·라바콘·울타리는 한 화면에 수십 개가 깔린다. 그래서 부품 수를 적게 하고 모양으로 승부한다.
- 결과는 `const MODELS = { build_crate(...) {...}, build_cone(...) {...}, build_fence(...) {...}, lounge_sofa(...) {...}, lounge_table(...) {...} }`.

### 지금 코드 (참고용 — 이걸 더 풍성하게 다시 만든다)

지금 코드는 게임 렌더러의 함수 하나다. `PALETTE` = `K.PALETTE`, `boxAt` = `K.boxAt`, `softShadow` = `K.softShadow`, `plant` = `K.plant`.

```js
  build_crate(b, cx, cz, w, d, M, P, K, season) {
    const s = w / 0.66;
    const ry = 0.2;
    if (M === "std") K.softShadow(b, cx, cz, 0.78 * s, 0.78 * s);
    // 단차가 있는 원목 화물 상자 (몸통 · 상하 프레임 · 허리 띠 · 대각선 보강대)
    b.add("box", M, "#D6B08C", cx, 0.3 * s, cz, 0.54 * s, 0.54 * s, 0.54 * s, ry);
    b.add("box", M, "#B58A68", cx, 0.06 * s, cz, 0.62 * s, 0.1 * s, 0.62 * s, ry);
    b.add("box", M, "#B58A68", cx, 0.54 * s, cz, 0.62 * s, 0.1 * s, 0.62 * s, ry);
    b.add("box", M, K.PALETTE.woodDeep, cx, 0.3 * s, cz, 0.6 * s, 0.07 * s, 0.6 * s, ry);
    b.add("box", M, "#C89F7B", cx, 0.3 * s, cz, 0.58 * s, 0.07 * s, 0.57 * s, ry, 0, 0.75);
    // 윗판 뚜껑 · 가로 덧댐목 · 송장 스티커 · 노란 테이프 롤
    b.add("box", M, K.PALETTE.woodWarm, cx, 0.6 * s, cz, 0.56 * s, 0.04 * s, 0.56 * s, ry);
    b.add("box", M, "#B58A68", cx, 0.625 * s, cz, 0.58 * s, 0.03 * s, 0.1 * s, ry);
    b.add("box", P, K.PALETTE.cream, cx, 0.622 * s, cz, 0.22 * s, 0.015 * s, 0.26 * s, ry + 0.15);
    b.add("ring", M, K.PALETTE.butter, cx + 0.12 * s, 0.648 * s, cz + 0.1 * s, 0.18 * s, 0.18 * s, 0.24 * s, 0, Math.PI / 2, 0);
    b.add("cyl", M, "#B58A68", cx + 0.12 * s, 0.648 * s, cz + 0.1 * s, 0.09 * s, 0.045 * s, 0.09 * s);
  },

  build_cone(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.54, 0.54);
    // 2단 중량 받침 + 코랄 콘 + 2줄 반사 띠 + 상단 미니 경광등
    b.add("box", M, K.PALETTE.plum, cx, 0.03, cz, 0.42, 0.06, 0.42);
    b.add("box", M, "#E89268", cx, 0.075, cz, 0.36, 0.035, 0.36);
    b.add("ring", M, "#E0865C", cx, 0.1, cz, 0.31, 0.31, 0.18, 0, Math.PI / 2, 0);
    b.add("cone", P, "#F2A97E", cx, 0.38, cz, 0.3, 0.58, 0.3);
    b.add("cyl", M, K.PALETTE.white, cx, 0.28, cz, 0.24, 0.08, 0.24);
    b.add("cyl", M, K.PALETTE.white, cx, 0.44, cz, 0.17, 0.07, 0.17);
    b.add("ring", M, "#E89268", cx, 0.63, cz, 0.09, 0.09, 0.16, 0, Math.PI / 2, 0);
    b.add("dome", G, "#FFE58F", cx, 0.64, cz, 0.09, 0.06, 0.09);
  },

  build_fence(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const even = (o.i || 0) % 2 === 0;
    const posts = o.end ? [-1, 1] : [-1];
    // 기둥 (왼쪽 끝 -X, 마지막 칸 o.end면 오른쪽 끝 +X 추가 — 최대 10개)
    for (let i = 0; i < posts.length; i++) {
      const px = cx + (posts[i] * w) / 2;
      b.add("box", M, K.PALETTE.plum, px, 0.04, cz, 0.18, 0.08, 0.28);
      b.add("cyl6", M, K.PALETTE.white, px, 0.46, cz, 0.14, 0.82, 0.14);
      b.add("dome", M, even ? K.PALETTE.butter : K.PALETTE.peach, px, 0.87, cz, 0.15, 0.06, 0.15);
    }
    // 이웃 칸과 빈틈없이 이어지는 가로대 (상단 줄무늬 판 · 하단 판 · 상단 안전 봉)
    b.add("box", M, even ? K.PALETTE.butter : K.PALETTE.cream, cx, 0.66, cz, w, 0.2, 0.07);
    b.add("box", M, even ? K.PALETTE.cream : K.PALETTE.butter, cx, 0.66, cz, w * 0.46, 0.205, 0.082);
    b.add("box", M, even ? K.PALETTE.cream : K.PALETTE.butter, cx, 0.34, cz, w, 0.16, 0.07);
    b.add("pill", M, K.PALETTE.plum, cx, 0.84, cz, 0.045, w, 0.045, 0, 0, Math.PI / 2);
  },

  lounge_sofa(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const hex = o.hex || K.PALETTE.lavender;
    if (M === "std") K.softShadow(b, cx, cz, w + 0.35, 1.25);
    // 월넛 다리 4개 + 골드 캡 + 하부 원목 프레임
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        const lx = cx + sx * (w / 2 - 0.18);
        const lz = cz + sz * 0.32;
        b.add("cyl", M, "#8C624A", lx, 0.06, lz, 0.09, 0.11, 0.09);
        b.add("cyl", M, "#E6BE68", lx, 0.02, lz, 0.095, 0.04, 0.095);
      }
    }
    b.add("box", M, K.PALETTE.woodDeep, cx, 0.13, cz, w - 0.06, 0.07, 0.82);
    // 본체 + 둥근 등받이 + 양쪽 말린 팔걸이
    b.add("box", P, hex, cx, 0.27, cz, w - 0.04, 0.22, 0.84);
    b.add("box", P, hex, cx, 0.58, cz - 0.32, w - 0.08, 0.5, 0.22);
    b.add("pill", P, hex, cx, 0.84, cz - 0.32, 0.24, w - 0.08, 0.24, 0, 0, Math.PI / 2);
    for (let s = -1; s <= 1; s += 2) {
      const ax = cx + s * (w / 2 - 0.11);
      b.add("box", P, hex, ax, 0.44, cz + 0.02, 0.2, 0.26, 0.78);
      b.add("pill", P, hex, ax, 0.58, cz + 0.02, 0.28, 0.78, 0.28, 0, Math.PI / 2, 0);
      b.add("pill", P, K.PALETTE.cream, ax, 0.58, cz + 0.4, 0.08, 0.16, 0.08, 0, 0, Math.PI / 2);
    }
    // 3인 크림 방석 + 단추 달린 등쿠션
    const cw = (w - 0.42) / 3;
    for (let i = -1; i <= 1; i++) {
      const qx = cx + i * cw;
      b.add("box", P, K.PALETTE.cream, qx, 0.43, cz + 0.07, cw - 0.04, 0.12, 0.64);
      b.add("dome", P, K.PALETTE.white, qx, 0.48, cz + 0.07, cw - 0.08, 0.06, 0.6);
      b.add("dome", P, K.PALETTE.white, qx, 0.58, cz - 0.12, cw - 0.08, 0.28, 0.24, 0, 0.32, 0);
      b.add("ball", P, K.PALETTE.butter, qx, 0.66, cz - 0.08, 0.06, 0.06, 0.04);
    }
    // 왼쪽 팔걸이 니트 담요 + 포인트 쿠션 3종 (민트 · 하늘 볼스터 · 분홍 하트)
    b.add("box", P, K.PALETTE.butter, cx - w / 2 + 0.11, 0.68, cz + 0.08, 0.24, 0.04, 0.38);
    b.add("box", P, "#EBC465", cx - w / 2 - 0.01, 0.48, cz + 0.08, 0.04, 0.38, 0.38);
    b.add("box", P, K.PALETTE.white, cx - w / 2 - 0.015, 0.36, cz + 0.08, 0.045, 0.05, 0.38);
    b.add("ball", P, K.PALETTE.mint, cx - w / 2 + 0.36, 0.6, cz - 0.02, 0.26, 0.28, 0.26, 0.3, 0, 0.2);
    b.add("pill", P, K.PALETTE.sky, cx, 0.56, cz - 0.02, 0.15, 0.34, 0.15, 0, 0, Math.PI / 2);
    b.add("heart", P, K.PALETTE.pink, cx + w / 2 - 0.36, 0.6, cz - 0.02, 0.3, 0.28, 0.1, -0.35, -0.22, 0);
  },

  lounge_table(b, cx, cz, w, d, M, P, K, season) {
    // 4단 타원형 파스텔 러그 + 모서리 폼폼 4개
    b.add("disc", P, K.PALETTE.lavender, cx, 0.015, cz, 2.4, 0.025, 1.7);
    b.add("disc", P, K.PALETTE.cream, cx, 0.026, cz, 2.1, 0.024, 1.44);
    b.add("disc", P, K.PALETTE.pink, cx, 0.034, cz, 1.56, 0.018, 1.06);
    b.add("disc", P, K.PALETTE.white, cx, 0.04, cz, 1.44, 0.016, 0.96);
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        b.add("ball", P, K.PALETTE.butter, cx + sx * 0.96, 0.045, cz + sz * 0.46, 0.1, 0.07, 0.1);
      }
    }
    if (M === "std") K.softShadow(b, cx, cz, 1.25, 1.25, 0.045);
    // 2단 원형 원목 커피 테이블 (3발 원목 다리 · 골드 발끝 · 하단 잡지 선반)
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3 + 0.5;
      const lx = cx + Math.cos(a) * 0.34;
      const lz = cz + Math.sin(a) * 0.34;
      b.add("cyl", M, "#B58A68", lx, 0.22, lz, 0.075, 0.4, 0.075, -a, 0.12, 0);
      b.add("cyl", M, "#E6BE68", lx + Math.cos(a) * 0.02, 0.055, lz + Math.sin(a) * 0.02, 0.08, 0.06, 0.08);
    }
    b.add("disc", M, "#D6B08C", cx, 0.19, cz, 0.78, 0.04, 0.78);
    b.add("box", P, K.PALETTE.sky, cx - 0.12, 0.225, cz + 0.06, 0.28, 0.03, 0.22, 0.25);
    b.add("box", P, K.PALETTE.pink, cx + 0.14, 0.225, cz - 0.08, 0.24, 0.03, 0.2, -0.3);
    b.add("disc", M, K.PALETTE.woodWarm, cx, 0.43, cz, 1.1, 0.06, 1.1);
    b.add("disc", M, K.PALETTE.white, cx, 0.455, cz, 1.0, 0.04, 1.0);
    // 상판 소품: 티 트레이(민트 티포트 · 찻잔 2개) · 라벤더 꽃병 · 잡지 · 마카롱 접시
    b.add("disc", M, K.PALETTE.woodDeep, cx - 0.18, 0.485, cz + 0.08, 0.46, 0.025, 0.38);
    b.add("ball", M, K.PALETTE.mint, cx - 0.24, 0.555, cz + 0.04, 0.17, 0.14, 0.17);
    b.add("dome", M, K.PALETTE.white, cx - 0.24, 0.62, cz + 0.04, 0.09, 0.04, 0.09);
    b.add("pill", M, K.PALETTE.mint, cx - 0.14, 0.57, cz + 0.04, 0.035, 0.1, 0.035, 0, 0, -0.7);
    b.add("cyl", M, K.PALETTE.pink, cx - 0.08, 0.525, cz + 0.15, 0.09, 0.08, 0.09);
    b.add("cyl", M, K.PALETTE.butter, cx - 0.22, 0.525, cz + 0.19, 0.09, 0.08, 0.09);
    b.add("cyl", M, K.PALETTE.lavender, cx + 0.14, 0.55, cz - 0.18, 0.14, 0.16, 0.14);
    b.add("ring", M, K.PALETTE.white, cx + 0.14, 0.63, cz - 0.18, 0.13, 0.13, 0.14, 0, Math.PI / 2, 0);
    b.add("bush", P, K.PALETTE.leaf, cx + 0.14, 0.67, cz - 0.18, 0.22, 0.15, 0.22);
    b.add("ball", P, K.PALETTE.pink, cx + 0.09, 0.71, cz - 0.14, 0.07, 0.07, 0.07);
    b.add("ball", P, K.PALETTE.butter, cx + 0.2, 0.7, cz - 0.21, 0.065, 0.065, 0.065);
    b.add("box", P, K.PALETTE.sky, cx + 0.22, 0.49, cz + 0.16, 0.24, 0.025, 0.3, -0.25);
    b.add("box", P, K.PALETTE.butter, cx + 0.22, 0.506, cz + 0.16, 0.16, 0.008, 0.18, -0.25);
    b.add("disc", M, K.PALETTE.white, cx - 0.02, 0.485, cz - 0.28, 0.22, 0.02, 0.22);
    b.add("cyl", P, "#F4B8CC", cx - 0.02, 0.515, cz - 0.28, 0.11, 0.055, 0.11);
  },
```
