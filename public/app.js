// PC rest arcade shell: the tycoon Settings sheet opens #pc-desktop (public/tycoon-v2.js),
// and this module wires its launcher, minigame dialogs, focus timer, missions and desk shop.
import { formatCafeTime } from "./cafe-clock.mjs";
import { mountLucianCafe } from "./cafe-lucian.js";
import { josa } from "./tycoon-ko.mjs";
"use strict";

const $ = (selector) => document.querySelector(selector);
const formatTime = (seconds) => [Math.floor(seconds / 60), seconds % 60]
  .map((value) => String(value).padStart(2, "0")).join(":");
const focusKey = "neon-pcbang-focus";
const defaultFocusMinutes = 25;
const maximumFocusMinutes = 120;

function readState(key, defaults) {
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(key)) };
  } catch {
    return { ...defaults };
  }
}

function saveState(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

let storedFocus = null;
try { storedFocus = JSON.parse(localStorage.getItem(focusKey)); } catch {}
const hasStoredFocus = Boolean(storedFocus && typeof storedFocus === "object");
const focus = readState(focusKey, {
  durationMinutes: null,
  remaining: 0,
  end: null,
  soundEnabled: true,
  completed: false,
  completionPending: false,
  completionAnnounced: false,
  completionEffectsShown: false,
  completionSoundPlayed: false,
});
const expiredWhilePageClosed = typeof focus.end === "number" && focus.end > 0 && focus.end <= Date.now();
let skipFocusCompletionEffects = expiredWhilePageClosed;
if (!Number.isInteger(focus.durationMinutes) || focus.durationMinutes < 1 || focus.durationMinutes > maximumFocusMinutes) {
  focus.durationMinutes = hasStoredFocus && !Object.hasOwn(storedFocus, "durationMinutes") ? defaultFocusMinutes : null;
}
if (!Number.isFinite(focus.remaining) || focus.remaining < 0) {
  focus.remaining = focus.durationMinutes ? focus.durationMinutes * 60_000 : 0;
}
if (typeof focus.end !== "number" || !Number.isFinite(focus.end)) focus.end = null;
if (typeof focus.soundEnabled !== "boolean") focus.soundEnabled = true;
if (typeof focus.completed !== "boolean") focus.completed = false;
if (typeof focus.completionPending !== "boolean") focus.completionPending = false;
if (typeof focus.completionAnnounced !== "boolean") focus.completionAnnounced = false;
if (typeof focus.completionEffectsShown !== "boolean") focus.completionEffectsShown = Boolean(focus.completed);
if (typeof focus.completionSoundPlayed !== "boolean") focus.completionSoundPlayed = false;
if (expiredWhilePageClosed) {
  Object.assign(focus, {
    remaining: 0,
    end: null,
    completed: true,
    completionPending: false,
    completionAnnounced: true,
    completionEffectsShown: true,
    completionSoundPlayed: true,
  });
  saveState(focusKey, focus);
}

const desktop = $("#pc-desktop");
let lastNotice = { text: "", time: 0 };

function notify(message, kind = "info") {
  const now = Date.now();
  if (lastNotice.text === message && now - lastNotice.time < 2500) return;
  lastNotice = { text: message, time: now };
  $(".u070").dispatchEvent(new CustomEvent("pcbang-notice", { detail: { message, kind } }));
}

$("#pc-minimize")?.addEventListener("click", () => { if (desktop.open) desktop.close(); });
$("#pc-end")?.addEventListener("click", () => { if (desktop.open) desktop.close(); });

const startMenu = $("#pc-start");
const launcher = $("#pc-launcher");
const launcherTriggers = document.querySelectorAll("[data-launcher]");
let launcherOrigin = null;
desktop.addEventListener("close", () => {
  if (desktop.open) return;
  startMenu.open = false;
  if (launcher.open) launcher.close();
});
desktop.addEventListener("cancel", (event) => {
  if (startMenu.open) {
    event.preventDefault();
    startMenu.open = false;
    startMenu.querySelector("summary").focus();
  }
});
startMenu.addEventListener("click", (event) => {
  if (event.target.closest("button")) startMenu.open = false;
});
launcherTriggers.forEach((button) => {
  button.setAttribute("aria-expanded", "false");
  button.setAttribute("aria-haspopup", "dialog");
  button.setAttribute("aria-controls", launcher.id);
  button.addEventListener("click", () => {
    if (!desktop.open || launcher.open) return;
    const source = cafeWindowOrigin(button);
    const fromStartMenu = Boolean(startMenu.contains(button));
    if (fromStartMenu) startMenu.open = false;
    launcherOrigin = fromStartMenu ? startMenu.querySelector("summary") : button;
    openCafeWindow(launcher, launcherOrigin, source);
    launcherTriggers.forEach((trigger) => trigger.setAttribute("aria-expanded", "true"));
  });
});
launcher.addEventListener("close", () => {
  if (launcher.open) return;
  launcherTriggers.forEach((trigger) => trigger.setAttribute("aria-expanded", "false"));
  if (desktop.open) launcherOrigin?.focus({ preventScroll: true });
  launcherOrigin = null;
});

// All 11 Mini-Games Lazy Loaders!
const gameLoaders = {
  pvp: () => import("./pvp.js").then(({ initPvp }) => initPvp()),
  tetris: () => import("./tetris.js").then(({ initTetris }) => initTetris()),
  bungeoppang: () => import("./tycoons.js").then(({ initBungeoppang }) => initBungeoppang()),
  "snack-tycoon": () => import("./tycoons.js").then(({ initSnackTycoon }) => initSnackTycoon()),
  acidrain: () => import("./acidrain.js").then(({ initAcidRain }) => initAcidRain()),
  arcade: () => import("./game.js").then(({ initArcade }) => initArcade()),
  mines: () => import("./game.js").then(({ initMines }) => initMines()),
  sudoku: () => import("./sudoku.js").then(({ initSudoku }) => initSudoku()),
  merge: () => import("./merge.js").then(({ initMerge }) => initMerge()),
  solitaire: () => import("./solitaire.js").then(({ initSolitaire }) => initSolitaire()),
  knit: () => import("./knit-unravel.js").then(({ initKnitUnravel }) => initKnitUnravel()),
};
const requestedGames = new Set();

window.openCafeWindow = openCafeWindow;
window.closeCafeWindow = closeCafeWindow;

document.querySelectorAll("[data-open]").forEach((button) => {
  button.addEventListener("click", () => {
    const source = cafeWindowOrigin(button);
    const next = document.getElementById(button.dataset.open);
    if (!next) return;
    const origin = button.closest("dialog");
    if (origin?.matches("#snacks, #snack-board, #snack-coupon, #snack-gift")) origin.close();
    if (!next.open) {
      openCafeWindow(next, button, source);
      if (next.id === "focus") renderTimer();
    }
    const load = gameLoaders[next.id];
    if (!load || requestedGames.has(next.id)) return;
    requestedGames.add(next.id);
    next.setAttribute("aria-busy", "true");
    const controls = [...next.querySelector(".dialog-inner").children].filter((el) => !el.inert && !el.matches(".dialog-head"));
    const restoreFocus = controls.some((element) => element.contains(document.activeElement)) ? document.activeElement : null;
    const closeButton = next.querySelector(".dialog-head [data-close]");
    if (restoreFocus) closeButton.focus({ preventScroll: true });
    controls.forEach((el) => { el.inert = true; });
    load().catch(() => {
      requestedGames.delete(next.id);
      const st = next.querySelector(".game-status");
      if (st) st.textContent = "게임을 불러오지 못했어요. 페이지를 새로고침해 주세요.";
    }).finally(() => {
      controls.forEach((el) => { el.inert = false; });
      next.removeAttribute("aria-busy");
      if (next.open && document.activeElement === closeButton) restoreFocus?.focus({ preventScroll: true });
    });
  });
});
document.querySelectorAll("[data-close]").forEach((button) => {
  button.addEventListener("click", () => closeCafeWindow(button.closest("dialog")));
});

const focusDialog = $("#focus");
const focusMinutesInput = $("#focus-minutes");
const focusDurationError = $("#focus-duration-error");
const focusSoundToggle = $("#focus-sound");
const focusComplete = $("#focus-complete");
let focusAudioContext = null;
focusMinutesInput.value = focus.durationMinutes === null ? "" : String(focus.durationMinutes);
focusSoundToggle.checked = focus.soundEnabled;

function focusDurationMs() {
  return focus.durationMinutes * 60_000;
}

function presentPendingFocusCompletion() {
  if (!focus.completionPending) return;
  focus.completionPending = false;
  focus.completionAnnounced = true;
  saveState(focusKey, focus);
  notify("집중 시간이 끝났어요! +40 G 적립!");
  window.cafeEarnPoints?.(40, "집중 모드 완주");
  showFocusCompletion({ animate: !skipFocusCompletionEffects, sound: !skipFocusCompletionEffects });
}

function setFocusDurationError(message) {
  focusDurationError.textContent = message;
  focusMinutesInput.setAttribute("aria-invalid", String(Boolean(message)));
}

function closeFocusAudio() {
  if (!focusAudioContext) return;
  const context = focusAudioContext;
  focusAudioContext = null;
  context.close().catch(() => {});
}

function unlockFocusAudio() {
  if (!focus.soundEnabled) return null;
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  if (!AudioEngine) return null;
  try {
    focusAudioContext ??= new AudioEngine();
    if (focusAudioContext.state === "suspended") focusAudioContext.resume().catch(() => {});
    return focusAudioContext;
  } catch {
    return null;
  }
}

function playFocusCompletionSound() {
  const context = focusAudioContext;
  if (!context || context.state !== "running") return false;
  const now = context.currentTime;
  const notes = [523.25, 659.25, 783.99];
  notes.forEach((frequency, index) => {
    const start = now + index * .12;
    const oscillator = context.createOscillator();
    const volume = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, start);
    volume.gain.setValueAtTime(.0001, start);
    volume.gain.exponentialRampToValueAtTime(.16, start + .018);
    volume.gain.exponentialRampToValueAtTime(.0001, start + .21);
    oscillator.connect(volume).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + .23);
    oscillator.addEventListener("ended", () => {
      oscillator.disconnect();
      volume.disconnect();
    }, { once: true });
  });
  const playbackContext = context;
  window.setTimeout(() => {
    if (focusAudioContext !== playbackContext || focus.end) return;
    closeFocusAudio();
  }, 750);
  return true;
}

