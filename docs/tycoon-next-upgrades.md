# 타이쿤 다음 업그레이드 계획 (2026-12-03 작성 · 재서 인계용)

> 지금 main(= 운영)에는 좌석 열 배치·증설, 바닥·벽지 상점까지 들어가 있다 (`artifacts/game-progress.md` 맨 위 참고).
> 이 문서는 **다음에 할 3가지 업그레이드**를 순서대로, 바로 손댈 수 있을 만큼 자세히 적은 것이다.
> 권장 순서: **① 화면 정리 → ② 꾸미기 모드 → ③ 첫 시작 안내**. 각각 브랜치 하나씩.

---

## 0. 시작 전에 꼭 알아둘 것

### 규칙
- `AGENTS.md` → `STYLE_GUIDE.md` → 이 문서 순서로 읽는다.
- **main push = 운영 배포** (GitHub Actions → Cloudflare). `main`에서 `feat/…` 브랜치를 따서 작업하고, 테스트·화면 확인 후 사장님(DDing) 확인을 받고 병합한다.
- 커밋 전 `node --test tests/*.test.mjs` 전부 통과. 배포 전 `npm run build`.
- `artifacts/game-progress.md` 맨 위 「▶ 다음 작업자 인계」에 브랜치 상태를 적는다.
- 렌더러(`public/tycoon-renderer.js`)는 `state`를 **읽기만** 한다. 규칙·저장 스키마는 엔진 쪽(`tycoon-engine.mjs`, `tycoon-*.mjs`)과 `tycoon-save.mjs`.
- 성능 규칙: 프레임 루프 안 `new THREE.*` 금지, 반복 오브젝트는 `Batch`(InstancedMesh), 정적 배치는 `staticKey`가 바뀔 때만 재빌드. `tests/tycoon-renderer-3d.test.mjs`가 감시한다.
- 글자는 캔버스가 아니라 `.tv3-*` HTML 배지 (`public/tycoon-v2.css`).
- 만족도는 `bumpSat(state, c, key, delta)`로만 바꾼다.

### 로컬 실행·확인
- `node scripts/dev/static-preview.mjs "$(pwd)" 8791` → http://localhost:8791 (초대 게이트·D1 없이 타이쿤만).
- 디버그 핸들 `window.tycoonV2`: `getState()`, `setState(s)`(저장까지 함), `openTab("build")`, `project(wx, wy)`, `layerStats()`(drawCalls·triangles·staticBuilds), `hitTest(x, y)`, `startDay()`.
- **캔버스 캡처 요령**: `preserveDrawingBuffer`가 꺼져 있어서 그냥 `toDataURL()`을 부르면 빈 그림이 나온다. 렌더 직후 같은 프레임에서 부른다.
  ```js
  const cv = document.getElementById("tycoon-v2-canvas");
  const url = await new Promise((r) => requestAnimationFrame(() => r(cv.toDataURL("image/jpeg", 0.85))));
  ```
- 배지(HTML)는 클릭이 캔버스 hitTarget으로 처리된다 → `el.click()`으로는 안 눌린다. 실제 마우스 클릭(좌표)으로 테스트.
- 테스트할 때 자기 세이브를 망치지 않게 `const backup = JSON.stringify(tycoonV2.getState())` 해 두고 끝나면 `tycoonV2.setState(JSON.parse(backup))`.

### Windows/PowerShell 함정 (실제로 겪은 것)
- 파일은 대부분 **CRLF + UTF-8**, `public/tycoon-balance.mjs`만 LF·BOM 없음.
- PowerShell 5.1의 `Get-Content -Raw`/`Set-Content`는 한글을 CP949로 읽고 써서 **파일이 깨진다**. 편집기나 `[IO.File]::ReadAllText/WriteAllText`(UTF-8)를 쓴다.
- 커밋 메시지를 파일로 쓸 땐 BOM 없는 UTF-8.

