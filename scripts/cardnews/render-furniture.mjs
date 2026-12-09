#!/usr/bin/env node
// 카드뉴스용 가구 사진 찍기 — 게임 미리보기 렌더러(createFurniturePreview)로 같은 각도에서 찍는다. 지침: docs/cardnews-guide.md
// 사용: node scripts/cardnews/render-furniture.mjs --ids bear_rug,pc_seat --out <폴더> [--before <git ref>] [--after <git ref>] [--low-camera]
//   --after 를 빼면 지금 작업 폴더 코드로 찍는다. --before 를 주면 같은 틀(겹친 영역)로 잘라 전/후 크기가 맞는다.
//   --low-camera : 이웃 건물(town_*)처럼 큰 것은 기본 각도가 지붕만 보여 카메라를 낮춘다 (임시 복사본에서만 바꿈, 게임 코드는 그대로).
//   결과: <폴더>/<id>-a.webp (후), <id>-b.webp (전), 480×360
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs, shoot, cropPairs, report, chromium } from "./shoot.mjs";

const args = parseArgs(process.argv.slice(2));
if (!args.ids || !args.out) { console.error("사용: --ids a,b --out 폴더 [--before ref] [--after ref] [--low-camera]"); process.exit(2); }
const ids = String(args.ids).split(",").map((s) => s.trim()).filter(Boolean);
const out = resolve(args.out);
mkdirSync(out, { recursive: true });

const CAM_FROM = "kit.cam.position.set(1.35 * far, lookY + camElev * far, 5.6 * far);";
const CAM_TO = "if (far > 1) kit.cam.position.set(2.4 * far, lookY + 2.2 * far, 5.6 * far); else " + CAM_FROM;
const patch = args["low-camera"] ? (src, where) => {
  if (!src.includes(CAM_FROM)) { console.warn(`경고: ${where} 렌더러에 카메라 줄이 없어 --low-camera 를 못 씀 (기본 각도로 찍음)`); return src; }
  return src.replace(CAM_FROM, CAM_TO);
} : null;

async function job(R, ids) {
  const o = {};
  for (const id of ids) {
    const c = document.createElement("canvas"); c.width = 640; c.height = 480;
    const pr = R.createFurniturePreview(c);
    let ok = false; try { ok = pr.render({ itemId: id }); } catch { ok = false; }
    o[id] = ok === true ? c.toDataURL("image/png") : null;
  }
  return o;
}

const browser = await chromium().launch();
const after = await shoot(browser, { ref: args.after === true ? null : args.after, port: 8990, patch, job, jobs: ids });
const before = args.before ? await shoot(browser, { ref: args.before, port: 8991, patch, job, jobs: ids }) : null;
report(await cropPairs(browser, { keys: ids, after, before, out }), out);
await browser.close();
