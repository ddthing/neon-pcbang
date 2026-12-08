# 제미나이 의뢰 — 캐릭터 리디자인

너는 이 게임(길모퉁이 PC방 타이쿤, Three.js 로우폴리 3D 아이소메트릭)의 3D 아트 담당이다. 지금까지 가구 1~14차와 동네 건물 15~16차를 그렸고 전부 게임에 들어갔다. 이번엔 **손님·사장님 캐릭터**를 다시 그린다.

## 이 게임 캐릭터 규칙 (STYLE_GUIDE.md 요약 — 어기면 다시 그린다)

- **봉제인형(Plushie) 로우폴리 + 1.5~2등신 SD**: 큰 만두형 머리 + 작은 배 모양 몸통 + 짧은 콩알 팔다리.
- **머리·몸통 메시는 공유**: 머리(`head`)와 몸통(`body`) 도형은 모든 종이 같이 쓴다. 새 모양을 만들지 말고, 크기·비율을 조금 바꾸거나 그 위에 부품을 덧붙인다. 머리와 얼굴(표정 텍스처)은 이번에 건드리지 않는다.
- **순흑·형광·금속 광택 금지**. 색은 파스텔 + 차분한 그림자색. 진한 선은 `#5A4F6B` 정도까지.
- **게임 화면에서 캐릭터는 키 40~60픽셀**이다. 0.08보다 작은 부품은 화면에 안 보이고 성능만 먹는다. **작게 봐도 알아보이게, 특징은 과장해서 크게.**

## 성능 예산 (중요)

- 지금 손님 한 명이 부품 37개·삼각형 약 4,500개다. 손님이 30~40명이면 매장 전체만큼 무겁다. **이번 리디자인은 품질을 올리면서 부품 수를 줄이는 게 목표**다.
- 부품 하나가 삼각형 약 140개(공·캡슐). 아래 차수마다 **부위별 부품 상한**이 있다. 넘기지 않는다.
- 같은 모양을 여러 번 겹쳐 그라데이션을 내지 않는다. 한 부품으로 크게.

## 좌표·함수 모양

- 캐릭터 원점 = 두 발 사이 바닥(y = 0). **앞 = +Z**, 오른쪽 = +X(캐릭터 기준 왼손은 -X). 렌더러가 캐릭터 위치·방향·크기·걷기 출렁임을 이미 곱해 준다 — 너는 캐릭터 자기 좌표로만 그린다.
- 대략의 높이: 발바닥 0, 몸통 가운데 `bodyY`(서 있을 때 0.42, 앉을 때 0.44), 머리 가운데 약 1.06 — 머리는 만두형으로 **가로 반지름 약 0.6, 세로 약 0.48, 앞뒤 약 0.5**, 정수리 약 1.54, 얼굴 앞면 z 약 0.5.
- `b.add(geo, mat, hex, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0, pick = null)` — 가구 때와 같다. 회전 순서 YXZ. 크기 1 = 도형 기본 크기(공 지름 1, 상자 한 변 1, 캡슐 지름 0.64·길이 1.08).
- 쓸 수 있는 도형 `geo`: `box` `cyl` `cone` `ball` `pill` `dome` `disc` `ring` `band`(반 고리) `arch` `star` `heart` `earCat`(둥근 삼각 귀) `tailCurve`(휘어진 꼬리) `foot`(봉제 발) `hand`(벙어리장갑 손) `sole`(발바닥 원) `body`(공유 몸통).
- 재질 `mat`: `"plush"`(기본 매트 천), `"paw"`(손발 박음선 텍스처), `"paw_pad"`(젤리 발바닥 무늬, `sole`에만), 몸통은 `c.bodyMat`(털 무늬 텍스처). `"glow"` 쓰지 않는다.
- 함수 모양: `이름(b, c, K)`. `c` = 부위마다 넘겨주는 값(아래 표), `K.PALETTE` = 게임 공용 색.
- 결과는 `const MODELS = { 이름(b, c, K) {...}, ... };` 하나로 준다. 설명 주석은 한국어로 짧게.

