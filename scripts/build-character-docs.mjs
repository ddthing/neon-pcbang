#!/usr/bin/env node
// 캐릭터 리디자인 제미나이 의뢰서 생성: docs/gemini/character-round-<n>.md
// 지금 코드(렌더러의 기본 부위 함수)를 그대로 붙여 넣는다. 사용: node scripts/build-character-docs.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { SPECIES_BODY } from "../public/tycoon-renderer.js";
import { AVATAR_WARDROBE } from "../public/tycoon-wardrobe.mjs";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const renderer = read("public/tycoon-renderer.js");
function fnSource(name) {
  const m = renderer.match(new RegExp(`^function ${name}\\(`, "m"));
  if (!m) throw new Error(`no function ${name}`);
  let i = renderer.indexOf(") {", m.index) + 2, depth = 0;
  for (let j = i; j < renderer.length; j++) {
    if (renderer[j] === "{") depth++;
    else if (renderer[j] === "}" && --depth === 0) return renderer.slice(m.index, j + 1);
  }
  throw new Error(`unclosed ${name}`);
}
const palette = (() => {
  const a = renderer.indexOf("export const PALETTE = {"), e = renderer.indexOf("};", a);
  return renderer.slice(a, e + 2);
})();
const SPECIES = AVATAR_WARDROBE.skins.map((s) => s.species);
const speciesRows = AVATAR_WARDROBE.skins.map((s) => {
  const b = SPECIES_BODY[s.species];
  return `| \`${s.species}\` | ${s.name} | ${s.base} | ${b.sx} × ${b.sy} × ${b.sz} | ${b.armX} | ${b.footX} | ${b.tailZ} |`;
}).join("\n");

const COMMON = `# 제미나이 의뢰 — 캐릭터 리디자인

너는 이 게임(길모퉁이 PC방 타이쿤, Three.js 로우폴리 3D 아이소메트릭)의 3D 아트 담당이다. 지금까지 가구 1~14차와 동네 건물 15~16차를 그렸고 전부 게임에 들어갔다. 이번엔 **손님·사장님 캐릭터**를 다시 그린다.

## 이 게임 캐릭터 규칙 (STYLE_GUIDE.md 요약 — 어기면 다시 그린다)

- **봉제인형(Plushie) 로우폴리 + 1.5~2등신 SD**: 큰 만두형 머리 + 작은 배 모양 몸통 + 짧은 콩알 팔다리.
- **머리·몸통 메시는 공유**: 머리(\`head\`)와 몸통(\`body\`) 도형은 모든 종이 같이 쓴다. 새 모양을 만들지 말고, 크기·비율을 조금 바꾸거나 그 위에 부품을 덧붙인다. 머리와 얼굴(표정 텍스처)은 이번에 건드리지 않는다.
- **순흑·형광·금속 광택 금지**. 색은 파스텔 + 차분한 그림자색. 진한 선은 \`#5A4F6B\` 정도까지.
- **게임 화면에서 캐릭터는 키 40~60픽셀**이다. 0.08보다 작은 부품은 화면에 안 보이고 성능만 먹는다. **작게 봐도 알아보이게, 특징은 과장해서 크게.**

## 성능 예산 (중요)

- 지금 손님 한 명이 부품 37개·삼각형 약 4,500개다. 손님이 30~40명이면 매장 전체만큼 무겁다. **이번 리디자인은 품질을 올리면서 부품 수를 줄이는 게 목표**다.
- 부품 하나가 삼각형 약 140개(공·캡슐). 아래 차수마다 **부위별 부품 상한**이 있다. 넘기지 않는다.
- 같은 모양을 여러 번 겹쳐 그라데이션을 내지 않는다. 한 부품으로 크게.

## 좌표·함수 모양

- 캐릭터 원점 = 두 발 사이 바닥(y = 0). **앞 = +Z**, 오른쪽 = +X(캐릭터 기준 왼손은 -X). 렌더러가 캐릭터 위치·방향·크기·걷기 출렁임을 이미 곱해 준다 — 너는 캐릭터 자기 좌표로만 그린다.
- 대략의 높이: 발바닥 0, 몸통 가운데 \`bodyY\`(서 있을 때 0.42, 앉을 때 0.44), 머리 가운데 약 1.06 — 머리는 만두형으로 **가로 반지름 약 0.6, 세로 약 0.48, 앞뒤 약 0.5**, 정수리 약 1.54, 얼굴 앞면 z 약 0.5.
- \`b.add(geo, mat, hex, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0, pick = null)\` — 가구 때와 같다. 회전 순서 YXZ. 크기 1 = 도형 기본 크기(공 지름 1, 상자 한 변 1, 캡슐 지름 0.64·길이 1.08).
- 쓸 수 있는 도형 \`geo\`: \`box\` \`cyl\` \`cone\` \`ball\` \`pill\` \`dome\` \`disc\` \`ring\` \`band\`(반 고리) \`arch\` \`star\` \`heart\` \`earCat\`(둥근 삼각 귀) \`tailCurve\`(휘어진 꼬리) \`foot\`(봉제 발) \`hand\`(벙어리장갑 손) \`sole\`(발바닥 원) \`body\`(공유 몸통).
- 재질 \`mat\`: \`"plush"\`(기본 매트 천), \`"paw"\`(손발 박음선 텍스처), \`"paw_pad"\`(젤리 발바닥 무늬, \`sole\`에만), 몸통은 \`c.bodyMat\`(털 무늬 텍스처). \`"glow"\` 쓰지 않는다.
- 함수 모양: \`이름(b, c, K)\`. \`c\` = 부위마다 넘겨주는 값(아래 표), \`K.PALETTE\` = 게임 공용 색.
- 결과는 \`const MODELS = { 이름(b, c, K) {...}, ... };\` 하나로 준다. 설명 주석은 한국어로 짧게.

\`\`\`js
${palette}
\`\`\`

## 종 11가지 (털색·몸 비율)

| species | 이름 | 털 기본색 | 몸 배율 sx × sy × sz | 팔 x | 발 x | 꼬리 z |
|---|---|---|---|---|---|---|
${speciesRows}

- \`c.look.fur\` = 실제 털색(위 기본색 또는 개인 색), \`c.look.outfit\` = 옷 몸판 색, \`c.look.species\` = 종. \`c.sb\` = 위 표의 종별 배율 묶음 \`{ sx, sy, sz, armX, footX, tailZ }\`.
- 여우는 내부 키가 \`tiger\`다(예전 이름). 사람(\`human\`)은 게임에서 손님으로 나오면 동물로 바뀌어 거의 안 보인다 — 귀·꼬리 없음.
`;

