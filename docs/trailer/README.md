# 게임 플레이 트레일러 (유튜브·스팀 규격, 16:9 · 30초)

노션 작업 보드 「[PC방] 게임 플레이 트레일러 — 유튜브용 (16:9, 30초)」 결과물을 다시 만드는 스크립트다. v1(70초, 커밋 3ef1ec1)은 캐릭터·카메라가 빠르고 UI가 다 켜져 정신없다는 평가로 2026-12-11 30초판으로 다시 만들었다. 영상 파일은 저장소에 올리지 않는다 (`work/`는 `.gitignore`).

## 어떻게 찍나

- 실제 게임을 로컬 정적 미리보기(`scripts/dev/static-preview.mjs`)로 띄우고, Playwright 가짜 시계(`page.clock`)로 1/30초씩 돌리며 1920×1080 프레임을 저장한다. 다시 그린 화면은 없다.
- 가게 상태는 게임 엔진 함수로 만든다(`states.mjs`: `createCleanState`·`unlockZone`·`hireOrUpgradeStaff`·`spawnCustomerAt`·`stepSimulation` 등). 저장 키에 넣어 게임이 그대로 불러온다.
- 카메라를 움직이려고 캡처할 때만 `tycoon-v2.js` 응답을 가로채 `window.tycoonV2.R`(렌더러)·`showBell`을 노출한다. 저장소의 게임 코드는 바꾸지 않는다.
- 게임 CSS 애니메이션은 프레임마다 Web Animations API로 가짜 시계에 맞춘다(안 맞추면 헤드리스에서 멈춘다).
- 자막·엔딩 로고는 게임 페이지 위 HTML 한 겹(`render.cjs`, `scenes.cjs` 엔딩 `overlay`). 자막은 마비옛체(훅·엔딩 문장) + Pretendard Bold(기능 문장), 등장 back.out(1.7)·0.12초 시차, 퇴장 power3.inOut.
- 소리: 게임 자체 합성 배경음(`tycoon-audio.mjs` 「낮」 곡 + 겨울 음색)과 효과음(자막 등장 `tap`, 엔딩 `level`)을 OfflineAudioContext로 48kHz 스테레오 렌더 → −18 LUFS. 외부 음원 없음(라이선스 = 게임 자체 제작).
- 장면 사이 0.4초 크로스페이드(power3.inOut 곡선, ffmpeg xfade custom).

## 순서

```bash
node scripts/dev/static-preview.mjs "$(pwd)" 8791
```
```bash
mkdir -p docs/trailer/work && cd docs/trailer/work && npm pack pretendard@1.3.9 && tar xzf pretendard-1.3.9.tgz && cp package/dist/web/static/woff2/Pretendard-Bold.woff2 package/dist/web/static/woff2/Pretendard-Black.woff2 .
```
```bash
node ../states.mjs states.json
```
```bash
node ../render.cjs s7_events preview
```
```bash
../runall.sh
```
```bash
node ../audio.cjs day winter && ffmpeg -y -i bgm_raw.wav -af loudnorm=I=-18:TP=-1.5:LRA=11 -ar 48000 -ac 2 bgm.wav
```
```bash
node ../assemble.cjs trailer.mp4 && ../qa.sh trailer.mp4
```

- `preview`는 장면마다 몇 장만 저장한다(`previewAt`). 전체 렌더는 프레임 약 960장, 4코어에서 30분 안팎.
- `qa.sh`는 3초 간격 프레임을 `qa_1.jpg`…로 모으고 ffprobe로 규격을 찍는다. 납품 전 사람 눈으로 2회 확인.

## 장면 (scenes.cjs) — 30초판

속도 규칙: 게임 속도 1배, 카메라 천천히, 한 번에 움직이는 건 하나만(캐릭터가 움직이면 카메라 고정). 장면 사이 0.4초 겹침 포함 합계 30.0초.

| 시간 | 장면 | 상태 | 카메라 | UI | 자막 |
|---|---|---|---|---|---|
| 0~7초 | s1 빈 가게 불 켜짐 → s2 같은 각도 손님 가득 | 1일차 준비 / 스타터 구역 피크 | 고정 | 끄기 | 텅 빈 PC방에 불을 켜면, / 동네가 모여들어요 |
| 7~13초 | s3 영업 (사장님 서빙) | 다 큰 가게 18:30 | 고정 | 켜기(말풍선·이름표 끄기) | 손님에게 음식을 빠르게, 자리는 깨끗하게 |
| 13~19초 | s5 알바 셋 한 화면 | 1단계 알바(`staff1`) | 고정 | 켜기(말풍선·이름표 끄기) | 알바를 고용하면 손이 덜 가요 |
| 19~25초 | s8 전경 | 다 큰 가게 | 천천히 줌아웃 | 끄기 | 골목 가게에서, 전국구까지 |
| 25~30초 | s9 엔딩 로고 | 같은 전경, 어둡게 | 고정 | 끄기 | 12월 13일 정식 오픈 · motoongpc.com |
