// 캐릭터 부품 해상도 재배분 (12-08): 작은 부품은 경량판, 큰 부품·머리는 그대로/더 촘촘하게
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { charLodGeo, CHAR_LOD_TINY } from "../public/tycoon-renderer.js";

const src = readFileSync(new URL("../public/tycoon-renderer.js", import.meta.url), "utf8");

test("charLodGeo picks a lighter part by the part's longest axis", () => {
  assert.equal(charLodGeo("ball", 0.04, 0.03, 0.02), "ballTiny");
  assert.equal(charLodGeo("pill", 0.19, 0.24, 0.19), "pill", "중간 크기는 원본");
  assert.equal(charLodGeo("pill", 0.22, 0.29, 0.22), "pillHi", "소매처럼 큰 캡슐은 매끈판");
  assert.equal(charLodGeo("ring", 0.06, 0.05, 0.08), "ringTiny");
  assert.equal(charLodGeo("band", 1.18, 1.12, 1.12), "band");
  assert.equal(charLodGeo("ball", 0.38, 0.22, 0.38), "ballHi", "큰 부품은 매끈판 (외곽선 각짐)");
  assert.equal(charLodGeo("ball", 0.2, 0.18, 0.2), "ball");
  assert.equal(charLodGeo("ball", -0.05, 0.05, 0.05), "ballTiny", "negative scale (mirroring) counts by size");
  assert.equal(charLodGeo("head", 0.01, 0.01, 0.01), "head", "only ball/pill/ring/band are swapped");
  assert.ok(CHAR_LOD_TINY > 0 && CHAR_LOD_TINY < 0.2);
});

test("every light part is created once in shared() and the head got the spare budget", () => {
  for (const g of ["ballTiny", "pillTiny", "ringTiny", "bandTiny", "ballHi", "pillHi"]) {
    assert.match(src, new RegExp(`\\n    ${g}: new THREE\\.`), g);
  }
  assert.match(src, /head: createSquircleHeadGeometry\(20\)/, "머리 외곽선이 각져 보여 20분할 (12-08)");
});

test("only addCharacter turns the swap on, and turns it off again", () => {
  const start = src.indexOf("function addCharacter(");
  const end = src.indexOf("\n}\n", start);
  const body = src.slice(start, end);
  assert.equal((src.match(/charLod = true/g) || []).length, 1);
  assert.match(body, /b\.charLod = true;/);
  assert.match(body, /b\.charLod = false;\s*$/);
});
