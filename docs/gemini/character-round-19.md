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

## 19차 「옷 16벌」 (16개 함수)

17·18차에서 몸통·팔·발·귀·꼬리가 새로 들어갔다(몸통 지금 `0.58·0.63·0.58 × sb`, 소매는 팔 함수가 `c.look.outfit` 색으로 따로 그린다). 이번엔 그 위에 입히는 **옷 몸판 + 깃 + 장식**이다.

**핵심 두 가지**
1. **작게 봐도 무슨 옷인지 보이게.** 키 50픽셀 손님에서 단추·주머니·지퍼 같은 0.05짜리 부품은 안 보인다. 옷마다 **멀리서 알아볼 특징 1~2개를 크게 과장**한다(우비 = 큰 노란 후드 챙, 요리사 = 크고 하얀 이중 여밈 + 스카프, 아이돌 = 반짝이는 큰 리본·어깨 견장, 크리스마스 = 흰 털 밑단 띠 …).
2. **부품 수를 줄인다.** 지금 옷 한 벌이 껍질 포함 **5~9개**다. **새로 그릴 땐 껍질 포함 5개 이하**(껍질 1 + 특징 부품 4). 0.1보다 작은 부품은 쓰지 않는다.

| id | 옷 이름 | 몸판 색 `look.outfit` | 보조 `c.sub` | 포인트 `c.acc` | 끈·장식 `c.tie` |
|---|---|---|---|---|---|
| `outfit_overalls` | 기본 멜빵 | #84ba9f | #5e9178 | #f7ede2 | #ecc97d |
| `outfit_overalls_daily` | 일상 멜빵 | #98bad9 | #6f92b3 | #faf3e8 | #eda982 |
| `outfit_hoodie` | 캐주얼 후드 | #e89cb0 | #bd7487 | #faf2e8 | #f5dd98 |
| `outfit_pajama` | 포근한 잠옷 | #a6d1cb | #7aa8a2 | #faf4ec | #efb4c2 |
| `outfit_fairy` | 꿈나라 요정 | #c4b0e6 | #9682bd | #f7e6a8 | #f2b8cf |
| `outfit_picnic` | 봄·외출 피크닉 | #efb8c8 | #c48c9d | #faf3eb | #a4cfa8 |
| `outfit_vacation` | 여름 바캉스 | #8fc2de | #679ab8 | #faf4ec | #ea9c8c |
| `outfit_raincoat` | 비 오는 날 우비 | #f0d27d | #c7a854 | #a895d1 | #826fb0 |
| `outfit_camping` | 가을 캠핑·탐험 | #c49a79 | #966f52 | #9ab082 | #de8a7a |
| `outfit_winter` | 겨울 방한복 | #7f9cc0 | #5a7699 | #f2dec4 | #e08e88 |
| `outfit_school` | 학교 교복 | #6d7591 | #4d546e | #faf3ec | #d47b8a |
| `outfit_chef` | 꼬마 요리사 | #f5ede2 | #cfc4b6 | #e08594 | #8896ad |
| `outfit_gardener` | 새싹 가드너 | #9bc293 | #73996b | #ebd3a6 | #89a8c7 |
| `outfit_idol` | K-Pop 아이돌 | #b28cd4 | #8864ab | #f7df94 | #ed94bd |
| `outfit_halloween` | 할로윈 축제 | #8772a6 | #614e7d | #eda672 | #f5d687 |
| `outfit_christmas` | 크리스마스 | #d97b85 | #ab555f | #7db591 | #faf0e2 |

### 멜빵 3벌은 특히 다시 (사용자: 「지금 멜빵은 개허접함」)

`overalls`·`overalls_daily`·`gardener`는 지금 한 코드를 같이 써서 셋 다 똑같고, 가는 끈 2줄 + 작은 네모 주머니가 몸판과 같은 색이라 뭉개져 보인다. 멀리서 봐도 「멜빵바지」로 읽히게:
- 위는 티셔츠(`c.acc` 쪽 밝은 색), 아래는 바지 몸판 — **위아래 색이 확실히 갈리게**. 예: `c.shell(셔츠 모양, c.acc)`로 셔츠를 입히고, 그 위에 `c.shell(짧고 조금 더 큰 바지 모양)`을 한 겹 더(껍질 2겹 = 부품 2개). 소매는 팔 함수가 `look.outfit` 색으로 그린다.
- **가슴 덮개(앞판)를 크게**(몸통 앞 폭의 절반 이상), **멜빵 끈은 굵게**(지금의 2배), 끈 끝 단추는 `c.tie` 색으로 크게.
- 세 벌을 서로 다르게: 기본 = 짧은 멜빵 반바지 느낌, 일상 = 청멜빵, 가드너 = 큰 앞주머니 + 흙 묻은 무릎 같은 특징 1개.

