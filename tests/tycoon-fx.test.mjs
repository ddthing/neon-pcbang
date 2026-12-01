import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { inflateSync } from "node:zlib";
import {
  createCleanState, unlockZone, resolveSeatAction, talkToNpc, giftNpc, stepSimulation,
  getSeatDef, ZONES, STOVE_POINT, TOWN_CHARACTERS,
} from "../public/tycoon-engine.mjs";
import { createFxLayer, FX_TRIGGERS, FX_SHEETS } from "../public/tycoon-fx.js";

const root = new URL("../", import.meta.url);
const PALETTE = JSON.parse(readFileSync(new URL("art/palette/palette.json", root), "utf8")).colors.map((c) => c.hex.toLowerCase());

const fxEvents = (state) => state.events.filter((e) => e.fx);
const tick = () => new Promise((r) => setTimeout(r, 0));

test("each game event raises exactly one effect trigger at a world position", () => {
  const seat = ZONES[0].seats[0];

  let s = createCleanState();
  s.seatStates[seat.id] = { occupantId: null, need: null, dirty: true };
  s.events = [];
  assert.equal(resolveSeatAction(s, seat.id).kind, "clean");
  assert.deepEqual(fxEvents(s).map((e) => e.fx), ["clean"]);

  s = createCleanState();
  s.seatStates[seat.id] = { occupantId: "c1", need: "order", recipeId: "cup_ramen", vip: false };
  s.events = [];
  assert.equal(resolveSeatAction(s, seat.id).kind, "order");
  assert.deepEqual(fxEvents(s).map((e) => [e.fx, e.x, e.y]), [["coin", seat.x, seat.y - 26]]);

  s = createCleanState();
  s.seatStates[seat.id] = { occupantId: "c1", need: "repair" };
  s.events = [];
  resolveSeatAction(s, seat.id);
  // v3: 수리는 수입이 아니므로 코인 대신 정리(반짝) 이펙트
  assert.deepEqual(fxEvents(s).map((e) => e.fx), ["clean"]);

  s = createCleanState();
  s.gold = 5000;
  s.events = [];
  const zone = ZONES.find((z) => z.cost > 0);
  assert.ok(unlockZone(s, zone.id).ok);
  const unlock = fxEvents(s);
  assert.equal(unlock.length, 1);
  assert.equal(unlock[0].fx, "unlock");
  assert.equal(unlock[0].x, zone.rect.x + zone.rect.w / 2);

  s = createCleanState();
  s.events = [];
  const npc = TOWN_CHARACTERS[0];
  assert.ok(talkToNpc(s, npc.id).firstToday);
  talkToNpc(s, npc.id); // second talk the same day: no second effect
  assert.deepEqual(fxEvents(s).map((e) => e.fx), ["heart"]);
  s.gold = 100;
  s.events = [];
  assert.ok(giftNpc(s, npc.id).ok);
  assert.deepEqual(fxEvents(s).map((e) => e.fx), ["heart"]);
});

test("customer needs raise steam at the stove or an alert over the seat", () => {
  const orig = Math.random;
  try {
    for (const [roll, want] of [[0.1, "steam"], [0.6, "alert"]]) {
      const s = createCleanState();
      const seat = ZONES[0].seats[0];
      s.events = [];
      s.customers = [{ uid: "c1", seatId: seat.id, x: seat.x, y: seat.y, state: "sitting", elapsed: 10, stayDuration: 20, needChecked: false, avatar: "000000" }];
      s.seatStates[seat.id] = { occupantId: "c1", need: null, dirty: false, progress: 0 };
      Math.random = () => roll;
      stepSimulation(s, 0.016, Date.now());
      Math.random = orig;
      const ev = fxEvents(s).filter((e) => e.fx === want);
      assert.equal(ev.length, 1, `${want} once`);
      if (want === "steam") assert.deepEqual([ev[0].x, ev[0].y], [STOVE_POINT.x, STOVE_POINT.y]);
      else assert.deepEqual([ev[0].x, ev[0].y], [getSeatDef(seat.id).x, getSeatDef(seat.id).y - 44]);
      assert.equal(ev[0].text, undefined, "fx-only events show no floating text");
    }
  } finally {
    Math.random = orig;
  }
});