function hideFocusCompletion() {
  focusComplete.hidden = true;
  focusComplete.classList.remove("is-complete", "is-settled");
  focusDialog.classList.remove("is-complete");
}

function showFocusCompletion({ animate = false, sound = false } = {}) {
  if (!focus.completed) return;
  focusComplete.hidden = false;
  const playAnimation = animate && !focus.completionEffectsShown && focusDialog.open && !document.hidden &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (playAnimation) {
    focusComplete.classList.remove("is-settled", "is-complete");
    requestAnimationFrame(() => {
      if (!focus.completed || !focusDialog.open || focusComplete.hidden) return;
      focusComplete.classList.add("is-complete");
      focusDialog.classList.add("is-complete");
      focus.completionEffectsShown = true;
      saveState(focusKey, focus);
    });
  } else {
    focusComplete.classList.add("is-complete", "is-settled");
    focusDialog.classList.add("is-complete");
    focus.completionEffectsShown = true;
    saveState(focusKey, focus);
  }
  if (sound && focus.soundEnabled && !focus.completionSoundPlayed && !document.hidden) {
    if (playFocusCompletionSound()) {
      focus.completionSoundPlayed = true;
      saveState(focusKey, focus);
    }
  }
}

function completeFocus() {
  const completionPending = document.hidden;
  Object.assign(focus, {
    remaining: 0,
    end: null,
    completed: true,
    completionPending,
    completionAnnounced: !completionPending,
  });
  saveState(focusKey, focus);
  if (completionPending) {
    if (focus.soundEnabled && !focus.completionSoundPlayed && playFocusCompletionSound()) {
      focus.completionSoundPlayed = true;
      saveState(focusKey, focus);
    }
    return;
  }
  notify("집중 시간이 끝났어요! +40 G 적립!");
  window.cafeEarnPoints?.(40, "집중 모드 완주");
  showFocusCompletion({ animate: !skipFocusCompletionEffects, sound: !skipFocusCompletionEffects });
}

