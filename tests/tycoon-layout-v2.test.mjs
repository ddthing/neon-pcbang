// 12-06 구역 배치 정리: 구역 사이 통로 2칸 통일 · 매점 먹자리 · 주방 ㄷ자 · 옛 세이브 이전
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  ZONES, COUNTER_BOX, ENTRANCE, KITCHEN_ANCHOR, SNACK_HALL, FIXED_OBSTACLES, createCleanState, getStateNavGrid,
  furniturePlacementIssue,
} from "../public/tycoon-engine.mjs";
import { findPath, isWalkablePixel } from "../public/tycoon-pathfind.mjs";
import { LEGACY_ZONE_RECTS, migrateZoneLayout, normalizeV3 } from "../public/tycoon-save.mjs";

const overlap1d = (a0, a1, b0, b1) => Math.min(a1, b1) - Math.max(a0, b0);

test("구역 경계는 16px 칸에 맞고, 이웃한 구역 사이 통로는 전부 2칸(32px)", () => {
  const rects = Object.fromEntries(ZONES.map((z) => [z.id, z.rect]));
  for (const r of Object.values(rects)) for (const k of ["x", "y", "w", "h"]) assert.equal(r[k] % 16, 0, JSON.stringify(r));
  const gaps = [];
  const list = [...ZONES.map((z) => [z.id, z.rect]), ["counter", COUNTER_BOX]];
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const [an, a] = list[i], [bn, b] = list[j];
    if (overlap1d(a.y, a.y + a.h, b.y, b.y + b.h) > 0) {
      const g = b.x >= a.x + a.w ? b.x - (a.x + a.w) : a.x >= b.x + b.w ? a.x - (b.x + b.w) : null;
      if (g != null && g < 64) gaps.push([an, bn, g]);
    }
    if (overlap1d(a.x, a.x + a.w, b.x, b.x + b.w) > 0) {
      const g = b.y >= a.y + a.h ? b.y - (a.y + a.h) : a.y >= b.y + b.h ? a.y - (b.y + b.h) : null;
      if (g != null && g < 64) gaps.push([an, bn, g]);
    }
  }
  assert.ok(gaps.length >= 9, `이웃 통로 수 ${gaps.length}`);
  for (const [a, b, g] of gaps) assert.equal(g, 32, `${a}↔${b} 통로 ${g}px`);
});

test("모든 좌석(증설 자리 포함)의 책상·손님 자리가 자기 구역 안에 있다", () => {
  for (const z of ZONES) {
    const r = z.rect;
    for (const s of [...z.seats, ...(z.extraSeats || [])]) {
      for (const [x, y] of [[s.x, s.y], [s.deskX, s.deskY]]) {
        assert.ok(x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h, `${s.id} (${x},${y})`);
      }
    }
  }
});

test("먹자리 고정 소품은 먹자리·주방 안에만 있고 구역·통로를 막지 않는다", () => {
  const inside = (o, r) => o.x >= r.x && o.y >= r.y && o.x + o.w <= r.x + r.w && o.y + o.h <= r.y + r.h;
  const kitchen = { ...COUNTER_BOX, h: SNACK_HALL.y + SNACK_HALL.h - COUNTER_BOX.y };
  for (const ob of FIXED_OBSTACLES) {
    if (ob.id === "arcade_row") continue;
    assert.ok(inside(ob, SNACK_HALL) || inside(ob, kitchen), ob.id);
    for (const z of ZONES) assert.ok(overlap1d(ob.x, ob.x + ob.w, z.rect.x, z.rect.x + z.rect.w) <= 0 || overlap1d(ob.y, ob.y + ob.h, z.rect.y, z.rect.y + z.rect.h) <= 0, `${ob.id} ↔ ${z.id}`);
  }
});

