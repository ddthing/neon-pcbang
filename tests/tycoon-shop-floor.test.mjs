// 1층 인테리어·동선: 열린 구역은 걸어서 뚫고 지나가는 난간 대신 바닥 띠로 경계를 표시하고,
// 1인석 민트 깔개가 사 놓은 바닥재를 덮지 않으며, 매장 앞 PC 간판·계산대 요금판이 있다.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../public/tycoon-renderer.js", import.meta.url), "utf8");
const body = (name) => {
  const at = src.indexOf(`function ${name}(`);
  assert.ok(at >= 0, `${name} exists`);
  const next = src.indexOf("\n  function ", at + 10);
  return src.slice(at, next > 0 ? next : undefined);
};

test("open zones use a floor inlay, not standing rails the paths walk through", () => {
  const z = body("seatsAndZones");
  assert.match(z, /const inlay = 0\.16;/);
  assert.equal((z.match(/b\.add\("box", "std", accent, [^\n]*0\.03,[^\n]*0\.02/g) || []).length, 4, "four flat inlay strips");
  assert.doesNotMatch(z, /railH|railPost|\brail\(/, "no zone rails left");
});

test("the starter zone no longer covers purchased floors with a mint mat", () => {
  const z = body("seatsAndZones");
  assert.doesNotMatch(z, /#B0CFB2|#E6F0DE/i);
});

test("storefront PC sign and counter rate board are drawn", () => {
  assert.match(src, /drawFixture\(b, "shop_pc_sign", 4\.4, 18\.35/);
  assert.match(src, /function snackPosModel[\s\S]*?const bx = cx \+ 0\.36, bz = cz - 0\.44;/);
  assert.match(src, /drawFixture\(b, "snack_pos"/);
});
