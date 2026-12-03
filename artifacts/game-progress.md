# 길모퉁이 PC방 타이쿤 — 진행 기록

## ▶ 다음 작업자 인계 (최신 · 2026-12-03)

**먼저 읽을 것**: 이 절 → `STYLE_GUIDE.md`(3D·UI 규칙) → `docs/tycoon-v4-market.md`(v4 설계·수치·함정 11가지, 8장 남은 일).

### 브랜치 상태
- **`feat/street-layout` (현재 작업 브랜치 · `main` 미병합)**: 거리 배치 재구성(아래). 테스트 177/177 · 데스크톱(1280×800)/모바일(375×812) 낮·밤 캔버스 캡처 확인. **사용자 확인 후 `main` 병합(= 운영 배포).**
- `feat/plushie-body-and-swatches`(2e31a39)는 이미 `main` 병합·운영 배포 완료.
- 배포 규칙: 새 브랜치에서 작업 → 테스트·빌드·브라우저 확인 → **사용자 확인을 받고** main 병합(= 운영 배포).

### 비판 점검 (2026-12-03, 사용자 지적: 시작 동선 불편 · 배경/인테리어 부족 · 이웃 건물이 도로 위)
고칠 순서: ① 거리 배치(이번 브랜치) → ② 첫 시작 동선 → ③ 인테리어 채우기 → (그다음) 꾸미기 모드(격자·회전).
- ② 시작 동선: 게임 화면 전에 창 2개(외형 5줄 + 이름 2칸, 동네) · 첫 화면에서 공사 구역이 8할 · 사장님이 입구 밖에서 시작 · 영업 시작 후 첫 30초 할 일 없음 · 모바일에 키보드 안내 `E` 표시 · 모바일 잠긴 구역 가격표가 크고 간판과 겹침.
- ③ 인테리어: 시작 구역은 책상 6개 + 민트 바닥 + 낮은 울타리뿐, PC방 소품(포스터·천장 조명·정수기·신발장·러그) 없음, 바닥이 전부 같은 체크무늬, 벽이 낮고 뒤·왼쪽에만.

### 이번 브랜치 변경 (`feat/street-layout`)
1. **거리 배치 표 `STREET` (`public/tycoon-renderer.js`, export)**: 매장·차도·보도·골목·건물 자리(lots)·경쟁점 자리를 씬 단위 사각형 한 곳에. 원인이던 손 좌표 상자(오른쪽 뒤 건물 x 20~34가 옆 보도 26~31·차도 31~38을 덮음)를 없앰. 도로·보도는 ±300까지, 교차로 차선 비움, 연석은 차도에 닿는 모든 보도 가장자리, 옆 차도 횡단보도 추가.
2. **이웃 가게 `streetShop()`**: 뒷골목 상가(꽃집·편의점·분식집·세탁소) + 왼쪽 골목(주택·카페·학원) + 두 번째 줄 아파트 5동. 줄무늬 차양·간판 업종 아이콘(글자 없음)·진열창·위층 창/발코니·카메라 쪽 옆면 창·옥상 물탱크/실외기, 밤엔 창 조명.
3. **소품**: 옆 보도 버스 정류장, 옆 차도 건너 작은 공원(생울타리·나무·화단), 길 건너 가로수, 상가 뒤 나무 줄.
4. **카메라**: 정사영 카메라 거리 60 → 220, far 400 → 700. 모바일 세로 최대 줌아웃에서 화면 아래 땅이 근평면에 잘려 빈칸이 보이던 문제(기존부터 있던 것) 해결. 잔디 바닥 190×180 → 600×600.
5. **테스트**: `tests/tycoon-renderer-3d.test.mjs`에 「건물이 차도·보도·골목·매장·다른 건물과 겹치지 않음」 + 경쟁점 자리 = `RIVAL_X/Z` + 손 좌표 상자 금지 (177/177).
6. **측정**: 1280×800 줌아웃 draw calls 41 · 삼각형 9.4만 (모바일 한도 150 / 30만 이내). Raycaster 좌석 선택 정상.

