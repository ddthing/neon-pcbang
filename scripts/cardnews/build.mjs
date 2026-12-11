#!/usr/bin/env node
// 트위터 공지용 카드뉴스 만들기 — 지침: docs/cardnews-guide.md
// 사용: node scripts/cardnews/build.mjs <spec.json> [출력 폴더]
//   spec.json 형식은 지침서 「4. 내용 파일(spec)」과 docs/cardnews/ 예시를 본다.
//   결과: <출력 폴더>/01.png … (1080×1080) + cards.html(확인용). 기본 출력 폴더는 spec 옆 <이름>-out/
// 디자인은 cardnews.css 하나에 고정돼 있다. 여기서 색·크기를 새로 넣지 않는다.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from "node:fs";
import { dirname, resolve, basename, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "../..");
export const MAX_SLIDES = 20; // 트위터 게시물 하나에 올릴 수 있는 사진 수 (2026-12 기준)
/** 표지 바탕 은은한 색 (cardnews.css .cover.tone-*). spec.coverTone, 없으면 sage */
export const COVER_TONES = ["sage", "pink", "lavender", "butter", "sky"];
export const LIMITS = { cover: 8, compare: 12, grid: 12, look: 3, summary: 16 };

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
/** 가구·소품 이름의 괄호 설명은 카드에 넣지 않는다 (「매점 조리 라인 (스토브 3구…)」 → 「매점 조리 라인」) */
export const cleanName = (n) => String(n).replace(/\s*\(.*?\)\s*/g, " ").replace(/\s+/g, " ").trim();

const cols = (n) => (n <= 3 ? 3 : n <= 8 ? 4 : 5);
/** 아래 격자 줄 수에 맞춰 전/후 큰 그림 폭을 줄인다 (넘치지 않게) */
export function paneWidth(n) {
  if (!n) return 450;
  const c = cols(n), rows = Math.ceil(n / c);
  const cw = (952 - 14 * (c - 1)) / c, ch = cw * 0.75 + 46;
  const gh = rows * ch + 14 * (rows - 1);
  return Math.floor(Math.min(450, (960 - 170 - 52 - 30 - 56 - gh) * 4 / 3));
}

/** spec 검사 — 문제가 있으면 문자열 목록 */
export function validateSpec(spec) {
  const errs = [];
  const slides = spec?.slides || [];
  if (!spec?.account) errs.push("account(표지·마무리 위 작은 글씨, 예: 「길모퉁이 PC방 공지」)가 없다");
  if (!spec?.kicker) errs.push("kicker(본문 장 위 작은 글씨, 예: 「가구 새단장」)가 없다");
  if (!slides.length) errs.push("slides가 비었다");
  if (slides.length > MAX_SLIDES) errs.push(`장 수 ${slides.length} > ${MAX_SLIDES}`);
  if (slides[0] && slides[0].type !== "cover") errs.push("첫 장은 cover");
  if (slides.length > 1 && slides.at(-1).type !== "summary") errs.push("마지막 장은 summary");
  slides.forEach((s, i) => {
    const at = `${i + 1}장(${s.type})`;
    if (!(s.type in LIMITS)) return errs.push(`${at}: 모르는 type`);
    if (!s.title) errs.push(`${at}: title 없음`);
    const n = (s.type === "cover" ? s.images : s.type === "summary" ? s.rows : s.items)?.length || 0;
    if (n > LIMITS[s.type]) errs.push(`${at}: 항목 ${n} > ${LIMITS[s.type]}`);
    if (s.type === "summary" && (s.images?.length || 0) > 4) errs.push(`${at}: 그림 ${s.images.length} > 4`);
    if (s.type === "look" && !s.model) errs.push(`${at}: model(모델 그림) 필요`);
    if (s.type === "compare" && !(s.hero?.before && s.hero?.after && s.hero?.name)) errs.push(`${at}: hero {name, before, after} 필요`);
    if (s.type !== "cover" && s.type !== "summary" && String(s.title).length > 16) errs.push(`${at}: 제목 16자 초과 (한 줄에 안 들어감)`);
  });
  return errs;
}

