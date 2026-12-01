# 픽셀 퍼펙트 렌더링 리뉴얼 — 분석·계획·인수인계

작성 2026-12-01 · 브랜치 `docs/pixel-perfect-handoff` (main `a20ff5e` 기준)

이 문서는 **다음 에이전트(Gemini 등)가 이 대화 없이 이어서 작업**할 수 있도록 쓴 것이다. 위에서부터 순서대로 읽고, **§3 결정 대기**를 사용자에게 먼저 확인한 뒤 **Step 1 → 2 → 3** 순서로 진행한다. 각 Step은 별도 브랜치·PR로 낸다.

---

## 0. 현재 상태 한눈에

| 항목 | 상태 |
| --- | --- |
| 타이쿤 v3 (경제·손익·업적 / 소음·거시 경영 / 픽셀 아이콘·모바일 화면) | **main 머지·운영 배포 완료** (PR #10, `a20ff5e`). 설계·실측은 `docs/tycoon-v3-design.md` |
| 이번 리뉴얼 (이 문서) | **분석·계획만 완료, 코드 수정 0**. 사용자 승인 대기 중이던 상태에서 인계 |
| 테스트 | `node --test tests/*.test.mjs` → 135개 통과 (main 기준) |
| 이전 아트 인수인계 | `docs/tycoon-art-upgrade-handoff.md` — 캐릭터 시트·존 플레이트 규격과 사용자 취향. **이 문서와 충돌하면 이 문서(더 최신 사용자 요청)가 우선**, 단 거기 적힌 "사용자가 지적해서 고친 것"(좌우 대칭, 팔 개수 등)은 그대로 지킨다 |

---

## 1. 사용자 요청 (원문 요약)

Stardew Valley급의 정갈한 3/4 탑다운 픽셀아트로 렌더링·인테리어를 전면 개선.

1. **픽셀 찌그러짐·선 굵기 불균일 제거** — 창 크기에 맞춘 소수 배율(1.35×, 1.78× 등) 때문에 창살·외곽선·간판 글씨·점선이 1px/2px로 뭉친다. 16×16 타일 기준 **고정 논리 해상도**에 1px 단위로만 그리고, **정수 배율만** 허용, 남는 곳은 다크 프레임(레터박스). `imageSmoothingEnabled=false`, CSS `pixelated`/`crisp-edges`, 모든 좌표·카메라 오프셋 `Math.round`.
2. **믹셀(Mixels) 제거** — 바닥(1px)·가구(굵은 도트)·캐릭터·말풍선·UI 아이콘·벡터 폰트가 서로 다른 해상도. 모두 **같은 1:1 도트 그리드**로. 캔버스 안 글자(`길모퉁이 PC방`, `매점 · SNACK`)는 벡터 폰트 대신 **비트맵 픽셀 폰트/도트**로. PNG는 `fast-pixelizer`로 격자 정규화.
3. **인테리어 산만함 제거** — 미해금 구역의 형광 점선 + 반투명 가구 실루엣 → **공사중 나무 바리케이드·포장 박스·자물쇠 팻말**. 모든 벽·가구에 **윗면+정면 두께** 3/4 입체감, 순흑 대신 **따뜻한 진갈색(#3B2820 계열) 외곽선** + 3~4단 명암. 바닥 채도·대비 낮추기, 접지 그림자, Y-정렬. 정적/동적 레이어 분리로 매 프레임 재렌더 줄이기.

레퍼런스: 사용자가 대화에 첨부한 아늑한 원룸 3/4 탑다운 픽셀아트(진한 갈색 외곽선, 윗면/정면 분리, 저채도 판자 바닥, 다크 외곽 프레임). **출처 불명이라 저장소에 넣지 않았다** — 필요하면 사용자에게 다시 받을 것.

---

## 2. 분석 결과 (2026-12-01 실측)

측정 도구: `node scripts/props/audit-art.mjs .` (의존성 없음). 아래 수치는 이 스크립트 출력이다.

### 2-1. 캔버스 리사이징 / DPR (`public/tycoon-renderer.js`, `public/tycoon-camera.mjs`)
- 매 프레임 월드를 **화면 캔버스에 직접** `ctx.translate → ctx.scale(camera.zoom) → 그리기`. 백버퍼 = CSS 크기 × `min(2, devicePixelRatio)`.
- `camera.zoom`: '전체(fit)'는 `min(가용폭/800, 가용높이/560)`. Phase 3에서 넣은 `integerize()`는 **기기 픽셀 2배 이상일 때만** 정수로 내림 → 데스크톱 대부분은 소수. **1366×768(DPR1) 실측 1.118×**. '확대(fill)'만 기기 픽셀 정수.
- 소수 DPR(윈도우 125%·150%)은 따로 처리 없음.
- 기존 인수인계 문서 §2-④에도 "카메라 줌이 정수가 아님"이 미해결 위반으로 적혀 있었다.

### 2-2. 무엇이 코드 드로잉이고 무엇이 PNG인가

| 대상 | 방식 | 측정 결과 / 문제 |
| --- | --- | --- |
| 바닥 판자·벽돌 뒷벽·창문·러그·주방 바닥·간판 판 | 코드 드로잉 (`buildStaticWorldCanvas`, 1px 단위, 800×560 오프스크린 캐시) | 1px 정상. 채도·대비가 높아 가구와 경쟁. 옆·아래 벽은 평면 띠(3/4 두께 없음) |
| **소품 58종** (PC 책상 10·의자 7·냉장고·키오스크·POS·자판기·정수기·컵 스탠드·전자레인지·라면 조리기·스낵 랙 3·분리수거함·소파 3·오락기·가챠·환전기·화분 3·말풍선 7·음식 4·쓰레기 쟁반) | PNG 아틀라스 `public/assets/props/pcbang-props.png` (768×207) + `props.json`, `public/tycoon-props.js`가 `drawW/drawH`로 그림 | **58개 전부 0.56~0.76배 비정수 축소, 가로·세로 배율도 다름** (예: 냉장고 0.578×0.563). 최근접 축소가 행·열을 불규칙하게 버려 **선 굵기가 1px/2px로 들쑥날쑥한 직접 원인**. 스프라이트당 25~156색 |
| 손님 아바타 | PNG `public/assets/chars/species-base-11x4.png`(352×192, 32×48칸) + `avatar-sprites.js`가 옷·머리를 코드로 덧그림 | 원본 **15,769색**(번진 그림, 진짜 도트 아님). 시트 로드 실패 시 대체 절차 드로잉은 `ctx.scale(2,2)` → **2px 도트** |
| 사장님·직원 시트 | PNG `public/assets/chars/{boss,bear,calico,squirrel,dog}/`, 1배 | 곰·삼색냥 1px 정상. 사장님·강아지·다람쥐는 dotMedian 2 → **눈으로 확인 필요**(넓은 단색 면 때문일 수도) |
| 존 바닥 플레이트 5종 | PNG `public/assets/zones/<id>/plate.png`, 1배, 13~15색 | 정상 |
| pixelfx 이펙트 | PNG `public/assets/fx/pfx/*` | poof·steam-puff **3px 도트**(확대 렌더된 시트). 나머지도 같은 기준으로 확인 |
| 캔버스 안 글자 (간판 13px·잠금 리본 11/9px·말풍선 캡션 8px·플로팅 숫자 9px) | 벡터 폰트 `fillText` (Mabiyet) | 소수 배율에서 번짐. 비트맵 아님 |
| 미해금 구역 | 코드 (`render()` 안 `if (!unlocked)`) | 반투명 양피지 + 색 테두리 + `setLineDash([5,4])` 1.5px 점선 + 책상 실루엣 + 해금 리본 |
| HUD·시트 UI 아이콘 | `public/pixel-icons.mjs` (12×12/16×16, ×1·×2 CSS px) | 월드 배율과 무관한 고정 크기 → 월드와 도트 크기가 다름 |

### 2-3. 정규화 도구
- `handsupmin/mono-pix` — 존재함("Turn Fake Pixel Art Real"), **라이선스 표기 없음 → 코드 복사 금지**.
- 그 엔진 **`fast-pixelizer`** — npm `fast-pixelizer@1.3.10`, **MIT, 의존성 0**, 브라우저·Node 겸용. `snap()`이 AI 가짜 픽셀아트의 원래 격자를 자동 검출(색 양자화 → 경계 주기 분석 → 균일 격자 재구성 → 칸별 다수결 색). 비정수·가로세로 다른 배율, JPEG 압축 노이즈도 다룸. **소품 문제에 그대로 맞는 도구**.

### 2-4. 소품 원본
- 사용자가 Gemini 앱으로 만든 원본 시트 2장 → `art/props/src/gemini-props-sheet-a.webp`(매점·키오스크·소파·오락기·화분 등), `gemini-props-sheet-b.webp`(PC 책상·의자·음식·말풍선). 배경 마젠타 `#FF00FF`.
- **주의: 두 장 모두 오른쪽 아래에 Gemini 반짝이 워터마크**가 있다. 키잉 전에 그 영역을 지울 것.
- WebP(손실)로 받은 것이다. `snap()`이 노이즈를 견디지만, 사용자에게 **원본 PNG**가 있으면 그쪽을 쓴다(§3-2).

---

## 3. 결정 대기 — Step 1 전에 사용자에게 확인

1. **외곽선 색.** 요청은 `#3B2820` 계열인데, `art/palette/palette.json`은 `"locked": true`이고 외곽선 `ink = #5C4742`, 캐릭터 시트·플레이트·테스트(`tests/tycoon-chars|zones|fx.test.mjs`의 팔레트 검사)가 이 값을 쓴다. 권장: **전체를 `#3B2820` 계열로 통일**(팔레트 ink 교체 + 시트·플레이트 재빌드 + 테스트 갱신). 반만 바꾸면 그게 또 믹셀. Step 1은 이 결정과 무관하니 먼저 진행 가능, Step 2·3 전에 확정.
2. **소품 원본 PNG** 유무. 없으면 `art/props/src/*.webp`로 진행.
3. (참고) 1366×768 노트북의 '전체 보기'는 엄격한 정수 배율 때문에 지금(1.118×)보다 작아진다(1×). 사용자에게 이미 설명했고 표(§4)대로 기본값 규칙을 제안했다 — 이의가 있으면 조정.

---

## 4. 고정 수치

- **논리 해상도 800×560 = 16px 타일 50×35.** 좌석·충돌 좌표(`ZONES`, `COUNTER_BOX` 등)와 세이브가 이 좌표계라 **바꾸지 않는다**.
- 월드 전체를 800×560 오프스크린 캔버스에 **1:1로** 그리고, 화면 캔버스에는 **정수 배율 k로 `drawImage` 한 번** 복사한다. 이 구조면 소수 배율이 끼어들 자리가 없다.
- 배율은 **기기 픽셀 기준 정수**(사용자 공식의 CSS 픽셀 기준보다 레티나에서 해상도를 버리지 않음): `k = floor(min(deviceW/800, deviceAvailH/560))`, 최소 1. 표시 CSS 크기 = 800·k/dpr.
- 가용 높이 = 화면 높이 − HUD 띠(데스크톱 위 68·아래 74 CSS px, 세로 폰 위 104·아래 84). 값은 `tycoon-camera.mjs`의 `PADS`.

| 화면 | 전체(fit) | 확대 | 기본값 규칙* |
| --- | --- | --- | --- |
| 1366×768 DPR1 | 1× | 2× | 1× |
| 1920×1080 DPR1 | 1× | 2× (높이 84% 보임) | **2×** |
| 2560×1440 DPR1 | 2× | 3× | 2× |
| 맥북 1470×956 DPR2 | 기기 2× | 기기 3× (97%) | **기기 3×** |
| 세로 폰 390×844 DPR3 | 기기 1× | 기기 3× | 기기 3× + 드래그 |

\* 지도 높이가 80% 이상 보이는 가장 큰 정수 배율.

---

## 5. 구현 계획

### Step 1 — 고정 논리 해상도 + 정수 배율 + 레터박스 + 픽셀 스냅
**수정 파일**: `public/tycoon-renderer.js`, `public/tycoon-camera.mjs`, `public/tycoon-v2.js`(제스처·클릭 좌표), `public/tycoon-v2.css`, `tests/tycoon-v3-phase3.test.mjs`(카메라 테스트 갱신) + 새 테스트.

- `render()`를 둘로 나눈다: (a) 800×560 월드 캔버스에 1:1로 전부 그림(지금의 `translate/scale` 제거), (b) 화면 캔버스에 `drawImage(world, sx, sy, sw, sh, dx, dy, sw·k, sh·k)` — `dx, dy, sx, sy` 전부 정수.
- 카메라 중심은 **월드 정수 px**로 스냅(팬 중 반픽셀 흔들림 방지). 핀치·휠은 정수 k 단계로만. 지금의 연속 줌 + 스냅(`zoomAt`/`endZoomGesture`/`snapZoom`)을 단계식으로 교체.
- 레터박스: 레퍼런스 같은 차분한 다크 프레임(현재 `outerBg` 계열) + 월드 테두리 1단.
- 화면 캔버스 백버퍼를 기기 픽셀에 정확히 맞춤: `ResizeObserver`의 `devicePixelContentBoxSize` 사용(지원 안 되면 `round(css × dpr)`), DPR 2 상한 제거. 소수 DPR(1.25/1.5)에서도 k는 기기 픽셀 정수.
- CSS: `#tycoon-v2-canvas { image-rendering: pixelated; image-rendering: crisp-edges; }`(둘 다 선언), 두 캔버스 모두 `imageSmoothingEnabled = false`.
- `screenToWorld`/`worldToScreen`/`hitTest`/`pushHitTarget`/화면 밖 마커(`drawOffscreenMarkers`)를 새 변환에 맞게 다시 씀. 말풍선·플로팅 숫자는 월드 캔버스 안이므로 자동으로 같은 격자.
- HUD 아이콘 배율을 월드 k에 맞춤(최소 ×2): `pixel-icons.mjs`의 `data-px`를 CSS 변수로 갱신.
- **완료 기준**: 1366×768·1920×1080·2560×1440·390×844(DPR3)·1536×864(DPR1.25)에서 월드 1px = 정확히 k 기기 픽셀(스크린샷 확대해 창살·의자 외곽선 굵기 균일), 콘솔 에러 0, 기존 135개 테스트 + 새 테스트(k 계산표, 정수 오프셋, 좌표 왕복 변환) 통과.

### Step 2 — 바닥·벽·창문·미해금 구역 3/4 탑다운 + 배경 대비
**수정 파일**: `public/tycoon-renderer.js`(`buildStaticWorldCanvas`, 미해금 분기), 새 `public/pixel-tiles-tycoon.mjs`(공사 펜스 등 16×16 도트 정의, `pixel-icons.mjs`와 같은 문자 그리드 방식), 테스트.

- 바닥 판자: 채도·대비 ↓(4톤 → 저채도 3톤, 이음매 대비 낮춤). 가구·캐릭터가 앞으로 나오게.
- 벽: 옆·아래 벽을 **윗면(캡) + 정면 두께** 3/4로. 뒷벽 걸레받이·창틀에 정면 두께 1~2px.
- 외곽선을 §3-1 결정 색으로, 명암 3~4단.
- **미해금 구역**: 반투명 양피지·색 테두리·점선·책상 실루엣 **삭제** → 구역 테두리를 따라 **나무 바리케이드 펜스(16×16 반복)**, 모서리에 **포장 박스 더미**, 입구 쪽에 **자물쇠 팻말**(이름·해금 금액은 Step 3의 비트맵 폰트). 클릭 판정(`unlock-zone`)은 팻말에 유지.
- 접지 그림자: 모든 오브젝트 하단 반투명 타원 대신 **도트 그림자(1px 단위 사각 계단)**.
- **완료 기준**: 해금 전 화면에 점선·반투명 실루엣 0, 팔레트 밖 색 0(테스트로 검사), 정적 레이어는 여전히 캐시 1장.

### Step 3 — 소품·캐릭터·간판 단일 격자 리뉴얼 + 레이어 캐싱
**수정·신규 파일**: 새 `scripts/props/build_props_atlas.mjs`, `public/assets/props/pcbang-props.png`·`props.json` 재생성, `public/tycoon-props.js`(drawW/drawH 축소 제거), `public/tycoon-renderer.js`(배치 좌표를 새 크기에 맞춤), `public/avatar-sprites.js`(대체 드로잉 2× 제거), `package.json`(`fast-pixelizer` devDependency), 테스트.

**PNG 정규화 대상**

| 대상 | 파일 | 할 일 |
| --- | --- | --- |
| 소품 58종 | `art/props/src/gemini-props-sheet-{a,b}.webp` → `public/assets/props/` | 워터마크 지움 → 마젠타 키잉 → 스프라이트별 크롭 → `snap()`으로 원래 격자 복원 → 팔레트 양자화 → **1배로만** 그림. 스프라이트 이름은 지금 `props.json` 키 유지(렌더러 호출부 호환) |
| 손님 아바타 원본 | `public/assets/chars/species-base-11x4.png` | 팔레트 양자화 + 알파 0/255 (원래 1배 32×48칸 유지) |
| pixelfx | `public/assets/fx/pfx/poof`, `steam-puff` (+ 나머지 검사) | 3px 도트 → 1배로 다시 렌더(`scripts/build-pixelfx-effects.mjs`의 scale 옵션 확인) |
| 사장님·강아지·다람쥐 | `public/assets/chars/{boss,dog,squirrel}/` | 확대 캡처로 도트 크기 확인 후 필요한 것만 |

- 빌드 파이프라인 예시(Node, PNG 디코드/인코드는 `scripts/props/audit-art.mjs`의 디코더 + `zlib`로 충분, WebP는 브라우저 `createImageBitmap` 또는 사용자가 PNG 원본 제공):
  1. 시트 로드 → 워터마크 영역 투명화 → `#FF00FF` 근처(허용오차) 투명화
  2. 연결 성분으로 스프라이트 크롭(지금 `props.json` 순서·이름에 매핑)
  3. `import { snap } from "fast-pixelizer"` 로 격자 복원 → 칸 크기 확인(책상 원본 폭 ≈ 230px, 칸 ≈ 7px → 약 33칸 = 지금 책상 슬롯 32~34px와 맞음)
  4. 팔레트(§3-1 결정 반영) 최근접 색 양자화, 알파 0/255
  5. 아틀라스 패킹 → `props.json`에 `w,h`만(`drawW/drawH` 제거)
- 새 크기가 좌석 슬롯과 1~2px 어긋나면 **렌더러 배치 오프셋을 조정**한다(좌석·충돌 좌표는 절대 안 바꿈). 크게 어긋나면 그 스프라이트만 손으로 다듬는다.
- **3/4 입체감**: 원본 시트가 이미 윗면+정면 구도다. 양자화 후 윗면/정면 명암이 2단 이하로 뭉개지면 손 보정.
- **캔버스 글자 → 비트맵 폰트**: 한글 픽셀 폰트 **갈무리(Galmuri11/Galmuri9, SIL OFL 1.1, quiple)** 를 원래 크기(11px/9px)로 1:1 월드 캔버스에 그리고, 알파를 0/255로 임계 처리(1비트)해 번짐 제거. 가게 이름은 사용자 입력이라 손그림 글자로는 안 되고 폰트가 필요. 라이선스는 README 에셋 라이선스 절에 추가.
- **레이어 캐싱**: (1) 정적 = 바닥·벽(이미 있음), (2) 반정적 = 존 플레이트·책상·의자 등받이·배치 가구·미해금 펜스 → 키(`unlockedZones`, `zonePcTier`, `placedFurniture`, 낮/노을/밤, 계절)가 바뀔 때만 재생성, (3) 동적 = 손님·직원·사장님·말풍선·이펙트·모니터 깜빡임만 매 프레임.
- **완료 기준**: `audit-art.mjs` 결과 소품 전부 `scale 1x1`, 소품 색 수 ≤ 팔레트 크기, `species-base` 색 수 ≤ 팔레트, 캔버스 글자 알파 0/255, 1920×1080에서 프레임 시간 측정 전후 비교.

---

## 6. 작업 방식·환경 규칙 (지키지 않으면 사고 남)

- **main에 push = 운영 배포**(`.github/workflows/deploy.yml` → motoongpc.com). 작업은 항상 브랜치 + PR. PR을 열면 `check.yml`이 `npm ci && npm run build && node --test tests/*.test.mjs`를 돈다.
- 커밋 전 `node --test tests/*.test.mjs` (AGENTS.md). `public/`에 새 JS/CSS/MJS를 추가하면 `tests/smoke-live-game.mjs` 목록에도 추가(README 규칙 ②).
- **이모지 금지**: 타이쿤 파일 전체와 `app/cafe.html`의 `#tycoon-v2-root`에 시스템 이모지가 있으면 테스트가 실패한다. 아이콘은 `public/pixel-icons.mjs`.
- 좌석·충돌·구역 좌표(`ZONES` 등 `tycoon-engine.mjs`)는 **절대 바꾸지 않는다** — 세이브·서버 랭킹과 연결.
- 세이브는 `SAVE_VERSION = 3`. 이번 리뉴얼은 렌더링만이라 세이브 변경이 없어야 정상.
- **Windows 작업 환경 함정**: 사용자 경로에 한글(`C:\Users\김소연`)이 있으면 `npm ci`의 네이티브 설치 스크립트가 실패한다. 단일 패키지는 `npm install -D fast-pixelizer --ignore-scripts`로 설치하고 lockfile을 커밋하면 CI는 정상. 로컬 화면 확인은 `node scripts/dev/static-preview.mjs "<repo 경로>" 8791`.
- 이미지 생성은 사용자가 Gemini 앱에서 직접 한다(API 아님). 새 그림이 필요하면 `docs/tycoon-art-upgrade-handoff.md` §7의 요청 문구 규칙(마젠타 배경, 외곽선 색, 글자·워터마크 없음)을 따라 문구를 써 준다.
- 사용자는 단계마다 **화면 캡처로 결과를 확인**하길 원한다(정수 배율 전후 확대 캡처 비교 권장).

---

## 7. 파일 지도 (이번 리뉴얼 관련)

| 경로 | 역할 |
| --- | --- |
| `public/tycoon-renderer.js` | 렌더 전부: `buildStaticWorldCanvas`(정적 캐시), `render()`(존·가구·캐릭터·말풍선·이펙트), 카메라 API(`setCameraMode`, `panBy`, `zoomAt`, `centerOn`), `drawFurnitureProp`(코드 가구), `drawPixelTag`(벡터 글자) |
| `public/tycoon-camera.mjs` | 배율·클램프 순수 함수(`cameraFit`, `clampCenter`, `snapZoom`, `PADS`) — Step 1에서 정수 k 로직으로 교체 |
| `public/tycoon-props.js` + `public/assets/props/` | 소품 아틀라스 로더·그리기 — Step 3에서 1배 전용으로 |
| `public/avatar-sprites.js` | 손님·사장님 커스텀 아바타 시트 생성(`drawAvatarSheet`, `drawChibiFrame`) |
| `public/tycoon-chars.js`, `tycoon-zones.js`, `tycoon-fx.js` | 캐릭터 시트·존 플레이트·이펙트 로더(1배) |
| `public/pixel-icons.mjs` | 도트 아이콘 정의(문자 그리드) — Step 2의 펜스 타일도 같은 방식 권장 |
| `art/palette/palette.json` | 공용 16색(잠김) — §3-1 결정 대상 |
| `art/props/src/gemini-props-sheet-{a,b}.webp` | 소품 Gemini 원본(워터마크 있음) |
| `scripts/props/audit-art.mjs` | 배율·도트 크기·색 수 측정(전후 비교용) |
| `scripts/dev/static-preview.mjs` | 로컬 정적 미리보기 서버 |

## 부록: 측정 원본 (소품 일부)

| 스프라이트 | 아틀라스 | 그려지는 크기 | 배율 | 색 수 |
| --- | --- | --- | --- | --- |
| fridge_iso | 45×64 | 26×36 | 0.578×0.563 | 53 |
| desk_dual_blue | 55×61 | 34×34 | 0.618×0.557 | 113 |
| snack_rack_1 | 52×56 | 30×32 | 0.577×0.571 | 156 |
| kitchen_sink_stove | 115×53 | 68×32 | 0.591×0.604 | 47 |
| chair_down_lav | 28×45 | 18×28 | 0.643×0.622 | 41 |
| sofa_mint | 73×37 | 44×24 | 0.603×0.649 | 24 |
| bubble_clean | 31×31 | 22×22 | 0.71×0.71 | 44 |
| food_snack | 16×19 | 12×13 | 0.75×0.684 | 65 |

전체 58종은 `node scripts/props/audit-art.mjs .`로 다시 볼 수 있다.
