// Audits pixel scale consistency of tycoon art assets: atlas draw scaling, effective dot size, color counts.
// Usage (zero dependencies): node scripts/props/audit-art.mjs .
//   scale  = drawn size / atlas size (anything but 1x1 is resampled = uneven 1px/2px lines)
//   dotMedian = median run of identical colors per row (1 = true 1px art; 2-3 = chunky/upscaled dots)
//   colors = distinct opaque colors (palette art stays near 16; AI/painted art shows 30-15000)
// See docs/pixel-perfect-renewal-plan.md §1 for the 2026-12-01 baseline.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { join } from "node:path";

const repo = process.argv[2];

function readPng(path) {
  const buf = readFileSync(path);
  let pos = 8, w = 0, h = 0, bitDepth = 0, colorType = 0, palette = null, trns = null;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString("ascii", pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === "IHDR") { w = data.readUInt32BE(0); h = data.readUInt32BE(4); bitDepth = data[8]; colorType = data[9]; }
    else if (type === "PLTE") palette = data;
    else if (type === "tRNS") trns = data;
    else if (type === "IDAT") idat.push(data);
    pos += 12 + len;
  }
  if (bitDepth !== 8) throw new Error(`${path}: bitDepth ${bitDepth} unsupported`);
  const chans = { 6: 4, 2: 3, 3: 1, 0: 1, 4: 2 }[colorType];
  const raw = inflateSync(Buffer.concat(idat));
  const stride = w * chans;
  const out = Buffer.alloc(w * h * 4);
  let prev = Buffer.alloc(stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    const line = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let i = 0; i < stride; i++) {
      const a = i >= chans ? line[i - chans] : 0, b = prev[i], c = i >= chans ? prev[i - chans] : 0;
      if (f === 1) line[i] = (line[i] + a) & 255;
      else if (f === 2) line[i] = (line[i] + b) & 255;
      else if (f === 3) line[i] = (line[i] + ((a + b) >> 1)) & 255;
      else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); line[i] = (line[i] + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c)) & 255; }
    }
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      if (colorType === 6) line.copy(out, o, x * 4, x * 4 + 4);
      else if (colorType === 2) { out[o] = line[x * 3]; out[o + 1] = line[x * 3 + 1]; out[o + 2] = line[x * 3 + 2]; out[o + 3] = 255; }
      else if (colorType === 3) { const k = line[x]; out[o] = palette[k * 3]; out[o + 1] = palette[k * 3 + 1]; out[o + 2] = palette[k * 3 + 2]; out[o + 3] = trns && k < trns.length ? trns[k] : 255; }
      else if (colorType === 0) { out[o] = out[o + 1] = out[o + 2] = line[x]; out[o + 3] = 255; }
      else if (colorType === 4) { out[o] = out[o + 1] = out[o + 2] = line[x * 2]; out[o + 3] = line[x * 2 + 1]; }
    }
    prev = line;
  }
  return { w, h, px: out };
}

/** Effective dot size: median horizontal run length of identical opaque colors inside a rect. */
function dotSize(img, rx = 0, ry = 0, rw = img.w, rh = img.h) {
  const runs = [];
  for (let y = ry; y < ry + rh; y++) {
    let run = 0, last = null;
    for (let x = rx; x < rx + rw; x++) {
      const o = (y * img.w + x) * 4;
      const key = img.px[o + 3] < 128 ? null : (img.px[o] << 16) | (img.px[o + 1] << 8) | img.px[o + 2];
      if (key !== null && key === last) run++;
      else { if (last !== null && run) runs.push(run); run = key === null ? 0 : 1; }
      last = key;
    }
    if (last !== null && run) runs.push(run);
  }
  runs.sort((a, b) => a - b);
  const colors = new Set();
  for (let y = ry; y < ry + rh; y++) for (let x = rx; x < rx + rw; x++) {
    const o = (y * img.w + x) * 4;
    if (img.px[o + 3] >= 128) colors.add((img.px[o] << 16) | (img.px[o + 1] << 8) | img.px[o + 2]);
  }
  const ones = runs.filter((r) => r === 1).length / Math.max(1, runs.length);
  return { median: runs[runs.length >> 1] || 0, onePxRuns: Math.round(ones * 100), colors: colors.size };
}

// 1) props atlas
const meta = JSON.parse(readFileSync(join(repo, "public/assets/props/props.json"), "utf8"));
const atlas = readPng(join(repo, "public/assets/props", meta.image));
console.log(`props atlas ${meta.image}: ${atlas.w}x${atlas.h}, ${Object.keys(meta.sprites).length} sprites`);
let scaled = 0;
const rows = [];
for (const [name, sp] of Object.entries(meta.sprites)) {
  const dw = sp.drawW ?? sp.w, dh = sp.drawH ?? sp.h;
  const sx = +(dw / sp.w).toFixed(3), sy = +(dh / sp.h).toFixed(3);
  if (sx !== 1 || sy !== 1) scaled++;
  const d = dotSize(atlas, sp.x, sp.y, sp.w, sp.h);
  rows.push({ name, src: `${sp.w}x${sp.h}`, draw: `${dw}x${dh}`, scale: `${sx}x${sy}`, dotMedian: d.median, onePx: d.onePxRuns + "%", colors: d.colors });
}
console.table(rows);
console.log("sprites drawn at non-1 scale:", scaled);

// 2) other sheets
const sheets = [];
const walk = (dir) => { for (const f of readdirSync(dir, { withFileTypes: true })) { const p = join(dir, f.name); if (f.isDirectory()) walk(p); else if (f.name.endsWith(".png")) sheets.push(p); } };
for (const d of ["public/assets/chars", "public/assets/zones", "public/assets/downtown", "public/assets/original", "public/assets/fx/pfx"]) if (existsSync(join(repo, d))) walk(join(repo, d));
const other = [];
for (const p of sheets) {
  try {
    const img = readPng(p);
    const d = dotSize(img);
    other.push({ file: p.slice(repo.length + 1).replace(/\\/g, "/"), size: `${img.w}x${img.h}`, dotMedian: d.median, onePx: d.onePxRuns + "%", colors: d.colors });
  } catch (e) { other.push({ file: p.slice(repo.length + 1), size: "?", dotMedian: e.message.slice(0, 40) }); }
}
console.table(other);
