// 하이브리드 스프라이트 로더: scripts/gen-assets.mjs 가 만든 public/assets/sprites/{id}.png 를 우선 쓰고,
// 아직 없는 것은 기존 소품 아틀라스(tycoon-props.js)로 그대로 폴백한다.
// 생성 스프라이트는 항상 1배(논리 1px = 월드 1px)로, 원래 소품이 차지하던 자리의 "발바닥 하단 중앙"에 정수 좌표로 붙인다.

const BASE = "./assets/sprites/";

function defaultLoadImage(src) {
  if (typeof Image === "undefined") return Promise.reject(new Error("no browser"));
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function defaultLoadIndex(base) {
  if (typeof fetch !== "function") return { sprites: {} };
  const res = await fetch(`${base}index.json`, { cache: "no-cache" });
  return res.ok ? res.json() : { sprites: {} };
}

export function createSpriteStore({ base = BASE, loadIndex = defaultLoadIndex, loadImage = defaultLoadImage } = {}) {
  const sprites = new Map(); // id -> { img, w, h, anchor }
  const byProp = new Map();  // atlas sprite name -> id
  const state = { ready: false };

  const loaded = Promise.resolve()
    .then(() => loadIndex(base))
    .then((index) => Promise.all(Object.entries(index?.sprites || {}).map(async ([id, meta]) => {
      try {
        const img = await loadImage(`${base}${id}.png?v=${encodeURIComponent(meta.generatedAt || "1")}`);
        sprites.set(id, { img, w: meta.w ?? img.width, h: meta.h ?? img.height, anchor: meta.anchor || "bottom-center" });
        for (const name of meta.replaces || []) byProp.set(name, id);
      } catch { /* 이 스프라이트만 폴백 */ }
    })))
    .catch(() => {})
    .then(() => { state.ready = true; });

  /** 바닥 기준점(footX, footY)에 정수 좌표로 1배 그리기 */
  function drawAt(ctx, id, footX, footY, { flipX = false } = {}) {
    const sp = sprites.get(id);
    if (!sp) return false;
    const x = Math.round(footX - sp.w / 2);
    const y = sp.anchor === "center" ? Math.round(footY - sp.h / 2) : Math.round(footY - sp.h);
    const prev = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    if (flipX) {
      ctx.save();
      ctx.translate(x + sp.w, y);
      ctx.scale(-1, 1);
      ctx.drawImage(sp.img, 0, 0, sp.w, sp.h);
      ctx.restore();
    } else {
      ctx.drawImage(sp.img, x, y, sp.w, sp.h);
    }
    ctx.imageSmoothingEnabled = prev;
    return true;
  }

  return {
    loaded,
    get ready() { return state.ready; },
    has: (id) => sprites.has(id),
    get: (id) => sprites.get(id) || null,
    idForProp: (name) => byProp.get(name) || null,
    ids: () => [...sprites.keys()],
    drawAt,
  };
}

/**
 * 소품 아틀라스를 감싸, replaces 로 지정된 이름은 생성 스프라이트로 대신 그린다. API 는 createPropsSheet 와 같다.
 * 자리 계산은 원래 아틀라스 크기(drawW/drawH)를 그대로 써서 기존 배치 좌표가 바뀌지 않는다.
 */
export function withSpriteOverrides(sheet, store) {
  return {
    has: (name) => sheet.has(name) || Boolean(store.idForProp(name)),
    get: (name) => sheet.get(name),
    get ready() { return sheet.ready; },
    get failed() { return sheet.failed; },
    get meta() { return sheet.meta; },
    draw(ctx, name, x, y, opts = {}) {
      const id = store.idForProp(name);
      const sp = sheet.get(name);
      if (id && store.has(id) && sp) {
        const dw = opts.w ?? sp.drawW ?? sp.w;
        const dh = opts.h ?? sp.drawH ?? sp.h;
        return store.drawAt(ctx, id, x + dw / 2, y + dh, { flipX: opts.flipX });
      }
      return sheet.draw(ctx, name, x, y, opts);
    },
  };
}
