// 화면 정리 1단계 (12-14, docs/ui-refresh-plan.md 4절): 안내는 아래 카드 자리 하나에, 한 번에 하나만.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../public/tycoon-v2.css", import.meta.url), "utf8");
const js = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
const rule = (sel) => css.match(new RegExp(`(^|\\n)${sel.replace(/[.]/g, "\\.")} \\{([^}]*)\\}`))?.[2] || "";

test("돌발 이벤트 카드는 화면 가운데가 아니라 코치 카드와 같은 아래 자리에 뜬다", () => {
  const ev = rule(".tv2-event");
  const coach = rule(".tv2-coach");
  assert.match(ev, /bottom: calc\(max\(14px, env\(safe-area-inset-bottom\)\) \+ var\(--dock-h\) \+ 12px\)/);
  assert.ok(coach.includes("bottom: calc(max(14px, env(safe-area-inset-bottom)) + var(--dock-h) + 12px)"));
  assert.doesNotMatch(css, /\.tv2-event \{ top:/, "작은 화면용 위쪽 위치가 남아 있으면 카드가 위아래로 늘어난다");
  assert.doesNotMatch(ev, /\btop:/);
});

test("한 번에 하나: 이벤트가 떠 있으면 코치·해금 안내는 기다리고, 해금 안내가 먼저 떠 있으면 이벤트가 줄 선다", () => {
  assert.match(css, /\.tv2-event\.is-queued \{ visibility: hidden; pointer-events: none; \}/);
  const coach = js.slice(js.indexOf("function checkCoachHints()"), js.indexOf("const isAutoPausedSafe"));
  assert.ok(coach.includes("if (eventCardShown()) return;"));
  const unlock = js.slice(js.indexOf("function checkUnlockGuides()"), js.indexOf("function showUnlockCard("));
  assert.ok(unlock.includes("if (eventCardShown()) return;"));
  const slot = js.slice(js.indexOf("function syncNoticeSlot("), js.indexOf("function eventCardShown()"));
  assert.ok(slot.includes("const queued = Boolean(unlockEl) && !box.hidden;"));
  assert.ok(slot.includes("delete state.meta.hints[id]"), "이벤트에 밀려 접힌 코치 카드는 본 것으로 남기지 않는다");
});

test("할 일 알약은 떠 있는 안내 카드 위로 올라간다", () => {
  assert.match(rule(".tv2-taskbar"), /var\(--tv2-slot-h, 0px\)/);
  assert.ok(js.includes('rootEl?.style.setProperty("--tv2-slot-h"'));
});