/** spec → 카드 HTML (img 경로는 htmlDir 기준 상대 경로로 바꾼다) */
export function renderHtml(spec, { imgBase, htmlDir }) {
  const src = (f) => esc(relative(htmlDir, resolve(imgBase, f)).split("\\").join("/"));
  // 오른쪽 위: 쪽 번호 대신 공식 계정 아이디(spec.handle) 또는 가게 이름 (사용자 12-11)
  const top = (left) => `<div class="top"><span>${esc(left)}</span><span class="pg">${esc(spec.handle || spec.account)}</span></div>`;
  const cell = (x) => `<div class="cell"><img src="${src(x.img)}"><span>${esc(cleanName(x.name))}</span></div>`;
  const body = spec.slides.map((s, i) => {
    if (s.type === "cover") {
      return `<section class="card dark cover tone-${COVER_TONES.includes(spec.coverTone) ? spec.coverTone : "sage"}">${top(spec.kicker)}<h1>${esc(s.title).replace(/\n/g, "<br>")}</h1>`
        + (s.lead ? `<p class="lead">${esc(s.lead).replace(/\n/g, "<br>")}</p>` : "")
        + `<div class="crowd">${(s.images || []).map((f) => `<img src="${src(f)}">`).join("")}</div></section>`;
    }
    if (s.type === "summary") {
      return `<section class="card dark end">${top(spec.kicker)}<h1>${esc(s.title).replace(/\n/g, "<br>")}</h1>`
        + (s.images?.length ? `<div class="crowd few">${s.images.map((f) => `<img src="${src(f)}">`).join("")}</div>` : "")
        + `<div class="list${(s.rows || []).length <= 4 ? " few" : ""}">${(s.rows || []).map(([k, v]) => `<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join("")}</div></section>`;
    }
    const head = `${top(spec.kicker)}<h2>${esc(s.title)}</h2>${s.sub ? `<p class="sub">${esc(s.sub)}</p>` : ""}`;
    // look: 왼쪽 모델 크게 + 오른쪽 그 룩의 아이템 칸(옷·모자·소품, 최대 3)
    if (s.type === "look") return `<section class="card">${head}<div class="look"><div class="model"><img src="${src(s.model)}"></div>`
      + `<div class="parts">${s.items.map((x) => `<div class="part"><span class="lab">${esc(x.kind || "")}</span><img src="${src(x.img)}"><b>${esc(cleanName(x.name))}</b></div>`).join("")}</div></div></section>`;
    // grid: 4개 이하는 2×2로 크게, 그보다 많으면 전/후 없이 칸 격자만 세로 가운데에 (cols로 열 수 지정 가능)
    if (s.type === "grid" && s.items.length <= 4) return `<section class="card">${head}<div class="big">${s.items.map(cell).join("")}</div></section>`;
    if (s.type === "grid") return `<section class="card">${head}<div class="grid" style="grid-template-columns:repeat(${s.cols || cols(s.items.length)},1fr);margin:auto 0">${s.items.map(cell).join("")}</div></section>`;
    const items = s.items || [], w = paneWidth(items.length);
    return `<section class="card">${head}<div class="hero" style="grid-template-columns:${w}px 52px ${w}px">`
      + `<div class="pane"><img src="${src(s.hero.before)}"><span class="lab">전</span></div><div class="arr">→</div>`
      + `<div class="pane after"><img src="${src(s.hero.after)}"><span class="lab">후</span></div></div>`
      + `<p class="hname">${esc(cleanName(s.hero.name))}</p>`
      + (items.length ? `<div class="grid" style="grid-template-columns:repeat(${cols(items.length)},1fr)">${items.map(cell).join("")}</div>` : "")
      + `</section>`;
  }).join("\n");
  return `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700;800&display=block">
<link rel="stylesheet" href="cardnews.css"></head><body>
${body}
</body></html>`;
}

async function main() {
  const [specPath, outArg] = process.argv.slice(2);
  if (!specPath) { console.error("사용: node scripts/cardnews/build.mjs <spec.json> [출력 폴더]"); process.exit(2); }
  const specFile = resolve(specPath);
  const spec = JSON.parse(readFileSync(specFile, "utf8"));
  const errs = validateSpec(spec);
  if (errs.length) { console.error("spec 오류:\n- " + errs.join("\n- ")); process.exit(1); }
  const out = resolve(outArg || resolve(dirname(specFile), basename(specFile, ".json") + "-out"));
  mkdirSync(out, { recursive: true });
  copyFileSync(resolve(HERE, "cardnews.css"), resolve(out, "cardnews.css"));
  copyFileSync(resolve(ROOT, "public/fonts/MabinogiClassicR.woff2"), resolve(out, "MabinogiClassicR.woff2"));
  const imgBase = resolve(dirname(specFile), spec.imgDir || ".");
  writeFileSync(resolve(out, "cards.html"), renderHtml(spec, { imgBase, htmlDir: out }));

  const { chromium } = createRequire(import.meta.url)("playwright");
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1100, height: 1100 }, deviceScaleFactor: 1 })).newPage();
  await page.goto(pathToFileURL(resolve(out, "cards.html")).href, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  const check = await page.evaluate(() => ({
    fonts: [document.fonts.check('64px Mabi'), document.fonts.check('26px "Noto Sans KR"')],
    over: [...document.querySelectorAll("section.card")].map((c, i) => (c.scrollHeight > c.clientHeight + 1 ? i + 1 : 0)).filter(Boolean),
    broken: [...document.images].filter((im) => !im.naturalWidth).map((im) => im.getAttribute("src")),
  }));
  const problems = [];
  if (!check.fonts[0]) problems.push("마비옛체를 못 불러왔다 (public/fonts/MabinogiClassicR.woff2)");
  if (!check.fonts[1]) problems.push("Noto Sans KR을 못 불러왔다 (fonts.googleapis.com 접속 확인)");
  if (check.over.length) problems.push(`넘친 장: ${check.over.join(", ")} — 항목 수를 줄인다`);
  if (check.broken.length) problems.push(`없는 그림: ${check.broken.join(", ")}`);
  if (problems.length) { await browser.close(); console.error("카드 확인 실패:\n- " + problems.join("\n- ")); process.exit(1); }
  const cards = await page.$$("section.card");
  for (let i = 0; i < cards.length; i++) await cards[i].screenshot({ path: resolve(out, `${String(i + 1).padStart(2, "0")}.png`) });
  await browser.close();
  console.log(`${cards.length}장 → ${out}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) main().catch((e) => { console.error(e); process.exit(1); });
