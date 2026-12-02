// Minimal static preview server: "/" -> app/cafe.html, everything else -> public/. APIs return 404 JSON.
// For visual checks when `npm ci` / wrangler can't run (e.g. a Windows user path with non-ASCII characters).
// Usage: node scripts/dev/static-preview.mjs "$(pwd)" 8791   → http://127.0.0.1:8791/
// /world.js and /api/* are server routes and 404 here; the tycoon screen still runs (cloud save/ranking off).
// Debug handle in the page: window.tycoonV2.getState(), .camera(), .openLedger(), .openCook(seatId).
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const repo = process.argv[2];
const port = Number(process.argv[3] || 8791);
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".ico": "image/x-icon", ".webmanifest": "application/manifest+json" };

createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  let p = decodeURIComponent(url.pathname);
  if (p.startsWith("/api/")) {
    res.writeHead(404, { "content-type": "application/json" });
    return res.end('{"error":"offline-preview"}');
  }
  const file = p === "/" ? join(repo, "app", "cafe.html") : join(repo, "public", normalize(p).replace(/^([/\\])+/, ""));
  if (!file.startsWith(repo)) { res.writeHead(403); return res.end(); }
  try {
    const body = await readFile(file);
    res.writeHead(200, { "content-type": types[extname(file)] || "application/octet-stream", "cache-control": "no-store" });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end("not found");
  }
}).listen(port, "127.0.0.1", () => console.log("ready on " + port));
