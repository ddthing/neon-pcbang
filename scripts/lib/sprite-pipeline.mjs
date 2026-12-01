// Sprite post-processing for AI-generated "fake pixel art" (pure functions, unit-tested).
//   1. keyBackground  — flood-fill from the image border over the solid background color → alpha 0
//                       (only background CONNECTED to the edge is removed, so same-colored pixels enclosed
//                       by the outline survive)
//   2. trim           — crop to the opaque bounding box
//   3. normalize      — fast-pixelizer snap(): recover the real pixel grid (1 cell = 1 px). If the native grid
//                       is larger than the target box, majority-vote pixelate() the trimmed source down to fit.
//   4. place          — paste onto a targetWidth × targetHeight canvas at integer coords (bottom-center anchor)
import { snap, pixelate } from "fast-pixelizer";

export const ALLOWED_ASPECTS = ["1:1", "2:3", "3:2", "3:4", "4:3", "4:5", "5:4", "9:16", "16:9", "21:9", "1:4", "4:1"];

export function hexToRgb(hex) {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!m) throw new Error(`bad color ${hex}`);
  return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
}

/** Nearest aspect ratio the image API accepts for a target box. */
export function nearestAspect(w, h) {
  const want = Math.log(w / h);
  let best = "1:1", bestD = Infinity;
  for (const a of ALLOWED_ASPECTS) {
    const [x, y] = a.split(":").map(Number);
    const d = Math.abs(Math.log(x / y) - want);
    if (d < bestD) { bestD = d; best = a; }
  }
  return best;
}

const clone = (img) => ({ width: img.width, height: img.height, data: new Uint8ClampedArray(img.data) });

/** Median color of the outermost pixel ring (robust background guess). */
export function detectBackground(img) {
  const { width: w, height: h, data } = img;
  const rs = [], gs = [], bs = [];
  const take = (x, y) => { const o = (y * w + x) * 4; rs.push(data[o]); gs.push(data[o + 1]); bs.push(data[o + 2]); };
  for (let x = 0; x < w; x++) { take(x, 0); take(x, h - 1); }
  for (let y = 1; y < h - 1; y++) { take(0, y); take(w - 1, y); }
  const med = (a) => a.sort((p, q) => p - q)[a.length >> 1];
  return [med(rs), med(gs), med(bs)];
}

const dist1 = (data, o, c) => Math.hypot(data[o] - c[0], data[o + 1] - c[1], data[o + 2] - c[2]);

/**
 * What surrounds the drawing, judged from the outermost pixel ring:
 *  - transparent: already-cut-out PNG (most of the border has alpha < 128) → no color keying
 *  - colors: one solid key color, or two light neutral colors = fake "transparency" checkerboard
 *    that chat image tools often paint instead of real alpha
 */
export function analyzeBorder(img) {
  const { width: w, height: h, data } = img;
  let total = 0, clear = 0;
  const buckets = new Map();
  const take = (x, y) => {
    const o = (y * w + x) * 4;
    total++;
    if (data[o + 3] < 128) { clear++; return; }
    const key = ((data[o] >> 4) << 8) | ((data[o + 1] >> 4) << 4) | (data[o + 2] >> 4);
    const b = buckets.get(key) || { n: 0, r: 0, g: 0, b: 0 };
    b.n++; b.r += data[o]; b.g += data[o + 1]; b.b += data[o + 2];
    buckets.set(key, b);
  };
  for (let x = 0; x < w; x++) { take(x, 0); take(x, h - 1); }
  for (let y = 1; y < h - 1; y++) { take(0, y); take(w - 1, y); }
  if (clear / total > 0.6) return { transparent: true, colors: [] };
  const top = [...buckets.values()].sort((a, b) => b.n - a.n).map((b) => ({ share: b.n / (total - clear), c: [b.r / b.n, b.g / b.n, b.b / b.n].map(Math.round) }));
  const neutralLight = (c) => Math.max(...c) - Math.min(...c) < 24 && (c[0] + c[1] + c[2]) / 3 > 150;
  if (top[1] && top[1].share > 0.15 && neutralLight(top[0].c) && neutralLight(top[1].c)) {
    return { transparent: false, colors: [top[0].c, top[1].c], checkerboard: true };
  }
  return { transparent: false, colors: [detectBackground(img)] };
}