### 이번 브랜치 변경 (`feat/plushie-body-and-swatches`)
1. **캐릭터 몸 퀄리티 추가 개선 (`public/tycoon-renderer.js`)**: `STYLE_GUIDE.md` §1(NDS 매트 셰이더, Smooth Shading, `flatShading` 금지, 공유 지오메트리/인스턴싱) 준수.
   - **종별 몸 실루엣 (`SPECIES_BODY`)**: 11종족별 가로·세로·깊이 비율 및 팔/발/꼬리 앵커 차별화 (예: 곰·펭귄은 통통, 고양이·기린은 날씬/키 큼).
   - **꼬리 형태 개선 (`createPlushTailCurveGeometry`, `tailParts`)**: 뒤로 부드럽게 뻗어 올라가는 공용 곡선 꼬리(`tailCurve`)로 고양이·호랑이(줄무늬 마디 포함)·강아지·생쥐·기린(끝 털술 포함) 꼬리 개편, 다람쥐 복슬 꼬리·펭귄 짧은 꼬리·돌고래 수평 지느러미 보완.
   - **옷 종류별 3D 디테일 (`outfitDetailParts`)**: 16종 의상(`lookForAvatar` 의 `outfitStyle`/`outfitSub` 전달)에 맞춰 멜빵 끈·단추·포켓, 후드 카라·끈·캥거루 포켓, 우비 플랩, 교복·아이돌 세일러 칼라·타이, 잠옷·요리사 카라/더블단추, 겨울·크리스마스 퍼 트리밍·토글, 요정 꽃잎/보석, 피크닉 허리리본, 캠핑 스카프 등을 추가.
   - **앉았을 때 발바닥 젤리 패드 (`createPawPadTexture`, `sole`, `paw_pad`)**: 동물 종족이 의자에 앉아 발을 들었을 때 발바닥 앞면에 핑크 봉제 젤리 패드(메인 패드 1 + 발가락 콩 3)가 보이도록 추가.
2. **표정·모자·악세사리 옵션 줄 견본 (`public/tycoon-renderer.js`, `public/ui-icons.mjs`, `public/tycoon-v2.js`, `public/tycoon-v2.css`)**:
   - `drawCuteFace` 공용 함수 추출 → 온보딩·옷장 **표정** 줄에 종 피부색 바탕 위 2D 얼굴 캔버스 견본(`.tv2-ob-swatch.is-face`) 표시.
   - `ui-icons.mjs`에 `none_slot` 및 `acc_*` / `hat_*` 로우폴리 벡터 아이콘 18종 추가 → 온보딩 **악세사리** 및 옷장 **모자**·**악세사리** 줄에 아이콘 견본(`.tv2-ob-swatch.is-icon`) 표시.
3. **검증**:
   - `node --test tests/*.test.mjs`: **176 / 176 통과** (체형·꼬리·의상·젤리 패드·표정/아이콘 견본 계약 2건 추가).
   - `npm run build`: 5단계 빌드 통과.
   - 브라우저 QA (`http://127.0.0.1:8791/`, 데스크톱 `1280×800` 및 모바일 `390×844`): 온보딩 5줄·옷장 6줄 견본·곰(기본 멜빵) 정면·고양이(후드) 옆/뒷모습 곡선 꼬리·실영업 손님 착석 화면 확인, 비-API 콘솔/네트워크 에러 0건. (브라우저 샌드박스 정책상 게스트 JS `evaluate` 실행은 차단되어 캔버스 직접 주입 클로즈업 그리드·`window.tycoonV2.layerStats` 콘솔 수치는 미측정, 옷장 UI 회전·실영업 화면으로 검증함.)