### 좌표계 (렌더러)
- 월드 px → 3D: `SX(px) = (px − 400) / 16`, `SZ(py) = (py − 280) / 16`. 1칸 = 16px = 1 unit. `TILE = 16`.
- `Batch.add(geo, mat, hex, x, y, z, sx, sy, sz, ry, rx, rz, pick)`. `"plane"`은 수평판, `"disc"`/`"cyl"`은 높이 1짜리 원기둥이라 sy를 작게.

---

## ① 화면 정리 — 「말풍선·배지가 매장을 덮는다」

### 문제 (2026-12-03 캡처에서 확인)
1. 영업 준비·마감 때 손님이 떠난 **더러운 좌석마다 빗자루 말풍선**(`kind: "clean"`)이 떠서, 좌석이 많은 매장은 화면이 흰 배지로 뒤덮인다. 증설로 좌석이 63석까지 늘면 더 심해진다.
2. 화면 가장자리 화살표 마커(`drawOffscreenMarkers`)도 빗자루마다 하나씩 생겨 왼쪽·오른쪽 끝에 줄줄이 붙는다.
3. 「+2석 ○G」 증설 배지, 구역 이름표, 간판까지 겹친다.
4. **밤 조명**(`phase === "night"`)이 매장 안까지 전체를 보라색(`#C7C3E4`, 배경 `#6B648C`)으로 물들여서, 새로 산 바닥·벽지·가구 색 차이가 거의 안 보인다.

### 목표
- 「지금 내가 해야 할 일」만 눈에 띄고, 매장 자체(가구·바닥·손님)가 보인다.
- 밤 분위기는 **바깥 거리**가 담당하고, 매장 안은 조명이 켜진 따뜻한 실내로 보인다.

### 할 일
**A. 청소 말풍선 묶기** — `public/tycoon-renderer.js` `bubbleList()` (≈3406행), `drawBubbles()`, `drawOffscreenMarkers()`
- `clean`은 **구역별로 하나**만: 그 구역 더러운 좌석 수를 세서 구역 중앙(또는 첫 더러운 좌석) 위에 `빗자루 ×5` 배지 하나. 클릭 키는 `{ kind: "zone-clean", zoneId }`.
- `repair`·`order`·`vip`(손님이 기다리는 일)은 지금처럼 좌석마다 둔다. 이게 진짜 급한 일이다.
- `tycoon-v2.js`의 캔버스 클릭 처리(`hit?.kind === "seat-expand"` 근처, ≈3069행)에 `zone-clean`을 추가: 그 구역에서 가장 가까운 더러운 좌석으로 사장님을 보낸다(기존 `seat-task` 처리 재사용). 알바(곰 청소부)가 있으면 이미 자동으로 치우므로 배지를 더 옅게(`is-muted`).
- 화면 밖 화살표도 구역 묶음 기준으로 하나만.
- 테스트: 더러운 좌석 10개 상태에서 `clean` 배지가 구역 수 이하인지 (bubbleList를 export하거나 렌더러 소스 정규식 검사 — 기존 테스트 스타일 참고).

**B. 「보기 모드」 토글**
- 독(하단 메뉴)이나 우상단에 눈 모양 버튼 하나: 누르면 말풍선·증설 배지·이름표를 전부 숨기고 매장만 보여 준다(스크린샷·감상용). 다시 누르면 복귀.
- 구현: `render()` 옵션에 `hideBadges` 추가 → `badge()`/`screenBadge()` 호출 전에 건너뛰기. 상태는 UI 쪽 변수(저장 안 함).
- 아이콘은 `public/ui-icons.mjs`에 `eye` 추가(픽셀 아이콘 규칙은 `docs/tycoon-v3-design.md`).

**C. 증설 배지 줄이기**
- 「+2석 ○G」 배지(`seatx:${zone.id}`)는 지금 영업 준비·마감 때 모든 열린 구역에 뜬다. → **살 수 있는 골드가 있을 때만**, 그리고 건설 시트(배치 탭)가 열려 있을 때는 숨김(시트에 같은 버튼이 있음).

