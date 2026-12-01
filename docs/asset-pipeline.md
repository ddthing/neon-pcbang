# AI 스프라이트 파이프라인 (Gemini → 픽셀 정규화 → 게임)

## 구성

| 파일 | 역할 |
| --- | --- |
| `scripts/assets-manifest.json` | 마스터 스타일 프롬프트, 카테고리별 스타일, 에셋 목록 `{ id, category, targetWidth, targetHeight, anchor, promptDetail, replaces }` |
| `scripts/gen-assets.mjs` | Gemini 이미지 생성 → 후처리 → `public/assets/sprites/{id}.png` + `index.json` |
| `scripts/lib/sprite-pipeline.mjs` | 크로마키(테두리 flood fill), 격자 추정(fast-pixelizer `snap` + 자체 엣지 추정, 재구성 오차로 검증), 트림, 정수 배치 |
| `scripts/lib/png.mjs` | 의존성 없는 PNG 디코드/인코드 |
| `scripts/dev/sprites-preview.html` | 검수 페이지 (배포 안 됨) — `npm run preview:sprites` → http://127.0.0.1:8791/dev/sprites |
| `public/sprite-store.mjs` | 하이브리드 로더. `index.json`에 있는 id만 기존 아틀라스 대신 그림(발 위치 기준, 1× 정수), 없으면 기존 렌더러 |
| `public/tycoon-lighting.mjs` | 시간대 앰비언트(multiply) + 계단식 'lighter' 글로우 + 먼지/네온 입자 |

원본 이미지는 `art/sprites/raw/`에 둡니다(gitignore).

## 기본 경로: 직접 뽑아 온 이미지 정규화 (무료, API 없음)

| 파일 | 역할 |
| --- | --- |
| `scripts/norm-sprites.mjs` | `art/sprites/raw/{id}.png` → 배경 투명화 → 격자 정규화 → 트림·하단 중앙 정렬 → `public/assets/sprites/{id}.png` + `index.json` |
| `docs/sprite-requests.md` | 뽑아 올 파일명·목표 크기·비율·복사용 프롬프트 (manifest에서 자동 생성) |

```
npm run norm:sprites                       # raw 에 있는 것 전부 (다시 돌려도 같은 결과)
npm run norm:sprites -- --only=kiosk       # 지정한 것만
npm run norm:sprites -- --input=D:/내그림   # 다른 폴더에서 {id}.png 가져와 처리
npm run norm:sprites -- --prompts-out=docs/sprite-requests.md   # 요청 목록 다시 만들기
```

- 배경: 단색(마젠타 권장) / 채팅 도구가 그려 넣는 회색·흰색 가짜 체커보드 / 이미 투명 — 셋 다 자동 판별.
- 모서리 워터마크(제미나이 반짝이 등)처럼 본체에서 떨어진 작은 점은 제거.
- 이미 1× 도트(목표 크기 근처)면 그대로 씀. 크게 그린 가짜 픽셀아트는 격자를 찾아 1×로 줄임.
- `public/assets/sprites/`에 원본을 잘못 넣어도 목표 크기가 아니면 `art/sprites/raw/`로 옮겨 처리.
- PNG만 (8·16비트, 비인터레이스). JPG/WebP는 PNG로 저장해서 넣기.
- 목표 크기 = 지금 게임이 그리는 크기: 캐릭터 16×24, 교체 소품은 아틀라스 칸 크기(테스트가 어긋남을 잡음).

## 선택 경로: Gemini API 자동 생성 (유료 등급 필요)

`.env`(커밋 안 됨)에 `GEMINI_API_KEY=...` 한 줄. 선택: `GEMINI_IMAGE_MODEL`, `GEMINI_API_BASE`. 무료 등급 프로젝트는 HTTP 403("결제 필요")으로 막힙니다.

```
npm run gen:assets -- --dry-run --only=kiosk     # 프롬프트·비율만 확인, 호출 없음
npm run gen:assets -- --only=kiosk,guest_rabbit  # 지정 에셋 생성
npm run gen:assets                               # 아직 없는 것만 전부
npm run gen:assets -- --only=kiosk --force       # 덮어쓰기
npm run gen:assets -- --reprocess --only=kiosk   # 원본으로 후처리만 다시
npm run gen:assets -- --list-models              # 사용 가능한 이미지 모델
```

기타 옵션: `--model=`, `--no-ref`(스타일 레퍼런스 이미지 미첨부), `--concurrency=1..4`.

## 주의

- 배경은 마젠타 `#FF00FF` (초록은 식물·민트 가구, 흰색은 하이라이트와 충돌).
- 캐릭터는 지금 정면 1포즈만 생성 → 검수 페이지 전용. 게임 연결은 걷기 시트가 생긴 뒤.
- `replaces`가 있는 가구는 스프라이트가 생기면 즉시 게임에서 교체됨. 결과가 마음에 안 들면 png와 `index.json` 항목을 지우면 기존 그림으로 돌아감.
- 격자가 목표의 70% 미만이면 `undersized` 경고 → 다시 생성 권장.
