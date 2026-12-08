// 소리 작업대: 웹 제미나이가 만든 새 배경음·효과음을 지금 소리와 나란히 들어 본다.
// 게임과 같은 합성 코드(public/tycoon-synth.mjs)로 재생한다. scripts/build-sound-workbench.mjs 가 한 파일로 묶는다.
import { BGM_THEMES, SEASON_TONES, SFX } from "../../public/tycoon-audio.mjs";
import { scheduleBgmStep, playSfxDef, checkSoundPack } from "../../public/tycoon-synth.mjs";

const STORE_KEY = "sound-workbench.code";
const BGM_LEVEL = 0.35; // 게임과 같은 배경음 크기
const $ = (s) => document.querySelector(s);
const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

let pack = { BGM: {}, SFX: {} };
let season = "spring";
let ctx = null, bgmOut = null, lp = null, sfxBus = null;
const play = { timer: 0, step: 0, next: 0, theme: null, key: "" };

function audio() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    bgmOut = ctx.createGain();
    bgmOut.gain.value = BGM_LEVEL;
    bgmOut.connect(lp);
    lp.connect(ctx.destination);
    sfxBus = ctx.createGain();
    sfxBus.gain.value = 0.8;
    sfxBus.connect(ctx.destination);
  }
  if (ctx.state !== "running") ctx.resume();
  lp.frequency.value = SEASON_TONES[season].cutoff;
  return ctx;
}

function parse(code) {
  const src = String(code || "").replace(/^\s*export\s+(const|let|var)\s/gm, "$1 ");
  if (!src.trim()) return { BGM: {}, SFX: {} };
  // 붙여 넣은 코드는 이 브라우저에서만 돈다 (작업대 전용)
  const out = new Function(`"use strict";\n${src}\n;return { BGM: typeof BGM !== "undefined" ? BGM : {}, SFX: typeof SFX !== "undefined" ? SFX : {} };`)();
  return { BGM: out.BGM || {}, SFX: out.SFX || {} };
}

function stopBgm() {
  clearInterval(play.timer);
  play.timer = 0;
  play.key = "";
  if (bgmOut) {
    bgmOut.gain.cancelScheduledValues(ctx.currentTime);
    bgmOut.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05);
  }
  render();
}

function startBgm(id, which) {
  const theme = which === "new" ? pack.BGM[id] : BGM_THEMES[id];
  if (!theme) return;
  stopBgm();
  const c = audio();
  bgmOut.gain.cancelScheduledValues(c.currentTime);
  bgmOut.gain.setTargetAtTime(BGM_LEVEL, c.currentTime + 0.12, 0.1);
  play.theme = theme;
  play.key = `${id}|${which}`;
  play.step = 0;
  play.next = c.currentTime + 0.15;
  play.timer = setInterval(() => {
    try {
      while (play.next < c.currentTime + 0.25) {
        play.next += scheduleBgmStep(c, bgmOut, { theme: play.theme, tone: SEASON_TONES[season] }, play.step, play.next);
        play.step += 1;
      }
    } catch (e) {
      stopBgm();
      showErrors([`곡 ${id} 재생 오류: ${e.message}`]);
    }
  }, 120);
  render();
}

function sfx(id, which) {
  const def = which === "new" ? pack.SFX[id] : SFX[id];
  if (!def) return;
  const c = audio();
  try {
    playSfxDef(c, sfxBus, def, 1, c.currentTime + 0.02);
  } catch (e) {
    showErrors([`효과음 ${id} 재생 오류: ${e.message}`]);
  }
}

function showErrors(list, okText = "") {
  $("#check").innerHTML = list.length
    ? `<p class="bad">고칠 점 ${list.length}개 — 제미나이에게 그대로 보내 주세요</p><ul>${list.map((e) => `<li>${esc(e)}</li>`).join("")}</ul>`
    : okText ? `<p class="good">${esc(okText)}</p>` : "";
}