const R17 = `${COMMON}
---

## 17차 「캐릭터 몸 — 몸통·팔·손·발」 (3개 함수)

모든 종이 같이 쓰는 몸 뼈대다. 종별 차이는 \`c.sb\` 배율과 \`c.look\` 색으로만 낸다.

| id | 부위 | \`c\` 로 받는 값 | 부품 상한 |
|---|---|---|---|
| \`char_torso\` | 몸통(털) | \`look, sb, bodyY, bodyMat, pick, sitting, walking, t\` | **3개** |
| \`char_feet\` | 두 발 | \`look, sb, pawCol(발 색), sitting, walking, stepZ, stepYL, stepYR, toeTilt, hasPawPad\` | **4개** (두 발 합쳐서) |
| \`char_arm\` | 한쪽 소매 + 손 (좌우 한 번씩 불림) | \`look, sb, side(-1 왼·+1 오른), sw(앞뒤 흔들기 각), az, tilt, sx·sy(어깨 위치), sitting, walking\` | **3개** (한쪽) |

- **몸통 \`char_torso\`**: 공유 \`body\` 도형 + \`c.bodyMat\` 재질을 그대로 쓴다(털 무늬 텍스처가 여기에 감긴다). 그 위에 배 털 패치·작은 엉덩이 같은 걸 덧붙여도 좋다. 옷은 다른 부위(다음 차수)가 그 위에 입힌다 — 몸통 크기(지금 \`0.56·0.62·0.56 × sb\`)를 크게 바꾸면 옷이 뜨거나 파묻힌다. **±8% 안**에서만.
- **발 \`char_feet\`**: 걷기 값(\`stepZ\` 앞뒤, \`stepYL/R\` 들림, \`toeTilt\` 발끝 기울기)을 그대로 써서 **걸을 때 움직이게**. 앉으면(\`sitting\`) 발을 앞으로 뻗어 발바닥이 보이게(\`hasPawPad\`면 젤리 발바닥 \`sole\` + \`"paw_pad"\`). 지금보다 **조금 크고 통통하게** — 작은 화면에서 발이 점처럼 보인다.
- **팔 \`char_arm\`**: 소매(\`c.look.outfit\` 색) + 손(\`c.look.fur\` 색, \`"paw"\`). 어깨 \`(sx, sy, az)\`에서 \`tilt\`(옆 벌림)·\`sw\`(앞뒤 흔들기)를 그대로 써서 움직이게. 손은 소매 끝에 붙는다. **함수 끝에서 손에 물건을 쥘 자리 \`{ hx, hy, hz }\`를 return** 한다(마이크·텀블러가 여기에 붙는다). 손을 지금보다 **조금 크게** — 손짓이 보이게.
- 앉은 자세·걷는 자세·서 있는 자세 모두 자연스러워야 한다(옷 소매가 몸통을 뚫거나 발이 바닥 밑으로 내려가지 않게).

### 지금 코드 (참고 — 이걸 더 좋게 다시 짠다)

\`\`\`js
${fnSource("defaultTorso")}

${fnSource("defaultFeet")}

${fnSource("defaultArm")}
\`\`\`

결과: \`const MODELS = { char_torso(b, c, K) {...}, char_feet(b, c, K) {...}, char_arm(b, c, K) {...} };\`
`;

