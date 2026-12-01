import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, mkdirSync, copyFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { decodePng, encodePng } from "../scripts/lib/png.mjs";
import {
  keyBackground, trimBounds, processSprite, placeOnCanvas, nearestAspect, ALLOWED_ASPECTS, parseArgs, selectAssets,
  validateManifest, buildPrompt, estimatePeriod, edgeProfile,
} from "../scripts/lib/sprite-pipeline.mjs";
import { run, withRetry } from "../scripts/gen-assets.mjs";
import { createSpriteStore, withSpriteOverrides } from "../public/sprite-store.mjs";
import { ambientAt, glowBands } from "../public/tycoon-lighting.mjs";

const repo = fileURLToPath(new URL("../", import.meta.url));
const manifest = JSON.parse(readFileSync(join(repo, "scripts/assets-manifest.json"), "utf8"));
const propNames = Object.keys(JSON.parse(readFileSync(join(repo, "public/assets/props/props.json"), "utf8")).sprites);

const COLORS = { k: [59, 40, 32], p: [244, 194, 215], v: [200, 182, 226], y: [255, 209, 102], n: [158, 212, 177], m: [255, 0, 255] };

/** 논리 W×H 도트 그림 (1칸 외곽선 + 무늬 + 안쪽 마젠타 창) */
function logicalArt(W, H) {
  const art = [];
  for (let y = 0; y < H; y++) {
    const row = [];
    for (let x = 0; x < W; x++) {
      const edge = x === 0 || y === 0 || x === W - 1 || y === H - 1;
      const win = x >= 3 && x <= 5 && y >= 3 && y <= 4;
      const dot = (x * 7 + y * 3) % 5 === 0;
      row.push(edge ? "k" : win ? "m" : dot ? "y" : y < H / 2 ? "p" : "v");
    }
    art.push(row);
  }
  return art;
}

/** AI 가짜 픽셀아트 흉내: 비정수 배율 확대 + 칸 경계 번짐 + 마젠타 배경 */
function fakeAiImage(art, scale, pad = 30) {
  const H = art.length, W = art[0].length;
  const SW = Math.round(W * scale) + pad * 2, SH = Math.round(H * scale) + pad * 2;
  const data = new Uint8ClampedArray(SW * SH * 4);
  for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
    const ax = Math.floor((x - pad) / scale), ay = Math.floor((y - pad) / scale);
    const key = ax >= 0 && ay >= 0 && ax < W && ay < H ? art[ay][ax] : "m";
    let col = COLORS[key];
    const fx = ((x - pad) / scale) % 1, fy = ((y - pad) / scale) % 1;
    if (key !== "m" && (fx < 0.1 || fy < 0.1)) col = col.map((v, i) => Math.round(v * 0.85 + COLORS.m[i] * 0.15));
    const o = (y * SW + x) * 4;
    data[o] = col[0]; data[o + 1] = col[1]; data[o + 2] = col[2]; data[o + 3] = 255;
  }
  return { width: SW, height: SH, data };
}

// ── PNG ─────────────────────────────────────────────────
test("png codec: RGBA round-trips exactly", () => {
  const img = { width: 3, height: 2, data: new Uint8ClampedArray([255, 0, 0, 255, 0, 255, 0, 128, 0, 0, 255, 0, 1, 2, 3, 4, 250, 251, 252, 253, 9, 8, 7, 255]) };
  const back = decodePng(encodePng(img));
  assert.equal(back.width, 3);
  assert.deepEqual([...back.data], [...img.data]);
});

// ── 후처리 ──────────────────────────────────────────────
test("chroma key: flood-fill from the border removes the background but keeps enclosed key-colored pixels", () => {
  const raw = fakeAiImage(logicalArt(10, 10), 8);
  const { image } = keyBackground(raw, [255, 0, 255]);
  const corner = image.data[3];
  assert.equal(corner, 0);
  const b = trimBounds(image, 128);
  assert.ok(Math.abs(b.w - 80) <= 2 && Math.abs(b.h - 80) <= 2);
  // 안쪽 창(마젠타)은 외곽선으로 둘러싸여 있어 남아야 한다
  const cx = b.x + Math.round(4.5 * 8), cy = b.y + Math.round(3.5 * 8);
  assert.equal(image.data[(cy * image.width + cx) * 4 + 3], 255);
});