/**
 * Flood-fill from every border pixel through pixels within `tolerance` of `bg` (one color or a list)
 * and make them transparent. A second, looser pass (`haloTolerance`) eats the anti-aliased fringe.
 */
export function keyBackground(img, bg, { tolerance = 70, haloTolerance = 120 } = {}) {
  const keys = Array.isArray(bg[0]) ? bg : [bg];
  const dist = (data, o) => Math.min(...keys.map((c) => dist1(data, o, c)));
  const out = clone(img);
  const { width: w, height: h, data } = out;
  const removed = new Uint8Array(w * h);
  const stack = [];
  const tryPush = (x, y, tol) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const i = y * w + x;
    if (removed[i]) return;
    const o = i * 4;
    if (data[o + 3] === 0 || dist(data, o) <= tol) { removed[i] = 1; stack.push(i); }
  };
  for (let x = 0; x < w; x++) { tryPush(x, 0, tolerance); tryPush(x, h - 1, tolerance); }
  for (let y = 0; y < h; y++) { tryPush(0, y, tolerance); tryPush(w - 1, y, tolerance); }
  while (stack.length) {
    const i = stack.pop();
    const x = i % w, y = (i / w) | 0;
    tryPush(x + 1, y, tolerance); tryPush(x - 1, y, tolerance); tryPush(x, y + 1, tolerance); tryPush(x, y - 1, tolerance);
  }
  // Halo: one ring of near-background pixels bordering the removed area
  const halo = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (removed[i]) continue;
    const touches = (x > 0 && removed[i - 1]) || (x < w - 1 && removed[i + 1]) || (y > 0 && removed[i - w]) || (y < h - 1 && removed[i + w]);
    if (touches && dist(data, i * 4) <= haloTolerance) halo.push(i);
  }
  for (const i of halo) removed[i] = 1;
  let count = 0;
  for (let i = 0; i < w * h; i++) {
    if (!removed[i]) continue;
    const o = i * 4;
    data[o] = data[o + 1] = data[o + 2] = data[o + 3] = 0;
    count++;
  }
  return { image: out, removed: count };
}

export function binarizeAlpha(img, threshold = 128) {
  const out = clone(img);
  for (let o = 0; o < out.data.length; o += 4) {
    if (out.data[o + 3] < threshold) out.data[o] = out.data[o + 1] = out.data[o + 2] = out.data[o + 3] = 0;
    else out.data[o + 3] = 255;
  }
  return out;
}