const earSpecies = SPECIES.filter((s) => s !== "human");
const R18 = `${COMMON}
---

## 18차 「종별 귀·꼬리」 (${earSpecies.length * 2}개 함수)

멀리서 봐도 **귀와 꼬리만으로 종을 알아보게** 하는 게 목표다. 실루엣을 과장해서 크고 또렷하게.

| id | 부위 | \`c\` 로 받는 값 | 부품 상한 |
|---|---|---|---|
| \`ear_<종>\` | 귀 (머리 좌표: 머리 가운데 약 (0, 1.06, 0), 정수리 약 1.4) | \`look, f(털색), inner(귀 안쪽 색)\` | **4개** |
| \`tail_<종>\` | 꼬리 (엉덩이 뒤 \`z = c.tz\`) | \`look, sb, bodyY, f, tz, tailWag(좌우 흔들기 각)\` | **3개** |

- 대상 종: ${earSpecies.map((s) => `\`${s}\``).join(" ")} → \`ear_bear\`·\`tail_bear\` … 처럼 종마다 하나씩.
- 귀는 머리를 따라 움직이므로 머리 기준 고정 좌표로 그린다(흔들기는 렌더러가 해 준다). 꼬리는 \`tailWag\`를 회전에 넣어 **흔들리게**.
- 종별 대표 특징: 토끼 = 길게 선 귀, 고양이 = 둥근 삼각 귀 + 긴 휜 꼬리, 여우(\`tiger\`) = 크고 뾰족한 귀 + 굵은 복슬 꼬리 + 흰 끝, 곰 = 동그란 귀 + 짧은 꼬리, 쥐 = 큰 원형 귀 + 가는 분홍 꼬리, 기린 = 작은 귀 + 뿔 2개 + 끝이 술 달린 꼬리, 강아지 = 처진 귀 + 위로 말린 꼬리, 다람쥐 = 뾰족 귀 + 몸만 한 꼬리, 펭귄 = 귀 없음 + 작은 꽁지, 돌고래 = 머리 위 등지느러미 + 꼬리지느러미.
- 머리 둘레(반지름 약 0.31~0.36) 속으로 귀 뿌리가 살짝 묻히게 — 떠 보이지 않게.

### 지금 코드 (참고 — 이걸 더 좋게 다시 짠다. 종마다 함수 하나로 나눈다)

지금은 \`switch\`로 묶여 있다. \`EAR_INNER[종]\`은 새 함수에선 \`c.inner\`, \`look.fur\`는 \`c.f\`, \`sb.tailZ\`는 \`c.tz\`.

\`\`\`js
${fnSource("earParts")}

${fnSource("tailParts")}
\`\`\`

결과: \`const MODELS = { ear_cat(b, c, K) {...}, tail_cat(b, c, K) {...}, ... };\` (${earSpecies.length * 2}개)
`;