test("fx layer plays every frame once at exactly 30 fps and halves frames for reduced motion", async () => {
  const meta = { frames: 30, frameSize: [8, 8], columns: 6, pivot: [4, 7], image: "x.png" };
  const loadSheet = async () => ({ meta, img: {} });
  for (const [reduced, expectFrames] of [[false, 30], [true, 15]]) {
    const layer = createFxLayer({ loadSheet, reducedMotion: () => reduced });
    assert.equal(layer.spawn("coin", 100.4, 50.6), 1);
    await tick();
    let steps = 0;
    while (layer.activeCount && steps < 200) { layer.update(1000 / 60); steps++; }
    // 60 fps ticks: two per effect frame
    assert.equal(steps, expectFrames * 2, `reduced=${reduced}`);
  }
  const layer = createFxLayer({ loadSheet, reducedMotion: () => false });
  assert.equal(layer.spawn("not-an-effect", 0, 0), 0);
  assert.equal(layer.spawn("clean", 10, 10), 2);
});

test("fx layer draws at integer world pixels with smoothing off", async () => {
  const meta = { frames: 4, frameSize: [10, 12], columns: 2, pivot: [5, 11], image: "x.png" };
  const layer = createFxLayer({ loadSheet: async () => ({ meta, img: "IMG" }), reducedMotion: () => false });
  layer.spawn("heart", 100.6, 40.2);
  await tick();
  layer.update(1000 / 30 * 3); // frame 3 -> column 1, row 1
  const calls = [];
  const ctx = { imageSmoothingEnabled: true, drawImage: (...a) => calls.push([ctx.imageSmoothingEnabled, ...a]) };
  layer.draw(ctx);
  assert.deepEqual(calls, [[false, "IMG", 10, 12, 10, 12, 101 - 5, 40 - 11, 10, 12]]);
  assert.equal(ctx.imageSmoothingEnabled, true, "restores the caller's smoothing flag");
});

function readIndexedPng(buf) {
  let off = 8, w, h, plte, trns, idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off), type = buf.toString("ascii", off + 4, off + 8), data = buf.subarray(off + 8, off + 8 + len);
    if (type === "IHDR") { w = data.readUInt32BE(0); h = data.readUInt32BE(4); assert.equal(data[9], 3, "indexed colour"); }
    if (type === "PLTE") plte = data;
    if (type === "tRNS") trns = data;
    if (type === "IDAT") idat.push(data);
    off += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat));
  return { w, h, plte, trns, raw };
}

test("every pixelfx sheet is on the house palette with binary alpha, credited, and small", () => {
  let total = 0;
  for (const trig of Object.values(FX_TRIGGERS)) for (const name of trig) assert.ok(FX_SHEETS.includes(name));
  for (const name of FX_SHEETS) {
    const dir = new URL(`public/assets/fx/pfx/${name}/`, root);
    const meta = JSON.parse(readFileSync(new URL("fx.json", dir), "utf8"));
    assert.equal(meta.fps, 30);
    assert.equal(meta.alpha, "binary");
    const credits = new URL("CREDITS.txt", dir);
    assert.ok(existsSync(credits), `${name}/CREDITS.txt`);
    assert.match(readFileSync(credits, "utf8"), /pixelfx by Patch \(MIT\)/);
    const file = new URL(meta.image, dir);
    total += statSync(file).size;
    const { w, h, plte, trns, raw } = readIndexedPng(readFileSync(file));
    assert.equal(w, meta.columns * meta.frameSize[0]);
    assert.equal(h, Math.ceil(meta.frames / meta.columns) * meta.frameSize[1]);
    // index 0 fully transparent, every other entry opaque and from the 16-colour palette
    assert.deepEqual([...trns], [0]);
    for (let i = 3; i < plte.length; i += 3) {
      const hex = "#" + [...plte.subarray(i, i + 3)].map((v) => v.toString(16).padStart(2, "0")).join("");
      assert.ok(PALETTE.includes(hex), `${name}: ${hex} is off-palette`);
    }
    const maxIndex = plte.length / 3 - 1;
    for (let y = 0; y < h; y++) {
      assert.equal(raw[y * (w + 1)], 0, "filter none");
      for (let x = 0; x < w; x++) assert.ok(raw[y * (w + 1) + 1 + x] <= maxIndex);
    }
  }
  assert.ok(total < 1024 * 1024, `effect sheets are ${total} bytes`);
});

test("pixelfx credit is shown in the page and the settings sheet", () => {
  const html = readFileSync(new URL("app/cafe.html", root), "utf8");
  const v2 = readFileSync(new URL("public/tycoon-v2.js", root), "utf8");
  assert.match(html, /pixelfx<\/a> by Patch \(MIT\)/);
  assert.match(v2, /pixelfx<\/a> by Patch \(MIT\)/);
  assert.match(readFileSync(new URL("README.md", root), "utf8"), /pixelfx\]\([^)]+\) by Patch \(MIT\)/);
});
