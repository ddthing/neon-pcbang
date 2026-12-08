// 바닥·벽지 상점: 새 매장은 흰 바닥·흰 벽, 예전 매장은 그대로, 넓을수록 비싸고 카펫은 소음을 줄인다
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCleanState, computeDecorScore } from "../public/tycoon-engine.mjs";
import {
  FLOOR_STYLES, WALL_STYLES, interiorAreas, floorPrice, wallPrice, floorOf, wallOf, interiorDecor,
  buyFloor, buyWallpaper, normalizeInterior, legacyInterior, floorEmitMult,
} from "../public/tycoon-interior.mjs";
import { migrateSave, serializeSave } from "../public/tycoon-save.mjs";
import { computeNoise } from "../public/tycoon-noise.mjs";
import { SAVE_VERSION } from "../public/tycoon-balance.mjs";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");

test("a new shop starts plain: white floors everywhere, white walls, no interior decor", () => {
  const s = createCleanState();
  for (const a of interiorAreas()) assert.equal(floorOf(s, a.id), "plain", a.id);
  assert.equal(wallOf(s), "plain");
  assert.equal(interiorDecor(s), 0);
});

test("floor prices scale with area size (with a floor), plain is free", () => {
  const areas = interiorAreas();
  const big = areas.reduce((a, b) => (b.tiles > a.tiles ? b : a));
  const small = areas.reduce((a, b) => (b.tiles < a.tiles ? b : a));
  assert.ok(big.tiles > small.tiles);
  assert.ok(floorPrice("marble", big.id) > floorPrice("marble", small.id));
  assert.ok(floorPrice("marble", small.id) >= Math.round(4000 * 0.6 / 10) * 10);
  for (const a of areas) assert.equal(floorPrice("plain", a.id), 0);
  // 비쌀수록 데코 점수도 높다
  // (프리미엄 라인은 따로: 12-08 사용자 확정 가격 B — 바닥 2,500 · 벽 3,000)
  const baseF = FLOOR_STYLES.filter((f) => !f.premium), baseW = WALL_STYLES.filter((w) => !w.premium);
  for (let i = 1; i < baseF.length; i++) {
    assert.ok(baseF[i].price > baseF[i - 1].price && baseF[i].decor > baseF[i - 1].decor);
  }
  for (let i = 1; i < baseW.length; i++) assert.ok(wallPrice(baseW[i].id) > wallPrice(baseW[i - 1].id));
});

test("buying: locked zone / same style / no gold are refused; a purchase spends gold and raises decor", () => {
  const s = createCleanState();
  s.gold = 100_000;
  assert.equal(buyFloor(s, "vip", "wood").reason, "locked");
  assert.equal(buyFloor(s, "lobby", "nope").reason, "invalid");
  assert.equal(buyFloor(s, "lobby", "plain").reason, "same");
  const decor0 = computeDecorScore(s);
  const cost = floorPrice("herringbone", "lobby");
  const res = buyFloor(s, "lobby", "herringbone");
  assert.ok(res.ok);
  assert.equal(s.gold, 100_000 - cost);
  assert.equal(floorOf(s, "lobby"), "herringbone");
  assert.ok(computeDecorScore(s) > decor0);
  const w = buyWallpaper(s, "stars");
  assert.ok(w.ok);
  assert.equal(wallOf(s), "stars");
  assert.equal(buyWallpaper(s, "stars").reason, "same");
  s.gold = 0;
  assert.equal(buyFloor(s, "starter", "marble").reason, "gold");
  assert.ok(buyFloor(s, "lobby", "plain").ok, "going back to plain is free");
});

test("decor is a tile-weighted average over open areas plus the wallpaper", () => {
  const s = createCleanState();
  s.interior = { floors: { vip: "marble" }, wall: "plain" };
  assert.equal(interiorDecor(s), 0, "a locked zone's floor does not count");
  s.interior.floors = {};
  for (const a of interiorAreas()) s.interior.floors[a.id] = "wood";
  s.unlockedZones = interiorAreas().filter((a) => a.id !== "lobby").map((a) => a.id);
  assert.equal(interiorDecor(s), 10);
  s.interior.wall = "panel";
  assert.equal(interiorDecor(s), 30);
});

test("carpet makes a zone 15% quieter", () => {
  const s = createCleanState();
  assert.equal(floorEmitMult(s, "starter"), 1);
  s.interior.floors.starter = "carpet";
  assert.equal(floorEmitMult(s, "starter"), 0.85);
  // 실제 소음 계산에서도 반영
  s.customers = [{ uid: 1, state: "sitting", seatId: "st-0", game: "aos" }, { uid: 2, state: "sitting", seatId: "st-1", game: "aos" }];
  const e1 = computeNoise(s).starter.emit;
  s.interior.floors.starter = "wood";
  const e0 = computeNoise(s).starter.emit;
  assert.ok(e0 > 0);
  assert.ok(Math.abs(e1 / e0 - 0.85) < 1e-9);
  assert.match(read("public/tycoon-noise.mjs"), /floorEmitMult\(state, z\.id\)/);
});

test("saves: old saves keep their look, junk is cleaned, new state round-trips", () => {
  assert.deepEqual(normalizeInterior(undefined), legacyInterior());
  const legacy = legacyInterior();
  assert.equal(legacy.wall, "pastel");
  for (const a of interiorAreas()) assert.equal(legacy.floors[a.id], "pastel");
  assert.deepEqual(normalizeInterior({ floors: { lobby: "marble", nowhere: "wood", starter: "gold" }, wall: "neon" }), { floors: { lobby: "marble" }, wall: "plain", lights: {} });

  const s = createCleanState();
  s.gold = 50_000;
  buyFloor(s, "starter", "terrazzo");
  buyWallpaper(s, "dots");
  const back = migrateSave(JSON.parse(serializeSave(s))).state;
  assert.equal(floorOf(back, "starter"), "terrazzo");
  assert.equal(wallOf(back), "dots");

  const old = JSON.parse(serializeSave(createCleanState()));
  delete old.interior;
  assert.equal(old.version, SAVE_VERSION);
  const oldBack = migrateSave(old).state;
  assert.equal(floorOf(oldBack, "lobby"), "pastel");
  assert.equal(wallOf(oldBack), "pastel");
});

test("renderer and UI: floors and walls follow state, the build sheet sells them", () => {
  const r = read("public/tycoon-renderer.js");
  assert.match(r, /lobbyFloor\(b, displayedFloor\("lobby"\)/);
  assert.match(r, /preview\?\.areaId === id \? preview.styleId : floorOf\(state, id\)/);
  assert.match(r, /zoneFloor\(b, z\.rect, displayedFloor\(z\.id\)/);
  assert.match(r, /shellWalls\([^)]*wallOf\(state\)\)/);
  assert.match(r, /const fl = state\.interior\?\.floors;[\s\S]{0,180}floorKey/);
  assert.match(r, /\$\{wallOf\(state\)\}:\$\{floorKey\}/, "static rebuild key includes the interior");
  for (const f of FLOOR_STYLES) if (!["plain", "pastel", "carpet"].includes(f.id)) assert.ok(r.includes(`${f.id}: {`), `FLOOR_LOOK.${f.id}`);
  for (const w of WALL_STYLES) assert.ok(new RegExp(`\\b${w.id}: \\{`).test(r), `WALL_LOOK.${w.id}`);
  const ui = read("public/tycoon-v2.js");
  assert.match(ui, /renderInteriorShop\(body\)/);
  assert.match(ui, /buyFloor\(state, areaId, styleId\)/);
  assert.match(ui, /buyWallpaper\(state, styleId\)/);
});
