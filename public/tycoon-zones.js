// Zone floor plates (public/assets/zones/<zoneId>/plate.png + plate.json), drawn at an integer scale over the
// zone rect once the zone is unlocked. Seats and collision stay in tycoon-engine.mjs ZONES; plates only paint.
// Unlock reveal: the plate rises from below into the rect over 0.6 s (clipped to the rect, no alpha fades).

const BASE = "./assets/zones/";
export const REVEAL_MS = 600;

function defaultLoad(base, id) {
  if (typeof fetch !== "function" || typeof Image === "undefined") return Promise.reject(new Error("no browser"));
  return fetch(`${base}${id}/plate.json`)
    .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
    .then((meta) => new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => resolve({ meta, img });
      img.onerror = reject;
      img.src = `${base}${id}/${meta.image}`;
    }));
}

/** Pixels the plate sits below its rect at time t (ms since unlock); 0 once revealed. Integer, eases out. */
export function revealOffset(elapsed, height) {
  if (!(elapsed >= 0) || elapsed >= REVEAL_MS) return 0;
  const t = elapsed / REVEAL_MS;
  return Math.round((1 - (1 - (1 - t) ** 3)) * height);
}

export function createZonePlates(ids, { base = BASE, load = defaultLoad } = {}) {
  const plates = new Map();
  const revealStart = new Map();
  let known = null; // unlocked zone ids seen on the previous frame (null until the first frame)

  for (const id of ids) {
    const entry = { ready: false };
    plates.set(id, entry);
    Promise.resolve().then(() => load(base, id))
      .then(({ meta, img }) => { entry.meta = meta; entry.img = img; entry.ready = true; })
      .catch(() => { entry.failed = true; });
  }

  /** Call once per frame with the unlocked set: zones that just unlocked start their reveal. */
  function track(unlockedSet, now) {
    if (known) for (const id of unlockedSet) if (!known.has(id)) revealStart.set(id, now);
    known = new Set(unlockedSet);
  }

  function has(id) { return Boolean(plates.get(id)?.ready); }

  /** Draw the plate for `zone` (world coordinates, inside the camera transform). Returns false if none. */
  function draw(ctx, zone, now) {
    const p = plates.get(zone.id);
    if (!p?.ready) return false;
    const { x, y, w, h } = zone.rect;
    const scale = p.meta.scale || 2;
    const start = revealStart.get(zone.id);
    const dy = start === undefined ? 0 : revealOffset(now - start, h);
    if (start !== undefined && now - start >= REVEAL_MS) revealStart.delete(zone.id);
    const prev = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.drawImage(p.img, 0, 0, p.img.width, p.img.height, x, y + dy, p.img.width * scale, p.img.height * scale);
    ctx.restore();
    ctx.imageSmoothingEnabled = prev;
    return true;
  }

  return { track, has, draw, isRevealing: (id) => revealStart.has(id) };
}
