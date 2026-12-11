// 매장 바깥 4계절 풍경 (제미나이 outdoor-season-round-1): 여름은 예전 그대로, 계절마다 조각 수 같음, 움직임 없음
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FURNITURE_MODELS } from "../public/tycoon-furniture-models.mjs";

const K = { PALETTE: { leaf: "#A8D5B9", leafDeep: "#85BE9E" }, softShadow() {} };
function draw(season, o = {}) {
  const parts = [];
  const b = { add: (shape, mat, color) => parts.push(`${shape}:${color}`) };
  FURNITURE_MODELS.street_tree(b, 0, 0, 2.2, 2.2, "std", "plush", K, 0, { ...o, season });
  return parts;
}

test("가로수: 여름(또는 계절 없음)은 예전 색 그대로, 계절마다 조각 수 같음", () => {
  for (const hi of [true, false]) {
    const old = draw(undefined, { hi, seed: 3 });
    assert.deepEqual(draw("summer", { hi, seed: 3 }), old);
    assert.ok(old.includes("bush" + (hi ? "Hi" : "") + ":#85BE9E"));
    for (const s of ["spring", "autumn", "winter"]) {
      const p = draw(s, { hi, seed: 3 });
      assert.equal(p.length, old.length, `${s} 조각 수`);
      assert.notDeepEqual(p, old, `${s}는 색이 달라야 한다`);
    }
  }
  // 가을은 seed 로 색이 갈린다 (나무마다 다르게)
  const autumn = new Set([-20, -11, 9, 18, 28.8].map((seed) => draw("autumn", { seed })[2]));
  assert.ok(autumn.size >= 2);
});

test("렌더러: 계절 색표·바닥 소품·공원 소품이 바깥에만 연결되고 여름 잔디는 그대로", () => {
  const src = readFileSync(new URL("../public/tycoon-renderer.js", import.meta.url), "utf8");
  assert.match(src, /summer: \{ grass: "#D5E6CF", leafDeep: "#85BE9E", leaf: "#A8D5B9" \}/);
  for (const s of ["spring", "autumn", "winter"]) assert.match(src, new RegExp(`${s}: \\{ grass: "#`));
  assert.match(src, /ground\(b, cx, cz, season, i\) \{\n    if \(season === "summer"\) return;/);
  assert.match(src, /exterior\(b, phase, 0, seasonIdOf\(state\)\)/);
  assert.match(src, /exterior\(b, phase, -WALL_H, seasonIdOf\(state\)\)/);
  assert.match(src, /b\.add\("box", "std", sea\.grass, 0, y0 - 0\.45/);
  // 정적 장면 키에 계절이 들어 있어 계절이 바뀔 때만 다시 짓는다
  assert.match(src, /const key = `\$\{floor\}\|\$\{phase\}\|\$\{season\}\|/);
});