- 표의 색은 기본값이다. 실제로는 `c.look.outfit`·`c.sub`·`c.acc`·`c.tie`를 써라(손님마다 색이 바뀔 수 있다). 하양은 `K.PALETTE.cream` 쪽으로.

### 받는 값 `c`

| 값 | 뜻 |
|---|---|
| `look, sb, bodyY, t` | 앞 차수와 같다 |
| `shape` | 지금 이 옷의 껍질 크기 `{ sx, sy, sz, dy, hem? }` (아래 `OUTFIT_SHAPE`) |
| `shell(모양)` | **옷 몸판(무늬 원단 텍스처가 감긴 껍질)을 그리는 함수.** `c.shell(c.shape)` 그대로 쓰거나 `c.shell({ sx: 0.66, sy: 0.5, sz: 0.66, dy: -0.04, hem: true })`처럼 크기를 바꿔 쓴다. `hem: true`면 치마 자락이 붙은 원피스 껍질. 두 번째 인자로 색을 바꿀 수 있다(`c.shell(모양, c.acc)` — 기본은 `look.outfit`). **옷마다 꼭 한 번 부른다**(부를 때마다 부품 1개로 센다 — 셔츠 + 바지처럼 두 겹이면 2개). |
| `fz` | 몸통 앞면 z (`0.33 × sb.sz`) — 앞판 장식은 이 앞에 살짝 띄워 붙인다 |
| `sub, acc, tie` | 옷 보조색·포인트색·끈 색 |
| `hasNeckAcc` | 목걸이·목도리 소품을 하고 있다 → **깃·목 장식을 그리지 않는다**(겹친다) |
| `hasCenterPat` | 몸판 가슴 한가운데에 무늬(하트·별 등)가 있다 → **가슴 한가운데를 큰 부품으로 덮지 않는다** |

- 껍질(`shell`) 크기는 몸통보다 조금 커야 한다(지금 `sx 0.63~0.67`). 몸통이 옷 밖으로 뚫고 나오지 않게, **`sx·sz` 0.62 아래로 줄이지 않는다**.
- 목 둘레 깃 띠는 지금 모든 옷에 있다(`ring`, 포인트색). 넣을지 말지는 옷마다 네가 정한다 — 넣으면 부품 1개로 센다.
- 팔·소매·모자·헤드셋·소품(목걸이·가방 등)은 다른 부위가 그린다. 옷에서 그리지 않는다. 뒤판 장식(후드·망토)은 좋다 — 손님은 뒤로도 걷는다.
- 쓸 수 있는 도형에 `outfitShell`·`outfitDress`를 `c.shell`로만 쓴다(직접 `b.add` 하지 않는다).

### 지금 코드 (참고 — 이걸 더 좋게 다시 짠다. 옷마다 함수 하나로 나눈다)