test("grid recovery: blurry non-integer upscales snap back to the exact logical grid", () => {
  for (const [W, H, scale] of [[12, 18, 6.6], [16, 20, 14.2], [20, 24, 19.3], [24, 30, 9.7]]) {
    const art = logicalArt(W, H);
    const { image, report } = processSprite(fakeAiImage(art, scale), { id: "t", targetWidth: 32, targetHeight: 40, anchor: "bottom-center" });
    assert.equal(report.native, `${W}x${H}`, `scale ${scale}`);
    assert.equal(report.method, "native");
    assert.equal(image.width, 32);
    assert.equal(image.height, 40);
    // 발바닥 하단 중앙 정렬 + 알파 0/255 + 내용이 원본 도트와 일치
    const ox = Math.floor((32 - W) / 2), oy = 40 - H;
    let mismatch = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const o = ((oy + y) * 32 + ox + x) * 4;
      const want = COLORS[art[y][x]];
      if (Math.hypot(image.data[o] - want[0], image.data[o + 1] - want[1], image.data[o + 2] - want[2]) > 40) mismatch++;
    }
    assert.ok(mismatch <= Math.ceil(W * H * 0.02), `scale ${scale}: ${mismatch} wrong pixels`);
    for (let o = 3; o < image.data.length; o += 4) assert.ok(image.data[o] === 0 || image.data[o] === 255);
  }
});

test("grid recovery never upscales; oversized drawings are majority-voted down to fit the target box", () => {
  const { image, report } = processSprite(fakeAiImage(logicalArt(40, 40), 9), { id: "t", targetWidth: 24, targetHeight: 24, anchor: "bottom-center" });
  assert.equal(report.native, "40x40");
  assert.equal(report.method, "fitted");
  assert.equal(image.width, 24);
  const b = trimBounds(image);
  assert.ok(b.w <= 24 && b.h <= 24 && b.h >= 22);
});

test("edge-coverage period estimate prefers the true cell over its multiples", () => {
  const art = logicalArt(12, 12);
  const raw = fakeAiImage(art, 7.5, 0);
  const est = estimatePeriod(edgeProfile(raw, "x"), { min: 3, max: 30 });
  assert.ok(Math.abs(est.size - 7.5) < 1.2, `size ${est.size}`);
});

test("placement: integer bottom-center or center anchor", () => {
  const img = { width: 5, height: 3, data: new Uint8ClampedArray(5 * 3 * 4).fill(255) };
  assert.deepEqual(placeOnCanvas(img, 16, 20).offset, { x: 5, y: 17 });
  assert.deepEqual(placeOnCanvas(img, 16, 20, "center").offset, { x: 5, y: 8 });
});

