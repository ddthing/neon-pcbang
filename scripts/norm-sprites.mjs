#!/usr/bin/env node
// 직접 뽑아 온 원본 이미지 → 게임 스프라이트 정규화 (API 호출 없음, 무료)
//
//   1. 원본 PNG를 art/sprites/raw/{id}.png 로 넣는다 (id = scripts/assets-manifest.json 의 id)
//      public/assets/sprites/{id}.png 에 원본을 그대로 넣어도 된다 — 목표 크기가 아니면 원본으로 보고 raw 로 옮긴다
//   2. npm run norm:sprites                     # raw 에 있는 것 전부 처리 (몇 번을 돌려도 같은 결과)
//      npm run norm:sprites -- --only=kiosk     # 지정한 것만
//      npm run norm:sprites -- --input=D:/내그림  # 다른 폴더에서 읽기 (raw 로 복사 후 처리)
//      npm run norm:sprites -- --prompts        # 뽑아 와야 할 파일명·크기·프롬프트 목록 출력
//      npm run norm:sprites -- --prompts-out=docs/sprite-requests.md
//   3. npm run preview:sprites → http://127.0.0.1:8791/dev/sprites 에서 검수
//
// 처리: 배경 투명화(단색 / 가짜 체커보드 / 이미 투명) → 작은 섬(워터마크) 제거 → 픽셀 격자 추정·정규화
//      → 트림 → 목표 캔버스에 정수 좌표로 하단 중앙 정렬