```js
export const PALETTE = {
  cream: "#F7EFE5",
  woodWarm: "#E6CCB2",
  woodDeep: "#C89F7B",
  wall: "#FFF8F0",
  lavender: "#C8B6E2",
  pink: "#F4C2D7",
  mint: "#B8E0D2",
  butter: "#F7D478",
  peach: "#F6C9A8",
  sky: "#CFE6F5",
  plum: "#5E5370", // 모니터 베젤·어두운 강조 (순흑 대신)
  ink: "#4A3A48",
  leaf: "#A8D5B9",
  leafDeep: "#85BE9E",
  cheek: "#F2A6B3",
  white: "#FFFDF8",
};
```

## 종 11가지 (털색·몸 비율)

| species | 이름 | 털 기본색 | 몸 배율 sx × sy × sz | 팔 x | 발 x | 꼬리 z |
|---|---|---|---|---|---|---|
| `human` | 사람 | #f5d7c4 | 0.98 × 1.02 × 0.96 | 0.29 | 0.145 | -0.3 |
| `cat` | 고양이 | #f2ece1 | 0.9 × 1.05 × 0.9 | 0.275 | 0.135 | -0.28 |
| `bear` | 곰 | #c4a68d | 1.15 × 1 × 1.12 | 0.34 | 0.17 | -0.35 |
| `bunny` | 토끼 | #f7ecee | 0.97 × 1.02 × 0.99 | 0.295 | 0.15 | -0.31 |
| `mouse` | 쥐 | #d6d9e2 | 0.92 × 0.94 × 0.94 | 0.28 | 0.135 | -0.29 |
| `giraffe` | 기린 | #ecd494 | 0.91 × 1.09 × 0.92 | 0.28 | 0.14 | -0.29 |
| `tiger` | 여우 | #e8aa7b | 1.09 × 1.02 × 1.06 | 0.325 | 0.16 | -0.33 |
| `dog` | 강아지 | #e6decb | 1.04 × 1 × 1.04 | 0.31 | 0.155 | -0.32 |
| `squirrel` | 다람쥐 | #bf9374 | 0.93 × 0.97 × 0.95 | 0.28 | 0.14 | -0.29 |
| `penguin` | 펭귄 | #626b80 | 1.14 × 0.98 × 1.12 | 0.34 | 0.165 | -0.34 |
| `dolphin` | 돌고래 | #b7cfe0 | 1.02 × 1 × 1.06 | 0.305 | 0.15 | -0.32 |

- `c.look.fur` = 실제 털색(위 기본색 또는 개인 색), `c.look.outfit` = 옷 몸판 색, `c.look.species` = 종. `c.sb` = 위 표의 종별 배율 묶음 `{ sx, sy, sz, armX, footX, tailZ }`.
- 여우는 내부 키가 `tiger`다(예전 이름). 사람(`human`)은 게임에서 손님으로 나오면 동물로 바뀌어 거의 안 보인다 — 귀·꼬리 없음.

---

## 17차 「캐릭터 몸 — 몸통·팔·손·발」 (3개 함수)

모든 종이 같이 쓰는 몸 뼈대다. 종별 차이는 `c.sb` 배율과 `c.look` 색으로만 낸다.

| id | 부위 | `c` 로 받는 값 | 부품 상한 |
|---|---|---|---|
| `char_torso` | 몸통(털) | `look, sb, bodyY, bodyMat, pick, sitting, walking, t` | **3개** |
| `char_feet` | 두 발 | `look, sb, pawCol(발 색), sitting, walking, stepZ, stepYL, stepYR, toeTilt, hasPawPad` | **4개** (두 발 합쳐서) |
| `char_arm` | 한쪽 소매 + 손 (좌우 한 번씩 불림) | `look, sb, side(-1 왼·+1 오른), sw(앞뒤 흔들기 각), az, tilt, sx·sy(어깨 위치), sitting, walking` | **3개** (한쪽) |