### 이전 패스 커밋 (모두 `main` 병합·배포 완료)
| 커밋 | 내용 | 측정 근거 |
|---|---|---|
| a34ed8c | 공정한 개업: 두 등급 이상 모자란 게임 손님은 항상 돌아감, 개업 2일간 한 등급 모자라도 90% 돌아감 (`FIT.openingTurnAway`, `openingDays`) | 1일차 「렉」 손님 13~41% → 0~13%, 만족도 70~73 → 74~75 |
| 89c9ba1 | 카메라가 운영 중인 영역(연 구역 + 로비·카운터)에 맞춤, 구역 해금마다 줌아웃 (`setFocusRect`, `focusZoom`) | 새 매장 데스크톱 기본 줌 1.0× → 1.83× |
| 2254dd4 | 1일차 「첫 영업」 코치 카드(바로 시작 버튼) + 「영업 시작」 펄스 | |
| 6f72c12 | 모바일 정산서 「정산 확정」 버튼 하단 고정 | 390×844 에서 버튼이 화면 밖(top 839) |
| eaede68 | 시트·대화·요리·정산이 열려 있으면 코치 카드 대기 | |
| e965ebc | 오피스가 상권 조정 (임대료 ×1.1, 점심 ×1.55, 퇴근 ×1.45) | 50일 잔고 39k → 53k (주택 56k·학원 61k·대학 63k) |
| 02d3d8b | 운영 방식 특성 균형 (라면 매점 ×1.4, 박리다매 유입 ×1.2·체류 ×0.8) | 30일 누적 순이익: 라면 +29% → +13%, 박리다매 +24% → +16% |
| 4904721 | **홍보 캠페인** (경영 탭 경쟁점 카드 버튼, `startCampaign`, 600+600×레벨 G, 3일 매력 ×1.22, 2일 재정비) | 캠페인 없으면 만렙 매장도 3호점 33일간 못 이김 → 12~18일 |
| 61fb9a1 | 캐릭터: 몸 무늬를 몸통 표면 텍스처로(`drawBodyPattern`, 재질 `body_p0..5`), 기본 몸 배털·솔기, 봉제 발(평평한 바닥·발가락 박음선)·벙어리장갑 손 / 생성창·옷장: 옵션 이름 대신 견본+n/N, 무늬 ON/OFF 토글 제거, 모바일 미리보기 상단 고정 | 사용자 피드백(손발이 동그라미, 무늬가 따로 놂, 모바일 실시간 미리보기 불가) |
| fe76892 | 진행 기록 | |

### 사용자 요청/피드백 중 남은 것 (우선순위 순)
1. **장기 목표/프레스티지** (설계 결정 필요 · 사용자와 상의): 「자발적 폐업」을 「2호점 진출/프랜차이즈」로 재구성 + 성과 기반 영구 보너스. 살 수 있는 모든 것 합계 ≈ 66,000G 라 잘하는 플레이는 40~50일이면 다 산다.
2. 상권별 고유 이벤트(학원가 시험 기간·오피스가 회식), 시간대 요금제.
3. **사람이 직접 하루를 끝까지 플레이한 체감 확인은 아직 아무도 안 했다** — 수치는 전부 시뮬레이션.

### 검증·도구
- 테스트 `node --test tests/*.test.mjs` (175건, 장기 시뮬 포함 ~30초), 빌드 `npm run build`.
- 로컬 화면 `node scripts/dev/static-preview.mjs "$(pwd)" 8791` (초대 게이트 없이 타이쿤만, `/api/*` 404 는 정상).
- 밸런스: `node scripts/sim-balance.mjs long 50 7 [district]`, `long-half`, `noise 7 7`, 그리고 `runLong({ days, seed, play: "full"|"half", district, perk })` / `summarizeLong(rows)`.
- 렌더 계측: 브라우저 콘솔 `window.__THREE_GAME_DIAGNOSTICS__.sampleCanvas()` (색 엔트로피·엣지 밀도·대비·draw calls). 캐릭터 확대 확인: `(await import('/tycoon-renderer.js')).createChibiPreview(canvas).render(code, { look, dir, pose, framing: "full" })`.
- 탭이 가려지면 게임 루프가 느려진다 → 시간 빨리 감기는 `E = await import('/tycoon-engine.mjs'); E.stepSimulation(state, 0.1, now)` 반복.
- `public/`에 모듈을 추가하면 `tests/smoke-live-game.mjs`와 `tests/tycoon-v3-phase3.test.mjs` 이모지 목록에 넣는다 (`tests/module-registry.test.mjs`가 빠뜨리면 실패시킴). 시스템 이모지·특수 화살표(◀▶ 등)는 소스에 쓰지 말 것(테스트가 잡음).

---
## 이전 기록: 전면 개편 (`motoongpc_overhaul_spec.md`)

> 브랜치: `feat/motoongpc-overhaul` (main 에 push 하면 `.github/workflows/deploy.yml` 이 운영 배포하므로, 검증 후 사용자 확인을 받아 main 병합).