import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, renameSync, copyFileSync, statSync } from "node:fs";
import { join, extname, basename, resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { decodePng, encodePng, isPng } from "./lib/png.mjs";
import { processSprite, buildPrompt, nearestAspect, validateManifest } from "./lib/sprite-pipeline.mjs";

const IMAGE_EXT = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp", ".avif"]);

export function parseNormArgs(argv) {
  const out = { only: null, input: null, prompts: false, promptsOut: null };
  for (const a of argv) {
    if (a.startsWith("--only=")) out.only = a.slice(7).split(",").map((s) => s.trim()).filter(Boolean);
    else if (a.startsWith("--input=")) out.input = a.slice(8);
    else if (a === "--prompts") out.prompts = true;
    else if (a.startsWith("--prompts-out=")) { out.prompts = true; out.promptsOut = a.slice(14); }
    else throw new Error(`알 수 없는 옵션 ${a} (--only= --input= --prompts --prompts-out=)`);
  }
  return out;
}

function loadJson(path, fallback) {
  try { return JSON.parse(readFileSync(path, "utf8")); } catch { return fallback; }
}

/** Longest manifest id that a file name starts with (for "did you mean" hints). */
function guessId(name, ids) {
  const n = name.toLowerCase();
  return ids.filter((id) => n.startsWith(id)).sort((a, b) => b.length - a.length)[0] || null;
}

/** Markdown request sheet: file name, size, ratio, full prompt for every asset. */
export function promptSheet(manifest) {
  const lines = [
    "# 직접 뽑아 올 스프라이트 목록",
    "",
    "`npm run norm:sprites -- --prompts-out=docs/sprite-requests.md` 로 다시 만들 수 있습니다 (원본: `scripts/assets-manifest.json`).",
    "",
    "## 넣는 법",
    "",
    "- 한 장에 **한 개**만. 파일명은 아래 표의 **파일명 그대로** (`kiosk.png`).",
    "- **PNG**로 저장. 배경은 단색 마젠타(#FF00FF)가 가장 좋고, 이미 투명하거나 회색 체커보드가 그려져 있어도 처리됩니다.",
    "- 크기는 커도 됩니다(512~1024px 권장). 스크립트가 격자를 찾아 목표 크기로 줄입니다.",
    "- 넣을 곳: `art/sprites/raw/` → `npm run norm:sprites` → `npm run preview:sprites` 로 검수.",
    "- 가능하면 `art/props/src/gemini-props-sheet-b.webp` 를 같이 첨부해 화풍을 맞춰 달라고 하세요.",
    "",
    "## 목록",
    "",
    "| # | 파일명 | 분류 | 목표 크기 | 비율 | 게임에서 교체 |",
    "| --- | --- | --- | --- | --- | --- |",
  ];
  manifest.assets.forEach((a, i) => {
    lines.push(`| ${i + 1} | \`${a.id}.png\` | ${a.category} | ${a.targetWidth}×${a.targetHeight} | ${nearestAspect(a.targetWidth, a.targetHeight)} | ${(a.replaces || []).length ? "즉시" : "검수 전용"} |`);
  });
  lines.push("", "## 프롬프트", "");
  for (const a of manifest.assets) {
    lines.push(`### \`${a.id}.png\` — ${a.targetWidth}×${a.targetHeight}`, "", "```text",
      `${buildPrompt(manifest, a)}\n\nAspect ratio ${nearestAspect(a.targetWidth, a.targetHeight)}.`, "```", "");
  }
  return lines.join("\n");
}

export async function run(argv, { root = fileURLToPath(new URL("..", import.meta.url)), log = console.log } = {}) {
  const opts = parseNormArgs(argv);
  const manifest = JSON.parse(readFileSync(join(root, "scripts/assets-manifest.json"), "utf8"));
  const propNames = Object.keys(loadJson(join(root, "public/assets/props/props.json"), { sprites: {} }).sprites || {});
  const errors = validateManifest(manifest, propNames.length ? propNames : null);
  if (errors.length) throw new Error(`assets-manifest.json 오류:\n  ${errors.join("\n  ")}`);

  if (opts.prompts) {
    const sheet = promptSheet(manifest);
    if (opts.promptsOut) {
      const out = resolve(root, opts.promptsOut);
      mkdirSync(dirname(out), { recursive: true });
      writeFileSync(out, `${sheet}\n`);
      log(`요청 목록 ${manifest.assets.length}개 → ${opts.promptsOut}`);
    } else log(sheet);
    return { ok: true, results: [] };
  }

  const byId = new Map(manifest.assets.map((a) => [a.id, a]));
  const ids = [...byId.keys()];
  if (opts.only) {
    const unknown = opts.only.filter((id) => !byId.has(id));
    if (unknown.length) throw new Error(`manifest 에 없는 id: ${unknown.join(", ")}`);
  }
  const outDir = join(root, "public/assets/sprites");
  const rawDir = join(root, "art/sprites/raw");
  mkdirSync(outDir, { recursive: true });
  mkdirSync(rawDir, { recursive: true });
  const indexPath = join(outDir, "index.json");
  const index = loadJson(indexPath, { version: 1, sprites: {} });
  const notes = [];

  // (a) 다른 폴더에서 가져오기
  if (opts.input) {
    const src = resolve(root, opts.input);
    if (!existsSync(src)) throw new Error(`--input 폴더가 없습니다: ${opts.input}`);
    for (const f of readdirSync(src)) {
      const id = basename(f, extname(f)).toLowerCase();
      if (byId.has(id) && IMAGE_EXT.has(extname(f).toLowerCase())) copyFileSync(join(src, f), join(rawDir, `${id}${extname(f).toLowerCase()}`));
    }
  }
  // (b) public/assets/sprites 에 원본을 바로 넣은 경우 → 목표 크기가 아니면 raw 로 옮김
  for (const f of readdirSync(outDir)) {
    const ext = extname(f).toLowerCase();
    const id = basename(f, extname(f)).toLowerCase();
    if (!IMAGE_EXT.has(ext) || !byId.has(id)) continue;
    const a = byId.get(id);
    const p = join(outDir, f);
    const buf = readFileSync(p);
    let isTarget = false;
    if (ext === ".png" && isPng(buf)) {
      try { const img = decodePng(buf); isTarget = img.width === a.targetWidth && img.height === a.targetHeight; } catch { /* treat as source */ }
    }
    if (!isTarget) {
      renameSync(p, join(rawDir, `${id}${ext}`));
      notes.push(`public/assets/sprites/${f} 는 원본으로 보고 art/sprites/raw/ 로 옮겼습니다`);
    }
  }

  // (c) raw 폴더 스캔
  const found = new Map();   // id → file
  const unknown = [], wrongFormat = [];
  for (const f of readdirSync(rawDir)) {
    const ext = extname(f).toLowerCase();
    if (!IMAGE_EXT.has(ext) || statSync(join(rawDir, f)).isDirectory()) continue;
    const id = basename(f, extname(f)).toLowerCase();
    if (!byId.has(id)) { unknown.push(f); continue; }
    if (ext !== ".png") { wrongFormat.push(f); continue; }
    found.set(id, f);
  }
  for (const n of notes) log(`  · ${n}`);
  for (const f of wrongFormat) log(`  ✗ ${f}  PNG가 아닙니다 — PNG로 저장(변환)해서 다시 넣어 주세요`);
  for (const f of unknown) {
    const g = guessId(basename(f, extname(f)), ids);
    log(`  ? ${f}  manifest 에 없는 이름${g ? ` — ${g}.png 로 바꾸면 처리됩니다` : ""}`);
  }

  const targets = (opts.only || [...found.keys()]).filter((id) => {
    if (found.has(id)) return true;
    log(`  - ${id}  원본 없음 (art/sprites/raw/${id}.png)`);
    return false;
  });
  if (!targets.length) {
    log(`처리할 원본이 없습니다. art/sprites/raw/ 에 {id}.png 로 넣어 주세요. 목록: npm run norm:sprites -- --prompts`);
    return { ok: wrongFormat.length === 0, results: [] };
  }

  log(`정규화 ${targets.length}개 (API 호출 없음)`);
  const results = [];
  for (const id of targets) {
    const a = byId.get(id);
    try {
      const raw = readFileSync(join(rawDir, found.get(id)));
      if (!isPng(raw)) throw new Error("확장자는 .png 인데 내용이 PNG가 아닙니다 (JPEG/WebP를 이름만 바꾼 듯) — PNG로 다시 저장해 주세요");
      const { image, report } = processSprite(decodePng(raw), a, { background: manifest.background?.color });
      writeFileSync(join(outDir, `${id}.png`), encodePng(image));
      index.sprites[id] = {
        w: a.targetWidth, h: a.targetHeight, anchor: a.anchor, category: a.category,
        replaces: a.replaces || [], model: "manual", source: found.get(id), generatedAt: new Date().toISOString(), report,
      };
      results.push({ id, status: "ok", ...report });
      log(`  ✓ ${id}  ${report.source} [${report.background}] → 격자 ${report.native} → ${report.final} (${report.method}, ${report.colors}색)` +
        `${report.droppedIslandPx ? `, 떨어진 점 ${report.droppedIslandPx}px 제거` : ""}${report.undersized ? "  ※ 목표보다 많이 작음 — 더 크게/단순하게 다시 뽑기 권장" : ""}`);
    } catch (err) {
      results.push({ id, status: "failed", error: String(err.message) });
      log(`  ✗ ${id}  ${String(err.message).slice(0, 200)}`);
    }
  }
  index.updatedAt = new Date().toISOString();
  writeFileSync(indexPath, `${JSON.stringify(index, null, 2)}\n`);

  const ok = results.filter((r) => r.status === "ok"), failed = results.filter((r) => r.status === "failed");
  log(`\n요약: 성공 ${ok.length} · 실패 ${failed.length} · 아직 없음 ${ids.filter((id) => !index.sprites[id]).length}/${ids.length}`);
  log("검수: npm run preview:sprites → http://127.0.0.1:8791/dev/sprites");
  return { ok: failed.length === 0 && wrongFormat.length === 0, results };
}

const isMain = Boolean(process.argv[1]) && pathToFileURL(process.argv[1]).href === import.meta.url;
if (isMain) {
  run(process.argv.slice(2)).then((r) => { process.exitCode = r.ok ? 0 : 1; }).catch((err) => {
    console.error(`\n오류: ${err.message}`);
    process.exitCode = 1;
  });
}