test("모든 구역을 열어도 입구에서 모든 좌석·조리 위치·먹자리 가운데까지 길이 있고, 소품 위는 못 지나간다", () => {
  const s = createCleanState();
  s.unlockedZones = ZONES.map((z) => z.id);
  s.placedFurniture = [];
  const grid = getStateNavGrid(s);
  const goals = [
    ...ZONES.flatMap((z) => [...z.seats, ...(z.extraSeats || [])].map((st) => [st.id, st.x, st.y])),
    ["kitchen", KITCHEN_ANCHOR.x, KITCHEN_ANCHOR.y],
    ["hall", 712, 430],
  ];
  for (const [id, x, y] of goals) {
    const path = findPath(grid, ENTRANCE.x, ENTRANCE.y, x, y);
    assert.ok(path && path.length, `길 없음: ${id}`);
  }
  for (const ob of FIXED_OBSTACLES) assert.equal(isWalkablePixel(grid, ob.x + ob.w / 2, ob.y + ob.h / 2), false, ob.id);
  // 먹자리 테이블·바 위로는 가구도 못 놓는다
  assert.equal(furniturePlacementIssue(s, "paw_trail", 41, 24), "fixture");
  assert.equal(furniturePlacementIssue(s, "paw_trail", 44, 21), "fixture");
});

test("옛 배치 세이브: 구역 안 가구는 구역과 함께 옮기고, 소품 자리 가구는 옆 빈칸으로, 앉은 손님은 새 좌석으로", () => {
  const s = createCleanState();
  s.unlockedZones = ZONES.map((z) => z.id);
  s.gold = 0;
  // 커플존(옛 x 612~776) 안 화분 → +12px ≈ 1칸 오른쪽. 먹자리 바 자리(옛 빈 바닥)에 놓였던 러그 → 옆으로
  s.placedFurniture = [
    { uid: "a", itemId: "plant_pot", tx: 40, ty: 17, paidGold: 55 },
    { uid: "b", itemId: "bear_rug", tx: 44, ty: 21, paidGold: 60 },
  ];
  const cp = ZONES.find((z) => z.id === "couple").seats[0];
  s.customers = [{ id: 1, seatId: cp.id, state: "sitting", x: cp.x - 12, y: cp.y - 6, path: [{ x: 1, y: 1 }] }];
  const raw = JSON.parse(JSON.stringify(s));
  delete raw.layoutV;
  const out = normalizeV3(raw);
  assert.equal(out.layoutV, 2);
  const a = out.placedFurniture.find((f) => f.uid === "a");
  assert.deepEqual([a.tx, a.ty], [41, 17]);
  const b = out.placedFurniture.find((f) => f.uid === "b");
  if (b) assert.equal(furniturePlacementIssue({ ...out, placedFurniture: out.placedFurniture.filter((f) => f.uid !== "b") }, "bear_rug", b.tx, b.ty), null);
  else assert.equal(out.gold, 60, "자리가 없으면 산 값 환불");
  assert.deepEqual([out.customers[0].x, out.customers[0].y], [cp.x, cp.y]);
  assert.ok(out.meta.layoutNotice && out.meta.layoutNotice.moved >= 1);
  // 한 번 옮긴 세이브는 다시 옮기지 않는다
  const again = normalizeV3(JSON.parse(JSON.stringify(out)));
  assert.deepEqual(again.placedFurniture.map((f) => [f.uid, f.tx, f.ty]), out.placedFurniture.map((f) => [f.uid, f.tx, f.ty]));
});

test("옛 구역 좌표 표는 이전용으로만 남고, 새 세이브는 layoutV 2 로 시작한다", () => {
  assert.equal(createCleanState().layoutV, 2);
  assert.deepEqual(Object.keys(LEGACY_ZONE_RECTS).sort(), ZONES.map((z) => z.id).sort());
  const s = createCleanState();
  assert.deepEqual(migrateZoneLayout(s), { moved: 0, refunded: 0 }, "새 배치 가구(입구 러그·화분)는 그대로");
});

test("렌더러: 먹자리·주방 ㄷ자는 항상 그리고 시안 플래그는 남지 않는다", () => {
  const src = readFileSync(new URL("../public/tycoon-renderer.js", import.meta.url), "utf8");
  const eng = readFileSync(new URL("../public/tycoon-engine.mjs", import.meta.url), "utf8");
  assert.ok(!/layout_b|snack_a|LAYOUT_B|SNACK_LOUNGE_A/.test(src + eng));
  assert.match(src, /snackLounge\(b, FIXED_PROP\)/);
  assert.match(src, /주방을 ㄷ자로 막는다/);
  assert.match(src, /GUILD_TABLE = Object\.freeze\(\{ x: 304, y: 306/);
});
