// 사장님 휴식 오락기는 설정이 아니라 매장 오락기 코너에서 열고, 설정의 오픈소스 표시는 작은 링크 → 별도 창.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const ui = read("public/tycoon-v2.js");
const renderer = read("public/tycoon-renderer.js");

test("the arcade corner cabinets are clickable and open the arcade sheet", () => {
  assert.match(renderer, /arcadeCab\(b, SX\(224\), SZ\(522\), 0, PALETTE\.pink, ARCADE_PICK\)/);
  assert.match(renderer, /arcadeCab\(b, SX\(246\), SZ\(522\), 0, PALETTE\.lavender, ARCADE_PICK\)/);
  assert.match(renderer, /badge\("arcade", [^\n]*휴식 오락기[^\n]*optional: true, click: ARCADE_PICK/);
  assert.match(ui, /hit\?\.kind === "arcade"\) \{\s*openSheet\("arcade"\);/);
});

test("when the arcade corner is off-camera during prep, an edge marker opens the arcade", () => {
  assert.match(renderer, /if \(state\.dayPhase === "prep" && !decorate\) drawArcadeEdge\(\);/);
  const fn = renderer.slice(renderer.indexOf("function drawArcadeEdge"), renderer.indexOf("function render(state"));
  assert.match(fn, /if \(!offL && !offR && !offV\) return;/, "hidden while the corner is on screen");
  assert.match(fn, /screenBadge\(key, "tv3-edge is-arcade", [^\n]*오락기[^\n]*, sx, sy, ARCADE_PICK\)/);
});

test("arcade sheet launches games through window.cafeOpenGame, and the shop pauses while a game is open", () => {
  assert.match(ui, /window\.cafeOpenGame\(g\.id\);/);
  assert.ok(!ui.includes("#pc-launcher"), "no hidden launcher buttons");
  assert.match(ui, /state\.closure \|\| arcadeGameOpen\(\)\);/, "auto-pause includes open game windows");
  assert.match(ui, /if \(arcadeGameOpen\(\)\) \{ pressedKeys\.clear\(\); return; \}/, "keys go to the game, not the boss");
});

test("settings no longer hosts the arcade or a long credits block", () => {
  const at = ui.indexOf('activeTab === "settings"');
  const settings = ui.slice(at, ui.indexOf("Phase 2 운영 패널", at));
  assert.match(settings, /setIconLabel\(title, "gear", "게임 설정", 1\)/);
  assert.doesNotMatch(settings, /휴식 오락기|pc-desktop|threejs\.org/);
  assert.match(settings, /textContent = "오픈소스 라이선스";[\s\S]*openSheet\("licenses"\)/);
  assert.match(ui, /activeTab === "licenses"[\s\S]*three\.js[\s\S]*Noto Sans KR[\s\S]*마비옛체/);
});

test("three.js license notice ships inside the vendored bundle", () => {
  const head = read("public/vendor/three/three.min.js").slice(0, 200);
  assert.match(head, /MIT License/);
});
