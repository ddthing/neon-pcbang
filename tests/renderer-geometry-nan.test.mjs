// 렌더러의 직접 만든 도형(머리·몸·옷)에 NaN 꼭짓점이 없는지 (12-08: 드레스 밑단 pow(음수) → NaN으로 밑단이 깨지던 버그 회귀 방지)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as THREE from "../public/vendor/three/three.min.js";

const src = readFileSync(new URL("../public/tycoon-renderer.js", import.meta.url), "utf8");
const names = [...src.matchAll(/^(?:export )?function (create[A-Za-z]*Geometry)\(/gm)].map((m) => m[1]);
function fnSrc(name) {
  const i = src.search(new RegExp(`function ${name}\\(`));
  for (let k = src.indexOf("{", src.indexOf(")", i)), d = 0; k < src.length; k++) {
    if (src[k] === "{") d++;
    else if (src[k] === "}" && !--d) return src.slice(i, k + 1);
  }
}
const consts = [...src.matchAll(/^const [A-Z_0-9]+ = [-0-9.]+;$/gm)].map((m) => m[0]).join("\n");
const mod = new Function("THREE", `${consts}\n${names.map(fnSrc).join("\n")}\nreturn {${names.join(",")}};`)(THREE);

test("renderer custom geometries: every vertex position and normal is finite", () => {
  assert.ok(names.includes("createOutfitDressGeometry"), "드레스 도형을 찾지 못함");
  for (const n of names) {
    const g = mod[n]();
    for (const attr of ["position", "normal"]) {
      const arr = g.attributes[attr]?.array || [];
      const bad = arr.findIndex((v) => !Number.isFinite(v));
      assert.equal(bad, -1, `${n} ${attr}[${bad}] = NaN`);
    }
  }
});
