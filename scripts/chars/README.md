# 캐릭터 시트 만들기 (Notion 7번 2단계 · Gemini 앱 경로)

API 비용 없이 Gemini 앱에서 그린 그림을 게임 시트로 바꾸는 도구입니다. 원본 그림과 중간 결과는 `art/`에 두고 커밋하지 않습니다(`.gitignore`).

1. Gemini에서 마젠타(#FF00FF) 단색 배경으로 캐릭터를 그립니다. 정면 마스터 1장을 기준으로, 이후 그림은 "같은 크기·위치·화풍"으로 요청합니다.
2. `python3 scripts/chars/pixelize_grid.py <원본.png> <출력.png>` — 마스터와 같은 격자(원본 657px → 40px)로 32×48 칸에 맞춥니다. 크기가 다른 그림은 `--fit x0,y0,x1,y1`로 그 인물만 40px에 맞춥니다. 소품 색은 `--allow bread,bread-sh`, 버릴 색은 `--drop wood,kbd`.
3. 눈·입처럼 줄이면 뭉개지는 곳은 `scripts/chars/touchup.py`의 `put()`으로 직접 찍습니다.
4. `art/<이름>/final/`에 `front, side_right, back, sit_play, serve_clean, happy_chat`(.png)을 두고 `python3 scripts/chars/build_char_sheet.py <이름>` → `public/assets/chars/<이름>/<이름>.png` + `animation.json`. 포즈 파일이 없으면 idle·walk만 만듭니다.

시트 규격: 셀 32×48, 발바닥 y=47, 12fps. 행은 idle 4방향(4프레임) · walk 4방향(6프레임) · sit_play · serve_clean · happy_chat(2프레임 숨쉬기). 걷기 프레임은 정지 포즈의 발을 들어 올려 만들고, 왼쪽은 오른쪽을 좌우 반전합니다. `art/<이름>/final/walk_right_stride.png`(옆으로 크게 내딛은 그림)가 있으면 옆걸음은 내딛기 → 서기 → 서기(1px 위) 순서로 그 그림을 씁니다.

소품(청소기 등)이 붙은 그림은 `--drop sky,teal,steel,steel-sh,gray`처럼 소품 색을 빼고, 그 소품만 둘렀던 외곽선도 함께 지웁니다. 곰처럼 사장님과 다른 색의 캐릭터는 `--palette bear`처럼 팔레트를 지정합니다.

| 이름 | 캐릭터 | 게임 연결 |
|---|---|---|
| boss | 턱시도 고양이 사장님 | 사장님 (옷장 미사용 시) |
| bear | 청소 곰돌이 | 직원 `bear_cleaner` |
| squirrel | 수리 다람쥐 | 직원 `tech_squirrel` (꼬리가 커서 칸 64×48, `--width 64 --anchor-x <두 발 사이 x>`) |
| dog | 매니저 강아지 | 직원 `dog_manager` (귀가 넓어 칸 64×48, 클립보드 유지) |
| calico | 삼색 고양이 알바냥 | 직원 `cat_server` (`--palette calico --patch 25`: 진한 얼룩을 외곽선과 구분) |

`apron_templates.py`: 분홍 앞치마 직원의 뒷모습 몸통(어깨끈·허리 리본)과 옆모습 목끈·허리끈을 한 곳에서 그려, 직원끼리 앞치마가 똑같게 유지합니다.
