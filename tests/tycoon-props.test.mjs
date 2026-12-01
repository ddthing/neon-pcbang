import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { createPropsSheet } from "../public/tycoon-props.js";

const root = new URL("../", import.meta.url);
const tick = () => new Promise((r) => setTimeout(r, 0));

function decodePng(buf) {
  let off = 8, w, h, ct;
  const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString("ascii", off + 4, off + 8);
    const d = buf.subarray(off + 8, off + 8 + len);
    if (type === "IHDR") { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; assert.equal(d[8], 8); }
    if (type === "IDAT") idat.push(d);
    off += 12 + len;
  }
  assert.equal(ct, 6, "RGBA");
  const raw = inflateSync(Buffer.concat(idat)), bpp = 4, stride = w * bpp, out = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? out[y * stride + x - bpp] : 0;
      const b = y ? out[(y - 1) * stride + x] : 0;
      const c = x >= bpp && y ? out[(y - 1) * stride + x - bpp] : 0;
      const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      const pred = [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][f];
      out[y * stride + x] = (line[x] + pred) & 255;
    }
  }
  return { w, h, px: out };
}

test("props sheet draws at integer coordinates with smoothing off and supports flipX", async () => {
  const meta = { image: "pcbang-props.png", sprites: { desk_basic_on: { x: 10, y: 20, w: 32, h: 28 } } };
  const sheet = createPropsSheet({ loadSheet: async () => ({ meta, img: "IMG" }) });
  await tick();
  assert.equal(sheet.ready, true);
  assert.equal(sheet.has("desk_basic_on"), true);
  const calls = [];
  let saved = 0, restored = 0, translated = null, scaled = null;
  const ctx = {
    imageSmoothingEnabled: true,
    save: () => saved++,
    restore: () => restored++,
    translate: (x, y) => { translated = [x, y]; },
    scale: (sx, sy) => { scaled = [sx, sy]; },
    drawImage: (...a) => calls.push([ctx.imageSmoothingEnabled, ...a]),
  };
  assert.equal(sheet.draw(ctx, "desk_basic_on", 100.4, 200.6), true);
  assert.equal(sheet.draw(ctx, "desk_basic_on", 50, 60, { flipX: true }), true);
  assert.equal(sheet.draw(ctx, "missing", 0, 0), false);
  assert.deepEqual(calls, [
    [false, "IMG", 10, 20, 32, 28, 100, 201, 32, 28],
    [false, "IMG", 10, 20, 32, 28, 0, 0, 32, 28],
  ]);
  assert.equal(saved, 1);
  assert.equal(restored, 1);
  assert.deepEqual(translated, [50 + 32, 60]);
  assert.deepEqual(scaled, [-1, 1]);
  assert.equal(ctx.imageSmoothingEnabled, true);
});

test("pcbang-props atlas has valid bounds, 1:1 scale, house palette colors, binary alpha, and compact size", () => {
  const palette = new Set(
    JSON.parse(readFileSync(new URL("art/palette/palette.json", root), "utf8")).colors.map((c) => c.hex.slice(1).toLowerCase()),
  );
  const meta = JSON.parse(readFileSync(new URL("public/assets/props/props.json", root), "utf8"));
  const pngUrl = new URL(`public/assets/props/${meta.image}`, root);
  assert.ok(statSync(pngUrl).size < 150_000, "props atlas stays compact (<150 KB)");
  const { w, h, px } = decodePng(readFileSync(pngUrl));

  assert.equal(Object.keys(meta.sprites).length, 58, "all 58 prop sprites present");
  for (const [key, sp] of Object.entries(meta.sprites)) {
    assert.equal(sp.drawW, undefined, `${key} has no non-1 drawW`);
    assert.equal(sp.drawH, undefined, `${key} has no non-1 drawH`);
    assert.ok(sp.x >= 0 && sp.y >= 0 && sp.x + sp.w <= w && sp.y + sp.h <= h, `${key} fits inside atlas`);
  }

  for (const key of [
    "desk_basic_on", "desk_basic_off", "desk_tower_on", "desk_headset_on", "desk_pro_pink",
    "desk_side_basic", "desk_side_tower", "chair_up_blue", "chair_down_pink", "chair_right_lav",
    "trash_tray", "bubble_food", "bubble_repair", "bubble_clean",
    "kiosk_front", "fridge_front", "ramen_stove_3", "counter_pos_front", "snack_rack_1",
    "sofa_mint", "arcade_cab", "vending_pink", "plant_tall",
  ]) {
    assert.ok(meta.sprites[key], `missing sprite ${key}`);
  }

  const usedColors = new Set();
  for (let i = 0; i < px.length; i += 4) {
    const a = px[i + 3];
    assert.ok(a === 0 || a === 255, "binary alpha only");
    if (a === 255) {
      const hex = ((px[i] << 16) | (px[i + 1] << 8) | px[i + 2]).toString(16).padStart(6, "0");
      assert.notEqual(hex, "000000", "no pure black");
      assert.notEqual(hex, "ffffff", "no pure white");
      assert.ok(palette.has(hex), `prop color #${hex} must be in art/palette/palette.json`);
      usedColors.add(hex);
    }
  }
  assert.ok(usedColors.size <= palette.size, `props atlas uses ${usedColors.size} <= ${palette.size} colors`);
});
