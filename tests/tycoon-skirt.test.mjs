import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../public/tycoon-renderer.js", import.meta.url), "utf8");

test("치마형 옷은 껍질과 자락이 한 조각인 원피스 껍질 (12-08 「뚝 끊기는 치마」·「패턴이 깨져 보이는데?」)", () => {
  assert.match(src, /function createOutfitDressGeometry\(seg = 12\)/);
  assert.match(src, /outfitDress: createOutfitDressGeometry\(12\)/);
  // 껍질 위에 따로 붙이는 원뿔·치마 조각이 없다 → 무늬 좌표가 하나
  assert.doesNotMatch(src, /b\.add\("cone", "plush", look\.outfit, 0, bodyY - shape\.hem/);
  assert.doesNotMatch(src, /b\.add\("skirt"/);
  assert.match(src, /b\.add\(shape\.hem \? "outfitDress" : "outfitShell", `shell_p\$\{pat\}`/);
  for (const style of ["raincoat", "fairy", "picnic", "idol"]) assert.match(src, new RegExp(`${style}: \\{[^\\n]*hem: true \\}`), style);
});
