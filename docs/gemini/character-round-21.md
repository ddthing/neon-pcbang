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

## 21차 「소품 15종」 (소품마다 함수 1~2개)

### 핵심 (사용자 요청)

1. **소품은 작은 것보다 과장되는 게 낫다.** 키 50픽셀에서 무슨 소품인지 바로 보여야 한다. 안경은 얼굴 반만 한 큰 동그라미, 마이크·텀블러는 손보다 크게, 배낭은 등 절반을 덮게. **지금보다 1.3~1.6배 크게** 잡아도 좋다.
2. **부품 상한: 소품 하나에 모든 함수 합쳐 5개.** 지금은 4~8개. 0.1 미만 부품(단추·작은 반짝이) 금지 — 반짝임은 큰 부품 하나로.
3. **판(`box`)을 몸 앞뒤에 붙이지 않는다.** 19차 옷에서 납작한 상자가 옆에서 판처럼 튀어나와 다 고쳤다. 몸에 붙는 건 납작한 공(`ball`, 얇은 축 0.1~0.16)으로 표면에 반쯤 묻히게.

| 번호 | 소품 | 지금 그리는 곳 |
|---|---|---|
| 1 | 동글 안경 | face |
| 2 | 바캉스 선글라스·튜브 | face |
| 3 | 포근 겨울 목도리 | body |
| 4 | 나비넥타이·리본 | body |
| 5 | 피크닉 가방·카메라 | body |
| 6 | 모험가 배낭 | body |
| 7 | K-Pop 마이크 | hand |
| 8 | 뱀파이어 망토·호박 | body + hand |
| 9 | 가을 따뜻한 텀블러 | hand |
| 10 | 꿈나라 요정 날개 | body |
| 11 | 사탕 홍조 스파클 | face |
| 12 | 하트 선글라스 | face |
| 13 | 골드 앞치마 조끼 | body |
| 14 | RGB 고양이귀 바이저 | face |
| 15 | VIP 사장님 제복 | body |

### 함수 이름과 받는 값

소품 `n`마다 필요한 곳에만 함수를 만든다(예: 마이크 = `acc7_hand`, 뱀파이어 망토·호박 = `acc8_body` + `acc8_hand`). **`acc<n>_*` 가 하나라도 있으면 그 소품의 옛 코드는 통째로 빠진다** — 옛 코드가 두 곳에 그리던 소품은 두 곳 다 새로 만든다.

| 함수 | 기준 좌표 | `c` 로 받는 값 |
|---|---|---|
| `acc<n>_face` | 머리 (머리와 같이 두리번거린다). 높이는 꼭 `c.y(값)`, 얼굴 앞면 z = `c.faceZ`(약 0.5, 펭귄 0.54), 눈 높이 `c.y(1.07)`, 눈 사이 x ±0.19 | `look, y, faceZ, species, t` |
| `acc<n>_body` | 몸통 (옷 위). 몸통 가운데 `c.bodyY`, 앞면 z = `c.fz`, 등 = `-c.fz`, 목 높이 `c.bodyY + 0.2 * sb.sy` | `look, sb, bodyY, fz, sitting, walking, t` |
| `acc<n>_hand` | 손 (좌우 손마다 한 번씩 불린다, `c.side` -1 왼손·+1 오른손). 쥐는 자리 `(c.hx, c.hy, c.hz)` | `look, side, hx, hy, hz, sitting, walking, t` |

- 손 소품은 **한 손만** 들게 `if (c.side > 0)`(오른손) 또는 `if (c.side < 0)`(왼손)로 거른다. 직원이 업무 도구를 들고 있으면 렌더러가 손 함수를 부르지 않는다.
- 목도리(3)·나비넥타이(4)를 하면 옷이 목 깃을 안 그린다(19차 `hasNeckAcc`) — 그러니 이 둘은 목을 확실히 덮어야 한다.
- 사장님은 소품이 없어도 목에 분홍 리본을 단다(옛 코드 `look.isBoss`). 그건 렌더러가 계속 그린다 — 나비넥타이(4)를 새로 만들면 사장님이 4번을 했을 때만 새 코드로 바뀐다.
- `"glow"` 재질은 렌즈 반짝임·사탕 스파클·바이저 불빛처럼 **빛나는 부분 하나**에만. 바이저·고양이귀 헤드폰처럼 `c.t`로 색이 천천히 바뀌는 건 유지해도 된다.
- 귀 큰 종(토끼·여우·고양이)·뿔(기린)·지느러미(돌고래)와 얼굴 소품이 겹쳐도 괜찮지만, 안경 다리가 머리 속으로 사라지지 않게 귀 쪽으로 충분히 길게.

### 지금 코드 (참고 — 이걸 더 크고 또렷하게 다시 짠다)

얼굴 (`y(v)` = `c.y(v)`):

