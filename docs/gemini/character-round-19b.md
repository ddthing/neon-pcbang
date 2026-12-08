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

## 19-2차 「멜빵 3벌 다시」 (3개 함수: `outfit_overalls` `outfit_overalls_daily` `outfit_gardener`)

19차에서 옷 13벌은 게임에 들어갔다. 멜빵 3벌만 다시 그린다. 받는 값 `c`와 규칙은 19차와 같다(`c.shell(모양, 색)`, `fz`·`sub`·`acc`·`tie`·`hasNeckAcc`·`hasCenterPat`, **껍질 포함 부품 5개 이하**, 0.1 미만 부품 금지).

### 지난번 결과가 안 된 이유 (사용자·클로드 검수)

1. **셔츠를 흰색(`c.acc`)으로 입혔더니 소매(팔 함수가 `look.outfit` 색으로 그림)와 색이 안 맞고, 둥근 가슴 덮개만 떠서 턱받이·앞치마처럼 보인다.** 멜빵바지로 안 읽힌다.
2. **어깨끈(`band`)이 몸 안에 묻혀 거의 안 보인다.** 멜빵의 핵심이 끈인데 사라졌다.
3. **납작한 `box` 판은 옆에서 보면 둥근 몸 밖으로 판처럼 튀어나온다.** 앞뒤 판 장식은 납작한 공(`ball`, z 크기 0.1~0.14)으로, 껍질 표면에 반쯤 묻히게.

### 이번 방향

- 몸판(껍질)은 **`look.outfit` 색 한 겹**으로 지금처럼 몸 전체. 셔츠 겹은 쓰지 않는다(소매 색과 맞추기 위해).
- **어깨끈 2줄을 가장 크게**: 굵기 0.1 이상의 `pill`을 허리 앞 → 어깨 위 → 등까지 보이게(앞에서도 뒤에서도 끈이 보여야 한다). 색은 `c.sub`(몸판보다 진한 톤)로 확실히 대비. 끈 앞 끝에 `c.tie` 색 큰 단추(지름 0.1 이상).
- 허리 아래 바지 부분은 밑단 띠(`ring`, `c.sub`)나 바지 껍질 한 겹으로 「바지」로 읽히게.
- 세 벌을 다르게: 기본 = 짧은 멜빵 반바지, 일상 = 청멜빵(끈 2줄 + 가슴 큰 주머니), 가드너 = 끈 1줄 대각선 + 큰 앞주머니 또는 흙 묻은 무릎 패치 같은 특징 하나.
- 키 50픽셀(게임 크기)에서 **「어깨끈 두 줄」이 보이면 성공**이다.

### 지금 게임 코드 (옛 멜빵, 끈 굵기·위치 참고)

```js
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
```

결과: `const MODELS = { outfit_overalls(b, c, K) {...}, outfit_overalls_daily(b, c, K) {...}, outfit_gardener(b, c, K) {...} };`
