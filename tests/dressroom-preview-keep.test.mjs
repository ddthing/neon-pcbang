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
  assert.match(src, /미리보기 중이에요\. \$\{ownsPart\(state, p\.id\) \? "장착은" : "구매는"\}/);
});

test("드레스룸 탭: 머리→발 순서, 「얼굴」, 무늬 탭 없음, 좁은 화면 4칸 바둑판 (12-11)", () => {
  const cats = /const DRESSROOM_CATS = \[([\s\S]*?)\];/.exec(src)[1];
  const labels = [...cats.matchAll(/label: "([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(labels, ["종족과 헤어", "머리색", "모자", "얼굴", "의상", "액세서리", "칭호"]);
  assert.doesNotMatch(src, /dressroomCat === "pattern"/);
  const css = readFileSync(new URL("../public/tycoon-v2.css", import.meta.url), "utf8");
  assert.match(css, /\.tv2-dr-tabs:not\(\.is-searching\) \{ display: grid; grid-template-columns: repeat\(4, minmax\(0, 1fr\)\)/);
});
