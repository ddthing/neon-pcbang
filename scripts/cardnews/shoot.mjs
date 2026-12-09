// 카드뉴스 사진 찍기 공통 — git ref(또는 작업 폴더)의 게임 렌더러를 띄워 그림을 찍고, 전/후를 같은 틀로 자른다.
// render-furniture.mjs · render-character.mjs 가 쓴다. 지침: docs/cardnews-guide.md
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync, spawn } from "node:child_process";
import { createRequire } from "node:module";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
export const chromium = () => createRequire(import.meta.url)("playwright").chromium;

/** --key value / --flag 인자 읽기 */
export function parseArgs(argv) {
  const o = {};
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith("--")) continue;
    const next = argv[i + 1];
    o[argv[i].slice(2)] = next == null || next.startsWith("--") ? true : (i++, next);
  }
  return o;
}

/** ref 의 public/·app/ 을 임시 폴더로 꺼낸다. ref 가 없으면 작업 폴더. patch(src) 로 렌더러 임시 복사본만 고칠 수 있다 */
function tree(ref, patch) {
  if (!ref && !patch) return { dir: ROOT, tmp: null };
  const dir = mkdtempSync(join(tmpdir(), "cardnews-"));
  if (ref) execFileSync("sh", ["-c", `git -C "${ROOT}" archive "${ref}" public app | tar -x -C "${dir}"`]);
  else execFileSync("cp", ["-r", join(ROOT, "public"), join(ROOT, "app"), dir]);
  if (patch) {
    const f = join(dir, "public/tycoon-renderer.js");
    writeFileSync(f, patch(readFileSync(f, "utf8"), ref || "작업 폴더"));
  }
  return { dir, tmp: dir };
}

/**
 * ref 의 렌더러로 그림을 찍는다. job(R, jobs) 는 브라우저 안에서 돈다 (R = tycoon-renderer.js 모듈).
 * 돌려주는 값: { key: PNG dataURL | null }
 */
export async function shoot(browser, { ref = null, port, patch = null, job, jobs }) {
  const t = tree(ref, patch);
  const srv = spawn(process.execPath, [join(ROOT, "scripts/dev/static-preview.mjs"), t.dir, String(port)], { stdio: ["ignore", "pipe", "inherit"] });
  try {
    await new Promise((ok, no) => { srv.stdout.on("data", (d) => /ready/.test(d) && ok()); srv.on("exit", () => no(new Error("미리보기 서버가 꺼짐"))); });
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${port}/__cardnews.html`);
    const res = await page.evaluate(async ({ src, jobs }) => {
      const R = await import("/tycoon-renderer.js");
      return (0, eval)(`(${src})`)(R, jobs);
    }, { src: job.toString(), jobs });
    await page.close();
    return res;
  } finally {
    srv.kill();
    if (t.tmp) rmSync(t.tmp, { recursive: true, force: true });
  }
}

/**
 * 전/후를 겹친 테두리 + 여백(margin)으로 4:3 에 맞춰 같은 틀로 잘라 webp 로 저장한다.
 * 결과 파일: <out>/<key>-a.webp (후), <key>-b.webp (전). 돌려주는 값: { saved, miss, noBefore }
 */
export async function cropPairs(browser, { keys, after, before, out, margin = 0.08, w = 480, h = 360 }) {
  const page = await browser.newPage();
  const r = await page.evaluate(async ({ keys, after, before, margin, w, h }) => {
    const load = (u) => new Promise((ok) => { if (!u) return ok(null); const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = u; });
    const bbox = (im) => {
      const c = new OffscreenCanvas(im.width, im.height), x = c.getContext("2d"); x.drawImage(im, 0, 0);
      const d = x.getImageData(0, 0, im.width, im.height).data;
      let l = im.width, t = im.height, r = -1, b = -1;
      for (let y = 0; y < im.height; y++) for (let i = 0; i < im.width; i++) if (d[(y * im.width + i) * 4 + 3] > 8) { if (i < l) l = i; if (i > r) r = i; if (y < t) t = y; if (y > b) b = y; }
      return r < 0 ? null : [l, t, r + 1, b + 1];
    };
    const toUrl = (im, box) => {
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      c.getContext("2d").drawImage(im, box[0], box[1], box[2], box[3], 0, 0, w, h);
      return c.toDataURL("image/webp", 0.9);
    };
    const o = {}, miss = [], noBefore = [];
    for (const k of keys) {
      const a = await load(after[k]), b = await load(before?.[k]);
      const boxes = [a, b].filter(Boolean).map(bbox).filter(Boolean);
      if (!a || !boxes.length) { miss.push(k); continue; }
      const [l, t, rr, bt] = boxes.reduce((u, v) => [Math.min(u[0], v[0]), Math.min(u[1], v[1]), Math.max(u[2], v[2]), Math.max(u[3], v[3])]);
      const m = Math.max(rr - l, bt - t) * margin;
      let bw = rr - l + 2 * m, bh = bt - t + 2 * m;
      if (bw / bh < w / h) bw = bh * w / h; else bh = bw * h / w;
      const box = [(l + rr) / 2 - bw / 2, (t + bt) / 2 - bh / 2, bw, bh];
      o[`${k}-a.webp`] = toUrl(a, box);
      if (b) o[`${k}-b.webp`] = toUrl(b, box);
      else if (before) noBefore.push(k);
    }
    return { o, miss, noBefore };
  }, { keys, after, before, margin, w, h });
  await page.close();
  for (const [name, url] of Object.entries(r.o)) writeFileSync(join(out, name), Buffer.from(url.split(",")[1], "base64"));
  return { saved: Object.keys(r.o).length, miss: r.miss, noBefore: r.noBefore };
}

export function report({ saved, miss, noBefore }, out) {
  console.log(`${saved}장 → ${out}`);
  if (noBefore.length) console.warn(`전 사진 없음 (그 커밋엔 아직 없던 것 — 더 뒤 커밋을 --before 로): ${noBefore.join(", ")}`);
  if (miss.length) { console.error(`못 찍음: ${miss.join(", ")}`); process.exitCode = 1; }
}
