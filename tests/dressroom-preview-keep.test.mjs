// 드레스룸: 눌러 본 꾸미기 파츠(안 산 모자 등)는 다른 탭으로 가도 유지 (12-10 뮤즈 검수·사용자 「모자가 다시 돌아가는 건 바꿔야」)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");

test("탭을 옮겨도 파츠 미리보기를 지우지 않는다", () => {
  assert.doesNotMatch(src, /partTab\(partPreviewId\) !== dressroomCat\) partPreviewId = null/);
  assert.doesNotMatch(src, /if \(partPreviewId && !tabParts\.some\(\(p\) => p\.id === partPreviewId\)\) partPreviewId = null;/);
  assert.match(src, /const previewHere = Boolean\(partPreviewId\) && partTab\(partPreviewId\) === dressroomCat;/);
});

test("시트를 새로 열거나 지금 종족이 못 쓰는 파츠면 미리보기를 지운다", () => {
  assert.match(src, /if \(tabId === "wardrobe"\) \{ wardrobeCfg = normalizeAvatarCode\(state\.avatar, 0\); partPreviewId = null; \}/);
  assert.match(src, /if \(partPreviewId && !partsForSpecies\(species, state\)\.some\(\(p\) => p\.id === partPreviewId\)\) partPreviewId = null;/);
});

test("다른 탭에선 「미리보기 중」 한 줄로 알려 준다", () => {
  assert.match(src, /미리보기 중 · \$\{ownsPart\(state, p\.id\) \? "장착은" : "구매는"\}/);
});
