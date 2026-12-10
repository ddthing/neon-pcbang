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

test("드레스룸 모자·악세사리·의상 썸네일은 몸 없이 아이템만 그린다 (12-10 사용자)", async () => {
  const fs = await import("node:fs");
  const v2 = fs.readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  const r = fs.readFileSync(new URL("../public/tycoon-renderer.js", import.meta.url), "utf8");
  assert.match(v2, /itemOnly: "parts"/);
  assert.match(v2, /itemOnly: "outfit"/);
  assert.match(v2, /itemOnly: isHat \? "hat" : "acc"/);
  assert.match(v2, /\$\{itemOnly \|\| ""\}`/, "캐시 키에 아이템만 여부");
  assert.match(r, /if \(this\.mute\) return;/, "Batch 가 아이템 밖 조각을 버린다");
  assert.match(r, /function itemZone\(b, opts, zone\) \{\n  if \(opts\.itemOnly\) b\.mute = !zone \|\| zone !== opts\.itemOnly;/);
  assert.match(r, /fitItemCamera\(kit\.cam, ITEM_BOUNDS, aspect\)/, "아이템 경계에 맞춘 구도");
  assert.match(r, /b\.mute = false;\n  b\.charLod = false;\n\}/, "addCharacter 끝에서 음소거 해제 (게임 화면에 새지 않게)");
});
