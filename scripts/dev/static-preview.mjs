// Minimal static preview server: "/" -> app/cafe.html, everything else -> public/. APIs return 404 JSON.
// For visual checks when `npm ci` / wrangler can't run (e.g. a Windows user path with non-ASCII characters).
// Usage: npm run preview:sprites   (or: node scripts/dev/static-preview.mjs . 8791)
//   http://127.0.0.1:8791/            게임 화면 (/world.js, /api/* 는 서버 라우트라 404 — 타이쿤은 동작, 클라우드 저장·랭킹 꺼짐)
//   http://127.0.0.1:8791/dev/sprites 생성 스프라이트 검수 페이지 (scripts/dev/sprites-preview.html, 배포되지 않음)
// Debug handle in the game page: window.tycoonV2.getState(), .camera(), .openLedger(), .openCook(seatId).
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";

const repo = resolve(process.argv[2] || ".");
const port = Number(process.argv[3] || 8791);
const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css",
  ".json": "application/json", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2",
};

// Dev-only routes served from scripts/ (never deployed: public/ is what ships)
const DEV_ROUTES = {
  "/dev/sprites": join(repo, "scripts", "dev", "sprites-preview.html"),
  "/dev/assets-manifest.json": join(repo, "scripts", "assets-manifest.json"),
};

function resolveFile(p) {
  if (DEV_ROUTES[p]) return DEV_ROUTES[p];
  if (p === "/") return join(repo, "app", "cafe.html");
  return join(repo, "public", normalize(p).replace(/^([/\\])+/, ""));
}

createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  const p = decodeURIComponent(url.pathname);
  if (p.startsWith("/api/")) {
    res.writeHead(404, { "content-type": "application/json" });
    return res.end('{"error":"offline-preview"}');
  }
  const file = resolveFile(p);
  if (!(file === repo || file.startsWith(repo + sep))) { res.writeHead(403); return res.end(); }
  try {
    const body = await readFile(file);
    res.writeHead(200, { "content-type": types[extname(file)] || "application/octet-stream", "cache-control": "no-store" });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end("not found");
  }
}).listen(port, "127.0.0.1", () => console.log(`ready on http://127.0.0.1:${port}/  ·  sprites: http://127.0.0.1:${port}/dev/sprites`));