function load() {
  const code = $("#code").value;
  try { localStorage.setItem(STORE_KEY, code); } catch {}
  try {
    pack = parse(code);
    const n = Object.keys(pack.BGM).length + Object.keys(pack.SFX).length;
    const errs = checkSoundPack(pack, { BGM_THEMES, SFX });
    showErrors(errs, n ? `점검 통과 · 곡 ${Object.keys(pack.BGM).length}개 · 효과음 ${Object.keys(pack.SFX).length}개` : "");
  } catch (e) {
    pack = { BGM: {}, SFX: {} };
    showErrors([`코드를 읽지 못했어요: ${e.message}`]);
  }
  render();
}

// 의뢰서 복사 (빌드 때 docs/gemini/sound-*.md 를 페이지에 넣는다 — 아이패드·폰에서 파일 없이 보내기)
let briefs = null;
try { briefs = JSON.parse(document.getElementById("brief-data")?.textContent || "null"); } catch {}
function renderBriefs() {
  const box = $("#briefs");
  if (!briefs) { box.closest("section").hidden = true; return; }
  box.innerHTML = briefs.rounds.map((r) => `<button type="button" data-brief="${r.n}">${r.n}차 복사 · ${esc(r.title)}</button>`).join("");
}
async function copyBrief(n) {
  const r = briefs.rounds.find((x) => String(x.n) === String(n));
  const text = `${briefs.brief}\n\n---\n\n${r.text}`;
  const area = $("#brief-text");
  try {
    await navigator.clipboard.writeText(text);
    area.hidden = true;
    $("#copied").textContent = `${n}차 의뢰서를 복사했어요 (${text.length.toLocaleString("ko-KR")}자). 제미나이 입력창에 붙여 넣으세요.`;
  } catch {
    // 복사가 막히면 글을 보여 주고 직접 길게 눌러 전체 선택하게 한다
    area.value = text;
    area.hidden = false;
    area.focus();
    area.select();
    $("#copied").textContent = "자동 복사가 막혔어요. 아래 글을 길게 눌러 「전체 선택 → 복사」 하세요.";
  }
}

const TIER = { light: "일상", medium: "중간 사건", strong: "큰 사건" };
function render() {
  $("#bgm").innerHTML = Object.entries(BGM_THEMES).map(([id, t]) => {
    const has = Boolean(pack.BGM[id]);
    const btn = (which, label, on) => `<button type="button" data-bgm="${id}" data-which="${which}" class="${play.key === `${id}|${which}` ? "is-on" : ""}"${on ? "" : " disabled"}>${label}</button>`;
    return `<div class="row"><span class="name">${esc(t.label)}<small>${id}${t.event ? " · 이벤트" : ""}</small></span>
      ${btn("old", "지금", true)}${btn("new", "새 것", has)}</div>`;
  }).join("");
  $("#sfx").innerHTML = Object.entries(SFX).map(([id, d]) => {
    const has = Boolean(pack.SFX[id]);
    return `<div class="row"><span class="name">${id}<small>${TIER[d.tier]}</small></span>
      <button type="button" data-sfx="${id}" data-which="old">지금</button>
      <button type="button" data-sfx="${id}" data-which="new"${has ? "" : " disabled"}>새 것</button></div>`;
  }).join("");
  $("#stop").disabled = !play.timer;
}

document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b || b.disabled) return;
  if (b.dataset.bgm) {
    if (play.key === `${b.dataset.bgm}|${b.dataset.which}`) stopBgm();
    else startBgm(b.dataset.bgm, b.dataset.which);
  } else if (b.dataset.sfx) sfx(b.dataset.sfx, b.dataset.which);
  else if (b.dataset.brief) copyBrief(b.dataset.brief);
  else if (b.id === "load") load();
  else if (b.id === "stop") stopBgm();
});
$("#season").addEventListener("change", (e) => {
  season = e.target.value;
  if (lp) lp.frequency.setTargetAtTime(SEASON_TONES[season].cutoff, ctx.currentTime, 0.2);
});
$("#season").innerHTML = Object.entries(SEASON_TONES).map(([id, t]) => `<option value="${id}">${t.label}</option>`).join("");
renderBriefs();
try { $("#code").value = localStorage.getItem(STORE_KEY) || ""; } catch {}
load();
