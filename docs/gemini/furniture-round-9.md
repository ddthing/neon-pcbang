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

## 이번 차수 대상 — 9차 「등급 가구 — 명소·지역 대표」 (8종)

| id | 이름 | 바닥 칸 (가로×깊이) | 높이 | 게임 속 설명 |
|---|---|---|---|---|
| `rk_hotspot_photo_wall` | 파스텔 플라워 포토월 | 2×1 | 1.95 | 꽃 아치와 은은한 후광 링이 반짝이는 인증샷 포토존 |
| `rk_hotspot_plush_claw` | 미니 봉제인형 쇼케이스 | 1×1 | 1.7 | 귀여운 토끼·곰돌이 마스코트 인형이 담긴 유리 장식장 |
| `rk_hotspot_balloon_arch` | 명소 풍선 기둥 스탠드 | 2×1 | 2.34 | 몽글몽글 파스텔 풍선이 무지개처럼 이어진 축제 게이트 |
| `rk_hotspot_snack_island` | 디저트 케이크 쇼케이스 | 2×1 | 1.34 | 딸기 케이크와 마카롱이 진열된 파스텔 유리 디저트 쇼케이스 |
| `rk_landmark_trophy_case` | 지역 대표 트로피 진열탑 | 1×1 | 1.95 | 스포트라이트를 받는 우승컵과 별빛 엠블럼이 빛나는 진열탑 |
| `rk_landmark_ring_booth` | 스트리머 링라이트 촬영대 | 1×1 | 2.12 | 동그란 화이트 링 조명과 방송용 카메라가 장착된 스튜디오 스탠드 |
| `rk_landmark_lounge_pod` | 캡슐 돔 휴식 포드 | 2×2 | 1.8 | 방음 돔 지붕과 간접 무드등이 감싸는 프라이빗 캡슐 소파 |
| `rk_landmark_banner_stand` | 지역 대표 엠블럼 배너 | 1×1 | 2.28 | 금빛 별 장식과 라벤더 페넌트가 드리워진 공식 인증 배너 |

### 등급 가구만 다른 점 — 꼭 읽기

- 가게 등급이 오르면 받는 **등급 보상 가구**다. 이 등급 가구의 지금 모델도 예전에 제미나이가 만들었다. 이번에는 다른 차수에서 만든 가구들과 같은 수준(단차·소품·윗면)으로 한 번 더 다듬는다.
- 함수 모양은 다른 가구와 똑같다: `rk_alley_chalkboard(b, cx, cz, w, d, M, P, K, season)`. 바닥 칸 안에 들어가고 앞 = +Z.
- 아래 지금 코드는 등급 가구 전용 파일의 `switch` 조각이라 이름이 조금 다르다. 새 코드에서는 이렇게 바꿔 쓴다:
  - `C.색이름` → 아래 색 값을 직접 쓰거나 `K.PALETTE`
  - `shadow(b, x, z, w, d)` → `K.softShadow(b, x, z, w, d)`
  - `box(b, 색, x, z, w, h, d, y0, ry, M)` → `K.boxAt(b, 색, x, z, w, h, d, y0, ry, null, M)` (**pick·mat 자리 순서가 다르다**)
  - `isStd` → `M === "std"`
  - `G`·`GL`은 지시서와 같다.
- `C` 색 값: cream `#F7EFE5` · woodWarm `#E6CCB2` · woodDeep `#C89F7B` · wall `#FFF8F0` · lavender `#C8B6E2` · lavenderDeep `#A58FCC` · pink `#F4C2D7` · pinkDeep `#E295B4` · mint `#B8E0D2` · mintDeep `#84BA9F` · butter `#F7D478` · gold `#E8BC5D` · peach `#F6C9A8` · sky `#CFE6F5` · skyDeep `#95C3E2` · plum `#5E5370` · ink `#4A3A48` · leaf `#A8D5B9` · leafDeep `#85BE9E` · white `#FFFDF8`
- 같은 등급 4종은 한 세트로 보이게 색·재료를 맞춘다. 등급이 높을수록 더 화려하고 고급스럽게.
- 이번 등급 테마:
  - 명소: 사진 찍고 싶은 포토스팟. 플라워 포토월·봉제인형 쇼케이스·풍선 기둥·케이크 쇼케이스. 파스텔·꽃·풍선.
  - 지역 대표: 크리에이터 스튜디오. 트로피 진열탑·링라이트 촬영대·캡슐 휴식 포드·엠블럼 배너. 금색 포인트·조명.

