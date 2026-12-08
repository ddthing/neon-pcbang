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

## 이번 차수 대상 — 3차 「설비」 (9종)

| id | 이름 | 바닥 칸 (가로×깊이) | 높이 | 게임 속 설명 |
|---|---|---|---|---|
| `induction` | 업소용 인덕션 | 1×1 | 0.85 | 불조절·붓기 조리의 GOOD 구간이 넓어져요 (+6) |
| `golden_ladle` | 황금 국자 | 1×1 | 1 | PERFECT 구간 +4, 3콤보 제한시간 +0.4초 |
| `pro_cooler` | 고성능 쿨러 | 1×1 | 0.88 | 놓인 구역의 블루스크린 확률 −40% |
| `self_ramen` | 셀프 라면 조리기 | 1×2 | 1.35 | 컵라면 주문이 8초 밀리면 알아서 끓여 내요 (수익 0.75배) |
| `sound_panel` | 흡음 패널 | 1×2 | 1.72 | 3타일 안 구역의 소음 방출 −1 · 유지비 10G/일 |
| `partition` | 방음 파티션 | 1×2 | 1.72 | 두 구역 사이에 두면 소음 45% 흡수 · 유지비 6G/일 · 놓인 구역 알바 이동 −8% |
| `partition2` | 방음 파티션 II | 1×2 | 1.72 | 소음 65% 흡수 · 유지비 6G/일 · 놓인 구역 알바 이동 −8% |
| `white_noise` | 화이트노이즈 기계 | 1×1 | 0.55 | 놓인 구역의 소음 허용치 +1 · 전기 +6G/일 |
| `air_purifier` | 공기청정기 | 1×1 | 1.15 | 주변 좌석 오염 속도 35% 감소 |

### 지금 코드 (참고용 — 이걸 더 풍성하게 다시 만든다)

지금 코드는 `furnitureModel(b, itemId, cx, cz, w, d, M, P)` 안의 `switch` 조각이다. `PALETTE` = `K.PALETTE`, `boxAt` = `K.boxAt`, `softShadow` = `K.softShadow`, `plant` = `K.plant`.