const outfitShapeSrc = (() => {
  const a = renderer.indexOf("const OUTFIT_SHAPE = {"), e = renderer.indexOf("};", a);
  return renderer.slice(a, e + 2);
})();
const outfitRows = AVATAR_WARDROBE.outfits.map((o) => `| \`outfit_${o.style}\` | ${o.name} | ${o.body} | ${o.sub} | ${o.accent} | ${o.tie} |`).join("\n");
const R19 = `${COMMON}
---

## 19차 「옷 16벌」 (16개 함수)

17·18차에서 몸통·팔·발·귀·꼬리가 새로 들어갔다(몸통 지금 \`0.58·0.63·0.58 × sb\`, 소매는 팔 함수가 \`c.look.outfit\` 색으로 따로 그린다). 이번엔 그 위에 입히는 **옷 몸판 + 깃 + 장식**이다.

**핵심 두 가지**
1. **작게 봐도 무슨 옷인지 보이게.** 키 50픽셀 손님에서 단추·주머니·지퍼 같은 0.05짜리 부품은 안 보인다. 옷마다 **멀리서 알아볼 특징 1~2개를 크게 과장**한다(우비 = 큰 노란 후드 챙, 요리사 = 크고 하얀 이중 여밈 + 스카프, 아이돌 = 반짝이는 큰 리본·어깨 견장, 크리스마스 = 흰 털 밑단 띠 …).
2. **부품 수를 줄인다.** 지금 옷 한 벌이 껍질 포함 **5~9개**다. **새로 그릴 땐 껍질 포함 5개 이하**(껍질 1 + 특징 부품 4). 0.1보다 작은 부품은 쓰지 않는다.

| id | 옷 이름 | 몸판 색 \`look.outfit\` | 보조 \`c.sub\` | 포인트 \`c.acc\` | 끈·장식 \`c.tie\` |
|---|---|---|---|---|---|
${outfitRows}

### 멜빵 3벌은 특히 다시 (사용자: 「지금 멜빵은 개허접함」)

\`overalls\`·\`overalls_daily\`·\`gardener\`는 지금 한 코드를 같이 써서 셋 다 똑같고, 가는 끈 2줄 + 작은 네모 주머니가 몸판과 같은 색이라 뭉개져 보인다. 멀리서 봐도 「멜빵바지」로 읽히게:
- 위는 티셔츠(\`c.acc\` 쪽 밝은 색), 아래는 바지 몸판 — **위아래 색이 확실히 갈리게**. 예: \`c.shell(셔츠 모양, c.acc)\`로 셔츠를 입히고, 그 위에 \`c.shell(짧고 조금 더 큰 바지 모양)\`을 한 겹 더(껍질 2겹 = 부품 2개). 소매는 팔 함수가 \`look.outfit\` 색으로 그린다.
- **가슴 덮개(앞판)를 크게**(몸통 앞 폭의 절반 이상), **멜빵 끈은 굵게**(지금의 2배), 끈 끝 단추는 \`c.tie\` 색으로 크게.
- 세 벌을 서로 다르게: 기본 = 짧은 멜빵 반바지 느낌, 일상 = 청멜빵, 가드너 = 큰 앞주머니 + 흙 묻은 무릎 같은 특징 1개.

- 표의 색은 기본값이다. 실제로는 \`c.look.outfit\`·\`c.sub\`·\`c.acc\`·\`c.tie\`를 써라(손님마다 색이 바뀔 수 있다). 하양은 \`K.PALETTE.cream\` 쪽으로.

### 받는 값 \`c\`

| 값 | 뜻 |
|---|---|
| \`look, sb, bodyY, t\` | 앞 차수와 같다 |
| \`shape\` | 지금 이 옷의 껍질 크기 \`{ sx, sy, sz, dy, hem? }\` (아래 \`OUTFIT_SHAPE\`) |
| \`shell(모양)\` | **옷 몸판(무늬 원단 텍스처가 감긴 껍질)을 그리는 함수.** \`c.shell(c.shape)\` 그대로 쓰거나 \`c.shell({ sx: 0.66, sy: 0.5, sz: 0.66, dy: -0.04, hem: true })\`처럼 크기를 바꿔 쓴다. \`hem: true\`면 치마 자락이 붙은 원피스 껍질. 두 번째 인자로 색을 바꿀 수 있다(\`c.shell(모양, c.acc)\` — 기본은 \`look.outfit\`). **옷마다 꼭 한 번 부른다**(부를 때마다 부품 1개로 센다 — 셔츠 + 바지처럼 두 겹이면 2개). |
| \`fz\` | 몸통 앞면 z (\`0.33 × sb.sz\`) — 앞판 장식은 이 앞에 살짝 띄워 붙인다 |
| \`sub, acc, tie\` | 옷 보조색·포인트색·끈 색 |
| \`hasNeckAcc\` | 목걸이·목도리 소품을 하고 있다 → **깃·목 장식을 그리지 않는다**(겹친다) |
| \`hasCenterPat\` | 몸판 가슴 한가운데에 무늬(하트·별 등)가 있다 → **가슴 한가운데를 큰 부품으로 덮지 않는다** |

- 껍질(\`shell\`) 크기는 몸통보다 조금 커야 한다(지금 \`sx 0.63~0.67\`). 몸통이 옷 밖으로 뚫고 나오지 않게, **\`sx·sz\` 0.62 아래로 줄이지 않는다**.
- 목 둘레 깃 띠는 지금 모든 옷에 있다(\`ring\`, 포인트색). 넣을지 말지는 옷마다 네가 정한다 — 넣으면 부품 1개로 센다.
- 팔·소매·모자·헤드셋·소품(목걸이·가방 등)은 다른 부위가 그린다. 옷에서 그리지 않는다. 뒤판 장식(후드·망토)은 좋다 — 손님은 뒤로도 걷는다.
- 쓸 수 있는 도형에 \`outfitShell\`·\`outfitDress\`를 \`c.shell\`로만 쓴다(직접 \`b.add\` 하지 않는다).

### 지금 코드 (참고 — 이걸 더 좋게 다시 짠다. 옷마다 함수 하나로 나눈다)

\`\`\`js
${outfitShapeSrc}

// addCharacter 안: 옷 껍질 + 목 깃 + 장식
shell(shape);
if (!look.apron) b.add("ring", "plush", look.accent || PALETTE.cream, 0, bodyY + 0.175 * sb.sy, 0, 0.52 * sb.sx, 0.52 * sb.sz, 0.36, 0, Math.PI / 2);
outfitDetailParts(b, look, bodyY, sb, pat);

${fnSource("outfitDetailParts")}

${fnSource("outfitSilhouettePart")}
\`\`\`

결과: \`const MODELS = { outfit_overalls(b, c, K) {...}, outfit_hoodie(b, c, K) {...}, ... };\` (16개, 위 표의 id 그대로)
`;