function updateFocusDuration() {
  const minutes = focusMinutesInput.valueAsNumber;
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > maximumFocusMinutes) {
    setFocusDurationError(focusMinutesInput.value === ""
      ? "집중할 시간을 입력해 주세요."
      : `1분부터 ${maximumFocusMinutes}분 사이로 입력해 주세요.`);
    renderTimer();
    return false;
  }
  setFocusDurationError("");
  if (minutes !== focus.durationMinutes || focus.completed || !focus.durationMinutes) {
    Object.assign(focus, {
      durationMinutes: minutes,
      remaining: minutes * 60_000,
      end: null,
      completed: false,
      completionPending: false,
      completionAnnounced: false,
      completionEffectsShown: false,
      completionSoundPlayed: false,
    });
    skipFocusCompletionEffects = false;
    hideFocusCompletion();
    saveState(focusKey, focus);
    renderTimer();
    scheduleClock();
  }
  return true;
}

focusMinutesInput.addEventListener("change", updateFocusDuration);
focusMinutesInput.addEventListener("keydown", (event) => {
  if (event.key !== "Enter") return;
  event.preventDefault();
  if (updateFocusDuration()) $("#timer-toggle").click();
});
focusMinutesInput.addEventListener("input", () => {
  const minutes = focusMinutesInput.valueAsNumber;
  setFocusDurationError(Number.isInteger(minutes) && minutes >= 1 && minutes <= maximumFocusMinutes
    ? ""
    : focusMinutesInput.value === "" ? "집중할 시간을 입력해 주세요."
      : `1분부터 ${maximumFocusMinutes}분 사이로 입력해 주세요.`);
  renderTimer();
});
focusSoundToggle.addEventListener("change", () => {
  focus.soundEnabled = focusSoundToggle.checked;
  saveState(focusKey, focus);
  if (focus.soundEnabled && focus.end) unlockFocusAudio();
});