```js
  const faceZ = look.species === "penguin" ? 0.54 : 0.505;
  if (look.accessory === 1) {
    for (const s of [-1, 1]) {
      b.add("ring", "plush", "#5B4F61", s * 0.19, y(1.07), faceZ, 0.25, 0.25, 0.28);
      b.add("pill", "plush", "#5B4F61", s * 0.34, y(1.08), faceZ - 0.18, 0.032, 0.36, 0.032, 0, Math.PI / 2, s * 0.18);
    }
    b.add("pill", "plush", "#5B4F61", 0, y(1.08), faceZ + 0.005, 0.036, 0.11, 0.036, 0, 0, Math.PI / 2);
  } else if (look.accessory === 2) {
    for (const s of [-1, 1]) {
      b.add("ring", "plush", "#F2C6A0", s * 0.195, y(1.07), faceZ, 0.26, 0.22, 0.28);
      b.add("disc", "plush", "#3B3548", s * 0.195, y(1.07), faceZ + 0.004, 0.22, 0.04, 0.18, 0, Math.PI / 2);
      b.add("ball", "glow", "#FFFDF8", s * 0.195 - 0.04, y(1.1), faceZ + 0.025, 0.04, 0.03, 0.02);
      b.add("pill", "plush", "#F2C6A0", s * 0.35, y(1.08), faceZ - 0.18, 0.035, 0.36, 0.035, 0, Math.PI / 2, s * 0.18);
    }
    b.add("pill", "plush", "#F2C6A0", 0, y(1.09), faceZ + 0.005, 0.042, 0.12, 0.04, 0, 0, Math.PI / 2);
  } else if (look.accessory === 12) {
    for (const s of [-1, 1]) {
      const lx = s * 0.195;
      b.add("ball", "plush", "#F29BB5", lx - 0.055, y(1.1), faceZ, 0.14, 0.14, 0.06);
      b.add("ball", "plush", "#F29BB5", lx + 0.055, y(1.1), faceZ, 0.14, 0.14, 0.06);
      b.add("earCat", "plush", "#F29BB5", lx, y(1.02), faceZ, 0.22, 0.18, 0.06, 0, 0, Math.PI);
      b.add("disc", "plush", "#694158", lx, y(1.07), faceZ + 0.015, 0.18, 0.04, 0.14, 0, Math.PI / 2);
      b.add("pill", "plush", "#E6C265", s * 0.35, y(1.08), faceZ - 0.18, 0.034, 0.36, 0.034, 0, Math.PI / 2, s * 0.18);
    }
    b.add("pill", "plush", "#E6C265", 0, y(1.09), faceZ + 0.012, 0.04, 0.11, 0.04, 0, 0, Math.PI / 2);
  } else if (look.accessory === 11) {
    // 사탕 홍조 스파클: 볼에 진한 사탕빛 홍조 + 반짝이 별 (12-07, 그리는 코드가 없어 안 보이던 것)
    for (const s of [-1, 1]) {
      b.add("ball", "glow", "#F59BB4", s * 0.3, y(0.97), faceZ - 0.035, 0.15, 0.085, 0.05);
      b.add("star", "glow", "#FFE6A3", s * 0.43, y(1.2), faceZ - 0.05, 0.13, 0.13, 0.05, 0, 0, s * 0.3);
    }
    b.add("star", "glow", "#FFF6D8", 0.47, y(1.02), faceZ - 0.07, 0.08, 0.08, 0.04);
  } else if (look.accessory === 14) {
    const visorCol = ["#F4A9C4", "#9ED9C5", "#B8C7F5"][Math.floor(Math.max(0, t) * 1.8) % 3];
    b.add("box", "plush", "#5A4F6B", 0, y(1.1), faceZ + 0.01, 0.56, 0.16, 0.06);
    b.add("box", "glow", visorCol, 0, y(1.1), faceZ + 0.025, 0.5, 0.11, 0.05);
    b.add("band", "plush", "#5A4F6B", 0, y(1.18), 0, 1.15, 1.06, 1.08);
    b.add("earCat", "glow", visorCol, -0.34, y(1.54), 0.14, 0.24, 0.26, 0.14, 0, 0, 0.32);
    b.add("earCat", "glow", visorCol, 0.34, y(1.54), 0.14, 0.24, 0.26, 0.14, 0, 0, -0.32);
  }
}
```

몸 (`0.33 * sb.sz` 근처 = `c.fz`):

