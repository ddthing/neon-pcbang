// 유튜브 플레이어블 영어판: 묶음을 만들 때 게임 파일 복사본의 한국어를 영어로 바꾼다 (scripts/build-playables.mjs 가 부른다).
// 게임 코드(public/)는 고치지 않는다. 번역은 i18n/ko-strings-en.csv (키는 scripts/i18n-extract.mjs 와 같은 규칙).
//  - 문자열과 템플릿 문자열을 키로 찾아 영어로 바꾼다. 템플릿은 {0} 자리에 원래 식을 다시 넣는다.
//  - 데이터로 쓰이는 문구(객체 키, id, 비교, includes 같은 조회에 쓰인 글자)는 코드에서는 한국어 그대로 둔다.
//    저장 값과 비교가 깨지지 않게 하고, 화면에 보일 때만 바꾼다(DOM_TERMS, playables.js 가 글자 마디를 바꿈).
//  - 조사(을/를, 이/가)는 영어판에서 붙이지 않는다(EN_PATCHES).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { extractJs, extractHtml, gameFiles, scanJs, HANGUL } from "./i18n-extract.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));

/** 작은 CSV 읽기 (따옴표, 줄바꿈 들어간 칸) */
export function parseCsv(text) {
  const rows = [];
  let row = [], cell = "", q = false;
  const s = text.replace(/^﻿/, "");
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === '"' && s[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && s[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

/** 키 → 영어 (빈칸, 금칙어 표시 줄은 뺀다) */
export function loadEnglish(path = join(root, "i18n", "ko-strings-en.csv")) {
  const rows = parseCsv(readFileSync(path, "utf8")).slice(1);
  const map = new Map();
  for (const r of rows) {
    const [key, ko, , , , cat, en] = r;
    if (!key || !en || en.includes("EN-BLOCKLIST")) continue;
    // 데이터 키 줄의 영어는 화면용(DOM_TERMS)으로만 쓴다: 코드에서는 isDataUse 가 늘 한국어로 둔다 (칭호 id 가 곧 칭호 이름)
    if (cat === "개발용") continue;
    map.set(key, { ko, en });
  }
  return map;
}

const DATA_CALL = /(?:^|\.)(includes|indexOf|lastIndexOf|has|get|set|delete|add|startsWith|endsWith|getItem|setItem|removeItem)$/;

/** 이 문자열이 데이터로 쓰이는가 (번역하면 비교나 저장 값이 깨진다) */
export function isDataUse(src, row) {
  const t = row.tok;
  if (row.cat.startsWith("데이터")) return true;
  const before = src.slice(Math.max(0, t.start - 30), t.start);
  const after = src.slice(t.end, t.end + 12);
  if (/(===|!==|==|!=)\s*$/.test(before) || /^\s*(===|!==|==|!=)/.test(after)) return true;
  if (/\bcase\s*$/.test(before)) return true;
  const call = (row.ctx.match(/호출 ([\w$.]+)/) || [])[1] || "";
  return DATA_CALL.test(call) && /\(\s*$/.test(before);
}

/** 모든 게임 파일에서 데이터로 쓰인 글자 (글자가 같으면 어느 파일에서든 번역하지 않는다) */
export function protectedTexts(files = gameFiles()) {
  const set = new Set();
  for (const f of files) {
    const src = readFileSync(f.abs, "utf8");
    for (const r of extractJs(f.path, src)) if (isDataUse(src, r)) set.add(r.ko);
  }
  return set;
}

const LS = String.fromCharCode(0x2028), PS = String.fromCharCode(0x2029);
const escStr = (s, q) => s.replace(/\\/g, "\\\\").split(q).join("\\" + q).replace(/\n/g, "\\n").replace(/\r/g, "\\r").split(LS).join("\\u2028").split(PS).join("\\u2029");
const escTpl = (s) => s.replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${");

/**
 * 파일 하나 번역. 반환 { code, done, kept } (kept: 한국어로 남긴 문구 수)
 */
export function translateJs(path, src, english, protect) {
  const rows = extractJs(path, src);
  const rowAt = new Map(rows.map((r) => [r.tok.start, r]));
  // 한글 없는 템플릿도 모은다: 안쪽 식에 번역할 문구가 있을 수 있다
  const all = scanAll(src);
  let done = 0, kept = 0;

  const render = (from, to) => {
    let out = "";
    let pos = from;
    for (const t of all) {
      if (t.start < pos || t.end > to) continue; // 이미 바깥 토큰이 그렸거나 범위 밖
      if (t.start < from) continue;
      out += src.slice(pos, t.start) + renderTok(t);
      pos = t.end;
    }
    return out + src.slice(pos, to);
  };
  const at = EN_AT[path.split("/").pop()] || {};
  const renderTok = (t) => {
    const row = rowAt.get(t.start);
    const own = row && Object.prototype.hasOwnProperty.call(at, src.slice(t.start, t.end)) ? { en: at[src.slice(t.start, t.end)] } : null;
    const tr = own || (row && !protect.has(row.ko) && !isDataUse(src, row) ? english.get(row.key) : null);
    if (row && !tr) kept++;
    if (t.kind === "str") {
      if (!tr) return src.slice(t.start, t.end);
      done++;
      const q = src[t.start];
      return q + escStr(tr.en, q) + q;
    }
    const exprOut = (t.ranges || []).map((r) => render(r.s, r.e));
    if (tr) {
      done++;
      const parts = tr.en.split(/\{(\d+)\}/);
      let s = "`";
      for (let i = 0; i < parts.length; i++) s += i % 2 ? "${" + exprOut[Number(parts[i])] + "}" : escTpl(parts[i]);
      return s + "`";
    }
    // 번역 없음: 원래 모양 그대로, 식만 번역본으로
    let s = "", p = t.start;
    (t.ranges || []).forEach((r, i) => { s += src.slice(p, r.s) + exprOut[i]; p = r.e; });
    return s + src.slice(p, t.end);
  };
  return { code: render(0, src.length), done, kept };
}

/** 토큰을 시작 위치 순으로 (바깥 템플릿이 안쪽보다 먼저) */
function scanAll(src) {
  return scanJs(src).sort((a, b) => a.start - b.start || b.end - a.end);
}

/** cafe.html 글자 → 영어 (playables.js 가 시작할 때 바꿈) */
export function htmlMap(english) {
  const html = readFileSync(join(root, "app", "cafe.html"), "utf8");
  const map = {};
  for (const r of extractHtml("app/cafe.html", html)) {
    const tr = english.get(r.key);
    if (tr) map[r.ko] = tr.en;
  }
  return map;
}

/** 데이터라 코드에 한국어로 남긴 글자 중 화면에 보일 만한 것 → 영어 (긴 것부터) */
export function domTerms(english, protect) {
  const byKo = new Map();
  for (const { ko, en } of english.values()) if (protect.has(ko) && !byKo.has(ko)) byKo.set(ko, en);
  return [...byKo].filter(([ko]) => [...ko].length >= 2 && !ko.includes("/") && HANGUL.test(ko)).sort((a, b) => b[0].length - a[0].length);
}

/**
 * 같은 글자라도 자리마다 뜻이 달라 키 하나로는 번역할 수 없는 곳: 파일 → { 원래 코드 조각(따옴표 포함): 영어 }.
 * 예: 「{0}일」은 기간(3 days)이기도 하고 달력 날짜(Day 4)이기도 하다 (뮤즈 검수 12-16)
 */
export const EN_AT = {
  "tycoon-v2.js": {
    "`${d.day}일`": "Day {0}", // 이번 주 달력 칸
    "`${r.day}일`": "Day {0}", // 최근 매출 막대 아래
    "`${state.day}일차`": "{0}", // 사장 정보: 「Day」 칸 값
  },
};

/** 영어판에서만 고치는 곳 (찾지 못하면 빌드 실패) */
export const EN_PATCHES = {
  // 조사: 영어에는 없다
  "tycoon-ko.mjs": [["export function pickJosa(word, pair) {", 'export function pickJosa(word, pair) {\n  return "";']],
  // 효과음 고르기: 토스트 글자가 영어가 된다
  "tycoon-v2.js": [
    ['if (text.includes("채용") || text.includes("뽑았어요")) return "hire";', 'if (/채용|뽑았어요|\\bhire/i.test(text)) return "hire";'],
    ['if (text.includes("퇴직")) return "release";', 'if (/퇴직|retire|resign/i.test(text)) return "release";'],
  ],
  // 칭호 옆 이름: 칭호 이름은 저장 id 라 코드에선 한국어(「초보 사장님」)이고 화면에서 Rookie Owner 가 된다.
  // 기본 이름은 영어판에서 Owner 라, 「Rookie Owner Owner」처럼 겹치지 않게 두 말을 같은 것으로 본다
  "tycoon-achievements.mjs": [['return tName === name || tName.endsWith(` ${name}`) ? "" : name;', 'const same = (n) => tName === n || tName.endsWith(` ${n}`);\n  return same(name) || (/^(Owner|사장님)$/.test(name) && (same("Owner") || same("사장님"))) ? "" : name;']],
  // 이름 금칙어: 영어 욕설 더하기 (한국어 목록은 그대로)
  "tycoon-names.mjs": [['"fuck", "shit", "bitch", "asshole",', '"fuck", "shit", "bitch", "asshole", "cunt", "dick", "pussy", "nigger", "nigga", "faggot", "retard", "whore", "slut", "bastard", "motherfucker", "cock", "wanker", "twat", "nazi", "hitler",']],
};

export function applyPatches(name, code) {
  for (const [from, to] of EN_PATCHES[name] || []) {
    if (!code.includes(from)) throw new Error(`영어판 고칠 곳을 못 찾았어요: ${name}: ${from.slice(0, 60)}`);
    code = code.replace(from, to);
  }
  return code;
}

/** 영어판 CSS 덧붙임 (CSS 안 한글 content) */
export const EN_CSS = `html[lang="en"] .tv2-pl-details summary::after{content:"More"}html[lang="en"] .tv2-pl-details[open] summary::after{content:"Less"}`
  // 영어가 한국어보다 길어 잘리던 곳 (뮤즈 검수 12-16 D): 인테리어 이름은 두 줄까지, 한정 배지는 한 줄, 손님 말풍선은 조금 넓게
  + `html[lang="en"] .tv2-swatch-meta strong{white-space:normal;overflow:visible;text-overflow:clip;line-height:1.2}`
  + `html[lang="en"] .tv2-menu-limited{white-space:nowrap;font-size:10px}`
  + `html[lang="en"] .tv3-bubble{max-width:160px}`;
