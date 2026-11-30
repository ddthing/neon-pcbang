#!/usr/bin/env node
// Renders the tycoon's pixelfx effects into public/assets/fx/pfx/<name>/ (sheet PNG + fx.json + CREDITS.txt).
//
//   git clone https://github.com/patch-gg/pixelfx ../pixelfx
//   node scripts/build-pixelfx-effects.mjs ../pixelfx
//
// pixelfx (MIT, by Patch) renders locally with Node 18+: no API keys, no cost.
// Every sheet is post-processed to the house rules (Notion guide 7-D):
//   - 30 fps, effect alone (no stand-in actor), palette ramp from the guide's table
//   - alpha is 0 or 255 only (threshold 128; soft light halos drop out)
//   - every opaque pixel snapped to the shared 16-colour palette (art/palette/palette.json)
//   - frames trimmed to the union bounding box, pivot kept, saved as an indexed PNG
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { deflateSync } from "node:zlib";
import { execSync } from "node:child_process";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const pixelfxDir = resolve(process.argv[2] || join(ROOT, "..", "pixelfx"));
const OUT = join(ROOT, "public", "assets", "fx", "pfx");
const FPS = 30;

const RAMPS = {
  clean: ["#5C4742", "#9987BA", "#C8B6E2", "#F7EFE5", "#FFF3E4"],
  coin: ["#5C4742", "#C9963A", "#FFD166", "#FFE082", "#FFF3E4"],
  heart: ["#5C4742", "#F2A2B8", "#F4C2D7", "#FFF3E4"],
  unlock: ["#5C4742", "#6B5B7B", "#C8B6E2", "#FFD166", "#FFF3E4"],
  steam: ["#5C4742", "#CFA882", "#E3CCA8", "#F7EFE5"],
};

// name → pixelfx id + ramp. Trigger mapping lives in public/tycoon-fx.js.
// Left out after looking at the renders (Notion 7-C marks them as optional "+" extras):
//   ui/coin-collect  draws its own "x12" counter panel, which fights the existing "+NG" floater
//   ui/level-up      prints "LEVEL UP!" and paints the stock dummy (onBody), wrong for a zone unlock
//   nature/spore-burst grows a toadstool under the cloud; spawn/poof with the steam ramp is the steam instead
export const SHEETS = [
  { name: "poof", id: "spawn/poof", ramp: RAMPS.clean },
  { name: "key-glint", id: "pickups/key-glint", ramp: RAMPS.clean },
  { name: "coin-drop", id: "spawn/coin-drop", ramp: RAMPS.coin },
  { name: "heart-pickup", id: "pickups/heart-pickup", ramp: RAMPS.heart },
  { name: "star-fall", id: "arcane/star-fall", ramp: RAMPS.unlock },
  { name: "steam-puff", id: "spawn/poof", ramp: RAMPS.steam },
  { name: "exclamation", id: "ui/exclamation", ramp: RAMPS.steam },
];

const palette = JSON.parse(readFileSync(join(ROOT, "art", "palette", "palette.json"), "utf8"))
  .colors.map((c) => c.hex);
const PAL = palette.map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));

function nearest(r, g, b) {
  // redmean distance: cheap and close enough to perceptual for a 16-colour pastel ramp
  let best = 0, bd = Infinity;
  for (let i = 0; i < PAL.length; i++) {
    const [pr, pg, pb] = PAL[i], rm = (r + pr) / 2;
    const d = (2 + rm / 256) * (r - pr) ** 2 + 4 * (g - pg) ** 2 + (2 + (255 - rm) / 256) * (b - pb) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

const CRC = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC[n] = c;
}
function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  let c = -1;
  for (const byte of body) c = CRC[(c ^ byte) & 255] ^ (c >>> 8);
  const len = Buffer.alloc(4), crc = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  crc.writeUInt32BE((c ^ -1) >>> 0);
  return Buffer.concat([len, body, crc]);
}
/** Indexed PNG: index 0 is transparent, 1..16 are the palette. */
function encodeIndexed(w, h, idx) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 3; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const plte = Buffer.alloc(3 * (PAL.length + 1));
  PAL.forEach(([r, g, b], i) => plte.set([r, g, b], 3 * (i + 1)));
  const trns = Buffer.from([0]);
  const raw = Buffer.alloc((w + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w + 1)] = 0;
    for (let x = 0; x < w; x++) raw[y * (w + 1) + 1 + x] = idx[y * w + x];
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr), chunk("PLTE", plte), chunk("tRNS", trns),
    chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0)),
  ]);
}