/** Opaque bounding box or null. */
export function trimBounds(img, alphaMin = 1) {
  const { width: w, height: h, data } = img;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (data[(y * w + x) * 4 + 3] >= alphaMin) {
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
  }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

export function crop(img, r) {
  const out = { width: r.w, height: r.h, data: new Uint8ClampedArray(r.w * r.h * 4) };
  for (let y = 0; y < r.h; y++) {
    const src = ((r.y + y) * img.width + r.x) * 4;
    out.data.set(img.data.subarray(src, src + r.w * 4), y * r.w * 4);
  }
  return out;
}

export function countColors(img) {
  const set = new Set();
  for (let o = 0; o < img.data.length; o += 4) {
    if (img.data[o + 3]) set.add((img.data[o] << 16) | (img.data[o + 1] << 8) | img.data[o + 2]);
  }
  return set.size;
}

/**
 * Edge-strength profile along one axis: E[i] = number of lines where pixel i and i+1 differ
 * (color distance > threshold, or opaque↔transparent).
 */
export function edgeProfile(img, axis, threshold = 40) {
  const { width: w, height: h, data } = img;
  const n = axis === "x" ? w - 1 : h - 1;
  const lines = axis === "x" ? h : w;
  const E = new Float64Array(Math.max(0, n));
  for (let i = 0; i < n; i++) {
    let c = 0;
    for (let l = 0; l < lines; l++) {
      const a = axis === "x" ? (l * w + i) * 4 : (i * w + l) * 4;
      const b = axis === "x" ? a + 4 : a + w * 4;
      const ta = data[a + 3] > 127, tb = data[b + 3] > 127;
      if (ta !== tb) c++;
      else if (ta && Math.hypot(data[a] - data[b], data[a + 1] - data[b + 1], data[a + 2] - data[b + 2]) > threshold) c++;
    }
    E[i] = c;
  }
  return E;
}

/**
 * Cell size of the logical grid, by edge COVERAGE: the share of all color-boundary strength that lies
 * within a small window of the candidate grid lines. The true cell size and its divisors explain
 * (almost) every edge; multiples miss the thin details (a 1-cell outline). So the LARGEST size whose
 * coverage reaches `minCoverage` wins.
 * @returns {{ size: number, phase: number, score: number }}  score = coverage 0..1
 */
export function estimatePeriod(E, { min = 3, max = 64, step = 0.05, minCoverage = 0.9 } = {}) {
  const n = E.length;
  const total = E.reduce((a, b) => a + b, 0);
  if (!n || total === 0) return { size: 0, phase: 0, score: 0 };
  const results = [];
  const hi = Math.min(max, n / 2);
  for (let s = Math.max(2, min); s <= hi; s += step) {
    const win = Math.max(1, Math.round(s * 0.12));
    let best = -1, bestPhase = 0;
    for (let ph = 0; ph < s; ph += 0.5) {
      let covered = 0;
      let last = -Infinity;
      for (let p = ph - 1; p < n + win; p += s) {
        const c = Math.round(p);
        for (let i = Math.max(c - win, last + 1); i <= Math.min(n - 1, c + win); i++) { covered += E[i]; last = i; }
      }
      if (covered > best) { best = covered; bestPhase = ph; }
    }
    results.push({ size: Math.round(s * 100) / 100, phase: bestPhase, score: best / total });
  }
  if (!results.length) return { size: 0, phase: 0, score: 0 };
  const good = results.filter((r) => r.score >= minCoverage);
  if (good.length) return good[good.length - 1];
  return results.reduce((a, b) => (b.score > a.score ? b : a));
}

/**
 * The trimmed sprite spans a whole number of cells, so refine a rough cell size by testing integer
 * counts N near length/size (cell = length/N, grid anchored at 0) and keeping the best edge coverage.
 */
export function refineCount(E, length, approxSize, spread = 2) {
  const total = E.reduce((a, b) => a + b, 0) || 1;
  const n0 = Math.max(1, Math.round(length / approxSize));
  let best = { count: n0, score: -1 };
  for (let N = Math.max(1, n0 - spread); N <= n0 + spread; N++) {
    const s = length / N;
    const win = Math.max(1, Math.round(s * 0.12));
    let covered = 0, last = -Infinity;
    for (let k = 1; k < N; k++) {
      const c = Math.round(k * s) - 1;
      for (let i = Math.max(c - win, last + 1); i <= Math.min(E.length - 1, c + win); i++) { covered += E[i]; last = i; }
    }
    // Edges on the bbox border itself are always explained; reward explaining the interior ones
    const score = covered / total - N * 1e-4; // tiny bias toward fewer cells on ties
    if (score > best.score) best = { count: N, score };
  }
  return best.count;
}

/** Grid from our edge-coverage estimate (null if no signal). */
function edgeGrid(trimmed, targetW, targetH) {
  const longSide = Math.max(trimmed.width / targetW, trimmed.height / targetH);
  const bounds = { min: Math.max(3, longSide / 2.5), max: Math.max(4, longSide / 0.4) };
  const Ex = edgeProfile(trimmed, "x"), Ey = edgeProfile(trimmed, "y");
  const px = estimatePeriod(Ex, bounds);
  const py = estimatePeriod(Ey, bounds);
  // Pixel art cells are square. Axes that agree (±12%) keep their own measurement (less rounding drift
  // over many rows); axes that disagree both use the one with better edge coverage.
  const strong = px.size && py.size ? (px.score >= py.score ? px.size : py.size) : (px.size || py.size);
  if (!strong || strong < 2) return null;
  const agree = px.size && py.size && Math.abs(px.size - py.size) / Math.max(px.size, py.size) <= 0.12;
  const sx = agree ? px.size : strong, sy = agree ? py.size : strong;
  return { cols: refineCount(Ex, trimmed.width, sx), rows: refineCount(Ey, trimmed.height, sy), via: "edges" };
}

/**
 * How badly a cols × rows grid reproduces the source: majority-vote down, stretch back (nearest),
 * count source pixels whose color/opacity differs. Too-coarse grids lose detail → high error.
 */
export function reconstructionError(trimmed, cols, rows) {
  const px = pixelate(trimmed, { resolution: { cols, rows }, mode: "clean", output: "resized" });
  const { width: w, height: h, data } = trimmed;
  let bad = 0, counted = 0;
  for (let y = 0; y < h; y += 2) {
    const gy = Math.min(px.height - 1, Math.floor((y * px.height) / h));
    for (let x = 0; x < w; x += 2) {
      const gx = Math.min(px.width - 1, Math.floor((x * px.width) / w));
      const s = (y * w + x) * 4, g = (gy * px.width + gx) * 4;
      const sa = data[s + 3] > 127, ga = px.data[g + 3] > 127;
      counted++;
      if (sa !== ga) bad++;
      else if (sa && Math.hypot(data[s] - px.data[g], data[s + 1] - px.data[g + 1], data[s + 2] - px.data[g + 2]) > 48) bad++;
    }
  }
  return bad / Math.max(1, counted);
}

/**
 * Logical grid of a trimmed AI sprite. Candidates: fast-pixelizer snap() and our edge-coverage estimate.
 * Each is verified by reconstruction error; among those reproducing the source (error within 1.5 points of
 * the best), the coarsest wins. targetW/targetH bound plausibility (drawing ≈ 0.4×–2.5× the target grid).
 */
export function detectGrid(trimmed, { colorVariety = 48, targetW = 32, targetH = 32 } = {}) {
  const candidates = [];
  try {
    const snapped = snap(trimmed, { output: "resized", colorVariety });
    const plausible = snapped.width <= targetW * 2.5 && snapped.height <= targetH * 2.5;
    if (plausible && snapped.width <= trimmed.width / 2 && snapped.height <= trimmed.height / 2) {
      candidates.push({ cols: snapped.width, rows: snapped.height, via: "snap" });
    }
  } catch { /* snap failed: rely on edges */ }
  const eg = edgeGrid(trimmed, targetW, targetH);
  if (eg && !candidates.some((c) => c.cols === eg.cols && c.rows === eg.rows)) candidates.push(eg);
  // Hand-made input may already be 1× pixel art (one source pixel = one game pixel)
  if (trimmed.width <= targetW * 2.5 && trimmed.height <= targetH * 2.5) {
    candidates.push({ cols: trimmed.width, rows: trimmed.height, via: "1x" });
  }
  if (!candidates.length) return { cols: trimmed.width, rows: trimmed.height, via: "none" };
  if (candidates.length === 1) return candidates[0];
  for (const c of candidates) c.error = reconstructionError(trimmed, c.cols, c.rows);
  const best = Math.min(...candidates.map((c) => c.error));
  const ok = candidates.filter((c) => c.error <= best + 0.015).sort((a, b) => a.cols * a.rows - b.cols * b.rows);
  return ok[0];
}

/** Majority-vote resample of the trimmed source into cols × rows (1 cell = 1 px). */
function voteGrid(trimmed, cols, rows) {
  const px = pixelate(trimmed, { resolution: { cols, rows }, mode: "clean", output: "resized" });
  let out = binarizeAlpha({ width: px.width, height: px.height, data: new Uint8ClampedArray(px.data) });
  const b = trimBounds(out);
  if (b) out = crop(out, b);
  return out;
}

/**
 * Recover the logical pixel grid and fit it into targetW × targetH without ever upscaling.
 * @returns {{ image, method: "native"|"fitted", native: {w,h}, via, undersized: boolean }}
 */
export function normalizeToGrid(trimmed, targetW, targetH, opts = {}) {
  const grid = detectGrid(trimmed, { ...opts, targetW, targetH });
  const nativeSize = { w: grid.cols, h: grid.rows };
  if (grid.cols <= targetW && grid.rows <= targetH) {
    const image = voteGrid(trimmed, grid.cols, grid.rows);
    const undersized = image.width < targetW * 0.7 && image.height < targetH * 0.7;
    return { image, method: "native", native: nativeSize, via: grid.via, undersized };
  }
  // Native grid larger than the box: majority-vote straight into the largest grid that fits
  const s = Math.min(targetW / grid.cols, targetH / grid.rows);
  const cols = Math.max(1, Math.min(targetW, Math.round(grid.cols * s)));
  const rows = Math.max(1, Math.min(targetH, Math.round(grid.rows * s)));
  return { image: voteGrid(trimmed, cols, rows), method: "fitted", native: nativeSize, via: grid.via, undersized: false };
}

/** Paste at integer coords on a transparent target canvas. anchor: "bottom-center" | "center" */
export function placeOnCanvas(img, targetW, targetH, anchor = "bottom-center") {
  const out = { width: targetW, height: targetH, data: new Uint8ClampedArray(targetW * targetH * 4) };
  const ox = Math.floor((targetW - img.width) / 2);
  const oy = anchor === "center" ? Math.floor((targetH - img.height) / 2) : targetH - img.height;
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) {
    const tx = ox + x, ty = oy + y;
    if (tx < 0 || ty < 0 || tx >= targetW || ty >= targetH) continue;
    const s = (y * img.width + x) * 4, d = (ty * targetW + tx) * 4;
    out.data[d] = img.data[s]; out.data[d + 1] = img.data[s + 1]; out.data[d + 2] = img.data[s + 2]; out.data[d + 3] = img.data[s + 3];
  }
  return { image: out, offset: { x: ox, y: oy } };
}

