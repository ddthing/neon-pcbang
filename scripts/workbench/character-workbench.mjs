// 캐릭터 부위 작업대 (웹 제미나이가 만든 몸·귀·꼬리·옷 코드를 지금 모델과 나란히 3D 비교) — scripts/build-character-workbench.mjs 가 한 파일로 묶는다.
// 게임 렌더러(createChibiPreview)를 그대로 쓰고, 새 부위는 setCharacterModelOverrides 로 잠깐 바꿔 끼워 그린다.
import { createChibiPreview, setCharacterModelOverrides } from "../../public/tycoon-renderer.js";
import { AVATAR_WARDROBE as W } from "../../public/tycoon-wardrobe.mjs";
import { CHARACTER_MODELS } from "../../public/tycoon-character-models.mjs";

const STORE_KEY = "character-workbench.code";
const $ = (sel) => document.querySelector(sel);
const VIEWS = [
  { name: "앞", dir: "down", pose: "idle" },
  { name: "뒤", dir: "up", pose: "idle" },
  { name: "옆", dir: "right", pose: "idle" },
  { name: "앉기", dir: "down", pose: "sit" },
  { name: "걷기", dir: "down", pose: "walk", t: 0.21 },
];
const SMALL = [{ dir: "down", pose: "idle" }, { dir: "up", pose: "walk", t: 0.21 }, { dir: "right", pose: "sit" }];
const sel = { skin: 2, hair: 0, hairColor: 0, outfit: 0, headset: 0, accessory: 0, pattern: 0, expression: 0 };
let models = {};
// 23차 헤어: 붙여 넣은 hair_7~ 와 HAIR_COLORS 는 이 작업대에서만 옷장 목록 뒤에 잠깐 붙인다 (게임 목록은 그대로)
const BASE_HAIRS = W.hairs.length;
const BASE_HAIR_COLORS = W.hairColors.length;
let current = null;

function fill(id, list, key, label = (x) => x.name) {
  const el = $(id);
  list.forEach((x, i) => { const o = document.createElement("option"); o.value = i; o.textContent = label(x, i); el.append(o); });
  el.value = sel[key];
  el.addEventListener("change", () => { sel[key] = Number(el.value); draw(); });
}
fill("#skin", W.skins, "skin");
fill("#outfit", W.outfits, "outfit");
fill("#hair", W.hairs, "hair");
fill("#hairColor", W.hairColors, "hairColor");
function refill(id, list, key) {
  const el = $(id);
  el.replaceChildren(...list.map((x, i) => Object.assign(document.createElement("option"), { value: i, textContent: x.name })));
  if (sel[key] >= list.length) sel[key] = 0;
  el.value = sel[key];
}
fill("#headset", W.headsets, "headset");
fill("#accessory", W.accessories, "accessory");
fill("#pattern", W.patterns, "pattern");

function panes(root) {
  const views = VIEWS.map((v) => {
    const fig = document.createElement("figure");
    const c = document.createElement("canvas"); c.width = 320; c.height = 380;
    const cap = document.createElement("figcaption"); cap.textContent = v.name;
    fig.append(c, cap); root.querySelector(".views").append(fig);
    return { v, pv: createChibiPreview(c) };
  });
  const small = SMALL.map((v) => {
    const c = document.createElement("canvas"); c.width = 46; c.height = 56;
    root.querySelector(".small").append(c);
    return { v, pv: createChibiPreview(c) };
  });
  return [...views, ...small];
}
const before = panes($("#before"));
const after = panes($("#after"));

const code = () => [sel.skin, sel.hair, sel.hairColor, sel.outfit, sel.headset, sel.accessory, sel.pattern, sel.expression].map((n) => n.toString(16)).join("");

// 고른 부위 id 에 맞춰 종·옷을 바꿔 준다 (ear_cat → 고양이, outfit_chef → 꼬마 요리사)
function focus(id) {
  current = id;
  const m = /^(ear|tail)_(\w+)$/.exec(id);
  if (m) { const i = W.skins.findIndex((s) => s.species === m[2]); if (i >= 0) sel.skin = i; }
  const h = /^hat_(\w+)$/.exec(id);
  if (h) { const i = W.headsets.findIndex((s) => s.kind === h[1]); if (i >= 0) sel.headset = i; }
  const hr = /^hair_(\d+)$/.exec(id);
  if (hr) { sel.hair = Number(hr[1]); sel.skin = 0; }
  const ac = /^acc(\d+)_/.exec(id);
  if (ac) sel.accessory = Number(ac[1]);
  const o = /^outfit_(\w+)$/.exec(id);
  if (o) { const i = W.outfits.findIndex((s) => s.style === o[1]); if (i >= 0) sel.outfit = i; }
  $("#skin").value = sel.skin; $("#outfit").value = sel.outfit; $("#headset").value = sel.headset; $("#hair").value = sel.hair; $("#hairColor").value = sel.hairColor; $("#accessory").value = sel.accessory;
  draw();
}