const { loadEffect, renderFrames } = await import(pathToFileURL(join(pixelfxDir, "tools", "lib", "fxlib.mjs")).href);
let pixelfxCommit = "unknown";
try { pixelfxCommit = execSync("git rev-parse HEAD", { cwd: pixelfxDir }).toString().trim(); } catch {}
const pixelfxVersion = JSON.parse(readFileSync(join(pixelfxDir, "package.json"), "utf8")).version;
const pixelfxLicense = readFileSync(join(pixelfxDir, "LICENSE"), "utf8");

const summary = [];
for (const spec of SHEETS) {
  const fx = await loadEffect(spec.id);
  const r = renderFrames(fx, { fps: FPS, bg: "none", actor: false, seed: 7, options: { palette: spec.ramp } });
  const { w, h, n } = r;

  // 1) binary alpha + palette snap, 2) union bbox
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  const indexed = r.frames.map((f) => {
    const src = f.clear, out = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) {
      if (src[i * 4 + 3] < 128) continue;
      out[i] = 1 + nearest(src[i * 4], src[i * 4 + 1], src[i * 4 + 2]);
      const x = i % w, y = (i / w) | 0;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    return out;
  });
  if (x1 < 0) throw new Error(`${spec.id}: every frame is empty after the alpha threshold`);
  const fw = x1 - x0 + 1, fh = y1 - y0 + 1;

  // 3) drop trailing empty frames, repack
  let last = n - 1;
  while (last > 0 && !indexed[last].some((v) => v)) last--;
  const frames = indexed.slice(0, last + 1), count = frames.length;
  const cols = Math.max(1, Math.min(count, Math.ceil(Math.sqrt((count * fh) / fw))));
  const rows = Math.ceil(count / cols), SW = cols * fw, SH = rows * fh;
  const sheet = new Uint8Array(SW * SH);
  frames.forEach((fr, k) => {
    const ox = (k % cols) * fw, oy = Math.floor(k / cols) * fh;
    for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) sheet[(oy + y) * SW + ox + x] = fr[(y0 + y) * w + x0 + x];
  });

  const dir = join(OUT, spec.name);
  mkdirSync(dir, { recursive: true });
  const png = encodeIndexed(SW, SH, sheet);
  writeFileSync(join(dir, `${spec.name}.png`), png);
  const [px, py] = fx.meta.origin;
  writeFileSync(join(dir, "fx.json"), JSON.stringify({
    schema: "pcbang.pfx.v1",
    name: spec.name,
    image: `${spec.name}.png`,
    source: { tool: "pixelfx", id: spec.id, version: pixelfxVersion, commit: pixelfxCommit, ramp: spec.ramp, seed: 7 },
    fps: FPS,
    frames: count,
    frameSize: [fw, fh],
    columns: cols,
    pivot: [px - x0, py - y0],
    alpha: "binary",
    palette: "art/palette/palette.json",
  }, null, 2) + "\n");
  const adapted = readFileSync(fx.file, "utf8").split("\n").filter((l) => l.startsWith("//")).join("\n");
  writeFileSync(join(dir, "CREDITS.txt"), [
    `Pixel art effects: pixelfx by Patch (MIT)`,
    `Effect: ${spec.id} (${fx.meta.name}) — pixelfx v${pixelfxVersion}, commit ${pixelfxCommit}`,
    `Source: https://github.com/patch-gg/pixelfx`,
    `Rendered with a custom palette ramp (${spec.ramp.join(",")}), binary alpha and the 16-colour house palette.`,
    adapted ? `\nNotes from the effect source:\n${adapted}` : "",
    `\n--- pixelfx LICENSE ---\n${pixelfxLicense}`,
  ].join("\n"));
  summary.push(`${spec.name.padEnd(14)} ${String(count).padStart(3)} frames  ${fw}x${fh}  ${png.length} bytes`);
}
console.log(summary.join("\n"));
