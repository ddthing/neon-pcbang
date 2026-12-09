#!/usr/bin/env node
// 웹 제미나이 가구 업그레이드 꾸러미 만들기
//  1) docs/gemini/furniture-round-N.md : 지시서(furniture-brief.md) + 이번 차수 가구의 크기·높이·지금 코드
//  2) .workbench/furniture/index.html  : 지금 모델 vs 새 모델 3D 비교 작업대 (게임 렌더러를 한 파일로 묶음, esbuild 필요: npx esbuild)
// 사용: node scripts/build-furniture-workbench.mjs [--no-bundle]
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { FURNITURE_CATALOG } from "../public/tycoon-engine.mjs";
import { TARGET_IDS, ROUNDS, FIXTURES } from "./workbench/furniture-targets.mjs";
import { RANK_FURNITURE_HEIGHT } from "../public/tycoon-rank-art.mjs";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const renderer = read("public/tycoon-renderer.js");
const upgraded = read("public/tycoon-furniture-models.mjs");
const rankArt = read("public/tycoon-rank-art.mjs");

// 이미 업그레이드돼 tycoon-furniture-models.mjs로 옮긴 가구는 그쪽 함수 본문을 「지금 코드」로 쓴다.
export function modelSource(src, id) {
  const at = src.indexOf(`\n  ${id}(b, `);
  if (at < 0) return null;
  const end = src.indexOf("\n  },", at);
  return src.slice(at + 1, end + 5);
}

/** 이름으로 함수 소스 전체 (중괄호 짝 맞추기) */
export function functionSource(src, name) {
  const start = src.search(new RegExp(`^(export )?function ${name}\\(`, "m"));
  if (start < 0) throw new Error(`function ${name} not found`);
  let depth = 0;
  for (let i = src.indexOf(") {", start) + 2; i < src.length; i++) {
    if (src[i] === "{") depth++;
    else if (src[i] === "}" && --depth === 0) return src.slice(start, i + 1);
  }
  throw new Error(`unbalanced ${name}`);
}

/** furnitureModel 의 switch 에서 id 의 case 덩어리 (묶인 case 라벨은 건너뛰고 본문 끝까지) */
export function caseSource(fnSrc, id) {
  const lines = fnSrc.split("\n");
  const isLabel = (l) => /^ {4}(case "|default:)/.test(l);
  const at = lines.findIndex((l) => l.startsWith(`    case "${id}":`));
  if (at < 0) return null;
  // 여러 id가 한 몸통을 같이 쓰는 묶음(case "a": case "b": {)은 묶음 전체를 그대로 보여 준다
  let first = at;
  while (first > 0 && isLabel(lines[first - 1]) && !/break;|\}$/.test(lines[first - 1])) first--;
  let i = at + 1;
  while (i < lines.length && isLabel(lines[i])) i++;
  let end = i;
  while (end < lines.length && !isLabel(lines[end]) && !/^ {2}\}/.test(lines[end])) end++;
  while (end > first && /^\s*(\/\/.*)?$/.test(lines[end - 1])) end--; // 다음 묶음의 제목 주석·빈 줄은 빼기
  return lines.slice(first, end).join("\n");
}

const HEIGHT_SRC = renderer.slice(renderer.indexOf("const FURNITURE_HEIGHT = {"), renderer.indexOf("};", renderer.indexOf("const FURNITURE_HEIGHT = {")));
const heightOf = (id) => Number((HEIGHT_SRC.match(new RegExp(`\\b${id}: ([0-9.]+)`)) || [])[1]) || RANK_FURNITURE_HEIGHT[id] || 1.35;
const furnSrc = functionSource(renderer, "furnitureModel");
const rankSrc = functionSource(rankArt, "drawRankFurnitureModel");
const HELPERS = ["kiosk", "vending", "arcadeCab", "loungeStool", "miniPlant"];

const PC_SEAT_NOTE = `### PC 자리(\`pc_seat\`)만 다른 점 — 꼭 읽기

- 함수 인자가 하나 더 있다: \`pc_seat(b, cx, cz, w, d, M, P, K, season, o)\`. 게임이 좌석 방향에 맞게 돌려서 부르니 **앞(+Z) = 의자 쪽**으로만 그리면 된다.
- \`w\` = 책상 가로 폭(의자에 앉아서 본 폭), \`d\` = 책상 깊이. 좌석마다 다르다: 가로 좌석 2×1.5, 세로 좌석 2×1.25, 길드 원형 테이블 1.5×0.9. **숫자를 고정하지 말고 w·d 비율로** 그린다.
- 의자 중심은 \`z = cz + d/2 + 0.5\`. 의자는 책상 바닥 칸 밖(앞쪽)에 있다. 의자·러그는 앞쪽으로 \`d/2 + 1.3\`까지, 옆으로 \`±w/2 + 0.15\`까지 써도 된다 (뒤쪽 파티션은 \`-(d/2 + 0.1)\`까지).
- \`o\` = 좌석 옵션. \`o.tier\`(PC 등급 1~3: 높을수록 장비가 좋아 보이게, 2부터 헤드셋), \`o.tint\`(등급색: 본체·의자 쿠션), \`o.accent\`(구역색: 책상 옆판·파티션), \`o.rug\`(의자 밑 러그색), \`o.solo\`(1인 부스: 양옆 칸막이 벽 + 스탠드 조명), \`o.round\`(길드 원형 테이블: 책상판·옆판·파티션 없이 모니터·키보드·본체·의자만 — 큰 원형 테이블은 게임이 따로 그림), \`o.night\`(밤: 스탠드 조명만 켜짐).
- **게임이 위에 따로 그리는 것 (자리 비워 두기)**: 모니터 화면 = 중심 \`(cx, 1.16, cz - 0.2*d)\`, 크기 0.86×0.5, 앞뒤 ±0.045에 빛나는 판이 붙는다 → 모니터 베젤은 이 위치에 가로 0.95~1.05·세로 0.58~0.66·두께 0.07 이하로 두고, 화면 앞을 가리지 않는다. 본체 LED = \`(cx + 0.32*w, 0.48, cz + 0.24)\` → 본체 앞면이 이 근처에 오게(본체 위치·크기 비슷하게). 앉은 손님 = 의자 중심, 엉덩이 높이 약 0.45 → 의자 방석 윗면 0.5~0.58.
- 한 매장에 수십 개가 깔리므로 \`b.add\` 는 **최대 45개**(1인 부스·헤드셋 포함한 가장 많은 경우 기준).
- 아래 지금 코드의 \`softShadow\` = \`K.softShadow\`, \`PALETTE\` = \`K.PALETTE\`, \`CHAIR_GAP\` = 0.5. 결과는 다른 가구처럼 \`const MODELS = { pc_seat(b, cx, cz, w, d, M, P, K, season, o) { ... } }\`.
- 작업대에서 구역·PC 등급·밤을 바꿔 가며 확인한다.

`;

