#!/usr/bin/env node
// Gemini 이미지 API → 픽셀 정규화 → public/assets/sprites/{id}.png 일괄 생성.
//
//   npm run gen:assets                              # 아직 없는 에셋만 생성
//   npm run gen:assets -- --only=desk_pc_lv1,guest_rabbit   # 지정한 id만 (다시) 생성
//   npm run gen:assets -- --force                   # 전부 덮어쓰기
//   npm run gen:assets -- --dry-run [--only=...]    # API 호출 없이 프롬프트·비율만 확인 (키 불필요)
//   npm run gen:assets -- --reprocess [--only=...]  # 저장된 원본(art/sprites/raw)으로 후처리만 다시 (무료)
//   npm run gen:assets -- --list-models             # 이 키로 쓸 수 있는 이미지 모델 목록
//   옵션: --model=<id>  --no-ref (스타일 참조 이미지 안 보냄)  --concurrency=1..4
//
// 키: 환경변수 GEMINI_API_KEY (프로젝트 루트 .env 에 두면 npm 스크립트가 자동으로 읽음). 키는 출력하지 않는다.
// 모델: 명세서 "model" → 환경변수 GEMINI_IMAGE_MODEL → --model 순으로 덮어씀.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join, extname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { decodePng, encodePng, isPng } from "./lib/png.mjs";
import {
  parseArgs, selectAssets, validateManifest, processSprite, buildPrompt, nearestAspect,
} from "./lib/sprite-pipeline.mjs";

const DEFAULT_BASES = ["https://generativelanguage.googleapis.com/v1", "https://generativelanguage.googleapis.com/v1beta"];
const MIME_BY_EXT = { ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".jpeg": "image/jpeg" };

class ApiError extends Error {
  constructor(message, status, retryable) {
    super(message);
    this.status = status;
    this.retryable = retryable;
  }
}

const sleepReal = (ms) => new Promise((r) => setTimeout(r, ms));

/** Exponential backoff with jitter for 429 / 5xx / network errors. */
export async function withRetry(fn, { retries = 4, baseMs = 2000, sleep = sleepReal, log = () => {} } = {}) {
  let attempt = 0;
  for (;;) {
    try {
      return await fn(attempt);
    } catch (err) {
      const retryable = err.retryable ?? !(err instanceof ApiError);
      if (!retryable || attempt >= retries) throw err;
      const wait = Math.round(baseMs * 2 ** attempt * (0.75 + Math.random() * 0.5));
      log(`    재시도 ${attempt + 1}/${retries} (${err.status || "network"}: ${String(err.message).slice(0, 80)}) — ${Math.round(wait / 1000)}초 후`);
      await sleep(wait);
      attempt++;
    }
  }
}

