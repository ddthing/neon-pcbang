# 길모퉁이 PC방 타이쿤 · 3D 로우폴리 패스 — 진행 기록 / 인계 문서

> 브랜치: `wip/lowpoly-ui-pass` (main 에 push 하면 `.github/workflows/deploy.yml` 이 운영 배포하므로, 사용자 시각 확인 후 main 병합).

## 의도 / 제약
- 렌더러는 **NDS Soft Low-Poly Plushie (`STYLE_GUIDE.md` §1~§5)** 스타일 Three.js 아이소메트릭 3D 디오라마(100% 코드 지오메트리 + 절차적 256×256 2D 얼굴 `CanvasTexture`, 외부 glb·이미지 에셋·생성 API 없음), UI는 **모던 미니멀 플로팅 HUD (`STYLE_GUIDE.md` §6)** (풀스크린 3D 뷰포트, 반투명 플로팅 필 독, 뉴트럴 95% + 차콜 `#23211f` 단일 강조, 11~13px 정돈된 `Noto Sans KR` 타이포).
- `AGENTS.md`·`GEMINI.md` 최상단에 3D 그래픽 및 UI 작업 시 루트 `STYLE_GUIDE.md` 필수 준수 지침 반영.
- 게임 로직·경제(임대료·전기세·PC 유지비·알바 일급·-500G 폐업·유예 3일)·미션·매점·직원·옷장·업적·존 해금·미니게임·서버/API/저장 스키마는 불변.
- 모바일 60fps: `MAX_PIXEL_RATIO = 1.5`, 지오메트리·머티리얼·텍스처 `shared()` 1회 생성·재사용, `InstancedMesh`(`Batch`), 프레임 루프 내 `new THREE.*` 금지, `dispose()` 완전 해제.
- 적용 스킬: `threejs-game-director`, `threejs-aaa-graphics-builder` (`visual-scorecard.md`), `threejs-game-ui-designer`.

## 완료
### 1. 3D 그래픽 전면 개편 — NDS Soft Low-Poly Plushie (`public/tycoon-renderer.js`, `scripts/three-vendor-entry.mjs`)
- **전용 매트 셰이더 (`createNdsMatteMaterial`)**: `THREE.ShaderMaterial` 기반 Half-Lambert wrap shading + 수직 AO + 미세 패브릭 림라이트 + 파스텔 음영(검정 혼합 금지) + 인스턴싱 비균등 스케일 법선 보정. `MeshStandardMaterial`·`MeshPhongMaterial`·`flatShading: true`·실시간 하드 섀도우(`castShadow`) 제거.
- **1.5~2등신 SD 봉제인형 캐릭터**: `createSquircleHeadGeometry(10)`(만두형 머리, `+Z` 정면 UV) + `createPlushBodyGeometry(10)`(배형 몸통) + 짧은 콩알 팔다리 + 부드러운 봉제 귀(`earCat`, `pill`, `ball`) + 옷장 소품(안경·선글라스·목도리·리본·배낭·요정 날개·앞쪽 아치형 화관).
- **256×256 2D 얼굴 텍스처 (`createCuteFaceTexture`)**: 3D 눈/입 모델링 제거, `y = 124/256` 중심 배치로 정면 초상화와 42° 아이소메트릭 시점 모두에서 눈·하이라이트·볼터치·`:3` 입이 선명하게 표시.
- **부드러운 원형 접지 그림자 디스크**: 128×128 방사형 그라데이션 `CanvasTexture`를 캐릭터·책상·의자·카운터·냉장고·진열대·가로수·가로등·입구 아치 기둥 발밑에 배치.
- **환경·성능 최적화**: 바닥 타일을 2-삼각형 `plane` 인스턴스로 교체해 삼각형 수 56% 이상 절감(126.6k → ~54.6k), 입구 아치를 원통 기둥+크림 캡으로 정리, 가로등·우체통을 둥근 봉제 톤으로 개편, Three.js 벤더 번들(`public/vendor/three/three.min.js`) 재빌드.