- **몸통 `char_torso`**: 공유 `body` 도형 + `c.bodyMat` 재질을 그대로 쓴다(털 무늬 텍스처가 여기에 감긴다). 그 위에 배 털 패치·작은 엉덩이 같은 걸 덧붙여도 좋다. 옷은 다른 부위(다음 차수)가 그 위에 입힌다 — 몸통 크기(지금 `0.56·0.62·0.56 × sb`)를 크게 바꾸면 옷이 뜨거나 파묻힌다. **±8% 안**에서만.
- **발 `char_feet`**: 걷기 값(`stepZ` 앞뒤, `stepYL/R` 들림, `toeTilt` 발끝 기울기)을 그대로 써서 **걸을 때 움직이게**. 앉으면(`sitting`) 발을 앞으로 뻗어 발바닥이 보이게(`hasPawPad`면 젤리 발바닥 `sole` + `"paw_pad"`). 지금보다 **조금 크고 통통하게** — 작은 화면에서 발이 점처럼 보인다.
- **팔 `char_arm`**: 소매(`c.look.outfit` 색) + 손(`c.look.fur` 색, `"paw"`). 어깨 `(sx, sy, az)`에서 `tilt`(옆 벌림)·`sw`(앞뒤 흔들기)를 그대로 써서 움직이게. 손은 소매 끝에 붙는다. **함수 끝에서 손에 물건을 쥘 자리 `{ hx, hy, hz }`를 return** 한다(마이크·텀블러가 여기에 붙는다). 손을 지금보다 **조금 크게** — 손짓이 보이게.
- 앉은 자세·걷는 자세·서 있는 자세 모두 자연스러워야 한다(옷 소매가 몸통을 뚫거나 발이 바닥 밑으로 내려가지 않게).

### 지금 코드 (참고 — 이걸 더 좋게 다시 짠다)

```js
function defaultTorso(b, c) {
  const { sb } = c;
  b.add("body", c.bodyMat, c.look.fur, 0, c.bodyY, 0, 0.56 * sb.sx, 0.62 * sb.sy, 0.56 * sb.sz, 0, 0, 0, c.pick);
}

function defaultFeet(b, c) {
  const { sb, pawCol } = c;
  if (c.sitting) {
    const sitRx = -1.32;
    const fz = 0.30 * sb.sz;
    for (const side of [-1, 1]) {
      b.add("foot", "paw", pawCol, side * sb.footX, 0.24, fz, 0.24, 0.24, 0.28, 0, sitRx);
      if (c.hasPawPad) b.add("sole", "paw_pad", pawCol, side * sb.footX, 0.24 - 0.0145, fz + 0.0566, 0.195, 0.23, 1, 0, Math.PI / 2 + sitRx);
    }
  } else {
    b.add("foot", "paw", pawCol, -sb.footX, 0.06 + c.stepYL, c.stepZ + 0.05, 0.24, 0.24, 0.28, 0, -c.toeTilt);
    b.add("foot", "paw", pawCol, sb.footX, 0.06 + c.stepYR, -c.stepZ + 0.05, 0.24, 0.24, 0.28, 0, c.toeTilt);
  }
}

function defaultArm(b, c) {
  const { side, sw, az, tilt, sx, sy, sitting } = c, half = 0.15;
  // 소매 (옷 색, 어깨에서 비스듬히 내려옴) — 손은 소매 끝에 정확히 겹쳐 붙인다
  b.add("pill", "plush", c.look.outfit, sx, sy, az, 0.19, 0.27, 0.19, 0, sw, tilt);
  // 소매 끝 = 중심에서 (0, −half) 를 z 축 tilt 만큼 돌린 뒤 x 축 sw 스윙 반영
  const ex = sx + Math.sin(tilt) * half, ey = sy - Math.cos(tilt) * half * Math.cos(sw), ez = az + Math.sin(sw) * half;
  const sitLift = sitting ? 0.06 : 0;
  b.add("hand", "paw", c.look.fur, ex, ey - 0.04 + sitLift, ez + 0.02 + (sitting ? 0.1 : 0), 0.19, 0.19, 0.19, 0, sw * 0.6, tilt * 0.5);
  return { hx: ex + side * 0.03, hy: ey - 0.04 + sitLift, hz: ez + 0.1 + (sitting ? 0.1 : 0) };
}
```

결과: `const MODELS = { char_torso(b, c, K) {...}, char_feet(b, c, K) {...}, char_arm(b, c, K) {...} };`