/**
 * Drop opaque islands much smaller than the main drawing (corner watermarks such as the Gemini app's
 * sparkle, stray specks). 8-connected; islands under `minShare` of the largest one are cleared.
 */
export function removeSmallIslands(img, minShare = 0.02) {
  const out = clone(img);
  const { width: w, height: h, data } = out;
  const label = new Int32Array(w * h).fill(-1);
  const sizes = [];
  const stack = [];
  for (let s = 0; s < w * h; s++) {
    if (label[s] !== -1 || data[s * 4 + 3] < 128) continue;
    const id = sizes.length;
    let n = 0;
    label[s] = id; stack.push(s);
    while (stack.length) {
      const i = stack.pop(); n++;
      const x = i % w, y = (i / w) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const j = ny * w + nx;
        if (label[j] === -1 && data[j * 4 + 3] >= 128) { label[j] = id; stack.push(j); }
      }
    }
    sizes.push(n);
  }
  if (sizes.length < 2) return { image: out, dropped: 0 };
  const keepMin = Math.max(...sizes) * minShare;
  let dropped = 0;
  for (let i = 0; i < w * h; i++) {
    if (label[i] >= 0 && sizes[label[i]] < keepMin) { data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = data[i * 4 + 3] = 0; dropped++; }
  }
  return { image: out, dropped };
}