const KITCHEN_NOTE = `### 매점 주방 설비만 다른 점 — 꼭 읽기

- 카탈로그 가구가 아니라 매장 1층 매점 주방에 **늘 서 있는 고정 설비 5개**다. 게임은 돌리지 않고 제자리로 옮겨서만 부른다. 함수 모양은 다른 가구와 같다: \`snack_pickup(b, cx, cz, w, d, M, P, K, season)\`. \`w\`·\`d\`는 늘 표의 값으로 온다.
- **방향**: +Z = 카메라 쪽(주방 안·남쪽), -Z = 홀(북쪽, 손님 쪽), -X = 서쪽(매점 입구·계산 줄).
- 위치 관계 (북→남): 픽업 카운터(z 0) → 사장님이 서는 통로 → 조리 라인(픽업보다 +2.8) → 뒤 작업대(+5.4, 그 뒤는 외벽). POS는 픽업 카운터 서쪽 끝(픽업 중심에서 x -5.5), 냉장고는 동쪽 끝. 설비끼리 닿지 않게 **표의 가로×깊이 안**에서 그린다 (소품은 위로만).
- **게임이 따로 그리는 것 (자리 비워 두기)**:
  - 픽업 카운터 위 2.35 높이에 펜던트 조명 3개(카운터 중심 x -4.1·0·+4.1)가 내려온다 → 카운터 소품은 높이 1.9 이하.
  - 조리 라인: 사장님 조리 자리 = 스토브 가운데 \`(cx - 2.25, cz)\`. 주문이 오면 여기서 김이 오르고, 그 앞(+Z 0.6) 높이 1.3에 노란 「조리」 표시판(2.2×1.1)이 깜빡인다 → **스토브 3구는 \`x = cx - 2.87 / -2.25 / -1.63\`, 윗면 높이 1.1~1.3 그대로**, 그 위(x -3.4~-1.1)는 비워 둔다.
  - POS: 계산 줄 손님은 \`(cx - 1.25, cz + 0.6)\`에 서서 +X를 본다 → 화면·카드 단말기는 서쪽(-X)을 보고, 몸통은 x -0.6보다 서쪽으로 나오지 않게. 요금판은 사장님 머리 위로 보이게 높게(지금 2.0~2.8).
- 각 설비 \`b.add\` **최대 45개**. 계절(\`season\`)은 쓰지 않아도 된다.
- 결과는 \`const MODELS = { snack_pickup(...) {...}, snack_pos(...) {...}, snack_cookline(...) {...}, snack_backbench(...) {...}, snack_fridge(...) {...} }\`.

`;
const LOUNGE_NOTE = `### 매점 먹자리 설비만 다른 점 — 꼭 읽기

- 카탈로그 가구가 아니라 1층 매점 옆 먹자리에 **늘 서 있는 고정 설비 7종**이다. 게임은 돌리지 않고 제자리로 옮겨서만 부른다 (진열대는 2번, 원형 테이블은 4번 부름). 함수 모양은 다른 가구와 같다: \`snack_bar(b, cx, cz, w, d, M, P, K, season)\`. \`w\`·\`d\`는 늘 표의 값.
- \`snack_shelf\`만 인자가 하나 더 있다: \`snack_shelf(b, cx, cz, w, d, M, P, K, season, o)\`. \`o.alt\`가 참이면 두 번째 진열대라 상품 색 조합을 다르게 한다.
- **방향**: +Z = 카메라 쪽(남쪽 외벽), -Z = 북쪽(커플존 벽), -X = 서쪽(매점 주방·손님이 들어오는 쪽).
- **배치**:
  - 북쪽 벽: 바 테이블.
  - 가운데 러그 위: 원형 테이블 4개.
  - 남쪽 외벽에 붙어 한 줄: 진열대 → 진열대 → 전자레인지 → 정수기 (셀프 코너, 앞 = +Z).
  - 서쪽 입구: 입간판.
  - 동쪽 벽: 반납대.
- **표의 가로×깊이 = 손님이 못 지나가는 충돌 상자**와 같다. 그 밖으로 나가면 손님이 설비를 뚫고 걷는다. 셀프 코너는 옆 설비와 0.2~0.4밖에 안 떨어져 있으니 특히 폭을 지킨다.
- **게임이 따로 그리는 것 (자리 비워 두기)**: 바 테이블 위에 펜던트 조명 3개(높이 2.6, z = cz + 0.1)와 가랜드 전구 줄(높이 2.1~2.35, z = cz - 0.1)이 걸린다 → 바 위 소품은 높이 1.9 이하.
- 스툴은 바·원형 테이블 함수 안에서 직접 그린다 (공용 도우미 없음). 바 스툴 5개는 \`z = cz + 0.85\`, 원형 테이블 스툴은 \`x = cx ± 0.75\` 자리를 지킨다.
- 각 설비 \`b.add\` **최대 45개** (바 테이블은 스툴 5개 포함). 계절(\`season\`)은 쓰지 않아도 된다.
- 결과는 \`const MODELS = { snack_shelf(...) {...}, snack_microwave(...) {...}, snack_water(...) {...}, snack_sign(...) {...}, snack_return(...) {...}, snack_bar(...) {...}, snack_table(...) {...} }\`.

`;
const BUILD_NOTE = `### 이번 차수만 다른 점 — 꼭 읽기

- 카탈로그 가구가 아니라 게임이 **늘 깔아 두는 소품 5종**이다.
  - 공사 소품(상자·라바콘·울타리)은 처음 시작하면 잠긴 구역마다 보인다. 게임에서 가장 먼저 눈에 띄는 소품이다.
  - 라운지 소파·테이블은 3층 계단 옆 대기 라운지에 놓인다.
- 함수 모양은 다른 가구와 같다: \`build_crate(b, cx, cz, w, d, M, P, K, season)\`. 게임이 방향을 돌리고 자리를 옮겨 부르니 **앞 = +Z**로만 그린다.
- **크기가 바뀌어 오는 것 — 숫자를 고정하지 말고 w 비율로 그린다**:
  - \`build_crate\`: \`w = d = 0.66 × 배율\`(배율 0.8~1). 높이도 같은 배율로 줄인다.
  - \`build_fence\`: 울타리 **한 칸**이다. 가로 \`w\`(1.2~1.8)가 X 방향으로 뻗고, 게임이 여러 칸을 이어 붙여 구역 둘레를 두른다.
    - 칸 **왼쪽 끝(-X)에 기둥** 하나를 세운다. \`o.end\`가 참이면 마지막 칸이라 오른쪽 끝(+X)에도 기둥을 세운다.
    - \`o.i\` = 몇 번째 칸인지. 홀짝으로 줄무늬 색을 번갈아 써도 된다.
    - 시그니처는 \`build_fence(b, cx, cz, w, d, M, P, K, season, o)\`. 이웃 칸과 이어지니 가로대는 \`cx ± w/2\`까지 꽉 채운다. 두께(Z)는 0.3 이하.
  - \`lounge_sofa(b, cx, cz, w, d, M, P, K, season, o)\`: \`o.hex\` = 천 색(라벤더 또는 분홍). 등받이는 뒤(-Z), 앉는 쪽은 앞(+Z, 테이블 쪽). 하나는 게임이 180° 돌려 마주 보게 놓는다.
- 각 설비 \`b.add\` 최대: 상자·라바콘 **12개**, 울타리 한 칸 **10개**, 소파·테이블 **45개**. 상자·라바콘·울타리는 한 화면에 수십 개가 깔린다. 그래서 부품 수를 적게 하고 모양으로 승부한다.
- 결과는 \`const MODELS = { build_crate(...) {...}, build_cone(...) {...}, build_fence(...) {...}, lounge_sofa(...) {...}, lounge_table(...) {...} }\`.

`;
const MEMORIAL_NOTE = `### 이번 차수만 다른 점 — 꼭 읽기

- 돈으로 못 사는 **기념 가구**다. 손님이 오래 키운 가게의 추억이라 하나하나 특별해 보여야 한다.
- **기념 액자 6종** (\`anniv_open100\` ~ \`dex_title\`): 지금은 13개 액자가 전부 같은 이젤 액자이고 속지·리본 색만 다르다. 이번엔 **종류마다 다른 그림**을 만든다. 같은 종류의 다른 기념일 액자(개업 30·100·200일·1주년, 손님 1천·5천·1만 명 등)는 게임이 이 대표 함수 하나를 같이 쓴다. 그래서 숫자·날짜는 넣지 않는다.
  - 공통 뼈대는 유지: 원목 이젤(다리 3개) + 액자 + 리본 매듭. 액자 정면은 앞(+Z)을 보고 살짝 뒤로 기운다. 바닥 1×1, 높이 1.45 안팎.
  - 종류별 속지·리본 색 (지금 색, 바꿔도 되지만 톤은 유지):
    - \`anniv_open100\` 개업 기념: 속지 \`#F4B5C8\` · 리본 \`#F296A6\`. 속 그림: 작은 가게 정면(차양·문) + 리본 커팅 테이프.
    - \`anniv_guests1000\` 누적 손님 기념: \`#BFE6D2\` · \`#8CC29E\`. 속 그림: 동글동글 손님 머리 여러 개가 모인 단체 사진.
    - \`anniv_regular365\` 첫 단골 1주년 (단골 도감 완성 액자 \`dex_regular\`도 이 모델): \`#FBE7A8\` · \`#E8C46A\`. 속 그림: 하트 두 개 + 두 사람 사진.
    - \`anniv_national365\` 전국구 달성 기념: \`#D9CBEF\` · \`#A993D1\`. 속 그림: 금색 별·트로피. 6종 중 가장 화려하게 (금색 테두리·꼭대기 별).
    - \`dex_menu\` 메뉴 도감 완성: \`#F7D2B0\` · \`#E2A574\`. 속 그림: 여러 장 겹쳐 붙인 주문서 쪽지 + 라면 그릇 아이콘.
    - \`dex_title\` 칭호 도감 완성: \`#E9E4DA\` · \`#23211f\`(차콜 리본). 속 그림: 동그란 배지 여러 개를 빼곡히 꽂은 판.
  - 이젤 발치나 받침대에 작은 소품 1~2개(꽃 한 송이·작은 선물 상자·사진 한 장)를 둬도 좋다.
- **이야기 선물 3종** (\`story_\`): 단골 손님 연재 이야기가 끝나면 그 손님이 두고 가는 선물이다. 각자 설명에 맞는 개성을 살린다.
  - \`story_coco_plant\` 코코의 응원 화분: 토분 + 둥근 잎 + 작은 응원 팻말(글자 대신 하트·별).
  - \`story_jihoon_cab\` 지훈의 데모 오락기: 받침 위 작은 탁상 오락기. 화면(G)·조이스틱·버튼, 옆에 게임 카트리지·메모.
  - \`story_seoa_sign\` 서아의 사인 보드: 스탠드 + 보드 + 사인 줄(낙서 선) + 고양이 귀. 글자는 넣지 않는다.
- 함수 모양은 다른 가구와 같다: \`anniv_open100(b, cx, cz, w, d, M, P, K, season)\`. 바닥 1×1, 앞 = +Z. 각 \`b.add\` **최대 45개**.
- 결과는 \`const MODELS = { anniv_open100(...) {...}, anniv_guests1000(...) {...}, anniv_regular365(...) {...}, anniv_national365(...) {...}, dex_menu(...) {...}, dex_title(...) {...}, story_coco_plant(...) {...}, story_jihoon_cab(...) {...}, story_seoa_sign(...) {...} }\`.

`;
const F2_NOTE = `### 이번 차수만 다른 점 — 꼭 읽기

- 카탈로그 가구가 아니라 **2층 복합 놀이공간**의 시설 기계다. 2층에는 시설이 4개(가챠샵·인형뽑기 존·레트로 오락실·코인노래방) 있고, 사장님이 골드를 내고 시설을 열면 기계가 깔린다. 지금은 기계가 상자 두세 개 수준이라 넓은 바닥에 비해 너무 작고 허전하다. 1층 가구처럼 단차·소품·윗면 디테일을 살리고, **크기도 키워서** 방이 차 보이게 한다.
- 함수 모양: \`f2_gacha(b, cx, cz, w, d, M, P, K, season, o)\`. 게임은 돌리지 않고 제자리로 옮겨서만 부른다. **앞 = +Z**(카메라 쪽), 뒤 = -Z(시설 뒷벽 쪽).
- \`o\` = 시설 옵션:
  - \`o.hex\` = 시설 색 (가챠 \`#f4c2d7\` 분홍 · 인형뽑기 \`#bfe3c8\` 민트 · 오락실 \`#ffe082\` 노랑 · 노래방 \`#e2d6f5\` 라벤더). 기계 몸통 색으로 쓴다.
  - \`o.i\` = 그 방에서 몇 번째 기계인지(0~5). 같은 기계가 최대 6대 나란히 서니, **i에 따라 캡슐·인형·화면·문 색 조합을 조금씩 바꿔** 복사해 붙인 느낌을 줄인다.
  - \`o.lv\` = 시설 단계(1~3). 높을수록 조금 더 화려하게(꼭대기 조명·장식 1~2개 추가 정도). **1단계도 허전하지 않게.**
- **방 크기와 기계 자리**: 방 하나 = 가로 20 × 깊이 11. 기계 자리는 2줄 × 3칸이다. 칸 중심 간격은 가로 5.75, 세로 3.875이다. 1단계면 앞 2대, 2단계면 4대, 3단계면 6대가 놓인다.
  - 그래서 기계 하나는 **가로 2.2 × 깊이 1.8 안**에 그린다. 지금보다 커져도 되고, 커지는 쪽을 권한다. 줄 사이에 사람이 지나갈 2칸은 남는다.
  - 높이는 표 값 ±15%가 아니라 **2.4 이하**면 된다. 사장님 키가 약 1.5다.
- **기계마다 살리면 좋은 것** (글자는 넣지 않는다. 시설 이름과 설치·강화 안내는 게임이 HTML 배지로 띄운다):
  - \`f2_gacha\`: 캡슐이 비치는 유리 돔(GL), 돌리는 손잡이, 캡슐 배출구. 2~3대를 한 몸통에 붙인 2단·3단 가챠 탑도 좋다.
  - \`f2_claw\`: 유리 상자 안에 쌓인 인형 더미, 레일과 집게, 조작판(조이스틱·버튼), 상품 배출구, 위 간판 조명(G).
  - \`f2_arcade\`: 1층 오락기(이미 새 모델이 있다)와 다른 기종으로 만든다. 예: 2인 대전용 마주 보는 기계, 드럼·댄스 리듬 게임, 레이싱 좌석형 등에서 하나를 고른다. 화면(G)이 앞(+Z)을 본다.
  - \`f2_karaoke\`: 방음 부스 한 칸. 앞(+Z)은 유리문(GL)이라 안에 작은 소파·마이크·화면(G)이 비쳐 보인다. 지붕 위 「사용 중」 램프(G).
  - \`f2_backdrop\`: 연 시설 뒷벽 가장자리를 따라 깔리는 **한 줄 장식**이다. 가로 \`w\`(약 19.8)가 X 방향으로 뻗는다. 낮은 진열대·화분 박스·캡슐 장식·네온 띠 같은 테마 장식을 \`w\`를 따라 반복한다(\`w\`는 숫자로 고정하지 말고 비율로).
    - 아래쪽 방의 띠는 위쪽 방 바로 앞에 놓인다. 그래서 **높이 1.2 이하, 깊이는 가운데 기준 ±0.3 안**으로 둔다.
    - 시설 4개가 같은 함수를 쓰니 \`o.hex\`로 색을 바꾼다.
  - \`f2_sign\`: 아직 안 연 시설 가운데 서는 공사 안내판이다. 판 전체를 누르면 설치 창이 뜬다.
    - \`o.afford\`가 참(골드 충분)이면 눈에 띄는 노랑, 아니면 차분한 크림.
    - 위 1.7 높이에 「○○ 설치 360G」 배지가 뜨니 **높이 1.55 이하**로 둔다. 주변에 공사 상자·울타리는 게임이 따로 놓는다.
- 각 함수 \`b.add\` 최대: 기계 4종 **30개**(한 층에 최대 24대가 깔린다), 뒷벽 장식 **30개**(시설 4개 = 최대 4줄), 안내판 **20개**.
- 계절(\`season\`)은 쓰지 않아도 된다.
- 결과는 \`const MODELS = { f2_gacha(...) {...}, f2_claw(...) {...}, f2_arcade(...) {...}, f2_karaoke(...) {...}, f2_backdrop(...) {...}, f2_sign(...) {...} }\`.

`;
const WALL_COMMON = `- 카탈로그 가구가 아니라 매장 **벽에 늘 붙어 있는 장식**이다. 첫 화면에서 정면으로 보이는 자리라 눈에 잘 띈다.
  - 1·2·3층이 같은 벽 장식을 쓴다 (3층만 벽지가 별빛).
  - 벽지는 사장님이 바꿀 수 있다(흰 벽·라벤더·스트라이프·원목 패널·벽돌·한옥 창살 등). 어느 벽지 위에서도 어울리게, 장식 자체에 바탕판·테두리를 둔다.
- 함수 모양은 다른 가구와 같다: \`wall_frame(b, cx, cz, w, d, M, P, K, season, o)\`. 게임이 자리를 옮겨(왼쪽 벽은 90° 돌려) 부르니 **앞 = +Z(방 안쪽)**로만 그린다.
- **벽면 = \`cz - d/2\`**. 모든 부품은 \`cz - d/2\` ~ \`cz + d/2\` 사이에 둔다. 벽 속으로 들어가거나 바닥 칸 밖으로 나오지 않게.
- 가로도 \`cx ± w/2\` 안. 옆 장식과 0.2~0.3밖에 안 떨어진 곳이 있다.
- 벽 높이는 3.2다. 모든 부품은 **3.15 아래**에 둔다.
- 화면은 위에서 비스듬히 내려다본다. 벽 장식은 **앞면(+Z)과 윗면**이 보이니 앞으로 튀어나온 단차(테두리·선반·소품)로 입체감을 준다. 글자는 넣지 않는다.
- \`o.phase\` = \`"day"\` | \`"dusk"\` | \`"night"\`. 빛나는 부분(G)은 밤에 더 살아 보이게 쓴다.
`;
const WALL_NOTE = `### 이번 차수만 다른 점 — 꼭 읽기

${WALL_COMMON}- 대상별:
  - \`wall_frame\`: 액자·게임 포스터다. 함수 하나로 두 가지를 그린다.
    - 뒷벽 액자 5개: 그림 폭 \`w\` = 1.15~2.75, 높이 \`o.h\` = 1.6~1.95, 가운데 높이 1.95.
    - 왼쪽 벽 대형 포스터 2개 (\`o.big\`): \`w\` 2.72 × \`o.h\` 1.74, 가운데 높이 2.02.
    - \`o.bg\` = 그림 바탕색, \`o.accent\` = 그림 속 강조색, \`o.glow\` = 넓은 액자는 빛나는 판(라이트박스).
    - 숫자를 고정하지 말고 \`w\`·\`o.h\` 비율로 그린다. 그림은 글자 없는 게임 포스터 느낌으로: 캐릭터 실루엣·별·산·칼·하트 같은 도형 2~4개를 단차로 쌓는다. 부품 **최대 14개**(한 벽에 7개).
  - \`wall_trophy\`: e스포츠 트로피 선반. 받침 선반 + 크기가 다른 우승컵 3개(금·은·동) + 위 우승 현수막(G). 부품 최대 30개.
  - \`wall_clock\`: 벽시계. 가운데 높이 2.1, 지름 0.84 안팎. 바늘은 움직이지 않는다. 부품 최대 14개.
  - \`wall_window\`: 창문 6개가 같은 함수를 쓴다.
    - 바깥 하늘판(G)은 \`o.phase\`로 색이 바뀐다(지금: 낮 \`#CFE6F5\` · 노을 \`#F6C7A8\` · 밤 \`#7C76B0\`).
    - 유리(GL)·창틀·창살과 창턱(높이 0.86)을 그린다. 창 아래 바닥의 작은 화분은 \`K.plant(b, cx - 1.1, cz + 0.05, 0.45)\`로 그린다(게임 공용 화분, \`M === "std"\`일 때만). 위치는 옮겨도 된다.
    - 커튼·블라인드를 더해도 좋다. 부품 최대 25개.
  - \`wall_garland\`: 가랜드 전구 한 줄. 가로 \`w\`(17)를 따라 전구를 물결로 늘어뜨린다(지금 17개, 높이 2.83~3.07).
    - 전구를 잇는 줄, 전구 사이 작은 삼각 깃발을 더해도 좋다.
    - 낮(\`o.phase === "day"\`)엔 매트, 그 밖엔 전구가 빛난다(G). \`w\` 비율로 그린다. 부품 최대 40개(2줄).
  - \`wall_signboard\`: 뒷벽 가운데 가게 간판 판(9.0 × 1.08, 가운데 높이 2.55).
    - **가게 이름 글자는 게임이 HTML로 판 가운데에 띄운다.** 그래서 가운데(x ±3.6, 높이 2.2~2.9)는 판판한 바탕(\`#E2D6F5\` 계열)으로 비워 둔다.
    - 테두리·모서리 장식·양끝 작은 조명이나 게임 아이콘은 가장자리에만 둔다. 부품 최대 30개.
- 결과는 \`const MODELS = { wall_frame(...) {...}, wall_trophy(...) {...}, wall_clock(...) {...}, wall_window(...) {...}, wall_garland(...) {...}, wall_signboard(...) {...} }\`.

`;
const ENTRY_NOTE = `### 이번 차수만 다른 점 — 꼭 읽기

${WALL_COMMON}- 단, 이번 차수엔 벽 장식이 아닌 것도 섞여 있다(입구·PC 간판·계단). 각자 아래 규칙을 따른다.
- 대상별:
  - \`shop_entrance\`: 앞벽 가운데 출입문.
    - 앞벽 선 = \`z = cz - 0.65\`. 지금은 라벤더 기둥 2개(\`x = cx ± 1.8\`) + 아치 + 문 앞 분홍 매트 + 양옆 키 큰 화분(\`x = cx ± 2.8\`, \`K.plant(b, x, z, 1.1, true)\`).
    - 앞벽(높이 0.7 낮은 벽)은 게임이 \`x = cx ± 1.8\` 바깥에 따로 그린다.
    - **손님이 드나드는 길**: \`x = cx ± 1.3\`, \`z = cz - 1.5\` ~ \`cz + 0.9\`에는 바닥 매트(높이 0.05 이하) 말고 아무것도 두지 않는다.
    - 차양·작은 조명·문 위 장식 등을 더해도 좋다. 아치 꼭대기는 3.6 이하. 부품 최대 45개.
  - \`shop_pc_sign\`: 입구 옆 보도에 서는 돌출형 세로 간판이다. **판의 두 면이 ±X를 본다**(길을 따라 걷는 사람이 보게).
    - 기둥 + 세로 판 + 양면 모니터 아이콘 + 아래 키보드 막대. 글자 대신 아이콘이다.
    - 낮이 아니면 화면(G)이 빛난다. 높이 3.4 이하, 바닥 0.3×1.15 안(보도 위라 기둥은 가늘게). 부품 최대 30개.
  - \`wall_shelf\`: 왼쪽 벽 진열 선반(2개). 게임이 90° 돌려 왼쪽 벽에 붙인다.
    - 선반 판(높이 1.9) 위에 피규어 상자 5개. 상자 대신 작은 피규어·게임 패키지·북엔드를 섞어도 좋다. 부품 최대 25개.
  - \`wall_case\`: 왼쪽 벽에 기대 바닥에 서는 유리 콜렉터블 진열장(2.86 × 0.7, 높이 2.15).
    - 아래 나무 장 + 유리(GL) 칸 + 위 크림 판, 안에 피규어 4쌍. 진열 조명(G)을 더해도 좋다. 부품 최대 40개.
  - \`shop_stairs\`: 층 계단. 4단(단 높이 0.3씩, 맨 위 1.2)이 **뒤(-Z)로 올라간다**. 양옆에 난간.
    - \`o.toFloor\` = 2(1층에서 올라가는 계단, 민트 난간) / 1(2·3층에서 내려가는 계단, 라벤더 난간).
    - 계단 전체를 누르면 층이 바뀐다. 사장님이 계단 가운데(\`cx, cz\`)에 서므로 단 윗면 높이는 지금과 같게 둔다.
    - 바닥 2.2 × 1.9 안. 부품 최대 30개.
  - \`shop_fusebox\`: 뒷벽 배전반(0.8 × 1.0, 가운데 높이 1.5). 정전 사건 때 사장님이 와서 고친다. 누를 수 있다.
    - **상태 램프는 게임이 따로 그린다**: \`(cx + 0.24, 1.82, cz + 0.13)\`에 지름 0.12 공(평소 민트, 정전이면 깜빡). 그 자리를 가리지 않게 앞면은 \`cz + 0.1\`보다 앞으로 나오지 않게 한다.
    - 문 손잡이·경고 스티커(번개 도형)·전선관을 더해도 좋다. 부품 최대 20개.
- 결과는 \`const MODELS = { shop_entrance(...) {...}, shop_pc_sign(...) {...}, wall_shelf(...) {...}, wall_case(...) {...}, shop_stairs(...) {...}, shop_fusebox(...) {...} }\`.

`;
const TOWN_NOTE = `### 이번 차수만 다른 점 — 꼭 읽기 (위 공통 규칙보다 이게 이긴다)

- 가구가 아니라 **매장 둘레 배경 건물**이다. 화면의 주인공은 가운데 PC방 매장이고, 건물들은 그 둘레(뒷골목 너머·왼쪽 골목 너머·길 건너)에 20채가 선다. 지금은 업종 틀 하나로 찍어 내 다 비슷해 보이고 창문·차양 줄무늬 같은 잔부품이 많다.
- 목표는 **단순하지만 특색 있게**: 멀리서 봐도 「아, 목욕탕」「필로티 빌라」 하고 알아보는 큰 실루엣 하나씩. 매장보다 눈에 띄면 안 된다.
- 규칙:
  - **부품 최대 22개** (반복문 포함, 20채 × 22 = 440). 창문은 창마다 만들지 말고 층마다 긴 띠 하나(유리색 판 1장 + 창틀 띠 1장)로 그린다. 차양 줄무늬도 2~3칸이면 된다.
  - **0.25보다 작은 부품 금지** (멀리서 깨알처럼 지저분해진다). 글자 금지.
  - **색은 차분하게**: 벽은 \`o.wall\`(대지마다 다른 연한 파스텔, 벽돌집·한옥은 무시하고 자기 색), 나머지는 \`K.PALETTE\`의 cream·white·woodWarm·lavender 같은 부드러운 색. 매장보다 채도가 낮아야 한다. 진한 색·검정·형광 금지.
  - **낮에는 빛(G) 금지**. 밤(\`o.night\`)에만 창 띠 일부를 \`G\` \`"#FFE3A8"\`로 (켜질 창은 \`(층 * 7 + o.seed) % 3 !== 0\` 같은 식으로 \`o.seed\`를 섞어 건물마다 다르게). 낮 창은 \`"#C9D8E8"\` 같은 연한 하늘색 \`M\`.
  - 그림자(\`K.softShadow\`)·화분(\`K.plant\`) 부르지 않는다.
- 좌표:
  - 함수 모양: \`town_bathhouse(b, cx, cz, w, d, M, P, K, season, o)\`. 원점 = 대지 가운데. **정면 = +Z**: 정면 벽선은 \`z = cz + d/2\`, 몸체는 \`cz - d/2\` ~ \`cz + d/2\`.
  - 정면 앞으로는 차양·계단·우체통 같은 것만 **1.2까지** 나와도 된다(골목·보도 위). 뒷면(-Z)은 카메라에 안 보이니 그리지 않는다.
  - 가로 \`w\`·깊이 \`d\`는 대지마다 다르다(같은 함수가 2~3채를 그린다). 숫자를 고정하지 말고 \`w\`·\`d\` 비율로 그린다.
  - 높이: 몸체 높이 = \`o.h\`, 층 수 = \`o.floors\` (1층 높이 약 3.3, 위층은 나머지를 나눔). 지붕·굴뚝·옥탑은 \`o.h + 2.2\`까지.
  - 옆면: \`o.side\` = 카메라에 보이는 옆면(+1 = +X 옆, -1 = -X 옆). 옆면 창 띠는 그쪽에만 1~2개.
  - 게임이 대지에 맞춰 돌려 놓는다(왼쪽 골목 너머 건물은 90° 돌아 정면이 매장 쪽을 본다).
- 종류별 대표 특징 (이것만 크게, 나머지는 단순하게):
  - \`town_flower\` 꽃집: 1층 진열창 + 분홍 차양 + 가게 앞 꽃 화분 2~3개(공 모양 꽃), 2층 주택 창 띠 + 박공지붕.
  - \`town_mart\` 편의점: 단층. 정면 거의 전체가 유리창 + 민트 띠 간판. 지붕 위 실외기 하나.
  - \`town_snack\` 분식집: 주황 차양 + 큰 떡볶이 냄비(둥근 통) 아이콘 간판, 2층 주택.
  - \`town_laundry\` 세탁소: 정면에 큰 둥근 세탁기 창(ring + disc) 아이콘, 하늘색 띠, 위 2층 주택 + 옥상 빨래줄.
  - \`town_cafe\` 카페: 나무색 정면 + 야외 테이블 1~2개, 옥상 테라스 파라솔.
  - \`town_academy\` 학원 건물: 3층 상가. 층마다 다른 파스텔 색판 띠(글자 없는 간판).
  - \`town_house\` 단독주택: 박공지붕 + 현관 + 작은 마당 담장. 크기가 다른 3채가 쓴다.
  - \`town_bathhouse\` 목욕탕: **높은 굴뚝**(벽돌색 원통, 위 띠 2줄) + 정면 큰 원판에 김 무늬(구부린 pill 3개) 아이콘. 1층 입구 차양.
  - \`town_villa\` 필로티 빌라: **1층은 기둥만 서 있는 주차장**(기둥 3~4개 + 바닥 주차선, 차 한 대 있어도 좋다), 위층 주거 창 띠 + 평지붕.
  - \`town_rooftop\` 옥탑방 다세대: 평지붕 위 **작은 옥탑방**(문 + 창) + **원통 물탱크** + 빨래줄. 아래층은 창 띠만.
  - \`town_brick\` 벽돌 다가구: 연한 벽돌색 벽(\`"#E3B7A3"\` 안팎) + 층 사이 흰 띠 + 아치 창(arch) 몇 개. \`o.wall\` 무시.
  - \`town_post\` 우체국: 2층 공공건물. 정면 코랄(\`"#F2A99A"\`) 띠 간판 + 입구 차양 + 앞 우체통(코랄 원통 + 반구 뚜껑). 국기·로고 넣지 않는다.
  - \`town_hanok\` 한옥: 단층. **곡선 기와지붕**(차콜 대신 회청색 \`"#8E97A8"\`, 양끝이 살짝 들린 느낌: 기울인 box 2장 + 끝 cone) + 나무 기둥 + 흰 벽 + 낮은 돌담. \`o.wall\` 무시.
- 결과는 \`const MODELS = { town_flower(...) {...}, town_mart(...) {...}, ... town_hanok(...) {...} }\` (13개).

### 지금 코드에 대해

- 지금은 13종 모두 아래 \`streetShop\` 하나가 그린다(목욕탕·빌라·옥탑방·벽돌집·우체국·한옥은 아직 전용 모양이 없어 주택·아파트 틀을 빌려 쓴다). 지금 코드의 좌표는 \`add(geo, mat, hex, u, y, v, ...)\`로, \`u\` = 정면 가로, \`v\` = 정면 벽선에서 바깥(+)쪽, \`y\` = 높이다. 새 함수에서는 위 「좌표」대로 \`b.add(..., cx + u, y, cz + d/2 + v, ...)\`처럼 직접 쓴다.
- 지금 코드를 고치는 게 아니라 **종류마다 새 함수를 처음부터** 짠다. 지금 코드는 대지 크기·층 높이·창 불빛 규칙 참고용이다.

`;
const TOWN2_NOTE = () => `### 이번 차수만 다른 점 — 꼭 읽기 (위 공통 규칙보다 이게 이긴다)

- 15차에서 네가 그린 이웃 건물 13종(꽃집·편의점·목욕탕·필로티 빌라·옥탑방·한옥…)이 게임에 들어갔고 반응이 좋다. 동네에 **새 건물 4종**을 더 세운다. 다른 13종과 **한 동네처럼 보이게 똑같은 솜씨·규칙**으로 그린다 — 아래 「15차 결과 예시」 2개가 기준이다(벽·처마 몰딩·창 띠·차양 만드는 방식, 색 쓰는 법, 부품 크기).
- 규칙은 15차와 같다:
  - **부품 최대 22개**, **0.25보다 작은 부품 금지**, 글자 금지.
  - 벽은 \`o.wall\`(교회는 무시하고 따뜻한 흰색 가능), 나머지는 \`K.PALETTE\` 부드러운 색. 매장보다 채도 낮게. 진한 색·검정·형광 금지.
  - **낮에는 빛(G) 금지**. 밤(\`o.night\`)에만 창 띠 일부를 \`G\` \`"#FFE3A8"\`로, \`lit = (n) => !!(o.night && (n * 7 + (o.seed || 0)) % 3 !== 0)\` 방식 그대로. 낮 창은 \`"#C9D8E8"\` \`M\`.
  - 그림자(\`K.softShadow\`)·화분(\`K.plant\`) 부르지 않는다.
  - 원점 = 대지 가운데, **정면 = +Z**(정면 벽선 \`z = cz + d/2\`). 정면 앞으로는 차양·계단·입간판만 **1.2까지**. 뒷면은 그리지 않는다.
  - 높이 = \`o.h\`, 층 수 = \`o.floors\`. 지붕·굴뚝·탑은 \`o.h + 2.2\`까지 — **교회 탑만 예외로 \`o.h + 6.5\`까지**.
  - 옆면 창 띠는 \`o.side\`(+1/-1) 쪽에만 1~2개.
- 종류별 대표 특징 (이것만 크게, 나머지는 단순하게):
  - \`town_bakery\` 빵집: 2층. 1층 진열창(안에 둥근 빵 몇 개) + 갈색·크림 줄무늬 차양 2~3칸 + **정면 큰 바게트(식빵) 모양 간판**(누운 pill + 칼집). 지붕에 작은 화덕 굴뚝. 가게 앞 작은 입간판.
  - \`town_church\` 작은 교회: 단층 예배당 + **정면 가운데 종탑**(네모 탑 + 뾰족 지붕 + 꼭대기 작은 금색 십자) + 탑 정면 둥근 장미창(disc) + 아치 문. 몸체는 박공지붕, 옆면 긴 아치 창. 앞마당 화단. 차분한 흰 벽 + 연보라 회색 지붕.
  - \`town_pharmacy\` 약국: 3층 상가. 1층 민트 띠 + 넓은 유리창 + 자동문, **모서리에 튀어나온 돌출 간판**(흰 정사각 판 + 초록 십자, 밤엔 십자만 빛). 위층 창 띠 + 창턱 화분 띠.
  - \`town_bookstore\` 서점: 2층. 나무색 1층 정면 + 청록 차양, **2층 정면에 펼친 책 모양 간판**(V자로 벌린 판 2장 + 책등), 청록 박공지붕, 가게 앞 책 수레(나무 상자 + 색 책 더미).
- 결과는 \`const MODELS = { town_bakery(...) {...}, town_church(...) {...}, town_pharmacy(...) {...}, town_bookstore(...) {...} }\` (4개).

### 15차 결과 예시 (이 솜씨 그대로)

\`\`\`js
${modelSource(upgraded, "town_flower")}

${modelSource(upgraded, "town_post")}
\`\`\`

### 지금 코드에 대해

- 아래 \`streetShop\`은 새 4종이 아직 없어 임시로 빌려 쓰는 옛 틀이다. 고치지 말고 위 예시처럼 **종류마다 새 함수를 처음부터** 짠다.

`;
const RANK_NOTE = `### 등급 가구만 다른 점 — 꼭 읽기

- 가게 등급이 오르면 받는 **등급 보상 가구**다. 이 등급 가구의 지금 모델도 예전에 제미나이가 만들었다. 이번에는 다른 차수에서 만든 가구들과 같은 수준(단차·소품·윗면)으로 한 번 더 다듬는다.
- 함수 모양은 다른 가구와 똑같다: \`rk_alley_chalkboard(b, cx, cz, w, d, M, P, K, season)\`. 바닥 칸 안에 들어가고 앞 = +Z.
- 아래 지금 코드는 등급 가구 전용 파일의 \`switch\` 조각이라 이름이 조금 다르다. 새 코드에서는 이렇게 바꿔 쓴다:
  - \`C.색이름\` → 아래 색 값을 직접 쓰거나 \`K.PALETTE\`
  - \`shadow(b, x, z, w, d)\` → \`K.softShadow(b, x, z, w, d)\`
  - \`box(b, 색, x, z, w, h, d, y0, ry, M)\` → \`K.boxAt(b, 색, x, z, w, h, d, y0, ry, null, M)\` (**pick·mat 자리 순서가 다르다**)
  - \`isStd\` → \`M === "std"\`
  - \`G\`·\`GL\`은 지시서와 같다.
- \`C\` 색 값: cream \`#F7EFE5\` · woodWarm \`#E6CCB2\` · woodDeep \`#C89F7B\` · wall \`#FFF8F0\` · lavender \`#C8B6E2\` · lavenderDeep \`#A58FCC\` · pink \`#F4C2D7\` · pinkDeep \`#E295B4\` · mint \`#B8E0D2\` · mintDeep \`#84BA9F\` · butter \`#F7D478\` · gold \`#E8BC5D\` · peach \`#F6C9A8\` · sky \`#CFE6F5\` · skyDeep \`#95C3E2\` · plum \`#5E5370\` · ink \`#4A3A48\` · leaf \`#A8D5B9\` · leafDeep \`#85BE9E\` · white \`#FFFDF8\`
- 같은 등급 4종은 한 세트로 보이게 색·재료를 맞춘다. 등급이 높을수록 더 화려하고 고급스럽게.
\${THEMES}
`;
const RANK_THEMES = {
  8: "- 이번 등급 테마:\n  - 골목: 레트로 골목길. 나무·우유박스·만화책·민트 선풍기.\n  - 동네: 아늑한 동네 카페. 코르크판·드립 커피·원목 벤치·펜던트 조명.\n",
  9: "- 이번 등급 테마:\n  - 명소: 사진 찍고 싶은 포토스팟. 플라워 포토월·봉제인형 쇼케이스·풍선 기둥·케이크 쇼케이스. 파스텔·꽃·풍선.\n  - 지역 대표: 크리에이터 스튜디오. 트로피 진열탑·링라이트 촬영대·캡슐 휴식 포드·엠블럼 배너. 금색 포인트·조명.\n",
  10: "- 이번 등급 테마:\n  - 전국구: 플래그십 아레나. 별빛 분수대·챔피언 게이트 아치·홀로그램 전광판·로열 캐노피 소파. 가장 화려하게(금색·빛나는 포인트), 그래도 파스텔 톤 유지.\n",
};
const STREET_NOTE = `### 이번 차수만 다른 점 — 꼭 읽기

- 카탈로그 가구가 아니라 게임이 **늘 깔아 두는 배경 소품 6종**이다. 지금은 네모 상자·막대뿐이라 새로 다듬은 가구 옆에서 허전하고 어색해 보인다.
  - 잠긴 구역 소품 4종(천 덮인 책상·사다리·톱질 받침대·PC 박스): 처음 시작하면 잠긴 구역마다 보인다. "곧 열릴 공간"이 기대되게 만든다.
  - 길가 2종(가로수·가로등): 매장 밖 보도와 동네에 깔린다.
- 함수 모양은 다른 가구와 같다: \`street_tree(b, cx, cz, w, d, M, P, K, season, o)\`. **앞 = +Z**, 바닥 = y 0 (길가 소품은 게임이 보도 높이로 올려 준다).
- **옵션 \`o\`**:
  - \`build_cover_desk\`: \`o.tarp\` = 구역 타프 색(연보라·연분홍·하늘·민트·크림 등). 덮개 천에 쓴다. \`w\`·\`d\` = 책상 크기로 바뀌어 오니 숫자를 고정하지 말고 \`w\`·\`d\` 비율로 그린다.
  - \`build_pcbox\`: \`o.deck\` = 구역 포장 띠 색.
  - \`street_tree\`: \`o.hi\`가 참이면 화면 가까운 보도 나무다. 둥근 잎 덩어리는 **\`o.hi ? "bushHi" : "bush"\`** 도형을 쓴다(\`bushHi\` = 더 매끈한 \`bush\`). \`o.seed\`(아무 숫자)로 잎 덩어리 \`ry\`를 돌려 나무마다 조금씩 다르게 한다. \`Math.random\`은 쓰지 않는다.
  - \`street_lamp\`: \`o.night\`가 참이면 등을 \`"glow"\` 재질 + 따뜻한 색(\`#FFE7B0\`)으로, 낮에는 \`P\` + 크림색으로.
- **다리·기둥은 위로 갈수록 모인다** (톱질 받침대·사다리처럼 기울어진 다리): 다리 윗부분이 가운데로 오도록 기울인다. 위가 벌어지면 안 된다.
- 각 소품 \`b.add\` 최대: 가로수·가로등 **8개**(한 화면에 60그루·12개), 책상·사다리·받침대·박스 **14개**(구역마다 여러 개). 부품 수를 적게 하고 모양으로 승부한다.
- 결과는 \`const MODELS = { build_cover_desk(...) {...}, build_ladder(...) {...}, build_sawhorse(...) {...}, build_pcbox(...) {...}, street_tree(...) {...}, street_lamp(...) {...} }\`.

`;
const ROUND_NOTES = { 4: PC_SEAT_NOTE, 5: KITCHEN_NOTE, 6: LOUNGE_NOTE, 7: BUILD_NOTE, 11: MEMORIAL_NOTE, 12: F2_NOTE, 13: WALL_NOTE, 14: ENTRY_NOTE, 15: TOWN_NOTE };
ROUND_NOTES[16] = TOWN2_NOTE();
ROUND_NOTES[17] = STREET_NOTE;
for (const no of Object.keys(RANK_THEMES)) ROUND_NOTES[no] = RANK_NOTE.replace("${THEMES}", RANK_THEMES[no]);

