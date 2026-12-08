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
    case "induction":
      boxAt(b, PALETTE.cream, cx, cz, 0.85, 0.7, 0.7, 0, 0, null, M);
      b.add("disc", M, PALETTE.plum, cx, 0.72, cz, 0.5, 0.03, 0.5);
      b.add("ring", M === "std" ? "glow" : M, "#F7A889", cx, 0.74, cz, 0.36, 0.36, 0.36, 0, Math.PI / 2);
      break;

    case "golden_ladle":
      b.add("cyl", P, "#E8B7A4", cx, 0.25, cz, 0.6, 0.5, 0.6);
      b.add("cyl", P, PALETTE.butter, cx + 0.1, 0.8, cz, 0.06, 0.8, 0.06, 0, 0, 0.3);
      b.add("ball", P, PALETTE.butter, cx - 0.02, 0.48, cz, 0.26, 0.14, 0.26);
      break;

    case "pro_cooler":
      boxAt(b, "#DDE8F2", cx, cz, 0.8, 0.8, 0.6, 0, 0, null, M);
      b.add("ring", P, "#A8CCE6", cx, 0.42, cz + 0.31, 0.5, 0.5, 0.5);
      b.add("cyl", M === "std" ? "glow" : M, "#C8EAF7", cx, 0.42, cz + 0.31, 0.12, 0.04, 0.12, 0, Math.PI / 2);
      break;

    case "self_ramen":
      if (M === "std") softShadow(b, cx, cz, 1.0, 1.3);
      boxAt(b, PALETTE.cream, cx, cz, 0.86, 0.9, d * 0.84, 0, 0, null, M);
      b.add("box", P, "#F4A7B9", cx, 1.05, cz - 0.16, 0.72, 0.42, 0.52);
      b.add("cyl", M === "std" ? "glow" : M, "#FFD166", cx, 1.1, cz + 0.22, 0.34, 0.12, 0.34);
      break;

    case "sound_panel":
      const hex = itemId === "sound_panel" ? PALETTE.mint : itemId === "partition2" ? PALETTE.lavender : PALETTE.pink;
      boxAt(b, hex, cx, cz, 0.24, 1.7, d * 0.9, 0, 0, null, M);
      for (let i = 0; i < 3; i++) b.add("box", M, PALETTE.cream, cx + 0.13, 0.45 + i * 0.45, cz, 0.04, 0.28, d * 0.7);
      break;
    }

    case "partition":
      const hex = itemId === "sound_panel" ? PALETTE.mint : itemId === "partition2" ? PALETTE.lavender : PALETTE.pink;
      boxAt(b, hex, cx, cz, 0.24, 1.7, d * 0.9, 0, 0, null, M);
      for (let i = 0; i < 3; i++) b.add("box", M, PALETTE.cream, cx + 0.13, 0.45 + i * 0.45, cz, 0.04, 0.28, d * 0.7);
      break;
    }

    case "partition2": {
      const hex = itemId === "sound_panel" ? PALETTE.mint : itemId === "partition2" ? PALETTE.lavender : PALETTE.pink;
      boxAt(b, hex, cx, cz, 0.24, 1.7, d * 0.9, 0, 0, null, M);
      for (let i = 0; i < 3; i++) b.add("box", M, PALETTE.cream, cx + 0.13, 0.45 + i * 0.45, cz, 0.04, 0.28, d * 0.7);
      break;
    }

    case "white_noise":
      b.add("cyl", P, PALETTE.cream, cx, 0.2, cz, 0.6, 0.4, 0.6);
      b.add("cyl", P, PALETTE.lavender, cx, 0.42, cz, 0.5, 0.06, 0.5);
      break;

    case "air_purifier":
      if (M === "std") softShadow(b, cx, cz, 0.85, 0.85);
      b.add("cyl", P, PALETTE.cream, cx, 0.52, cz, 0.68, 1.04, 0.68);
      b.add("disc", M === "std" ? "glow" : M, "#BFE6F5", cx, 1.05, cz, 0.52, 0.04, 0.52);
      b.add("ring", P, PALETTE.mint, cx, 0.56, cz + 0.34, 0.36, 0.36, 0.24);
      break;
```