## 의도 / 제약
- 렌더러는 **NDS Soft Low-Poly Plushie (`STYLE_GUIDE.md` §1~§5)** 스타일 Three.js 아이소메트릭 3D 디오라마, UI는 **모던 미니멀 플로팅 HUD (`STYLE_GUIDE.md` §6)** 원칙을 따른다.
- **고정 타이포그래피**: 본문·일반 UI·수치 `Noto Sans KR`(`--font-body`) + 포인트 타이틀·간판·상단 매장명·배지·모달/시트 헤더·주요 CTA·플로팅 배너 **마비옛체(`MabinogiClassic`, `--font-accent`, `font-display: swap`)** 영구 고정.
- `AGENTS.md`·`GEMINI.md` 최상단에 3D 그래픽 및 UI 작업 시 루트 `STYLE_GUIDE.md` 필수 준수 지침 유지.
- 모바일 60fps: `MAX_PIXEL_RATIO = 1.5`, 지오메트리·머티리얼·텍스처 `shared()` 1회 생성·재사용, `InstancedMesh`(`Batch`), 프레임 루프 내 `new THREE.*` 금지, `dispose()` 완전 해제.

## 완료 (`feat/motoongpc-overhaul`)
### 1. 글로벌 고정 규칙 · 브랜딩 · 크레딧 정리
- **폰트 시스템**: `public/tycoon-v2.css`, `public/invite-entry.css`, `STYLE_GUIDE.md`, `DESIGN_SYSTEM.md`, `README.md` 에 `MabinogiClassic` (`font-display: swap`) + `Noto Sans KR` 분리 적용(`TtukttakGamja` 제거).
- **네이밍 통일**: `길모퉁이PC방` → `길모퉁이 PC방` (`app/cafe.html`, `lib/invite-gate.ts`, `public/lucian-motion.js`).
- **하단 크레딧 이관**: 인게임 우측 하단 `.tv2-page-credits` 푸터(`3D: three.js (MIT)`) 제거 → `설정 > 오픈소스 라이선스 / 크레딧` 영역으로 통합.

### 2. [P0] WebGL 초기화 크래시 격리 · 폴백/복구 · 초기 더미 HUD 차단
- `public/tycoon-v2.js`: `createTycoonRenderer()` 생성을 `try-catch`로 격리 + `createFallbackRenderer()` 제공(`?force_webgl_fail=1` 검증 경로 포함). WebGL 실패 시 `#tv2-webgl-fallback` 안내 배너 + 재시도/설정 열기 버튼을 표시하고, 캐릭터 생성·HUD·설정 등 모든 UI는 정상 초기화.
- `public/tycoon-renderer.js`: `webglcontextlost` / `webglcontextrestored` 복구 콜백 연결, `createChibiPreview()` WebGL 실패 시 2D 캔버스 치비 폴백(`drawFallbackChibi2d`) 추가.
- `app/cafe.html` · `public/tycoon-v2.css` · `public/tycoon-v2.js`: `#tycoon-v2-root.is-pregame` 으로 온보딩 완료 전 상단 더미 HUD(`300 G`, `별 2.3` 등)·하단 독·배지 오버레이 노출 차단.

### 3. [P1] 캐릭터 생성 화면 · 외형 · 생동감 모션
- **5파츠 커스터마이징 + 랜덤 (`public/tycoon-wardrobe.mjs`, `public/tycoon-v2.js`, `app/cafe.html`)**: `머리`(종족·헤어), `몸통`(의상), `몸 무늬`(ON/OFF 토글 + 5종 패턴), `표정`(5종), `악세사리` 개별 조작 + `전체 랜덤`. 기존 6-hex 세이브 호환 유지 및 8-hex(`pattern`·`expression`) 확장(`lib/cafe-tycoon.mjs`, `public/tycoon-engine.mjs`). 옷장 탭에도 `헤어`·`머리색`·`몸 무늬`·`표정` 연동.
- **PC방·사장님 이름 UX**: `lp-icon` SVG 라벨(`store`, `owner`), 예시 placeholder, 실시간 글자수 카운터·특수문자/공백 유효성 검증, 프리뷰 내 실시간 간판(`#tv2-ob-signboard`) 및 머리 위 명찰(`#tv2-ob-nametag`) 마비옛체 반영.
- **눈 확대 & 모션 (`public/tycoon-renderer.js`)**: 캐릭터 눈 크기 확대 + 다중 하이라이트·5종 표정, 3D 몸 무늬(`bodyPatternParts`), 걷기 스쿼시&스트레치·교차 스윙·위상차 2차 지연 모션(머리/귀/모자)·발밑 먼지 파티클(`dust`), 대기 호흡·2.6~4.7초 눈 깜빡임·두리번거림, 모바일 우측 가장자리 `.tv3-badge` 클램핑·웹폰트 로드 후 재측정.

