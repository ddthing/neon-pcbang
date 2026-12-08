#!/usr/bin/env node
// 웹 제미나이 가구 업그레이드 꾸러미 만들기
//  1) docs/gemini/furniture-round-N.md : 지시서(furniture-brief.md) + 이번 차수 가구의 크기·높이·지금 코드
//  2) .workbench/furniture/index.html  : 지금 모델 vs 새 모델 3D 비교 작업대 (게임 렌더러를 한 파일로 묶음, esbuild 필요: npx esbuild)
// 사용: node scripts/build-furniture-workbench.mjs [--no-bundle]
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { FURNITURE_CATALOG } from "../public/tycoon-engine.mjs";
import { TARGET_IDS, ROUNDS } from "./workbench/furniture-targets.mjs";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const renderer = read("public/tycoon-renderer.js");
const upgraded = read("public/tycoon-furniture-models.mjs");

// 이미 업그레이드돼 tycoon-furniture-models.mjs로 옮긴 가구는 그쪽 함수 본문을 「지금 코드」로 쓴다.
export function modelSource(src, id) {
  const at = src.indexOf(`\n  ${id}(b, `);
  if (at < 0) return null;
  const end = src.indexOf("\n  },", at);
  return src.slice(at + 1, end + 5);
}

/** 이름으로 함수 소스 전체 (중괄호 짝 맞추기) */
export function functionSource(src, name) {
  const start = src.search(new RegExp(`^function ${name}\\(`, "m"));
  if (start < 0) throw new Error(`function ${name} not found`);
  let depth = 0;
  for (let i = src.indexOf("{", start); i < src.length; i++) {
    if (src[i] === "{") depth++;
    else if (src[i] === "}" && --depth === 0) return src.slice(start, i + 1);
  }
  throw new Error(`unbalanced ${name}`);
}

/** furnitureModel 의 switch 에서 id 의 case 덩어리 (묶인 case 라벨은 건너뛰고 본문 끝까지) */
export function caseSource(fnSrc, id) {
  const lines = fnSrc.split("\n");
  const isLabel = (l) => /^ {4}(case "|default:)/.test(l);
  const at = lines.findIndex((l) => l.startsWith(`    case "${id}":`));
  if (at < 0) return null;
  let i = at + 1;
  while (i < lines.length && isLabel(lines[i])) i++;
  let end = i;
  while (end < lines.length && !isLabel(lines[end]) && !/^ {2}\}/.test(lines[end])) end++;
  return [lines[at], ...lines.slice(i, end)].join("\n").replace(/\n\s*$/, "");
}

const HEIGHT_SRC = renderer.slice(renderer.indexOf("const FURNITURE_HEIGHT = {"), renderer.indexOf("};", renderer.indexOf("const FURNITURE_HEIGHT = {")));
const heightOf = (id) => Number((HEIGHT_SRC.match(new RegExp(`\\b${id}: ([0-9.]+)`)) || [])[1]) || 1.35;
const furnSrc = functionSource(renderer, "furnitureModel");
const HELPERS = ["sofa", "kiosk", "vending", "arcadeCab"];

function roundDoc(round) {
  const brief = read("docs/gemini/furniture-brief.md");
  const rows = round.ids.map((id) => {
    const def = FURNITURE_CATALOG.find((f) => f.id === id);
    return `| \`${id}\` | ${def.name} | ${def.w}×${def.h} | ${heightOf(id)} | ${String(def.desc || "").replace(/\|/g, "/")} |`;
  });
  const used = new Set();
  const codes = round.ids.map((id) => {
    const c = caseSource(furnSrc, id) || modelSource(upgraded, id) || `    case "${id}": // (지금 코드 없음)`;
    for (const h of HELPERS) if (new RegExp(`\\b${h}\\(b`).test(c)) used.add(h);
    return c;
  });
  const helperCode = [...used].map((h) => functionSource(renderer, h)).join("\n\n");
  return `${brief}
---

## 이번 차수 대상 — ${round.no}차 「${round.title}」 (${round.ids.length}종)

| id | 이름 | 바닥 칸 (가로×깊이) | 높이 | 게임 속 설명 |
|---|---|---|---|---|
${rows.join("\n")}

### 지금 코드 (참고용 — 이걸 더 풍성하게 다시 만든다)

지금 코드는 \`furnitureModel(b, itemId, cx, cz, w, d, M, P)\` 안의 \`switch\` 조각이다. \`PALETTE\` = \`K.PALETTE\`, \`boxAt\` = \`K.boxAt\`, \`softShadow\` = \`K.softShadow\`, \`plant\` = \`K.plant\`.

\`\`\`js
${codes.join("\n\n")}
\`\`\`
${helperCode ? `
지금 코드가 부르는 매장 공용 함수 (새 모델에선 부르지 말고 함수 안에 직접 그린다. 시그니처 \`(b, x, z, ry, hex, pick)\`의 ry·pick은 무시):

\`\`\`js
${helperCode}
\`\`\`
` : ""}`;
}

mkdirSync(new URL("docs/gemini/", root), { recursive: true });
for (const r of ROUNDS) {
  writeFileSync(new URL(`docs/gemini/furniture-round-${r.no}.md`, root), roundDoc(r));
  console.log(`docs/gemini/furniture-round-${r.no}.md (${r.ids.length}종)`);
}

if (!process.argv.includes("--no-bundle")) {
  const out = new URL(".workbench/furniture/", root);
  mkdirSync(out, { recursive: true });
  execFileSync("npx", ["--yes", "esbuild@0.28.2", "scripts/workbench/furniture-workbench.mjs", "--bundle", "--format=esm", "--minify",
    `--outfile=${new URL("app.js", out).pathname}`, "--log-level=warning"], { cwd: new URL(".", root).pathname, stdio: "inherit" });
  writeFileSync(new URL("index.html", out), read("scripts/workbench/furniture-workbench.html"));
  console.log(`.workbench/furniture/ (index.html + app.js, ${TARGET_IDS.length}종)`);
}
