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
  assert.match(src, /exterior\(b, phase, 0, seasonIdOf\(state\), weatherOf\(state\)\)/);
  assert.match(src, /exterior\(b, phase, -WALL_H, seasonIdOf\(state\), weatherOf\(state\)\)/);
  assert.match(src, /b\.add\("box", "std", wx \? wx\.grass : sea\.grass, 0, y0 - 0\.45/);
  // 정적 장면 키에 계절이 들어 있어 계절이 바뀔 때만 다시 짓는다
  assert.match(src, /const key = `\$\{floor\}\|\$\{phase\}\|\$\{season\}\|\$\{weather\}\|/);
});

test("날씨: 비·눈 오는 날만 바닥·색이 바뀌고, 내리는 효과는 1층 바깥·흔들림 줄이기 아닐 때만", () => {
  const src = readFileSync(new URL("../public/tycoon-renderer.js", import.meta.url), "utf8");
  assert.match(src, /rainy_day: \{ walk: "#/);
  assert.match(src, /snowy_day: \{ walk: "#/);
  assert.match(src, /if \(weather === "rainy_day" \|\| weather === "snowy_day"\) \{\n      for \(let i = 0; i < SEASON_GROUND_SPOTS\.length/);
  assert.match(src, /if \(floor === 1 && \(weather === "rainy_day" \|\| weather === "snowy_day"\)\n      && !document\.documentElement\.classList\.contains\("tv2-reduce-fx"\) && !reducedMotionMq\?\.matches\) \{\n      weatherFall\(/);
  // 성기게: 권장 범위의 적은 쪽, 매장 지붕 안쪽 제외, 프레임 안에서 new 없음
  const fall = src.slice(src.indexOf("function weatherFall("), src.indexOf("/** 계절 바닥 흩뿌림 자리"));
  assert.ok(!/new /.test(fall));
  assert.match(fall, /overShop\(x, z\)/);
  assert.match(fall, /overShop\(x - back, z - back\)/); // 화면상 매장 위에 겹쳐 보이는 알도 뺀다
  const m = src.match(/rain: \{ count: (\d+), speed: ([\d.]+)[^}]*\},\n  snow: \{ count: (\d+), speed: ([\d.]+)/);
  assert.ok(m && +m[1] <= 65 && +m[3] <= 50 && +m[4] <= 1.6, "비 ≤65, 눈 ≤50개, 눈 느리게");
});

test("보도블록: 인도·골목은 보도블록 무늬 재질, 옛 줄눈 상자 없음, 점자블록은 횡단보도 앞 4곳", () => {
  const src = readFileSync(new URL("../public/tycoon-renderer.js", import.meta.url), "utf8");
  assert.match(src, /for \(const r of STREET\.walks\) rect\(r, wx \? wx\.walk : "#EFE6DC", -0\.12, 0\.24, "paverWalk"\)/);
  assert.match(src, /for \(const r of STREET\.alleys\) rect\(r, "#E6DBD0", -0\.1, 0\.2, "paverAlley"\)/);
  assert.ok(!src.includes('b.add("box", "std", "#E2D6CA", x, y0 + 0.005, 20.4'), "옛 보도 줄눈 상자 제거");
  assert.ok(!src.includes("// 안길 줄눈"), "옛 안길 줄눈 상자 제거");
  const pads = src.slice(src.indexOf("const TACTILE_PADS"), src.indexOf("]);", src.indexOf("const TACTILE_PADS")));
  assert.equal((pads.match(/\{ x0:/g) || []).length, 4);
  // 무늬는 셰이더에서 월드 x·z 로 반복(2×2 단위), 윗면에만. 텍스처는 shared() 에서 한 번만
  assert.match(src, /if \(N\.y > 0\.5\) baseCol \*= texture2D\(uGround, vWorldPos\.xz \* 0\.5\)/);
  assert.match(src, /paverWalk: createGroundTileTexture\(drawPaverTile, PAVER_LOOK\.walk\)/);
  assert.ok(!/Math\.random/.test(src.slice(src.indexOf("function drawPaverTile"), src.indexOf("function createGroundTileTexture"))));
});

test("건물 옆 틈 포장: 골목 보도블록으로, 건물·차도와 겹치지 않음", async () => {
  const { STREET } = await import("../public/tycoon-renderer.js");
  const src = readFileSync(new URL("../public/tycoon-renderer.js", import.meta.url), "utf8");
  assert.match(src, /for \(const r of LOT_SIDE_PAVES\) rect\(r, "#E6DBD0", -0\.1, 0\.2, "paverAlley"\)/);
  const body = src.slice(src.indexOf("const LOT_SIDE_PAVES"), src.indexOf("]);", src.indexOf("const LOT_SIDE_PAVES")));
  const rects = [...body.matchAll(/\{ x0: (-?[\d.]+), x1: (-?[\d.]+), z0: (-?[\d.]+), z1: (-?[\d.]+) \}/g)].map((m) => m.slice(1).map(Number));
  assert.ok(rects.length >= 10);
  const overlap = (a, r) => a[0] < r.x1 - 0.01 && a[1] > r.x0 + 0.01 && a[2] < r.z1 - 0.01 && a[3] > r.z0 + 0.01;
  for (const a of rects) {
    assert.ok(a[0] < a[1] && a[2] < a[3]);
    for (const r of [...STREET.lots, ...STREET.roads, STREET.store]) assert.ok(!overlap(a, r), `${a} 가 ${r.id || "매장"} 과 겹침`);
  }
});

test("골목 소품: 4종 모두 정의, 자리는 건물·차도·매장 밖이고 5곳 이하", async () => {
  const { STREET } = await import("../public/tycoon-renderer.js");
  const src = readFileSync(new URL("../public/tycoon-renderer.js", import.meta.url), "utf8");
  for (const id of ["flower_bed", "bike_rack", "recycle_bins", "ac_units"]) assert.match(src, new RegExp(`  ${id}\\(b, cx, cz, season, o\\) \\{`));
  const body = src.slice(src.indexOf("const ALLEY_SPOTS"), src.indexOf("]);", src.indexOf("const ALLEY_SPOTS")));
  const spots = [...body.matchAll(/id: "(\w+)", x: (-?[\d.]+), z: (-?[\d.]+)/g)].map((m) => [m[1], +m[2], +m[3]]);
  assert.ok(spots.length >= 4 && spots.length <= 5, "넓은 틈 몇 곳에만 (산만하지 않게)");
  const inside = (x, z, r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1;
  for (const [id, x, z] of spots) {
    for (const r of [...STREET.lots, ...STREET.roads, ...STREET.walks, STREET.store]) assert.ok(!inside(x, z, r), `${id} (${x},${z}) 가 ${r.id || "매장"} 안`);
  }
});