```js
  induction(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.88, 0.86);
    // 4개 받침 발 + 크림 스틸 캐비닛 + 전면 도어/손잡이
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        b.add("cyl", M, K.PALETTE.plum, cx + sx * 0.32, 0.04, cz + sz * 0.28, 0.08, 0.08, 0.08);
      }
    }
    b.add("box", M, K.PALETTE.woodWarm, cx, 0.12, cz, 0.78, 0.06, 0.72);
    b.add("box", M, K.PALETTE.cream, cx, 0.42, cz, 0.8, 0.54, 0.72);
    b.add("box", M, K.PALETTE.white, cx, 0.36, cz + 0.365, 0.64, 0.34, 0.02);
    b.add("pill", M, K.PALETTE.woodDeep, cx, 0.47, cz + 0.385, 0.035, 0.24, 0.035, 0, 0, Math.PI / 2);
    // 원목 상판 테두리 + 세라믹 인덕션 화구 + 2중 발광 코일
    b.add("box", M, K.PALETTE.woodWarm, cx, 0.71, cz, 0.84, 0.06, 0.76);
    b.add("box", M, K.PALETTE.ink, cx, 0.755, cz - 0.02, 0.72, 0.03, 0.6);
    b.add("ring", G, "#F7A889", cx - 0.04, 0.775, cz - 0.02, 0.42, 0.42, 0.2, 0, Math.PI / 2, 0);
    b.add("ring", G, "#FFD199", cx - 0.04, 0.776, cz - 0.02, 0.24, 0.24, 0.18, 0, Math.PI / 2, 0);
    // 전면 조작 패널 + 다이얼 노브 2개 + 화력/전원 LED
    b.add("box", M, K.PALETTE.plum, cx, 0.65, cz + 0.365, 0.68, 0.1, 0.05);
    for (let s = -1; s <= 1; s += 2) {
      b.add("cyl", M, K.PALETTE.white, cx + s * 0.24, 0.65, cz + 0.395, 0.075, 0.04, 0.075, 0, Math.PI / 2, 0);
      b.add("disc", M, "#F7A889", cx + s * 0.24, 0.65, cz + 0.418, 0.045, 0.01, 0.045, 0, Math.PI / 2, 0);
    }
    b.add("box", G, "#F7A889", cx - 0.04, 0.65, cz + 0.395, 0.18, 0.035, 0.015);
    b.add("ball", G, K.PALETTE.mint, cx + 0.11, 0.65, cz + 0.395, 0.032, 0.032, 0.032);
    // 화구 위 끓는 파스텔 편수 냄비 + 유리 뚜껑 + 김 + 미니 오일병
    b.add("cyl", M, K.PALETTE.pink, cx - 0.04, 0.84, cz - 0.02, 0.34, 0.14, 0.34);
    b.add("ring", M, K.PALETTE.white, cx - 0.04, 0.91, cz - 0.02, 0.35, 0.35, 0.16, 0, Math.PI / 2, 0);
    b.add("pill", M, K.PALETTE.woodDeep, cx + 0.18, 0.88, cz + 0.08, 0.045, 0.22, 0.045, -0.45, 0, Math.PI / 2);
    b.add("dome", GL, "#DFF3FB", cx - 0.04, 0.91, cz - 0.02, 0.31, 0.06, 0.31);
    b.add("ball", M, K.PALETTE.butter, cx - 0.04, 0.965, cz - 0.02, 0.055, 0.045, 0.055);
    b.add("bush", P, K.PALETTE.white, cx - 0.12, 0.97, cz - 0.08, 0.14, 0.09, 0.14);
    b.add("cyl", M, K.PALETTE.butter, cx + 0.28, 0.82, cz - 0.22, 0.1, 0.16, 0.1);
    b.add("disc", M, K.PALETTE.woodDeep, cx + 0.28, 0.905, cz - 0.22, 0.07, 0.03, 0.07);
  },

  golden_ladle(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.86, 0.86);
    // 2단 원목 받침대 + 도자기 조리도구 통 + 측면 손잡이 + 별 엠블럼
    b.add("disc", M, "#B88A65", cx, 0.03, cz, 0.78, 0.06, 0.78);
    b.add("disc", M, K.PALETTE.woodWarm, cx, 0.08, cz, 0.68, 0.05, 0.68);
    b.add("cyl", M, "#E8B298", cx, 0.32, cz, 0.5, 0.44, 0.5);
    b.add("ring", M, K.PALETTE.cream, cx, 0.34, cz, 0.52, 0.52, 0.28, 0, Math.PI / 2, 0);
    b.add("ring", M, "#F4C9B2", cx, 0.53, cz, 0.53, 0.53, 0.32, 0, Math.PI / 2, 0);
    b.add("disc", M, "#5E4A46", cx, 0.53, cz, 0.44, 0.03, 0.44);
    b.add("band", M, "#E8B298", cx - 0.25, 0.36, cz, 0.16, 0.16, 0.16, 0, 0, Math.PI / 2);
    b.add("band", M, "#E8B298", cx + 0.25, 0.36, cz, 0.16, 0.16, 0.16, 0, 0, -Math.PI / 2);
    b.add("disc", M, K.PALETTE.white, cx, 0.34, cz + 0.255, 0.18, 0.02, 0.18, 0, Math.PI / 2, 0);
    b.add("star", M, K.PALETTE.butter, cx, 0.34, cz + 0.27, 0.12, 0.12, 0.025);
    // 메인 황금 국자 (볼 · 광택 · 긴 손잡이 · 고리 · 반짝임)
    b.add("dome", M, K.PALETTE.butter, cx - 0.06, 0.6, cz + 0.02, 0.3, 0.16, 0.3, 0, Math.PI, 0);
    b.add("disc", G, "#FFF2B2", cx - 0.06, 0.6, cz + 0.02, 0.24, 0.02, 0.24);
    b.add("pill", M, "#F2C96B", cx + 0.1, 0.78, cz, 0.065, 0.68, 0.065, 0, 0, -0.34);
    b.add("ring", M, "#FFF0A8", cx + 0.15, 0.91, cz, 0.09, 0.09, 0.14, 0, Math.PI / 2, -0.34);
    b.add("band", M, K.PALETTE.butter, cx + 0.22, 1.04, cz, 0.11, 0.11, 0.1, 0, 0, -0.34);
    b.add("star", G, "#FFF4B8", cx + 0.26, 0.96, cz + 0.12, 0.14, 0.14, 0.035);
    b.add("ball", G, "#FFF8D6", cx - 0.16, 0.76, cz + 0.12, 0.06, 0.06, 0.06);
    // 함께 꽂힌 나무 주걱 + 거품기 + 앞쪽 양념통 2개
    b.add("pill", M, K.PALETTE.woodDeep, cx - 0.1, 0.66, cz - 0.08, 0.045, 0.34, 0.045, 0, 0, 0.24);
    b.add("box", M, K.PALETTE.woodWarm, cx - 0.15, 0.84, cz - 0.08, 0.11, 0.16, 0.03, 0, 0, 0.24);
    b.add("pill", M, K.PALETTE.mint, cx + 0.04, 0.64, cz - 0.1, 0.05, 0.28, 0.05, 0, -0.2, -0.15);
    b.add("ring", M, "#D8D2DC", cx + 0.07, 0.82, cz - 0.13, 0.13, 0.18, 0.12, 0.4, 0, -0.15);
    b.add("cyl", M, K.PALETTE.white, cx - 0.24, 0.17, cz + 0.24, 0.1, 0.14, 0.1);
    b.add("dome", M, K.PALETTE.mint, cx - 0.24, 0.24, cz + 0.24, 0.09, 0.04, 0.09);
    b.add("cyl", M, K.PALETTE.pink, cx + 0.24, 0.17, cz + 0.24, 0.1, 0.14, 0.1);
    b.add("dome", M, K.PALETTE.plum, cx + 0.24, 0.24, cz + 0.24, 0.09, 0.04, 0.09);
  },

  pro_cooler(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.86, 0.84);
    // 캐스터 바퀴 4개 + 하부 베이스 + 본체 하우징 + 측면 흡기/히트파이프
    for (let sx = -1; sx <= 1; sx += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        b.add("cyl", M, K.PALETTE.plum, cx + sx * 0.3, 0.045, cz + sz * 0.24, 0.09, 0.09, 0.09);
      }
    }
    b.add("box", M, "#6E6182", cx, 0.11, cz, 0.78, 0.09, 0.66);
    b.add("box", M, "#E2EEF7", cx, 0.48, cz, 0.78, 0.64, 0.64);
    b.add("box", M, "#B8D6EC", cx - 0.395, 0.48, cz, 0.03, 0.5, 0.48);
    b.add("box", M, "#B8D6EC", cx + 0.395, 0.48, cz, 0.03, 0.5, 0.48);
    b.add("arch", M, "#E6A885", cx + 0.39, 0.56, cz - 0.08, 0.16, 0.18, 0.14, Math.PI / 2, 0, -Math.PI / 2);
    b.add("arch", M, "#E6A885", cx + 0.39, 0.38, cz + 0.08, 0.16, 0.18, 0.14, Math.PI / 2, 0, -Math.PI / 2);
    // 상단 배기 루버 + 디지털 온도 표시창 + 상태 LED
    b.add("box", M, "#C8DEF0", cx, 0.83, cz, 0.8, 0.09, 0.66);
    for (let i = 0; i < 3; i++) {
      b.add("box", M, K.PALETTE.plum, cx, 0.88, cz - 0.18 + i * 0.1, 0.58, 0.022, 0.045);
    }
    b.add("box", G, "#A8EEFF", cx - 0.08, 0.882, cz + 0.18, 0.28, 0.02, 0.12);
    b.add("ball", G, K.PALETTE.mint, cx + 0.16, 0.885, cz + 0.18, 0.045, 0.03, 0.045);
    b.add("ball", G, K.PALETTE.sky, cx + 0.25, 0.885, cz + 0.18, 0.045, 0.03, 0.045);
    // 전면 대형 RGB 터보 팬 + 4날개 + 보호 그릴 + 서리 유리 커버
    b.add("disc", M, K.PALETTE.plum, cx, 0.48, cz + 0.32, 0.54, 0.05, 0.54, 0, Math.PI / 2, 0);
    b.add("ring", G, "#AEEBFF", cx, 0.48, cz + 0.34, 0.5, 0.5, 0.22);
    for (let i = 0; i < 4; i++) {
      b.add("box", M, "#9CC6E6", cx, 0.48, cz + 0.345, 0.42, 0.075, 0.02, 0, 0, (i * Math.PI) / 4);
    }
    b.add("disc", G, "#E3F9FF", cx, 0.48, cz + 0.355, 0.14, 0.03, 0.14, 0, Math.PI / 2, 0);
    b.add("pill", M, K.PALETTE.white, cx, 0.48, cz + 0.365, 0.025, 0.5, 0.025);
    b.add("pill", M, K.PALETTE.white, cx, 0.48, cz + 0.365, 0.025, 0.5, 0.025, 0, 0, Math.PI / 2);
    b.add("disc", GL, "#DFF6FF", cx, 0.48, cz + 0.375, 0.52, 0.02, 0.52, 0, Math.PI / 2, 0);
    // 상단 좌측 수랭 냉각수 리저버 탱크
    b.add("cyl", GL, "#DFF6FF", cx - 0.28, 0.93, cz - 0.16, 0.16, 0.14, 0.16);
    b.add("cyl", G, "#9EE6FA", cx - 0.28, 0.91, cz - 0.16, 0.11, 0.1, 0.11);
    b.add("disc", M, K.PALETTE.plum, cx - 0.28, 1.0, cz - 0.16, 0.17, 0.025, 0.17);
  },

  self_ramen(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.9, 1.72);
    // 1x2 하부 원목·크림 조리대 캐비닛 + 전면 도어 2개
    b.add("box", M, "#B88A65", cx, 0.04, cz, 0.78, 0.08, 1.56);
    b.add("box", M, K.PALETTE.cream, cx, 0.43, cz, 0.8, 0.7, 1.58);
    for (let s = -1; s <= 1; s += 2) {
      b.add("box", M, K.PALETTE.woodWarm, cx + 0.405, 0.42, cz + s * 0.36, 0.02, 0.54, 0.62);
      b.add("pill", M, K.PALETTE.woodDeep, cx + 0.425, 0.54, cz + s * 0.16, 0.03, 0.14, 0.03);
    }
    b.add("box", M, K.PALETTE.woodWarm, cx, 0.81, cz, 0.86, 0.06, 1.66);
    // 뒤쪽 라면 조리기 본체 + 타이머 화면 + 모드 버튼 3개 + 온수 노즐
    const rz = cz - 0.3;
    b.add("box", M, "#F4A7B9", cx, 1.07, rz, 0.68, 0.46, 0.48);
    b.add("box", M, K.PALETTE.white, cx, 1.32, rz, 0.7, 0.06, 0.5);
    b.add("box", G, "#FFE8A3", cx, 1.18, rz + 0.245, 0.44, 0.16, 0.03);
    const bCols = [K.PALETTE.mint, K.PALETTE.butter, K.PALETTE.sky];
    for (let i = 0; i < 3; i++) {
      b.add("dome", M, bCols[i], cx - 0.15 + i * 0.15, 1.03, rz + 0.245, 0.08, 0.035, 0.08, 0, Math.PI / 2, 0);
    }
    b.add("box", M, K.PALETTE.plum, cx, 1.14, rz + 0.34, 0.16, 0.08, 0.22);
    b.add("cyl", M, "#D8D2DC", cx, 1.06, rz + 0.41, 0.05, 0.09, 0.05);
    // 중앙 인덕션 화구 + 끓는 호일 용기 라면 + 계란/파 토핑 + 김
    const bz = cz + 0.18;
    b.add("disc", M, K.PALETTE.ink, cx, 0.855, bz, 0.46, 0.03, 0.46);
    b.add("ring", G, "#F7A889", cx, 0.87, bz, 0.34, 0.34, 0.18, 0, Math.PI / 2, 0);
    b.add("cyl", M, "#EDE8E1", cx, 0.93, bz, 0.32, 0.12, 0.32);
    b.add("disc", G, "#FFB866", cx, 0.985, bz, 0.28, 0.02, 0.28);
    b.add("bush", P, "#FFE499", cx - 0.02, 1.0, bz, 0.22, 0.07, 0.22);
    b.add("disc", P, K.PALETTE.white, cx + 0.05, 1.02, bz + 0.04, 0.11, 0.015, 0.11);
    b.add("ball", P, "#F7B84B", cx + 0.05, 1.032, bz + 0.04, 0.055, 0.03, 0.055);
    b.add("bush", P, K.PALETTE.white, cx - 0.04, 1.13, bz - 0.02, 0.18, 0.11, 0.18);
    // 앞쪽 셀프 코너: 쌓인 컵라면 3개 + 젓가락 통 + 파 토핑 그릇 + 쓰레기 투입구
    const fz = cz + 0.6;
    b.add("cyl", P, K.PALETTE.pink, cx - 0.22, 0.91, fz, 0.18, 0.14, 0.18);
    b.add("cyl", P, K.PALETTE.butter, cx - 0.22, 1.03, fz, 0.17, 0.12, 0.17);
    b.add("cyl", P, K.PALETTE.sky, cx - 0.22, 1.14, fz, 0.16, 0.11, 0.16);
    b.add("cyl", M, K.PALETTE.mint, cx + 0.24, 0.93, fz - 0.02, 0.14, 0.18, 0.14);
    b.add("pill", M, K.PALETTE.woodDeep, cx + 0.22, 1.05, fz - 0.03, 0.022, 0.16, 0.022, 0, 0, 0.18);
    b.add("pill", M, K.PALETTE.woodDeep, cx + 0.26, 1.05, fz - 0.01, 0.022, 0.16, 0.022, 0, 0, -0.15);
    b.add("cyl", M, K.PALETTE.white, cx + 0.02, 0.89, fz + 0.06, 0.18, 0.09, 0.18);
    b.add("dome", P, K.PALETTE.leafDeep, cx + 0.02, 0.93, fz + 0.06, 0.14, 0.05, 0.14);
    b.add("box", M, K.PALETTE.plum, cx, 0.56, cz + 0.795, 0.42, 0.14, 0.03);
  },

  sound_panel(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.42, 1.78);
    // 벽 부착형 얇은 스튜디오 흡음 패널: 브래킷 4개 + 오크 프레임 + 어두운 펠트 바탕
    for (let sy = 0; sy < 2; sy++) {
      for (let sz = -1; sz <= 1; sz += 2) {
        b.add("box", M, K.PALETTE.plum, cx - 0.06, 0.28 + sy * 1.16, cz + sz * 0.74, 0.14, 0.07, 0.1);
      }
    }
    b.add("box", M, K.PALETTE.woodDeep, cx, 0.87, cz, 0.12, 1.66, 1.76);
    b.add("box", M, K.PALETTE.plum, cx + 0.01, 0.87, cz, 0.13, 1.54, 1.64);
    // 전면(+X) 3x4 체커보드 민트·세이지 3D 흡음 폼 타일 12개
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        const even = (r + c) % 2 === 0;
        const py = 0.38 + r * 0.49;
        const pz = cz - 0.58 + c * 0.385;
        b.add("box", P, even ? K.PALETTE.mint : "#9CD1BE", cx + 0.09 + (even ? 0.02 : 0), py, pz, even ? 0.07 : 0.045, 0.42, 0.33);
      }
    }
    // 후면(-X) 세로 원목 음향 디퓨저 슬랫 5줄
    for (let i = 0; i < 5; i++) {
      b.add("box", M, K.PALETTE.woodWarm, cx - 0.075, 0.87, cz - 0.64 + i * 0.32, 0.035, 1.5, 0.12);
    }
    // 상단 데시벨 센서 바 + LED 3개 + 4모서리 브라스 고정 나사
    b.add("box", M, K.PALETTE.plum, cx + 0.02, 1.72, cz, 0.16, 0.08, 0.34);
    b.add("ball", G, K.PALETTE.mint, cx + 0.1, 1.72, cz - 0.09, 0.038, 0.038, 0.038);
    b.add("ball", G, K.PALETTE.mint, cx + 0.1, 1.72, cz, 0.038, 0.038, 0.038);
    b.add("ball", G, K.PALETTE.butter, cx + 0.1, 1.72, cz + 0.09, 0.038, 0.038, 0.038);
    for (let sy = -1; sy <= 1; sy += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        b.add("disc", M, K.PALETTE.butter, cx + 0.07, 0.87 + sy * 0.77, cz + sz * 0.82, 0.055, 0.015, 0.055, 0, 0, Math.PI / 2);
      }
    }
  },

  partition(b, cx, cz, w, d, M, P, K, season) {
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.72, 1.82);
    // 이동식 자립 칸막이: T자형 다리 2개 + 바퀴 4개
    for (let sz = -1; sz <= 1; sz += 2) {
      b.add("box", M, K.PALETTE.cream, cx, 0.075, cz + sz * 0.66, 0.66, 0.06, 0.14);
      for (let sx = -1; sx <= 1; sx += 2) {
        b.add("cyl", M, K.PALETTE.plum, cx + sx * 0.26, 0.03, cz + sz * 0.66, 0.07, 0.06, 0.07);
      }
    }
    // 크림 알루미늄 외곽 프레임 (기둥 2 + 상하/중간 가로대 3)
    b.add("pill", M, K.PALETTE.cream, cx, 0.88, cz - 0.82, 0.12, 1.62, 0.12);
    b.add("pill", M, K.PALETTE.cream, cx, 0.88, cz + 0.82, 0.12, 1.62, 0.12);
    b.add("box", M, K.PALETTE.cream, cx, 0.14, cz, 0.14, 0.08, 1.68);
    b.add("box", M, K.PALETTE.cream, cx, 1.18, cz, 0.15, 0.07, 1.66);
    b.add("box", M, K.PALETTE.cream, cx, 1.68, cz, 0.14, 0.08, 1.68);
    // 하단 파스텔 핑크 패브릭 흡음 보드 + 세로 퀼팅 리브 4줄
    b.add("box", P, "#F4B8CC", cx, 0.66, cz, 0.12, 0.96, 1.56);
    for (let i = 0; i < 4; i++) {
      b.add("pill", P, "#F7CAD9", cx, 0.66, cz - 0.54 + i * 0.36, 0.15, 0.86, 0.16);
    }
    // 측면 크림 수납 포켓 + 노란 안내지
    b.add("box", P, K.PALETTE.cream, cx + 0.09, 0.78, cz - 0.32, 0.05, 0.24, 0.3);
    b.add("box", P, K.PALETTE.butter, cx + 0.095, 0.9, cz - 0.32, 0.025, 0.14, 0.22);
    // 상단 반투명 유리창 + 세로 창살 2개
    b.add("box", GL, "#DFF3FB", cx, 1.43, cz, 0.05, 0.42, 1.54);
    b.add("box", M, K.PALETTE.cream, cx, 1.43, cz - 0.48, 0.08, 0.42, 0.05);
    b.add("box", M, K.PALETTE.cream, cx, 1.43, cz + 0.48, 0.08, 0.42, 0.05);
    // 상단 레일에 걸린 미니 화분 포인트
    b.add("cyl", M, K.PALETTE.white, cx, 1.75, cz + 0.5, 0.16, 0.12, 0.16);
    b.add("bush", P, K.PALETTE.leaf, cx, 1.84, cz + 0.5, 0.2, 0.14, 0.2);
  },

  partition2(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.84, 1.86);
    // 두껍고 고급스러운 프리미엄 방음 파티션: 월넛 중량 받침대 + 골드 칼라
    b.add("box", M, "#8C624A", cx, 0.06, cz, 0.62, 0.12, 1.8);
    b.add("box", M, "#F2C96B", cx, 0.145, cz, 0.48, 0.05, 1.74);
    // 두꺼운 라벤더 벨벳 흡음 코어 + 플루티드 세로 리브 5줄
    b.add("box", P, "#B5A0D0", cx, 0.6, cz, 0.34, 0.86, 1.66);
    for (let i = 0; i < 5; i++) {
      b.add("pill", P, K.PALETTE.lavender, cx, 0.6, cz - 0.56 + i * 0.28, 0.39, 0.78, 0.2);
    }
    // 좌우 두꺼운 월넛 기둥 + 골드 기둥머리 + 중간 월넛/골드 허리선
    for (let sz = -1; sz <= 1; sz += 2) {
      b.add("box", M, "#A97E5D", cx, 0.92, cz + sz * 0.8, 0.4, 1.52, 0.16);
      b.add("box", M, "#F2C96B", cx, 1.6, cz + sz * 0.8, 0.42, 0.045, 0.18);
    }
    b.add("box", M, "#A97E5D", cx, 1.06, cz, 0.42, 0.09, 1.76);
    b.add("box", M, "#F2C96B", cx, 1.06, cz, 0.435, 0.025, 1.72);
    b.add("star", M, K.PALETTE.butter, cx + 0.225, 1.06, cz, 0.11, 0.11, 0.02, Math.PI / 2, 0, 0);
    // 상단 이중 방음 유리창 + 내부 원목 음향 루버 3개 + 골드 창틀
    b.add("box", GL, K.PALETTE.sky, cx - 0.11, 1.35, cz, 0.035, 0.48, 1.44);
    b.add("box", GL, K.PALETTE.sky, cx + 0.11, 1.35, cz, 0.035, 0.48, 1.44);
    for (let i = -1; i <= 1; i++) {
      b.add("box", M, K.PALETTE.woodWarm, cx, 1.35, cz + i * 0.38, 0.12, 0.46, 0.06);
    }
    b.add("box", M, "#F2C96B", cx, 1.12, cz, 0.34, 0.035, 1.48);
    b.add("box", M, "#F2C96B", cx, 1.58, cz, 0.34, 0.035, 1.48);
    // 상단 월넛 크라운 몰딩 + 골드 캡 + 양면 무드 간접등 라인
    b.add("box", M, "#8C624A", cx, 1.66, cz, 0.44, 0.1, 1.82);
    b.add("box", M, "#F2C96B", cx, 1.73, cz, 0.38, 0.04, 1.74);
    b.add("pill", G, "#FFF2C2", cx - 0.19, 1.6, cz, 0.035, 1.48, 0.035, 0, Math.PI / 2, 0);
    b.add("pill", G, "#FFF2C2", cx + 0.19, 1.6, cz, 0.035, 1.48, 0.035, 0, Math.PI / 2, 0);
  },

  white_noise(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.78, 0.78);
    // 낮은 3발 원목 스툴 받침 + 바닥 감긴 전원선
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3 + 0.4;
      b.add("cyl", M, K.PALETTE.woodDeep, cx + Math.cos(a) * 0.22, 0.11, cz + Math.sin(a) * 0.22, 0.055, 0.22, 0.055, -a, 0.14, 0);
    }
    b.add("disc", M, K.PALETTE.woodWarm, cx, 0.22, cz, 0.66, 0.05, 0.66);
    b.add("ring", M, K.PALETTE.plum, cx - 0.14, 0.03, cz - 0.12, 0.18, 0.18, 0.14, 0, Math.PI / 2, 0);
    // 크림·라벤더 원통형 화이트노이즈 본체 + 무드등 링 + 패브릭 스피커 망
    const mx = cx - 0.05;
    b.add("cyl", M, K.PALETTE.cream, mx, 0.33, cz, 0.46, 0.16, 0.46);
    b.add("ring", G, "#D4F4E7", mx, 0.41, cz, 0.47, 0.47, 0.2, 0, Math.PI / 2, 0);
    b.add("cyl", P, K.PALETTE.lavender, mx, 0.46, cz, 0.44, 0.09, 0.44);
    b.add("dome", P, "#D8C9EE", mx, 0.5, cz, 0.42, 0.06, 0.42);
    // 상단 볼륨 노브 + 사운드 프리셋 버튼 4개 + 전면 파형 표시등
    b.add("cyl", M, K.PALETTE.white, mx, 0.555, cz, 0.12, 0.04, 0.12);
    b.add("ball", M, K.PALETTE.butter, mx + 0.03, 0.578, cz + 0.02, 0.025, 0.018, 0.025);
    const pCols = [K.PALETTE.sky, K.PALETTE.mint, K.PALETTE.pink, K.PALETTE.butter];
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      b.add("dome", M, pCols[i], mx + Math.cos(a) * 0.14, 0.53, cz + Math.sin(a) * 0.14, 0.055, 0.025, 0.055);
    }
    b.add("pill", G, K.PALETTE.sky, mx, 0.34, cz + 0.23, 0.025, 0.14, 0.025, 0, 0, Math.PI / 2);
    // 스툴 옆 미니 아로마 디퓨저 병 + 리드 스틱 2개
    b.add("cyl", M, K.PALETTE.pink, cx + 0.22, 0.3, cz + 0.1, 0.1, 0.11, 0.1);
    b.add("cyl", M, K.PALETTE.woodDeep, cx + 0.21, 0.4, cz + 0.09, 0.014, 0.14, 0.014, 0, 0, 0.2);
    b.add("cyl", M, K.PALETTE.woodDeep, cx + 0.24, 0.4, cz + 0.11, 0.014, 0.14, 0.014, 0, 0, -0.2);
  },

  air_purifier(b, cx, cz, w, d, M, P, K, season) {
    const G = M === "std" ? "glow" : M;
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz, 0.85, 0.85);
    // 하부 플럼 받침 + 360도 크림 흡기 드럼 + 흡기 슬롯 6개
    b.add("disc", M, K.PALETTE.plum, cx, 0.03, cz, 0.62, 0.06, 0.62);
    b.add("cyl", M, K.PALETTE.cream, cx, 0.32, cz, 0.66, 0.52, 0.66);
    for (let i = 0; i < 6; i++) {
      const a = -0.9 + i * 0.36;
      b.add("pill", M, "#D8CFC7", cx + Math.sin(a) * 0.33, 0.32, cz + Math.cos(a) * 0.33, 0.03, 0.36, 0.025, a, 0, 0);
    }
    // 전면 HEPA 필터 확인용 유리창 + 내부 민트 필터
    b.add("box", P, K.PALETTE.mint, cx, 0.32, cz + 0.315, 0.22, 0.28, 0.04);
    b.add("box", GL, "#DFF3FB", cx, 0.32, cz + 0.34, 0.26, 0.32, 0.025);
    // 중앙 공기질 발광 링 칼라 + 상단 크림 타워 + 원형 터치 디스플레이
    b.add("cyl", M, K.PALETTE.plum, cx, 0.61, cz, 0.58, 0.08, 0.58);
    b.add("ring", G, "#A8F0D8", cx, 0.61, cz, 0.64, 0.64, 0.22, 0, Math.PI / 2, 0);
    b.add("cyl", M, K.PALETTE.white, cx, 0.82, cz, 0.62, 0.34, 0.62);
    b.add("disc", M, K.PALETTE.plum, cx, 0.82, cz + 0.31, 0.24, 0.03, 0.24, 0, Math.PI / 2, 0);
    b.add("ring", G, "#9EE6FA", cx, 0.82, cz + 0.328, 0.16, 0.16, 0.16);
    b.add("ball", G, K.PALETTE.mint, cx, 0.82, cz + 0.328, 0.055, 0.055, 0.04);
    // 상단 토출 그릴 + 기울어진 클린 부스터 팬 + 발광 링 + 측면 가죽 손잡이
    b.add("ring", M, K.PALETTE.mint, cx, 0.99, cz, 0.62, 0.62, 0.22, 0, Math.PI / 2, 0);
    b.add("disc", M, K.PALETTE.plum, cx, 0.995, cz, 0.52, 0.035, 0.52);
    b.add("cyl", M, K.PALETTE.cream, cx, 1.045, cz, 0.08, 0.1, 0.08);
    b.add("disc", M, K.PALETTE.white, cx, 1.1, cz, 0.48, 0.055, 0.48, 0, 0.18, 0);
    b.add("ring", G, "#BFE6F5", cx, 1.132, cz + 0.005, 0.42, 0.42, 0.18, 0, Math.PI / 2 + 0.18, 0);
    for (let i = -1; i <= 1; i++) {
      b.add("pill", M, K.PALETTE.sky, cx, 1.13, cz + i * 0.1, 0.025, 0.32, 0.025, 0, 0.18, Math.PI / 2);
    }
    b.add("band", P, "#D6AA88", cx + 0.32, 0.84, cz, 0.16, 0.16, 0.14, 0, 0, -Math.PI / 2);
  },
```
