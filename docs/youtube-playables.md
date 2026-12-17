# 유튜브 플레이어블 버전

유튜브 플레이어블(https://developers.google.com/youtube/gaming/playables) 에 올릴 묶음을 만든다. 웹사이트는 그대로이고, 묶음을 만들 때만 복사본을 고친다.

## 만들기

```
node scripts/build-playables.mjs
```

결과는 `dist/playables/`(풀어 둔 것)와 `dist/pcbang-playables.zip`(개발자 포털에 올리는 파일, 시작 파일 `index.html`). 유튜브 규칙(파일 이름, 크기, 개수, 바깥 주소, 절대 경로)을 어기면 실패한다.

## 무엇이 다른가

- `public/playables.js`가 게임보다 먼저 돈다. 웹사이트(`app/cafe.html`)는 이 파일을 읽지 않는다.
  - 저장: 게임은 그대로 localStorage에 쓰고, 이 파일이 그것을 메모리로 받아 `ytgame.game.saveData`로 옮긴다. `loadData`를 받은 뒤에만 게임 코드를 불러오고 저장한다.
  - 일시정지와 재개는 `onPause`, `onResume`만 따른다. 게임이 듣는 visibilitychange는 이 신호로 바꿔 보낸다. 멈춘 동안 그리기와 소리를 멈춘다.
  - 소리는 유튜브 음소거(`isAudioEnabled`, `onAudioEnabledChange`)를 따른다. 게임 안 배경음, 효과음 따로 끄기는 그대로.
  - 바깥 요청(fetch, sendBeacon, XHR, 새 창, 링크)을 모두 막는다.
  - 로딩 화면이 보이면 `firstFrameReady`, 만질 수 있게 되면 `gameReady`.
- `tycoon-v2.js`의 `PLAYABLES`: 서버 저장, 기기 연결, 순위, 의견 보내기, 버전 확인, 점검 확인, 홍보 영상을 끈다. 게시판 탭은 업적으로 연다.
- 보상형 광고는 `ytgame.ads.requestRewardedAd`(보상 종류마다 고정 id `pcbang-보상이름`). 끝까지 봐야 보상을 준다.
- 약관 동의 화면과 약관 링크, 구글 글꼴 주소는 뺀다. 본문 글꼴 Noto Sans KR은 묶음 안에 넣었다(`playables/fonts`, SIL OFL 1.1). 미니게임 제목 글꼴(뚝딱감자)은 바깥 주소라 빼고 기본 글꼴로 보인다.

## 영어판 (12-16)

- 언어는 \`ytgame.system.getLanguage()\`로 고른다. 한국어(ko)면 한국어판, 그 밖은 영어판. 유튜브 밖에서 확인할 때는 주소 끝에 \`?lang=en\`.
- 묶음을 만들 때 \`scripts/playables-i18n.mjs\`가 JS 복사본을 \`en/\`에 두고, \`i18n/ko-strings-en.csv\`(뮤즈 번역)로 문구를 바꾼다. 게임 코드(public/)는 그대로다.
- 데이터로 쓰이는 글자(칭호 id, 비교, includes 조회)는 코드에서 한국어 그대로 두고, 화면에 보일 때만 \`en/i18n-dom.js\` 표로 바꾼다. cafe.html 글자도 이 표로 바꾼다.
- 영어판에서만 고치는 곳(\`EN_PATCHES\`): 조사를 붙이지 않음, 효과음 고르는 글자, 이름 금칙어에 영어 욕설 추가.
- 사용자 결정: 사이다는 Lemon-lime Soda, 초성 검색 안내는 영어판에서 뺀다(검색은 이름 일부로).
- 새 문구가 생기면: \`node scripts/i18n-extract.mjs\`로 표를 다시 뽑고, 새 줄의 영어를 \`ko-strings-en.csv\`에 더한다. 영어가 없는 줄은 한국어로 보인다.

## 아직 남은 것

- 영어판 화면 검수: 단위와 날짜 조각, 문장을 이어 붙이는 자리, \`{0}\`에 들어가는 값의 어순(뮤즈 판단 필요 항목 3, 4, 7).
- 개발자 포털은 초대제라 관심 등록 양식을 사용자가 직접 낸다.
- 마비옛체를 묶음에 넣어 다시 배포해도 되는지 사용자 확인.
- 연령 등급(IARC) 설문은 포털에서.
