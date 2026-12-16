// 유튜브 플레이어블 묶음 만들기: node scripts/build-playables.mjs
// 결과: dist/playables/ (풀어 둔 묶음) + dist/pcbang-playables.zip (개발자 포털에 올리는 파일, 시작 파일은 index.html)
//
// 웹사이트(app/cafe.html + public/)는 그대로 두고, 복사본만 유튜브 규칙에 맞게 고친다.
//  - 맨 앞에 유튜브 SDK, 그다음 public/playables.js (저장, 일시정지, 음소거, 바깥 요청 막기). 게임 코드는 playables.js 가
//    유튜브 저장을 받은 뒤에 불러온다(__PLAYABLES_SCRIPTS__).
//  - 약관 동의 화면(consent-gate.js), 구글 글꼴 주소, 공유 미리보기 태그, 앱 설치 파일은 뺀다. 본문 글꼴은 묶음 안의 Noto Sans KR.
//  - 초대·관리자·의상 미리보기·검수 시드처럼 게임에 안 쓰는 파일은 넣지 않는다.
// 마지막에 유튜브 규칙(파일 이름, 파일 크기, 전체 크기, 파일 수, 바깥 주소)을 검사하고, 어기면 실패한다.
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, statSync, copyFileSync, existsSync } from "node:fs";
import { join, relative, dirname, extname } from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { loadEnglish, protectedTexts, translateJs, applyPatches, htmlMap, domTerms, EN_CSS, EN_AT } from "./playables-i18n.mjs";
import { gameFiles } from "./i18n-extract.mjs";

export const SDK_URL = "https://www.youtube.com/game_api/v1";
const MiB = 1024 * 1024;
export const LIMITS = { fileMax: 30 * MiB, fileWarn: 512 * 1024, totalMax: 250 * MiB, initialMax: 30 * MiB, initialWarn: 15 * MiB, fileCount: 8000 };

/** 유튜브 묶음에 넣지 않는 public/ 파일 (게임 화면이 쓰지 않음) */
export const EXCLUDE = [
  /^invite-/, /^outfit-lab\./, /^tycoon-staging-seed\.mjs$/, /^og-image\.jpg$/, /^site\.webmanifest$/,
];
export const MABINOGI_NOTICE = "마비옛체 (MabinogiClassicR.woff2)\nCopyright (c) NEXON Korea Corporation. All rights reserved.\n넥슨 글꼴 라이선스에 따라 원본 파일을 고치지 않고 함께 넣었습니다.\n\nNoto Sans KR: SIL Open Font License 1.1 (fonts/noto-sans-kr/OFL.txt)\n";

/** 게임 코드: playables.js 가 유튜브 저장을 받은 뒤 이 순서대로 불러온다 (cafe.html 의 순서 그대로) */
export const GAME_SCRIPTS = [
  { src: "./audio-engine.js" },
  { src: "./lucian-motion.js" },
  { src: "./app.js", module: true },
  { src: "./tycoon-v2.js", module: true },
];

const root = fileURLToPath(new URL("../", import.meta.url));

/** 복사한 CSS 고치기: 바깥 글꼴 주소를 빼고, 절대 경로를 상대 경로로 */
export const CSS_PATCHES = {
  "tycoon-v2.css": (css) => {
    const re = /url\("\/fonts\/MabinogiClassicR\.woff2"\) format\("woff2"\),\s*url\("https:[^"]+"\) format\("woff2"\)/;
    if (!re.test(css)) throw new Error("tycoon-v2.css 의 마비옛체 주소를 찾지 못했어요");
    return css.replace(re, 'url("./fonts/MabinogiClassicR.woff2") format("woff2")');
  },
  // 미니게임 제목 글꼴(뚝딱감자)은 바깥 주소라 빼고, 다음 글꼴로 넘어간다
  "game-shell.css": (css) => {
    const re = /@font-face\s*\{[^}]*tuktakpotato[^}]*\}\s*/;
    if (!re.test(css)) throw new Error("game-shell.css 의 글꼴 주소를 찾지 못했어요");
    return css.replace(re, "");
  },
};