const ANNIV_SRC = `${(renderer.match(/^const ANNIV_FRAME_TONES = .*$/m) || [""])[0]}\n${functionSource(renderer, "annivFrame").replace(/\n  const shared = .*\n  if \(shared\) .*/, "")}`;

function roundDoc(round) {
  const brief = read("docs/gemini/furniture-brief.md");
  const rows = round.ids.map((id) => {
    const fx = FIXTURES[id];
    if (fx) return `| \`${id}\` | ${fx.name} | ${fx.size} | ${fx.height} | ${fx.desc} |`;
    const def = FURNITURE_CATALOG.find((f) => f.id === id);
    return `| \`${id}\` | ${def.name} | ${def.w}×${def.h} | ${heightOf(id)} | ${String(def.desc || "").replace(/\|/g, "/")} |`;
  });
  const used = new Set();
  const codes = round.ids.map((id) => {
    const c = modelSource(upgraded, id) || (FIXTURES[id] ? functionSource(renderer, FIXTURES[id].fn) : null) || caseSource(furnSrc, id) || caseSource(rankSrc, id) || (/^(anniv|dex)_/.test(id) ? ANNIV_SRC : null) || (id.startsWith("story_") ? functionSource(renderer, "storyGift") : null) || `    case "${id}": // (지금 코드 없음)`;
    for (const h of HELPERS) if (new RegExp(`\\b${h}\\(b`).test(c)) used.add(h);
    return c;
  });
  const helperCode = [...used].map((h) => (new RegExp(`^function ${h}\\(`, "m").test(renderer) ? functionSource(renderer, h) : functionSource(rankArt, h))).join("\n\n");
  return `${brief}
---

## 이번 차수 대상 — ${round.no}차 「${round.title}」 (${round.ids.length}종)

| id | 이름 | 바닥 칸 (가로×깊이) | 높이 | 게임 속 설명 |
|---|---|---|---|---|
${rows.join("\n")}

${ROUND_NOTES[round.no] || ""}### 지금 코드 (참고용 — 이걸 더 풍성하게 다시 만든다)

${round.ids.every((id) => FIXTURES[id]) ? "지금 코드는 게임 렌더러의 함수 하나다." : round.ids.every((id) => /^(anniv|dex|story)_/.test(id)) ? "지금 코드는 게임 렌더러의 함수 두 개다 (액자 13종이 같이 쓰는 `annivFrame`, 이야기 선물 `storyGift`). 새 코드에선 `itemId` 분기 없이 id마다 함수 하나로 나눈다." : round.ids.every((id) => id.startsWith("rk_") && !modelSource(upgraded, id)) ? "지금 코드는 등급 가구 파일 \`drawRankFurnitureModel\` 안의 \`switch\` 조각이다 (\`return true;\`는 새 함수에선 뺀다, 이름 대응은 위 「등급 가구만 다른 점」)." : "지금 코드는 \`furnitureModel(b, itemId, cx, cz, w, d, M, P)\` 안의 \`switch\` 조각이다."} \`PALETTE\` = \`K.PALETTE\`, \`boxAt\` = \`K.boxAt\`, \`softShadow\` = \`K.softShadow\`, \`plant\` = \`K.plant\`.

\`\`\`js
${[...new Set(codes)].join("\n\n")}
\`\`\`
${helperCode ? `
지금 코드가 부르는 매장 공용 함수 (새 모델에선 부르지 말고 함수 안에 직접 그린다. 시그니처 \`(b, x, z, ry, hex, pick)\`의 ry·pick은 무시):

\`\`\`js
${helperCode}
\`\`\`
` : ""}`;
}

mkdirSync(new URL("docs/gemini/", root), { recursive: true });
for (const r of ROUNDS) {
  writeFileSync(new URL(`docs/gemini/furniture-round-${r.no}.md`, root), roundDoc(r));
  console.log(`docs/gemini/furniture-round-${r.no}.md (${r.ids.length}종)`);
}

if (!process.argv.includes("--no-bundle")) {
  const out = new URL(".workbench/furniture/", root);
  mkdirSync(out, { recursive: true });
  execFileSync("npx", ["--yes", "esbuild@0.28.2", "scripts/workbench/furniture-workbench.mjs", "--bundle", "--format=esm", "--minify",
    `--outfile=${new URL("app.js", out).pathname}`, "--log-level=warning"], { cwd: new URL(".", root).pathname, stdio: "inherit" });
  writeFileSync(new URL("index.html", out), read("scripts/workbench/furniture-workbench.html"));
  console.log(`.workbench/furniture/ (index.html + app.js, ${TARGET_IDS.length}종)`);
}
