# 길모퉁이 PC방 — Design System (`DESIGN_SYSTEM.md`)

> 루트 `STYLE_GUIDE.md`를 따르는 **NDS Soft Low-Poly Plushie 3D + 모던 미니멀 플로팅 HUD** 규격서.
> 3D 캐릭터만 귀엽게 돋보이고 UI는 극도로 절제된 뉴트럴 95% + 단일 차콜(`#23211f`) 강조 원칙을 적용한다.

---

## 1. 컬러 팔레트

### 3D 디오라마 (NDS 파스텔 매트 · 순흑 금지)
- 배경: `#f5f3ef` (웜 오프화이트, `--bg-canvas`)
- `NDS_PALETTE` 프리셋: 솜사탕 블루(`#cdd7e2`/`#9aa8bc`), 밀크 베이지(`#e6decb`/`#bfb297`), 딸기 우유(`#ecc6cb`/`#c5959d`), 말차 민트(`#bcd6d2`/`#8eaead`), 코코아 베어(`#c4a68d`/`#967860`), 흑임자 캣(`#373a42`/`#1f2128`)

### UI/UX (`STYLE_GUIDE.md` §6 — 뉴트럴 95% + 차콜 단일 강조)
| 역할 | 토큰 / 값 | 용도 |
|---|---|---|
| Canvas BG | `--bg-canvas` / `#f5f3ef` | 풀스크린 3D 캔버스 배경 및 카드 내부 |
| Primary Ink / Active | `--ink-primary` / `#23211f` | 기본 텍스트, 활성 탭·CTA 버튼 단일 강조 배경 (`#faf8f4` 글자) |
| Muted Ink | `--ink-muted` / `#57534e` | 보조 텍스트, 비활성 독 탭, 메타 라벨 |
| Glass Surface | `--hud-surface` / `rgba(255, 253, 249, 0.78)` | 반투명 플로팅 HUD·필 독 (`backdrop-filter: blur(18px)`) |
| Hairline Border | `--hud-border` / `rgba(35, 33, 31, 0.08)` | 얇은 1px 구분선 및 카드 테두리 |
| Soft Shadow | `--hud-shadow` / `0 10px 30px rgba(35, 33, 31, 0.05)` | 얇고 부드러운 플로팅 그림자 |

---

## 2. 3D 아트 디렉션 (NDS Soft Low-Poly Plushie)

- **1.5~2등신 SD 봉제인형 비율**: `createSquircleHeadGeometry(10)`(만두형 머리) + `createPlushBodyGeometry(10)`(배형 몸통) + 짧은 콩알 팔다리를 공유하며 귀·헤어·모자·소품·컬러·얼굴 텍스처만 교체한다.
- **전용 매트 셰이더 (`createNdsMatteMaterial`)**: Half-Lambert wrap shading + 수직 AO + 미세한 패브릭 림라이트. `MeshStandardMaterial`/`MeshPhongMaterial`/`flatShading: true`/순흑 그림자 금지.
- **256×256 2D 얼굴 텍스처 (`createCuteFaceTexture`)**: 눈·코·입·볼터치·안경은 3D 도형이 아니라 256×256 `CanvasTexture`로 그려 42° 아이소메트릭 시점과 정면 초상화 모두에서 선명하게 보이도록(`y ≈ 124/256`) 배치한다.
- **부드러운 접지 그림자**: 실시간 하드 섀도우(`castShadow`) 대신 원형 그라데이션 디스크(`rgba(110, 100, 96, 0.34)` → `0`) 배치.
- **모바일 60fps 성능 규칙**: `MAX_PIXEL_RATIO = 1.5`, `shared()` 단일 생성·재사용, `InstancedMesh`(`Batch`), 프레임 루프 내 `new THREE.*` 금지, `dispose()` 완전 해제.

---

## 3. 풀블리드 3D 아이소메트릭 카메라 규격

- **풀스크린 100% 3D 뷰포트**: 3D 캔버스가 화면 100%를 채우고, 컨트롤은 상단 컴팩트 플로팅 HUD와 하단 중앙 반투명 플로팅 필 독(Floating Pill Dock) 위에만 올린다.
- **Lerp 추적 카메라**: 사장님 캐릭터(`state.boss`)를 지수 보간(`1 - exp(-8.5 * dt)`)으로 추적하고 경계 클램핑(`clampTarget`)을 유지한다.

