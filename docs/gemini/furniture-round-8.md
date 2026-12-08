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

## 이번 차수 대상 — 8차 「등급 가구 — 골목·동네」 (8종)

| id | 이름 | 바닥 칸 (가로×깊이) | 높이 | 게임 속 설명 |
|---|---|---|---|---|
| `rk_alley_chalkboard` | 골목 입간판 칠판 | 1×1 | 1.35 | 오늘의 요금과 라면 메뉴를 분필로 적어 둔 A형 입간판 |
| `rk_alley_milk_crate` | 레트로 우유박스 스툴 | 1×1 | 0.68 | 폭신한 버터 방석을 얹은 감성 골목 우유상자 의자 |
| `rk_alley_comic_rack` | 회전 만화책 거치대 | 1×1 | 1.72 | 추억의 만화책과 게임 공략집이 꽂힌 3단 회전 스탠드 |
| `rk_alley_retro_fan` | 빈티지 민트 선풍기 | 1×1 | 1.32 | 동글동글 민트빛 둥근 안전망이 돋보이는 스탠드 선풍기 |
| `rk_town_noticeboard` | 동네 코르크 소식판 | 2×1 | 1.65 | 파티원 모집 쪽지와 단골 사진이 빼곡한 원목 게시판 |
| `rk_town_coffee_cart` | 우드 드립 커피 카트 | 2×1 | 1.22 | 드리퍼와 파스텔 머그잔, 쿠키 단지가 실린 2단 이동식 카트 |
| `rk_town_wood_bench` | 쿠션 원목 대기 벤치 | 2×1 | 0.98 | 말차 민트 패드와 포근한 쿠션 두 개가 놓인 2인용 원목 벤치 |
| `rk_town_pendant_arch` | 동네 펜던트 조명 아치 | 2×1 | 2.05 | 파스텔 갓등 3개가 따스하게 매달린 아지트 나무 아치 |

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
- 등급마다 테마가 있다:
  - 골목: 레트로 골목길. 나무·우유박스·만화책·민트 선풍기.
  - 동네: 아늑한 동네 카페. 코르크판·드립 커피·원목 벤치·펜던트 조명.
- 같은 등급 4종은 한 세트로 보이게 색·재료를 맞춘다.

### 지금 코드 (참고용 — 이걸 더 풍성하게 다시 만든다)

지금 코드는 `furnitureModel(b, itemId, cx, cz, w, d, M, P)` 안의 `switch` 조각이다. `PALETTE` = `K.PALETTE`, `boxAt` = `K.boxAt`, `softShadow` = `K.softShadow`, `plant` = `K.plant`.

