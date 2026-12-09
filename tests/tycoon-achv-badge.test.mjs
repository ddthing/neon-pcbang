// 업적 탭 빨간 배지: 포인트가 남아도 열 특성이 없으면 띄우지 않는다 (12-08 사용자 제보)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCleanState } from "../public/tycoon-engine.mjs";
import { PERKS, unlockablePerkCount, unlockPerk, newPerkPointCount, markPerkPointsSeen } from "../public/tycoon-achievements.mjs";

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

test("배지·프로필 점은 한 번 열어 보면 꺼지고, 포인트를 새로 받아야 다시 뜬다 (12-09 사용자 제보)", () => {
  const s = createCleanState();
  s.meta.perks.points = 1;
  assert.equal(newPerkPointCount(s), 1);
  assert.equal(markPerkPointsSeen(s), true);
  assert.equal(newPerkPointCount(s), 0, "쓰지 않은 포인트로 계속 알리지 않는다");
  assert.equal(markPerkPointsSeen(s), false);
  s.meta.perks.points += 1;
  assert.equal(newPerkPointCount(s), 1, "새로 받은 것만 센다");
  markPerkPointsSeen(s);
  unlockPerk(s, PERKS.find((p) => !p.hidden).id);
  assert.equal(s.meta.hints.perkPointsSeen, 1, "포인트를 쓰면 본 숫자도 내려간다");
  s.meta.perks.points += 1;
  assert.equal(newPerkPointCount(s), 1);
});

test("게시판 배지와 프로필 점이 같은 기준을 쓴다", () => {
  const ui = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(ui, /const pts = newPerkPointCount\(state\);/);
  assert.match(ui, /const showDot = newPerkPointCount\(state\) > 0 \|\| !state\.meta\?\.hints\?\.profileSeen;/);
  assert.match(ui, /tabId === "profile" \|\| tabId === "achv"[\s\S]{0,200}markPerkPointsSeen\(state\)/);
});

test("조용한 배포: 패치노트 버전이 그대로면 업데이트 팝업·새로고침 안내를 띄우지 않는다 (12-09 사용자 「업데이트 알림은 주지마」)", () => {
  const ui = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(ui, /if \(latestNote && seenNote === latestNote\) \{[\s\S]{0,120}VERSION_SEEN_KEY[\s\S]{0,60}\} else \{\s*openPatchNotesModal/);
  assert.match(ui, /data\.version !== bootVersion && noteNow !== bootNote\) showUpdateBanner/);
});
