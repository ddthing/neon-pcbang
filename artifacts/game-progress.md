# 길모퉁이 PC방 타이쿤 · 3D 로우폴리 패스 — 진행 기록 / 인계 문서

> 다음 작업자(Gemini 포함)는 이 파일을 처음부터 읽고 「남은 일」 순서대로 이어서 하세요.
> 브랜치: `wip/lowpoly-ui-pass` (main 에 push 하면 `.github/workflows/deploy.yml` 이 운영 배포하므로, 남은 일을 끝내고 테스트가 전부 통과한 뒤에 main 으로 병합하세요).

## 의도 / 제약 (Notion 스펙 「로우폴리 3D 전면 개편 & 폴더 정리 가이드」)
- 렌더러만 Three.js 코지 파스텔 로우폴리 3D 아이소메트릭 디오라마로 교체. 100% 코드 지오메트리(외부 glb·이미지 텍스처·생성 API 없음).
- 게임 로직·경제(임대료·전기세·PC 유지비·알바 일급·-500G 폐업·유예 3일)·미션·매점·직원·옷장·업적·존 해금·미니게임·서버/API/저장 스키마는 불변.
- 모바일 60fps: pixelRatio ≤ 1.5, 지오메트리·머티리얼 재사용, InstancedMesh, 프레임 루프 안 `new THREE.*` 금지, dispose.
- 사용자 요구(2026-12-02): threejs-game-skills(threejs-game-director 등) 규칙 적용, 옛 픽셀 그래픽 완전 정리, UI/UX 도 로우폴리 톤으로 통일, 엄격한 자기 검증.
- 디자인 토큰: 크림 #F7EFE5 · 웜우드 #E6CCB2/#C89F7B · 라벤더 #C8B6E2 · 베이비핑크 #F4C2D7 · 민트 #B8E0D2 · 아이보리 벽 #FFF8F0 · 잉크 #4A3A48(순흑 금지).

## 커밋 이력
- `e07682d` 1차: 참조 없는 옛 아바타 PNG·의자 스프라이트 삭제
- `a067a9c` 2차: 2D 캔버스 렌더러 → Three.js 3D 렌더러, 2D 전용 모듈·에셋 삭제
- 이 브랜치의 WIP 커밋: 아래 「완료」 전부 (UI 작업은 중간 상태)

## 완료
### 3D 그래픽 (lead · `public/tycoon-renderer.js`)
- 스킬 적용: threejs-game-director, threejs-aaa-graphics-builder (`visual-scorecard.md`, `authoring-recipes.md`, `technical-art.md`)
- 매장 밖 "길모퉁이"(보도·차도·횡단보도·가로수·가로등·벤치·우체통·낮은 파스텔 이웃 건물), 2층에선 지면이 1층 높이 아래
- 미해금 구역 = 공사 디오라마(천 덮인 책상·사다리·받침대·페인트 통·포장 박스·테이프·펜스·입간판)
- 벽 트림(웨인스코팅·체어레일·크라운·줄눈), 액자·벽시계·선반
- 치비: 신발·손·칼라·입, 사장님(토끼) 앞치마·1.15배, 서빙 고양이 앞치마, 접지 그림자(`shade` 재질)
- 월드 안 업무 신호: 고장 PC 연기·스파크, 더러운 자리 얼룩·컵·과자 봉지·부스러기
- NeutralToneMapping(노출 1.05) + 필 라이트, PCFShadowMap(+radius; r187 에서 PCFSoft 제거됨)
- `export createChibiPreview(canvas)` / `lookForStaff(type)` — HUD·옷장·온보딩·직원 카드용 3D 치비 초상화(공용 오프스크린 WebGL 1개, 2D 캔버스로 복사)
- QA 계측: `window.__THREE_GAME_DIAGNOSTICS__.sampleCanvas()` (threejs-qa-release 인스펙터와 같은 지표)
- 계측(1280×800 활성 플레이): colorEntropy 4.32 · dominant 0.268 · edgeDensity 0.046 · contrast 69 · calls 45 · tris 126.6k · geometries 11 · textures 3

### 레거시 정리 (cleanup 개발자)
- 옛 카페 UI(걷기 월드·좌석 맵·매점·배달·채팅·날씨·부트)는 `tycoon-v2-mode` 로 항상 숨겨져 있었음을 확인 → 관련 JS 14·CSS 8·픽셀 에셋 78·스크립트 4·옛 문서 12·테스트 1 삭제(총 103), `public/app.js` 를 미니게임 셸로 축소
- 미니게임 체인 유지·검증: 설정 → 「사장님 휴식 오락기」 `#pc-desktop` → 런처 → 11종 미니게임(브라우저에서 전부 열림 확인)

