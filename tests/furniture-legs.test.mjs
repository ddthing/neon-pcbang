// 이젤·삼각대처럼 기울여 세운 다리는 위로 갈수록 가운데로 모여야 한다 (12-08 사용자 지적: 위가 벌어진 ∨ 다리)
import test from "node:test";
import assert from "node:assert/strict";
import { FURNITURE_MODELS } from "../public/tycoon-furniture-models.mjs";

const K = { PALETTE: new Proxy({}, { get: () => "#ffffff" }), boxAt() {}, softShadow() {}, plant() {} };
// compose 의 Euler "YXZ" (R = Ry·Rx·Rz) 로 (0,1,0) 을 돌린 방향
function up(ry, rx, rz) {
  let x = -Math.sin(rz), y = Math.cos(rz), z = 0;
  [y, z] = [y * Math.cos(rx) - z * Math.sin(rx), y * Math.sin(rx) + z * Math.cos(rx)];
  [x, z] = [x * Math.cos(ry) + z * Math.sin(ry), -x * Math.sin(ry) + z * Math.cos(ry)];
  return [x, y, z];
}

test("이젤·삼각대 다리는 위가 모인다", () => {
  const ids = ["anniv_open100", "anniv_guests1000", "anniv_regular365", "anniv_national365", "dex_menu", "dex_title", "rk_landmark_ring_booth"];
  for (const id of ids) {
    const parts = [];
    const b = { add: (s, m, c, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) => parts.push({ s, x, z, sx, sy, sz, ry, rx, rz }) };
    FURNITURE_MODELS[id](b, 0, 0, 1, 1, "std", "plush", K, 0);
    const legs = parts.filter((p) => p.s === "cyl" && p.sy >= 0.5 && p.sy > 5 * p.sx && (Math.abs(p.rx) > 0.05 || Math.abs(p.rz) > 0.05));
    assert.ok(legs.length >= 3, `${id}: 기울인 다리 ${legs.length}개`);
    const mx = legs.reduce((a, p) => a + p.x, 0) / legs.length, mz = legs.reduce((a, p) => a + p.z, 0) / legs.length;
    for (const p of legs) {
      const [ux, , uz] = up(p.ry, p.rx, p.rz), h = p.sy / 2;
      const top = Math.hypot(p.x + ux * h - mx, p.z + uz * h - mz), bottom = Math.hypot(p.x - ux * h - mx, p.z - uz * h - mz);
      assert.ok(top < bottom, `${id}: (${p.x}, ${p.z}) 다리 위가 벌어짐`);
    }
  }
});
