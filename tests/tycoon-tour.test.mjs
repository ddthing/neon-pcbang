import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const ui = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
const css = readFileSync(new URL("../public/tycoon-v2.css", import.meta.url), "utf8");

test("첫날 화면 둘러보기: 5단계 이하, 개업 직후 한 번, 끝난 뒤 개업 알림", () => {
  assert.match(ui, /Lucian UX\/UI Prompt #197 · MIT License/);
  const steps = ui.slice(ui.indexOf("const TOUR_STEPS = ["), ui.indexOf("];", ui.indexOf("const TOUR_STEPS = [")));
  const n = (steps.match(/\{ sel:/g) || []).length;
  assert.ok(n >= 4 && n <= 5, `단계 수 ${n}`);
  assert.match(ui, /setTimeout\(\(\) => startTour\(\(\) => \{\s*spawnToast\(`\$\{state\.shopName\} 오픈 준비 중/);
  // 둘러보기 중엔 코치 카드가 쉰다
  assert.match(ui, /if \(tourEl\) return; \/\/ 화면 둘러보기 중에도 쉰다/);
});

test("건너뛰기는 첫 단계부터, Esc로 끝, 설정에서 다시 보기", () => {
  assert.match(ui, /textContent: "건너뛰기" \}\);\s*const prev/);
  assert.match(ui, /if \(e\.key === "Escape"\) \{ e\.preventDefault\(\); end\(\); \}/);
  assert.match(ui, /mkBtn\("화면 안내 다시 보기"/);
});

test("차분한 UI: 맥박·반복 애니메이션 없음, 흔들림 줄이기면 바로 이동", () => {
  const block = css.slice(css.indexOf("/* 첫날 화면 둘러보기"));
  assert.doesNotMatch(block, /animation|@keyframes|infinite/);
  assert.match(block, /html\.tv2-reduce-fx \.tv2-tour-tip \{ transition: none; \}/);
  assert.match(ui, /if \(!to \|\| !from \|\| reduce\(\)\) \{ hole = to; paint\(to\); return; \}/);
});

test("화면 안내 중 키 입력이 게임 단축키(Esc=설정, 방향키=이동)로 새지 않는다", () => {
  assert.match(ui, /tourEl\.addEventListener\("keydown", \(e\) => \{\s*e\.stopPropagation\(\);/);
  assert.match(ui, /if \(tourEl\) \{ pressedKeys\.clear\(\); return; \}/);
});