function remainingTime() {
  return focus.end ? Math.max(0, focus.end - Date.now()) : focus.remaining;
}

const paintFocusMotion = createCafeFocusMotion($("#focus"));

function renderTimer() {
  const duration = focusDurationMs();
  const remaining = duration ? remainingTime() : 0;
  if (focus.end && duration && remaining === 0) {
    completeFocus();
  } else if (focus.completed) {
    showFocusCompletion();
  }
  const display = duration ? formatTime(Math.ceil(remaining / 1000)) : "00:00";
  paintFocusMotion(display, duration ? remaining / duration : 0, Boolean(focus.end), duration);
  $("#timer").classList.toggle("empty", !duration);
  const selectedMinutes = focusMinutesInput.valueAsNumber;
  const validSelection = Number.isInteger(selectedMinutes) && selectedMinutes >= 1 && selectedMinutes <= maximumFocusMinutes;
  $("#timer-toggle").disabled = !focus.end && !validSelection;
  $("#timer-toggle").textContent = focus.end ? "일시 정지"
    : focus.completed ? "다시 시작"
      : remaining < duration ? "이어서 집중" : "집중 시작";
  $("#timer-note").textContent = focus.completed ? "집중 완료. 잠깐 쉬어가요."
    : focus.end ? "창을 닫아도 타이머는 계속 돌아가요."
      : !duration ? "집중할 시간을 입력해 주세요." : "집중할 시간을 입력하고 시작하세요.";
  $("#focus-minutes").disabled = Boolean(focus.end);
  $("#focus-sound").disabled = Boolean(focus.end);
}

