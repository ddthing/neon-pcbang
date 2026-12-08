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

## 이번 차수 대상 — 16차 「새 이웃 건물 — 빵집·교회·약국·서점」 (4종)

| id | 이름 | 바닥 칸 (가로×깊이) | 높이 | 게임 속 설명 |
|---|---|---|---|---|
| `town_bakery` | 동네 빵집 | 10×7 | 4.6 + 굴뚝 | 길 건너 뒷길 너머. 1층 빵집 + 2층 주택 |
| `town_church` | 작은 교회 | 12×12 | 5 + 뾰족탑 | 두 차도 건너 모퉁이. 동네 랜드마크 |
| `town_pharmacy` | 약국 (3층 상가) | 11.5×7 | 6 | 길 건너 왼쪽 뒤. 1층 약국 + 위 2층 사무실 |
| `town_bookstore` | 동네 서점 | 11×8.5 | 4.4 + 지붕 | 뒷골목 안길 왼쪽 끝. 1층 서점 + 2층 주택 |

### 이번 차수만 다른 점 — 꼭 읽기 (위 공통 규칙보다 이게 이긴다)

- 15차에서 네가 그린 이웃 건물 13종(꽃집·편의점·목욕탕·필로티 빌라·옥탑방·한옥…)이 게임에 들어갔고 반응이 좋다. 동네에 **새 건물 4종**을 더 세운다. 다른 13종과 **한 동네처럼 보이게 똑같은 솜씨·규칙**으로 그린다 — 아래 「15차 결과 예시」 2개가 기준이다(벽·처마 몰딩·창 띠·차양 만드는 방식, 색 쓰는 법, 부품 크기).
- 규칙은 15차와 같다:
  - **부품 최대 22개**, **0.25보다 작은 부품 금지**, 글자 금지.
  - 벽은 `o.wall`(교회는 무시하고 따뜻한 흰색 가능), 나머지는 `K.PALETTE` 부드러운 색. 매장보다 채도 낮게. 진한 색·검정·형광 금지.
  - **낮에는 빛(G) 금지**. 밤(`o.night`)에만 창 띠 일부를 `G` `"#FFE3A8"`로, `lit = (n) => !!(o.night && (n * 7 + (o.seed || 0)) % 3 !== 0)` 방식 그대로. 낮 창은 `"#C9D8E8"` `M`.
  - 그림자(`K.softShadow`)·화분(`K.plant`) 부르지 않는다.
  - 원점 = 대지 가운데, **정면 = +Z**(정면 벽선 `z = cz + d/2`). 정면 앞으로는 차양·계단·입간판만 **1.2까지**. 뒷면은 그리지 않는다.
  - 높이 = `o.h`, 층 수 = `o.floors`. 지붕·굴뚝·탑은 `o.h + 2.2`까지 — **교회 탑만 예외로 `o.h + 6.5`까지**.
  - 옆면 창 띠는 `o.side`(+1/-1) 쪽에만 1~2개.
- 종류별 대표 특징 (이것만 크게, 나머지는 단순하게):
  - `town_bakery` 빵집: 2층. 1층 진열창(안에 둥근 빵 몇 개) + 갈색·크림 줄무늬 차양 2~3칸 + **정면 큰 바게트(식빵) 모양 간판**(누운 pill + 칼집). 지붕에 작은 화덕 굴뚝. 가게 앞 작은 입간판.
  - `town_church` 작은 교회: 단층 예배당 + **정면 가운데 종탑**(네모 탑 + 뾰족 지붕 + 꼭대기 작은 금색 십자) + 탑 정면 둥근 장미창(disc) + 아치 문. 몸체는 박공지붕, 옆면 긴 아치 창. 앞마당 화단. 차분한 흰 벽 + 연보라 회색 지붕.
  - `town_pharmacy` 약국: 3층 상가. 1층 민트 띠 + 넓은 유리창 + 자동문, **모서리에 튀어나온 돌출 간판**(흰 정사각 판 + 초록 십자, 밤엔 십자만 빛). 위층 창 띠 + 창턱 화분 띠.
  - `town_bookstore` 서점: 2층. 나무색 1층 정면 + 청록 차양, **2층 정면에 펼친 책 모양 간판**(V자로 벌린 판 2장 + 책등), 청록 박공지붕, 가게 앞 책 수레(나무 상자 + 색 책 더미).
