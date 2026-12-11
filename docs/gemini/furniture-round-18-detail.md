# 가구 부품 디테일 보강 지시서 — 18차 (웹 제미나이용)

길모퉁이 PC방 타이쿤 가구 6종에 **부품 디테일**(손잡이·다리·테두리·박음선)을 더한다. 사용자 평가: 「가구가 로우폴리라 밋밋하고 풍부해 보이지 않는다」. 모양은 지금 그대로 두고, 가까이서 봤을 때 만든 사람의 손길이 느껴지는 작은 부품을 얹는 차수다.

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

## 이번 차수 대상 — 18차 「부품 디테일」 (6종)

| id | 이름 | 바닥 칸 (가로×깊이) | 높이 | 게임 속 설명 |
|---|---|---|---|---|
| `rest_sofa` | 휴게실 소파 | 2×1 | 0.95 | 알바가 쉬는 소파 |
| `massage_chair` | 안마의자석 | 2×2 | 1.25 | 손님이 앉는 안마의자 |
| `vending` | 파스텔 자판기 | 1×2 | 1.75 | 음료 자판기 |
| `partition` | 방음 파티션 | 1×2 | 1.72 | 구역 사이 방음 칸막이 |
| `snack_table` | 먹자리 원형 테이블 | 2.5×1.25 | 1.15 | 높은 원형 테이블 + 스툴 2개 (매장에 4세트) |
| `lounge_sofa` | 3층 라운지 소파 | 2.6×0.9 | 0.9 | 대기 라운지 소파. `o.hex` = 소파 색 (연보라·연분홍) |

### 이번 차수만 다른 점 — 꼭 읽기

**1. 새로 다시 만드는 것이 아니다.** 지금 코드의 실루엣·색·크기·부품 배치를 그대로 두고 **부품만 더한다**. 지금 있는 부품은 지우지 않는다(겹쳐서 가려지는 것만 정리 가능).

**2. 더할 부품 (가구마다 4~8개, 대상별 아이디어는 아래 표)**
- **손잡이·버튼**: 서랍 손잡이, 자판기 꺼내는 칸 덮개 손잡이, 동전 넣는 곳. `pill`·`band`·`dome`을 작게.
- **다리·발**: 끝이 둥근 다리 캡(`dome`), 다리 사이 가로대, 바닥 고무발.
- **테두리·단차**: 윗판 가장자리의 한 톤 진한 얇은 띠(두께 0.02~0.04), 아랫단 걸레받이.
- **박음선·단추(쿠션)**: 쿠션 가운데 단추(`dome` 지름 0.06~0.08, 한 톤 진한 색), 쿠션 가장자리 파이핑(얇은 `pill`을 눕혀 테두리에).
- 소품은 이번에 더하지 않는다 (지난 차수에 충분하다). 부품만.

**3. 결(텍스처)은 게임이 자동으로 입힌다 — 선을 그려 흉내 내지 말 것.**
- 게임이 이번에 가구에 **옅은 손그림 결**을 입혔다. 규칙:
  - `M` 재질 + **나무 색**(주황·갈색 계열, 명도 30~86%, 채도 18~70%. 예: `#E6CCB2` `#C89F7B` `#B58A68` `#D6B08C`) → 나뭇결이 자동으로 생긴다.
  - `P` 재질 → 천 짜임이 자동으로 생긴다 (초록 잎은 빼고).
- 그러니 **나무 부품은 나무 색으로, 천 부품은 `P`로** 칠하면 된다. 얇은 상자로 나뭇결·천 무늬 선을 긋지 않는다 (겹쳐서 지저분해진다).
- 나무가 아닌 부품(금속 다리, 플라스틱 버튼)은 나무 색 범위를 피한다. 예: 금속은 `#B8B4C8` 같은 보라 기 도는 회색.

**4. 아류·카피 금지 (사용자 절대 조건).** 다른 게임(동물의 숲 등) 가구의 디자인·색감·장식을 따라 하지 않는다. 이 게임의 NDS 소프트 로우폴리 봉제인형 결과 지금 팔레트를 그대로 쓴다.

**5. 성능**: 위 6절 상한(≤45)에 더해, **가구 하나당 더하는 `b.add`는 8개 이하**. 특히 `snack_table`은 매장에 4세트가 깔리니 **4개 이하**. 새 도형 이름은 쓰지 않는다(위 표 도형만).

| id | 더할 부품 아이디어 |
|---|---|
| `rest_sofa` | 등받이·앉는 쿠션 단추 2~4개, 앞단 파이핑, 둥근 나무 다리 캡 |
| `massage_chair` | 팔걸이 리모컨 버튼 2개, 발받침 테두리 띠, 등받이 박음선 단추 |
| `vending` | 꺼내는 칸 덮개 손잡이, 동전 투입구, 버튼판 테두리, 바닥 고무발 4개 |
| `partition` | 위쪽 테두리 캡, 패널 사이 이음 띠, 바닥 받침 발 |
| `snack_table` | 상판 가장자리 진한 띠, 스툴 발받침 고리(`ring` 눕혀서) — 4개 이하 |
| `lounge_sofa` | 쿠션 단추, 앞단 파이핑, 팔걸이 끝 단차 |

- 결과는 `const MODELS = { rest_sofa(...) {...}, massage_chair(...) {...}, vending(...) {...}, partition(...) {...}, snack_table(...) {...}, lounge_sofa(...) {...} }`.
- 코드 블록 다음에 가구마다 한 줄씩 「더한 부품과 b.add 개수(전→후)」를 적는다. 예: `rest_sofa — 단추 4·파이핑 1·다리 캡 2 (18→25)`.

### 지금 코드 (이 위에 부품만 더한다)

```js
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
    b.add("box", G, "#EEF8FF", cx - 0.1, 1.08, vz + 0.335, 0.54, 0.88, 0.06); // 몸통 앞면(vz+0.36)보다 5mm 앞, 선반 띠(vz+0.375)보다 뒤 — 같은 면이면 깜빡인다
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

  snack_table(b, cx, cz, w, d, M, P, K, season) {
    const GL = M === "std" ? "glass" : M;
    if (M === "std") K.softShadow(b, cx, cz, 1.15, 1.15, 0.02);
    // 높은 원형 비스트로 테이블 (2단 원목 받침 · 브라스 발판 링 · 원목 테두리 크림 상판)
    b.add("disc", M, "#A97E5D", cx, 0.025, cz, 0.62, 0.05, 0.62);
    b.add("disc", M, "#E6BE68", cx, 0.065, cz, 0.26, 0.04, 0.26);
    b.add("cyl", M, K.PALETTE.woodDeep, cx, 0.49, cz, 0.13, 0.84, 0.13);
    b.add("ring", M, "#E6BE68", cx, 0.22, cz, 0.48, 0.48, 0.18, 0, Math.PI / 2, 0);
    b.add("disc", M, "#B58A68", cx, 0.894, cz, 0.56, 0.04, 0.56);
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
```
