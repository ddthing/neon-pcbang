# Agent notes

- **지금 이어서 할 작업 (인계)**: `artifacts/game-progress.md` 맨 위 「▶ 다음 작업자 인계」를 먼저 읽는다. **기기 연결 코드(폰·PC 이어하기)는 구현·운영 배포 완료(2026-12-03). 계획과 구현 결과는 `docs/device-link-plan.md`(8장).** 회원가입은 하지 않는다. 이전 업그레이드 계획(화면 정리 → 꾸미기 모드 → 첫 시작 안내, 모두 배포 완료)은 `docs/tycoon-next-upgrades.md`. 새 작업은 `main`에서 새 브랜치를 따서 하고, main 병합 = 운영 배포이므로 사용자 확인 후.

- **3D 그래픽 및 UI 작업 시 반드시 루트의 `STYLE_GUIDE.md`를 읽고 따를 것.** (3D: NDS Soft Low-Poly Plushie 매트 셰이더·1.5~2등신 SD 비율·256×256 2D 얼굴 텍스처·부드러운 원형 바닥 그림자 / UI: 모던 미니멀 플로팅 HUD·뉴트럴 95% + 차콜 `#23211f` 단일 강조·반투명 플로팅 필 독 · 타이포그래피는 본문/수치 `Noto Sans KR` + 포인트 `MabinogiClassic`(마비옛체) 영구 고정).
- **UI 요소 스킬 `lucian-uxui`** (`.claude/skills/lucian-uxui`, MIT, 원본 github.com/Seokwoooo/lucian-uxui 36f9a57, 2026-12-08 사용자 요청으로 추가): 사용자가 이 스킬이나 Lucian 요소를 말할 때만 쓴다. HTML UI(시트·토스트·확인 창·탭·로딩)에만 쓰고 3D 화면엔 안 쓴다. **`STYLE_GUIDE.md`가 이긴다** — `.ux{font-family:inherit}`로 글꼴 고정 유지, `--ux-*` 토큰은 뉴트럴 + 차콜 `#23211f` 단일 강조에 연결(갤러리 색 그대로 쓰지 않음). 요소 첫 줄 MIT 주석은 남긴다. 요소 목록은 `lucianlabs.dev`(환경 허용 주소) 또는 `raw.githubusercontent.com`에서 받는다.
  - **차분한 UI 원칙 (12-08 사용자 「유저가 정신 사납거나 피곤하게 느끼면 안 돼」, 스킬의 「모션 값 그대로」 규칙보다 우선)**: ① 누를 때만 움직인다(상시 반짝임·흔들림·반복 애니메이션 금지) ② 짧게 한 번(0.2~0.4초, 튕김 약하게) ③ 한 번에 하나(알림 최대 2개, 큰 연출은 레벨업·우승 같은 순간만) ④ 연속 출석·하루 한 칸 같은 매일 압박 장치 금지 ⑤ 「흔들림 줄이기」 설정·`prefers-reduced-motion`이면 움직임 없이 최종 상태 ⑥ 큰 연출은 효과음 등급 「큰 사건」과만. 쓰지 않음: 경품 돌림판·즉석 복권(#331·#320), 연속 기록 불꽃(#379), 어드벤트 달력(#364), 순위 막대 경주(#246).
    - **밸런스도 같은 원칙 (12-13 사용자 「피곤하고 숙제라고 느끼지 않아야 해」)**: 놓쳐도 되는 일은 재촉(초읽기·붉은 경고·「놓침」 글자)하지 않는다. 손으로 다 챙기는 플레이가 알바 쓰는 느긋한 플레이보다 크게 이득이면 안 된다(실측 `artifacts/game-progress.md` 12-13).
    - 예외(12-11 사용자 결정): 비·눈 오는 날 **매장 바깥에만** 성기고 느리게 내리는 비·눈(①의 예외). 번개·반짝임 없음, 「흔들림 줄이기」·`prefers-reduced-motion`이면 내림 없이 멈춘 날씨 풍경만. 의뢰서 `docs/gemini/outdoor-weather-round-2.md`.
- **글은 사람이 쓴 것처럼 (12-14 사용자 「무분별한 -와 가운데 점 사용 지양해. 사람처럼 ai티 안나게」)**: 게임 문구·업데이트 소식·알림·노션·채팅 보고 모두. 가운데 점(·)이나 줄표(-, —)로 말을 이어 붙이지 말고 문장, 쉼표, 조사(와/과, 하고, 이면)로 쓴다. 예: 「패치 완료 · 손님이 몰려요」 → 「패치를 마쳤어요. 손님이 몰려요」, 「강함 · 약함」 → 「강하고 약해요」. 문구를 바꿀 때는 무엇을 어떻게 바꿀지 사용자에게 먼저 보여 주고 승인받은 뒤 고친다.
- **확인용 스크린샷(`artifacts/*.png`·회차 폴더) 정리 규칙** (12-11 사용자): 화면 확인 캡처는 작업 근거로만 잠깐 둔다. 그 작업이 main에 병합(운영 배포)되고 뮤즈 검수가 끝나면, 다음 작업자가 자기 작업을 시작할 때 그 캡처(회차 폴더 통째로 포함)를 지우고 같은 커밋에 「캡처 정리」라고 적는다. Git 기록에 남으니 따로 보관하지 않는다. 제미나이 원본 코드(`*.js`)처럼 그림이 아닌 근거 파일은 `docs/gemini/`로 옮긴다. 새 캡처는 꼭 필요한 것만, 1장 300KB 이하(필요하면 deviceScaleFactor 1)로 남긴다.
- **배포 규칙**: 브랜치에서 작업하고, 테스트가 전부 통과·검증되기 전에는 main에 push하지 않는다(main push = 운영 배포). 운영 전에 확인할 것은 `staging` 브랜치에 올리면 테스트 서버(워커·D1 `neon-pcbang-staging`, workers.dev 주소, 운영 데이터와 분리)에 배포된다(`.github/workflows/deploy-staging.yml`). 테스트 서버는 마지막으로 올린 브랜치 하나만 보여 주니 동시에 올리지 않는다. `artifacts/game-progress.md`를 최신 상태로 유지한다.

- **타이쿤 게임 화면은 Three.js 코지 파스텔 로우폴리 3D 아이소메트릭 디오라마다** (`public/tycoon-renderer.js`). 2D 픽셀 렌더러와 그 에셋, 숨겨져 있던 옛 카페 UI(걷기 월드·좌석 맵·매점·배달·채팅·날씨)와 픽셀 파이프라인 문서·스크립트는 제거됐다. 남은 옛 카페 코드는 매장 입구 왼쪽 오락기 코너(렌더러 `ARCADE_PICK`) → 「사장님 휴식 오락기」 시트(`tycoon-v2.js` `ARCADE_GAMES`)가 `window.cafeOpenGame(id)`로 여는 미니게임 셸(`public/app.js` 지연 로더, `cafe-lucian.js` 게임 옵션 UI, `lucian-motion.js` 창 열기, 각 미니게임 모듈)뿐이다. 옛 손님용 PC 바탕화면·게임 런처·바탕화면 설정·책상 꾸미기·집중 모드·매점 대화상자와 `wallpaper.js`는 삭제됐다.
  - 렌더러는 `state`를 읽기만 한다. 경제·매점·직원·옷장·미션·업적·존 해금 로직(`tycoon-engine.mjs` 등)과 저장 스키마는 렌더러 작업에서 건드리지 않는다.
  - 성능 규칙: 픽셀 비율 ≤ 1.5, 지오메트리·머티리얼은 `shared()` 한 곳에서 생성·재사용, 반복 오브젝트는 부품별 `InstancedMesh`(`Batch`), 프레임 루프 안 `new THREE.*` 금지, `dispose()`로 해제. `tests/tycoon-renderer-3d.test.mjs`가 이 규칙을 지킨다.
  - 글자(간판·해금 안내·말풍선·이름표·플로팅 숫자)는 캔버스가 아니라 `.tv3-*` HTML 배지(`public/tycoon-v2.css`).
  - 렌더러가 새 THREE 클래스를 쓰면 `scripts/three-vendor-entry.mjs`에 추가하고 `node scripts/build-three-vendor.mjs`로 `public/vendor/three/three.min.js`를 다시 만든다.
  - 로컬 화면 확인: `node scripts/dev/static-preview.mjs "$(pwd)" 8791` (초대 게이트·D1 없이 타이쿤 화면 실행, `/world.js`·`/api/*`는 404). 디버그 핸들 `window.tycoonV2`(`getState`, `camera`, `layerStats`, `hitTest`, `project`).
- **카드뉴스(인스타·트위터 캐러셀)는 `docs/cardnews/` 틀로 만든다.** 공통 CSS·정렬 검수·PNG 뽑기·게임 그림 뽑기 스크립트와 규칙은 `docs/cardnews/README.md`, 예시는 `docs/cardnews/2026-xmas/`.
- 타이쿤 v3 시스템(경제·손익·업적·소음·거시 경영·픽셀 아이콘)의 설계와 실측 수치는 `docs/tycoon-v3-design.md`.
- 타이쿤 v4 시스템(손님별 게임·손님층·시간대·상권·주간 유행·전용석·경쟁 PC방·운영 방식 특성·느긋 모드·만족도 원인)의 설계와 수치는 `docs/tycoon-v4-market.md`. 만족도를 바꿀 때는 `c.sat`을 직접 고치지 말고 `bumpSat(state, c, key, delta)`를 쓴다(원인이 화면에 표시된다).
- **롤백**: 유저 한 명은 관리자 화면 「세이브 되돌리기」(세이브 이력 7일), 그 밖은 `docs/rollback-runbook.md`(D1 Time Travel). 되돌린 저장은 `updated_at`을 지금으로 올려야 유저 기기가 다시 덮어쓰지 않는다.
- 공동개발 일반 규칙(좌석·인테리어 단일 원본, 미니게임 규칙 등)은 README 「공동개발자 필독 지침」을 따른다.
- 커밋 전: `node --test tests/*.test.mjs`.