/** One generateContent call → { buffer, mimeType, text } */
export async function requestImage({ apiKey, base, model, prompt, refs = [], aspectRatio, imageSize, fetchImpl = fetch }) {
  const body = {
    contents: [{ role: "user", parts: [{ text: prompt }, ...refs.map((r) => ({ inlineData: { mimeType: r.mimeType, data: r.data } }))] }],
    generationConfig: { responseModalities: ["TEXT", "IMAGE"], imageConfig: { aspectRatio, imageSize } },
  };
  let res;
  try {
    res = await fetchImpl(`${base}/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify(body),
    });
  } catch (err) {
    throw Object.assign(new Error(`network: ${err.message}`), { retryable: true });
  }
  const text = await res.text();
  if (!res.ok) {
    let msg = text.slice(0, 300);
    try { msg = JSON.parse(text).error?.message || msg; } catch {}
    throw new ApiError(msg, res.status, res.status === 429 || res.status >= 500);
  }
  const json = JSON.parse(text);
  const parts = json.candidates?.[0]?.content?.parts || [];
  const img = parts.map((p) => p.inlineData || p.inline_data).find(Boolean);
  const said = parts.map((p) => p.text).filter(Boolean).join(" ").trim();
  if (!img) {
    const reason = json.candidates?.[0]?.finishReason || json.promptFeedback?.blockReason || "no image part";
    throw new ApiError(`이미지가 없는 응답 (${reason})${said ? ` — 모델 메시지: ${said.slice(0, 160)}` : ""}`, 200, reason !== "SAFETY");
  }
  return { buffer: Buffer.from(img.data, "base64"), mimeType: img.mimeType || img.mime_type || "image/png", text: said };
}

async function listModels({ apiKey, bases, fetchImpl, log }) {
  for (const base of bases) {
    const res = await fetchImpl(`${base}/models?pageSize=200`, { headers: { "x-goog-api-key": apiKey } });
    if (!res.ok) { log(`  ${base}: HTTP ${res.status}`); continue; }
    const json = await res.json();
    const models = (json.models || []).filter((m) => /image|banana/i.test(m.name));
    log(`  ${base}`);
    for (const m of models) log(`    ${m.name.replace(/^models\//, "")}  ${m.displayName || ""}`);
    return models.map((m) => m.name.replace(/^models\//, ""));
  }
  return [];
}

function loadJson(path, fallback) {
  try { return JSON.parse(readFileSync(path, "utf8")); } catch { return fallback; }
}

/** Run the CLI. Everything external is injectable for tests. */
export async function run(argv, {
  root = fileURLToPath(new URL("..", import.meta.url)),
  env = process.env,
  fetchImpl = globalThis.fetch,
  log = console.log,
  sleep = sleepReal,
} = {}) {
  const opts = parseArgs(argv);
  const manifest = JSON.parse(readFileSync(join(root, "scripts/assets-manifest.json"), "utf8"));
  const propNames = Object.keys(loadJson(join(root, "public/assets/props/props.json"), { sprites: {} }).sprites || {});
  const errors = validateManifest(manifest, propNames.length ? propNames : null);
  if (errors.length) throw new Error(`assets-manifest.json 오류:\n  ${errors.join("\n  ")}`);

  const outDir = join(root, "public/assets/sprites");
  const rawDir = join(root, "art/sprites/raw");
  mkdirSync(outDir, { recursive: true });
  mkdirSync(rawDir, { recursive: true });
  const indexPath = join(outDir, "index.json");
  const index = loadJson(indexPath, { version: 1, sprites: {} });
  const existing = new Set(Object.keys(index.sprites).filter((id) => existsSync(join(outDir, `${id}.png`))));

  const model = opts.model || env.GEMINI_IMAGE_MODEL || manifest.model;
  const bases = env.GEMINI_API_BASE ? [env.GEMINI_API_BASE] : DEFAULT_BASES;
  const apiKey = env.GEMINI_API_KEY || "";

  if (opts.listModels) {
    if (!apiKey) throw new Error("GEMINI_API_KEY 가 없습니다. 프로젝트 루트 .env 에 GEMINI_API_KEY=... 를 넣으세요.");
    log("이미지 모델 목록:");
    await listModels({ apiKey, bases, fetchImpl, log });
    return { ok: true };
  }

  let targets = opts.reprocess
    ? selectAssets(manifest, new Set(), { only: opts.only, force: true }).filter((a) => existsSync(join(rawDir, `${a.id}.png`)))
    : selectAssets(manifest, existing, opts);
  if (!targets.length) {
    log(opts.reprocess ? "다시 처리할 원본이 없습니다 (art/sprites/raw 비어 있음)." : "생성할 에셋이 없습니다 (전부 있음). --only= 또는 --force 로 다시 만들 수 있어요.");
    return { ok: true, results: [] };
  }

  log(`모델 ${model} · 대상 ${targets.length}개${opts.reprocess ? " (원본 재처리, API 호출 없음)" : ""}${opts.dryRun ? " (dry-run)" : ""}`);

  if (opts.dryRun) {
    for (const a of targets) {
      log(`\n[${a.id}] ${a.category} ${a.targetWidth}x${a.targetHeight} · 비율 ${nearestAspect(a.targetWidth, a.targetHeight)}${a.replaces ? ` · 대체: ${a.replaces.join(", ")}` : ""}`);
      log(buildPrompt(manifest, a).split("\n").map((l) => `  ${l}`).join("\n"));
    }
    return { ok: true, results: targets.map((a) => ({ id: a.id, status: "dry-run" })) };
  }
  if (!opts.reprocess && !apiKey) {
    throw new Error("GEMINI_API_KEY 가 없습니다. 프로젝트 루트에 .env 파일을 만들고 GEMINI_API_KEY=<키> 한 줄을 넣은 뒤 npm run gen:assets 로 실행하세요.");
  }

  const refs = [];
  if (!opts.reprocess && opts.ref) {
    for (const rel of manifest.styleReferences || []) {
      const p = join(root, rel);
      if (!existsSync(p)) { log(`  (스타일 참조 없음: ${rel})`); continue; }
      refs.push({ mimeType: MIME_BY_EXT[extname(p).toLowerCase()] || "image/png", data: readFileSync(p).toString("base64") });
    }
    if (refs.length) log(`스타일 참조 이미지 ${refs.length}장 함께 전송`);
  }

  const results = [];
  let workingBase = bases[0];
  const one = async (asset) => {
    const t0 = Date.now();
    try {
      let raw;
      if (opts.reprocess) {
        raw = readFileSync(join(rawDir, `${asset.id}.png`));
      } else {
        const ask = (base) => requestImage({
          apiKey, base, model, prompt: buildPrompt(manifest, asset), refs,
          aspectRatio: nearestAspect(asset.targetWidth, asset.targetHeight), imageSize: manifest.imageSize || "1K", fetchImpl,
        });
        const got = await withRetry(async () => {
          try {
            return await ask(workingBase);
          } catch (err) {
            // 모델이 v1 에 없으면 v1beta 로 한 번 바꿔 시도
            if (err.status === 404 && bases.length > 1 && workingBase === bases[0]) { workingBase = bases[1]; return await ask(workingBase); }
            throw err;
          }
        }, { sleep, log });
        if (got.mimeType !== "image/png" || !isPng(got.buffer)) {
          const ext = got.mimeType.split("/")[1] || "bin";
          writeFileSync(join(rawDir, `${asset.id}.${ext}`), got.buffer);
          throw new Error(`PNG가 아닌 출력(${got.mimeType})은 아직 처리 못 함 — art/sprites/raw/${asset.id}.${ext} 에 저장`);
        }
        raw = got.buffer;
        writeFileSync(join(rawDir, `${asset.id}.png`), raw);
      }
      const { image, report } = processSprite(decodePng(raw), asset, { background: manifest.background?.color });
      writeFileSync(join(outDir, `${asset.id}.png`), encodePng(image));
      index.sprites[asset.id] = {
        w: asset.targetWidth, h: asset.targetHeight, anchor: asset.anchor, category: asset.category,
        replaces: asset.replaces || [], model, generatedAt: new Date().toISOString(), report,
      };
      index.updatedAt = new Date().toISOString();
      writeFileSync(indexPath, `${JSON.stringify(index, null, 2)}\n`);
      results.push({ id: asset.id, status: "ok", ...report, sec: Math.round((Date.now() - t0) / 100) / 10 });
      log(`  ✓ ${asset.id}  ${report.source} → 격자 ${report.native} → ${report.final} (${report.method}, ${report.colors}색)${report.undersized ? "  ※ 목표보다 많이 작음 — 다시 생성 권장" : ""}`);
    } catch (err) {
      results.push({ id: asset.id, status: "failed", error: String(err.message).slice(0, 200) });
      log(`  ✗ ${asset.id}  ${err.status ? `HTTP ${err.status} ` : ""}${String(err.message).slice(0, 200)}`);
      if (err.status === 401 || err.status === 403) {
        const billing = /billing|free tier|paid tier/i.test(String(err.message));
        throw new Error(billing
          ? `결제 필요 (HTTP ${err.status}). 키는 정상이지만 이 Google 프로젝트가 이미지 생성 유료 등급이 아닙니다 — https://aistudio.google.com/billing 에서 결제를 연결하세요.`
          : `인증 실패 (HTTP ${err.status}). GEMINI_API_KEY 를 확인하세요.`);
      }
    }
  };

  const queue = [...targets];
  const workers = Array.from({ length: Math.min(opts.concurrency, queue.length) }, async () => {
    while (queue.length) await one(queue.shift());
  });
  await Promise.all(workers);

  const ok = results.filter((r) => r.status === "ok");
  const failed = results.filter((r) => r.status === "failed");
  log(`\n요약: 성공 ${ok.length} · 실패 ${failed.length}`);
  if (ok.length) {
    console.table?.(ok.map(({ id, native, final, method, colors, sec, undersized }) => ({ id, native, final, method, colors, sec, undersized })));
  }
  if (failed.length) log(`다시 시도: npm run gen:assets -- --only=${failed.map((r) => r.id).join(",")}`);
  log("검수: npm run preview:sprites → http://127.0.0.1:8791/dev/sprites");
  return { ok: failed.length === 0, results };
}

const isMain = Boolean(process.argv[1]) && pathToFileURL(process.argv[1]).href === import.meta.url;
if (isMain) {
  run(process.argv.slice(2)).then((r) => { process.exitCode = r.ok ? 0 : 1; }).catch((err) => {
    console.error(`\n오류: ${err.message}`);
    process.exitCode = 1;
  });
}