```js
  // 목도리 · 나비넥타이 · 배낭 · 요정 날개 소품
  if (look.accessory === 3) {
    // 포근 겨울 목도리: 분홍 옷·토끼 위에서도 보이게 벽돌빛 니트 + 크림 줄무늬 (12-07)
    b.add("ring", "plush", "#C9705F", 0, bodyY + 0.23 * sb.sy, 0, 0.62 * sb.sx, 0.62 * sb.sz, 0.66, 0, Math.PI / 2);
    b.add("ring", "plush", PALETTE.cream, 0, bodyY + 0.23 * sb.sy, 0, 0.635 * sb.sx, 0.635 * sb.sz, 0.18, 0, Math.PI / 2);
    b.add("pill", "plush", "#C9705F", 0.18 * sb.sx, bodyY + 0.05 * sb.sy, 0.33 * sb.sz, 0.17, 0.32, 0.12, 0, -0.15, 0.15);
    b.add("box", "plush", PALETTE.cream, 0.2 * sb.sx, bodyY - 0.1 * sb.sy, 0.35 * sb.sz, 0.15, 0.05, 0.1, 0, -0.15, 0.15);
  } else if (look.accessory === 4 || look.isBoss) {
    // 나비넥타이를 고르면 사장님 기본 분홍 리본보다 크고 의상 포인트 색으로 (12-07: 장착해도 차이가 없던 것)
    const chosen = look.accessory === 4;
    const bow = chosen ? (look.tie || PALETTE.butter) : PALETTE.pink;
    const k = chosen ? 1.35 : 1;
    b.add("ball", "plush", bow, -0.09 * k, bodyY + 0.19 * sb.sy, 0.32 * sb.sz, 0.14 * k, 0.1 * k, 0.08, 0, 0, 0.2);
    b.add("ball", "plush", bow, 0.09 * k, bodyY + 0.19 * sb.sy, 0.32 * sb.sz, 0.14 * k, 0.1 * k, 0.08, 0, 0, -0.2);
    b.add("ball", "plush", chosen ? "#5A4F6B" : PALETTE.cream, 0, bodyY + 0.19 * sb.sy, 0.34 * sb.sz, 0.08, 0.08, 0.07);
  }
  if (look.accessory === 5) {
    // 피크닉 가방·카메라: 등엔 버들 바구니 가방, 가슴엔 끈에 매단 카메라 (12-07: 배낭과 똑같던 것)
    b.add("box", "plush", "#E3B878", 0, bodyY + 0.0, -0.37 * sb.sz, 0.36, 0.3, 0.2);
    b.add("box", "plush", "#C99A5B", 0, bodyY + 0.1, -0.38 * sb.sz, 0.38, 0.05, 0.22);
    // 카메라 끈: 수평 목걸이 대신 어깨에서 사선으로 메는 크로스 끈 (제미나이 검수 12-08)
    b.add("ring", "plush", "#7C6A8A", 0, bodyY + 0.1 * sb.sy, 0, 0.66 * sb.sx, 0.62 * sb.sz, 0.12, 0, Math.PI / 2, 0.24);
    b.add("box", "plush", "#5A4F6B", 0.1 * sb.sx, bodyY - 0.04 * sb.sy, 0.37 * sb.sz + 0.02, 0.24, 0.16, 0.1, 0, -0.14);
    b.add("cyl", "plush", "#D9DFEA", 0.1 * sb.sx, bodyY - 0.045 * sb.sy, 0.43 * sb.sz + 0.02, 0.11, 0.06, 0.11, Math.PI / 2 - 0.14);
    b.add("ball", "glow", "#FFFDF8", 0.06 * sb.sx, bodyY + 0.02 * sb.sy, 0.42 * sb.sz + 0.02, 0.03, 0.03, 0.02);
  } else if (look.accessory === 6) {
    b.add("ball", "plush", "#D8A888", 0, bodyY + 0.02, -0.37 * sb.sz, 0.36, 0.38, 0.22);
  } else if (look.accessory === 8) {
    // 뱀파이어 망토: 등을 덮는 보라 망토 + 붉은 안감 세운 깃 (호박 바구니는 손에 든다)
    // 방한복처럼 두꺼운 옷(껍질 깊이 ~0.39) 안으로 파묻히지 않게 등 뒤로 더 띄운다 (제미나이 검수 12-08)
    b.add("ball", "plush", "#4A3E59", 0, bodyY - 0.02, -0.40 * sb.sz - 0.03, 0.74 * sb.sx, 0.6 * sb.sy, 0.16);
    b.add("ball", "plush", "#9C4257", 0, bodyY + 0.02, -0.37 * sb.sz - 0.02, 0.6 * sb.sx, 0.48 * sb.sy, 0.1);
    for (const s of [-1, 1]) {
      b.add("earCat", "plush", "#9C4257", s * 0.3 * sb.sx, bodyY + 0.36 * sb.sy, 0.02, 0.28, 0.34, 0.07, -0.15, s * 0.5, -s * 0.45);
      b.add("pill", "plush", "#4A3E59", s * 0.36 * sb.sx, bodyY + 0.02 * sb.sy, 0.04, 0.1, 0.42 * sb.sy, 0.1, 0, 0, s * 0.12);
    }
  } else if (look.accessory === 10) {
    b.add("ball", "plush", "#E8F4FA", -0.34 * sb.sx, bodyY + 0.14, -0.33 * sb.sz, 0.3, 0.22, 0.08, 0.35, 0, 0.3);
    b.add("ball", "plush", "#E8F4FA", 0.34 * sb.sx, bodyY + 0.14, -0.33 * sb.sz, 0.3, 0.22, 0.08, -0.35, 0, -0.3);
  } else if (look.accessory === 13) {
    b.add("box", "plush", "#F7E3A8", 0, bodyY - 0.03 * sb.sy, 0.33 * sb.sz, 0.38 * sb.sx, 0.38 * sb.sy, 0.07, 0, -0.14);
    for (const s of [-1, 1]) b.add("pill", "plush", "#E6C265", s * 0.13 * sb.sx, bodyY + 0.12 * sb.sy, 0.31 * sb.sz, 0.065, 0.22 * sb.sy, 0.055);
    b.add("box", "plush", "#E6C265", 0, bodyY - 0.11 * sb.sy, 0.36 * sb.sz, 0.22 * sb.sx, 0.11 * sb.sy, 0.04, 0, -0.14);
    for (const dy of [0.1, 0.0]) b.add("ball", "glow", "#FFF3C4", 0, bodyY + dy * sb.sy, 0.37 * sb.sz, 0.055, 0.055, 0.04);
  } else if (look.accessory === 15) {
    for (const s of [-1, 1]) {
      b.add("box", "plush", "#4A3E59", s * 0.13 * sb.sx, bodyY + 0.04 * sb.sy, 0.31 * sb.sz, 0.14 * sb.sx, 0.34 * sb.sy, 0.07, 0, -0.12);
      b.add("pill", "plush", "#E6C265", s * 0.24 * sb.sx, bodyY + 0.22 * sb.sy, 0.02, 0.07, 0.14 * sb.sx, 0.08, 0, 0, s * 1.15);
      for (const dy of [0.1, -0.02]) b.add("ball", "plush", "#F7D478", s * 0.09 * sb.sx, bodyY + dy * sb.sy, 0.355 * sb.sz, 0.048, 0.048, 0.04);
    }
    b.add("pill", "plush", "#DB7A8C", 0.04 * sb.sx, bodyY + 0.04 * sb.sy, 0.33 * sb.sz, 0.07, 0.42 * sb.sy, 0.05, 0, -0.14, 0.38);
  }

```

