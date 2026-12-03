# 길모퉁이PC방

동네 PC방을 키워 가는 코지 경영 게임입니다. 게임 화면은 Three.js 로우폴리 3D 디오라마이고, 매장 입구 옆 오락기 코너(휴식 오락기)에서 11종의 미니게임과 대전을 즐길 수 있습니다.

- **타이쿤 3D 화면:** [public/tycoon-renderer.js](public/tycoon-renderer.js)가 그리고, 경제·매점·직원·미션 로직은 [public/tycoon-engine.mjs](public/tycoon-engine.mjs) 등 `tycoon-*.mjs` 모듈이 맡습니다. 화면 진입점은 [public/tycoon-v2.js](public/tycoon-v2.js)입니다.
- **사장님 휴식 오락기 (길모퉁이 OS 2.0 & 미니게임 11종):** 매장 입구 왼쪽 오락기 코너를 누르면 「사장님 휴식 오락기」 시트가 열리고, 게임을 고르면 [public/app.js](public/app.js)가 해당 미니게임 다이얼로그를 불러옵니다(게임 중에는 매장 시간이 멈춤). 실시간 오목·알까기(`모퉁이 대국장`), 테트리스(`모퉁이 블록 드롭`), **코지 솔리테어**, **뜨개 실풀기(Knit Unravel)**, 붕어빵 포차, 매점 러시, 산성비, 지뢰찾기, 벽돌깨기 DX, 2048, 스도쿠(고정/입력 구분·Undo 지원)와 실시간 TOP 5 랭킹([lib/cafe-arcade.mjs](lib/cafe-arcade.mjs))을 제공합니다.

---

## 공동개발자 필독 지침 (아키텍처·디자인·동기화 규칙)

새로운 가구를 추가하거나 인테리어·미니게임·UI를 수정할 때는 **반드시 아래 항목별 지침**을 지켜 주세요.

### ① 단일 배치 원본(Single Source of Truth) 및 좌석도 동기화 규칙
> **원칙:** 타이쿤 매장의 존·좌석·가구 배치 원본은 [public/tycoon-engine.mjs](public/tycoon-engine.mjs)(`ZONES`, `FURNITURE_CATALOG` 등)입니다. 렌더러는 `state`를 읽기만 하며, 좌표값을 HTML이나 여러 JS 파일에 중복 하드코딩하지 마세요.

| 대상 | 원본 파일 | 연동 소비처 (수정 시 반드시 함께 확인) |
| --- | --- | --- |
| 타이쿤 존·좌석·가구·길찾기 | [public/tycoon-engine.mjs](public/tycoon-engine.mjs), [public/tycoon-pathfind.mjs](public/tycoon-pathfind.mjs) | [public/tycoon-renderer.js](public/tycoon-renderer.js) (3D 렌더링), [public/tycoon-v2.js](public/tycoon-v2.js) (HUD·시트) |
| 서버 좌석 예약·월드 충돌 (API 전용) | [public/cafe-map.mjs](public/cafe-map.mjs)·[lib/cafe-world.mjs](lib/cafe-world.mjs) (운영 시 `/world.js`로 서빙) | `lib/cafe-*.mjs` 서버 API |

- 사용 중인 서버 좌석 키(`hall:0..21`, `solo:0..3`, `duo:0..3`, `team:0..4`, `squad:0..5`)는 D1 예약과 주문에 연결됩니다.

---

### ② 타이쿤 3D 렌더러 (코지 파스텔 로우폴리)

타이쿤 게임 화면은 `public/tycoon-renderer.js`가 Three.js로 그리는 아이소메트릭 3D 디오라마입니다. 모델·텍스처 파일 없이 전부 코드로 만든 로우폴리 지오메트리이고, 반복 오브젝트는 부품별 `InstancedMesh`로 묶습니다. 글자(간판·해금 안내·말풍선·이름표·플로팅 숫자)는 3D 좌표에 붙인 HTML 배지(`.tv3-*`, `public/tycoon-v2.css`)입니다. 게임 로직(`tycoon-engine.mjs` 등)은 렌더러와 분리돼 있으며 렌더러는 `state`를 읽기만 합니다.

Three.js는 `public/`에서 번들러 없이 쓰도록 필요한 클래스만 트리셰이킹한 사본(`public/vendor/three/three.min.js`)을 둡니다. `three` 버전을 올리거나 렌더러가 새 클래스를 쓰면 `scripts/three-vendor-entry.mjs`에 추가하고 `node scripts/build-three-vendor.mjs`로 다시 만드세요. 이전 2D 픽셀 렌더러·걷는 매장 시절의 문서와 스프라이트 빌드 스크립트는 삭제했으며 git 기록에만 남아 있습니다.

### 에셋 라이선스