$("#timer-toggle").addEventListener("click", () => {
  if (focus.end) {
    const remaining = remainingTime();
    if (remaining === 0) {
      renderTimer();
      scheduleClock();
      return;
    }
    focus.remaining = remaining;
    focus.end = null;
    closeFocusAudio();
  } else {
    if (!updateFocusDuration()) return;
    const duration = focusDurationMs();
    if (focus.remaining === 0) focus.remaining = duration;
    focus.completed = false;
    focus.completionPending = false;
    focus.completionAnnounced = false;
    focus.completionEffectsShown = false;
    focus.completionSoundPlayed = false;
    skipFocusCompletionEffects = false;
    hideFocusCompletion();
    focus.end = Date.now() + focus.remaining;
    if (focus.soundEnabled) unlockFocusAudio();
  }
  saveState(focusKey, focus);
  renderTimer();
  scheduleClock();
});
$("#timer-reset").addEventListener("click", () => {
  Object.assign(focus, {
    remaining: focus.durationMinutes ? focusDurationMs() : 0,
    end: null,
    completed: false,
    completionPending: false,
    completionAnnounced: false,
    completionEffectsShown: false,
    completionSoundPlayed: false,
  });
  skipFocusCompletionEffects = false;
  hideFocusCompletion();
  closeFocusAudio();
  saveState(focusKey, focus);
  renderTimer();
  scheduleClock();
});
window.addEventListener("pagehide", closeFocusAudio);

let lastClock;
let clockTimeout;
function scheduleClock() {
  clearTimeout(clockTimeout);
  if (document.hidden) {
    if (focus.end) clockTimeout = setTimeout(tick, Math.max(0, focus.end - Date.now()));
    return;
  }
  const interval = focus.end ? 1000 : 60_000;
  clockTimeout = setTimeout(tick, interval - Date.now() % interval);
}

function tick() {
  const time = formatCafeTime(new Date());
  if (time !== lastClock) {
    $("#pc-clock").textContent = time;
    lastClock = time;
  }
  if (focus.end) renderTimer();
  scheduleClock();
}

// Daily 3 Missions + Cozy Desk Prop Shop (B4 G-Point Economy)
const missionsKey = "neon-pcbang-daily-missions";
const deskPropsKey = "neon-pcbang-desk-props";
const DAILY_MISSIONS = [
  { id: "greet", label: "손님에게 인사 / 간식 쏘기", reward: 20 },
  { id: "game", label: "미니게임 1판 즐기기", reward: 25 },
  { id: "snack", label: "매점 먹거리 주문하기", reward: 20 },
];
const DESK_PROPS = [
  { id: "cactus", name: "🌵 미니 다육이", desc: "모니터 옆 푸릇한 화분", cost: 30 },
  { id: "mug", name: "☕ 코지 머그컵", desc: "김이 모락모락 라떼 한 잔", cost: 40 },
  { id: "cat", name: "🐱 분홍 고양이 인형", desc: "포근한 행운 마네키네코", cost: 50 },
  { id: "headset", name: "🎧 게이밍 헤드셋 거치대", desc: "로즈톤 프로 스탠드", cost: 60 },
  { id: "lamp", name: "💡 레트로 무드 스탠드", desc: "노란 빛으로 책상 밝히기", cost: 80 },
  { id: "figure", name: "👾 한정판 픽셀 피규어", desc: "민트빛 수집용 피규어", cost: 120 },
];
const kstDay = () => new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
function loadMissions() {
  const today = kstDay();
  const saved = readState(missionsKey, { date: today, done: {}, claimed: {} });
  if (saved.date !== today) return { date: today, done: {}, claimed: {} };
  return saved;
}
let missionsState = loadMissions();
const deskPropsState = readState(deskPropsKey, { owned: [], equipped: [] });

