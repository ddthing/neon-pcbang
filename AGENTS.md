# Agent notes

- **타이쿤 게임 화면은 Three.js 코지 파스텔 로우폴리 3D 아이소메트릭 디오라마다** (`public/tycoon-renderer.js`). 2D 픽셀 렌더러와 그 에셋(pixelfx 이펙트·캐릭터 시트·존 플레이트·소품 아틀라스)은 제거됐다. `docs/pixel-perfect-renewal-plan.md`, `docs/tycoon-art-upgrade-handoff.md`는 이전 2D 방향의 기록일 뿐 더 이상 진행 중인 작업이 아니다.
  - 렌더러는 `state`를 읽기만 한다. 경제·매점·직원·옷장·미션·업적·존 해금 로직(`tycoon-engine.mjs` 등)과 저장 스키마는 렌더러 작업에서 건드리지 않는다.
  - 성능 규칙: 픽셀 비율 ≤ 1.5, 지오메트리·머티리얼은 `shared()` 한 곳에서 생성·재사용, 반복 오브젝트는 부품별 `InstancedMesh`(`Batch`), 프레임 루프 안 `new THREE.*` 금지, `dispose()`로 해제. `tests/tycoon-renderer-3d.test.mjs`가 이 규칙을 지킨다.
  - 글자(간판·해금 안내·말풍선·이름표·플로팅 숫자)는 캔버스가 아니라 `.tv3-*` HTML 배지(`public/tycoon-v2.css`).
  - 렌더러가 새 THREE 클래스를 쓰면 `scripts/three-vendor-entry.mjs`에 추가하고 `node scripts/build-three-vendor.mjs`로 `public/vendor/three/three.min.js`를 다시 만든다.
  - 로컬 화면 확인: `node scripts/dev/static-preview.mjs "$(pwd)" 8791` (초대 게이트·D1 없이 타이쿤 화면 실행, `/world.js`·`/api/*`는 404). 디버그 핸들 `window.tycoonV2`(`getState`, `camera`, `layerStats`, `hitTest`, `project`).
- 타이쿤 v3 시스템(경제·손익·업적·소음·거시 경영·픽셀 아이콘)의 설계와 실측 수치는 `docs/tycoon-v3-design.md`.
- 공동개발 일반 규칙(좌석·인테리어 단일 원본, 미니게임 규칙 등)은 README 「공동개발자 필독 지침」을 따른다.
- 커밋 전: `node --test tests/*.test.mjs`.
