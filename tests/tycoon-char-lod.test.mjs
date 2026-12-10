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

test("in-game, smooth parts only when characters are shown large (zoom)", () => {
  assert.equal(charLodGeo("ball", 0.38, 0.22, 0.38, false), "ball", "작게 보일 땐 매끈판 대신 원본");
  assert.equal(charLodGeo("head", 1, 1, 1, false), "headLo");
  for (const g of ["foot", "hand", "tailCurve", "earCat"]) assert.equal(charLodGeo(g, 1, 1, 1, false), `${g}Lo`);
  assert.equal(charLodGeo("head", 1, 1, 1, true), "head", "크게 보이거나 미리보기면 촘촘한 판");
  assert.match(src, /b\.charHi = 1 \/ worldPerPixel\(\) >= CHAR_HI_PX_PER_UNIT/, "게임 화면은 줌으로 정한다");
  assert.match(src, /this\.charHi = true;/, "미리보기는 늘 촘촘한 판");
});

test("charLodGeo smooths only big domes (outfit hoods)", async () => {
  const { charLodGeo: f } = await import("../public/tycoon-renderer.js");
  assert.equal(f("dome", 1.52, 1.76, 1.34, true), "domeHi", "후드: 크게 보일 때 매끈판");
  assert.equal(f("dome", 1.52, 1.76, 1.34, false), "domeMid", "후드: 기본 줌도 16분할");
  assert.equal(f("dome", 0.17, 0.15, 0.12, true), "dome", "단추 같은 작은 반구는 그대로");
});