const R19B = `${COMMON}
---

## 19-2차 「멜빵 3벌 다시」 (3개 함수: \`outfit_overalls\` \`outfit_overalls_daily\` \`outfit_gardener\`)

19차에서 옷 13벌은 게임에 들어갔다. 멜빵 3벌만 다시 그린다. 받는 값 \`c\`와 규칙은 19차와 같다(\`c.shell(모양, 색)\`, \`fz\`·\`sub\`·\`acc\`·\`tie\`·\`hasNeckAcc\`·\`hasCenterPat\`, **껍질 포함 부품 5개 이하**, 0.1 미만 부품 금지).

### 지난번 결과가 안 된 이유 (사용자·클로드 검수)

1. **셔츠를 흰색(\`c.acc\`)으로 입혔더니 소매(팔 함수가 \`look.outfit\` 색으로 그림)와 색이 안 맞고, 둥근 가슴 덮개만 떠서 턱받이·앞치마처럼 보인다.** 멜빵바지로 안 읽힌다.
2. **어깨끈(\`band\`)이 몸 안에 묻혀 거의 안 보인다.** 멜빵의 핵심이 끈인데 사라졌다.
3. **납작한 \`box\` 판은 옆에서 보면 둥근 몸 밖으로 판처럼 튀어나온다.** 앞뒤 판 장식은 납작한 공(\`ball\`, z 크기 0.1~0.14)으로, 껍질 표면에 반쯤 묻히게.

### 이번 방향

- 몸판(껍질)은 **\`look.outfit\` 색 한 겹**으로 지금처럼 몸 전체. 셔츠 겹은 쓰지 않는다(소매 색과 맞추기 위해).
- **어깨끈 2줄을 가장 크게**: 굵기 0.1 이상의 \`pill\`을 허리 앞 → 어깨 위 → 등까지 보이게(앞에서도 뒤에서도 끈이 보여야 한다). 색은 \`c.sub\`(몸판보다 진한 톤)로 확실히 대비. 끈 앞 끝에 \`c.tie\` 색 큰 단추(지름 0.1 이상).
- 허리 아래 바지 부분은 밑단 띠(\`ring\`, \`c.sub\`)나 바지 껍질 한 겹으로 「바지」로 읽히게.
- 세 벌을 다르게: 기본 = 짧은 멜빵 반바지, 일상 = 청멜빵(끈 2줄 + 가슴 큰 주머니), 가드너 = 끈 1줄 대각선 + 큰 앞주머니 또는 흙 묻은 무릎 패치 같은 특징 하나.
- 키 50픽셀(게임 크기)에서 **「어깨끈 두 줄」이 보이면 성공**이다.

### 지금 게임 코드 (옛 멜빵, 끈 굵기·위치 참고)

\`\`\`js
${fnSource("outfitDetailParts")}
\`\`\`

결과: \`const MODELS = { outfit_overalls(b, c, K) {...}, outfit_overalls_daily(b, c, K) {...}, outfit_gardener(b, c, K) {...} };\`
`;

