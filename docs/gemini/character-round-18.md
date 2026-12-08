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

## 18차 「종별 귀·꼬리」 (20개 함수)

멀리서 봐도 **귀와 꼬리만으로 종을 알아보게** 하는 게 목표다. 실루엣을 과장해서 크고 또렷하게.

| id | 부위 | `c` 로 받는 값 | 부품 상한 |
|---|---|---|---|
| `ear_<종>` | 귀 (머리 좌표: 머리 가운데 약 (0, 1.06, 0), 정수리 약 1.4) | `look, f(털색), inner(귀 안쪽 색)` | **4개** |
| `tail_<종>` | 꼬리 (엉덩이 뒤 `z = c.tz`) | `look, sb, bodyY, f, tz, tailWag(좌우 흔들기 각)` | **3개** |

- 대상 종: `cat` `bear` `bunny` `mouse` `giraffe` `tiger` `dog` `squirrel` `penguin` `dolphin` → `ear_bear`·`tail_bear` … 처럼 종마다 하나씩.
- 귀는 머리를 따라 움직이므로 머리 기준 고정 좌표로 그린다(흔들기는 렌더러가 해 준다). 꼬리는 `tailWag`를 회전에 넣어 **흔들리게**.
- 종별 대표 특징: 토끼 = 길게 선 귀, 고양이 = 둥근 삼각 귀 + 긴 휜 꼬리, 여우(`tiger`) = 크고 뾰족한 귀 + 굵은 복슬 꼬리 + 흰 끝, 곰 = 동그란 귀 + 짧은 꼬리, 쥐 = 큰 원형 귀 + 가는 분홍 꼬리, 기린 = 작은 귀 + 뿔 2개 + 끝이 술 달린 꼬리, 강아지 = 처진 귀 + 위로 말린 꼬리, 다람쥐 = 뾰족 귀 + 몸만 한 꼬리, 펭귄 = 귀 없음 + 작은 꽁지, 돌고래 = 머리 위 등지느러미 + 꼬리지느러미.
- 머리 둘레(반지름 약 0.31~0.36) 속으로 귀 뿌리가 살짝 묻히게 — 떠 보이지 않게.

### 지금 코드 (참고 — 이걸 더 좋게 다시 짠다. 종마다 함수 하나로 나눈다)

지금은 `switch`로 묶여 있다. `EAR_INNER[종]`은 새 함수에선 `c.inner`, `look.fur`는 `c.f`, `sb.tailZ`는 `c.tz`.

