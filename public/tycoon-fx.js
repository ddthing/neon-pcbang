// Tycoon pixel effects layer: pixelfx sheets (public/assets/fx/pfx/<name>/) played at a fixed 30 fps.
// Sheets are built by scripts/build-pixelfx-effects.mjs. Effects are spawned in WORLD pixels and drawn inside
// the renderer's camera transform, so camera pan/zoom never moves them off their spot.

const BASE = "./assets/fx/pfx/";
const STEP_MS = 1000 / 30;

// Game event fx tag -> sheets to play together (Notion guide 7-C, step 1)
export const FX_TRIGGERS = {
  clean: ["poof", "key-glint"],     // 빈 자리 청소 완료
  coin: ["coin-drop"],              // 간식 서빙 완료 · 결제 (G 획득)
  heart: ["heart-pickup"],          // 손님과 수다 · 만족도 상승
  unlock: ["star-fall"],            // 존 해금
  steam: ["steam-puff"],            // 매점 조리 중 증기
  alert: ["exclamation"],           // PC 과열 · 블루스크린
};

export const FX_SHEETS = [...new Set(Object.values(FX_TRIGGERS).flat())];

const MAX_ACTIVE = 24;

function prefersReducedMotion() {
  try {
    return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

function defaultLoadSheet(base, name) {
  if (typeof fetch !== "function" || typeof Image === "undefined") return Promise.reject(new Error("no browser"));
  return fetch(`${base}${name}/fx.json`)
    .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
    .then((meta) => new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => resolve({ meta, img });
      img.onerror = reject;
      img.src = `${base}${name}/${meta.image}`;
    }));
}

export function createFxLayer({ base = BASE, reducedMotion = prefersReducedMotion, loadSheet = defaultLoadSheet } = {}) {
  const sheets = new Map(); // name -> { meta, img, ready, failed }
  const active = [];

  function load(name) {
    if (sheets.has(name)) return sheets.get(name);
    const entry = { meta: null, img: null, ready: false, failed: false };
    sheets.set(name, entry);
    Promise.resolve()
      .then(() => loadSheet(base, name))
      .then(({ meta, img }) => { entry.meta = meta; entry.img = img; entry.ready = true; })
      .catch(() => { entry.failed = true; });
    return entry;
  }

  /** Fetch every sheet in the background (about 70 KB in total). */
  function preload() {
    for (const name of FX_SHEETS) load(name);
  }

  /** Play the sheets for a trigger tag (or a single sheet name) once, pivot on world pixel (wx, wy). */
  function spawn(tagOrName, wx, wy) {
    const names = FX_TRIGGERS[tagOrName] || (FX_SHEETS.includes(tagOrName) ? [tagOrName] : []);
    if (!names.length || !Number.isFinite(wx) || !Number.isFinite(wy)) return 0;
    const reduced = reducedMotion();
    for (const name of names) {
      load(name);
      if (active.length >= MAX_ACTIVE) active.shift();
      // reduced motion: play once, short (every second frame of the sheet)
      active.push({ name, x: Math.round(wx), y: Math.round(wy), frame: 0, elapsed: 0, stride: reduced ? 2 : 1 });
    }
    return names.length;
  }

  /** Advance at a fixed 30 fps (1000/30 ms per frame). */
  function update(dtMs) {
    const dt = Math.max(0, Math.min(250, dtMs || 0));
    for (let i = active.length - 1; i >= 0; i--) {
      const fx = active[i];
      const entry = sheets.get(fx.name);
      if (entry?.failed) { active.splice(i, 1); continue; }
      if (!entry?.ready) continue; // hold at frame 0 until the sheet arrives
      // frame = floor(elapsed / (1000/30)) from the total elapsed time: exact, no per-frame rounding drift
      fx.elapsed += dt;
      fx.frame = Math.floor(fx.elapsed / STEP_MS + 1e-6) * fx.stride;
      if (fx.frame >= entry.meta.frames) active.splice(i, 1);
    }
  }

  /** Draw inside the world transform (after characters). Integer world pixels, smoothing off. */
  function draw(ctx) {
    if (!active.length) return;
    const prev = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    for (const fx of active) {
      const entry = sheets.get(fx.name);
      if (!entry?.ready) continue;
      const { frameSize: [fw, fh], columns, pivot: [px, py] } = entry.meta;
      const sx = (fx.frame % columns) * fw;
      const sy = Math.floor(fx.frame / columns) * fh;
      ctx.drawImage(entry.img, sx, sy, fw, fh, fx.x - px, fx.y - py, fw, fh);
    }
    ctx.imageSmoothingEnabled = prev;
  }

  return { preload, spawn, update, draw, get activeCount() { return active.length; } };
}
