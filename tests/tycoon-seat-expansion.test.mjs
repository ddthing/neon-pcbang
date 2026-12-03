// 좌석 열 배치 + 좌석 증설 (2석씩 구매 · 손님 유입 보너스 · 좌석당 유지비 · 세이브)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  createCleanState, ZONES, getSeatDef, getUnlockedSeats, maxGuests, canPlaceFurniture, placeFurniture,
  zoneSeatSlots, activeZoneSeats, seatExpansionInfo, seatExpansionLevel, expandZoneSeats, totalSeatExpansions,
} from "../public/tycoon-engine.mjs";
import { BALANCE } from "../public/tycoon-balance.mjs";
import { computeFixedCosts } from "../public/tycoon-economy.mjs";
import { spawnRateMult } from "../public/tycoon-pricing.mjs";
import { normalizeV3 } from "../public/tycoon-save.mjs";

const SE = BALANCE.seatExpansion;
const footprint = (s) => {
  // 책상 + 의자 쪽 (엔진 px). 세로 책상 20×32, 가로 32×24
  const vertical = s.dir === "left" || s.dir === "right";
  const w = vertical ? 20 : 32, h = vertical ? 32 : 24;
  if (s.dir === "down") return { x: s.deskX, y: s.deskY - 16, w, h: h + 16 };
  if (s.dir === "up") return { x: s.deskX, y: s.deskY, w, h: h + 16 };
  if (s.dir === "right") return { x: s.deskX - 16, y: s.deskY, w: w + 16, h };
  return { x: s.deskX, y: s.deskY, w: w + 16, h };
};
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

test("seat rows: every slot (base + expansion) sits inside its zone, no two seats overlap, ids are unique", () => {
  const ids = new Set();
  for (const z of ZONES) {
    const slots = zoneSeatSlots(z);
    for (const s of slots) {
      assert.ok(!ids.has(s.id), `unique id ${s.id}`);
      ids.add(s.id);
      assert.equal(getSeatDef(s.id)?.zoneId, z.id, `${s.id} resolves to ${z.id}`);
      const f = footprint(s);
      const r = z.rect;
      assert.ok(f.x >= r.x + 2 && f.y >= r.y + 2 && f.x + f.w <= r.x + r.w - 2 && f.y + f.h <= r.y + r.h - 2, `${s.id} inside ${z.id} rails ${JSON.stringify(f)}`);
    }
    for (let i = 0; i < slots.length; i++) {
      for (let j = i + 1; j < slots.length; j++) {
        if (z.id === "guild") continue; // 원형 테이블은 렌더러가 따로 배치
        assert.ok(!overlap(footprint(slots[i]), footprint(slots[j])), `${slots[i].id} vs ${slots[j].id}`);
      }
    }
  }
  // 기본 31석은 그대로, 증설하면 최대 63석
  assert.equal(ZONES.reduce((a, z) => a + z.seats.length, 0), 31);
  assert.equal(ZONES.reduce((a, z) => a + zoneSeatSlots(z).length, 0), 63);
  assert.equal(ZONES.find((z) => z.id === "guild").extraSeats.length, 0, "round table: no expansion");
  for (const z of ZONES) assert.equal(z.extraSeats.length % SE.perStep, 0, `${z.id} expands in pairs`);
});

test("seat expansion: buy 2 seats at a time, price grows, max level, locked zones and gold are checked", () => {
  const s = createCleanState();
  s.gold = 100_000;
  assert.equal(expandZoneSeats(s, "solo").reason, "locked");
  const info0 = seatExpansionInfo(s, "starter");
  assert.equal(info0.cost, SE.unit.starter);
  assert.equal(info0.seats.length, 2);
  const seatsBefore = getUnlockedSeats(s).length;
  const capBefore = maxGuests(s);
  const r = expandZoneSeats(s, "starter");
  assert.equal(r.ok, true);
  assert.equal(s.gold, 100_000 - SE.unit.starter);
  assert.equal(getUnlockedSeats(s).length, seatsBefore + 2);
  assert.ok(maxGuests(s) >= capBefore, "cap never drops");
  assert.deepEqual(activeZoneSeats(s, ZONES[0]).slice(-2).map((x) => x.id), info0.seats.map((x) => x.id), "the previewed pair is what you get");
  assert.equal(seatExpansionInfo(s, "starter").cost, Math.round(SE.unit.starter * (1 + SE.growth)));
  // 끝까지
  while (!seatExpansionInfo(s, "starter").maxed) assert.equal(expandZoneSeats(s, "starter").ok, true);
  assert.equal(activeZoneSeats(s, ZONES[0]).length, zoneSeatSlots(ZONES[0]).length);
  assert.equal(expandZoneSeats(s, "starter").reason, "max");
  // 골드 부족
  const p = createCleanState();
  p.gold = 10;
  assert.equal(expandZoneSeats(p, "starter").reason, "gold");
  assert.equal(seatExpansionLevel(p, "starter"), 0);
});

