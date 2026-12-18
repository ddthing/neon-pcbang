# 게임 문구 표 (영어 번역 1단계)

`node scripts/i18n-extract.mjs`로 만든다. 게임 코드는 아직 그대로이고, 이 표는 읽기만 해서 뽑은 것이다. 문구를 고치면 다시 돌린다.

- 파일: `i18n/ko-strings.csv` (엑셀이나 구글 시트로 열기)
- 칸: 키, 한국어 원문, 화면 위치(파일:줄), 자리(함수, 속성, 부르는 곳), 변수, 분류(추정), 영어(빈칸, 번역 담당이 채움)
- 변수: `{0}`, `{1}` 자리에 숫자나 이름이 들어간다. 변수 칸에 원래 식이 있다. 번역할 때 자리표시자는 지우지 않는다.
- 분류는 파일과 자리로 짐작한 것이라 틀릴 수 있다. 「개발용」은 화면에 안 나오는 오류 메시지라 번역하지 않아도 된다.
- 「데이터 키(번역 금지)」는 `id`나 객체 키로 쓰여 저장 데이터와 이어진 문구다. 화면에 같은 글자가 나와도 키 자체는 바꾸면 안 되고, 화면용 영어 이름을 따로 붙여야 한다.
- 「미니게임」은 오락기 미니게임 파일의 문구다. 타자 게임 단어처럼 게임 규칙과 묶인 것은 번역 방법을 따로 정한다.
- 문구 안에 한글이 조금이라도 있으면 뽑았다. 렌더러 안 이름표 같은 일부는 실제로 화면에 안 나올 수 있다.

## 개수

모두 5178줄, 그중 변수가 들어간 문구 996줄.

| 분류 | 줄 |
| --- | --- |
| UI | 4218 |
| 미니게임 | 310 |
| 대사 | 233 |
| 아이템명 | 227 |
| 데이터 키(번역 금지) | 74 |
| 칭호, 업적 이름 | 47 |
| 칭호 | 47 |
| 이름 | 22 |

## 파일별 (많은 순)

| 파일 | 줄 |
| --- | --- |
| public/tycoon-v2.js | 1867 |
| public/tycoon-engine.mjs | 447 |
| public/tycoon-achievements.mjs | 318 |
| app/cafe.html | 251 |
| public/tycoon-renderer.js | 178 |
| public/tycoon-esports.mjs | 156 |
| public/tycoon-cosmetic-parts.mjs | 133 |
| public/tycoon-wardrobe.mjs | 107 |
| public/tycoon-stories.mjs | 102 |
| public/tycoon-rank-art.mjs | 98 |
| public/tycoon-events.mjs | 90 |
| public/tycoons.js | 88 |
| public/tycoon-market.mjs | 85 |
| public/tycoon-chatter.mjs | 80 |
| public/tycoon-interior.mjs | 71 |
| public/tycoon-unlock-guide.mjs | 64 |
| public/acidrain.js | 61 |
| public/pvp.js | 60 |
| public/tycoon-scenarios.mjs | 54 |
| public/tycoon-occasions.mjs | 50 |
| public/game.js | 49 |
| public/tycoon-guide.mjs | 43 |
| public/tycoon-economy.mjs | 42 |
| public/tycoon-kdays.mjs | 40 |
| public/knit-unravel.js | 36 |
| public/tycoon-newyear.mjs | 34 |
| public/tycoon-staffmgmt.mjs | 33 |
| public/tycoon-rival.mjs | 32 |
| public/tycoon-weekly.mjs | 32 |
| public/tycoon-collection-data.mjs | 31 |
| public/tycoon-quests.mjs | 30 |
| public/tycoon-feedback.mjs | 23 |
| public/tycoon-floors.mjs | 23 |
| public/tycoon-synth.mjs | 23 |
| public/tycoon-names.mjs | 22 |
| public/tycoon-ads.mjs | 21 |
| public/tycoon-search.mjs | 19 |
| public/tycoon-tax.mjs | 19 |
| public/knit-unravel-engine.mjs | 18 |
| public/solitaire.js | 17 |
| public/merge.js | 14 |
| public/sudoku.js | 14 |
| public/tycoon-audio.mjs | 14 |
| public/tycoon-rank-floor.mjs | 14 |
| public/tetris.js | 13 |
| public/tycoon-lab.mjs | 13 |
| public/tycoon-xmas.mjs | 12 |
| public/tycoon-menu.mjs | 11 |
| public/tycoon-pcdesk.mjs | 10 |
| public/cafe-lucian.js | 8 |
| public/tycoon-awards.mjs | 8 |
| public/tycoon-cosmetic-shop.mjs | 8 |
| public/tycoon-recommend.mjs | 8 |
| public/tycoon-collection.mjs | 7 |
| public/tycoon-noise.mjs | 7 |
| public/tycoon-snackbar.mjs | 7 |
| public/boot-guard.js | 6 |
| public/tycoon-holiday.mjs | 6 |
| public/tycoon-shop-rename.mjs | 6 |
| public/arcade-leaderboard.js | 5 |
| public/cafe-game-result.js | 5 |
| public/tycoon-cloud.mjs | 5 |
| public/tycoon-coop.mjs | 4 |
| public/tycoon-ko.mjs | 4 |
| public/tycoon-pricing.mjs | 4 |
| public/tycoon-scaling.mjs | 4 |
| public/omok-rules.mjs | 3 |
| public/tycoon-rival-art.mjs | 3 |
| public/tycoon-save.mjs | 3 |
| public/consent-gate.js | 2 |
| public/app.js | 1 |
| public/tycoon-branches.mjs | 1 |
| public/tycoon-promo.mjs | 1 |

## 다음 단계

1. 용어집과 영어 번역: 이 표의 영어 칸을 채운다 (번역 담당).
2. 코드에 키 넣기: 번역이 붙은 뒤, 화면 코드의 한국어를 `t("키")`로 바꾼다. 같은 파일을 다른 사람이 고치지 않는 때에 파일 단위로 한다.