/** cafe.html → 유튜브용 index.html */
export function playablesHtml(html) {
  let out = html;
  const cut = (re, what) => {
    if (!re.test(out)) throw new Error(`cafe.html 에서 ${what} 을(를) 찾지 못했어요`);
    out = out.replace(re, "");
  };
  // 공유 미리보기(바깥 주소 이미지)와 앱 설치 파일, 라이선스 링크
  out = out.replace(/\s*<!--[^>]*링크 공유 미리보기[^>]*-->/, "");
  out = out.replace(/\s*<meta (?:property="og:[^"]+"|name="twitter:[^"]+")[^>]*>/g, "");
  cut(/\s*<link rel="manifest"[^>]*>/, "manifest 링크");
  cut(/\s*<link rel="license"[^>]*>/, "license 링크");
  // 약관 동의는 유튜브 약관을 따른다 (추가 약관 금지)
  out = out.replace(/\s*<!--[^>]*첫 입장 약관 동의[^>]*-->/, "");
  cut(/\s*<script src="\.\/consent-gate\.js"><\/script>/, "consent-gate.js");
  // 구글 글꼴 → 묶음 안의 글꼴
  out = out.replace(/\s*<!--[^>]*본문 글꼴[^>]*-->/, "");
  cut(/\s*<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com"[^>]*>/, "글꼴 preconnect");
  cut(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^>]*>/, '<link rel="stylesheet" href="./noto-sans-kr.css">');
  out = out.replace('<link rel="stylesheet" href="./tycoon-v2.css">', '<link rel="stylesheet" href="./noto-sans-kr.css">\n  <link rel="stylesheet" href="./tycoon-v2.css">');
  // 약관 동의 카드와 첫 시작 안내의 약관 링크 (유튜브에서는 바깥 링크 금지)
  cut(/\s*<div id="tv2-consent"[\s\S]*?<p class="cs-err"[^>]*><\/p>\s*<\/div>\s*<\/div>/, "약관 동의 카드");
  cut(/\s*<p class="tv2-ob-legal">[\s\S]*?<\/p>/, "첫 시작 안내 약관 링크");
  // 미리 받기(modulepreload)는 빼서 언어판을 고른 뒤에만 받게 한다 (영어판이 한국어 파일을 같이 받지 않게)
  out = out.replace(/\s*<link rel="modulepreload"[^>]*>/g, "");
  // 게임 코드는 playables.js 가 불러온다
  for (const s of GAME_SCRIPTS) {
    const re = new RegExp(`\\s*<script src="${s.src.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")}"[^>]*><\\/script>`);
    cut(re, s.src);
  }
  // SDK 는 맨 앞 (어떤 게임 코드보다 먼저)
  const firstScript = out.indexOf("<script");
  if (firstScript < 0) throw new Error("cafe.html 에 script 가 없어요");
  const head = `<script src="${SDK_URL}"></script>\n  <script>window.__PLAYABLES_SCRIPTS__ = ${JSON.stringify(GAME_SCRIPTS)};</script>\n  <script src="./playables.js"></script>\n  `;
  out = out.slice(0, firstScript) + head + out.slice(firstScript);
  return out;
}

function walk(dir, base = dir, list = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, base, list);
    else list.push(relative(base, p).split("\\").join("/"));
  }
  return list;
}