function renderMissions() {
  const list = $("#pc-missions-list");
  const count = $("#pc-missions-count");
  if (!list || !count) return;
  const doneCount = DAILY_MISSIONS.filter((m) => missionsState.done[m.id]).length;
  count.textContent = `${doneCount}/${DAILY_MISSIONS.length}`;
  list.replaceChildren(...DAILY_MISSIONS.map((m) => {
    const li = document.createElement("li");
    li.className = "pc-mission-row";
    const span = document.createElement("span");
    const isDone = Boolean(missionsState.done[m.id]);
    const isClaimed = Boolean(missionsState.claimed[m.id]);
    span.textContent = (isClaimed ? "☑ " : isDone ? "✔ " : "□ ") + m.label;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pc-mission-btn" + (isClaimed ? " claimed" : "");
    btn.textContent = isClaimed ? "완료" : isDone ? `받기 +${m.reward}G` : `+${m.reward}G`;
    btn.disabled = !isDone || isClaimed;
    btn.addEventListener("click", () => {
      if (!missionsState.done[m.id] || missionsState.claimed[m.id]) return;
      missionsState.claimed[m.id] = true;
      saveState(missionsKey, missionsState);
      window.cafeEarnPoints?.(m.reward, `미션 완료: ${m.label}`);
      renderMissions();
    });
    li.append(span, btn);
    return li;
  }));
}

function renderDeskShop() {
  const list = $("#desk-shop-list");
  const eqCount = $("#desk-shop-equipped");
  const status = $("#desk-shop-status");
  if (!list) return;
  if (eqCount) eqCount.textContent = `배치 중: ${deskPropsState.equipped.length} / 3`;
  list.replaceChildren(...DESK_PROPS.map((item) => {
    const owned = deskPropsState.owned.includes(item.id);
    const equipped = deskPropsState.equipped.includes(item.id);
    const card = document.createElement("div");
    card.className = "desk-prop-card";
    const title = document.createElement("strong");
    title.textContent = item.name;
    const desc = document.createElement("small");
    desc.textContent = item.desc + (owned ? " · 보유 중" : ` · ${item.cost} G`);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.setAttribute("aria-pressed", String(equipped));
    btn.textContent = !owned ? `${item.cost} G로 구매` : equipped ? "✓ 배치 중 (해제)" : "책상에 올리기";
    btn.addEventListener("click", async () => {
      if (!owned) {
        const res = await window.cafeSpendPoints?.(item.cost, `${item.name} 구매`);
        if (!res?.ok) {
          if (status) status.textContent = res?.reason === "insufficient_points"
            ? `G-포인트가 부족해요! (${item.cost} G 필요)` : "잠시 후 다시 시도해 주세요.";
          return;
        }
        deskPropsState.owned.push(item.id);
        if (deskPropsState.equipped.length < 3) deskPropsState.equipped.push(item.id);
        saveState(deskPropsKey, deskPropsState);
        if (status) status.textContent = `${item.name} 구매 완료! 내 자리에 예쁘게 올려뒀어요.`;
        renderDeskShop();
        return;
      }
      if (equipped) {
        deskPropsState.equipped = deskPropsState.equipped.filter((id) => id !== item.id);
      } else {
        if (deskPropsState.equipped.length >= 3) {
          if (status) status.textContent = "소품은 최대 3개까지만 올릴 수 있어요!";
          return;
        }
        deskPropsState.equipped.push(item.id);
      }
      saveState(deskPropsKey, deskPropsState);
      if (status) status.textContent = equipped ? "책상에서 치웠어요." : `${josa(item.name, "을/를")} 책상에 올렸어요!`;
      renderDeskShop();
    });
    card.append(title, desc, btn);
    return card;
  }));
}

document.addEventListener("cafe-mission", ({ detail }) => {
  const id = detail?.id;
  if (!id || missionsState.done[id]) return;
  missionsState = loadMissions();
  missionsState.done[id] = true;
  saveState(missionsKey, missionsState);
  renderMissions();
});

new MutationObserver(() => {
  if ($("#desk-shop")?.open) renderDeskShop();
}).observe($("#desk-shop"), { attributes: true, attributeFilter: ["open"] });

mountLucianCafe();
renderMissions();
renderTimer();
tick();
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    clearTimeout(clockTimeout);
    scheduleClock();
    return;
  }
  presentPendingFocusCompletion();
  tick();
});
