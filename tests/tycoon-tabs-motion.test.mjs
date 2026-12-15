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

test("영상 보고 혜택은 배치 탭이 아니라 위쪽 작은 선물 버튼 하나로 (12-15 사용자 「디자인 위계」)", () => {
  assert.ok(!js.includes("tv2-build-top"), "배치 탭에 혜택 버튼 줄을 다시 두지 않는다");
  assert.ok(!/adEntryBtn|adStatsBtn/.test(js));
  const html = readFileSync(new URL("../app/cafe.html", import.meta.url), "utf8");
  assert.match(html, /id="tv2-promo-btn" type="button" hidden aria-label="영상 보고 혜택"/);
  assert.match(js, /promoBtn\.addEventListener\("click", \(\) => openSheet\("ads"\)\)/);
});
