import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ui = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
const css = readFileSync(new URL("../public/tycoon-v2.css", import.meta.url), "utf8");

test("시트 작은 탭: 알약이 직전 자리에서 미끄러지고, 시트를 닫으면 기억을 지운다 (#039)", () => {
  assert.match(ui, /syncSubtabPill\(row, group\.join\(","\)\)/);
  assert.match(ui, /uxui-prompt\/#039/);
  assert.match(ui, /subtabPillPrev\?\.key === key/);
  assert.match(ui, /function closeSheet\(\) \{[\s\S]{0,80}subtabPillPrev = null/);
  assert.match(css, /\.tv2-subtab-pill \{[^}]*transition: transform 280ms/);
  assert.match(css, /html\.tv2-reduce-fx \.tv2-subtab-pill \{ transition: none; \}/);
  assert.match(css, /prefers-reduced-motion: reduce\) \{ \.tv2-subtab-pill \{ transition: none; \}/);
});

test("정산 영수증: 계산 5줄만 보이다가 눌러야 항목이 펼쳐지고, 창을 열 때마다 접힌 채 시작한다 (#200)", () => {
  assert.match(ui, /uxui-prompt\/#200/);
  // 합계는 위 「오늘의 계산」 줄(번 돈·운영비)이 맡는다
  assert.match(ui, /calcRow\("\+", "번 돈", sum\.incTotal\)/);
  assert.match(ui, /calcRow\("−", "영업 시작 때 낸 운영비", openPart\)/);
  assert.match(ui, /calcRow\("−", "매점 원가·이벤트 비용", sum\.expTotal - openPart\)/);
  assert.match(ui, /box\.append\(calc, net, receipt\)/);
  assert.match(ui, /foldInner\.append\(cols\)/);
  assert.match(ui, /fold\.inert = !ledgerReceiptOpen/);
  assert.match(ui, /aria-expanded", String\(ledgerReceiptOpen\)/);
  assert.match(ui, /ledgerOpen = true;\n\s*ledgerReceiptOpen = false;/);
  assert.match(css, /\.tv2-receipt\.is-open \.tv2-receipt-fold \{ grid-template-rows: 1fr; \}/);
  assert.match(css, /html\.tv2-reduce-fx \.tv2-receipt-fold/);
  // 숫자 세기 같은 반복·자동 연출은 넣지 않는다 (차분한 UI 원칙)
  assert.doesNotMatch(ui, /tv2-receipt[\s\S]{0,400}requestAnimationFrame/);
});

test("연결 코드 6칸: 설정·첫 화면 두 입력칸 모두, 새 글자만 한 번 올라오고 깜박임은 없다 (#026)", () => {
  assert.match(ui, /uxui-prompt\/#026/);
  assert.match(ui, /function attachCodeCells\(input\)/);
  assert.match(ui, /row\.append\(input, go\);\n\s*attachCodeCells\(input\);/);
  assert.match(ui, /attachCodeCells\(obLinkCode\)/);
  assert.match(ui, /if \(ch && i >= prev\.length\) c\.classList\.add\("is-pop"\)/);
  assert.match(css, /\.tv2-otp-cell\.is-pop \{ animation: tv2-otp-in 200ms/);
  assert.match(css, /html\.tv2-reduce-fx \.tv2-otp-cell\.is-pop \{ animation: none; \}/);
  assert.doesNotMatch(css, /tv2-otp[^{]*\{[^}]*infinite/);
});

test("업적 배지: 새로 달성한 업적만 처음 볼 때 한 번 빛나고, 저장은 건드리지 않는다 (#386)", () => {
  assert.match(ui, /uxui-prompt\/#386/);
  assert.match(ui, /achvFresh\.set\(ev\.id\.slice\(8\), null\)/);
  assert.match(ui, /if \(nowMs - shown < 650\)/);
  assert.match(css, /\.tv2-achv-card\.is-fresh::after \{[^}]*animation: tv2-achv-shine 400ms[^;]*var\(--shine-delay, 250ms\) both;/);
  assert.doesNotMatch(css, /tv2-achv-shine[^;]*infinite/);
  assert.match(css, /html\.tv2-reduce-fx \.tv2-achv-card\.is-fresh::after/);
});

test("경험치 막대: 레벨업이면 끝까지 찬 뒤 남은 만큼 다시 차고, 배지는 한 번만 튄다 (#372)", () => {
  assert.match(ui, /uxui-prompt\/#372/);
  assert.match(ui, /function syncExpBar\(\)/);
  assert.match(ui, /const leveled = expBarLevel !== null && state\.level > expBarLevel/);
  assert.match(ui, /bar\.style\.width = "100%";[\s\S]{0,200}bar\.style\.width = "0%"/);
  assert.match(css, /#tv2-level\.is-levelup \{ animation: tv2-badge-pop 0\.4s ease; display: inline-block; \}/);
  assert.match(css, /html\.tv2-reduce-fx \.tv2-exp-bar > i \{ transition: none; \}/);
});

test("선물 상자: 새해·설·기념일·국경일·사과 선물은 눌러야 열리고, 안 연 상자는 다른 축하에 덮이지 않는다 (#342)", () => {
  assert.match(ui, /uxui-prompt\/#342/);
  assert.match(ui, /function showGiftCard\(layer, el, card\)/);
  assert.equal((ui.match(/chime: "(?:fanfare|heart)", gift: true/g) || []).length, 5);
  assert.match(ui, /const giftWaiting = \(\) =>/);
  assert.match(ui, /if \(levelUpBlocked\(\) \|\| giftWaiting\(\)\) \{ pendingLevelUp/);
  assert.match(css, /\.tv2-levelup\.is-gift\.is-open \.tv2-gift-lid \{ transform:/);
  assert.match(css, /html\.tv2-reduce-fx \.tv2-levelup\.is-gift/);
});

test("순이익 막대 차트: 0선 위아래·평균 점선, 훑기·누르기·방향키로 날짜를 고른다 (#095)", () => {
  assert.match(ui, /uxui-prompt\/#095/);
  assert.match(ui, /const histBox = renderHistoryChart\(hist\)/);
  assert.match(ui, /plot\.addEventListener\("pointermove"/);
  assert.match(ui, /plot\.addEventListener\("keydown"[\s\S]{0,200}e\.stopPropagation\(\)/);
  assert.match(ui, /전날보다 \$\{signedG\(h\.net - prev\.net\)\}/);
  assert.match(css, /\.tv2-hchart-avg \{[^}]*dashed/);
  assert.doesNotMatch(css, /tv2-hchart[^{]*\{[^}]*animation/);
});

test("설정 스위치: 켜면 소리 크기가 펼쳐지고, 시트를 다시 그리지 않고 그 줄만 바뀐다 (#023)", () => {
  assert.match(ui, /uxui-prompt\/#023/);
  assert.match(ui, /const switchRow = \(\{ icon, label, desc, on, toggle, sub \}\) =>/);
  assert.match(ui, /head\.setAttribute\("role", "switch"\)/);
  assert.match(ui, /setList\.append\(sfxRow, bgmRow, fxRow, relaxRow\)/);
  assert.match(css, /\.tv2-set-row\.is-on \.tv2-set-fold \{ grid-template-rows: 1fr; \}/);
  assert.match(css, /html\.tv2-reduce-fx \.tv2-set-fold/);
});

test("나가는 돈은 언제나 − 를 붙인다 (12-10 사용자 「돈 소비하는건 무조건 -」)", () => {
  assert.match(ui, /const spentG = \(n\) => \(Math\.round\(n\) \? `−\$\{fmtG\(Math\.abs\(n\)\)\}` : fmtG\(0\)\);/);
  assert.match(ui, /const shown = sign === "−" \? spentG\(amount\)/);
  assert.match(ui, /cls === "is-exp" \? spentG\(v\) : fmtG\(v\)/);
  assert.match(ui, /mk\("b", null, spent \? spentG\(amount\) : fmtG\(amount\)\)/);
});
