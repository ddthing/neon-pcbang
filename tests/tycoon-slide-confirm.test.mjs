import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ui = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
const css = readFileSync(new URL("../public/tycoon-v2.css", import.meta.url), "utf8");

test("큰돈 확정(구역 구매·3층 공사·증설·좌석 증설·대출)은 밀어서 확인을 쓴다", () => {
  assert.match(ui, /function slideConfirm\(title, lines, slideLabel, onDone\)/);
  assert.match(ui, /Lucian UX\/UI Prompt #462 · MIT License/);
  for (const fn of ["confirmZoneBuy", "confirmRankZoneBuild", "confirmRankExpand", "confirmSeatExpand"]) {
    assert.match(ui, new RegExp(`function ${fn}\\(zoneId, x, y, run\\)[\\s\\S]{0,900}return slideToSpend\\(guard,`), fn);
  }
  assert.match(ui, /slideConfirm\("긴급 대출을 받을까요\?"/);
  // 예전 "한 번 더 누르면" 두 번 누르기 방식은 남지 않는다
  assert.doesNotMatch(ui, /한 번 더 누르면 \$\{/);
  // 밀기를 마친 순간에도 조건(영업 중·골드)을 다시 본다
  assert.match(ui, /slideConfirm\(title, \[[^\n]*\], slideLabel, \(\) => \{ if \(guard\(\)\) run\(\); \}\)/);
});

test("밀어서 확인은 90%에서 확정, 놓으면 제자리, 키보드로도 확정", () => {
  assert.match(ui, /if \(x >= max \* 0\.9\) finish\(\); else paint\(0\);/);
  assert.match(ui, /e\.key === "Enter" \|\| e\.key === " "/);
  assert.match(ui, /thumb\.setAttribute\("role", "slider"\)/);
});

test("차분한 UI: 반복 애니메이션 없음, 흔들림 줄이기·reduced-motion 이면 전환 없음", () => {
  const block = css.slice(css.indexOf("/* 밀어서 확인"), css.indexOf("@media (prefers-reduced-motion: reduce) {\n  .tv2-slide-fill"));
  assert.ok(block.length > 100);
  assert.doesNotMatch(block, /animation|@keyframes|infinite/);
  assert.match(css, /html\.tv2-reduce-fx \.tv2-slide-fill/);
  assert.match(css, /prefers-reduced-motion: reduce\) \{\n  \.tv2-slide-fill/);
});
