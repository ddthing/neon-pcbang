import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../public/tycoon-renderer.js", import.meta.url), "utf8");
const vendor = readFileSync(new URL("../scripts/three-vendor-entry.mjs", import.meta.url), "utf8");

test("치마·코트 자락은 원뿔이 아니라 껍질 허리부터 이어지는 닫힌 치마 지오메트리 (12-08 「뚝 끊기는 치마」)", () => {
  assert.match(src, /function createSkirtGeometry\(seg = 14\)/);
  assert.match(src, /skirt: createSkirtGeometry\(14\)/);
  assert.match(src, /b\.add\("skirt", `shell_p\$\{pat\}`, look\.outfit,/, "껍질과 같은 무늬·옷감 재질");
  assert.doesNotMatch(src, /b\.add\("cone", "plush", look\.outfit, 0, bodyY - shape\.hem/);
  assert.match(src, /const top = shellY \+ shellH \* 0\.1, bot = shellY - shellH - shape\.hem\.drop \* sb\.sy;/);
  for (const style of ["raincoat", "fairy", "picnic", "idol"]) assert.match(src, new RegExp(`${style}: \\{[^\\n]*hem: \\{ drop: 0\\.\\d+ \\}`), style);
  assert.match(vendor, /LatheGeometry/);
});