```js
function earParts(b, look) {
  const f = look.fur;
  const inner = EAR_INNER[look.species] || "#F5C6D4";
  switch (look.species) {
    case "bunny":
      // 토끼: 길고 보들보들한 봉제 귀 (pill) + 핑크 귀 안쪽
      b.add("pill", "plush", f, -0.23, 1.74, -0.03, 0.34, 0.6, 0.26, 0, 0, 0.16);
      b.add("pill", "plush", f, 0.23, 1.74, -0.03, 0.34, 0.6, 0.26, 0, 0, -0.16);
      b.add("pill", "plush", inner, -0.23, 1.72, 0.05, 0.17, 0.4, 0.1, 0, 0, 0.16);
      b.add("pill", "plush", inner, 0.23, 1.72, 0.05, 0.17, 0.4, 0.1, 0, 0, -0.16);
      break;
    case "bear":
    case "mouse":
    case "giraffe": {
      const r = look.species === "mouse" ? 0.42 : 0.32;
      b.add("ball", "plush", f, -0.39, 1.48, -0.02, r, r, r * 0.56);
      b.add("ball", "plush", f, 0.39, 1.48, -0.02, r, r, r * 0.56);
      b.add("ball", "plush", inner, -0.39, 1.48, 0.05, r * 0.56, r * 0.56, r * 0.28);
      b.add("ball", "plush", inner, 0.39, 1.48, 0.05, r * 0.56, r * 0.56, r * 0.28);
      if (look.species === "giraffe") {
        b.add("pill", "plush", "#B88C54", -0.14, 1.62, -0.02, 0.12, 0.22, 0.12);
        b.add("pill", "plush", "#B88C54", 0.14, 1.62, -0.02, 0.12, 0.22, 0.12);
      }
      break;
    }
    case "dog":
      // 강아지: 머리 옆에서 붙어 아래로 벌어지며 축 처진 봉제 귀 (윗끝이 머리 쪽, 아랫끝이 바깥쪽)
      b.add("pill", "plush", "#C5A888", -0.54, 1.1, -0.02, 0.3, 0.52, 0.28, 0, 0, -0.28);
      b.add("pill", "plush", "#C5A888", 0.54, 1.1, -0.02, 0.3, 0.52, 0.28, 0, 0, 0.28);
      break;
    case "tiger":
      // 여우(내부 키 tiger): 고양이보다 길쭉하고 뾰족한 귀 + 흰 안쪽 귀
      b.add("earCat", "plush", f, -0.32, 1.58, -0.02, 0.42, 0.62, 0.34, 0, 0, 0.26);
      b.add("earCat", "plush", f, 0.32, 1.58, -0.02, 0.42, 0.62, 0.34, 0, 0, -0.26);
      b.add("earCat", "plush", PALETTE.white, -0.32, 1.55, 0.07, 0.24, 0.38, 0.16, 0, 0, 0.26);
      b.add("earCat", "plush", PALETTE.white, 0.32, 1.55, 0.07, 0.24, 0.38, 0.16, 0, 0, -0.26);
      break;
    case "cat":
    case "squirrel":
      // 고양이·다람쥐: 통통한 둥근 삼각 봉제 귀 + 파스텔 안쪽 귀
      b.add("earCat", "plush", f, -0.33, 1.52, -0.02, 0.44, 0.44, 0.36, 0, 0, 0.32);
      b.add("earCat", "plush", f, 0.33, 1.52, -0.02, 0.44, 0.44, 0.36, 0, 0, -0.32);
      b.add("earCat", "plush", inner, -0.33, 1.5, 0.07, 0.24, 0.27, 0.16, 0, 0, 0.32);
      b.add("earCat", "plush", inner, 0.33, 1.5, 0.07, 0.24, 0.27, 0.16, 0, 0, -0.32);
      break;
    case "dolphin":
      b.add("earCat", "plush", f, 0, 1.56, -0.18, 0.26, 0.34, 0.32, 0, -0.45, 0);
      break;
    case "sheep": {
      // 양: 얼굴만 남기고 머리 전체를 덮는 풍성한 양털(실루엣 식별자) + 옆으로 처진 귀 + 작은 뿔
      const wool = "#FFF9EE";
      // 뒤통수·정수리를 통째로 덮는 큰 덩어리
      b.add("ball", "plush", wool, 0, 1.3, -0.2, 1.02, 0.98, 0.86);
      b.add("ball", "plush", wool, 0, 1.6, -0.04, 0.86, 0.6, 0.84);
      // 이마 위 앞머리 털 (얼굴 윗선을 따라 5개)
      for (let i = 0; i < 5; i++) {
        const a = (i - 2) * 0.42;
        b.add("ball", "plush", wool, Math.sin(a) * 0.4, 1.5 + Math.cos(a) * 0.06, 0.3 * Math.cos(a), 0.34, 0.3, 0.3);
      }
      // 정수리 몽글 털 (두 겹 고리 + 꼭대기)
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        b.add("ball", "plush", wool, Math.sin(a) * 0.36, 1.72, -0.04 + Math.cos(a) * 0.34, 0.36, 0.32, 0.36);
      }
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.3;
        b.add("ball", "plush", wool, Math.sin(a) * 0.18, 1.9, -0.04 + Math.cos(a) * 0.18, 0.32, 0.3, 0.32);
      }
      b.add("ball", "plush", wool, 0, 2.0, -0.04, 0.3, 0.26, 0.3);
      // 옆·뒤 둘레 털 (볼 옆에서 뒤통수까지)
      for (let i = 0; i < 9; i++) {
        const a = 0.95 + (i / 8) * (Math.PI * 2 - 1.9);
        b.add("ball", "plush", wool, Math.sin(a) * 0.5, 1.22 + (i % 2) * 0.16, -0.06 + Math.cos(a) * 0.46, 0.38, 0.36, 0.38);
      }
      // 처진 귀 (털 밖으로 나온다) + 뿔
      b.add("pill", "plush", f, -0.66, 1.2, 0.08, 0.2, 0.38, 0.16, 0, 0, -1.15);
      b.add("pill", "plush", f, 0.66, 1.2, 0.08, 0.2, 0.38, 0.16, 0, 0, 1.15);
      b.add("pill", "plush", "#F5C6D4", -0.66, 1.19, 0.13, 0.1, 0.24, 0.06, 0, 0, -1.15);
      b.add("pill", "plush", "#F5C6D4", 0.66, 1.19, 0.13, 0.1, 0.24, 0.06, 0, 0, 1.15);
      b.add("ring", "plush", "#D9B78F", -0.5, 1.62, 0.04, 0.26, 0.26, 0.6);
      b.add("ring", "plush", "#D9B78F", 0.5, 1.62, 0.04, 0.26, 0.26, 0.6);
      break;
    }
    default:
      break;
  }
}

function tailParts(b, look, bodyY, sb, tailWag) {
  const f = look.fur;
  const tz = sb.tailZ;
  switch (look.species) {
    case "cat":
      b.add("tailCurve", "plush", f, 0, bodyY - 0.10, tz, 0.95, 0.95, 0.95, tailWag * 1.4, -0.05, tailWag * 0.7);
      break;
    case "tiger":
      // 여우(내부 키 tiger): 굵고 복슬한 꼬리 + 흰 꼬리 끝 (예전 호랑이 줄무늬 링은 여우처럼 보여 혼란)
      b.add("tailCurve", "plush", f, 0, bodyY - 0.10, tz, 1.45, 1.05, 1.45, tailWag * 1.3, -0.05, tailWag * 0.6);
      b.add("ball", "plush", f, 0, bodyY + 0.06, tz - 0.42, 0.3, 0.3, 0.3, tailWag * 1.1);
      b.add("ball", "plush", PALETTE.white, 0, bodyY + 0.26, tz - 0.52, 0.22, 0.22, 0.22, tailWag * 1.1);
      break;
    case "dog":
      b.add("tailCurve", "plush", f, 0, bodyY - 0.06, tz, 1.10, 0.62, 0.85, tailWag * 2.1, -0.1, tailWag * 1.1);
      break;
    case "bunny":
    case "bear":
      b.add("ball", "plush", look.species === "bunny" ? PALETTE.white : f, 0, bodyY - 0.09, tz - 0.02, 0.24, 0.23, 0.24, tailWag);
      break;
    case "sheep":
      // 양: 등 뒤 양털 뭉치 + 동그란 꼬리
      // 몸통을 한 바퀴 두르는 양털 (목 둘레 + 허리 둘레) + 동그란 꼬리
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        b.add("ball", "plush", "#FFF9EE", Math.sin(a) * 0.3, bodyY + 0.2, Math.cos(a) * 0.3, 0.3, 0.24, 0.3);
        b.add("ball", "plush", "#FFF9EE", Math.sin(a + 0.4) * 0.34, bodyY - 0.02, Math.cos(a + 0.4) * 0.34, 0.32, 0.28, 0.32);
      }
      b.add("ball", "plush", "#FFF9EE", 0, bodyY - 0.1, tz - 0.08, 0.28, 0.26, 0.28, tailWag);
      break;
    case "squirrel":
      b.add("ball", "plush", f, 0, bodyY + 0.14, tz - 0.11, 0.40, 0.58, 0.36, tailWag, -0.3);
      b.add("ball", "plush", "#EDD0B2", 0, bodyY + 0.48, tz - 0.18, 0.33, 0.36, 0.30, tailWag);
      break;
    case "mouse":
      b.add("tailCurve", "plush", "#EBBAC6", 0, bodyY - 0.12, tz, 0.55, 0.85, 0.88, tailWag * 1.6, -0.32, tailWag * 0.6);
      break;
    case "giraffe":
      b.add("tailCurve", "plush", f, 0, bodyY - 0.06, tz, 0.58, 0.72, 0.72, tailWag * 1.2, -1.05);
      b.add("ball", "plush", "#7C5A3C", 0, bodyY - 0.24, tz - 0.38, 0.14, 0.16, 0.14, tailWag);
      break;
    case "penguin":
      b.add("earCat", "plush", f, 0, bodyY - 0.12, tz - 0.02, 0.26, 0.28, 0.20, tailWag, -1.15);
      break;
    case "dolphin":
      b.add("pill", "plush", f, 0, bodyY - 0.08, tz - 0.08, 0.18, 0.34, 0.18, tailWag, -0.95);
      b.add("earCat", "plush", f, -0.12, bodyY - 0.04, tz - 0.28, 0.22, 0.24, 0.12, tailWag + 0.45, -1.35);
      b.add("earCat", "plush", f, 0.12, bodyY - 0.04, tz - 0.28, 0.22, 0.24, 0.12, tailWag - 0.45, -1.35);
      break;
    default:
      break;
  }
}
```

결과: `const MODELS = { ear_cat(b, c, K) {...}, tail_cat(b, c, K) {...}, ... };` (20개)