### 4. [P2] 조작감 · 상황형 업적 · 동네 PC방 놀러가기
- **단축키**: `WASD`/방향키, 클릭 이동, 우클릭 회전, 휠 줌, `E`/`Space` 상호작용 외에 `B`(배치 모드 토글), `1~6`(독 탭 열기), `ESC`(열린 팝업 닫기 / 기본 상태에서 설정 열기) 추가.
- **상황형 업적 & 이벤트**: `C-06 기사회생`(잔고 10G 이하 위기 극복 포함), `C-09 라면 마스터`, `C-10 단호한 사장님`(진상 손님 `"evict"` 원격 강제종료·퇴장 선택지 추가), `C-11 24시 무정전`, `C-12 골목 단골손님`.
- **1단계 비동기 소셜**: `경영(stats)` 탭 내 **동네 PC방 놀러가기**(매장 방문 · 간식 사먹기 · 1~5★ 별점 · 방명록 작성) 구현.

### 5. 테스트 · 빌드 · 브라우저 QA
- `node --test tests/*.test.mjs`: **149 / 149 전원 통과**.
- `npm run build` (vinext 5단계 프로덕션 빌드): 통과.
- 브라우저 QA(`http://127.0.0.1:8791/`, 콘솔/페이지 에러 0건, 비-API 네트워크 에러 0건):
  - `?force_webgl_fail=1`, `?qa=1` 데스크톱 `1280×800` (`calls 29`, `triangles 48,766`), 모바일 `390×844` (`calls 27`, `triangles 48,534`, `#tv2-settings-btn` `44×44px`, `.tv3-badge` 우측 가장자리 클램핑 검증 완료).

## 남은 일
- 사용자 화면 최종 확인 후 `main` 병합(= 운영 배포) 진행.

## 알려진 이슈 (이번 작업 전부터 있던 것)
- 미니게임 셸의 `#snacks` 계열 대화상자는 비어 있고, `pc-break` 버튼·데스크샵 구매는 동작하지 않음(`corner-shop.js`·`window.cafeWorld`·`cafeSpendPoints` 가 원래부터 로드되지 않음)
- `/renewal-slice` 픽셀 프로토타입 페이지는 `worker/index.ts:12` 가 서빙 → 삭제 여부는 사용자 결정 필요
- `public/pc-wallpaper-cozy.png`(2.8MB) 등 미니게임 셸이 쓰는 픽셀 이미지는 남아 있음(셸 리디자인 시 함께 교체)
- 로컬에선 초대 게이트(D1·관리자 비밀번호) 때문에 실서버 대신 정적 미리보기로만 검증함

