// 의상 미리보기 (테스트 서버 전용 /outfit-lab.html). 웹 제미나이가 그린 꾸미기 파츠 case 코드를 붙여 넣으면
// 실제 게임 캐릭터 렌더러(createChibiPreview)로 11종에 입혀 보여 준다. 저장·서버 호출 없음.
// 붙여 넣은 코드는 이 브라우저 안에서만 실행된다(그린 사람이 자기 화면에서 보는 용도).
import { createChibiPreview, setCharacterModelOverrides } from "./tycoon-renderer.js";
import { AVATAR_WARDROBE } from "./tycoon-wardrobe.mjs";
import { setOutfitLab, COSMETIC_PALETTE } from "./tycoon-cosmetic-parts.mjs";

const $ = (id) => document.getElementById(id);
const DPR = Math.min(2, window.devicePixelRatio || 1);

// ── 캐릭터 11종 (기본 멜빵 옷, 모자·악세사리 없음) ──────────────────────────
const OUTFIT = AVATAR_WARDROBE.outfits[0];
const LOOKS = AVATAR_WARDROBE.skins.map((skin) => ({
  name: skin.name,
  look: Object.freeze({
    species: skin.species, fur: skin.base,
    outfit: OUTFIT.hi || OUTFIT.body, outfitStyle: OUTFIT.style, outfitSub: OUTFIT.sub, accent: OUTFIT.accent, tie: OUTFIT.tie,
    hat: null, hair: skin.species === "human" ? AVATAR_WARDROBE.hairColors[0].base : null,
    hairStyle: 0, accessory: 0, pattern: 0, expression: 0, isBoss: false,
  }),
}));

// ── 붙여 넣은 답 읽기 ─────────────────────────────────────────────────────
/** `case "id": { ... }` 를 괄호 짝으로 잘라 [{ id, inner }] 로 */
export function splitCases(text, re = /case\s+"([^"]+)"\s*:\s*\{/g) {
  const out = [];
  let m;
  while ((m = re.exec(text))) {
    let depth = 1, i = re.lastIndex, quote = null;
    for (; i < text.length && depth > 0; i++) {
      const ch = text[i];
      if (quote) { if (ch === "\\") i++; else if (ch === quote) quote = null; continue; }
      if (ch === '"' || ch === "'" || ch === "`") quote = ch;
      else if (ch === "/" && text[i + 1] === "/") { const nl = text.indexOf("\n", i); i = nl < 0 ? text.length : nl; }
      else if (ch === "{") depth++;
      else if (ch === "}") depth--;
    }
    if (depth !== 0) break;
    out.push({ id: m[1], inner: text.slice(re.lastIndex, i - 1) });
    re.lastIndex = i;
  }
  return out;
}

const yes = (s) => /예|있|yes|o\b|✅/i.test(s || "") && !/아니|없|no\b|❌/i.test(s || "");

