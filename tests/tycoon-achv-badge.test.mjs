// 업적 탭 빨간 배지: 포인트가 남아도 열 특성이 없으면 띄우지 않는다 (12-08 사용자 제보)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCleanState } from "../public/tycoon-engine.mjs";
import { PERKS, unlockablePerkCount, unlockPerk } from "../public/tycoon-achievements.mjs";

test("특성을 다 열면 포인트가 남아도 배지 0", () => {
  const s = createCleanState();
  const open = PERKS.filter((p) => !p.hidden);
  s.meta.perks.points = 0;
  assert.equal(unlockablePerkCount(s), 0);
  s.meta.perks.points = 3;
  assert.equal(unlockablePerkCount(s), Math.min(3, open.filter((p) => !s.meta.perks.unlocked.includes(p.id)).length));
  s.meta.perks.points = 999;
  for (const p of open) unlockPerk(s, p.id);
  assert.ok(s.meta.perks.points > 0);
  assert.equal(unlockablePerkCount(s), 0);
});

test("배지는 unlockablePerkCount 로 그린다", () => {
  const ui = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(ui, /const pts = unlockablePerkCount\(state\);/);
});
