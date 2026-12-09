#!/usr/bin/env node
// 캐릭터 작업대 묶기: .workbench/character/ (index.html + app.js). 사용: node scripts/build-character-workbench.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";

const root = new URL("../", import.meta.url);
const out = new URL(".workbench/character/", root);
mkdirSync(out, { recursive: true });
execFileSync("npx", ["--yes", "esbuild@0.28.2", "scripts/workbench/character-workbench.mjs", "--bundle", "--format=esm", "--minify",
  `--outfile=${new URL("app.js", out).pathname}`, "--log-level=warning"], { cwd: new URL(".", root).pathname, stdio: "inherit" });
writeFileSync(new URL("index.html", out), readFileSync(new URL("scripts/workbench/character-workbench.html", root), "utf8"));
console.log(".workbench/character/ (index.html + app.js)");
