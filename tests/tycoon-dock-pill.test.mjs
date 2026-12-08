// 하단 독 미끄러지는 알약 (Lucian #039 이식, 차분한 UI 원칙: 짧게·누를 때만·줄이기 설정 존중)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("dock has one pill, and the pill is not a tab", () => {
  const html = read("app/cafe.html");
  const dock = html.slice(html.indexOf('class="tv2-card tv2-dock"'), html.indexOf("</nav>", html.indexOf('class="tv2-card tv2-dock"')));
  assert.equal((dock.match(/tv2-dock-pill/g) || []).length, 1);
  assert.match(dock, /<span class="tv2-dock-pill" aria-hidden="true"><\/span>/);
});

test("pill motion stays short, keeps the MIT line, and respects reduce settings", () => {
  const css = read("public/tycoon-v2.css");
  const block = css.slice(css.indexOf(".tv2-dock-pill {"), css.indexOf("}", css.indexOf(".tv2-dock-pill {")));
  for (const ms of block.match(/(\d+)ms/g) || []) assert.ok(parseInt(ms, 10) <= 400, `motion ${ms} must be ≤ 400ms`);
  assert.ok(!/animation\s*:/.test(block), "no looping animation on the pill");
  assert.match(css, /Lucian UX\/UI Prompt #039 · MIT License/);
  assert.match(css, /html\.tv2-reduce-fx \.tv2-dock-pill \{ transition: none; \}/);
  assert.match(css, /prefers-reduced-motion: reduce\) \{ \.tv2-dock-pill \{ transition: none; \}/);
});

test("pill follows every place that changes the pressed tab", () => {
  const ui = read("public/tycoon-v2.js");
  assert.match(ui, /function syncDockPill\(instant = false\)/);
  const open = ui.slice(ui.indexOf("function openSheet("), ui.indexOf("function trapSheetFocus("));
  assert.match(open, /aria-pressed[\s\S]*syncDockPill\(\);/);
  const close = ui.slice(ui.indexOf("function closeSheet("), ui.indexOf("function closeSheet(") + 1200);
  assert.match(close, /setAttribute\("aria-pressed", "false"\)\);\s*syncDockPill\(\);/);
  assert.match(ui, /addEventListener\("resize", \(\) => syncDockPill\(true\)\)/);
});
