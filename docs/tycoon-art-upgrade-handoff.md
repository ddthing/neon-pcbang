# 타이쿤 아트 업그레이드 인수인계 (Notion 7번 「Agent Sprite Forge + pixelfx 하이퀄리티 업그레이드」)

작성 2026-11-30 · 브랜치 `feat/pixelfx-tycoon-effects` · PR [#9](https://github.com/ddthing/neon-pcbang/pull/9)

다음 에이전트는 이 문서부터 읽고 시작한다. 원 지시서는 Notion 「16×16 무료 픽셀 에셋 & 가이드」 7번 섹션(7-A ~ 7-G)이다. 이 문서는 그 지시서를 실제 코드에 적용하면서 정해진 결정과 사용자 취향을 담고 있으며, 둘이 충돌하면 **이 문서가 우선**한다(사용자가 직접 확인한 결정이다).

---

## 1. 현재 상태 한눈에

| 단계 | 상태 | 결과물 |
|---|---|---|
| 1단계 이펙트 (pixelfx) | 완료 | `public/assets/fx/pfx/` 7장, `public/tycoon-fx.js` |
| 2단계 캐릭터 | **일부** — 사장님 + 직원 4종 완료, **손님 NPC 10명 남음** | `public/assets/chars/{boss,bear,calico,squirrel,dog}/`, `public/tycoon-chars.js` |
| 3단계 존 배경 | 5개 존 완료(solo·couple·guild·island·vip), **스타터 홀(starter) 없음** | `public/assets/zones/<id>/plate.png`, `public/tycoon-zones.js` |
| 게임 화면 육안 확인 | **아직 안 함** | 모든 미리보기는 책상을 사각형으로 흉내 낸 합성 이미지 |
| PR | CI(`npm run build` + `node --test tests/*.test.mjs`) 통과, **미머지** | |

테스트: `node --test tests/*.test.mjs` → 92개 통과 (`tycoon-fx`, `tycoon-chars`, `tycoon-zones` 테스트가 이번 작업분).

---

## 2. 다음에 해야 할 일 (우선순위 순)

### ① 게임 화면 확인 (머지 전 필수)
작업 환경에서 실제 게임을 띄워 보지 못했다. README 「로컬에서 실행하기」대로(`npm ci` → `npm run build` → D1 마이그레이션 → `npm start`) `http://127.0.0.1:8787`에 접속해(베타 초대 코드 게이트 통과 필요) 아래를 직접 본다. 0011 마이그레이션(`drizzle/0011_tycoon_v2_reset.sql`)이 README 목록에 빠져 있으니 함께 실행할 것.
- 청소·서빙·수리·수다·선물·존 해금·주문(매점 김)·PC 고장(!) 때 이펙트가 **한 번씩** 터지고, 카메라를 팬·줌해도 제자리에 붙어 있는지.
- 사장님(고양이)이 4방향으로 걷고, 직접 서빙/청소 후 도착하면 `serve_clean`, 수다·선물 후 `happy_chat`이 1초 나오는지. 옷장에서 꾸미면 커스텀 아바타로 바뀌고 "🐱 고양이 사장님으로 되돌리기"가 되는지.
- 직원 4종(곰돌이·알바냥·다람쥐·강아지)을 고용해 걷는 모습. 다람쥐·강아지는 64×48 칸이라 발 위치가 다른 캐릭터와 같은 줄에 서는지.
- 존 해금 시 0.6초 동안 바닥이 아래에서 올라오는지, 책상·모니터가 플레이트 위에 제자리로 그려지는지(특히 guild 원형 테이블, island 마주보는 쌍).
- 밤/노을 틴트가 플레이트 위에도 자연스러운지.

### ② 손님 NPC 10명 시트 (2단계 나머지)
- 대상: `tycoon-engine.mjs`의 `TOWN_CHARACTERS` 10명(민지·루비·코코·모찌·밤비·지훈·유진·시우·태양·예린). 지금은 아바타 코드로 `drawChibiEntity`가 코드 드로잉한다.
- **손님은 대부분 앉아 있다.** 좌석 방향은 `up`(등을 보이고 모니터를 봄)이 가장 많고 `down`·`left`·`right`도 있다. 그래서 손님마다 최소 **정면·옆·뒤 + 뒤돌아 앉은 모습(sit_up)** 이 필요하다. 사장님용 `sit_play`(정면 상체)만으로는 부족하다. 앉은 시트 행 이름 규칙을 `sit_<dir>`로 새로 정하고 렌더러의 손님 그리기(`customers` 루프)에 시트 분기를 추가하면 된다(직원 분기 `staffSheets`와 같은 방식).
- 손님은 사장님 옷장(종족 11종)과 겹치는 종족이 많다. 사장님(턱시도 고양이)·알바냥(삼색 고양이)과 **겹치지 않는 무늬/종족**으로 요청할 것.

### ③ 스타터 홀 플레이트
`starter` 존(168×204, 처음부터 열려 있음)은 아직 코드 바닥이다. 같은 방식으로 Gemini 그림 → `scripts/zones/build_starter_plate.py` → `createZonePlates([...])` 목록에 추가. 처음부터 해금돼 있으므로 해금 연출은 안 나온다(정상).

### ④ Notion 7-E 검수 18항목 중 남은 위반
- **카메라 줌이 정수가 아님**(`tycoon-renderer.js` `camera.zoom` 1.4·1.65 등). "확대는 2·3·4 정수배" 규칙 위반. 플레이트·시트가 비정수 배율에서 픽셀이 고르지 않게 보일 수 있다.
- **렌더러 코드 드로잉 색이 16색 밖**(잔디·외부 정원·말풍선·존 잠금 상태 등 `r(ctx, …)` 하드코딩 색). 플레이트가 덮지 않는 곳에 남아 있다.
- 손님 NPC 실루엣 구분(12번 항목)은 ② 이후.
- 첫 로드 용량: 이펙트 약 67KB + 캐릭터 약 50KB + 플레이트 약 38KB. 2MB 기준 한참 아래.

### ⑤ (선택) 직원 동작 포즈
직원은 걷기·대기만 있다. 사용자에게 "청소하는 곰(걸레)", "렌치 드는 다람쥐" 같은 포즈를 받으면 `art/<이름>/final/serve_clean.png`로 넣고 빌드하면 시트 행이 생긴다. 렌더러에서 직원이 일하는 순간에 그 행을 재생하는 분기는 아직 없다.

### ⑥ 라이선스 기록
- pixelfx(MIT) 크레딧: ⚙️ 설정 → 정보, 데스크톱 화면 하단, README, 각 `public/assets/fx/pfx/*/CREDITS.txt`. 지우지 말 것.
- 캐릭터·존 그림은 사용자가 **Gemini 앱**(API 아님)으로 생성했다. 노션 7-D-4대로 생성 이미지 제공자 약관 확인 결과를 README 에셋 라이선스 절에 적어야 하는데 **아직 안 적었다**. 사용자에게 확인받고 적을 것.

---

## 3. 작업 방식 — 사용자와 합의된 흐름

1. **이미지 생성은 사용자가 Gemini 앱에서 직접 한다**(API 비용 0). 에이전트는 요청 문구를 써 주고, 받은 PNG를 픽셀화·정리·게임 연결한다.
2. Gemini 요청 공통 규칙: **마젠타(#FF00FF) 단색 배경**, 같은 대화창에서 "같은 크기·위치·화풍"으로 이어 그리기, 새 캐릭터는 사장님 정면 원본을 첨부해 키를 맞춤.
3. 캐릭터 1명당 보통 3장: 정면 / 옆+뒤(한 장에 둘이어도 됨) / 크게 걷는 옆모습(보폭). 소품을 손에 들면 지워지므로 몸에 붙는 소품(가방, 클립보드, 앞치마)을 권한다.
4. 존은 사용자가 그림을 주면 **구성·소품은 그림을 따르고, 배치는 엔진 좌석에 맞춰 다시 짠다**(좌석·충돌 좌표는 절대 안 바꿈).
5. 한 단계 끝날 때마다 미리보기 PNG/GIF를 보여주고, 브랜치에 커밋·푸시(PR #9에 쌓임).

### 사용자가 지적해서 고친 것 → 앞으로 처음부터 지킬 것
- **좌우 대칭**: 정면 얼굴만이 아니라 머리 윤곽(귀·무늬)과 **몸통 중심선이 머리 중심선과 일치**해야 한다(다람쥐 몸통이 3px 쏠려 지적받음). 정면은 왼쪽 절반을 그려 거울 복사하는 방식이 안전하다.
- **팔 개수**: 소품을 앞으로 들게 할 때 옆구리 팔을 지우고 어깨에서 이어지게 그린다(강아지 팔 4개 지적).
- **소품 위치 일관성**: 보폭 그림과 서 있는 옆모습에서 가방·클립보드 위치가 다르면 걸을 때 튄다. 한쪽 기준으로 옮겨 붙인다(`walk_right_stride.png`를 수정).
- **걷기 프레임**: 몸이 1px 뜰 때 몸과 다리 사이 투명 줄이 생기면 안 된다(빌더가 골반 줄을 메움). 발 들기는 1px.
- **같은 옷은 같은 그림**: 분홍 앞치마 직원(곰·알바냥)은 `scripts/chars/apron_templates.py`의 공용 앞치마를 쓴다. 옆모습 목끈·허리끈도 있어야 한다.
- **눈/이목구비**: 40px 키에서는 원본 눈이 뭉개지므로 2×2 점 눈 등으로 직접 찍는다. 얼룩 많은 캐릭터는 눈 주변을 크림색으로 비운다.
- **배경 디테일**: 절반 해상도(노션 원안)는 "너무 단순"하다는 피드백 → **1배 해상도(1 px = 월드 1 px)** 로, 소품은 Gemini 원본에서 1배로 오려 쓴다.

---

## 4. 파일 지도

| 경로 | 역할 |
|---|---|
| `public/tycoon-fx.js` | 이펙트 레이어. `FX_TRIGGERS`(사건 태그→시트), 30fps(1000/30ms 정확값), reduced-motion 시 절반 프레임 1회 |
| `public/tycoon-chars.js` | 캐릭터 시트 로더/그리기. 셀·발 기준은 각 시트의 `animation.json`(`cell`, `foot`), 12fps 정확값 |
| `public/tycoon-zones.js` | 존 플레이트 로더/그리기, 해금 0.6초 상승 연출(정수 픽셀, 사각 클립) |
| `public/tycoon-renderer.js` | `fxLayer`, `bossSheet`, `staffSheets`, `zonePlates` 연결 지점. `spawnFx`, `queueBossPose`, `preloadFx` 공개 |
| `public/tycoon-engine.mjs` | 이벤트에 `fx` 태그(clean/coin/heart/unlock/steam/alert), `bossSkin`, `DEFAULT_AVATAR`, `STOVE_POINT` 추가 |
| `public/tycoon-v2.js` | `flushEvents`에서 `ev.fx` → `renderer.spawnFx`, 옷장 ↔ `bossSkin`, 사장님 포즈 큐, 크레딧 |
| `art/palette/palette.json` | 공용 16색(노션 7-D). 모든 배경·이펙트·UI는 이 안에서만 |
| `art/<캐릭터>/final/*.png` | 정리된 포즈(빌드 입력, git 추적) |
| `art/zones/<id>/paint1x.png` | 존 그림을 1배·16색으로 줄인 것(빌드 입력, git 추적). Gemini 원본 `src.png`는 용량 때문에 로컬에만 |
| `scripts/build-pixelfx-effects.mjs` | `node scripts/build-pixelfx-effects.mjs <pixelfx 경로>` (pixelfx는 `git clone https://github.com/patch-gg/pixelfx`) |
| `scripts/chars/` | `pixelize_grid.py`(그림→32/64×48 칸), `touchup.py`(수작업 픽셀 편집), `apron_templates.py`, `build_char_sheet.py <이름>`, `README.md` |
| `scripts/zones/` | `pixelize_plate.py`, `plate_lib.py`(Plate·Painting·wall_band·nine_slice·rail·rug·plant…), `build_<id>_plate.py`, `README.md` |
| `tests/tycoon-{fx,chars,zones}.test.mjs` | 트리거 1회·타이밍·정수 좌표·팔레트·알파·용량·크레딧·시트/플레이트 규격 |

### 규격 요약
- 캐릭터: 셀 **32×48**(꼬리·귀가 넓으면 **64×48**), 발 = 셀 가운데·y=47, 키 40px(31~42px 허용), 알파 0/255, 외곽선 `#5C4742`, 12fps. 시트 행: `idle_{down,up,right,left}`(4f) · `walk_*`(6f) · 포즈(2f 숨쉬기). 왼쪽은 오른쪽 좌우반전.
- 이펙트: 30fps, 알파 0/255, 16색, 월드 좌표로 스폰.
- 플레이트: 존 rect와 같은 크기(scale 1), 16색, 좌석 좌표는 `ZONES`가 주인.

---

## 5. 자주 쓰는 명령

```bash
# 테스트 (CI와 같음)
node --test tests/*.test.mjs

# 캐릭터: 그림 → 칸 픽셀화 (사장님 기준 격자 / 크기가 다른 그림은 --fit)
python3 scripts/chars/pixelize_grid.py art/<이름>/front-src.png out.png --palette <cat|bear|calico|squirrel|dog> \
  --fit x0,y0,x1,y1 [--width 64 --anchor-x <두 발 사이 x>] [--drop 소품색,...] [--patch 21]
# 정리된 포즈를 art/<이름>/final/ 에 두고
python3 scripts/chars/build_char_sheet.py <이름>

# 존: Gemini 원본을 art/zones/<id>/src.png 로 두고
python3 scripts/zones/build_<id>_plate.py      # paint1x.png 자동 생성 → plate.png
```

미리보기는 시트/플레이트 PNG를 확대해 책상 사각형과 캐릭터를 얹어 합성해서 사용자에게 보여 왔다(게임 화면이 아니다).

---

## 6. 알아둘 함정

- Gemini 그림 좌표는 원본 픽셀(가로 2752) 기준이다. 대화창에 보이는 축소본 좌표로 상자를 잡으면 어긋난다(1.068배 차이).
- Gemini가 이전 그림의 소품(곰돌이 청소기)을 다음 캐릭터 그림에 섞어 그린 적이 있다. 색으로 `--drop` 하고 확인.
- 진한 무늬(삼색 얼룩·다람쥐 줄무늬)는 외곽선 색과 거의 같다 → `--patch N`(두꺼운 어두운 영역만 무늬 색).
- 존 그림의 칸막이·벽·러그 위치는 좌석과 거의 항상 안 맞는다. 그대로 쓰지 말 것.
- 그림이 작게 그려진 존(guild)은 1배로 줄여도 벽이 뭉개진다 → 벽은 `p.wall()` 등으로 직접 그리고 소품만 오린다.
- `git push`는 Claude GitHub 앱 권한이 있어야 된다(사용자가 연결해 둠). 원격 클론 후 푸시할 때 `git -c push.negotiate=true push`.
- PR 생성/수정은 GraphQL이 막혀 있어 `gh api repos/ddthing/neon-pcbang/pulls…` REST를 쓴다.

---

## 7. Gemini 앱 이미지 요청 문구 (사용자가 복사해 쓰는 것)

공통으로 붙이는 규칙:
```
스타일 규칙: 귀여운 2등신 치비 픽셀아트, 파스텔 톤, 외곽선은 따뜻한 갈색(#5C4742).
순수 흰색·순수 검정·형광색 금지. 그림자·글자·워터마크 없음. 배경은 무늬 없는 단색 마젠타(#FF00FF).
```

손님 NPC (새 대화창마다 사장님 정면 원본을 첨부):
```
첨부한 캐릭터와 정확히 같은 키·비율·화풍·크기·위치로, [통통한 토끼 여학생, 분홍 후드티] 를 그려줘. 정면 전신 1명. [공통 규칙]
```
→ 같은 대화창에서 이어서:
```
방금 그 캐릭터를 똑같은 크기·화풍으로 오른쪽 옆모습과 뒷모습을 한 장에 나란히 그려줘. [공통 규칙]
```
```
방금 그 캐릭터가 의자에 앉아 등을 보이며 책상 위 컴퓨터를 하는 뒷모습. 의자·책상·컴퓨터는 그리지 말고 앉은 자세의 캐릭터만. [공통 규칙]
```
```
방금 그 캐릭터가 오른쪽을 보고 한 발을 크게 내딛어 걷는 옆모습. [공통 규칙]
```
손에 드는 소품은 픽셀화할 때 지워지므로 가방·모자·안경처럼 몸에 붙는 소품으로 개성을 준다. 사장님(턱시도 고양이)·알바냥(삼색 고양이)·곰·다람쥐·강아지와 겹치지 않는 종족/색을 고른다.

스타터 홀 바닥:
```
스타듀밸리 느낌의 3/4 탑다운 픽셀아트 실내 바닥. 마젠타(#FF00FF) 배경 가운데에 가로:세로 5:6 직사각형 방 바닥 하나만.
책상·의자·컴퓨터·사람·글자 없이, 가운데는 단순하게 비우고 장식은 가장자리와 러그로만.
파스텔 톤(크림 베이지 바닥, 라이트 우드, 라벤더·베이비핑크·민트 포인트), 외곽선은 따뜻한 갈색, 순백·순흑·형광색 금지.
```

받은 그림은 `art/<캐릭터 이름>/`(예: `art/rabbit/front-src.png`, `sideback-src.png`, `sit-src.png`, `stride-src.png`) 또는 `art/zones/starter/src.png`에 넣어 두면 에이전트가 이어서 처리한다.
