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

test("정산 영수증: 합계만 보이다가 눌러야 항목이 펼쳐지고, 창을 열 때마다 접힌 채 시작한다 (#200)", () => {
  assert.match(ui, /uxui-prompt\/#200/);
  assert.match(ui, /totalLine\("수입 합계"/);
  assert.match(ui, /totalLine\("지출 합계"/);
  assert.match(ui, /foldInner\.append\(cols\)/);
  assert.match(ui, /fold\.inert = !ledgerReceiptOpen/);
  assert.match(ui, /aria-expanded", String\(ledgerReceiptOpen\)/);
  assert.match(ui, /ledgerOpen = true;\n\s*ledgerReceiptOpen = false;/);
  assert.match(css, /\.tv2-receipt\.is-open \.tv2-receipt-fold \{ grid-template-rows: 1fr; \}/);
  assert.match(css, /html\.tv2-reduce-fx \.tv2-receipt-fold/);
  // 숫자 세기 같은 반복·자동 연출은 넣지 않는다 (차분한 UI 원칙)
  assert.doesNotMatch(ui, /tv2-receipt[\s\S]{0,400}requestAnimationFrame/);
});