```js
const OUTFIT_SHAPE = {
  default: { sx: 0.67, sy: 0.56, sz: 0.67, dy: 0 },
  overalls: { sx: 0.63, sy: 0.46, sz: 0.64, dy: -0.06 },
  overalls_daily: { sx: 0.63, sy: 0.46, sz: 0.64, dy: -0.06 },
  gardener: { sx: 0.63, sy: 0.46, sz: 0.64, dy: -0.06 },
  hoodie: { sx: 0.73, sy: 0.6, sz: 0.72, dy: 0.01 },
  pajama: { sx: 0.7, sy: 0.64, sz: 0.69, dy: -0.03 },
  winter: { sx: 0.76, sy: 0.62, sz: 0.75, dy: 0 },
  christmas: { sx: 0.74, sy: 0.6, sz: 0.73, dy: 0 },
  raincoat: { sx: 0.7, sy: 0.6, sz: 0.69, dy: 0, hem: true },
  fairy: { sx: 0.64, sy: 0.5, sz: 0.64, dy: 0.03, hem: true },
  picnic: { sx: 0.65, sy: 0.52, sz: 0.65, dy: 0.02, hem: true },
  idol: { sx: 0.65, sy: 0.52, sz: 0.65, dy: 0.02, hem: true },
  chef: { sx: 0.69, sy: 0.6, sz: 0.68, dy: -0.02 },
  camping: { sx: 0.71, sy: 0.58, sz: 0.7, dy: 0 },
};

// addCharacter 안: 옷 껍질 + 목 깃 + 장식
shell(shape);
if (!look.apron) b.add("ring", "plush", look.accent || PALETTE.cream, 0, bodyY + 0.175 * sb.sy, 0, 0.52 * sb.sx, 0.52 * sb.sz, 0.36, 0, Math.PI / 2);
outfitDetailParts(b, look, bodyY, sb, pat);

function outfitDetailParts(b, look, bodyY, sb, pat) {
  if (look.apron || look.outfitStyle === "staff") return;
  const fz = 0.33 * sb.sz;
  const sub = look.outfitSub || PALETTE.plum;
  const acc = look.accent || PALETTE.cream;
  const tie = look.tie || PALETTE.butter;
  const hasNeckAcc = look.accessory === 3 || look.accessory === 4 || look.isBoss;
  const hasCenterPat = pat === 1 || pat === 4 || pat === 5;

  switch (look.outfitStyle) {
    case "overalls":
    case "overalls_daily":
    case "gardener":
      for (const s of [-1, 1]) {
        b.add("pill", "plush", sub, s * 0.14 * sb.sx, bodyY + 0.08 * sb.sy, fz - 0.025, 0.078 * sb.sx, 0.22 * sb.sy, 0.075 * sb.sz, 0, -0.18, s * 0.08);
        b.add("ball", "plush", tie, s * 0.14 * sb.sx, bodyY + 0.01 * sb.sy, fz + 0.01, 0.068, 0.068, 0.05);
      }
      if (!hasCenterPat) b.add("box", "plush", sub, 0, bodyY - 0.10 * sb.sy, fz + 0.004, 0.18 * sb.sx, 0.10 * sb.sy, 0.05);
      break;
    case "hoodie":
      b.add("ring", "plush", sub, 0, bodyY + 0.20 * sb.sy, -0.02 * sb.sz, 0.54 * sb.sx, 0.54 * sb.sz, 0.52, 0, Math.PI / 2);
      b.add("ball", "plush", sub, 0, bodyY + 0.17 * sb.sy, -0.31 * sb.sz, 0.28 * sb.sx, 0.16 * sb.sy, 0.16 * sb.sz, 0, 0.3);
      for (const s of [-1, 1]) {
        b.add("pill", "plush", acc, s * 0.078 * sb.sx, bodyY + 0.09 * sb.sy, fz - 0.005, 0.038, 0.15 * sb.sy, 0.038, 0, -0.15);
        b.add("ball", "plush", tie, s * 0.078 * sb.sx, bodyY + 0.015 * sb.sy, fz + 0.012, 0.048, 0.048, 0.048);
      }
      if (!hasCenterPat) b.add("ball", "plush", sub, 0, bodyY - 0.11 * sb.sy, fz + 0.005, 0.26 * sb.sx, 0.12 * sb.sy, 0.07);
      break;
    case "raincoat":
      b.add("ring", "plush", acc, 0, bodyY + 0.20 * sb.sy, 0, 0.53 * sb.sx, 0.53 * sb.sz, 0.48, 0, Math.PI / 2);
      for (const s of [-1, 1]) b.add("box", "plush", sub, s * 0.17 * sb.sx, bodyY - 0.11 * sb.sy, fz - 0.015, 0.11 * sb.sx, 0.08 * sb.sy, 0.05);
      if (!hasCenterPat) {
        for (const dy of [0.10, 0.0, -0.10]) b.add("ball", "plush", acc, 0, bodyY + dy * sb.sy, fz + 0.006, 0.056, 0.056, 0.04);
      }
      break;
    case "school":
    case "idol":
      for (const s of [-1, 1]) {
        b.add("pill", "plush", acc, s * 0.108 * sb.sx, bodyY + 0.16 * sb.sy, fz - 0.025, 0.085 * sb.sx, 0.18 * sb.sy, 0.06, 0, -0.2, s * 0.48);
      }
      if (!hasNeckAcc && !hasCenterPat) {
        b.add("ball", "plush", tie, 0, bodyY + 0.13 * sb.sy, fz - 0.005, 0.075, 0.07, 0.06);
        b.add("earCat", "plush", tie, 0, bodyY + 0.03 * sb.sy, fz, 0.11, 0.16, 0.05, 0, -0.12, Math.PI);
      }
      if (look.outfitStyle === "idol") {
        for (const s of [-1, 1]) b.add("ball", "plush", acc, s * 0.12 * sb.sx, bodyY - 0.06 * sb.sy, fz + 0.005, 0.058, 0.058, 0.045);
      }
      break;
    case "pajama":
    case "chef":
      for (const s of [-1, 1]) b.add("ball", "plush", acc, s * 0.10 * sb.sx, bodyY + 0.18 * sb.sy, fz - 0.025, 0.14 * sb.sx, 0.08 * sb.sy, 0.09);
      if (!hasCenterPat && look.outfitStyle === "chef") {
        for (const s of [-1, 1]) for (const dy of [0.07, -0.05]) b.add("ball", "plush", tie, s * 0.068 * sb.sx, bodyY + dy * sb.sy, fz + 0.008, 0.052, 0.052, 0.04);
      } else if (!hasCenterPat && look.outfitStyle === "pajama") {
        for (const dy of [0.09, -0.01, -0.11]) b.add("ball", "plush", acc, 0, bodyY + dy * sb.sy, fz + 0.008, 0.054, 0.054, 0.04);
        b.add("box", "plush", acc, 0.15 * sb.sx, bodyY + 0.02 * sb.sy, fz - 0.01, 0.09 * sb.sx, 0.09 * sb.sy, 0.04);
      }
      break;
    case "winter":
    case "christmas": {
      const trim = look.outfitStyle === "christmas" ? tie : acc;
      b.add("ring", "plush", trim, 0, bodyY + 0.20 * sb.sy, 0, 0.54 * sb.sx, 0.54 * sb.sz, 0.56, 0, Math.PI / 2);
      b.add("ring", "plush", trim, 0, bodyY - 0.18 * sb.sy, 0, 0.70 * sb.sx, 0.66 * sb.sz, 0.58, 0, Math.PI / 2);
      if (!hasCenterPat) {
        for (const dy of [0.06, -0.05]) b.add("pill", "plush", look.outfitStyle === "christmas" ? trim : tie, 0, bodyY + dy * sb.sy, fz + 0.008, 0.044, 0.11 * sb.sx, 0.044, 0, 0, Math.PI / 2);
      }
      break;
    }
    case "fairy":
      for (const s of [-1.3, -0.45, 0.45, 1.3]) {
        b.add("ball", "plush", acc, s * 0.12 * sb.sx, bodyY - 0.11 * sb.sy, fz - Math.abs(s) * 0.02, 0.14 * sb.sx, 0.10 * sb.sy, 0.08, 0, 0, -s * 0.18);
      }
      if (!hasCenterPat) b.add("ball", "plush", tie, 0, bodyY + 0.08 * sb.sy, fz + 0.008, 0.075, 0.075, 0.05);
      break;
    case "picnic":
      b.add("ring", "plush", tie, 0, bodyY - 0.04 * sb.sy, 0, 0.64 * sb.sx, 0.60 * sb.sz, 0.44, 0, Math.PI / 2);
      for (const s of [-1, 1]) b.add("ball", "plush", acc, s * 0.095 * sb.sx, bodyY + 0.18 * sb.sy, fz - 0.025, 0.13 * sb.sx, 0.075 * sb.sy, 0.08);
      break;
    case "vacation":
      for (const s of [-1, 1]) b.add("pill", "plush", acc, s * 0.10 * sb.sx, bodyY + 0.15 * sb.sy, fz - 0.025, 0.08 * sb.sx, 0.16 * sb.sy, 0.055, 0, -0.2, s * 0.45);
      if (!hasCenterPat) for (const dy of [0.05, -0.07]) b.add("ball", "plush", tie, 0, bodyY + dy * sb.sy, fz + 0.008, 0.054, 0.054, 0.04);
      break;
    case "camping":
      for (const s of [-1, 1]) b.add("box", "plush", acc, s * 0.15 * sb.sx, bodyY - 0.06 * sb.sy, fz - 0.01, 0.10 * sb.sx, 0.10 * sb.sy, 0.05);
      if (!hasNeckAcc) b.add("earCat", "plush", tie, 0, bodyY + 0.12 * sb.sy, fz, 0.18 * sb.sx, 0.13 * sb.sy, 0.06, 0, -0.15, Math.PI);
      break;
    case "halloween":
      b.add("ring", "plush", acc, 0, bodyY + 0.19 * sb.sy, 0, 0.54 * sb.sx, 0.54 * sb.sz, 0.5, 0, Math.PI / 2);
      if (!hasNeckAcc) b.add("ball", "plush", tie, 0, bodyY + 0.14 * sb.sy, fz, 0.075, 0.075, 0.05);
      break;
    default:
      break;
  }
  outfitSilhouettePart(b, look, bodyY, sb, fz, hasNeckAcc);
}

function outfitSilhouettePart(b, look, bodyY, sb, fz, hasNeckAcc) {
  const sub = look.outfitSub || PALETTE.plum;
  const acc = look.accent || PALETTE.cream;
  const tie = look.tie || PALETTE.butter;
  const bz = -fz;
  switch (look.outfitStyle) {
    case "overalls": // 등 뒤 X 멜빵 교차 버클
      b.add("box", "plush", tie, 0, bodyY + 0.06 * sb.sy, bz - 0.01, 0.11 * sb.sx, 0.09 * sb.sy, 0.04, 0, 0.18, Math.PI / 4);
      break;
    case "overalls_daily": // 오른쪽 가슴 명찰
      b.add("box", "plush", acc, 0.13 * sb.sx, bodyY + 0.13 * sb.sy, fz - 0.02, 0.1 * sb.sx, 0.06 * sb.sy, 0.03, 0, -0.18);
      break;
    case "fairy": // 등 위 반짝 별 브로치
      b.add("star", "plush", tie, 0, bodyY + 0.1 * sb.sy, bz - 0.02, 0.13, 0.13, 0.06, Math.PI);
      break;
    case "picnic": // 목 앞 나비 리본
      if (!hasNeckAcc) for (const s of [-1, 1]) b.add("ball", "plush", tie, s * 0.045, bodyY + 0.17 * sb.sy, fz - 0.01, 0.08, 0.06, 0.04, 0, 0, s * 0.35);
      break;
    case "vacation": // 등 뒤 세일러 뒷깃
      b.add("box", "plush", acc, 0, bodyY + 0.12 * sb.sy, bz - 0.02, 0.34 * sb.sx, 0.15 * sb.sy, 0.035, 0, -0.22);
      break;
    case "raincoat": // 목 뒤 접힌 우비 모자
      b.add("dome", "plush", look.outfit, 0, bodyY + 0.16 * sb.sy, bz - 0.03, 0.3 * sb.sx, 0.18 * sb.sy, 0.16, 0, -1.2);
      break;
    case "winter": // 목도리 앞 끝자락
      if (!hasNeckAcc) b.add("pill", "plush", look.accent || PALETTE.cream, 0.1 * sb.sx, bodyY + 0.04 * sb.sy, fz + 0.02, 0.09, 0.22 * sb.sy, 0.06, 0, -0.12, 0.12);
      break;
    case "chef": // 목 앞 네커치프 매듭
      if (!hasNeckAcc) b.add("ball", "plush", acc, 0, bodyY + 0.16 * sb.sy, fz - 0.01, 0.09, 0.08, 0.06);
      break;
    case "gardener": // 등 뒤 앞치마 허리 매듭
      b.add("ball", "plush", sub, 0, bodyY - 0.06 * sb.sy, bz - 0.02, 0.1, 0.08, 0.06);
      break;
    case "idol": // 한쪽 어깨 별 견장
      b.add("star", "plush", acc, -0.22 * sb.sx, bodyY + 0.17 * sb.sy, 0.05, 0.12, 0.12, 0.05, 0.4, -0.5);
      break;
    case "halloween": // 가슴 위 호박 핀
      b.add("ball", "plush", acc, 0.13 * sb.sx, bodyY + 0.1 * sb.sy, fz - 0.005, 0.08, 0.07, 0.05);
      break;
    default:
      break;
  }
}
```

결과: `const MODELS = { outfit_overalls(b, c, K) {...}, outfit_hoodie(b, c, K) {...}, ... };` (16개, 위 표의 id 그대로)