### UI/UX (designer · 중간에 멈춤)
- 스킬: threejs-game-ui-designer
- `public/ui-icons.mjs` 신규: 로우폴리 벡터 아이콘 세트(옛 아이콘 id 전부, API `iconSVG/iconEl/setIconLabel/hydrateIcons/hasIcon` 유지). `public/pixel-icons.mjs` 는 `export * from "./ui-icons.mjs"` 호환 심
- `public/tycoon-v2.css` 전면 재작성(둥근·면 분할 패널, 파스텔 토큰), `app/cafe.html` 타이쿤 마크업 갱신
- `public/tycoon-v2.js`: HUD 초상화·온보딩 미리보기를 `createChibiPreview` 로 교체 (직원 카드·옷장은 작업 도중 중단)

## 남은 일 (이 순서로)
1. **UI 마무리** (threejs-game-ui-designer 규칙)
   - `public/tycoon-v2.js`: 직원 카드 초상화(`lookForStaff`)와 옷장 미리보기를 `createChibiPreview` 로 마저 연결, 미리보기 dispose 누수 확인
   - 남은 픽셀 흔적 3곳 제거: `Select-String public/tycoon-v2.css,public/tycoon-v2.js,public/ui-icons.mjs,app/cafe.html -Pattern 'pixelated|crisp-edges|crispEdges|Galmuri|steps\('`
   - `DESIGN_SYSTEM.md` 를 새 로우폴리 UI 시스템(폰트·토큰·패널·아이콘·배지)으로 재작성 (아직 옛 픽셀 문서)
   - 데스크톱 1280×800 / 모바일 390×844 에서 HUD·독·6개 시트·설정·온보딩·장부·요리 오버레이 텍스트 넘침·겹침·44px 터치 영역 확인
2. **실패 중인 테스트 4개**를 새 디자인 계약으로 갱신(로직 테스트는 약화 금지):
   `tests/tycoon-phase-b.test.mjs`(HUD/폰트·크레딧), `tests/tycoon-pixel-polish.test.mjs`(2. CSS z-index·스크롤바, 3C 키오스크 코인), `tests/tycoon-v3-phase3.test.mjs`(`ICONS_12` 등 옛 픽셀 아이콘 export 의존 → ui-icons 기준으로)
3. **픽셀 아바타 모듈 제거**: `public/avatar-sprites.js` 는 이제 데이터(`AVATAR_WARDROBE`, `normalizeAvatarCode`, `encodeAvatarCode`)만 필요. 데이터를 `public/tycoon-wardrobe.mjs` 로 옮기고 import 를 바꾼 뒤 `avatar-sprites.js`, `assets/chars/species-base-11x4.png`, `assets/chars/clerk.png` 삭제(미니게임 셸이 clerk 를 쓰는지 먼저 grep). `isSpeciesSheetReady` 사용처 정리. 렌더러의 `drawBossPortrait` 주석도 갱신.
4. **독립 리뷰**: 새 세션/에이전트에게 스크린샷·코드·스코어카드를 주고 결함만 찾게 한 뒤 수정 (스킬 규칙: 1회, 재귀 리뷰 금지)
5. **검증 후 main 병합**: `npm run build`, `node --test tests/*.test.mjs` 전부 통과, `node scripts/dev/static-preview.mjs "$PWD" 8791` 로 데스크톱·모바일 캡처, `sampleCanvas()` 모바일 재계측, 콘솔 에러는 오프라인 `/api/*` 404 뿐인지 확인 → main 병합(=배포)

## 알려진 이슈 (이번 작업 전부터 있던 것)
- 미니게임 셸의 `#snacks` 계열 대화상자는 비어 있고, `pc-break` 버튼·데스크샵 구매는 동작하지 않음(`corner-shop.js`·`window.cafeWorld`·`cafeSpendPoints` 가 원래부터 로드되지 않음)
- `/renewal-slice` 픽셀 프로토타입 페이지는 `worker/index.ts:12` 가 서빙 → 삭제 여부는 사용자 결정 필요
- `public/pc-wallpaper-cozy.png`(2.8MB) 등 미니게임 셸이 쓰는 픽셀 이미지는 남아 있음(셸 리디자인 시 함께 교체)
- 로컬에선 초대 게이트(D1·관리자 비밀번호) 때문에 실서버 대신 정적 미리보기로만 검증함