**D. 밤 조명** — `render()` 안 조명 분기 (≈3513행 `syncNdsLighting(...)`)
- 지금은 장면 전체 조명 하나. 매장 안을 밝히는 방법 2가지 중 하나:
  1. (간단) 밤 인자를 덜 보랏빛으로: 매장이 화면 대부분을 차지하므로 `#C7C3E4` → `#E6DDF0` 정도, 대신 배경·거리 쪽 밤 느낌은 가로등·창문 `glow` 머티리얼과 배경색으로 유지.
  2. (정석) 실내 바닥에 따뜻한 빛 웅덩이: 천장 조명 위치마다 `"disc"` + 가산 블렌딩 머티리얼(이미 있는 `glow` 재사용)로 바닥에 은은한 원. 정적 배치에 넣으면 비용 거의 없음.
- 확인: 낮/노을/밤/정전 4가지를 캡처해서 바닥 7종 색 차이가 밤에도 구분되는지. 정전은 일부러 어둡게 유지(순흑 금지 규칙은 지킨다).

### 완료 기준
- 1280×800 줌아웃, 영업 마감 직후(더러운 좌석 20개+)에서 화면 위 배지 ≤ 12개.
- 밤 캡처에서 원목·대리석·카펫 바닥이 눈으로 구분된다.
- draw calls·삼각형이 지금(줌아웃 48 / 약 14.6만) 대비 크게 늘지 않는다.

---

## ② 꾸미기 모드 — 「사서 놓는 재미」

### 문제
- 지금 가구 배치는 건설 시트에서 카드 → `enterBuildMode(itemId)`(`tycoon-v2.js` ≈935행) → 바닥 탭이 전부. 놓을 수 있는지는 탭해 봐야 안다.
- 놓은 가구를 **옮기거나 팔 방법이 UI에 없다** (엔진에 `removeFurniture(state, uid)`는 있음, 환불 60%, `tycoon-engine.mjs` ≈714행).
- 회전이 없다 (가구 데이터에 방향 필드 없음).
- 바닥·벽지는 사기 전에 어떻게 보일지 모른다.

### 목표
「꾸미기」 버튼 하나로 들어가는 전용 모드. 동물의 숲 / 하우징 게임처럼 **보면서 놓고, 돌리고, 옮기고, 미리 보고 산다.**

### 할 일
**A. 모드 진입·화면**
- 건설 시트 상단 또는 독에 「꾸미기」 버튼. 들어가면: 시계 일시정지(이미 시트 열면 멈추는 로직 있음 — `isAutoPausedSafe` 참고), 말풍선 숨김(①-B의 `hideBadges` 재사용), 바닥에 **격자** 표시.
- 격자: 정적 배치에 넣지 말고 별도 `LineSegments` 하나를 모드 진입 때 한 번 만들고 `visible` 토글 (프레임 루프에서 new 금지).
- 하단에 가구 트레이(가로 스크롤 카드)와 「완료」 버튼.

**B. 고스트 미리보기**
- 좌석 증설 때 만든 반투명 고스트(`expansionSlots()` in renderer, 반투명 책상·의자)를 일반 가구에도 쓴다.
- 커서/손가락 위치 칸(`hoverTile`, `tycoon-v2.js` ≈2949행에서 이미 계산)에 가구를 반투명으로 그리고, `canPlaceFurniture(state, itemId, tx, ty)` 결과로 **초록/빨강** 틴트 + 발밑 칸 테두리.
- 모바일: 드래그로 이동, 놓을 자리에서 손을 떼면 확정 버튼(✓/✕)이 뜨는 방식 (탭 한 번에 바로 구매되지 않게).

