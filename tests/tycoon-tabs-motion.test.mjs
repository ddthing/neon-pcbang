import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../public/tycoon-v2.css", import.meta.url), "utf8");
const js = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");

test("서브탭은 필터 칩과 다른 세그먼트 모양", () => {
  assert.match(css, /\.tv2-subtabs[^{]*\{[^}]*background:\s*#ECE7E0/i);
});

test("탭·필터를 바꾸면 내용이 한 번 부드럽게 바뀐다", () => {
  assert.match(js, /classList\.add\("is-swap"\)/);
  assert.match(css, /@keyframes tv2-swap-in/);
  assert.match(css, /\.tv2-sheet-body\.is-swap > :not\(\.tv2-subtabs\)/);
});

test("모션 줄이기 설정에서는 전환 애니메이션을 끈다", () => {
  assert.match(css, /prefers-reduced-motion[\s\S]*\.tv2-sheet-body\.is-swap > \*[^{]*\{\s*animation:\s*none/);
});

test("꾸미기·광고 버튼은 칩이 아닌 버튼 줄", () => {
  assert.match(js, /tv2-build-top/);
  assert.match(css, /\.tv2-build-top\s*\{[^}]*grid-template-columns/);
});