### 지금 코드 (참고용 — 이걸 더 풍성하게 다시 만든다)

지금 코드는 등급 가구 파일 `drawRankFurnitureModel` 안의 `switch` 조각이다 (`return true;`는 새 함수에선 뺀다, 이름 대응은 위 「등급 가구만 다른 점」). `PALETTE` = `K.PALETTE`, `boxAt` = `K.boxAt`, `softShadow` = `K.softShadow`, `plant` = `K.plant`.

```js
    case "rk_hotspot_photo_wall": {
      if (isStd) shadow(b, cx, cz, 1.86, 0.92);
      // 앞쪽 핑크 러그 + 아치형 파스텔 벽
      box(b, C.pink, cx, cz + 0.14, 1.56, 0.03, 0.62, 0, 0, P);
      box(b, C.cream, cx, cz - 0.18, 1.66, 1.24, 0.16, 0.04, 0, M);
      b.add("cyl", M, C.cream, cx, 1.28, cz - 0.18, 1.66, 0.16, 1.24, 0, Math.PI / 2);
      box(b, C.lavender, cx, cz - 0.09, 1.42, 1.06, 0.05, 0.14, 0, P);
      // 중앙 빛나는 후광 링 + 하트 포인트
      b.add("ring", G, "#FFF3CF", cx, 1.18, cz - 0.04, 0.86, 0.86, 0.86);
      b.add("heart", P, C.pink, cx, 1.18, cz - 0.02, 0.28, 0.28, 0.2);
      // 양쪽 덩굴 꽃 장식
      const blossoms = [[-0.64, 0.96, C.pink], [-0.56, 1.46, C.butter], [0, 1.76, C.lavender], [0.56, 1.46, C.pink], [0.64, 0.96, C.mint]];
      for (const [fx, fy, fcol] of blossoms) {
        b.add("bush", P, C.leaf, cx + fx, fy, cz - 0.05, 0.34, 0.28, 0.24);
        b.add("ball", P, fcol, cx + fx, fy + 0.04, cz + 0.05, 0.2, 0.2, 0.14);
      }
      return true;
    }

    case "rk_hotspot_plush_claw": {
      if (isStd) shadow(b, cx, cz, 0.96, 0.96);
      // 딸기우유 받침대 + 버터 테두리
      box(b, C.pink, cx, cz, 0.78, 0.68, 0.78, 0, 0, M);
      box(b, C.butter, cx, cz, 0.82, 0.08, 0.82, 0.66, 0, P);
      // 유리 쇼케이스 + 상단 지붕 + 집게 장식
      box(b, "#E8F7FF", cx, cz, 0.72, 0.72, 0.72, 0.74, 0, GL);
      box(b, C.lavender, cx, cz, 0.82, 0.12, 0.82, 1.46, 0, M);
      b.add("dome", P, C.pink, cx, 1.58, cz, 0.54, 0.24, 0.54);
      // 안에 놓인 방석 위 토끼·곰 봉제인형 미니어처
      b.add("disc", P, C.butter, cx, 0.76, cz, 0.58, 0.06, 0.58);
      // 토끼 인형
      b.add("ball", P, "#F7ECEE", cx - 0.15, 0.94, cz, 0.24, 0.22, 0.22);
      b.add("pill", P, "#F7ECEE", cx - 0.2, 1.12, cz, 0.07, 0.18, 0.07, 0, 0, 0.15);
      b.add("pill", P, "#F7ECEE", cx - 0.1, 1.12, cz, 0.07, 0.18, 0.07, 0, 0, -0.15);
      // 곰돌이 인형
      b.add("ball", P, "#C4A68D", cx + 0.16, 0.92, cz + 0.04, 0.24, 0.22, 0.22);
      b.add("ball", P, "#C4A68D", cx + 0.08, 1.04, cz + 0.04, 0.09, 0.09, 0.07);
      b.add("ball", P, "#C4A68D", cx + 0.24, 1.04, cz + 0.04, 0.09, 0.09, 0.07);
      return true;
    }

    case "rk_hotspot_balloon_arch": {
      if (isStd) shadow(b, cx, cz, 1.88, 0.82);
      for (const sx of [-0.76, 0.76]) {
        b.add("disc", M, C.cream, cx + sx, 0.06, cz, 0.42, 0.12, 0.42);
        b.add("cyl", M, C.gold, cx + sx, 0.52, cz, 0.07, 0.9, 0.07);
      }
      const bCols = [C.pink, C.butter, C.mint, C.lavender, C.sky, C.pink, C.butter, C.mint, C.lavender, C.sky, C.pink];
      for (let i = 0; i < 11; i++) {
        const a = Math.PI - (i / 10) * Math.PI;
        const bx = cx + Math.cos(a) * 0.76;
        const by = 0.98 + Math.sin(a) * 0.94;
        const s = 0.34 + (i % 2) * 0.05;
        b.add("ball", P, bCols[i], bx, by, cz + (i % 2 ? 0.03 : -0.03), s, s * 1.08, s);
      }
      // 양쪽 기둥 리본 장식
      for (const sx of [-0.76, 0.76]) b.add("heart", P, C.pink, cx + sx, 0.76, cz + 0.16, 0.24, 0.24, 0.16);
      return true;
    }

    case "rk_hotspot_snack_island": {
      if (isStd) shadow(b, cx, cz, 1.78, 0.88);
      // 민트 하부장 + 크림 트림
      box(b, C.mint, cx, cz, 1.62, 0.56, 0.72, 0, 0, M);
      box(b, C.cream, cx, cz + 0.37, 1.46, 0.4, 0.03, 0.08, 0, P);
      // 유리 상단 쇼케이스 + 내부 진열 선반 2단 + 상단 조명
      box(b, "#E8F7FF", cx, cz, 1.58, 0.68, 0.68, 0.56, 0, GL);
      box(b, C.white, cx, cz, 1.48, 0.04, 0.56, 0.6, 0, M);
      box(b, C.white, cx, cz - 0.04, 1.48, 0.04, 0.48, 0.92, 0, M);
      box(b, "#FFF6DC", cx, cz, 1.44, 0.05, 0.12, 1.24, 0, G);
      // 1층 케이크 2종 + 2층 푸딩/마카롱
      b.add("cyl", P, C.cream, cx - 0.42, 0.72, cz, 0.3, 0.16, 0.3);
      b.add("ball", P, C.pinkDeep, cx - 0.42, 0.82, cz, 0.09, 0.09, 0.09);
      b.add("cyl", P, C.pink, cx + 0.02, 0.72, cz, 0.32, 0.18, 0.32);
      b.add("ball", P, C.white, cx + 0.02, 0.83, cz, 0.12, 0.07, 0.12);
      b.add("dome", P, C.butter, cx + 0.46, 0.66, cz, 0.24, 0.18, 0.24);
      for (let i = 0; i < 4; i++) {
        b.add("disc", P, [C.pink, C.mint, C.lavender, C.butter][i], cx - 0.45 + i * 0.3, 1.0, cz - 0.04, 0.18, 0.1, 0.18);
      }
      return true;
    }

    case "rk_landmark_trophy_case": {
      if (isStd) shadow(b, cx, cz, 0.96, 0.96);
      // 월넛+골드 2단 받침대
      box(b, C.plum, cx, cz, 0.8, 0.64, 0.8, 0, 0, M);
      box(b, C.gold, cx, cz, 0.84, 0.07, 0.84, 0.62, 0, P);
      // 유리 타워 + 스포트라이트 바닥 + 대형 골드 우승 트로피
      box(b, "#E8F7FF", cx, cz, 0.72, 0.96, 0.72, 0.7, 0, GL);
      b.add("disc", G, "#FFF3C4", cx, 0.72, cz, 0.46, 0.03, 0.46);
      b.add("cyl", P, C.gold, cx, 0.84, cz, 0.24, 0.14, 0.24);
      b.add("cyl", P, C.butter, cx, 1.06, cz, 0.32, 0.3, 0.32);
      b.add("ring", P, C.gold, cx - 0.2, 1.08, cz, 0.18, 0.18, 0.18);
      b.add("ring", P, C.gold, cx + 0.2, 1.08, cz, 0.18, 0.18, 0.18);
      // 상단 코니스 + 별빛 문장
      box(b, C.plum, cx, cz, 0.82, 0.1, 0.82, 1.66, 0, M);
      b.add("star", G, C.butter, cx, 1.85, cz, 0.32, 0.32, 0.16);
      return true;
    }

    case "rk_landmark_ring_booth": {
      if (isStd) shadow(b, cx, cz, 0.92, 0.92);
      b.add("disc", P, C.lavender, cx, 0.02, cz, 0.86, 0.03, 0.86);
      // 3발 삼각대 다리
      for (let i = 0; i < 3; i++) {
        const a = i * ((Math.PI * 2) / 3) + 0.5;
        b.add("cyl", M, C.plum, cx + Math.sin(a) * 0.16, 0.34, cz + Math.cos(a) * 0.16, 0.05, 0.72, 0.05, -a, 0.36);
      }
      // 중앙 스탠드 봉 + 거대 발광 링라이트 + 중앙 카메라
      b.add("cyl", M, C.plum, cx, 0.92, cz, 0.06, 0.82, 0.06);
      b.add("ring", G, C.white, cx, 1.48, cz, 0.76, 0.76, 0.76);
      b.add("ring", P, C.pink, cx, 1.48, cz - 0.03, 0.82, 0.82, 0.56);
      b.add("box", P, C.mint, cx, 1.46, cz, 0.18, 0.24, 0.1);
      b.add("cyl", M, C.plum, cx, 1.48, cz + 0.07, 0.09, 0.05, 0.09, 0, Math.PI / 2);
      return true;
    }

    case "rk_landmark_lounge_pod": {
      if (isStd) shadow(b, cx, cz, 1.82, 1.82);
      // 둥근 우드 플랫폼 + 앞트임 C자 캡슐 쉘 + 포근한 반구 돔 캐노피 (내부 소파가 정면에서 한눈에 보이게)
      b.add("disc", M, C.woodWarm, cx, 0.07, cz, 1.68, 0.14, 1.68);
      b.add("box", P, C.lavender, cx, 0.66, cz - 0.56, 1.26, 0.96, 0.24);
      for (const sx of [-0.62, 0.62]) {
        b.add("box", P, C.lavender, cx + sx, 0.62, cz - 0.16, 0.22, 0.88, 0.92);
      }
      // 앞쪽 포근한 크림 시트 + 버터·로즈 쿠션 + 내부 간접 조명 띠
      b.add("disc", P, C.cream, cx, 0.24, cz + 0.04, 1.18, 0.18, 1.06);
      b.add("ball", P, C.butter, cx - 0.26, 0.46, cz - 0.28, 0.34, 0.28, 0.24, 0.2);
      b.add("ball", P, C.pink, cx + 0.24, 0.46, cz - 0.28, 0.34, 0.28, 0.24, -0.2);
      b.add("dome", P, C.lavenderDeep, cx, 1.18, cz - 0.08, 1.56, 1.14, 1.54);
      b.add("ring", G, "#FFF3CF", cx, 1.14, cz + 0.02, 1.34, 1.34, 0.56, 0, Math.PI / 2);
      // 사이드 작은 트레이
      b.add("cyl", M, C.woodDeep, cx + 0.64, 0.26, cz + 0.44, 0.08, 0.36, 0.08);
      b.add("disc", P, C.white, cx + 0.64, 0.46, cz + 0.44, 0.36, 0.05, 0.36);
      return true;
    }

    case "rk_landmark_banner_stand": {
      if (isStd) shadow(b, cx, cz, 0.78, 0.78);
      b.add("disc", M, C.cream, cx, 0.06, cz, 0.62, 0.12, 0.62);
      b.add("disc", P, C.gold, cx, 0.14, cz, 0.44, 0.07, 0.44);
      b.add("cyl", M, C.gold, cx, 1.04, cz - 0.06, 0.07, 1.84, 0.07);
      b.add("cyl", M, C.gold, cx, 1.72, cz + 0.02, 0.06, 0.76, 0.06, 0, 0, Math.PI / 2);
      // 드리워진 배너 천 + 뾰족 끝 + 별 문장
      b.add("box", P, C.lavender, cx, 1.24, cz + 0.04, 0.62, 0.94, 0.06);
      b.add("earCat", P, C.lavender, cx, 0.68, cz + 0.04, 0.58, 0.32, 0.14, 0, 0, Math.PI);
      b.add("star", G, C.butter, cx, 1.3, cz + 0.09, 0.36, 0.36, 0.12);
      b.add("star", P, C.gold, cx, 2.0, cz - 0.06, 0.26, 0.26, 0.18);
      return true;
    }
```