**C. 회전 (R 키 / 회전 버튼)**
- 저장 스키마: `placedFurniture[i].rot` (0~3, 90° 단위). 없으면 0 → 예전 세이브 호환. `tycoon-save.mjs`에서 0~3 정수로 정리.
- `canPlaceFurniture`·`furnitureRect`(소음, `tycoon-noise.mjs`)·길찾기(`tycoon-pathfind.mjs`)에서 rot이 1·3이면 w·h를 바꿔 쓴다. **파티션 방음 판정이 rot에 따라 달라지므로** 소음 테스트(`tests/tycoon-v3-phase2.test.mjs`) 다시 확인.
- 렌더러 가구 그리는 곳에서 ry = rot × π/2.

**D. 옮기기·팔기**
- 꾸미기 모드에서 놓인 가구 탭 → 작은 메뉴 「옮기기 / 돌리기 / 팔기(+○G)」.
- 옮기기 = 엔진에 `moveFurniture(state, uid, tx, ty, rot)` 추가 (무료, 자기 자신은 겹침 검사에서 제외해야 함 — `canPlaceFurniture`에 `ignoreUid` 인자).
- 팔기 = 기존 `removeFurniture` (60% 환불 표시).
- 업적 보상 가구(`item.reward`)는 팔기 대신 「보관함」으로? → 단순하게 하려면 보상 가구는 팔기 금지·옮기기만.

**E. 바닥·벽지 미리보기**
- `renderInteriorShop`(`tycoon-v2.js`)의 카드에 마우스를 올리거나(데스크톱) 길게 누르면(모바일) 그 구역 바닥이 잠깐 그 스타일로 보인다.
- 구현: 렌더러 `render()` 옵션에 `previewInterior = { floors, wall }` → `floorOf`/`wallOf` 대신 이 값을 쓰고, `staticKey`에도 포함. **state는 건드리지 않는다.**
- 미리보기 중인 구역으로 카메라를 살짝 이동(`pan-to` 재사용).

### 완료 기준
- 마우스 / 터치 둘 다: 가구를 고르고 → 초록 칸에 놓고 → R(또는 버튼)로 돌리고 → 다시 탭해서 옮기기·팔기가 된다.
- 회전한 파티션이 소음을 제대로 막는다 (테스트).
- 예전 세이브(rot 없음) 로드 시 그대로 보인다 (테스트).
- 꾸미기 모드 들어가고 나와도 draw calls가 쌓이지 않는다 (`layerStats()` 전후 비교, `dispose` 확인).

---

## ③ 첫 시작 안내 — 「처음 5~10분에 뭘 할지 모른다」

### 문제
- 새 매장은 이제 **흰 바닥·흰 벽·6석**에서 시작한다 (바닥·벽지 상점 이후).
- 지금 있는 안내: 개업 카드(`#tv2-onboarding`, `tycoon-v2.js` ≈3178행 — 간판·사장 이름·아바타) → 코치 카드 `COACH_HINTS`(≈495행, 영업 시작/사양/놓친 손님/유행/소음/전용석/경쟁점, 처음 겪을 때 한 번씩). 
- 그런데 **기본 조작**(말풍선 누르기 → 사장님이 처리, 정산, 청소, PC 업그레이드, 가구·바닥 사기)을 순서대로 해 보게 하는 흐름이 없다. 코치 카드는 글만 있고 「어디를 누르라」는 표시가 없다.

### 목표
개업 카드를 닫은 뒤 **첫날 하루 동안 5~6단계 체크리스트**를 따라가면 게임의 기본 루프를 전부 한 번씩 해 본다. 각 단계는 누를 곳을 반짝여 주고, 끝나면 작은 보상.

