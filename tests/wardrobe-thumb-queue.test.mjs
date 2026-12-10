// 드레스룸 썸네일은 나눠 그린다 (12-10 사용자 「아이템이 늘어나도 끊기면 안 돼」): 탭을 열 때 파츠 수만큼 한 번에 그리지 않는다.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");

test("dressroom thumbnails go through the split renderer", () => {
  assert.match(src, /function fillChibiThumb\(/);
  assert.match(src, /requestAnimationFrame\(pumpChibiThumbs\)/);
  const direct = [...src.matchAll(/getCachedChibiDataUrl\(/g)].length;
  // 정의 1 + 나눠 그리기 안 2 + 랭킹 초상화 1 (드레스룸 칸은 모두 fillChibiThumb)
  assert.equal(direct, 4, "드레스룸 칸이 getCachedChibiDataUrl 을 바로 부르면 탭 열 때 멈춘다");
});

test("thumbnail cache is bounded", () => {
  assert.match(src, /CHIBI_URL_CACHE\.size >= CHIBI_URL_CACHE_MAX/);
});