- 결과는 `const MODELS = { town_bakery(...) {...}, town_church(...) {...}, town_pharmacy(...) {...}, town_bookstore(...) {...} }` (4개).

### 15차 결과 예시 (이 솜씨 그대로)

```js
  town_flower(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const G = M === "std" ? "glow" : M;
    const h = o.h || 4.8;
    const fz = cz + d / 2;
    const wall = o.wall || K.PALETTE.cream;
    const lit = (n) => !!(o.night && (n * 7 + (o.seed || 0)) % 3 !== 0);
    // 몸체 · 처마 · 박공지붕
    b.add("box", M, wall, cx, h / 2, cz, w, h, d);
    b.add("box", M, K.PALETTE.cream, cx, h + 0.14, cz, w + 0.3, 0.28, d + 0.3);
    b.add("box", M, "#E2B2BD", cx, h + 0.82, cz + d * 0.24, w + 0.5, 0.3, d * 0.58, 0, 0.35, 0);
    b.add("box", M, "#D49EAB", cx, h + 0.82, cz - d * 0.24, w + 0.5, 0.3, d * 0.58, 0, -0.35, 0);
    b.add("box", M, K.PALETTE.cream, cx, h + 1.44, cz, w + 0.6, 0.32, 0.42);
    // 1층 꽃가게 진열창 · 문 · 3칸 분홍 차양
    b.add("box", lit(1) ? G : M, lit(1) ? "#FFE3A8" : "#C9D8E8", cx - w * 0.1, 1.25, fz - 0.05, w * 0.6, 1.5, 0.26);
    b.add("box", M, K.PALETTE.woodDeep, cx + w * 0.32, 1.05, fz - 0.05, 1.25, 2.1, 0.26);
    for (let i = -1; i <= 1; i++) {
      b.add("box", P, i === 0 ? K.PALETTE.white : "#F0BDCB", cx + i * (w * 0.28), 2.3, fz + 0.5, w * 0.28, 0.3, 1.05, 0, 0.2, 0);
    }
    // 가게 앞 꽃 화분 3개
    const fCols = [K.PALETTE.pink, K.PALETTE.butter, K.PALETTE.lavender];
    for (let i = 0; i < 3; i++) {
      const fx = cx - w * 0.34 + i * (w * 0.22);
      b.add("cyl", M, "#D9A57A", fx, 0.28, fz + 0.55, 0.56, 0.56, 0.56);
      b.add("ball", P, fCols[i], fx, 0.72, fz + 0.55, 0.72, 0.58, 0.72);
    }
    // 2층 창 띠 + 옆면 창
    b.add("box", M, K.PALETTE.cream, cx, h - 0.85, fz - 0.06, w * 0.76, 1.05, 0.26);
    b.add("box", lit(2) ? G : M, lit(2) ? "#FFE3A8" : "#C9D8E8", cx, h - 0.85, fz - 0.02, w * 0.7, 0.8, 0.26);
    b.add("box", lit(3) ? G : M, lit(3) ? "#FFE3A8" : "#C9D8E8", cx + (o.side || 1) * (w / 2 - 0.05), h - 0.85, cz, 0.26, 0.85, d * 0.5);
  },

  town_post(b, cx, cz, w, d, M, P, K, season, o = {}) {
    const G = M === "std" ? "glow" : M;
    const h = o.h || 4.4;
    const fz = cz + d / 2;
    const wall = o.wall || K.PALETTE.cream;
    const lit = (n) => !!(o.night && (n * 7 + (o.seed || 0)) % 3 !== 0);
    // 2층 공공건물 몸체 · 기단 · 처마
    b.add("box", M, wall, cx, h / 2, cz, w, h, d);
    b.add("box", M, "#E6DDD5", cx, 0.2, cz, w + 0.26, 0.4, d + 0.26);
    b.add("box", M, K.PALETTE.cream, cx, h + 0.15, cz, w + 0.34, 0.3, d + 0.34);
    // 상징 1: 정면 코랄 띠 간판 + 흰 가로 띠
    b.add("box", M, "#F2A99A", cx, 2.55, fz + 0.08, w + 0.16, 0.72, 0.32);
    b.add("box", M, K.PALETTE.white, cx, 2.55, fz + 0.14, w * 0.66, 0.26, 0.26);
    // 1층 입구 차양 · 계단 · 창 + 2층 창 띠 + 옆면 창
    b.add("box", M, "#F2A99A", cx + w * 0.08, 2.05, fz + 0.52, w * 0.36, 0.32, 1.08);
    b.add("box", M, "#E6DDD5", cx + w * 0.08, 0.16, fz + 0.48, w * 0.34, 0.32, 0.95);
    b.add("box", lit(1) ? G : M, lit(1) ? "#FFE3A8" : "#C9D8E8", cx + w * 0.08, 1.15, fz - 0.04, w * 0.68, 1.5, 0.26);
    b.add("box", M, K.PALETTE.cream, cx, h - 0.72, fz - 0.06, w * 0.82, 0.92, 0.26);
    b.add("box", lit(2) ? G : M, lit(2) ? "#FFE3A8" : "#C9D8E8", cx, h - 0.72, fz - 0.02, w * 0.76, 0.72, 0.26);
    b.add("box", lit(3) ? G : M, lit(3) ? "#FFE3A8" : "#C9D8E8", cx + (o.side || 1) * (w / 2 - 0.05), h - 0.72, cz, 0.26, 0.8, d * 0.5);
    // 상징 2: 앞 코랄 우체통 (기둥 · 원통 몸통 · 반구 뚜껑 · 투입구)
    const mx = cx - w * 0.32;
    const mz = fz + 0.75;
    b.add("cyl", M, "#8E84A4", mx, 0.35, mz, 0.32, 0.7, 0.32);
    b.add("cyl", M, "#F2A99A", mx, 1.05, mz, 0.78, 0.88, 0.78);
    b.add("dome", M, "#F2A99A", mx, 1.48, mz, 0.78, 0.38, 0.78);
    b.add("box", M, K.PALETTE.white, mx, 1.24, mz + 0.3, 0.42, 0.26, 0.26);
  },
```

