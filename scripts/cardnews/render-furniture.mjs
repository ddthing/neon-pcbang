#!/usr/bin/env node
// 카드뉴스용 가구 사진 찍기 — 게임 미리보기 렌더러(createFurniturePreview)로 같은 각도에서 찍는다. 지침: docs/cardnews-guide.md
// 사용: node scripts/cardnews/render-furniture.mjs --ids bear_rug,pc_seat --out <폴더> [--before <git ref>] [--after <git ref>] [--low-camera]
//   --after 를 빼면 지금 작업 폴더 코드로 찍는다. --before 를 주면 같은 틀(겹친 영역)로 잘라 전/후 크기가 맞는다.
//   --low-camera : 이웃 건물(town_*)처럼 큰 것은 기본 각도가 지붕만 보여 카메라를 낮춘다 (임시 복사본에서만 바꿈, 게임 코드는 그대로).
//   결과: <폴더>/<id>-a.webp (후), <id>-b.webp (전), 480×360
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync, spawn } from "node:child_process";
import { createRequire } from "node:module";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, all) => (v.startsWith("--") ? [...a, [v.slice(2), all[i + 1]?.startsWith("--") || all[i + 1] == null ? true : all[i + 1]]] : a), []));
if (!args.ids || !args.out) { console.error("사용: --ids a,b --out 폴더 [--before ref] [--after ref] [--low-camera]"); process.exit(2); }
const ids = String(args.ids).split(",").map((s) => s.trim()).filter(Boolean);
const out = resolve(args.out);
mkdirSync(out, { recursive: true });

const CAM_FROM = "kit.cam.position.set(1.35 * far, lookY + camElev * far, 5.6 * far);";
const CAM_TO = "if (far > 1) kit.cam.position.set(2.4 * far, lookY + 2.2 * far, 5.6 * far); else " + CAM_FROM;

/** ref 의 public/·app/ 을 임시 폴더로 꺼낸다 (ref 없으면 작업 폴더 복사 없이 그대로) */
function tree(ref) {
  if (!ref && !args["low-camera"]) return { dir: ROOT, tmp: null };
  const dir = mkdtempSync(join(tmpdir(), "cardnews-"));
  if (ref) execFileSync("sh", ["-c", `git -C "${ROOT}" archive "${ref}" public app | tar -x -C "${dir}"`]);
  else execFileSync("cp", ["-r", join(ROOT, "public"), join(ROOT, "app"), dir]);
  if (args["low-camera"]) {
    const f = join(dir, "public/tycoon-renderer.js"), src = readFileSync(f, "utf8");
    if (!src.includes(CAM_FROM)) console.warn(`경고: ${ref || "작업 폴더"} 렌더러에 카메라 줄이 없어 --low-camera 를 못 씀 (기본 각도로 찍음)`);
    else writeFileSync(f, src.replace(CAM_FROM, CAM_TO));
  }
  return { dir, tmp: dir };
}

async function shoot(browser, ref, port) {
  const t = tree(ref);
  const srv = spawn(process.execPath, [join(ROOT, "scripts/dev/static-preview.mjs"), t.dir, String(port)], { stdio: ["ignore", "pipe", "inherit"] });
  try {
    await new Promise((ok, no) => { srv.stdout.on("data", (d) => /ready/.test(d) && ok()); srv.on("exit", () => no(new Error("미리보기 서버가 꺼짐"))); });
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${port}/__cardnews.html`);
    const res = await page.evaluate(async (ids) => {
      const R = await import("/tycoon-renderer.js");
      const o = {};
      for (const id of ids) {
        const c = document.createElement("canvas"); c.width = 640; c.height = 480;
        const pr = R.createFurniturePreview(c);
        let ok = false; try { ok = pr.render({ itemId: id }); } catch { ok = false; }
        o[id] = ok === true ? c.toDataURL("image/png") : null;
      }
      return o;
    }, ids);
    await page.close();
    return res;
  } finally {
    srv.kill();
    if (t.tmp) rmSync(t.tmp, { recursive: true, force: true });
  }
}

const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch();
const after = await shoot(browser, args.after === true ? null : args.after, 8990);
const before = args.before ? await shoot(browser, args.before, 8991) : null;

// 전/후를 겹친 테두리 + 여백 8%로 4:3 에 맞춰 같은 틀로 자른다
const page = await browser.newPage();
const files = await page.evaluate(async ({ ids, after, before }) => {
  const load = (u) => new Promise((ok) => { if (!u) return ok(null); const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = u; });
  const bbox = (im) => {
    const c = new OffscreenCanvas(im.width, im.height), x = c.getContext("2d"); x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, im.width, im.height).data;
    let l = im.width, t = im.height, r = -1, b = -1;
    for (let y = 0; y < im.height; y++) for (let i = 0; i < im.width; i++) if (d[(y * im.width + i) * 4 + 3] > 8) { if (i < l) l = i; if (i > r) r = i; if (y < t) t = y; if (y > b) b = y; }
    return r < 0 ? null : [l, t, r + 1, b + 1];
  };
  const toUrl = async (im, box) => {
    const c = document.createElement("canvas"); c.width = 480; c.height = 360;
    c.getContext("2d").drawImage(im, box[0], box[1], box[2], box[3], 0, 0, 480, 360);
    return c.toDataURL("image/webp", 0.9);
  };
  const o = {}, miss = [], noBefore = [];
  for (const id of ids) {
    const a = await load(after[id]), b = await load(before?.[id]);
    if (!a) { miss.push(id); continue; }
    const boxes = [a, b].filter(Boolean).map(bbox).filter(Boolean);
    if (!boxes.length) { miss.push(id); continue; }
    let [l, t, r, bt] = boxes.reduce((u, v) => [Math.min(u[0], v[0]), Math.min(u[1], v[1]), Math.max(u[2], v[2]), Math.max(u[3], v[3])]);
    const m = Math.max(r - l, bt - t) * 0.08;
    let w = r - l + 2 * m, h = bt - t + 2 * m;
    if (w / h < 4 / 3) w = h * 4 / 3; else h = w * 3 / 4;
    const box = [(l + r) / 2 - w / 2, (t + bt) / 2 - h / 2, w, h];
    o[`${id}-a.webp`] = await toUrl(a, box);
    if (b) o[`${id}-b.webp`] = await toUrl(b, box);
    else if (before) noBefore.push(id);
  }
  return { o, miss, noBefore };
}, { ids, after, before });
await browser.close();
for (const [name, url] of Object.entries(files.o)) writeFileSync(join(out, name), Buffer.from(url.split(",")[1], "base64"));
console.log(`${Object.keys(files.o).length}장 → ${out}`);
if (files.noBefore.length) console.warn(`전 사진 없음(그 커밋엔 이 가구가 미리보기에 없음 — 그 차수의 「준비」 커밋 뒤를 --before 로): ${files.noBefore.join(", ")}`);
if (files.miss.length) { console.error(`못 찍음(미리보기에 없는 id): ${files.miss.join(", ")}`); process.exitCode = 1; }
