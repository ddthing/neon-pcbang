# 존 바닥 플레이트 (Notion 7번 3단계 · Gemini 앱 경로)

존 해금 후 바닥·벽·칸막이·러그·화분을 그리는 한 장짜리 플레이트입니다. 좌석·책상·충돌 좌표의 주인은 `tycoon-engine.mjs`의 `ZONES`이고, 플레이트는 그 좌표에 맞춰 그립니다(그림이 어긋나면 그림을 고침).

1. Gemini에서 마젠타 배경 가운데에 존 비율의 방 바닥을 그립니다(가구·사람·글자 없이).
2. `python3 scripts/zones/pixelize_plate.py art/zones/<존>/src.png art/zones/<존>/raw.png --width <존 폭/2>` — 16색 팔레트로 줄여 구성 확인용으로 씁니다.
3. `scripts/zones/build_<존>_plate.py`(공통 부품은 `plate_lib.py`)가 그림을 1배(1 px = 월드 1 px)로 줄인 뒤 화분·러그·깃발·벽(창문·환풍기·깃발 줄) 같은 소품을 원본에서 오려(`Painting.sprite`, 벽은 `wall_band`로 줄 높이만 줄임, 늘려야 하는 러그는 `nine_slice`) 엔진 좌석 위치에 칸막이를 두고, 그림의 구성(벽·창문·마루·러그·화분)을 16색으로 다시 찍어 `public/assets/zones/<존>/plate.png`(존과 같은 1배 해상도 — 캐릭터와 같은 픽셀 크기)와 `plate.json`을 만듭니다.
4. `public/tycoon-renderer.js`의 `createZonePlates([...])` 목록에 존 id를 추가합니다.

해금하면 0.6초 동안 플레이트가 아래에서 올라오고(`public/tycoon-zones.js`), 별 쏟아짐 이펙트(1단계)가 함께 터집니다. 밤·낮·계절은 기존 반투명 틴트만 얹습니다.