### 지금 코드에 대해

- 아래 `streetShop`은 새 4종이 아직 없어 임시로 빌려 쓰는 옛 틀이다. 고치지 말고 위 예시처럼 **종류마다 새 함수를 처음부터** 짠다.

### 지금 코드 (참고용 — 이걸 더 풍성하게 다시 만든다)

지금 코드는 게임 렌더러의 함수 하나다. `PALETTE` = `K.PALETTE`, `boxAt` = `K.boxAt`, `softShadow` = `K.softShadow`, `plant` = `K.plant`.

```js
function streetShop(b, y0, night, s) {
  const fz = s.face === "+z";
  const W = fz ? s.x1 - s.x0 : s.z1 - s.z0;
  const D = fz ? s.z1 - s.z0 : s.x1 - s.x0;
  const cx = (s.x0 + s.x1) / 2, cz = (s.z0 + s.z1) / 2;
  // 로컬 (u = 정면 가로, v = 정면에서 바깥쪽, y = 높이) → 월드. +x 정면은 Y축 90° 회전
  const add = (geo, mat, hex, u, y, v, su, sy, sv) => (fz
    ? b.add(geo, mat, hex, cx + u, y0 + y, s.z1 + v, su, sy, sv)
    : b.add(geo, mat, hex, s.x1 + v, y0 + y, cz - u, su, sy, sv, Math.PI / 2));
  const look = SHOP_LOOK[s.kind] || SHOP_LOOK.house;
  const h = s.h;
  const seed = s.seed ?? Math.round(cx + cz);
  const lit = (i) => night && (i * 7 + seed) % 3 !== 0;
  // 몸체 · 처마 몰딩 · 바닥 띠
  add("box", "std", s.wall, 0, h / 2, -D / 2, W, h, D);
  add("box", "std", PALETTE.cream, 0, h + 0.09, -D / 2, W + 0.34, 0.18, D + 0.34);
  add("box", "std", look.trim, 0, 0.14, 0.03, W, 0.28, 0.06);
  const shopW = W - 2;
  if (s.kind === "house" || s.kind === "apt") {
    // 주택: 1층도 창 + 현관문 + 작은 계단
    add("box", "std", look.trim, W / 2 - 1.6, 0.95, 0.04, 1.1, 1.9, 0.06);
    add("box", "std", PALETTE.cream, W / 2 - 1.6, 0.08, 0.45, 1.6, 0.16, 0.8);
    for (let c = 0; c < 3; c++) {
      add("box", "std", PALETTE.cream, -W / 2 + 1.4 + c * 2.3, 1.3, 0.03, 1.2, 1.1, 0.05);
      add("box", lit(c) ? "glow" : "std", lit(c) ? "#FFE3A8" : "#B9CFE6", -W / 2 + 1.4 + c * 2.3, 1.3, 0.06, 1.0, 0.9, 0.03);
    }
  } else {
    // 진열창 + 문
    add("box", night ? "glow" : "glass", night ? "#FFE9C2" : "#E8F3FF", -0.7, 1.0, 0.05, shopW - 1.6, 1.5, 0.05);
    add("box", "std", PALETTE.cream, -0.7, 1.78, 0.06, shopW - 1.4, 0.08, 0.08);
    add("box", "std", look.trim, shopW / 2 - 0.3, 0.95, 0.05, 1.15, 1.9, 0.06);
    add("box", "glass", "#E8F3FF", shopW / 2 - 0.3, 1.05, 0.09, 0.75, 1.4, 0.02);
    // 줄무늬 차양 + 물결 가장자리
    const aw = shopW + 0.8, n = Math.max(4, Math.round(aw / 0.8));
    for (let i = 0; i < n; i++) {
      const u = -aw / 2 + (i + 0.5) * (aw / n), hex = i % 2 ? PALETTE.white : look.awning;
      add("box", "std", hex, u, 2.15, 0.55, aw / n, 0.1, 1.1);
      add("ball", "plush", hex, u, 2.06, 1.1, aw / n, 0.24, 0.2);
    }
    // 간판 + 업종 아이콘 (간판 왼쪽)
    const signW = Math.min(W - 1.2, 8);
    add("box", "std", look.sign, 0, 2.78, 0.08, signW, 0.7, 0.14);
    add("box", night ? "glow" : "std", night ? "#FFF3DA" : PALETTE.white, 0.5, 2.78, 0.16, signW - 1.8, 0.42, 0.03);
    const iu = -signW / 2 + 0.55;
    if (s.kind === "mart") {
      for (let i = 0; i < 3; i++) add("box", "std", [PALETTE.mint, PALETTE.butter, "#F2A97E"][i], iu - 0.2 + i * 0.2, 2.78, 0.2, 0.16, 0.5, 0.04);
    } else if (s.kind === "snack") {
      add("ball", "plush", PALETTE.white, iu, 2.7, 0.22, 0.56, 0.3, 0.2);
      add("box", "std", PALETTE.woodWarm, iu + 0.12, 2.95, 0.24, 0.05, 0.5, 0.04);
    } else if (s.kind === "flower") {
      for (let i = 0; i < 3; i++) add("ball", "plush", [PALETTE.pink, PALETTE.butter, PALETTE.lavender][i], iu - 0.18 + i * 0.18, 2.86 - (i % 2) * 0.14, 0.22, 0.24, 0.24, 0.08);
    } else if (s.kind === "cafe") {
      add("cyl", "plush", PALETTE.white, iu, 2.76, 0.22, 0.34, 0.38, 0.12);
      add("ring", "std", PALETTE.white, iu + 0.24, 2.78, 0.22, 0.2, 0.2, 0.2);
    } else if (s.kind === "laundry") {
      add("ring", "std", PALETTE.white, iu, 2.78, 0.2, 0.44, 0.44, 0.44);
      add("ball", "plush", "#CFE3F5", iu, 2.78, 0.2, 0.28, 0.28, 0.06);
    } else if (s.kind === "academy") {
      add("box", "std", PALETTE.white, iu - 0.12, 2.78, 0.2, 0.22, 0.44, 0.05);
      add("box", "std", PALETTE.butter, iu + 0.12, 2.78, 0.2, 0.22, 0.44, 0.05);
    }
    // 가게 앞 소품 (골목 안쪽, 벽에 붙여서)
    if (s.kind === "flower") for (let i = 0; i < 4; i++) {
      add("cyl", "plush", "#D9A57A", -shopW / 2 + 0.6 + i * 0.9, 0.22, 0.45, 0.5, 0.44, 0.5);
      add("ball", "plush", [PALETTE.pink, PALETTE.butter, PALETTE.lavender, PALETTE.pink][i], -shopW / 2 + 0.6 + i * 0.9, 0.58, 0.45, 0.6, 0.46, 0.6);
    }
    if (s.kind === "mart") add("box", "glass", "#DFF2EA", -shopW / 2 + 0.6, 0.7, 0.4, 0.9, 1.4, 0.6);
    if (s.kind === "cafe") for (const du of [-1.6, 0.2]) {
      add("cyl", "plush", PALETTE.white, du, 0.55, 0.9, 0.7, 0.06, 0.7);
      add("cyl", "plush", "#C2997A", du, 0.28, 0.9, 0.08, 0.56, 0.08);
    }
  }
  // 위층 창 (주택류는 발코니 난간)
  const balcony = s.kind === "house" || s.kind === "apt" || s.kind === "flower" || s.kind === "laundry";
  const cols = Math.max(2, Math.floor(W / 2.3));
  for (let f = 1; f < (s.floors || 1); f++) {
    const wy = 3.3 + (f - 0.5) * ((h - 3.3) / Math.max(1, (s.floors || 1) - 1));
    for (let c = 0; c < cols; c++) {
      const u = -W / 2 + (c + 0.5) * (W / cols), on = lit(f * 5 + c);
      add("box", "std", PALETTE.cream, u, wy, 0.03, 1.2, 1.0, 0.05);
      add("box", on ? "glow" : "std", on ? "#FFE3A8" : "#B9CFE6", u, wy, 0.06, 1.0, 0.82, 0.03);
      if (balcony) {
        add("box", "std", PALETTE.cream, u, wy - 0.5, 0.3, 1.5, 0.08, 0.6);
        add("box", "std", look.trim, u, wy - 0.28, 0.58, 1.5, 0.36, 0.05);
      }
    }
  }
  // 카메라에 보이는 옆면 창 (+z 정면은 +x 옆면, +x 정면은 +z 옆면)
  const sideU = s.side ? s.side * (W / 2 + 0.02) : fz ? W / 2 + 0.02 : -W / 2 - 0.02;
  for (let f = 0; f < (s.floors || 1); f++) {
    const wy = f === 0 ? 1.3 : 3.3 + (f - 0.5) * ((h - 3.3) / Math.max(1, (s.floors || 1) - 1));
    for (let v = -1.5; v > -D + 1; v -= 2.6) {
      const on = lit(f * 3 + Math.round(-v));
      add("box", on ? "glow" : "std", on ? "#FFE3A8" : "#B9CFE6", sideU, wy, v, 0.05, 0.82, 1.0);
    }
  }
  // 4종 지붕 실루엣 (박공 Gable · 계단식 Stepped · 옥상 테라스 Terrace · 모던 옥탑 Rooftop)
  const roof = look.roof || (s.id === "apt1" || s.id === "apt3" ? "terrace" : "rooftop");
  if (roof === "gable") {
    const pitchD = D * 0.62, ryY = y0 + h + 0.72;
    if (fz) {
      b.add("box", "std", look.trim, cx, ryY, cz + D * 0.24, W + 0.7, 0.22, pitchD, 0, 0.42, 0);
      b.add("box", "std", look.sign, cx, ryY, cz - D * 0.24, W + 0.7, 0.22, pitchD, 0, -0.42, 0);
      b.add("box", "std", PALETTE.cream, cx, y0 + h + 1.32, cz, W + 0.85, 0.24, 0.34);
    } else {
      b.add("box", "std", look.trim, cx + D * 0.24, ryY, cz, pitchD, 0.22, W + 0.7, 0, 0, -0.42);
      b.add("box", "std", look.sign, cx - D * 0.24, ryY, cz, pitchD, 0.22, W + 0.7, 0, 0, 0.42);
      b.add("box", "std", PALETTE.cream, cx, y0 + h + 1.32, cz, 0.34, 0.24, W + 0.85);
    }
    add("box", "std", s.wall, 0, h + 0.65, -D / 2, W * 0.94, 0.96, D * 0.42);
    add("box", "std", look.trim, -W * 0.3, h + 1.35, -D * 0.68, 0.82, 1.05, 0.82);
    add("box", "std", PALETTE.cream, -W * 0.3, h + 1.92, -D * 0.68, 0.98, 0.16, 0.98);
    if (s.kind === "flower") {
      for (let i = 0; i < 3; i++) add("bush", "plush", i % 2 ? PALETTE.pink : PALETTE.leaf, -W / 2 + 1.8 + i * 2.1, h + 0.42, -0.35, 0.78, 0.52, 0.78);
    }
  } else if (roof === "stepped") {
    add("box", "std", s.wall, 0, h + 0.56, -0.22, W * 0.76, 0.82, 0.42);
    add("box", "std", look.sign, 0, h + 1.15, -0.2, W * 0.44, 0.72, 0.48);
    add("box", "std", PALETTE.cream, 0, h + 1.56, -0.2, W * 0.5, 0.16, 0.58);
    add("cyl", "plush", PALETTE.butter, 0, h + 1.14, 0.08, 0.66, 0.12, 0.66, 0, Math.PI / 2);
    add("box", "std", "#E7DED6", -W / 2 + 1.5, h + 0.42, -D / 2, 1.2, 0.66, 0.8);
  } else if (roof === "terrace") {
    add("box", "std", "#D9B89C", 0, h + 0.22, -D / 2, W * 0.88, 0.12, D * 0.82);
    add("box", "glass", "#E8F3FF", 0, h + 0.58, -0.18, W - 0.6, 0.72, 0.06);
    add("box", "std", look.trim, 0, h + 0.96, -0.18, W - 0.5, 0.09, 0.12);
    add("cyl", "std", PALETTE.woodWarm, -W * 0.14, h + 1.02, -D * 0.48, 0.1, 1.55, 0.1);
    add("cone", "plush", look.awning, -W * 0.14, h + 1.86, -D * 0.48, 2.5, 0.72, 2.5);
    add("cyl", "plush", PALETTE.white, -W * 0.14, h + 0.58, -D * 0.48, 1.15, 0.1, 1.15);
    for (let i = 0; i < 3; i++) add("bush", "plush", i % 2 ? PALETTE.leaf : PALETTE.leafDeep, W * 0.18 + i * 1.15, h + 0.56, -1.1, 0.95, 0.68, 0.95);
  } else {
    add("box", "std", PALETTE.cream, W * 0.12, h + 0.72, -D * 0.54, W * 0.48, 1.16, D * 0.46);
    add("box", "std", look.trim, W * 0.12, h + 1.36, -D * 0.54, W * 0.52, 0.16, D * 0.5);
    add("box", night ? "glow" : "glass", night ? "#FFE9C2" : "#DCEEFB", W * 0.12, h + 0.72, -D * 0.3, W * 0.28, 0.62, 0.06);
    add("cyl", "std", PALETTE.white, -W * 0.3, h + 0.66, -D + 1.6, 0.95, 0.95, 0.95);
    add("cone", "std", look.trim, -W * 0.3, h + 1.24, -D + 1.6, 1.04, 0.24, 1.04);
  }
}
```
