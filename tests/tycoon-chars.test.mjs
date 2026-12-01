import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { createCleanState, bossSkin, DEFAULT_AVATAR } from "../public/tycoon-engine.mjs";
import { createCharSheet, frameAt } from "../public/tycoon-chars.js";

const root = new URL("../", import.meta.url);
const tick = () => new Promise((r) => setTimeout(r, 0));

test("boss uses the cat sheet by default and the wardrobe avatar once customised", () => {
  assert.equal(bossSkin(createCleanState()), "cat");
  assert.equal(bossSkin(createCleanState({ avatar: "112000" })), "custom");
  assert.equal(bossSkin(createCleanState({ avatar: "112000", bossSkin: "cat" })), "cat");
  // older saves without the field: cat only while the avatar is the untouched default
  assert.equal(bossSkin({ avatar: DEFAULT_AVATAR }), "cat");
  assert.equal(bossSkin({ avatar: "445310" }), "custom");
  assert.equal(bossSkin({ avatar: "445310", bossSkin: "cat" }), "cat");
});

test("12 fps frames come from exact time", () => {
  assert.equal(frameAt(0, 12, 6), 0);
  assert.equal(frameAt(1000 / 12 * 5, 12, 6), 5);
  assert.equal(frameAt(1000, 12, 6), 0); // 12 frames in a second -> wraps exactly
  assert.equal(frameAt(1000 / 12 * 7 - 0.01, 12, 6), 0);
});

test("char sheet draws with feet on the world point, smoothing off", async () => {
  const meta = { cell: [32, 48], foot: [16, 47], fps: 12, animations: { idle_down: { row: 0, frames: 4 }, walk_left: { row: 7, frames: 6 } } };
  const sheet = createCharSheet("boss", { loadSheet: async () => ({ meta, img: "IMG" }) });
  await tick();
  const calls = [];
  const ctx = { imageSmoothingEnabled: true, drawImage: (...a) => calls.push([ctx.imageSmoothingEnabled, ...a]) };
  sheet.draw(ctx, "walk_left", 100.4, 200.6, 1000 / 12 * 2);
  sheet.draw(ctx, "nope", 50, 60, 0);
  assert.deepEqual(calls, [
    [false, "IMG", 64, 7 * 48, 32, 48, 100 - 16, 201 - 47, 32, 48],
    [false, "IMG", 0, 0, 32, 48, 50 - 16, 60 - 47, 32, 48],
  ]);
  assert.equal(ctx.imageSmoothingEnabled, true);
});

function decodePng(buf) {
  let off = 8, w, h, ct; const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off), type = buf.toString("ascii", off + 4, off + 8), d = buf.subarray(off + 8, off + 8 + len);
    if (type === "IHDR") { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; assert.equal(d[8], 8); }
    if (type === "IDAT") idat.push(d);
    off += 12 + len;
  }
  assert.equal(ct, 6, "RGBA");
  const raw = inflateSync(Buffer.concat(idat)), bpp = 4, stride = w * bpp, out = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? out[y * stride + x - bpp] : 0, b = y ? out[(y - 1) * stride + x] : 0, c = x >= bpp && y ? out[(y - 1) * stride + x - bpp] : 0;
      const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      const pred = [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][f];
      out[y * stride + x] = (line[x] + pred) & 255;
    }
  }
  return { w, h, px: out };
}

for (const [name, poses] of [["boss", ["sit_play", "serve_clean", "happy_chat"]], ["bear", []], ["calico", []], ["squirrel", []], ["dog", []]]) test(`${name} sheet: 32x48 cells, feet on y=47, binary alpha, warm-brown outline, no pure black/white`, () => {
  const meta = JSON.parse(readFileSync(new URL(`public/assets/chars/${name}/animation.json`, root), "utf8"));
  const [cw, ch] = meta.cell;
  assert.equal(ch, 48);
  assert.ok(cw === 32 || cw === 64, "32 wide, or 64 for big tails");
  assert.deepEqual(meta.foot, [cw / 2, 47], "feet centred on the cell floor");
  assert.equal(meta.fps, 12);
  for (const a of ["idle_down", "idle_up", "idle_right", "idle_left", "walk_down", "walk_up", "walk_right", "walk_left", ...poses]) {
    assert.ok(meta.animations[a], a);
  }
  const { w, h, px } = decodePng(readFileSync(new URL(`public/assets/chars/${name}/${meta.image}`, root)));
  assert.equal(w, meta.columns * cw);
  assert.equal(h, Object.keys(meta.animations).length * ch);
  const colors = new Set();
  for (let i = 0; i < w * h; i++) {
    const a = px[i * 4 + 3];
    assert.ok(a === 0 || a === 255, "alpha is 0 or 255");
    if (a) colors.add(px.readUIntBE(i * 4, 3).toString(16).padStart(6, "0"));
  }
  assert.ok(colors.has("3b2820"), "warm-brown outline");
  assert.ok(!colors.has("000000") && !colors.has("ffffff"));
  // standing rows touch the cell floor (feet on y=47) and stay within 31..42px tall
  for (const a of ["idle_down", "idle_up", "idle_right", "walk_down"]) {
    const row = meta.animations[a].row;
    let top = 48, bottom = -1;
    for (let y = 0; y < 48; y++) for (let x = 0; x < cw; x++) {
      if (px[((row * 48 + y) * w + (meta.animations[a].col0 || 0) + x) * 4 + 3]) { top = Math.min(top, y); bottom = Math.max(bottom, y); }
    }
    assert.equal(bottom, 47, `${a} feet on y=47`);
    assert.ok(bottom - top + 1 >= 31 && bottom - top + 1 <= 42, `${a} height ${bottom - top + 1}`);
  }
});