### 할 일
**A. 단계 정의** — `tycoon-v2.js`에 `TUTORIAL_STEPS` (COACH_HINTS와 같은 모양으로)
| # | 할 일 | 완료 판정 | 가리킬 곳 | 보상 |
|---|---|---|---|---|
| 1 | 「영업 시작」 누르기 | `state.dayPhase === "open"` | `#tv2-open-shop-btn` | — |
| 2 | 첫 손님 주문 처리 (말풍선 탭) | `state.ledger.served >= 1` | 첫 `order` 말풍선 | +50G |
| 3 | 빈 자리 청소 | `state.ledger.cleaned >= 1` | 첫 `clean` 말풍선 | +30G |
| 4 | 배치 탭에서 PC 업그레이드 또는 좌석 증설 | `zonePcTier.starter >= 2` 또는 `seatExpansions.starter >= 1` | 독 「배치」 → 해당 버튼 | 무료 쿠폰 1장 (`meta.coupons`) |
| 5 | 가구 하나 놓기 (쿠폰 사용) | `placedFurniture.length > 시작 시점` | 건설 시트 가구 카드 | +하트 |
| 6 | 마감 후 정산 보기 | 첫 `closing` 정산 카드 닫음 | 정산 카드 | 바닥 「파스텔 체크」 무료 1회 |

- 진행 상태 저장: `state.meta.tutorial = { step, done }` → `tycoon-save.mjs` `normalizeV3`에서 정리. **기존 세이브(이미 며칠 플레이)는 `done: true`로** 시작해서 안 뜨게.
- 보상은 엔진 쪽 함수 하나(`claimTutorialReward(state, step)`, 새 파일 `public/tycoon-tutorial.mjs` 권장)로 — UI에서 골드를 직접 고치지 않는다. 경제 장부(`ledger.inc.quest`)에 넣을지 확인.

**B. 가리키기 UI**
- 화면 위 작은 체크리스트 칩(오늘의 미션 패널 자리 근처, `STYLE_GUIDE.md`의 플로팅 필 스타일): 「1/6 영업 시작을 눌러 보세요」.
- 대상이 DOM 버튼이면 `is-nudge` 클래스(이미 영업 시작 버튼에 쓰는 펄스, `tycoon-v2.css` 참고) 재사용.
- 대상이 3D 말풍선이면 해당 배지에 `is-nudge` (렌더러 `badge()`의 cls에 추가 — 렌더 옵션 `nudgeKey`로 넘긴다).
- 「건너뛰기」 버튼 항상 제공 → `done: true`.

**C. 코치 카드와 겹치지 않게**
- 튜토리얼 진행 중엔 `checkCoachHints()`가 `open` 힌트를 띄우지 않게 (1단계와 중복). 나머지 힌트는 튜토리얼이 끝난 뒤.

### 완료 기준
- 새 매장(`localStorage` 비우고 시작)으로 첫날 6단계를 순서대로 끝낼 수 있고, 각 단계에서 누를 곳이 반짝인다.
- 건너뛰기 / 새로고침 후 이어서 / 기존 세이브는 안 뜸 — 3가지 테스트.
- 밸런스: 튜토리얼 보상 합계가 첫날 수입의 30%를 넘지 않게 (`scripts/sim-balance.mjs`로 첫 3일 비교).

---

## 그 뒤 후보 (아직 착수 X)
- **장기 목표(프레스티지)**: 2호점 / 리모델링으로 처음부터 다시 하되 영구 보너스. 위 ①~③으로 초중반이 재밌어진 뒤에.
- **손님 개성 강화**: 단골(이름·대사·선호 게임 기억), 단골 전용 이벤트.
- **사운드 정리**: 구매·청소·레벨업 효과음 통일, 배경음 낮/밤.
- 밸런스 검증은 항상 `scripts/sim-balance.mjs` (`runLong({days, seed, play})`, `summarizeLong`) — 손님 수는 maxGuests가 아니라 **도착률**에 막힌다는 점 주의.

## 참고 문서
- `artifacts/game-progress.md` — 지금까지 한 일·브랜치 상태
- `docs/tycoon-v3-design.md`, `docs/tycoon-v4-market.md` — 경제·소음·손님층·경쟁점 설계와 수치
- `STYLE_GUIDE.md` — 3D·UI 스타일 (영구 규칙)
