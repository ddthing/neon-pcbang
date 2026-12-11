# 게임 플레이 트레일러 (유튜브·스팀 규격, 16:9 · 70초)

노션 작업 보드 「[PC방] 게임 플레이 트레일러 — 유튜브·스팀용」(2026-12-11) 결과물을 다시 만드는 스크립트다. 영상 파일은 저장소에 올리지 않는다 (`work/`는 `.gitignore`).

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

- `preview`는 장면마다 몇 장만 저장한다(`previewAt`). 전체 렌더는 프레임 약 2,100장, 4코어에서 1시간 남짓.
- `qa.sh`는 3초 간격 프레임을 `qa_1.jpg`…로 모으고 ffprobe로 규격을 찍는다. 납품 전 사람 눈으로 2회 확인.

## 장면 (scenes.cjs)

| 장면 | 길이 | 상태 | 자막 |
|---|---|---|---|
| s1 빈 가게 (조명 켜짐) | 3.4초 | 1일차 오픈 준비 | 텅 빈 PC방에 불을 켜면, |
| s2 같은 각도, 손님 가득 | 5.4초 | 스타터 구역 피크 | 동네가 모여들어요 |
| s3 영업 (사장님 서빙·청소) | 7.4초 | 다 큰 가게 18:30 | 손님에게 음식을 빠르게, 자리는 깨끗하게 |
| s4 구역 해금 → 2층 → 3층 | 9.4초 | 구역 2개 가게 | 층을 올리고, 구역을 넓혀요 |
| s5 알바 3종 따라가기 | 9.4초 | 다 큰 가게 | 알바를 고용하면 손이 덜 가요 |
| s6 랜덤 코디 → 가구 놓기 | 9.4초 | 다 큰 가게 | 옷을 갈아입히고, 가게를 꾸며요 |
| s7 크리스마스 장식 → 제야의 종 → 3층 아레나 대회 | 10.4초 | 겨울·대회 날 | 계절마다 이벤트, 나만의 팀으로 아레나까지 |
| s8 줌아웃 전경 | 10.4초 | 다 큰 가게 | 골목 가게에서, 전국구까지 |
| s9 엔딩 로고 | 8.0초 | 밤 전경 | 12월 13일 정식 오픈 · motoongpc.com |