### 2. 픽셀 아바타 모듈 제거 · 모던 미니멀 플로팅 HUD 개편 (`STYLE_GUIDE.md` §6) · 테스트서버 리셋
- `public/tycoon-wardrobe.mjs` 신설(`AVATAR_WARDROBE`, `normalizeAvatarCode`, `encodeAvatarCode`, `BUILTIN_AVATAR_CODES`) → `public/avatar-sprites.js`, `public/assets/chars/species-base-11x4.png`, `public/assets/chars/clerk.png` 삭제.
- `public/tycoon-v2.css`: `STYLE_GUIDE.md` §6 토큰(`--bg-canvas: #f5f3ef`, `--ink-primary: #23211f`, `--hud-surface: rgba(255,253,249,0.78)`, `--hud-border`, `--hud-shadow`)으로 전면 재작성. 반투명 플로팅 필 HUD·중앙 플로팅 필 독·뉴트럴 95% + 차콜 `#23211f` 단일 강조·11~13px `Noto Sans KR` 타이포·미니멀 `.tv3-*` 배지 적용, `:where(#tycoon-v2-root) button` 특이도로 다크 CTA 버튼 흰 글자 대비 보정, 모바일 `#tv2-settings-btn` `44×44px` 터치 영역 확보.
- `public/tycoon-renderer.js`: 낮 배경 캔버스 컬러를 `#F5F3EF`(`--bg-canvas`)에 통일.
- `public/tycoon-v2.js`: HUD·직원 카드(`lookForStaff`)·대화창·옷장·온보딩 초상화 모두 `createChibiPreview` 연결, `closeSheet`/`renderSheet`에서 `idleChibi?.stop()` 정리, `pagehide`에서 `cancelAnimationFrame` 및 듀얼 WebGL 공유 리소스 참조 카운트 해제, 기본 토끼 사장님 라벨 통일.
- **테스트서버 플레이 기록 전면 리셋 & 비저장 모드**: `public/tycoon-v2.js`에 `TEST_SERVER_NO_SAVE = true` 플래그 추가(로드 시 모든 로컬/세션 키 삭제, 로컬/클라우드 저장 및 불러오기 중단 — 정식 배포 시 `false`로 전환). D1 플레이 기록 테이블(`cafe_tycoon_saves`, `cafe_leaderboard`, `cafe_orders`, `cafe_visitors`, `cafe_loyalty`, `cafe_chat_messages`, `cafe_chat_rate_limits`, `cafe_pvp_matches`)을 초기화하는 `drizzle/0012_test_server_play_reset.sql` 추가 및 로컬 `.wrangler/state` 삭제.
- `app/cafe.html`: 남은 `galmuri.css` 링크·`crispEdges`·옛 픽셀 메타 문구 정리(`Select-String` 잔여 흔적 0건).
- `DESIGN_SYSTEM.md` & `README.md`: 루트 `STYLE_GUIDE.md` 기준(NDS Soft Low-Poly Plushie 3D + 모던 미니멀 플로팅 HUD)으로 갱신.
- `tests/smoke-live-game.mjs`: `ui-icons.mjs`, `tycoon-wardrobe.mjs` 등록 및 삭제된 아바타 파일 제거.

### 3. 테스트 · 독립 리뷰 · 실화면 검증
- 계약 테스트 갱신(`tycoon-renderer-3d.test.mjs`, `tycoon-phase-b.test.mjs`, `tycoon-pixel-polish.test.mjs`, `tycoon-v3-phase3.test.mjs`, `minigames-renewal.test.mjs`, `upgrade-v2.test.mjs`): 로직 테스트 약화 없이 **145 / 145 전원 통과**.
- 독립 리뷰 1회 수행 및 지적된 6건 전원 수정(3D 배지 HUD/뷰포트 안전 영역 숨김 + 첫 프레임 `(0,0)` 노출 버그 수정, 우측 마커 잘림 방지, 접지 그림자·입구 아치·얼굴 높이·화관 위치·바닥 경량화·rAF 정리).
- 브라우저 실화면 검증(`http://127.0.0.1:8791/?qa=1`, 콘솔/페이지 에러 0건, 비-API 네트워크 에러 0건):
  - **데스크톱 1280×800**: `colorEntropyBits 4.20` · `dominantColorShare 0.183` · `edgeDensity 0.0269` · `luminance p5 164 / p95 215 (contrast 51)` · `calls 38` · `triangles 54,618` · `geometries 13` · `textures 4` · `shadowCasters 0`
  - **모바일 390×844**: `colorEntropyBits 4.29` · `dominantColorShare 0.140` · `edgeDensity 0.0439` · `luminance p5 134 / p95 184 (contrast 50)` · `calls 34` · `triangles 54,142` · `geometries 15` · `textures 3` · `shadowCasters 0`
  - (파스텔 매트 셰이더에서 순흑 그림자를 금지하므로 명도 대비 50~51은 의도된 하이키 파스텔 톤)
- `npm run build` (vinext 5단계 프로덕션 빌드) 정상 통과.

## 남은 일
- 사용자 최종 화면 확인 후 `wip/lowpoly-ui-pass` 커밋 및 `main` 병합(= 운영 배포).

## 알려진 이슈 (이번 작업 전부터 있던 것)
- 미니게임 셸의 `#snacks` 계열 대화상자는 비어 있고, `pc-break` 버튼·데스크샵 구매는 동작하지 않음(`corner-shop.js`·`window.cafeWorld`·`cafeSpendPoints` 가 원래부터 로드되지 않음)
- `/renewal-slice` 픽셀 프로토타입 페이지는 `worker/index.ts:12` 가 서빙 → 삭제 여부는 사용자 결정 필요
- `public/pc-wallpaper-cozy.png`(2.8MB) 등 미니게임 셸이 쓰는 픽셀 이미지는 남아 있음(셸 리디자인 시 함께 교체)
- 로컬에선 초대 게이트(D1·관리자 비밀번호) 때문에 실서버 대신 정적 미리보기로만 검증함
