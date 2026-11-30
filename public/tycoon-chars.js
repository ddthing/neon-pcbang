// Drawn character sheets (public/assets/chars/<name>/animation.json + sheet PNG).
// Cell 32x48 with the feet on y=47 (same grid as assets/chars/species-base-11x4.png), 12 fps.
// Frames come from the exact time (now / (1000/12)), never from a rounded per-frame accumulator,
// so feet do not slide when the frame rate wobbles.

const BASE = "./assets/chars/";

function defaultLoadSheet(base, name) {
  if (typeof fetch !== "function" || typeof Image === "undefined") return Promise.reject(new Error("no browser"));
  return fetch(`${base}${name}/animation.json`)
    .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
    .then((meta) => new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => resolve({ meta, img });
      img.onerror = reject;
      img.src = `${base}${name}/${meta.image}`;
    }));
}

/** Which frame of an animation plays at time `now` (ms). */
export function frameAt(now, fps, frames) {
  if (!frames) return 0;
  return Math.floor(Math.max(0, now) / (1000 / fps) + 1e-6) % frames;
}

export function createCharSheet(name, { base = BASE, loadSheet = defaultLoadSheet } = {}) {
  const sheet = { ready: false, failed: false, meta: null, img: null };
  Promise.resolve()
    .then(() => loadSheet(base, name))
    .then(({ meta, img }) => { sheet.meta = meta; sheet.img = img; sheet.ready = true; })
    .catch(() => { sheet.failed = true; });

  /** Draw `anim` with its feet on world pixel (x, y). Falls back to idle_down for unknown names. */
  function draw(ctx, anim, x, y, now) {
    if (!sheet.ready) return false;
    const { cell: [cw, ch], foot: [fx, fy], fps, animations } = sheet.meta;
    const a = animations[anim] || animations.idle_down;
    if (!a) return false;
    const col = frameAt(now, fps, a.frames);
    const prev = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sheet.img, col * cw, a.row * ch, cw, ch, Math.round(x) - fx, Math.round(y) - fy, cw, ch);
    ctx.imageSmoothingEnabled = prev;
    return true;
  }

  return {
    draw,
    get ready() { return sheet.ready; },
    get failed() { return sheet.failed; },
    get meta() { return sheet.meta; },
  };
}