/** 표에서 id 별 소매색·꼬리·귀 숨김 */
export function parseTable(text) {
  const rows = text.split("\n").filter((l) => l.trim().startsWith("|"));
  const cells = (l) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
  const header = rows.find((l) => /소매/.test(l));
  const h = header ? cells(header) : [];
  const col = (re, fallback) => { const i = h.findIndex((c) => re.test(c)); return i >= 0 ? i : fallback; };
  const iSleeve = col(/소매/, 2), iTail = col(/꼬리/, 3), iEar = col(/귀/, 4);
  const info = new Map();
  for (const l of rows) {
    if (l === header || /^\|\s*-/.test(l.trim())) continue;
    const c = cells(l);
    const id = (c[0] || "").replace(/[`*]/g, "").trim();
    if (!id) continue;
    info.set(id, {
      sleeve: (c[iSleeve] || "").match(/#[0-9a-f]{6}/i)?.[0] || null,
      tail: yes(c[iTail]),
      ears: yes(c[iEar]),
    });
  }
  return info;
}

function shellColor(inner) {
  const m = inner.match(/["']outfitShell["']\s*,\s*["']\w+["']\s*,\s*(?:["'](#[0-9a-fA-F]{6})["']|C\.(\w+))/);
  if (!m) return null;
  return m[1] || COSMETIC_PALETTE[m[2]] || null;
}

const HEAD_ARGS = ["b", "C", "y", "faceZ", "look", "t"];
const BODY_ARGS = ["b", "C", "bodyY", "sb", "fz", "bz", "look", "t"];
/** 몸 쪽 코드인지: 몸 변수(bodyY·sb)를 쓰면 몸, 아니면 머리 */
const isBodyCode = (inner) => /\bbodyY\b|\bsb\.s[xyz]\b/.test(inner);

let parts = []; // { id, anchor, kind, sleeve, hideEars, hideTail, on, fn, err } · 기본 옷은 anchor "base", style

// 기본 옷 다시 그리기(outfit_<스타일>(b, c, K) { ... }): 게임의 기본 옷 자리에 끼워 11종에 입혀 본다
const BASE_RE = /\boutfit_([a-z_]+)\s*\(\s*b\s*,\s*c\s*,\s*K\s*\)\s*\{/g;
const OUTFIT_BY_STYLE = new Map(AVATAR_WARDROBE.outfits.map((o) => [o.style, o]));
export function splitBaseOutfits(text) {
  return splitCases(text, new RegExp(BASE_RE.source, "g")).map(({ id, inner }) => ({ style: id, inner }));
}
const partCount = new Map(); // 기본 옷 id → 마지막으로 그린 부품 수 (껍질 포함)
const accCount = { n: 0 }; // 악세사리: 지금 그리는 캐릭터 한 명의 부품 수

function readBase(bases) {
  const list = [];
  const errors = [];
  for (const { style, inner } of bases) {
    const id = `outfit_${style}`;
    if (list.some((p) => p.id === id)) continue;
    let fn = null, err = null;
    if (!OUTFIT_BY_STYLE.has(style)) { err = "게임에 없는 옷 id"; errors.push(`${id}: 게임에 없는 옷 id예요`); }
    else {
      try { fn = new Function("b", "c", "K", inner); } catch (e) { err = e.message; errors.push(`${id}: ${e.message}`); }
    }
    list.push({ id, style, anchor: "base", kind: "기본 옷", fn, err, on: false });
  }
  const first = list.find((p) => p.fn);
  if (first) first.on = true;
  return { list, errors };
}

// 악세사리 다시 그리기(acc<번호>_face|body|hand(b, c, K) { ... }): 게임의 악세사리 자리에 끼워 11종에 입혀 본다
const ACC_RE = /\b(acc\d+_(?:face|body|hand))\s*\(\s*b\s*,\s*c\s*,\s*K\s*\)\s*\{/g;
const ACC_NAME = new Map(AVATAR_WARDROBE.accessories.map((a, i) => [i, a.name]));
export function readAcc(text) {
  const byN = new Map();
  const errors = [];
  for (const { id, inner } of splitCases(text, new RegExp(ACC_RE.source, "g"))) {
    const [, n, phase] = id.match(/^acc(\d+)_(\w+)$/);
    const accN = Number(n);
    if (!byN.has(accN)) byN.set(accN, { id: `acc${accN}`, accN, anchor: "acc", kind: ACC_NAME.get(accN) || "악세사리", fns: {}, fn: null, err: null, on: false });
    const p = byN.get(accN);
    if (!ACC_NAME.has(accN) || accN === 0) { p.err = "게임에 없는 악세사리 번호"; errors.push(`${id}: 게임에 없는 악세사리 번호예요`); continue; }
    try { p.fns[phase] = new Function("b", "c", "K", inner); p.fn = p.fn || p.fns[phase]; } catch (e) { p.err = e.message; errors.push(`${id}: ${e.message}`); }
  }
  const list = [...byN.values()];
  const first = list.find((p) => p.fn);
  if (first) first.on = true;
  return { list, errors };
}

function readAnswer(text) {
  const bases = splitBaseOutfits(text);
  const accRead = readAcc(text);
  const cases = splitCases(text);
  if ((bases.length || accRead.list.length) && !cases.length) {
    const br = bases.length ? readBase(bases) : { list: [], errors: [] };
    return { list: [...br.list, ...accRead.list], errors: [...br.errors, ...accRead.errors] };
  }
  // 기본 옷 + 꾸미기 파츠를 같이 붙이면 둘 다 읽는다 (겉옷 아래 기본 옷이 뚫고 나오는지 보기)
  const baseRead = bases.length ? readBase(bases) : { list: [], errors: [] };
  if (!cases.length) throw new Error("case \"...\": { ... } · outfit_이름(b, c, K) { ... } · acc번호_face(b, c, K) { ... } 모양의 코드를 찾지 못했어요. 제미나이 답의 코드 블록을 그대로 붙여 넣어 주세요.");
  const table = parseTable(text);
  const seen = new Set();
  const list = [];
  const errors = [];
  for (const { id, inner } of cases) {
    if (seen.has(id)) continue;
    seen.add(id);
    const anchor = isBodyCode(inner) ? "body" : "head";
    let fn = null, err = null;
    try {
      // case 안의 break 가 그대로 돌도록 switch 로 감싼다
      fn = new Function(...(anchor === "body" ? BODY_ARGS : HEAD_ARGS), `switch (0) { default: {\n${inner}\n} }`);
    } catch (e) {
      err = e.message;
      errors.push(`${id}: ${e.message}`);
    }
    const t = table.get(id) || {};
    const sleeve = anchor === "body" ? (t.sleeve || shellColor(inner)) : null;
    const hood = /dome[^\n]*-Math\.PI\s*\/\s*2/.test(inner);
    list.push({
      id, anchor, fn, err,
      kind: anchor === "head" ? "머리" : sleeve ? "몸 옷" : "목·소품",
      sleeve,
      hideEars: anchor === "head" ? (table.has(id) ? Boolean(t.ears) : hood) : false,
      hideTail: anchor === "body" ? Boolean(t.tail) : false,
      on: false,
    });
  }
  // 처음엔 머리 하나 + 몸 옷 하나를 입힌다
  const firstHead = list.find((p) => p.anchor === "head" && p.fn);
  if (firstHead) firstHead.on = true;
  const firstBody = list.find((p) => p.kind === "몸 옷" && p.fn) || list.find((p) => p.anchor === "body" && p.fn);
  if (firstBody) firstBody.on = true;
  return { list: [...baseRead.list, ...accRead.list, ...list], errors: [...baseRead.errors, ...accRead.errors, ...errors] };
}

// ── 렌더러에 등록 ─────────────────────────────────────────────────────────
const drawErrors = new Map();
function call(p, args) {
  try { p.fn(...args); } catch (e) { drawErrors.set(p.id, e.message); }
}
function register() {
  const byId = new Map(parts.map((p) => [p.id, p]));
  // 기본 옷: 「지금 옷」 보기가 아니면 붙여 넣은 함수로 바꿔 그리고 부품 수를 센다
  const overrides = {};
  if (!view.current) {
    for (const p of parts) {
      if (p.anchor !== "base" || !p.fn) continue;
      overrides[p.id] = Object.assign((b, c, K) => {
        let n = 0;
        const cb = { ...c, shell: (...a) => { n++; c.shell(...a); } };
        const bb = { add: (...a) => { n++; b.add(...a); } };
        try { p.fn(bb, cb, K); } catch (e) { drawErrors.set(p.id, e.message); }
        partCount.set(p.id, n);
      }, { plainCloth: true }); // 다시 그린 기본 옷은 게임에서도 옷감 무늬 없이 (렌더러 plainCloth)
    }
    // 악세사리: 얼굴·몸·손 함수를 바꿔 그리고 한 캐릭터에 그린 부품 수를 센다(손은 양손마다 불림)
    for (const p of parts) {
      if (p.anchor !== "acc" || !p.fn) continue;
      for (const [phase, fn] of Object.entries(p.fns)) {
        overrides[`acc${p.accN}_${phase}`] = (b, c, K) => {
          const bb = { add: (...a) => { accCount.n++; b.add(...a); } };
          try { fn(bb, c, K); } catch (e) { drawErrors.set(p.id, e.message); }
        };
      }
    }
  }
  setCharacterModelOverrides(overrides);
  setOutfitLab({
    parts: parts.filter((p) => p.fn).map((p) => ({ id: p.id, anchor: p.anchor, sleeve: p.sleeve, hideEars: p.hideEars, hideTail: p.hideTail })),
    head: (b, C, y, faceZ, look, id, t) => { const p = byId.get(id); if (p) call(p, [b, C, y, faceZ, look, t]); },
    body: (b, C, bodyY, sb, fz, bz, look, id, t) => { const p = byId.get(id); if (p) call(p, [b, C, bodyY, sb, fz, bz, look, t]); },
  });
}

// ── 화면 ─────────────────────────────────────────────────────────────────
const view = { dir: "down", pose: "idle", size: "big", current: false };
const cells = LOOKS.map(({ name, look }) => {
  const cell = document.createElement("div");
  cell.className = "cell";
  const canvas = document.createElement("canvas");
  const label = document.createElement("span");
  label.textContent = name;
  cell.append(canvas, label);
  $("grid").append(cell);
  return { look, canvas, preview: createChibiPreview(canvas) };
});

function sizeCanvases() {
  const [w, h] = view.size === "game" ? [46, 60] : [140, 180];
  for (const c of cells) { c.canvas.width = Math.round(w * DPR); c.canvas.height = Math.round(h * DPR); }
  $("grid").classList.toggle("game", view.size === "game");
}

function draw(t = 0) {
  const worn = parts.filter((p) => p.on && p.fn && p.anchor !== "base" && p.anchor !== "acc").map((p) => p.id);
  const base = parts.find((p) => p.on && p.anchor === "base" && p.fn);
  const o = base && OUTFIT_BY_STYLE.get(base.style);
  const acc = parts.find((p) => p.on && p.anchor === "acc" && p.fn);
  drawErrors.clear();
  let accParts = null;
  for (const c of cells) {
    let look = o ? { ...c.look, outfit: o.hi || o.body, outfitStyle: o.style, outfitSub: o.sub, accent: o.accent, tie: o.tie } : c.look;
    if (acc) look = { ...look, accessory: acc.accN };
    accCount.n = 0;
    c.preview.render(null, { look, dir: view.dir, pose: view.pose, t, cosmeticParts: worn });
    if (accParts === null) accParts = accCount.n;
  }
  if (acc && !view.current) {
    const tag = document.querySelector(`[data-count="${acc.id}"]`);
    if (tag) tag.textContent = `${acc.kind} · 부품 ${accParts}개`;
  }
  if (base && !view.current) {
    const tag = document.querySelector(`[data-count="${base.id}"]`);
    if (tag) tag.textContent = `기본 옷 · 부품 ${partCount.get(base.id) ?? "?"}개`;
  }
  if (drawErrors.size) setMsg([...drawErrors].map(([id, e]) => `${id} 그리다 오류: ${e}`).join("\n"), true);
}

let raf = 0;
function redraw() {
  cancelAnimationFrame(raf);
  if (view.pose !== "walk") { draw(0); return; }
  const start = performance.now();
  const loop = (now) => { draw((now - start) / 1000); raf = requestAnimationFrame(loop); };
  raf = requestAnimationFrame(loop);
}

function setMsg(text, err = false) {
  $("msg").textContent = text;
  $("msg").classList.toggle("err", err);
}

function renderParts() {
  const box = $("parts");
  box.replaceChildren();
  if (!parts.length) {
    const p = document.createElement("p");
    p.className = "empty";
    p.textContent = "아직 붙여 넣은 파츠가 없어요.";
    box.append(p);
    return;
  }
  for (const p of parts) {
    const row = document.createElement("div");
    row.className = "part";
    const on = document.createElement("label");
    const cb = document.createElement("input");
    cb.type = "checkbox"; cb.checked = p.on; cb.disabled = !p.fn;
    cb.addEventListener("change", () => {
      // 기본 옷은 한 번에 한 벌만
      const single = p.anchor === "base" || p.anchor === "acc"; // 기본 옷·악세사리는 한 번에 하나만
      if (single && cb.checked) for (const q of parts) if (q !== p && q.anchor === p.anchor) q.on = false;
      p.on = cb.checked;
      if (single) renderParts();
      redraw();
    });
    const code = document.createElement("code");
    code.textContent = p.id;
    on.append(cb, code);
    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = p.err ? "코드 오류" : p.kind;
    if (p.anchor === "base" || p.anchor === "acc") tag.dataset.count = p.id;
    row.append(on, tag);
    if (p.anchor === "base" || p.anchor === "acc") {
      // 기본 옷·악세사리는 소매·꼬리·귀 설정이 없다 (소매는 팔 함수가 옷 색으로, 종족 꼬리·귀는 그대로)
    } else if (p.anchor === "body") {
      const sl = document.createElement("label");
      const color = document.createElement("input");
      color.type = "color"; color.value = p.sleeve || "#c9c3b3";
      const use = document.createElement("input");
      use.type = "checkbox"; use.checked = Boolean(p.sleeve);
      const sync = () => { p.sleeve = use.checked ? color.value : null; register(); redraw(); };
      color.addEventListener("input", () => { use.checked = true; sync(); });
      use.addEventListener("change", sync);
      sl.append(use, "소매색", color);
      const tl = document.createElement("label");
      const tail = document.createElement("input");
      tail.type = "checkbox"; tail.checked = p.hideTail;
      tail.addEventListener("change", () => { p.hideTail = tail.checked; register(); redraw(); });
      tl.append(tail, "종족 꼬리 숨김");
      row.append(sl, tl);
    } else {
      const el = document.createElement("label");
      const ears = document.createElement("input");
      ears.type = "checkbox"; ears.checked = p.hideEars;
      ears.addEventListener("change", () => { p.hideEars = ears.checked; register(); redraw(); });
      el.append(ears, "종족 귀 숨김");
      row.append(el);
    }
    box.append(row);
  }
}

$("apply").addEventListener("click", () => {
  try {
    const { list, errors } = readAnswer($("paste").value);
    parts = list;
    register();
    renderParts();
    redraw();
    const head = list.filter((p) => p.anchor === "head").length;
    const base = list.filter((p) => p.anchor === "base").length;
    const accN = list.filter((p) => p.anchor === "acc").length;
    const body = list.length - head - base - accN;
    const ok = accN && !base && !body && !head ? `악세사리 ${accN}개를 읽었어요. 체크한 하나를 11종에 입혀요(「지금 옷」으로 바꾸면 게임의 지금 모습과 비교).` : base ? `기본 옷 ${base}벌을 읽었어요. 체크한 한 벌을 11종에 입혀요(「지금 옷」으로 바꾸면 게임의 지금 모습과 비교).` : `파츠 ${list.length}개를 읽었어요 (머리 ${head} · 몸 ${body}). 체크한 것만 입혀요.`;
    setMsg(errors.length ? `코드 오류가 있어요 (제미나이에게 그대로 보여 주세요)\n${errors.join("\n")}` : ok, errors.length > 0);
  } catch (e) {
    setMsg(e.message, true);
  }
});
$("clear").addEventListener("click", () => {
  $("paste").value = "";
  parts = [];
  register();
  renderParts();
  redraw();
  setMsg("");
});
for (const btn of document.querySelectorAll("[data-current]")) {
  btn.addEventListener("click", () => {
    view.current = btn.getAttribute("data-current") === "1";
    for (const x of document.querySelectorAll("[data-current]")) x.classList.toggle("on", x === btn);
    register();
    redraw();
  });
}
for (const [key, attr] of [["dir", "data-dir"], ["pose", "data-pose"], ["size", "data-size"]]) {
  const btns = document.querySelectorAll(`[${attr}]`);
  for (const btn of btns) {
    btn.addEventListener("click", () => {
      view[key] = btn.getAttribute(attr);
      for (const x of btns) x.classList.toggle("on", x === btn);
      if (key === "size") sizeCanvases();
      redraw();
    });
  }
}

sizeCanvases();
renderParts();
redraw();