## 코드 감사 후속 정리 (2026-12-02, 사용자 확인 후 `main` 직접 반영)
외부 감사 리포트(`neon_pcbang_code_audit.md`)를 코드와 대조한 뒤 확인된 항목만 반영.
- **모달 스크롤**: `openSheet()` 에서 탭을 바꿔 열 때 `#tv2-sheet-body` 스크롤을 맨 위로 초기화. 옷장 파츠 변경 재렌더 시에는 스크롤 위치 유지.
- **마비옛체 자체 호스팅**: `public/fonts/MabinogiClassicR.woff2` 추가, `tycoon-v2.css` `@font-face` 1순위 로컬 + CDN 폴백, `cafe.html` 에 `preload`. (초대 화면 `invite-entry.css` 는 CSP `font-src` 때문에 CDN 유지)
- **옷장 = 온보딩 5파츠 구조**: `머리`(`HEAD_PRESETS` 공유) / `몸통` / `몸 무늬`(ON·OFF) / `표정` / `모자`·`악세사리`. 사람일 때만 `머리색` 추가. 제목의 "11종족 × 16의상" 제거. 기존 조합은 전부 그대로 선택 가능.
- **기본 사장님 = 토끼로 문구 통일**: 히든 업적 `H-01` → "토끼가 사장". 저장 키 `bossSkin: "cat"` 과 `catDays` 는 세이브 호환을 위해 유지.
- **띄어쓰기**: "파티라운지" → "파티 라운지" (`cafe.html`, `NEIGHBOR_SHOPS`).
- **앱 아이콘**: `favicon.ico`, `favicon-16x16/32x32.png`, `apple-touch-icon.png`, `icon-192/512.png`, `site.webmanifest` 추가 및 `cafe.html` `<head>` 연결, `theme-color` `#b7dcfa`.
- **반영하지 않은 감사 항목**: "미사용 36개 파일 삭제"(실제로는 `/renewal-slice`·초대 게이트·매점 API·테스트가 참조, 지울 파일 없음), `H-04` 깨진 문자(코드에는 없음), `badge()` 리플로우(이미 캐시됨). 3D 에셋 교체·실제 유저 매장 방문은 보류.
- **수리 말풍선이 화면을 날아다니던 버그**: `.tv3-bubble.is-repair`/`.is-fusebox` 의 `tv3-alert` 키프레임이 `transform` 을 써서 배지 위치(인라인 `translate3d`)를 덮어썼음 → 위치와 무관한 `box-shadow` 링 깜빡임으로 교체 (`tycoon-v2.css`).
- **강아지 귀가 거꾸로 달린 버그**: `earParts()` 의 강아지 귀 기울기 부호가 반대여서 윗끝이 바깥으로 벌어졌음 → 윗끝이 머리 쪽, 아랫끝이 바깥으로 처지도록 수정 (`tycoon-renderer.js`).

## v4 — 손님이 "왜" 오는가 (2026-12-02, 사용자 요청으로 `main` 직접 반영)
설계·수치: `docs/tycoon-v4-market.md`.
- **신규 모듈**: `public/tycoon-market.mjs`(게임 7종·손님층 4종·시간대 6구간·상권 4종·주간 유행 차트·구역 전용석·놓친 수요·만족도 원인 기록), `public/tycoon-rival.mjs`(길 건너 경쟁 PC방: 점유율·가격 전쟁·폐업 보상·다음 체인점).
- **엔진 연결**: 손님 입장 시 `rollArrival`로 손님층·게임 결정 → 자리 선택 가중치(`seatAffinity`) → 착석 시 사양·전용석 궁합(`seatFit`) → 체류·주문·팁·고장률·소음 방출/민감도에 반영. 만족도 변경은 전부 `bumpSat`(원인 키 기록). 밤 10시 학생 귀가. `isPeakTime` = 점심·퇴근.
- **경제**: 상권 임대료 배율, 느긋 모드(폐업 없음), 정산 요약에 `missed`·`satLoss` + 진단 문구.
- **특성**: 라면 맛집·프리미엄 라운지·박리다매·e스포츠 성지(장단 동반). 새 게임은 특성 포인트 1 지급. 업적 C-13 골목의 승자·C-14 체인점 킬러.
- **이벤트**: `rival_news`(정보)·`rival_pricewar`(맞불 할인/쿠폰/버티기). 신작 출시가 유행 차트의 신작 게임과 연결.
- **UI**: 우측 상단 시간대·유행 필(누르면 브리핑), 경영 탭 「오늘의 브리핑」·「길 건너 경쟁 PC방」, 배치 탭 구역 카드 전용석 칩, 손님 대화창 원인 칩, 불만 한마디 배지(`.tv3-mood.is-gripe`), 길 건너 경쟁점 배지, 온보딩 2단계(상권·느긋 모드), 재개업 시 상권 선택, 설정 느긋 모드 토글.
- **저장 켬**: `TEST_SERVER_NO_SAVE = false`. 이전 세이브는 v4 필드 기본값으로 보정.
- **테스트**: `tests/tycoon-v4-market.test.mjs` 15건 추가(전체 164건 통과). 소음 시나리오가 다음 날 돌발 이벤트까지 격리하도록 수정, 파티션 회귀 테스트는 시드 8개 합계 기준으로 변경.
- **하지 않은 것**: 좌석 자유 배치(구역 합성 모델·고정 좌석 맵이라 범위 밖 → 전용석으로 대체).
- **브라우저 확인(로컬 프리뷰)**: 온보딩 2단계 → 개업, 새로고침 후 이어하기, 브리핑·경쟁점 카드, 전용석 지정, 손님 대화창 원인 칩, 불만 배지, 경쟁점 소식·가격 전쟁 카드.

