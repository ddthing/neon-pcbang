// 토스트 더미 (Lucian #070 이식, 차분한 UI 원칙): 최대 2개·앞만 시간 감소·같은 문구 합치기·짧은 움직임
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const ui = read("public/tycoon-v2.js");
const css = read("public/tycoon-v2.css");
const fn = ui.slice(ui.indexOf("function spawnToast("), ui.indexOf("function spawnToast(") + 3200);

test("at most two toasts, repeats merge, only the front one counts down", () => {
  assert.match(fn, /while \(toasts\.length >= 2\) dismissToast\(/);
  assert.match(fn, /const same = toasts\.find\(\(t\) => t\.text === String\(text\)\);/);
  assert.match(ui, /if \(toasts\[0\] !== t \|\| t\.held\) return;/);
  assert.match(fn, /if \(prev\) \{ clearTimeout\(prev\.timer\)/);
});

test("toast can be paused, tapped or swiped away", () => {
  assert.match(fn, /pointerenter[\s\S]*toastHold\(t, true\)/);
  assert.match(fn, /Math\.abs\(dx\) > 60\) \{ dismissToast\(t, dx > 0 \? 1 : -1\)/);
  assert.match(fn, /Math\.abs\(dx\) < 6\) \{ dismissToast\(t\)/);
});

test("toast motion is one short transition, no looping animation, reduce settings respected", () => {
  const block = css.slice(css.indexOf(".tv2-float.is-toast {"), css.indexOf("}", css.indexOf(".tv2-float.is-toast {")));
  assert.match(block, /animation: none;/);
  for (const ms of block.match(/(\d+)ms/g) || []) assert.ok(parseInt(ms, 10) <= 400, ms);
  assert.ok(!css.includes("@keyframes tv2-toast-in"), "old 2.8s+ keyframe timeline removed");
  assert.match(css, /html\.tv2-reduce-fx \.tv2-float\.is-toast \{ transition: none; \}/);
  assert.match(css, /Lucian UX\/UI Prompt #070 · MIT License/);
  assert.match(ui, /Lucian UX\/UI Prompt #070 · MIT License/);
});
