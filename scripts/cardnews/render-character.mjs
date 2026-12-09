#!/usr/bin/env node
// 카드뉴스용 캐릭터(옷·모자·머리·소품) 사진 찍기 — 게임 미리보기 렌더러(createChibiPreview). 지침: docs/cardnews-guide.md
// 사용: node scripts/cardnews/render-character.mjs --list <목록.json> --out <폴더> [--before <git ref>] [--after <git ref>]
//   목록.json: [{ "key": "outfit_hoodie", "code": "1002000 1", "framing": "full|body|bust", "dir": "down|right|up|left" }, …]
//     code = 아바타 코드 8자리 hex (종족·머리·머리색·옷·모자·소품·무늬·표정, public/tycoon-wardrobe.mjs). 공백은 무시.
//   목록 대신 { "groups": [{ "before": ref, "after": ref, "list": [...] }, …] } 을 주면 묶음마다 자기 ref 로 찍는다 (--before/--after 는 무시).
//   결과: <폴더>/<key>-a.webp (후), <key>-b.webp (전), 480×360 — 전/후는 같은 틀로 자른다.
import { mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs, shoot, cropPairs, report, chromium } from "./shoot.mjs";

const args = parseArgs(process.argv.slice(2));
if (!args.list || !args.out) { console.error("사용: --list 목록.json --out 폴더 [--before ref] [--after ref]"); process.exit(2); }
const raw = JSON.parse(readFileSync(resolve(args.list), "utf8"));
const norm = (l) => l.map((x) => ({ ...x, code: String(x.code).replace(/\s+/g, "") }));
const groups = Array.isArray(raw)
  ? [{ before: args.before || null, after: args.after === true ? null : args.after || null, list: norm(raw) }]
  : raw.groups.map((g) => ({ before: g.before || null, after: g.after || null, list: norm(g.list) }));
const out = resolve(args.out);
mkdirSync(out, { recursive: true });

async function job(R, list) {
  const o = {};
  for (const x of list) {
    const c = document.createElement("canvas"); c.width = 720; c.height = 720;
    const pr = R.createChibiPreview(c);
    let ok = false;
    try { ok = pr.render(x.code, { role: "player", dir: x.dir || "down", framing: x.framing || "full" }) !== false; } catch { ok = false; }
    o[x.key] = ok ? c.toDataURL("image/png") : null;
    pr.dispose?.();
  }
  return o;
}

const browser = await chromium().launch();
for (const g of groups) {
  const after = await shoot(browser, { ref: g.after, port: 8992, job, jobs: g.list });
  const before = g.before ? await shoot(browser, { ref: g.before, port: 8993, job, jobs: g.list }) : null;
  report(await cropPairs(browser, { keys: g.list.map((x) => x.key), after, before, out, margin: 0.06 }), out);
}
await browser.close();