// ── 명세서 · CLI ─────────────────────────────────────────
test("manifest: valid ids/sizes/anchors, replaces only real atlas sprites, covers the requested asset families", () => {
  assert.deepEqual(validateManifest(manifest, propNames), []);
  const ids = manifest.assets.map((a) => a.id);
  assert.ok(manifest.assets.filter((a) => a.category === "character").length >= 11, "boss + 4 staff + 6 guests");
  for (const need of ["desk_pc_lv1", "chair_gaming_lav", "kiosk", "partition", "fridge_drinks", "ramen_stove", "pos_counter", "vending_pink", "arcade_cab", "gacha_machine"]) {
    assert.ok(ids.includes(need), need);
  }
  assert.match(manifest.masterStyle.join(" "), /#3B2820/);
  assert.equal(manifest.background.color, "#FF00FF");
  const p = buildPrompt(manifest, manifest.assets[0]);
  assert.match(p, /32x40 logical pixels/);
  assert.match(p, /Subject:/);
  for (const a of manifest.assets) assert.ok(ALLOWED_ASPECTS.includes(nearestAspect(a.targetWidth, a.targetHeight)), a.id);
  assert.equal(nearestAspect(32, 40), "4:5");
  assert.equal(nearestAspect(32, 32), "1:1");
});

test("CLI options and selection: missing-only by default, --only exact, --force everything", () => {
  assert.deepEqual(parseArgs(["--only=a,b", "--force", "--no-ref", "--concurrency=9"]).only, ["a", "b"]);
  assert.equal(parseArgs(["--concurrency=9"]).concurrency, 4);
  assert.throws(() => parseArgs(["--bogus"]));
  const m = { assets: [{ id: "a" }, { id: "b" }, { id: "c" }] };
  assert.deepEqual(selectAssets(m, new Set(["a"]), {}).map((x) => x.id), ["b", "c"]);
  assert.deepEqual(selectAssets(m, new Set(["a"]), { force: true }).map((x) => x.id), ["a", "b", "c"]);
  assert.deepEqual(selectAssets(m, new Set(["a", "b", "c"]), { only: ["a"] }).map((x) => x.id), ["a"]);
  assert.throws(() => selectAssets(m, new Set(), { only: ["zzz"] }), /unknown asset id/);
});

test("retry: backs off on 429/5xx, gives up immediately on 4xx", async () => {
  let n = 0;
  const waits = [];
  const out = await withRetry(async () => { if (++n < 3) throw Object.assign(new Error("busy"), { status: 429, retryable: true }); return "ok"; },
    { sleep: async (ms) => waits.push(ms), baseMs: 100 });
  assert.equal(out, "ok");
  assert.equal(waits.length, 2);
  assert.ok(waits[1] > waits[0]);
  let m = 0;
  await assert.rejects(withRetry(async () => { m++; throw Object.assign(new Error("bad"), { status: 400, retryable: false }); }, { sleep: async () => {} }));
  assert.equal(m, 1);
});

function tempProject() {
  const root = mkdtempSync(join(tmpdir(), "gen-assets-"));
  mkdirSync(join(root, "scripts"), { recursive: true });
  mkdirSync(join(root, "public/assets/props"), { recursive: true });
  copyFileSync(join(repo, "scripts/assets-manifest.json"), join(root, "scripts/assets-manifest.json"));
  copyFileSync(join(repo, "public/assets/props/props.json"), join(root, "public/assets/props/props.json"));
  return root;
}

function fakeGemini({ failFirst = 0, status = 429 } = {}) {
  const png = encodePng(fakeAiImage(logicalArt(20, 26), 12));
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, body: JSON.parse(init.body), headers: init.headers });
    if (calls.length <= failFirst) return new Response(JSON.stringify({ error: { message: "slow down" } }), { status });
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "here" }, { inlineData: { mimeType: "image/png", data: png.toString("base64") } }] } }] }), { status: 200 });
  };
  return { fetchImpl, calls };
}

