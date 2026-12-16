// 게임 안 한국어 문구 뽑기 (영어 번역 1단계): node scripts/i18n-extract.mjs
// 게임 코드는 고치지 않는다. 읽기만 해서 i18n/ko-strings.csv(엑셀, 구글 시트용)와 i18n/README.md(개수 요약)를 만든다.
//  - 대상: 유튜브 묶음에 들어가는 게임 파일(public/*.js, *.mjs)과 app/cafe.html. 주석은 빼고 문자열과 템플릿 문자열만.
//  - 키: 파일 이름.자리(속성 이름이나 함수 이름).문구 해시 6자리. 줄이 옮겨져도 문구가 같으면 키가 같다.
//  - 같은 파일, 같은 자리, 같은 문구는 한 줄로 합치고 위치를 모두 적는다.
//  - 변수: 템플릿의 ${...} 는 {0}, {1} 자리표시자로 바꾸고 원래 식을 변수 칸에 적는다.
//  - 분류는 파일과 자리로 짐작한 것이다(대사, 칭호, 아이템명, 이름, UI, 개발용). 번역 전에 사람이 고친다.
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { join, basename } from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { EXCLUDE } from "./build-playables.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
export const HANGUL = /[가-힣ㄱ-ㆎ]/;
/** 게임 화면에 안 나오는 파일 */
const SKIP = [/^playables\.js$/];

// ---------------------------------------------------------------- JS 토큰 읽기
// 주석, 문자열, 템플릿, 정규식만 구분하면 된다. 정규식은 앞 토큰으로 판단한다(나눗셈과 구분).
const REGEX_PREV_KEYWORDS = new Set(["return", "typeof", "instanceof", "in", "of", "new", "delete", "void", "throw", "case", "do", "else", "yield", "await"]);

/**
 * JS 소스에서 문자열 조각을 뽑는다.
 * @returns {{kind:"str"|"tpl", text:string, exprs:string[], start:number}[]}
 */
