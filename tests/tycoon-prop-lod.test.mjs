// 매장 소품 경량판 (12-08): 가구 1~14차 리디자인으로 늘어난 삼각형(1층 14.5만 → 32.6만)을 줄인다.
// 정적 디오라마의 작은 공·별·하트·고리·가는 봉만 면이 적은 도형으로. 미리보기(dynamic)·캐릭터(charLod)는 그대로.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { propLodGeo, PROP_LOD } from "../public/tycoon-renderer.js";

const src = readFileSync(new URL("../public/tycoon-renderer.js", import.meta.url), "utf8");

test("propLodGeo swaps only small parts, by the longest axis", () => {
  assert.equal(propLodGeo("ball", 0.08, 0.08, 0.08), "ballTiny");
  assert.equal(propLodGeo("ball", 0.2, 0.2, 0.2), "ballLite");
  assert.equal(propLodGeo("ball", 0.86, 0.86, 0.86), "ball", "큰 유리 돔 같은 부품은 원본");
  assert.equal(propLodGeo("star", 0.24, 0.24, 0.04), "starLite");
  assert.equal(propLodGeo("star", 0.6, 0.6, 0.1), "star");
  assert.equal(propLodGeo("heart", 0.2, 0.2, 0.05), "heartLite");
  assert.equal(propLodGeo("ring", 0.25, 0.25, 0.14), "ringLite");
  assert.equal(propLodGeo("dome", 0.15, 0.06, 0.15), "domeLite");
  assert.equal(propLodGeo("disc", 0.28, 0.04, 0.28), "cyl", "작은 원판은 같은 묶음의 원통으로 (그리기 호출 안 늚)");
  assert.equal(propLodGeo("pill", 0.045, 1.7, 0.045), "rod", "가는 봉은 원통으로");
  assert.equal(propLodGeo("pill", 0.26, 1.14, 0.14), "pill", "굵은 캡슐(커튼·쿠션)은 원본");
  assert.equal(propLodGeo("box", 0.01, 0.01, 0.01), "box");
  assert.ok(PROP_LOD.ball < PROP_LOD.ballMid);
});

test("lite geometries are created once in shared(), and only the static batch swaps", () => {
  for (const g of ["starLite", "heartLite", "ringLite", "ballLite", "domeLite", "bushLite"]) assert.match(src, new RegExp(`\\n    ${g}: `), g);
  assert.match(src, /else if \(!this\.dynamic\) \{\n      geoName = propLodGeo\(/, "미리보기·캐릭터 묶음(dynamic)은 원본 도형");
  assert.match(src, /starLite: createPlushStarGeometry\(10, 5, Math\.PI \/ 10\)/, "10분할 별은 18° 돌려야 꼭짓점이 산다");
});