test("seat expansion: more seats raise arrivals and per-seat upkeep; the guild has nothing to buy", () => {
  const s = createCleanState();
  s.gold = 100_000;
  const rate0 = spawnRateMult(s, s.unlockedZones);
  const fixed0 = computeFixedCosts(s);
  expandZoneSeats(s, "starter");
  expandZoneSeats(s, "starter");
  assert.equal(totalSeatExpansions(s), 2);
  assert.ok(Math.abs(spawnRateMult(s, s.unlockedZones) / rate0 - (1 + 2 * SE.spawnPerStep)) < 1e-9);
  const fixed1 = computeFixedCosts(s);
  assert.ok(fixed1.maint > fixed0.maint && fixed1.powerBase > fixed0.powerBase, "4 more seats cost upkeep");
  s.unlockedZones.push("guild");
  assert.equal(seatExpansionInfo(s, "guild").maxed, true);
  assert.equal(expandZoneSeats(s, "guild").reason, "max");
});

test("seat expansion: furniture cannot be placed on future seat spots, and an old save with furniture there blocks the purchase", () => {
  const s = createCleanState();
  s.gold = 100_000;
  const next = seatExpansionInfo(s, "starter").seats[0];
  const tx = Math.floor((next.deskX + 8) / 16), ty = Math.floor((next.deskY + 8) / 16);
  assert.equal(canPlaceFurniture(s, "plant_pot", tx, ty), false, "future seat spot is reserved");
  assert.equal(placeFurniture(s, "plant_pot", tx, ty).ok, false);
  // 예전 세이브: 그 자리에 이미 화분이 있다
  s.placedFurniture.push({ uid: "old-1", itemId: "plant_pot", tx, ty });
  const res = expandZoneSeats(s, "starter");
  assert.equal(res.ok, false);
  assert.equal(res.reason, "blocked");
  assert.equal(res.uid, "old-1");
  assert.equal(s.gold, 100_000, "nothing spent");
});

test("seat expansion: saves keep the level, drop junk, and old saves start at 0", () => {
  const s = createCleanState();
  s.gold = 5_000;
  expandZoneSeats(s, "starter");
  const round = normalizeV3(JSON.parse(JSON.stringify(s)));
  assert.equal(seatExpansionLevel(round, "starter"), 1);
  const old = JSON.parse(JSON.stringify(createCleanState()));
  delete old.seatExpansions;
  assert.deepEqual(normalizeV3(old).seatExpansions, {});
  const junk = JSON.parse(JSON.stringify(createCleanState()));
  junk.seatExpansions = { starter: "abc", solo: -3, vip: 2, island: 999 };
  assert.deepEqual(normalizeV3(junk).seatExpansions, { vip: 2 });
});

test("seat expansion UI: build sheet button, map badge and ghost preview all route to the same purchase", () => {
  const v2 = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  const r3 = readFileSync(new URL("../public/tycoon-renderer.js", import.meta.url), "utf8");
  assert.match(v2, /hit\?\.kind === "seat-expand"[\s\S]{0,80}tryExpandSeats\(hit\.zoneId/);
  assert.match(v2, /function tryExpandSeats\(zoneId[\s\S]{0,120}expandZoneSeats\(state, zoneId\)/);
  assert.match(r3, /function expansionSlots\(b, state, zone, accent\)/);
  assert.match(r3, /badge\(`seatx:\$\{zone\.id\}`[\s\S]{0,260}click: \{ kind: "seat-expand", zoneId: zone\.id \}/);
  // 렌더러는 산 좌석만 그린다 (activeZoneSeats) — 안 산 자리에 손님·모니터가 생기지 않게
  assert.ok((r3.match(/activeZoneSeats\(state, zone\)/g) || []).length >= 3);
});