test("gen-assets: generates only the requested ids, retries 429, writes 1x sprite + index, never logs the key", async () => {
  const root = tempProject();
  const logs = [];
  try {
    const { fetchImpl, calls } = fakeGemini({ failFirst: 1 });
    const key = "test-key-not-real";
    const res = await run(["--only=boss_cat"], { root, env: { GEMINI_API_KEY: key }, fetchImpl, log: (s) => logs.push(String(s)), sleep: async () => {} });
    assert.equal(res.ok, true);
    assert.equal(calls.length, 2, "one retry after 429");
    const body = calls[1].body;
    assert.deepEqual(body.generationConfig.responseModalities, ["TEXT", "IMAGE"]);
    assert.equal(body.generationConfig.imageConfig.aspectRatio, "4:5");
    assert.match(calls[1].url, /gemini-nano-banana-2\.1:generateContent$/);
    assert.equal(calls[1].headers["x-goog-api-key"], key);
    const sprite = decodePng(readFileSync(join(root, "public/assets/sprites/boss_cat.png")));
    assert.equal(sprite.width, 32);
    assert.equal(sprite.height, 40);
    const index = JSON.parse(readFileSync(join(root, "public/assets/sprites/index.json"), "utf8"));
    assert.equal(index.sprites.boss_cat.report.native, "20x26");
    assert.ok(existsSync(join(root, "art/sprites/raw/boss_cat.png")), "raw kept for --reprocess");
    assert.ok(!logs.join("\n").includes(key), "API key must never be printed");

    // 이미 있는 것은 건너뜀 · --reprocess 는 API 없이 다시 처리
    const before = calls.length;
    await run(["--reprocess", "--only=boss_cat"], { root, env: {}, fetchImpl, log: () => {}, sleep: async () => {} });
    assert.equal(calls.length, before);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("gen-assets: dry-run needs no key; missing key and 401 stop with a clear message", async () => {
  const root = tempProject();
  try {
    const dry = await run(["--dry-run", "--only=kiosk"], { root, env: {}, fetchImpl: async () => { throw new Error("no network in dry-run"); }, log: () => {} });
    assert.equal(dry.results[0].status, "dry-run");
    await assert.rejects(run(["--only=kiosk"], { root, env: {}, log: () => {} }), /GEMINI_API_KEY/);
    const { fetchImpl } = fakeGemini({ failFirst: 5, status: 401 });
    await assert.rejects(run(["--only=kiosk"], { root, env: { GEMINI_API_KEY: "x" }, fetchImpl, log: () => {}, sleep: async () => {} }), /인증 실패/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

// ── 하이브리드 로더 · 라이팅 ─────────────────────────────
test("hybrid loader: generated sprites replace atlas props at the same foot point; everything else falls back", async () => {
  const store = createSpriteStore({
    loadIndex: async () => ({ sprites: { kiosk: { w: 24, h: 40, anchor: "bottom-center", replaces: ["kiosk_front"] } } }),
    loadImage: async () => ({ width: 24, height: 40 }),
  });
  await store.loaded;
  const atlasCalls = [];
  const sheet = {
    ready: true, failed: false, meta: {},
    has: () => true,
    get: (name) => ({ kiosk_front: { w: 28, h: 55, drawW: 20, drawH: 34 }, sofa_mint: { w: 73, h: 37 } })[name] || null,
    draw: (...a) => { atlasCalls.push(a[1]); return true; },
  };
  const hybrid = withSpriteOverrides(sheet, store);
  const draws = [];
  const ctx = { imageSmoothingEnabled: true, drawImage: (...a) => draws.push(a), save() {}, restore() {}, translate() {}, scale() {} };
  assert.equal(hybrid.draw(ctx, "kiosk_front", 100, 200), true);
  // 원래 자리(20×34)의 발바닥 = (110, 234) → 24×40 스프라이트 좌상단 (98, 194), 1배
  assert.deepEqual(draws[0].slice(1), [98, 194, 24, 40]);
  assert.equal(ctx.imageSmoothingEnabled, true, "smoothing restored");
  hybrid.draw(ctx, "sofa_mint", 0, 0);
  assert.deepEqual(atlasCalls, ["sofa_mint"]);

  const empty = createSpriteStore({ loadIndex: async () => { throw new Error("404"); } });
  await empty.loaded;
  assert.equal(empty.ready, true);
  assert.equal(empty.idForProp("kiosk_front"), null);
});

test("lighting: day → dusk → night gets darker and more glow-driven; glow is stepped, not a smooth gradient", () => {
  const morning = ambientAt(9 * 60 + 30), noon = ambientAt(13 * 60), dusk = ambientAt(18 * 60), night = ambientAt(24 * 60);
  assert.ok(morning.tint[0] > morning.tint[2], "warm morning");
  assert.ok(noon.strength < dusk.strength && dusk.strength < night.strength);
  assert.ok(noon.gain < dusk.gain && dusk.gain < night.gain);
  assert.equal(night.mode, "multiply");
  assert.ok(night.tint[2] > night.tint[0], "blue night");
  const levels = new Set();
  for (let d = 0; d < 20; d += 0.25) levels.add(glowBands(d, 20));
  assert.deepEqual([...levels].sort(), [0.12, 0.3, 0.55]);
  assert.equal(glowBands(20, 20), 0);
});

test("new pipeline and runtime files contain no system emoji", () => {
  const pictographic = /\p{Extended_Pictographic}/u;
  for (const f of ["public/sprite-store.mjs", "public/tycoon-lighting.mjs"]) {
    assert.equal(pictographic.test(readFileSync(join(repo, f), "utf8")), false, f);
  }
});
