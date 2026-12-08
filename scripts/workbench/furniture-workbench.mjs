// 가구 모델 작업대 (웹 제미나이가 만든 새 모델을 지금 모델과 나란히 3D 비교) — scripts/build-furniture-workbench.mjs 가 한 파일로 묶는다.
// 게임 렌더러(createFurniturePreview)를 그대로 쓰고, 새 모델은 setFurnitureModelOverrides 로 잠깐 바꿔 끼워 그린다.
import { createFurniturePreview, setFurnitureModelOverrides, setFixturePreviewOptions, pcSeatPreviewOptions, PREVIEW_FIXTURES } from "../../public/tycoon-renderer.js";
import { FURNITURE_CATALOG } from "../../public/tycoon-engine.mjs";
import { TARGET_IDS } from "./furniture-targets.mjs";
import { FURNITURE_MODELS } from "../../public/tycoon-furniture-models.mjs";

const STORE_KEY = "furniture-workbench.code";
// 이미 게임에 들어간 모델(FURNITURE_MODELS)은 목록에서 뺀다 — 아직 제미나이 코드를 기다리는 것만 보인다
const DONE = TARGET_IDS.filter((id) => FURNITURE_MODELS[id]);
const items = TARGET_IDS.filter((id) => !FURNITURE_MODELS[id]).map((id) => FURNITURE_CATALOG.find((f) => f.id === id) || PREVIEW_FIXTURES[id]).filter(Boolean);
const $ = (sel) => document.querySelector(sel);
const before = createFurniturePreview($("#cv-before"));
const after = createFurniturePreview($("#cv-after"));
let current = items[0]?.id;
let models = {};
let yaw = -0.35;
let rot = 0;
let withBoss = true;
let season = 0;
let seatZone = "starter", seatTier = 1, seatNight = false;

function parse(code) {
  const src = String(code || "").replace(/^\s*export\s+(const|function|default)\s/gm, "$1 ");
  if (!src.trim()) return {};
  // 붙여 넣은 코드는 이 브라우저에서만 돈다 (작업대 전용)
  const out = new Function(`"use strict";\n${src}\n;return typeof MODELS !== "undefined" ? MODELS : null;`)();
  if (!out || typeof out !== "object") throw new Error("MODELS 객체를 찾지 못했어요. const MODELS = { bear_rug(b, cx, cz, w, d, M, P, K) { ... } } 모양으로 붙여 주세요.");
  return out;
}

function draw() {
  const opts = { itemId: current, yaw, rot, withBoss, seasonIndex: season };
  setFixturePreviewOptions(pcSeatPreviewOptions(seatZone, seatTier, seatNight));
  $("#seat-opts").hidden = current !== "pc_seat";
  setFurnitureModelOverrides({});
  before.render(opts);
  const has = typeof models[current] === "function";
  $("#after-empty").hidden = has;
  let err = "";
  if (has) {
    try {
      // 새 모델이 b.add 에 이상한 값을 넣으면 렌더러가 대체 그림을 그린다 → 여기서 먼저 한 번 돌려 오류를 잡는다
      setFurnitureModelOverrides({ [current]: models[current] });
      const ok = after.render(opts);
      if (!ok) err = "그리다 오류가 났어요 (도형 이름·재질 이름·숫자 확인)";
    } catch (e) {
      err = String(e?.message || e);
    } finally {
      setFurnitureModelOverrides({});
    }
  } else {
    const ctx = $("#cv-after").getContext("2d");
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  }
  $("#err").textContent = err;
  $("#err").hidden = !err;
  const def = items.find((x) => x.id === current);
  $("#meta").textContent = `${def.name} · ${def.id} · ${def.id === "pc_seat" ? "책상 2×1.5칸 + 앞쪽 의자" : /^town_/.test(def.id) ? "매장 둘레 배경 건물" : /^(snack|build|lounge|f2|wall|shop)_/.test(def.id) ? "매장 고정 소품" : `바닥 ${def.w}×${def.h}칸`}`;
  for (const el of document.querySelectorAll("#list button")) {
    el.setAttribute("aria-pressed", String(el.dataset.id === current));
    el.classList.toggle("has-new", typeof models[el.dataset.id] === "function");
  }
}

function apply() {
  const code = $("#code").value;
  try {
    models = parse(code);
    localStorage.setItem(STORE_KEY, code);
    const n = Object.keys(models).filter((k) => typeof models[k] === "function").length;
    const unknown = Object.keys(models).filter((k) => !items.some((x) => x.id === k));
    $("#status").textContent = `새 모델 ${n}개 적용${unknown.length ? ` · 목록에 없는 id: ${unknown.join(", ")}` : ""}`;
    const first = items.find((x) => typeof models[x.id] === "function");
    if (first && typeof models[current] !== "function") current = first.id;
  } catch (e) {
    models = {};
    $("#status").textContent = `코드 오류: ${e?.message || e}`;
  }
  draw();
}

const list = $("#list");
for (const def of items) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.dataset.id = def.id;
  btn.textContent = def.name;
  btn.addEventListener("click", () => { current = def.id; draw(); });
  list.append(btn);
}
if (DONE.length) {
  const note = document.createElement("span");
  note.className = "done-note";
  note.textContent = items.length ? `게임에 들어간 ${DONE.length}종은 숨김` : `전부 게임에 들어갔어요 (${DONE.length}종)`;
  list.append(note);
}
$("#yaw").addEventListener("input", (e) => { yaw = Number(e.target.value) / 100; draw(); });
$("#rot").addEventListener("click", () => { rot = (rot + 1) % 4; draw(); });
$("#boss").addEventListener("change", (e) => { withBoss = e.target.checked; draw(); });
$("#season").addEventListener("change", (e) => { season = Number(e.target.value); draw(); });
$("#apply").addEventListener("click", apply);
$("#seat-zone").addEventListener("change", (e) => { seatZone = e.target.value; draw(); });
$("#seat-tier").addEventListener("change", (e) => { seatTier = Number(e.target.value); draw(); });
$("#seat-night").addEventListener("change", (e) => { seatNight = e.target.checked; draw(); });
$("#code").value = localStorage.getItem(STORE_KEY) || "";
apply();