/**
 * Exact integer upscale of the target canvas (e.g. 256x384 for 16x24 → k = 16): every k×k block is one
 * game pixel. Returns the block-mode image when blocks are really uniform (≥ 90% of block pixels match
 * their block's mode on average), else null. Placement is the artist's, so nothing is trimmed or moved.
 */
export function blockDownscale(raw, targetW, targetH, { minUniformity = 0.9 } = {}) {
  const k = raw.width / targetW;
  if (!Number.isInteger(k) || k < 2 || raw.height !== targetH * k) return null;
  const out = { width: targetW, height: targetH, data: new Uint8ClampedArray(targetW * targetH * 4) };
  let agree = 0;
  for (let by = 0; by < targetH; by++) for (let bx = 0; bx < targetW; bx++) {
    const counts = new Map();
    for (let y = by * k; y < (by + 1) * k; y++) for (let x = bx * k; x < (bx + 1) * k; x++) {
      const o = (y * raw.width + x) * 4;
      const a = raw.data[o + 3] >= 128;
      const key = a ? ((raw.data[o] >> 3) << 10) | ((raw.data[o + 1] >> 3) << 5) | (raw.data[o + 2] >> 3) : -1;
      const c = counts.get(key) || { n: 0, r: 0, g: 0, b: 0 };
      c.n++; c.r += raw.data[o]; c.g += raw.data[o + 1]; c.b += raw.data[o + 2];
      counts.set(key, c);
    }
    let bestKey = -1, best = null;
    for (const [key, c] of counts) if (!best || c.n > best.n) { best = c; bestKey = key; }
    agree += best.n;
    if (bestKey === -1) continue;
    const d = (by * targetW + bx) * 4;
    out.data[d] = Math.round(best.r / best.n); out.data[d + 1] = Math.round(best.g / best.n); out.data[d + 2] = Math.round(best.b / best.n); out.data[d + 3] = 255;
  }
  const uniformity = agree / (raw.width * raw.height);
  return uniformity >= minUniformity ? { image: out, k, uniformity } : null;
}