손:

```js
    if (!opts.tool) {
      if (side > 0 && look.accessory === 7) {
        b.add("pill", "plush", "#4A3E59", hx, hy + 0.08, hz, 0.09, 0.34, 0.09, 0.25);
        b.add("ring", "plush", "#F29BB5", hx, hy + 0.24, hz + 0.05, 0.17, 0.17, 0.4, Math.PI / 2 + 0.25);
        b.add("ball", "plush", "#DCD6E6", hx, hy + 0.33, hz + 0.08, 0.24, 0.24, 0.24);
        b.add("ball", "glow", "#FFFDF8", hx - 0.06, hy + 0.38, hz + 0.16, 0.06, 0.06, 0.04);
      } else if (side < 0 && look.accessory === 9) {
        b.add("cyl", "plush", "#E39A72", hx, hy + 0.1, hz + 0.04, 0.21, 0.36, 0.21);
        b.add("cyl", "plush", PALETTE.cream, hx, hy + 0.07, hz + 0.04, 0.22, 0.12, 0.22);
        b.add("cyl", "plush", "#7A5E4E", hx, hy + 0.31, hz + 0.04, 0.18, 0.07, 0.18);
        b.add("ball", "glow", "#FFFDF8", hx, hy + 0.42, hz + 0.04, 0.07, 0.11, 0.07);
      } else if (side < 0 && look.accessory === 8) {
        b.add("pill", "plush", "#5A4F6B", hx, hy + 0.06, hz, 0.03, 0.18, 0.03, 0, 0, Math.PI / 2);
        b.add("ball", "plush", "#EDA672", hx, hy - 0.12, hz, 0.28, 0.22, 0.28);
        b.add("ball", "plush", "#D98A55", hx, hy - 0.12, hz, 0.18, 0.23, 0.3);
        b.add("pill", "plush", "#8CB37A", hx, hy + 0.0, hz, 0.04, 0.08, 0.04);
        b.add("ball", "plush", "#4A3E59", hx, hy - 0.1, hz + 0.14, 0.05, 0.04, 0.02);
      }
    }
```

결과: `const MODELS = { acc1_face(b, c, K) {...}, acc3_body(b, c, K) {...}, acc7_hand(b, c, K) {...}, acc8_body(...), acc8_hand(...), ... };`