---

## 4. 고정 타이포그래피 & 아이콘 (`STYLE_GUIDE.md` §6)

- **본문·일반 UI·수치·설명 텍스트 (`--font-body`)**: `"Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif` (`11px~13px`, `font-weight: 500~600`, 수치 `tabular-nums`, 한글 `word-break: keep-all; overflow-wrap: break-word;`).
- **포인트 폰트 (`--font-accent`)**: **`"MabinogiClassic"` (마비옛체 영구 고정)**, `font-display: swap`. 게임 타이틀, 매장 간판(`.tv3-sign` · `.tv2-ob-signboard`), 상단 HUD 매장명(`#tv2-shop-name`), 레벨/상태 배지(`.tv2-lv-badge` · `.tv2-peak` · `.tv2-tab-badge` · `.tv3-unlock`), 팝업 모달 헤더, 주요 CTA 버튼 라벨, 업적 달성 배너에 적용한다.
- **금지 사항**: 사이드바 대시보드 레이아웃, 시스템 이모지(`\p{Extended_Pictographic}`), 임의 폰트(`Galmuri`, `TtukttakGamja`) 혼용, 알록달록한 파스텔 버튼 도배, 그라데이션 배지, 진하고 뚱뚱한 카드 그림자 금지.
- **3D 화면 텍스트**: 캔버스 `fillText`를 금지하고 3D 좌표에 붙인 반투명 미니멀 HTML 필(`.tv3-overlay` / `.tv3-badge`)로 렌더링한다.

---

## 5. UI 표면 언어 & Z-Index 레이어

- **초상화 미리보기**: HUD·직원 카드·대화창·옷장·온보딩 초상화는 `createChibiPreview(canvas)`로 3D 봉제인형 치비를 그린다(WebGL 불가 시 2D 폴백 치비 자동 렌더).
- **최소 터치 영역**: 모바일 주요 버튼·독 탭·닫기·설정 버튼은 `>= 44px` 터치 영역과 `env(safe-area-inset-*)` 안전 여백을 지킨다.

| CSS 변수 | Z-Index | 레이어 | 동작 규칙 |
|---|---|---|---|
| `--z-canvas` | `0` | `#tycoon-v2-canvas` | 풀스크린 3D WebGL 캔버스 |
| — | `1` | `.tv3-overlay` | 3D 좌표 고정 미니멀 HTML 배지 (`pointer-events: none`) |
| `--z-hud` | `10` | `.tv2-topbar`, `.tv2-quests`, `.tv2-peak`, `.tv2-buildbar` | 상시 플로팅 HUD (`is-pregame` 시 숨김) |
| `--z-dock` | `20` | `.tv2-dock` | 하단 중앙 반투명 플로팅 필 독 |
| `--z-modal-backdrop` | `40` | `.tv2-backdrop` | 반투명 백드롭 · 뒤쪽 캔버스 클릭 차단 |
| `--z-modal` | `50` | `.tv2-sheet`, `.tv2-dialogue`, `.tv2-modal-wrap`, `.tv2-cook-wrap` | 시트·대화창·모달·조리 오버레이 (`ESC` 닫기) |
| `--z-toast` | `60` | `.tv2-fx-layer`, `.tv2-event` | 플로팅 토스트·돌발 이벤트 |

---

## 6. 일일 루프 3단계 & Auto-Pause 규칙

1. **오픈 준비 (`prep`)**: 하루 시작 시 시계가 `준비 중`으로 정지. 구역 확장·가구 배치·요금·알바 세팅 후 **`영업 시작`** 버튼으로 개점.
2. **실시간 영업 (`open`)**: 고정 **1배속**. 관리 시트·설정·업적·알림 모달이 열리면 **자동 일시정지(Auto-Pause)**, 닫으면 재개.
3. **마감 정산 (`closing`)**: 영업 종료 시 `오늘 영업 손익계산서` 모달 표시, 정산 확정 후 다음 날 `오픈 준비` 전환.

---

## 7. 데스크톱 · 모바일 하이브리드 조작

- **데스크톱**: `WASD`/방향키 이동, `Space`/`E` 상호작용, 좌클릭 이동·클릭, 우클릭 드래그 소폭 회전, 휠 줌.
- **모바일**: 탭 이동·상호작용, 1손가락 패닝, 2손가락 핀치 줌·소폭 회전.