/** Whole post-process for one generated or hand-made image. */
export function processSprite(raw, asset, { background = "#FF00FF" } = {}) {
  // Fast path: exact k× upscale of the target canvas, already cut out → 1 block = 1 pixel, no guessing
  const pre = analyzeBorder(raw);
  if (pre.transparent) {
    const block = blockDownscale(raw, asset.targetWidth, asset.targetHeight);
    if (block) {
      const cleaned = removeSmallIslands(block.image, 0.005);
      return {
        image: cleaned.image,
        report: {
          background: "transparent", keyColor: null, removedPx: 0, droppedIslandPx: cleaned.dropped,
          source: `${raw.width}x${raw.height}`, trimmed: "-", native: `${asset.targetWidth}x${asset.targetHeight}`,
          grid: `block${block.k}`, method: "native", final: `${asset.targetWidth}x${asset.targetHeight}`,
          offset: { x: 0, y: 0 }, colors: countColors(cleaned.image), undersized: false, uniformity: Math.round(block.uniformity * 1000) / 1000,
        },
      };
    }
  }
  const border = pre;
  const declared = hexToRgb(background);
  let keyed = raw, removed = 0, keyColor = null;
  if (!border.transparent) {
    // Prefer the declared key color when the border agrees with it; otherwise trust what the border shows
    const bg = border.colors[0];
    keyColor = border.checkerboard ? border.colors
      : Math.hypot(bg[0] - declared[0], bg[1] - declared[1], bg[2] - declared[2]) < 90 ? declared : bg;
    ({ image: keyed, removed } = keyBackground(raw, keyColor));
  }
  const cleaned = removeSmallIslands(binarizeAlpha(keyed));
  const bounds = trimBounds(cleaned.image, 128);
  if (!bounds) throw new Error("background removal left nothing (is the background color right?)");
  const trimmed = crop(cleaned.image, bounds);
  const norm = normalizeToGrid(trimmed, asset.targetWidth, asset.targetHeight);
  const placed = placeOnCanvas(norm.image, asset.targetWidth, asset.targetHeight, asset.anchor || "bottom-center");
  return {
    image: placed.image,
    report: {
      background: border.transparent ? "transparent" : border.checkerboard ? "checkerboard" : "solid",
      keyColor, removedPx: removed, droppedIslandPx: cleaned.dropped, source: `${raw.width}x${raw.height}`, trimmed: `${bounds.w}x${bounds.h}`,
      native: `${norm.native.w}x${norm.native.h}`, grid: norm.via, method: norm.method, final: `${norm.image.width}x${norm.image.height}`,
      offset: placed.offset, colors: countColors(placed.image), undersized: norm.undersized,
    },
  };
}

