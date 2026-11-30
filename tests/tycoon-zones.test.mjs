import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { ZONES } from "../public/tycoon-engine.mjs";
import { createZonePlates, revealOffset, REVEAL_MS } from "../public/tycoon-zones.js";

const root = new URL("../", import.meta.url);
const tick = () => new Promise((r) => setTimeout(r, 0));
const PALETTE = JSON.parse(readFileSync(new URL("art/palette/palette.json", root), "utf8")).colors.map((c) => c.hex.toLowerCase());

test("unlock reveal rises from below and lands within 0.6 s", () => {
  assert.equal(REVEAL_MS, 600);
  assert.equal(revealOffset(0, 248), 248);
  assert.ok(revealOffset(300, 248) > 0 && revealOffset(300, 248) < 248);
  assert.equal(revealOffset(600, 248), 0);
  assert.equal(revealOffset(5000, 248), 0);
  for (let t = 0; t < 600; t += 37) assert.equal(revealOffset(t, 248) % 1, 0, "integer pixels");
});

test("plates draw clipped to the zone rect, only zones unlocked during play animate", async () => {
  const meta = { scale: 2 };
  const plates = createZonePlates(["solo"], { load: async () => ({ meta, img: { width: 88, height: 124 } }) });
  await tick();
  const solo = ZONES.find((z) => z.id === "solo");
  const calls = [];
  const ctx = {
    imageSmoothingEnabled: true, save() {}, restore() {}, beginPath() {}, clip() {},
    rect: (...a) => calls.push(["rect", ...a]), drawImage: (...a) => calls.push(["img", ...a.slice(5)]),
  };
  plates.track(new Set(["starter", "solo"]), 0);     // already unlocked when the game loads: no reveal
  plates.draw(ctx, solo, 10);
  assert.deepEqual(calls.at(-1), ["img", solo.rect.x, solo.rect.y, 176, 248]);
  assert.deepEqual(calls.find((c) => c[0] === "rect"), ["rect", solo.rect.x, solo.rect.y, solo.rect.w, solo.rect.h]);

  const p2 = createZonePlates(["solo"], { load: async () => ({ meta, img: { width: 88, height: 124 } }) });
  await tick();
  p2.track(new Set(["starter"]), 0);
  p2.track(new Set(["starter", "solo"]), 1000);      // unlocked now
  calls.length = 0;
  p2.draw(ctx, solo, 1000);
  assert.equal(calls.at(-1)[2], solo.rect.y + solo.rect.h, "starts one rect-height below");
  p2.draw(ctx, solo, 1000 + REVEAL_MS);
  assert.equal(calls.at(-1)[2], solo.rect.y, "landed");
  assert.equal(p2.isRevealing("solo"), false);
});

function decodePng(buf) {
  let off = 8, w, h, ct, plte; const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off), type = buf.toString("ascii", off + 4, off + 8), d = buf.subarray(off + 8, off + 8 + len);
    if (type === "IHDR") { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; }
    if (type === "PLTE") plte = d;
    if (type === "IDAT") idat.push(d);
    off += 12 + len;
  }
  const bpp = ct === 2 ? 3 : ct === 6 ? 4 : 1, stride = w * bpp;
  const raw = inflateSync(Buffer.concat(idat)), out = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? out[y * stride + x - bpp] : 0, b = y ? out[(y - 1) * stride + x] : 0, c = x >= bpp && y ? out[(y - 1) * stride + x - bpp] : 0;
      const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      out[y * stride + x] = (line[x] + [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][f]) & 255;
    }
  }
  const colors = new Set();
  for (let i = 0; i < w * h; i++) {
    const rgb = ct === 3 ? plte.subarray(out[i] * 3, out[i] * 3 + 3) : out.subarray(i * bpp, i * bpp + 3);
    colors.add("#" + [...rgb].map((v) => v.toString(16).padStart(2, "0")).join(""));
  }
  return { w, h, colors };
}

test("zone plates match their rect at an integer scale and use only the house palette", () => {
  for (const id of ["solo", "couple", "guild", "island", "vip"]) {
    const meta = JSON.parse(readFileSync(new URL(`public/assets/zones/${id}/plate.json`, root), "utf8"));
    const zone = ZONES.find((z) => z.id === id);
    assert.deepEqual(meta.rect, zone.rect, "plate built for the engine's rect");
    assert.ok(Number.isInteger(meta.scale) && meta.scale >= 1);
    const { w, h, colors } = decodePng(readFileSync(new URL(`public/assets/zones/${id}/${meta.image}`, root)));
    assert.equal(w * meta.scale, zone.rect.w);
    assert.equal(h * meta.scale, zone.rect.h);
    for (const c of colors) assert.ok(PALETTE.includes(c), `${id}: ${c} is off-palette`);
  }
});
