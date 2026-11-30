// Pixel-art prop atlas loader & drawer (public/assets/props/pcbang-props.png + props.json).
// Draws desks, gaming chairs, snacks, trash trays, status bubbles, counter/kiosk & decor at integer world pixels.

const BASE = "./assets/props/";
const ATLAS_REV = "2";

function defaultLoadSheet(base) {
  if (typeof fetch !== "function" || typeof Image === "undefined") return Promise.reject(new Error("no browser"));
  return fetch(`${base}props.json?v=${ATLAS_REV}`, { cache: "no-cache" })
    .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
    .then((meta) => new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        if (meta.width && img.naturalWidth && img.naturalWidth !== meta.width) {
          reject(new Error(`props atlas size mismatch: ${img.naturalWidth} !== ${meta.width}`));
          return;
        }
        resolve({ meta, img });
      };
      img.onerror = reject;
      const ver = encodeURIComponent(meta.version || ATLAS_REV);
      img.src = `${base}${meta.image}?v=${ver}`;
    }));
}

export function createPropsSheet({ base = BASE, loadSheet = defaultLoadSheet } = {}) {
  const sheet = { ready: false, failed: false, meta: null, img: null };
  Promise.resolve()
    .then(() => loadSheet(base))
    .then(({ meta, img }) => { sheet.meta = meta; sheet.img = img; sheet.ready = true; })
    .catch(() => { sheet.failed = true; });

  function has(name) {
    return Boolean(sheet.ready && sheet.meta?.sprites?.[name]);
  }

  function get(name) {
    return sheet.meta?.sprites?.[name] || null;
  }

  /** Draw sprite `name` at world pixel (x, y) with smoothing off. */
  function draw(ctx, name, x, y, { flipX = false, w, h } = {}) {
    if (!sheet.ready) return false;
    const sp = sheet.meta?.sprites?.[name];
    if (!sp) return false;
    const dx = Math.round(x);
    const dy = Math.round(y);
    const dw = Math.round(w ?? sp.drawW ?? sp.w);
    const dh = Math.round(h ?? sp.drawH ?? sp.h);
    const prev = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    if (flipX) {
      ctx.save();
      ctx.translate(dx + dw, dy);
      ctx.scale(-1, 1);
      ctx.drawImage(sheet.img, sp.x, sp.y, sp.w, sp.h, 0, 0, dw, dh);
      ctx.restore();
    } else {
      ctx.drawImage(sheet.img, sp.x, sp.y, sp.w, sp.h, dx, dy, dw, dh);
    }
    ctx.imageSmoothingEnabled = prev;
    return true;
  }

  return {
    has,
    get,
    draw,
    get ready() { return sheet.ready; },
    get failed() { return sheet.failed; },
    get meta() { return sheet.meta; },
  };
}