export function scanJs(src, offset = 0) {
  const out = [];
  let i = 0;
  let prevSig = ""; // 마지막 의미 있는 토큰(정규식 판단용)
  const n = src.length;
  const isIdent = (c) => /[\w$\u0080-￿]/.test(c);
  while (i < n) {
    const c = src[i];
    const d = src[i + 1];
    if (c === "/" && d === "/") { const e = src.indexOf("\n", i); i = e < 0 ? n : e; continue; }
    if (c === "/" && d === "*") { const e = src.indexOf("*/", i + 2); i = e < 0 ? n : e + 2; continue; }
    if (c === '"' || c === "'") {
      const start = i;
      let j = i + 1, text = "";
      while (j < n && src[j] !== c) {
        if (src[j] === "\\") { text += unescape1(src, j); j += escLen(src, j); continue; }
        if (src[j] === "\n") break;
        text += src[j]; j++;
      }
      out.push({ kind: "str", text, exprs: [], start: start + offset, end: j + 1 + offset });
      i = j + 1; prevSig = "lit"; continue;
    }
    if (c === "`") {
      const r = readTemplate(src, i, offset, out);
      i = r.end; prevSig = "lit"; continue;
    }
    if (c === "/") {
      const regexOk = prevSig === "" || (/^[(,=:[!&|?{};+\-*%<>~^]$/.test(prevSig) || REGEX_PREV_KEYWORDS.has(prevSig) || prevSig === "=>");
      if (regexOk) { i = skipRegex(src, i); prevSig = "lit"; continue; }
      prevSig = "/"; i++; continue;
    }
    if (/\s/.test(c)) { i++; continue; }
    if (isIdent(c)) {
      let j = i; while (j < n && isIdent(src[j])) j++;
      prevSig = src.slice(i, j); i = j; continue;
    }
    if (c === "=" && d === ">") { prevSig = "=>"; i += 2; continue; }
    if (c === ")" || c === "]") { prevSig = "lit"; i++; continue; }
    if (c === "}") { prevSig = "}"; i++; continue; }
    prevSig = c; i++;
  }
  return out;
}

function escLen(src, j) {
  const e = src[j + 1];
  if (e === "u") return src[j + 2] === "{" ? src.indexOf("}", j) - j + 1 : 6;
  if (e === "x") return 4;
  if (e === "\r" && src[j + 2] === "\n") return 3;
  return 2;
}
function unescape1(src, j) {
  const e = src[j + 1];
  if (e === "n") return "\n";
  if (e === "t") return "\t";
  if (e === "\n" || e === "\r") return "";
  if (e === "u") {
    const hex = src[j + 2] === "{" ? src.slice(j + 3, src.indexOf("}", j)) : src.slice(j + 2, j + 6);
    return String.fromCodePoint(parseInt(hex, 16));
  }
  if (e === "x") return String.fromCharCode(parseInt(src.slice(j + 2, j + 4), 16));
  return e;
}
function skipRegex(src, i) {
  let j = i + 1, inClass = false;
  while (j < src.length) {
    const c = src[j];
    if (c === "\\") { j += 2; continue; }
    if (c === "\n") return j;
    if (inClass) { if (c === "]") inClass = false; }
    else if (c === "[") inClass = true;
    else if (c === "/") { j++; break; }
    j++;
  }
  while (j < src.length && /[a-z]/i.test(src[j])) j++;
  return j;
}
/** 템플릿 하나를 읽는다. ${...} 안의 코드도 다시 읽어 그 안의 문자열을 out 에 넣는다 */
function readTemplate(src, i, offset, out) {
  const start = i;
  let j = i + 1, text = "";
  const exprs = [];
  const ranges = [];
  const n = src.length;
  while (j < n && src[j] !== "`") {
    if (src[j] === "\\") { text += unescape1(src, j); j += escLen(src, j); continue; }
    if (src[j] === "$" && src[j + 1] === "{") {
      // 짝 맞는 } 찾기 (안쪽 문자열, 템플릿, 주석 건너뜀)
      let k = j + 2, depth = 1;
      while (k < n && depth > 0) {
        const c = src[k];
        if (c === "'" || c === '"') { k++; while (k < n && src[k] !== c) k += src[k] === "\\" ? 2 : 1; k++; continue; }
        if (c === "`") { k = readTemplate(src, k, 0, []).end; continue; }
        if (c === "/" && src[k + 1] === "/") { k = src.indexOf("\n", k); continue; }
        if (c === "/" && src[k + 1] === "*") { k = src.indexOf("*/", k) + 2; continue; }
        if (c === "{") depth++;
        else if (c === "}") depth--;
        k++;
      }
      const code = src.slice(j + 2, k - 1);
      for (const inner of scanJs(code, offset + j + 2)) out.push(inner);
      text += `{${exprs.length}}`;
      exprs.push(code.trim());
      ranges.push({ s: offset + j + 2, e: offset + k - 1 });
      j = k; continue;
    }
    text += src[j]; j++;
  }
  out.push({ kind: "tpl", text, exprs, ranges, start: start + offset, end: j + 1 + offset });
  return { end: j + 1 };
}

// ---------------------------------------------------------------- 자리(문맥) 찾기
/** 문자열 바로 앞의 속성 이름, 부르는 함수, 둘러싼 함수 이름 */
export function contextAt(src, pos) {
  const before = src.slice(Math.max(0, pos - 400), pos);
  const tail = before.slice(-160);
  const prop = tail.match(/(?:^|[{,\s])["']?([\w$]+)["']?\s*:\s*(?:\[\s*)?$/);
  const call = tail.match(/([\w$.]+)\(\s*(?:[^()]*,\s*)?$/);
  // 둘러싼 함수: 앞쪽에서 가장 가까운 함수 선언이나 메서드
  const head = src.slice(Math.max(0, pos - 20000), pos);
  let fn = "";
  const re = /(?:function\s*\*?\s*([\w$]+)\s*\(|(?:const|let|var)\s+([\w$]+)\s*=\s*(?:async\s*)?(?:function\b|\([^()]*\)\s*=>|[\w$]+\s*=>)|^\s*(?:async\s+)?([\w$]+)\s*\([^()]*\)\s*\{)/gm;
  let m;
  while ((m = re.exec(head))) fn = m[1] || m[2] || m[3];
  if (["if", "for", "while", "switch", "catch", "return"].includes(fn)) fn = "";
  return { prop: prop?.[1] || "", call: call?.[1] || "", fn };
}

// ---------------------------------------------------------------- 분류
const DIALOG_FILES = /^(tycoon-chatter|tycoon-stories)$/;
const ITEM_FILES = /^(tycoon-furniture-models|tycoon-cosmetic-parts|tycoon-cosmetic-shop|tycoon-wardrobe|tycoon-interior|tycoon-menu|tycoon-collection-data|tycoon-character-models|tycoon-economy|tycoon-pcdesk|tycoon-floors)$/;
const DIALOG_KEYS = /^(say|says|line|lines|talk|bubble|quote|chat|greet|greeting|speech|lineA|lineB|ask|reply|cheer)$/i;
const TITLE_KEYS = /^(title|titles|titleName|badge)$/;
const NAME_KEYS = /^(name|label|short|shortName)$/;

const MINIGAME_FILE = /^(?!tycoon)/;

export function categorize(mod, ctx) {
  if (ctx.isKey || ctx.prop === "id") return "데이터 키(번역 금지)";
  if (/^console\.|^(Error|TypeError|RangeError)$/.test(ctx.call) || /^(log|warn|error|debug)$/.test(ctx.call)) return "개발용";
  if (mod === "tycoon-names") return "이름";
  if (DIALOG_FILES.test(mod) || DIALOG_KEYS.test(ctx.prop)) return "대사";
  if (TITLE_KEYS.test(ctx.prop) && /achievements|collection|titles|awards|rank/.test(mod)) return "칭호";
  if (mod === "tycoon-achievements" && NAME_KEYS.test(ctx.prop)) return "칭호, 업적 이름";
  if (NAME_KEYS.test(ctx.prop) && ITEM_FILES.test(mod)) return "아이템명";
  if (MINIGAME_FILE.test(mod) && mod !== "app") return "미니게임";
  return "UI";
}

// ---------------------------------------------------------------- 파일 모으기
export function gameFiles() {
  const pub = join(root, "public");
  return readdirSync(pub)
    .filter((f) => /\.(m?js)$/.test(f))
    .filter((f) => !EXCLUDE.some((re) => re.test(f)) && !SKIP.some((re) => re.test(f)))
    .sort()
    .map((f) => ({ path: `public/${f}`, abs: join(pub, f) }));
}

const lineOf = (src) => {
  const starts = [0];
  for (let i = 0; i < src.length; i++) if (src[i] === "\n") starts.push(i + 1);
  return (pos) => { let lo = 0, hi = starts.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (starts[mid] <= pos) lo = mid; else hi = mid - 1; } return lo + 1; };
};
const hash6 = (s) => createHash("sha1").update(s).digest("hex").slice(0, 6);
const slug = (s) => String(s || "").replace(/[^\w$]/g, "").slice(0, 40);

/** 한 파일(JS) 의 문구 행들 */
export function extractJs(path, src) {
  const mod = basename(path).replace(/\.m?js$/, "");
  const short = mod.replace(/^tycoon-/, "");
  const line = lineOf(src);
  const rows = [];
  for (const s of scanJs(src)) {
    if (!HANGUL.test(s.text)) continue;
    const ctx = contextAt(src, s.start);
    // 객체 키로 쓰인 문자열 { "구역": 값 } 은 데이터라 번역하면 안 된다
    ctx.isKey = s.kind === "str" && /^\s*:/.test(src.slice(s.end, s.end + 20)) && !/\?\s*$/.test(src.slice(Math.max(0, s.start - 60), s.start));
    const where = ctx.prop || ctx.fn || "top";
    rows.push({
      tok: s,
      key: `${short}.${slug(where)}.${hash6(s.text)}`,
      ko: s.text,
      loc: `${path}:${line(s.start)}`,
      ctx: [ctx.fn && `함수 ${ctx.fn}`, ctx.prop && `속성 ${ctx.prop}`, ctx.call && `호출 ${ctx.call}`].filter(Boolean).join(", "),
      vars: s.exprs.map((e, k) => `{${k}}=${e}`).join("; "),
      cat: categorize(mod, ctx),
    });
  }
  return rows;
}

/** cafe.html: 글자와 화면에 보이는 속성, 안쪽 <script> */
export function extractHtml(path, html) {
  const line = lineOf(html);
  const rows = [];
  const push = (text, pos, ctx, extra = {}) => {
    const t = text.replace(/\s+/g, " ").trim();
    if (!HANGUL.test(t)) return;
    rows.push({ key: `html.${slug(extra.where || "text")}.${hash6(t)}`, ko: t, loc: `${path}:${line(pos)}`, ctx, vars: "", cat: "UI" });
  };
  // 안쪽 스크립트
  for (const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)) {
    const base = m.index + m[0].indexOf(">") + 1;
    for (const r of extractJs(path, m[1])) {
      rows.push({ ...r, key: r.key.replace(/^[^.]+\./, "html.script."), loc: `${path}:${line(base + (m[1].indexOf(r.ko) >= 0 ? m[1].indexOf(r.ko) : 0))}` });
    }
  }
  const body = html.replace(/<!--[\s\S]*?-->/g, (s) => " ".repeat(s.length)).replace(/<(script|style)\b[\s\S]*?<\/\1>/g, (s) => " ".repeat(s.length));
  for (const m of body.matchAll(/\s(aria-label|title|placeholder|alt|content|data-tip)="([^"]*)"/g)) push(m[2], m.index, `속성 ${m[1]}`, { where: m[1] });
  for (const m of body.matchAll(/>([^<>]+)</g)) {
    const tag = body.slice(0, m.index).match(/<([a-z0-9-]+)[^<]*$/i)?.[1] || "";
    const id = body.slice(0, m.index).match(/<[^<]*\bid="([^"]+)"[^<]*$/)?.[1] || "";
    push(m[1], m.index + 1, [tag && `태그 ${tag}`, id && `id ${id}`].filter(Boolean).join(", "), { where: id || tag });
  }
  return rows;
}

/** 같은 키는 한 줄로 합친다 */
export function mergeRows(rows) {
  const by = new Map();
  for (const r of rows) {
    const had = by.get(r.key);
    if (!had) { by.set(r.key, { ...r, locs: [r.loc] }); continue; }
    if (had.ko !== r.ko) throw new Error(`키 충돌: ${r.key}`);
    had.locs.push(r.loc);
  }
  return [...by.values()];
}

const csvCell = (v) => /[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;

export function extractAll() {
  const rows = [];
  for (const f of gameFiles()) rows.push(...extractJs(f.path, readFileSync(f.abs, "utf8")));
  rows.push(...extractHtml("app/cafe.html", readFileSync(join(root, "app", "cafe.html"), "utf8")));
  return mergeRows(rows);
}

export function toCsv(rows) {
  const head = ["키", "한국어 원문", "화면 위치(파일:줄)", "자리", "변수", "분류(추정)", "영어"];
  const lines = [head.join(",")];
  for (const r of rows) {
    const loc = r.locs.length > 1 ? `${r.locs[0]} 외 ${r.locs.length - 1}곳` : r.locs[0];
    lines.push([r.key, r.ko, loc, r.ctx, r.vars, r.cat, ""].map((v) => csvCell(String(v))).join(","));
  }
  return "﻿" + lines.join("\r\n") + "\r\n";
}

export function summary(rows) {
  const byCat = {}, byFile = {};
  let withVars = 0;
  for (const r of rows) {
    byCat[r.cat] = (byCat[r.cat] || 0) + 1;
    const f = r.locs[0].split(":")[0];
    byFile[f] = (byFile[f] || 0) + 1;
    if (r.vars) withVars++;
  }
  return { total: rows.length, withVars, byCat, byFile };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const rows = extractAll();
  const s = summary(rows);
  mkdirSync(join(root, "i18n"), { recursive: true });
  writeFileSync(join(root, "i18n", "ko-strings.csv"), toCsv(rows));
  const files = Object.entries(s.byFile).sort((a, b) => b[1] - a[1]);
  const md = `# 게임 문구 표 (영어 번역 1단계)

\`node scripts/i18n-extract.mjs\`로 만든다. 게임 코드는 아직 그대로이고, 이 표는 읽기만 해서 뽑은 것이다. 문구를 고치면 다시 돌린다.

- 파일: \`i18n/ko-strings.csv\` (엑셀이나 구글 시트로 열기)
- 칸: 키, 한국어 원문, 화면 위치(파일:줄), 자리(함수, 속성, 부르는 곳), 변수, 분류(추정), 영어(빈칸, 번역 담당이 채움)
- 변수: \`{0}\`, \`{1}\` 자리에 숫자나 이름이 들어간다. 변수 칸에 원래 식이 있다. 번역할 때 자리표시자는 지우지 않는다.
- 분류는 파일과 자리로 짐작한 것이라 틀릴 수 있다. 「개발용」은 화면에 안 나오는 오류 메시지라 번역하지 않아도 된다.
- 「데이터 키(번역 금지)」는 \`id\`나 객체 키로 쓰여 저장 데이터와 이어진 문구다. 화면에 같은 글자가 나와도 키 자체는 바꾸면 안 되고, 화면용 영어 이름을 따로 붙여야 한다.
- 「미니게임」은 오락기 미니게임 파일의 문구다. 타자 게임 단어처럼 게임 규칙과 묶인 것은 번역 방법을 따로 정한다.
- 문구 안에 한글이 조금이라도 있으면 뽑았다. 렌더러 안 이름표 같은 일부는 실제로 화면에 안 나올 수 있다.

## 개수

모두 ${s.total}줄, 그중 변수가 들어간 문구 ${s.withVars}줄.

| 분류 | 줄 |
| --- | --- |
${Object.entries(s.byCat).sort((a, b) => b[1] - a[1]).map(([k, v]) => `| ${k} | ${v} |`).join("\n")}

## 파일별 (많은 순)

| 파일 | 줄 |
| --- | --- |
${files.map(([k, v]) => `| ${k} | ${v} |`).join("\n")}

## 다음 단계

1. 용어집과 영어 번역: 이 표의 영어 칸을 채운다 (번역 담당).
2. 코드에 키 넣기: 번역이 붙은 뒤, 화면 코드의 한국어를 \`t("키")\`로 바꾼다. 같은 파일을 다른 사람이 고치지 않는 때에 파일 단위로 한다.
`;
  writeFileSync(join(root, "i18n", "README.md"), md);
  console.log(`문구 ${s.total}줄 (변수 ${s.withVars}줄)`, s.byCat);
}