function draw() {
  const c = code();
  setCharacterModelOverrides({});
  for (const { v, pv } of before) pv.render(c, { dir: v.dir, pose: v.pose, t: v.t || 0, role: sel.skin === 0 ? "boss" : "customer" });
  let err = "";
  try {
    setCharacterModelOverrides(models);
    for (const { v, pv } of after) if (!pv.render(c, { dir: v.dir, pose: v.pose, t: v.t || 0, role: sel.skin === 0 ? "boss" : "customer" })) err = "그리다 오류가 났어요 (도형 이름·재질 이름·숫자 확인)";
  } catch (e) {
    err = String(e?.message || e);
  } finally {
    setCharacterModelOverrides({});
  }
  $("#err").textContent = err;
  $("#err").hidden = !err;
  for (const el of document.querySelectorAll("#list button")) el.setAttribute("aria-pressed", String(el.dataset.id === current));
}

function parse(src) {
  src = String(src || "").replace(/^\s*export\s+(const|function|default)\s/gm, "$1 ");
  if (!src.trim()) return {};
  // 붙여 넣은 코드는 이 브라우저에서만 돈다 (작업대 전용)
  const out = new Function(`"use strict";\n${src}\n;return { models: typeof MODELS !== "undefined" ? MODELS : null, colors: typeof HAIR_COLORS !== "undefined" ? HAIR_COLORS : null };`)();
  if (Array.isArray(out.colors)) extraColors = out.colors.filter((x) => x && /^#[0-9a-f]{6}$/i.test(x.base || "")).map((x) => ({ name: x.name || "새 색", base: x.base, hi: x.hi || x.base, sh: x.sh || x.base }));
  if (!out.models && extraColors.length) return {};
  if (!out.models || typeof out.models !== "object") throw new Error("MODELS 객체를 찾지 못했어요. const MODELS = { outfit_chef(b, c, K) { ... } } 모양으로 붙여 주세요.");
  return out.models;
}
let extraColors = [];

function apply() {
  const src = $("#code").value;
  extraColors = [];
  try {
    models = parse(src);
    localStorage.setItem(STORE_KEY, src);
  } catch (e) {
    models = {};
    $("#status").textContent = `코드 오류: ${e?.message || e}`;
  }
  const ids = Object.keys(models).filter((k) => typeof models[k] === "function");
  const bad = ids.filter((k) => !/^(char_(torso|feet|arm)|ear_\w+|tail_\w+|outfit_\w+|hat_\w+|hair_\d+|acc\d+_(face|body|hand))$/.test(k));
  if (ids.length || !$("#status").textContent.startsWith("코드 오류")) $("#status").textContent = ids.length ? `새 부위 ${ids.length}개 적용${bad.length ? ` · 모르는 id: ${bad.join(", ")}` : ""}` : "붙여 넣은 코드가 없어서 왼쪽·오른쪽이 같아요";
  // 새 헤어 id·머리색을 고를 수 있게 목록을 늘린다 (아바타 코드는 한 칸 16진수라 15번까지)
  W.hairs.length = BASE_HAIRS;
  const maxHair = Math.min(15, Math.max(BASE_HAIRS - 1, ...ids.map((k) => /^hair_(\d+)$/.exec(k)).filter(Boolean).map((m) => Number(m[1]))));
  for (let i = BASE_HAIRS; i <= maxHair; i++) W.hairs.push({ id: i, name: `새 헤어 ${i}` });
  W.hairColors.length = BASE_HAIR_COLORS;
  for (const c of extraColors.slice(0, 16 - BASE_HAIR_COLORS)) W.hairColors.push({ id: W.hairColors.length, ...c });
  refill("#hair", W.hairs, "hair");
  refill("#hairColor", W.hairColors, "hairColor");
  if (extraColors.length) $("#status").textContent += ` · 새 머리색 ${extraColors.length}개 (머리색 목록 맨 뒤)`;
  const list = $("#list");
  list.replaceChildren();
  for (const id of ids) {
    const b = document.createElement("button");
    b.type = "button"; b.dataset.id = id; b.textContent = id;
    b.addEventListener("click", () => focus(id));
    list.append(b);
  }
  if (ids.length) focus(ids.includes(current) ? current : ids[0]); else draw();
}

$("#done").textContent = Object.keys(CHARACTER_MODELS).length ? `게임에 들어간 부위 ${Object.keys(CHARACTER_MODELS).length}개는 양쪽 다 새 모델로 보여요.` : "";
$("#apply").addEventListener("click", apply);
$("#code").value = localStorage.getItem(STORE_KEY) || "";
apply();
