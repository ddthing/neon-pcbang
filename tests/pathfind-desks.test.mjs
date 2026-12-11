// 캐릭터가 PC 책상을 뚫고 지나감 (12-11 노션, 뮤즈 원인: 길찾기 격자가 책상을 안 막음)
import test from "node:test";
import assert from "node:assert/strict";
import { ZONES, getStateNavGrid, ENTRANCE, KITCHEN_ANCHOR, COUNTER_CHECKOUT_POINT, activeZoneSeats } from "../public/tycoon-engine.mjs";
import { findPath, isWalkablePixel, deskRects, navGridKey } from "../public/tycoon-pathfind.mjs";

const fullState = (exp) => ({
  unlockedZones: ZONES.map((z) => z.id),
  seatExpansions: Object.fromEntries(ZONES.map((z) => [z.id, exp])),
  placedFurniture: [],
});

function walk(from, path, each) {
  let prev = from;
  path.forEach((p, i) => {
    const L = Math.hypot(p.x - prev.x, p.y - prev.y) || 1;
    for (let t = 0; t <= L; t += 2) each(prev.x + ((p.x - prev.x) * t) / L, prev.y + ((p.y - prev.y) * t) / L, i, L - t, t);
    prev = p;
  });
}

test("책상 판은 길찾기 장애물이고, 어느 좌석에서 어느 좌석으로 가도 책상을 가로지르지 않는다", () => {
  for (const exp of [0, 9]) {
    const state = fullState(exp);
    const grid = getStateNavGrid(state);
    const seats = ZONES.flatMap((z) => activeZoneSeats(state, z));
    const desks = deskRects(seats.filter((s) => !s.id.startsWith("gd-"))).map((d) => ({ x: d.x + 3, y: d.y + 3, w: d.w - 6, h: d.h - 6 }));
    for (const d of desks) assert.equal(isWalkablePixel(grid, d.x + d.w / 2, d.y + d.h / 2), false, "책상 한가운데는 막힘");
    let crossings = 0;
    for (const a of [ENTRANCE, KITCHEN_ANCHOR, COUNTER_CHECKOUT_POINT, ...seats]) {
      for (const s of seats) {
        if (a === s) continue;
        walk(a, findPath(grid, a.x, a.y, s.x, s.y), (x, y) => {
          if (desks.some((d) => x > d.x && x < d.x + d.w && y > d.y && y < d.y + d.h)) crossings++;
        });
      }
    }
    assert.equal(crossings, 0, `증설 ${exp}: 책상을 지나는 경로 없음`);
  }
});

test("책상을 막아도 해금 조합마다 모든 좌석에 막힌 칸을 지나지 않고 걸어갈 수 있다", () => {
  const ids = ZONES.map((z) => z.id).filter((i) => i !== "starter");
  for (let mask = 0; mask < 1 << ids.length; mask++) {
    for (const exp of [0, 9]) {
      const un = ["starter", ...ids.filter((_, i) => mask & (1 << i))];
      const state = { unlockedZones: un, seatExpansions: Object.fromEntries(un.map((i) => [i, exp])), placedFurniture: [] };
      const grid = getStateNavGrid(state);
      for (const z of ZONES) {
        if (!un.includes(z.id)) continue;
        for (const s of activeZoneSeats(state, z)) {
          for (const a of [ENTRANCE, KITCHEN_ANCHOR]) {
            const path = findPath(grid, a.x, a.y, s.x, s.y);
            walk(a, path, (x, y, i, left, t) => {
              if ((i === path.length - 1 && left < 14) || (i === 0 && t < 14)) return;
              assert.ok(isWalkablePixel(grid, x, y), `${un.join(",")} 증설${exp} ${s.id}`);
            });
          }
        }
      }
    }
  }
});

test("좌석 증설이 바뀌면 길찾기 격자도 새로 만든다 (새 책상 반영)", () => {
  assert.notEqual(navGridKey({ unlockedZones: ["starter"], seatExpansions: { starter: 0 } }), navGridKey({ unlockedZones: ["starter"], seatExpansions: { starter: 1 } }));
});