- Office Interior Pack by Maru, Bedroom Stuff by Kakapo Pixels, Pixel Top-down Cozy House Tileset by reodesuxz, Character Creator by 5yvalia
- 100 Free Pixel Art Foods! by alexkovacsart는 미니게임(붕어빵 포차·매점 러시) 아이콘에 사용합니다. [원본 에셋](https://alexkovacsart.itch.io/free-pixel-art-foods) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- 폰트: 본문 Noto Sans KR — Google Fonts, SIL OFL 1.1 · 포인트 마비옛체(`MabinogiClassic`) — NEXON Korea, `public/fonts/MabinogiClassicR.woff2` 자체 호스팅 + CDN 폴백 (`STYLE_GUIDE.md` 고정 타이포그래피 시스템)
- 3D 렌더링: [three.js](https://threejs.org/) (MIT). 라이선스 사본은 `public/vendor/three/LICENSE`.

---

### ③ 캐릭터 옷장 데이터 & 3D 봉제인형 치비 지침
- **옷장 데이터 단일 원본 ([public/tycoon-wardrobe.mjs](public/tycoon-wardrobe.mjs)):**
  - `public/tycoon-renderer.js`가 NDS Soft Low-Poly Plushie 스타일(1.5~2등신 SD 만두형 머리 + 배형 몸통 + 256×256 2D 얼굴 텍스처 + 전용 매트 셰이더)로 3D 캐릭터와 초상화(`createChibiPreview`)를 그립니다.
  - **11종 종족(`skins`):** `0: 사람` ~ `10: 돌고래` (종별 귀·꼬리·얼굴 텍스처·파스텔 팔레트).
  - **6자리 16진 코드(`AVATAR_WARDROBE`, `encodeAvatarCode`/`normalizeAvatarCode`):** 각 카테고리(`skins`, `hairs`, `hairColors`, `outfits`, `headsets`, `accessories`)는 6-니블(nibble) 규격 상 **최대 16개(0~15)** 이내로 유지해 D1 저장·테스트 호환성을 지킵니다.
- 옷장 UI는 타이쿤 `옷장` 탭([public/tycoon-v2.js](public/tycoon-v2.js))에 있습니다.

---

### ④ 미니게임·런처·대전 AI·랭킹 개발 지침
- **미니게임 열기:** 미니게임 창은 매장 오락기 코너 → 「사장님 휴식 오락기」 시트(`tycoon-v2.js` `ARCADE_GAMES`)에서 `window.cafeOpenGame(id)`로 엽니다. 새 미니게임은 `app/cafe.html`의 `<dialog id>`, `public/app.js`의 `gameLoaders`, `ARCADE_GAMES` 세 곳에 함께 추가합니다.
- **구조 분리 및 자원 정리:**
  - 순수 게임 규칙·상태 엔진은 `.mjs`(`solitaire-engine.mjs`, `knit-unravel-engine.mjs`, `pvp-ai.mjs` 등)로 분리해 브라우저 없이 Node 단위 테스트가 가능하게 작성합니다.
  - 모든 미니게임은 `dialog`가 닫히거나(`close` 이벤트) 탭이 비활성화(`document.hidden`)될 때 `requestAnimationFrame`과 `setInterval`을 즉시 정지해야 합니다.
- **스도쿠 / 솔리테어 / Knit Unravel 핵심 규칙:**
  - **스도쿠:** 고정 숫자(`[data-given]`), 사용자 입력(`[data-user]`), 중복 오류(`[data-conflict]`)가 배경·글자색·밑줄로 한눈에 구분되고 Undo(`#sudoku-undo`, `Ctrl+Z`)를 지원합니다.
  - **솔리테어 ([public/solitaire.js](public/solitaire.js)):** 기본 뽑기는 **3장 뽑기(`drawCount = 3`)**이며, `.sol-waste-fan` 컨테이너 안에서 최대 3장을 부채꼴(`--fan-i`)로 펼쳐 최상단 카드만 조작 가능하게 합니다.
  - **Knit Unravel ([public/knit-unravel-engine.mjs](public/knit-unravel-engine.mjs), [public/knit-unravel.js](public/knit-unravel.js)):**
    - 상단 니트 도안(`KNIT_PATTERNS`)의 색상별 총 스티치 수와 하단 실패 총 용량의 합은 **스테이지 생성 시 100% 일치**해야 하며, 도우미 `가위` 사용 시에도 해당 색상 스티치를 함께 정리해 클리어 불가능(데드락)을 방지합니다.
    - **엄격한 인접 해제 규칙:** `triggerNeighborsAfterPick`은 픽셀을 집었을 때 **실제로 출구(0행)까지 열릴 수 있는 이웃(`isSingleReachable(..., { ignoreIce: true })`)만** `?` 미스터리/얼음(`ice = 1`)을 해제합니다. 옆 칸을 집었더라도 아직 앞줄에 막힌 칸의 잠금은 풀리지 않습니다.
    - **트레이 DOM 분리 (연속 터치 보장):** 실이 풀리는 60fps 루프에서는 `drawLoom()`과 `renderDockAndHud()`만 갱신하며 `#knit-tray` 버튼 DOM을 재생성하는 `renderTray()`는 셀 선택·Undo·부스터 등 상태 변화 시에만 호출해 실이 풀리는 중에도 다른 가능한 실을 막힘없이 누를 수 있어야 합니다.
    - **모바일 뷰포트 상단 고정:** `@media (max-width: 680px)`에서 `#knit` 다이얼로그는 `margin: max(6px, env(safe-area-inset-top)) auto auto;`로 상단 클리핑 없이 전체 UI가 노출되어야 합니다.
- **대전 AI ([public/pvp-ai.mjs](public/pvp-ai.mjs), [public/pvp.js](public/pvp.js)):**
  - `#pvp-ai-level`로 난이도(`hard`: 고수 AI, `medium`: 보통 AI, `easy`: 쉬움 AI, 기본값 `hard`)를 선택합니다.
  - **오목 AI (`chooseOmokAiMove`):** 연속/띄엄 5·열린4(`011110`)·끊긴4(`10111` 등)·열린3(`010110`) 패턴 평가 + 쌍삼/사삼 포크 가산점 + `hard` 2수 앞(2-ply) 상대 최선 응수 감점을 적용합니다.
  - **알까기 AI (`chooseAlkkagiAiShot`):** `lib/cafe-pvp.mjs`의 `simulateAlkkagiShot`으로 전 살아있는 말·타겟·각도(`[-0.08, 0, 0.08]`)·파워(`2.4/3.1/3.8`)를 선계산해 자살 샷을 피하고 상대 말 장외를 극대화합니다.
- **랭킹 연동:** 새 게임을 추가할 때는 [lib/cafe-arcade.mjs](lib/cafe-arcade.mjs)의 `validGames`에 게임 ID를 등록하고 `mountLeaderboardBox()`를 연결합니다.

---

### ⑤ 모바일·터치 UX 지침
- **터치 영역 및 비겹침 ([public/game-shell.css](public/game-shell.css), [public/pc.css](public/pc.css)):**
  - 모바일 터치 버튼은 최소 `44px` 이상 확보하고, `touch-action: manipulation` / `none`을 적용해 더블탭 확대를 막습니다.
  - 모든 미니게임 `dialog`는 모바일 가로 폭(`390px`)에서 가로 스크롤(`scrollWidth > innerWidth`)이 발생하지 않아야 합니다.

---

### ⑥ 테스트·시각 검수·배포 체크리스트
코드 수정 후 커밋·푸시 전에 반드시 아래를 순서대로 확인하세요:
1. **단위 테스트 전체 통과:**
   ```sh
   node --test tests/*.test.mjs
   ```
2. **라이브 스모크 대상 등록:** `public/`에 새 JS/CSS/MJS 파일을 추가했다면 [tests/smoke-live-game.mjs](tests/smoke-live-game.mjs) 검증 목록에 파일명을 추가합니다.
3. **브라우저 실화면 검수:** 데스크톱 FHD(`1920×1080`)와 모바일(`390×844`)에서 콘솔/런타임 에러 `0`건, 타이쿤 3D 화면, 미니게임 플레이 정상 여부를 스크린샷으로 직접 확인합니다.
4. **배포 확인:** `main` 브랜치 푸시 후 `.github/workflows/deploy.yml` (`Deploy Gilmotungi PC Bang`) 성공과 `https://motoongpc.com` 응답(`HTTP 200` 및 해시 일치)을 확인합니다.

---

## GitHub에서 배포하기

GitHub에 소스를 올리고 **Actions**에서 Cloudflare Workers로 배포합니다. 방문자 위치와 좌석은 D1에 저장되므로, 정적 파일만 제공하는 GitHub Pages로는 멀티플레이·좌석 예약 기능을 사용할 수 없어요.

1. Cloudflare에서 빈 D1 데이터베이스를 만들고 이름과 ID를 복사하세요. Workers의 `workers.dev` 하위 도메인이 없다면 설정하세요.
2. 프로젝트 파일을 GitHub 저장소에 올리세요. 숨김 폴더 `.github`와 `.openai`도 포함하세요.
3. 저장소의 **Settings → Secrets and variables → Actions**에서 다음 값을 등록하세요.

   | 위치 | 이름 | 값 |
   | --- | --- | --- |
   | Secrets | `CLOUDFLARE_API_TOKEN` | 해당 계정의 **Workers Scripts: Edit**, **D1: Edit** 권한이 있는 API 토큰 |
   | Secrets | `CLOUDFLARE_ACCOUNT_ID` | Cloudflare 계정 ID |
   | Secrets | `NEON_ADMIN_PASSWORD` | 관리자 로그인 비밀번호 (16자 이상, 충분히 복잡하게 설정) |
   | Variables | `NEON_WORKER_NAME` | Worker 이름 (예: `neon-pcbang`) |
   | Variables | `NEON_D1_NAME` | 만든 D1 데이터베이스 이름 |
   | Variables | `NEON_D1_ID` | 만든 D1 데이터베이스 ID |

4. 기본 브랜치에서 **Actions → Deploy Gilmotungi PC Bang → Run workflow**를 누르세요. 워크플로가 테이블을 준비하고 배포합니다. 실행 로그 마지막에 새 주소가 표시됩니다.

이 절차로 만든 `workers.dev` 주소는 외부에 공개되며, 기본 설정은 **베타 초대제**로서 초대코드 인증 사용자만 앱에 입장할 수 있습니다. 관리자가 **정식 공개**로 전환하면 모든 사용자가 초대코드 없이 입장할 수 있습니다.

## 베타 초대제 ↔ 정식 공개 전환

- 관리자는 `/admin` 상단에서 현재 사이트 상태(베타 초대제 / 정식 공개)를 확인하고 전환할 수 있습니다.
- **베타 초대제(기본값):** 초대코드로 인증된 사용자와 관리자가 앱을 이용할 수 있습니다. 페이지뿐 아니라 API 및 정적 자원 요청도 서버에서 검사합니다.
- **정식 공개:** 신규 방문자는 초대코드 없이 바로 앱을 이용할 수 있습니다. 기존 좌석·게임·매점 기능과 방문자 브라우저 데이터는 그대로 유지합니다. 관리자 페이지는 관리자 로그인으로 계속 보호됩니다.
- 정식 공개로 전환할 때 확인 체크가 필요합니다. 공개 전환 후에도 발급한 코드와 인증 기록은 D1에 남아 있으므로 필요 시 베타 초대제로 되돌릴 수 있습니다.
- 배포마다 설정이 초기화되지 않도록 D1의 `invite_settings`에 저장합니다. 신규 설치의 기본값은 `invite`이며, `public`은 관리자 승인으로만 선택됩니다.

## 초대코드 발급·관리

- 배포 후 `/admin/login`으로 접속하여 GitHub Actions Secret `NEON_ADMIN_PASSWORD`에 설정한 비밀번호로 로그인하세요.
- `/admin`에서 메모·사용 가능 횟수·유효 기간을 지정해 초대코드를 발급하세요. 새로 발급한 코드는 **발급 목록 → 코드 보기 → 코드 복사**에서 다시 꺼낼 수 있습니다.
- 사용자는 베타 기간 `/invite`에서 최초 1회 코드를 입력합니다. 서버 인증 기록에는 만료일을 두지 않으며, 같은 브라우저로 재방문하면 인증 쿠키가 자동 연장됩니다.
- **1년 이상 방문하지 않거나 브라우저/기기에서 쿠키를 삭제하면** 재인증이 필요할 수 있으므로 새 코드 발급이 필요합니다.
- 관리자는 코드를 회수할 수 있으며, 회수하면 해당 코드로 인증한 기존 세션도 차단됩니다. 관리자 세션은 12시간 유지됩니다.
- 입장 검증에는 SHA-256 해시를 사용하고, 원문은 AES-GCM으로 암호화해 별도 테이블에 저장합니다 (`NEON_INVITE_VAULT_KEY` 분실 시 기존 원문 복구 불가).

## 로컬에서 실행하기

Node.js 24에서 다음을 실행하고 `http://127.0.0.1:8787`로 접속하세요.

```sh
npm ci
npm run build
npx wrangler d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_strange_moira_mactaggert.sql
npx wrangler d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0001_corner_snacks.sql
npx wrangler d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0002_invitation_access.sql
npx wrangler d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0003_invite_form_tokens.sql
npx wrangler d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0004_invite_code_vault.sql
npx wrangler d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0005_cafe_delivery.sql
npx wrangler d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0006_cafe_chat.sql
npx wrangler d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0007_world_zones_and_avatars.sql
npx wrangler d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0008_snack_bar_v2.sql
npx wrangler d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0009_arcade_and_pvp.sql
npx wrangler d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0010_cafe_board.sql
npm start
```

로컬 관리자 로그인에는 `NEON_ADMIN_PASSWORD`(16자 이상)가 필요하며, 새 코드를 발급하려면 로컬 전용 `NEON_INVITE_VAULT_KEY`도 Worker 실행 환경에 지정하세요.

매점 메뉴는 [snack-menu.json](public/snack-menu.json)에서 관리합니다. 새 항목은 고유한 `id`를 사용하고, 품절은 `"available": false`로 표시합니다.