export function buildPrompt(manifest, asset) {
  const style = manifest.masterStyle.join(" ").replaceAll("{W}", String(asset.targetWidth)).replaceAll("{H}", String(asset.targetHeight));
  const cat = manifest.categoryStyle?.[asset.category] || "";
  return [style, cat, `Subject: ${asset.promptDetail}`].filter(Boolean).join("\n\n");
}

/** CLI: --only=a,b --force --dry-run --reprocess --no-ref --model=x --list-models --concurrency=n */
export function parseArgs(argv) {
  const out = { only: null, force: false, dryRun: false, reprocess: false, ref: true, model: null, listModels: false, concurrency: 1 };
  for (const a of argv) {
    if (a.startsWith("--only=")) out.only = a.slice(7).split(",").map((s) => s.trim()).filter(Boolean);
    else if (a === "--force") out.force = true;
    else if (a === "--dry-run") out.dryRun = true;
    else if (a === "--reprocess") out.reprocess = true;
    else if (a === "--no-ref") out.ref = false;
    else if (a === "--list-models") out.listModels = true;
    else if (a.startsWith("--model=")) out.model = a.slice(8);
    else if (a.startsWith("--concurrency=")) out.concurrency = Math.max(1, Math.min(4, Number(a.slice(14)) || 1));
    else throw new Error(`unknown option ${a}`);
  }
  return out;
}

/** Which assets to (re)generate. Unknown --only ids are an error. */
export function selectAssets(manifest, existing, { only, force }) {
  const byId = new Map(manifest.assets.map((a) => [a.id, a]));
  if (only) {
    const unknown = only.filter((id) => !byId.has(id));
    if (unknown.length) throw new Error(`unknown asset id: ${unknown.join(", ")}`);
    return only.map((id) => byId.get(id));
  }
  return manifest.assets.filter((a) => force || !existing.has(a.id));
}

export function validateManifest(manifest, propNames = null) {
  const errors = [];
  const seen = new Set();
  for (const a of manifest.assets || []) {
    if (!/^[a-z0-9_]+$/.test(a.id || "")) errors.push(`bad id ${a.id}`);
    if (seen.has(a.id)) errors.push(`duplicate id ${a.id}`);
    seen.add(a.id);
    for (const k of ["targetWidth", "targetHeight"]) if (!Number.isInteger(a[k]) || a[k] < 8 || a[k] > 128) errors.push(`${a.id}: ${k}`);
    if (!["bottom-center", "center"].includes(a.anchor)) errors.push(`${a.id}: anchor`);
    if (!manifest.categoryStyle?.[a.category]) errors.push(`${a.id}: unknown category ${a.category}`);
    if (!a.promptDetail) errors.push(`${a.id}: promptDetail`);
    if (propNames) for (const p of a.replaces || []) if (!propNames.includes(p)) errors.push(`${a.id}: replaces unknown prop ${p}`);
  }
  return errors;
}
