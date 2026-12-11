// 12-11 노션 「가구 디테일 보강」: 가구에만 옅은 손그림 결 (나무 색 = 나뭇결, 쿠션 = 천 짜임). 그림자·PBR 없음.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../public/tycoon-renderer.js", import.meta.url), "utf8");
const fn = (name) => { const a = src.indexOf(`function ${name}(`); return src.slice(a, src.indexOf("\n}\n", a)); };

test("결 재질은 가구 전용(furn·furnPlush)이고 std·plush 는 그대로", () => {
  assert.match(src, /furn: nds\(\{[^}]*detailMap: \{ wood: tex\.wood, weave: tex\.weave \}/);
  assert.match(src, /furnPlush: nds\(\{[^}]*detailMap:/);
  assert.match(src, /std: nds\(\{ shadowStrength: 0\.62, aoMinY: -0\.5, aoMaxY: 0\.5, rimStrength: 0\.045 \}\),/);
  assert.match(src, /USE_DETAIL/);
});

test("가구를 그리는 곳에서만 b.furn 을 켜고 끈다 (가로수·가로등 제외)", () => {
  for (const name of ["positionedFurniture", "drawPcSeat", "modelAt", "drawFixture"]) {
    const body = fn(name);
    assert.match(body, /b\.furn = (true|!id\.startsWith\("street_"\));/, name);
    assert.match(body, /b\.furn = false;/, name);
  }
});

test("결은 옅게: 나무 0.9 · 천 0.55 세기, 결 선 알파 낮음, 월드 좌표 3면 투영", () => {
  assert.match(src, /color \*= mix\(1\.0, dk, vDetail < 1\.5 \? 0\.9 : 0\.55\);/);
  for (const a of [...fn("createWoodGrainTexture").matchAll(/rgba\(90, 70, 50, \$\{0\.(\d+) \+ r\(\) \* 0\.(\d+)\}/g)]) {
    assert.ok(Number(`0.${a[1]}`) + Number(`0.${a[2]}`) <= 0.15, "나뭇결 선 알파 0.15 이하");
  }
  assert.ok([...fn("createWoodGrainTexture").matchAll(/rgba\(90, 70, 50, \$\{/g)].length >= 1);
  assert.match(src, /texture2D\(uWood, p\.xz\)/);
  assert.match(fn("createWoodGrainTexture"), /RepeatWrapping/);
  assert.match(fn("createClothWeaveTexture"), /RepeatWrapping/);
});

test("색 판정은 색마다 한 번(캐시), add() 안에 new 없음", () => {
  assert.match(fn("woodDetail"), /WOOD_CACHE\.get\(hex\)/);
  assert.match(fn("clothDetail"), /CLOTH_CACHE\.get\(hex\)/);
  const add = src.slice(src.indexOf("  add(geoName, matName, hex"), src.indexOf("  end() {"));
  assert.doesNotMatch(add, /new THREE/);
});