const hairHatSrc = (() => {
  const f = fnSource("hairAndHatParts");
  // 슬롯 연결 줄(hairFn·hatFn)은 빼고 옛 코드 모양으로 보여 준다
  return (f.slice(0, f.indexOf("  const faceZ")) + "  // … (아래는 얼굴 소품 — 21차)\n}")
    .split("\n").filter((l) => !/const (hairFn|hatFn) =|if \(hairFn\) hairFn\(|if \(hatFn\) hatFn\(|^\s*if \(hairFn\) \{$/.test(l)).join("\n")
    .replace("    else b.add(\"head\"", "    b.add(\"head\"").replace("    } else if (hs === 0) {", "    if (hs === 0) {").replace("  else if (hat) {", "  if (hat) {");
})();
const HAT_GROUP = { headset: "헤드셋형", catphone: "헤드셋형", earmuffs: "헤드셋형", witch: "고깔형", santa: "고깔형", sleepcap: "고깔형", strawhat: "챙 모자형", safari: "챙 모자형", bucket: "챙 모자형", beret: "둥근 모자형", beanie: "둥근 모자형", rainhood: "둥근 모자형", chefhat: "혼자", crown: "혼자", flower: "혼자" };
const hatRows = AVATAR_WARDROBE.headsets.filter((h) => h.kind).map((h) => `| \`hat_${h.kind}\` | ${h.name} | ${h.color} | ${h.band} | ${HAT_GROUP[h.kind] || ""} |`).join("\n");
const hairRows = AVATAR_WARDROBE.hairs.map((h, i) => `| \`hair_${i}\` | ${h.name} |`).join("\n");
const R20 = `${COMMON}
---

## 20차 「모자 15종 + 사람 머리 7종」 (22개 함수)

### 핵심

1. **모자는 머리 위 실루엣이라 작게 봐도 가장 잘 보이는 부위다. 크게, 과장해서.** 키 50픽셀에서 모자 이름이 바로 떠올라야 한다.
2. **지금은 여러 모자가 같은 코드를 나눠 써서 똑같이 생겼다**(아래 표 「지금 묶음」). 마녀 모자·산타 모자·수면 나이트캡이 같은 고깔, 밀짚모자·사파리모·버킷햇이 같은 챙 모자, 베레모·비니·우비 후드가 같은 둥근 덩어리다. **모자마다 다른 모양으로.**
3. **부품 상한: 모자 4개, 머리 5개**(머리 덮개 포함). 0.1 미만 부품 금지.

### 모자 \`hat_<종류>\` (15개)

| id | 이름 | 주색 \`c.col\` | 띠색 \`c.band\` | 지금 묶음 |
|---|---|---|---|---|
${hatRows}

- 받는 값 \`c = { look, col, band, y, species, t }\`. **높이는 꼭 \`c.y(값)\`으로** 쓴다(\`c.y(1.54)\` = 정수리). 걷기·앉기에 머리가 오르내리는 것을 \`c.y\`가 더해 준다. x·z는 그대로.
- 머리 크기: 가로 반지름 약 0.6(귀 높이에서), 세로 0.48, 앞뒤 0.5, 정수리 \`c.y(1.54)\`. 모자 밑면이 머리에 살짝 묻히게 — 떠 보이지 않게.
- **귀와 겹침**: 토끼(\`bunny\`)·여우(\`tiger\`)·고양이(\`cat\`)는 귀가 정수리 위로 높이 솟는다(토끼는 약 \`c.y(2.0)\`까지). 귀가 모자를 뚫고 나오는 건 귀여우니 괜찮다. 다만 모자가 귀 위에 떠 있으면 안 된다. 필요하면 \`c.species\`로 그 종만 모자를 조금 뒤로 젖히거나 키워도 된다.
- 헤드셋형(게이밍 헤드셋·고양이귀 헤드폰·귀마개)은 머리 양옆(x 약 ±0.6, \`c.y(1.08)\`)에 귀 패드. 고양이귀 헤드폰만 귀 안쪽 작은 불빛에 \`"glow"\`를 써도 된다(지금처럼 \`c.t\`로 색이 천천히 바뀌는 건 유지해도 되고 빼도 된다).
- 왕관은 지금 작아서 안 보인다 — 크게. 화관은 꽃 5송이를 큰 꽃 3송이로 줄여도 좋다.

### 사람 머리 \`hair_<0~6>\` (7개)

| id | 이름 |
|---|---|
${hairRows}

- 사람 머리는 **사장님(플레이어)이 사람 종일 때만** 보인다(손님은 모두 동물). 그래서 모자보다 우선순위가 낮다 — 부품을 줄이는 데 집중.
- 받는 값 \`c = { look, hc(머리색), acc(리본 등 포인트색), y, hasHat, t }\`. **머리 덮개(지금 \`b.add("head", "plush", hc, 0, c.y(1.145), -0.05, 0.665, 0.65, 0.655)\`)도 함수 안에서 그린다**(부품 1개로 센다). 지금 머리 한 종에 부품 6~11개 → **5개 이하**.
- \`c.hasHat\`이면 모자가 위에 얹힌다 — 정수리 위로 솟는 번·폼폼은 빼거나 낮춘다.

### 지금 코드 (참고 — 이걸 더 좋게 다시 짠다. 종류마다 함수 하나로 나눈다)

\`y(v)\` = \`c.y(v)\`, \`look.hair\` = \`c.hc\`, \`hAcc\` = \`c.acc\`, \`hat.color\`/\`c\` = \`c.col\`, \`band\` = \`c.band\`, \`look.hat\` 있음 = \`c.hasHat\`.

\`\`\`js
${hairHatSrc}
\`\`\`

결과: \`const MODELS = { hat_headset(b, c, K) {...}, ..., hair_0(b, c, K) {...}, ... };\` (모자 15 + 머리 7)
`;

// 옛 소품 코드 세 군데 (얼굴 = hairAndHatParts 끝, 몸 = addCharacter 목도리~제복, 손 = 팔 반복문 안)
const accFaceSrc = (() => {
  const f = fnSource("hairAndHatParts");
  return f.slice(f.indexOf("  const faceZ")).replace(/  const accN = [^\n]*\n  if \(accHasModel\(accN\)\) \{\n[^\n]*\n  \} else if/, "  if");
})();
const accBodySrc = (() => {
  const f = fnSource("addCharacter");
  const a = f.indexOf("  // 목도리 · 나비넥타이"), e = f.indexOf("  if (cosmeticParts?.length) drawCosmeticPartsBody");
  return f.slice(a, e).split("\n").filter((l) => !/const accN = |const accNew = |if \(accNew\) charModel|^\s*if \(accNew\) \{$/.test(l)).join("\n")
    .replace("if (look.accessory === 3 && !accNew) {", "if (look.accessory === 3) {")
    .replace("} else if ((look.accessory === 4 && !accNew) || (look.isBoss && !(accNew && accN === 4))) {", "} else if (look.accessory === 4 || look.isBoss) {")
    .replace("  } else if (look.accessory === 5) {", "  if (look.accessory === 5) {");
})();
const accHandSrc = (() => {
  const f = fnSource("addCharacter");
  const a = f.indexOf("    if (!opts.tool) {"), e = f.indexOf("\n  }\n", a);
  return f.slice(a, e).split("\n").filter((l) => !/if \(accNew\) \{$|charModel\(`acc/.test(l)).join("\n").replace("      } else if (side > 0 && look.accessory === 7) {", "      if (side > 0 && look.accessory === 7) {");
})();
const ACC_PHASE = { 1: "face", 2: "face", 3: "body", 4: "body", 5: "body", 6: "body", 7: "hand", 8: "body + hand", 9: "hand", 10: "body", 11: "face", 12: "face", 13: "body", 14: "face", 15: "body" };
const accRows = AVATAR_WARDROBE.accessories.map((a, i) => i && `| ${i} | ${a.name} | ${ACC_PHASE[i] || ""} |`).filter(Boolean).join("\n");
const R21 = `${COMMON}
---

## 21차 「소품 15종」 (소품마다 함수 1~2개)

### 핵심 (사용자 요청)

1. **소품은 작은 것보다 과장되는 게 낫다.** 키 50픽셀에서 무슨 소품인지 바로 보여야 한다. 안경은 얼굴 반만 한 큰 동그라미, 마이크·텀블러는 손보다 크게, 배낭은 등 절반을 덮게. **지금보다 1.3~1.6배 크게** 잡아도 좋다.
2. **부품 상한: 소품 하나에 모든 함수 합쳐 5개.** 지금은 4~8개. 0.1 미만 부품(단추·작은 반짝이) 금지 — 반짝임은 큰 부품 하나로.
3. **판(\`box\`)을 몸 앞뒤에 붙이지 않는다.** 19차 옷에서 납작한 상자가 옆에서 판처럼 튀어나와 다 고쳤다. 몸에 붙는 건 납작한 공(\`ball\`, 얇은 축 0.1~0.16)으로 표면에 반쯤 묻히게.

| 번호 | 소품 | 지금 그리는 곳 |
|---|---|---|
${accRows}

### 함수 이름과 받는 값

소품 \`n\`마다 필요한 곳에만 함수를 만든다(예: 마이크 = \`acc7_hand\`, 뱀파이어 망토·호박 = \`acc8_body\` + \`acc8_hand\`). **\`acc<n>_*\` 가 하나라도 있으면 그 소품의 옛 코드는 통째로 빠진다** — 옛 코드가 두 곳에 그리던 소품은 두 곳 다 새로 만든다.

| 함수 | 기준 좌표 | \`c\` 로 받는 값 |
|---|---|---|
| \`acc<n>_face\` | 머리 (머리와 같이 두리번거린다). 높이는 꼭 \`c.y(값)\`, 얼굴 앞면 z = \`c.faceZ\`(약 0.5, 펭귄 0.54), 눈 높이 \`c.y(1.07)\`, 눈 사이 x ±0.19 | \`look, y, faceZ, species, t\` |
| \`acc<n>_body\` | 몸통 (옷 위). 몸통 가운데 \`c.bodyY\`, 앞면 z = \`c.fz\`, 등 = \`-c.fz\`, 목 높이 \`c.bodyY + 0.2 * sb.sy\` | \`look, sb, bodyY, fz, sitting, walking, t\` |
| \`acc<n>_hand\` | 손 (좌우 손마다 한 번씩 불린다, \`c.side\` -1 왼손·+1 오른손). 쥐는 자리 \`(c.hx, c.hy, c.hz)\` | \`look, side, hx, hy, hz, sitting, walking, t\` |

- 손 소품은 **한 손만** 들게 \`if (c.side > 0)\`(오른손) 또는 \`if (c.side < 0)\`(왼손)로 거른다. 직원이 업무 도구를 들고 있으면 렌더러가 손 함수를 부르지 않는다.
- 목도리(3)·나비넥타이(4)를 하면 옷이 목 깃을 안 그린다(19차 \`hasNeckAcc\`) — 그러니 이 둘은 목을 확실히 덮어야 한다.
- 사장님은 소품이 없어도 목에 분홍 리본을 단다(옛 코드 \`look.isBoss\`). 그건 렌더러가 계속 그린다 — 나비넥타이(4)를 새로 만들면 사장님이 4번을 했을 때만 새 코드로 바뀐다.
- \`"glow"\` 재질은 렌즈 반짝임·사탕 스파클·바이저 불빛처럼 **빛나는 부분 하나**에만. 바이저·고양이귀 헤드폰처럼 \`c.t\`로 색이 천천히 바뀌는 건 유지해도 된다.
- 귀 큰 종(토끼·여우·고양이)·뿔(기린)·지느러미(돌고래)와 얼굴 소품이 겹쳐도 괜찮지만, 안경 다리가 머리 속으로 사라지지 않게 귀 쪽으로 충분히 길게.

### 지금 코드 (참고 — 이걸 더 크고 또렷하게 다시 짠다)

얼굴 (\`y(v)\` = \`c.y(v)\`):

\`\`\`js
${accFaceSrc}
\`\`\`

몸 (\`0.33 * sb.sz\` 근처 = \`c.fz\`):

\`\`\`js
${accBodySrc}
\`\`\`

손:

\`\`\`js
${accHandSrc}
\`\`\`

결과: \`const MODELS = { acc1_face(b, c, K) {...}, acc3_body(b, c, K) {...}, acc7_hand(b, c, K) {...}, acc8_body(...), acc8_hand(...), ... };\`
`;

const modelSrc = (name) => {
  const m = readFileSync(new URL("public/tycoon-character-models.mjs", root), "utf8");
  const a = m.indexOf(`  ${name}(b, c, K) {`), e = m.indexOf("\n  },\n", a);
  return m.slice(a, e + 5);
};
const R21B = `${COMMON}
---

## 21-2차 「뱀파이어 망토 · VIP 제복 다시」 (3개 함수: \`acc8_body\` \`acc8_hand\` \`acc15_body\`)

21차 소품 15종 중 13종은 게임에 들어갔다. 이 둘만 다시 그린다. 받는 값 \`c\`와 규칙은 21차와 같다(\`acc<n>_body\`: \`look, sb, bodyY, fz, sitting, walking, t\` / 앞면 z = \`c.fz\`, 등 = \`-c.fz\`, 목 높이 \`c.bodyY + 0.2 * sb.sy\`). 0.1 미만 부품 금지.

### 지난번 결과가 안 된 이유 (사용자·클로드 검수)

1. **망토가 망토로 안 읽힌다.** 등에 공 하나(\`ball\` 0.9×0.72×0.22)를 붙였더니 뒤에서는 **둥근 보라 원판**, 옆에서는 등 뒤로 떨어진 **세로 판**처럼 보인다. 등에 붙이자 이번엔 아래로 처져 앞에서 다리 사이로 보였다. 붉은 깃(\`earCat\`)은 목 옆에 작게 묻혀 거의 안 보인다.
2. **VIP 제복이 제복으로 안 읽힌다.** 짙은 공 하나를 배에 붙였더니 **배에 붙인 둥근 원판·턱받이**처럼 보인다. 견장은 어깨 위에 작게 묻혀 앞에서 잘 안 보인다.

### 이번 방향

**뱀파이어 망토 (\`acc8_body\` + \`acc8_hand\`, 합쳐 부품 6개 이하)**
- 모양이 **위는 좁고(어깨 폭) 아래로 퍼지는** 종 모양이어야 망토다. 공 하나 대신 **등에 세로로 겹친 공 2~3개**(위 작은 것 → 아래 큰 것)나 \`dome\`을 거꾸로 써서 아래가 넓게.
- 망토 아래 끝은 **발 위에서 끝나게** (\`bodyY - 0.3 * sb.sy\` 근처, 앉았을 때 \`c.sitting\`이면 더 짧게). 앞에서 다리 사이로 보이면 안 된다.
- **등에 붙어서** 옆에서 봐도 몸에서 떨어진 판이 아니게: z 중심은 \`-c.fz + 0.02\` 근처, 두께(z 크기) 0.25 이상.
- **앞에서 봤을 때도 망토인 걸 알게**: 망토 가장자리가 몸 양옆으로 조금 삐져나오고(몸보다 넓게), 목 뒤로 **크게 세운 붉은 깃**(\`#9C4257\`, 높이 0.35 이상, 머리 뒤 아래까지)이 보인다. 목 앞에 큰 잠금 장식 하나(지름 0.12 이상)는 좋다.
- 호박 바구니(왼손)는 지난번 그대로 써도 된다.

**VIP 사장님 제복 (\`acc15_body\`, 부품 6개 이하)**
- **양쪽으로 여민 재킷**으로 읽히게: 짙은 보라(\`#4A3E59\`) 앞판을 **좌우 두 장**(세로로 긴 납작한 공, 몸 앞에 반쯤 묻히게)으로 나누고 가운데에 옷 색이 세로로 조금 보이게.
- **금색 견장을 크게**(\`#E6C265\`): 어깨 위가 아니라 **어깨 옆으로 튀어나오게**, 앞에서 봤을 때 몸통 실루엣 양옆에 금색이 보여야 한다.
- 분홍 어깨띠(\`#DB7A8C\`)는 대각선으로 가슴을 가로지르게 유지. 별 훈장은 지름 0.14 이상이면 하나 유지.
- 판(\`box\`) 금지, 둥근 원판 하나로 배를 덮는 것 금지.

키 50픽셀에서 **「망토 = 아래로 퍼진 보라 천 + 세운 붉은 깃」「제복 = 양옆 금 견장 + 대각선 띠」**가 보이면 성공이다.

### 지금 게임 코드 (지난번 결과에 클로드가 위치만 고친 것)

\`\`\`js
${modelSrc("acc8_body")}
${modelSrc("acc8_hand")}
${modelSrc("acc15_body")}
\`\`\`

결과: \`const MODELS = { acc8_body(b, c, K) {...}, acc8_hand(b, c, K) {...}, acc15_body(b, c, K) {...} };\`
`;

writeFileSync(new URL("docs/gemini/character-round-17.md", root), R17);
writeFileSync(new URL("docs/gemini/character-round-18.md", root), R18);
writeFileSync(new URL("docs/gemini/character-round-19.md", root), R19);
writeFileSync(new URL("docs/gemini/character-round-19b.md", root), R19B);
writeFileSync(new URL("docs/gemini/character-round-20.md", root), R20);
writeFileSync(new URL("docs/gemini/character-round-21.md", root), R21);
writeFileSync(new URL("docs/gemini/character-round-21b.md", root), R21B);
console.log("docs/gemini/character-round-17.md ~ character-round-21.md");