/** 묶음 검사. 문제 목록(errors)과 참고(warnings) */
export function checkBundle(dir, { initial = [] } = {}) {
  const errors = [];
  const warnings = [];
  const files = walk(dir);
  let total = 0;
  if (files.length > LIMITS.fileCount) errors.push(`파일 수 ${files.length}개 (8000개까지)`);
  for (const f of files) {
    const size = statSync(join(dir, f)).size;
    total += size;
    for (const part of f.split("/")) if (!/^[A-Za-z0-9._-]+$/.test(part)) errors.push(`파일 이름에 쓸 수 없는 글자: ${f}`);
    if (size >= LIMITS.fileMax) errors.push(`30MiB 넘는 파일: ${f}`);
    else if (size >= LIMITS.fileWarn) warnings.push(`512KiB 넘는 파일 (권장 초과): ${f} ${(size / 1024).toFixed(0)}KiB`);
    const ext = extname(f);
    if (![".html", ".css", ".js", ".mjs"].includes(ext)) continue;
    const text = readFileSync(join(dir, f), "utf8");
    // 바깥 주소를 불러오는 자리: CSS url(), @import, HTML src/href, JS import/fetch
    const loads = [
      ...text.matchAll(/url\(\s*["']?(https?:)?\/\/[^)"']+/g),
      ...text.matchAll(/@import\s+(?:url\()?["']?https?:\/\/[^"')]+/g),
      ...(ext === ".html" ? text.matchAll(/\s(?:src|href)="(?:https?:)?\/\/[^"]+"/g) : []),
      ...text.matchAll(/\bimport\s*\(?\s*["'](?:https?:)?\/\/[^"']+/g),
      ...text.matchAll(/\bfetch\(\s*["'`](?:https?:)?\/\/[^"'`]+/g),
    ].map((m) => m[0]);
    for (const l of loads) {
      if (ext === ".html" && l.includes(SDK_URL)) continue;
      errors.push(`바깥 주소를 불러와요: ${f}: ${l.trim().slice(0, 100)}`);
    }
    // 절대 경로로 묶음 안 파일 부르기 (유튜브에서는 못 찾는다)
    if (ext === ".html") for (const m of text.matchAll(/\s(?:src|href)="\/(?!\/)[^"]*"/g)) errors.push(`절대 경로: ${f}: ${m[0].trim()}`);
    if (ext === ".css") for (const m of text.matchAll(/url\(\s*["']?\/(?!\/)[^)"']*/g)) errors.push(`절대 경로: ${f}: ${m[0]}`);
  }
  if (total >= LIMITS.totalMax) errors.push(`전체 크기 ${(total / MiB).toFixed(1)}MiB (250MiB까지)`);
  const initialSize = initial.filter((f) => existsSync(join(dir, f))).reduce((a, f) => a + statSync(join(dir, f)).size, 0);
  if (initialSize >= LIMITS.initialMax) errors.push(`첫 로딩 ${(initialSize / MiB).toFixed(1)}MiB (30MiB까지)`);
  else if (initialSize >= LIMITS.initialWarn) warnings.push(`첫 로딩 ${(initialSize / MiB).toFixed(1)}MiB (15MiB 권장)`);
  return { errors, warnings, files: files.length, total, initialSize };
}

/** en/ 아래에 모든 JS 복사본(게임 파일은 번역본)과 화면 글자 표(i18n-dom.js) */
export function buildEnglish(out) {
  const english = loadEnglish();
  const protect = protectedTexts();
  const game = new Map(gameFiles().map((f) => [f.path.replace(/^public\//, ""), f]));
  let done = 0, kept = 0;
  // 자리별 번역(EN_AT)의 코드 조각이 사라졌으면 조용히 한국어로 남지 않게 빌드를 멈춘다
  for (const [f, at] of Object.entries(EN_AT)) {
    const src = readFileSync(game.get(f).abs, "utf8");
    for (const snip of Object.keys(at)) if (!src.includes(snip)) throw new Error(`영어판 자리별 번역을 찾지 못했어요: ${f} ${snip}`);
  }
  for (const f of walk(out)) {
    if (!/\.m?js$/.test(f) || f === "playables.js" || f.startsWith("en/")) continue;
    let code = readFileSync(join(out, f), "utf8");
    const g = game.get(f);
    if (g) {
      const r = translateJs(g.path, readFileSync(g.abs, "utf8"), english, protect);
      code = applyPatches(f, r.code);
      done += r.done; kept += r.kept;
    }
    mkdirSync(dirname(join(out, "en", f)), { recursive: true });
    writeFileSync(join(out, "en", f), code);
  }
  const dom = `window.__PL_EN_HTML=${JSON.stringify(htmlMap(english))};\nwindow.__PL_EN_TERMS=${JSON.stringify(domTerms(english, protect))};\nwindow.__PL_EN_CSS=${JSON.stringify(EN_CSS)};\n`;
  writeFileSync(join(out, "en", "i18n-dom.js"), dom);
  return { done, kept };
}

export function build({ out = join(root, "dist", "playables"), zip = join(root, "dist", "pcbang-playables.zip") } = {}) {
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  const pub = join(root, "public");
  for (const f of walk(pub)) {
    const name = f.split("/").pop();
    if (!f.includes("/") && EXCLUDE.some((re) => re.test(name))) continue;
    mkdirSync(dirname(join(out, f)), { recursive: true });
    copyFileSync(join(pub, f), join(out, f));
  }
  for (const [f, fix] of Object.entries(CSS_PATCHES)) writeFileSync(join(out, f), fix(readFileSync(join(out, f), "utf8")));
  // 묶음 안 글꼴 (Noto Sans KR, SIL OFL 1.1, @fontsource-variable/noto-sans-kr 5.3.2)
  const fontSrc = join(root, "playables", "fonts");
  mkdirSync(join(out, "fonts", "noto-sans-kr"), { recursive: true });
  for (const f of readdirSync(join(fontSrc, "noto-sans-kr"))) copyFileSync(join(fontSrc, "noto-sans-kr", f), join(out, "fonts", "noto-sans-kr", f));
  copyFileSync(join(fontSrc, "noto-sans-kr.css"), join(out, "noto-sans-kr.css"));
  // 마비옛체: 넥슨 글꼴 라이선스는 묶어 배포할 수 있지만 저작권 안내를 함께 넣고 파일은 고치지 않는다 (원본 그대로 복사)
  writeFileSync(join(out, "fonts", "MabinogiClassic-NOTICE.txt"), MABINOGI_NOTICE);
  writeFileSync(join(out, "index.html"), playablesHtml(readFileSync(join(root, "app", "cafe.html"), "utf8")));

  // 영어판: 게임 코드 복사본을 en/ 에 두고 한국어 문구를 영어로 (playables.js 가 언어에 따라 고른다)
  const enReport = buildEnglish(out);

  // 첫 로딩에 받는 파일 (대략): 페이지, 처음 쓰는 CSS, 게임 코드와 그 모듈들, three, 마비옛체
  const initial = walk(out).filter((f) => /\.(html|css|js|mjs)$/.test(f) || f === "fonts/MabinogiClassicR.woff2");
  const report = checkBundle(out, { initial });
  if (report.errors.length) {
    throw new Error("유튜브 규칙에 맞지 않아요:\n- " + report.errors.join("\n- "));
  }
  rmSync(zip, { force: true });
  execFileSync("zip", ["-q", "-r", "-X", zip, "."], { cwd: out });
  return { ...report, en: enReport, out, zip, zipSize: statSync(zip).size };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const r = build();
  console.log(`묶음: ${relative(root, r.out)} (파일 ${r.files}개, ${(r.total / MiB).toFixed(1)}MiB, 첫 로딩 최대 ${(r.initialSize / MiB).toFixed(1)}MiB)`);
  console.log(`영어판: 문구 ${r.en.done}곳 번역, ${r.en.kept}곳은 데이터라 한국어 그대로 (화면에서만 바꿈)`);
  console.log(`zip: ${relative(root, r.zip)} (${(r.zipSize / MiB).toFixed(1)}MiB)`);
  for (const w of r.warnings) console.log("참고: " + w);
}