```js
    case "rk_alley_chalkboard": {
      if (isStd) shadow(b, cx, cz, 0.85, 0.72);
      // A형 앞/뒤 원목 다리 프레임
      for (const sx of [-0.32, 0.32]) {
        b.add("box", M, C.woodDeep, cx + sx, 0.58, cz + 0.14, 0.08, 1.18, 0.08, 0, -0.18);
        b.add("box", M, C.woodDeep, cx + sx, 0.58, cz - 0.14, 0.08, 1.18, 0.08, 0, 0.18);
      }
      // 상단 힌지 가로대 + 앞쪽 원목 테두리 + 칠판면
      b.add("box", M, C.woodWarm, cx, 1.18, cz, 0.78, 0.09, 0.14);
      b.add("box", M, C.woodWarm, cx, 0.76, cz + 0.12, 0.72, 0.74, 0.06, 0, -0.18);
      b.add("box", M, C.plum, cx, 0.76, cz + 0.155, 0.58, 0.6, 0.03, 0, -0.18);
      // 분필 받침대 & 컬러 분필 2개
      b.add("box", M, C.woodDeep, cx, 0.4, cz + 0.24, 0.66, 0.05, 0.1, 0, -0.18);
      b.add("cyl", P, C.pink, cx - 0.14, 0.435, cz + 0.25, 0.035, 0.1, 0.035, 0, 0, Math.PI / 2);
      b.add("cyl", P, C.white, cx + 0.12, 0.435, cz + 0.25, 0.035, 0.1, 0.035, 0, 0, Math.PI / 2);
      // 분필 낙서: 위쪽 별 + 메뉴 3줄
      b.add("star", P, C.butter, cx - 0.16, 0.94, cz + 0.14, 0.16, 0.16, 0.05, 0, -0.18);
      b.add("box", P, C.pink, cx + 0.08, 0.94, cz + 0.14, 0.26, 0.045, 0.02, 0, -0.18);
      b.add("box", P, C.mint, cx, 0.78, cz + 0.17, 0.42, 0.045, 0.02, 0, -0.18);
      b.add("box", P, C.butter, cx - 0.04, 0.64, cz + 0.195, 0.34, 0.045, 0.02, 0, -0.18);
      return true;
    }

    case "rk_alley_milk_crate": {
      if (isStd) shadow(b, cx, cz, 0.88, 0.88);
      // 민트 우유상자 틀 (바닥 + 모서리 4기둥 + 상하 테두리 띠)
      box(b, C.mintDeep, cx, cz, 0.68, 0.06, 0.68, 0, 0, M);
      box(b, C.mint, cx, cz, 0.62, 0.36, 0.62, 0.04, 0, M);
      for (const sx of [-0.31, 0.31]) for (const sz of [-0.31, 0.31]) {
        box(b, C.mint, cx + sx, cz + sz, 0.12, 0.44, 0.12, 0, 0, M);
      }
      box(b, C.mint, cx, cz + 0.32, 0.72, 0.1, 0.08, 0.34, 0, M);
      box(b, C.mint, cx, cz - 0.32, 0.72, 0.1, 0.08, 0.34, 0, M);
      box(b, C.mint, cx - 0.32, cz, 0.08, 0.1, 0.72, 0.34, 0, M);
      box(b, C.mint, cx + 0.32, cz, 0.08, 0.1, 0.72, 0.34, 0, M);
      // 위쪽 포근한 버터 방석 + 모서리 끈 매듭
      b.add("box", P, C.butter, cx, 0.52, cz, 0.76, 0.14, 0.76);
      b.add("disc", P, "#FCE59D", cx, 0.58, cz, 0.56, 0.06, 0.56);
      for (const sx of [-0.33, 0.33]) for (const sz of [-0.33, 0.33]) {
        b.add("ball", P, C.cream, cx + sx, 0.46, cz + sz, 0.08, 0.08, 0.08);
      }
      return true;
    }

    case "rk_alley_comic_rack": {
      if (isStd) shadow(b, cx, cz, 0.85, 0.85);
      // 둥근 원목 받침 + 중앙 기둥
      b.add("disc", M, C.woodDeep, cx, 0.04, cz, 0.68, 0.08, 0.68);
      b.add("cyl", M, C.cream, cx, 0.74, cz, 0.09, 1.38, 0.09);
      const cols = [C.pink, C.mint, C.butter, C.lavender];
      for (let tier = 0; tier < 3; tier++) {
        const ty = 0.38 + tier * 0.36;
        const rot = tier * 0.38;
        const cr = Math.cos(rot), sr = Math.sin(rot);
        b.add("box", M, C.woodWarm, cx, ty - 0.12, cz, 0.56, 0.05, 0.56, rot);
        b.add("box", M, C.plum, cx, ty + 0.02, cz, 0.36, 0.24, 0.36, rot);
        for (let k = 0; k < 4; k++) {
          const a = rot + k * (Math.PI / 2);
          const bx = cx + Math.sin(a) * 0.21, bz = cz + Math.cos(a) * 0.21;
          b.add("box", P, cols[(k + tier) % 4], bx, ty + 0.04, bz, 0.28, 0.26, 0.05, a);
        }
        void cr; void sr;
      }
      b.add("star", P, C.butter, cx, 1.48, cz, 0.26, 0.26, 0.18);
      return true;
    }

    case "rk_alley_retro_fan": {
      if (isStd) shadow(b, cx, cz, 0.78, 0.78);
      // 받침대 + 속도 버튼 3개 + 넥 폴
      b.add("disc", P, C.mint, cx, 0.05, cz, 0.58, 0.1, 0.58);
      b.add("disc", P, C.cream, cx, 0.105, cz, 0.42, 0.03, 0.42);
      for (let i = 0; i < 3; i++) {
        b.add("box", P, [C.pink, C.butter, C.white][i], cx - 0.1 + i * 0.1, 0.12, cz + 0.16, 0.06, 0.04, 0.07);
      }
      b.add("cyl", M, C.cream, cx, 0.48, cz - 0.04, 0.07, 0.74, 0.07);
      // 모터 헤드 + 원형 안전망 + 날개 3엽
      b.add("ball", P, C.mint, cx, 0.94, cz - 0.1, 0.28, 0.26, 0.34);
      b.add("ring", M, C.cream, cx, 0.94, cz + 0.06, 0.64, 0.64, 0.64);
      b.add("ring", M, C.mintDeep, cx, 0.94, cz + 0.1, 0.42, 0.42, 0.42);
      for (let i = 0; i < 3; i++) {
        const a = i * ((Math.PI * 2) / 3) + 0.3;
        b.add("box", P, C.white, cx + Math.cos(a) * 0.12, 0.94 + Math.sin(a) * 0.12, cz + 0.07, 0.22, 0.09, 0.03, 0, 0, a);
      }
      b.add("disc", P, C.butter, cx, 0.94, cz + 0.11, 0.14, 0.06, 0.14, 0, Math.PI / 2);
      return true;
    }

    // ── Tier 1: 동네 가게 — 동네 아지트 우드 세트 ──────────────────────

    case "rk_town_noticeboard": {
      if (isStd) shadow(b, cx, cz, 1.78, 0.76);
      // 양쪽 원목 다리 + 발판
      for (const sx of [-0.74, 0.74]) {
        box(b, C.woodDeep, cx + sx, cz, 0.14, 0.08, 0.58, 0, 0, M);
        box(b, C.woodDeep, cx + sx, cz, 0.1, 1.54, 0.1, 0.04, 0, M);
      }
      // 원목 보드 테두리 + 코르크 판 + 상단 헤더 명판
      box(b, C.woodWarm, cx, cz, 1.66, 0.92, 0.09, 0.62, 0, M);
      box(b, "#D9B08C", cx, cz + 0.03, 1.48, 0.76, 0.05, 0.7, 0, P);
      box(b, C.mint, cx, cz + 0.04, 0.64, 0.14, 0.08, 1.5, 0, P);
      // 전단지 5장 + 압정
      const flyers = [
        [-0.48, 1.24, C.white, 0.28, 0.28, 0.08, C.pink],
        [-0.1, 1.22, C.butter, 0.26, 0.3, -0.06, C.lavender],
        [0.34, 1.25, C.sky, 0.3, 0.24, 0.05, C.mintDeep],
        [-0.3, 0.88, C.pink, 0.32, 0.24, -0.05, C.butter],
        [0.24, 0.9, C.mint, 0.34, 0.26, 0.07, C.pinkDeep],
      ];
      for (const [fx, fy, fcol, fw, fh, rz, pin] of flyers) {
        b.add("box", P, fcol, cx + fx, fy, cz + 0.065, fw, fh, 0.02, 0, 0, rz);
        b.add("ball", P, pin, cx + fx, fy + fh * 0.34, cz + 0.085, 0.055, 0.055, 0.055);
      }
      return true;
    }

    case "rk_town_coffee_cart": {
      if (isStd) shadow(b, cx, cz, 1.72, 0.96);
      // 바퀴 4개 + 원목 프레임 4기둥
      for (const sx of [-0.66, 0.66]) for (const sz of [-0.28, 0.28]) {
        b.add("cyl", M, C.plum, cx + sx, 0.09, cz + sz, 0.18, 0.07, 0.18, 0, 0, Math.PI / 2);
        box(b, C.woodDeep, cx + sx, cz + sz, 0.08, 0.68, 0.08, 0.12, 0, M);
      }
      // 하단 선반 + 상단 우드 테이블
      box(b, C.woodWarm, cx, cz, 1.44, 0.06, 0.66, 0.28, 0, M);
      box(b, C.woodWarm, cx, cz, 1.54, 0.08, 0.74, 0.74, 0, M);
      // 왼쪽 손잡이 바
      box(b, C.cream, cx - 0.82, cz, 0.06, 0.06, 0.56, 0.88, 0, M);
      for (const sz of [-0.24, 0.24]) box(b, C.woodDeep, cx - 0.74, cz + sz, 0.18, 0.06, 0.06, 0.84, 0.3, M);
      // 아래 선반 원두 봉투 + 냅킨 통
      box(b, C.peach, cx - 0.32, cz, 0.26, 0.28, 0.18, 0.34, 0.2, P);
      box(b, C.white, cx + 0.28, cz, 0.3, 0.18, 0.24, 0.34, 0, P);
      // 위쪽 드립 주전자 + 유리 서버 + 머그 2개 + 유리 쿠키 단지
      b.add("cyl", P, C.mint, cx - 0.44, 0.96, cz - 0.06, 0.26, 0.28, 0.26);
      b.add("dome", P, C.cream, cx - 0.44, 1.1, cz - 0.06, 0.24, 0.1, 0.24);
      b.add("cyl", GL, "#DFF3FB", cx - 0.08, 0.92, cz + 0.08, 0.22, 0.22, 0.22);
      b.add("cyl", P, C.pink, cx + 0.22, 0.9, cz + 0.12, 0.15, 0.16, 0.15);
      b.add("cyl", P, C.butter, cx + 0.4, 0.9, cz - 0.1, 0.15, 0.16, 0.15);
      b.add("cyl", GL, "#FFF3DC", cx + 0.56, 0.97, cz + 0.06, 0.24, 0.3, 0.24);
      b.add("ball", P, C.woodDeep, cx + 0.56, 0.92, cz + 0.06, 0.14, 0.14, 0.14);
      return true;
    }

    case "rk_town_wood_bench": {
      if (isStd) shadow(b, cx, cz, 1.84, 0.92);
      // 다리 4개 + 좌판 + 등받이 + 팔걸이
      for (const sx of [-0.74, 0.74]) for (const sz of [-0.26, 0.26]) {
        box(b, C.woodDeep, cx + sx, cz + sz, 0.1, 0.38, 0.1, 0, 0, M);
      }
      box(b, C.woodWarm, cx, cz, 1.68, 0.08, 0.68, 0.34, 0, M);
      box(b, C.woodWarm, cx, cz - 0.31, 1.66, 0.48, 0.09, 0.44, 0, M);
      for (const sx of [-0.79, 0.79]) {
        box(b, C.woodDeep, cx + sx, cz, 0.1, 0.24, 0.64, 0.42, 0, M);
      }
      // 말차 민트 퀼팅 방석 + 핑크/버터 쿠션
      b.add("box", P, C.mint, cx, 0.48, cz + 0.02, 1.48, 0.12, 0.56);
      b.add("ball", P, C.pink, cx - 0.52, 0.66, cz - 0.14, 0.32, 0.32, 0.2, 0.15, 0, 0.2);
      b.add("ball", P, C.butter, cx + 0.5, 0.66, cz - 0.14, 0.32, 0.32, 0.2, -0.15, 0, -0.18);
      return true;
    }

    case "rk_town_pendant_arch": {
      if (isStd) shadow(b, cx, cz, 1.88, 0.78);
      // 좌우 기둥 + 플랜터 받침
      for (const sx of [-0.82, 0.82]) {
        box(b, C.woodDeep, cx + sx, cz, 0.34, 0.28, 0.34, 0, 0, M);
        box(b, C.woodWarm, cx + sx, cz, 0.12, 1.72, 0.12, 0.24, 0, M);
      }
      // 상단 가로 보
      box(b, C.woodDeep, cx, cz, 1.86, 0.12, 0.2, 1.92, 0, M);
      // 펜던트 전등 3개 (줄 + 돔 갓 + 따뜻한 전구)
      const cols = [C.pink, C.butter, C.mint];
      for (let i = 0; i < 3; i++) {
        const px = cx - 0.46 + i * 0.46;
        const drop = i === 1 ? 0.34 : 0.46;
        const ly = 1.92 - drop;
        b.add("cyl", M, C.plum, px, 1.92 - drop / 2, cz, 0.03, drop, 0.03);
        b.add("dome", P, cols[i], px, ly - 0.04, cz, 0.36, 0.28, 0.36);
        b.add("ball", G, "#FFF3CF", px, ly - 0.1, cz, 0.16, 0.16, 0.16);
      }
      return true;
    }

    // ── Tier 2: 동네 명소 — 명소 포토스팟 세트 ─────────────────────────
```