## v4 후속 (`feat/v4-followups`, 2026-12-02) — `docs/tycoon-v4-market.md` 8장 처리
- 코드 정리: e스포츠 성지가 `BALANCE.builds.esports` 값을 읽음, 안 쓰던 `BALANCE.spawn.peak` 삭제
- 장기 시뮬레이션: `scripts/sim-balance.mjs` `runLong`/`summarizeLong` (`node scripts/sim-balance.mjs long 50 7`, `long-half`)
- 경쟁점 곡선: 우위가 점유율에 비례해 쌓임(52%→0, 60%→+1), 62% 이상이면 경쟁점 반격 앞당김. 완벽 1호점 7~8일·2호점 9~12일 / 절반 1호점 12~14일 또는 못 이김
- 파티션 이득: complaintFeeMult 0.72→0.6, 흡수 0.35→0.45(II 0.55→0.65) → 순이익 +6.6%·불만 −71%
- 첫 안내 코치 카드 6종(`COACH_HINTS`, `meta.hints`)
- 3D: 길 건너 경쟁점 건물(예고·영업·폐업 상태별), 모니터 = 손님 게임 색(`GAME_SCREEN`) + 사양 미달 끊김, 브리핑 색 범례, 길드 테이블 X자 칸막이 결함 수정
- 모바일(390×844): 브리핑 시간대 라벨 3줄화, 전용석 칩 접기/펼치기
- 검증: 테스트 172/172, `npm run build` 통과, 정적 미리보기 1280×800·390×844 확인(콘솔 에러 = 오프라인 `/api/tycoon` 404뿐), 렌더 34 calls·60k tris
- 남은 일: 사람이 직접 플레이하며 체감 조정(`FIT.turnAwayChance`·`specSatPerGap`), 후반 골드 사용처(장기 목표·2호점), 상권별 장기 밸런스

## 비판적 점검 후속 (`feat/v4-followups`, 2026-12-02 · main 미병합)
측정 → 수정 → 커밋마다 브랜치 push. 앞선 v4 후속(fd3b8b7)은 main 병합·운영 배포 완료(Actions 46835420474 성공).
1. a34ed8c 공정한 개업: 1일차 "렉" 손님 13~41% → 0~13% (두 등급 이상 모자라면 항상 돌아감, 개업 2일간 한 등급 모자라도 90% 돌아감)
2. 89c9ba1 카메라가 운영 중인 영역을 맞춤 (새 매장 데스크톱 기본 줌 1.0× → 1.83×, 구역 해금마다 서서히 줌아웃)
3. 2254dd4 첫 행동 안내: 1일차 「영업 시작」 코치 카드(바로 시작 버튼) + 버튼 펄스
4. 6f72c12 모바일 정산서 「정산 확정」 버튼이 화면 밖(매일 스크롤) → 하단 고정
5. eaede68 코치 카드가 시트·대화·요리·정산 뒤에 가려져 사라지던 문제
6. e965ebc 오피스가 장기 잔고가 다른 상권보다 30% 낮던 것 (39k → 53k)
7. 02d3d8b 운영 방식 특성: 라면 맛집 +29%·박리다매 +24%로 지배적 → 모두 ±16% 안
8. 4904721 홍보 캠페인: 후반 골드 사용처 + 3호점 넘을 수 없는 벽 해소 (완벽 플레이 3호점 12~18일)
측정했지만 문제없던 것: 하루 업무 밀도(5→13건/분, 최장 공백 12~13초)
남은 제안(설계 결정 필요): 장기 목표·프레스티지(2호점/프랜차이즈), 상권별 고유 이벤트, 시간대 요금제
