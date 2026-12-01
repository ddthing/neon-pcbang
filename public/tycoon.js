// Stardew-Level Cozy Pastel PC방 Tycoon Gameplay, Seasons, Chibi Portraits, Ledger & Audio
import { SEATS } from "./cafe-map.mjs";
import { renderAvatarPortrait } from "./avatar-sprites.js";
import { josa } from "./tycoon-ko.mjs";

const STORE_KEY = "neon-cafe-tycoon-v1";

const SEASONS = [
  { id: "spring", label: "봄", icon: "🌸" },
  { id: "summer", label: "여름", icon: "🌻" },
  { id: "autumn", label: "가을", icon: "🍁" },
  { id: "winter", label: "겨울", icon: "❄️" },
];

const SEASON_LINES = {
  spring: "봄바람에 벚꽃잎이 창가로 살랑여요~🌸",
  summer: "시원한 에어컨 바람과 반딧불이가 반짝여요!🌻",
  autumn: "창밖 단풍잎 구경하며 라면 먹기 딱 좋네요!🍁",
  winter: "눈 내리는 날엔 따뜻한 PC방이 천국이죠~❄️",
};

const DECOR_CATALOG = [
  { id: "bear-rugs", name: "곰돌이 러그 · 발바닥 데코", cost: 80, desc: "메인 통로에 포근한 곰돌이 러그와 고양이 발바닥을 깔아요.", heartBonus: 6 },
  { id: "vip-rugs", name: "하트 · 별 VIP 러그", cost: 120, desc: "2인룸·5인룸·6인룸에 핑크 하트와 별빛 러그를 배치해요.", heartBonus: 8 },
  { id: "garlands", name: "파스텔 가랜드 · 요정전구", cost: 95, desc: "창가와 룸 입구에 알록달록 가랜드와 야간 반짝전구를 달아요.", heartBonus: 6 },
  { id: "planters", name: "싱그러운 복도 화분", cost: 70, desc: "복도 모퉁이마다 아기자기한 화분을 장식해요.", heartBonus: 4 },
  { id: "arcade", name: "자판기 & 빈티지 책장", cost: 160, desc: "북측 홀 벽면에 자판기와 아늑한 미니 서가를 추가해요.", heartBonus: 10 },
];

const UPGRADE_CATALOG = [
  { id: "monitor", name: "게이밍 모니터 업그레이드", baseCost: 110, stepCost: 90, maxLv: 5, desc: "좌석당 시간 수익이 증가해요." },
  { id: "chair", name: "푹신 파스텔 의자", baseCost: 95, stepCost: 85, maxLv: 5, desc: "손님 만족도(❤️)와 팁 확률이 올라가요." },
  { id: "kitchen", name: "매점 시그니처 레시피", baseCost: 120, stepCost: 95, maxLv: 5, desc: "간식 서빙 수익과 경험치가 올라가요." },
];

const STAFF_CATALOG = [
  { id: "cat_server", name: "고양이 알바생 (서빙)", baseCost: 140, stepCost: 110, maxLv: 3, desc: "⚡ 주문 대기를 자동으로 서빙해 +G와 ❤️을 벌어요." },
  { id: "bear_cleaner", name: "청소 곰돌이 (정리)", baseCost: 130, stepCost: 100, maxLv: 3, desc: "🧹 어질러진 좌석을 자동으로 깔끔하게 치워요." },
  { id: "dog_manager", name: "매니저 강아지 (홍보)", baseCost: 180, stepCost: 140, maxLv: 3, desc: "매 틱 보너스 팁과 경험치(EXP)를 챙겨줘요." },
];

const DEFAULT_STATE = {
  gold: 180,
  hearts: 48,
  level: 1,
  exp: 15,
  day: 1,
  seasonIndex: 0,
  minutes: 9 * 60,
  speed: 1,
  energy: 100,
  questCollapsed: null,
  decor: ["bear-rugs", "vip-rugs", "garlands", "planters"],
  upgrades: { monitor: 1, chair: 1, kitchen: 1 },
  staff: { cat_server: 0, bear_cleaner: 0, dog_manager: 0 },
  friendships: {},
  dayLedger: { seats: 0, orders: 0, clean: 0, bonus: 0, staffCost: 0 },
  stats: { served: 0, cleaned: 0, totalEarned: 0, lastAttendanceDay: 0 },
  quests: [
    { id: "serve", title: "손님 주문 서빙하기", goal: 3, progress: 0, rewardGold: 80, rewardHeart: 8, rewardExp: 30, claimed: false },
    { id: "clean", title: "PC 좌석 반짝 청소하기", goal: 2, progress: 0, rewardGold: 65, rewardHeart: 6, rewardExp: 25, claimed: false },
    { id: "talk", title: "주민과 다정하게 수다 떨기", goal: 2, progress: 0, rewardGold: 95, rewardHeart: 12, rewardExp: 35, claimed: false },
  ],
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(DEFAULT_STATE),
      ...parsed,
      upgrades: { ...DEFAULT_STATE.upgrades, ...(parsed.upgrades || {}) },
      staff: { ...DEFAULT_STATE.staff, ...(parsed.staff || {}) },
      friendships: { ...(parsed.friendships || {}) },
      dayLedger: { ...DEFAULT_STATE.dayLedger, ...(parsed.dayLedger || {}) },
      stats: { ...DEFAULT_STATE.stats, ...(parsed.stats || {}) },
      quests: Array.isArray(parsed.quests) && parsed.quests.length ? parsed.quests : structuredClone(DEFAULT_STATE.quests),
    };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

const state = loadState();
if (state.questCollapsed === null) {
  state.questCollapsed = typeof window !== "undefined" && window.innerWidth <= 768;
}
const seatByKey = new Map(SEATS.map((s) => [s.key, s]));
const activeTasks = new Map();
let activeNpc = null;
let audioCtx = null;

function saveState() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch {}
}

function playChime(kind) {
  try {
    if (document.getElementById("sfx-toggle")?.getAttribute("aria-pressed") !== "true") return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audioCtx = audioCtx || new Ctx();
    if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    const seqs = {
      coin: [[987.77, 0.06], [1318.5, 0.1]],
      heart: [[659.25, 0.06], [880, 0.06], [1046.5, 0.12]],
      clean: [[587.33, 0.05], [880, 0.09]],
      talk: [[523.25, 0.05], [659.25, 0.07]],
      level: [[523.25, 0.07], [659.25, 0.07], [783.99, 0.07], [1046.5, 0.16]],
      day: [[440, 0.08], [554.37, 0.08], [659.25, 0.14]],
    };
    const notes = seqs[kind] || seqs.coin;
    let t = audioCtx.currentTime;
    for (const [freq, dur] of notes) {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.05, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.01);
      t += dur * 0.85;
    }
  } catch {}
}

function expNeedFor(lv) {
  return 60 + (lv - 1) * 45;
}

function isPeakHour() {
  const h = Math.floor(state.minutes / 60) % 24;
  return (h >= 13 && h < 15) || (h >= 19 && h <= 21);
}

function currentSeason() {
  return SEASONS[(state.seasonIndex || 0) % SEASONS.length];
}

function syncEnvironment() {
  const season = currentSeason();
  const h = Math.floor(state.minutes / 60) % 24;
  const lightPhase = h >= 19 || h < 6 ? "night" : h >= 16 ? "dusk" : "day";
  document.body.dataset.cafeLight = lightPhase;
  window.cafeArt?.setSeason?.(season.id);
  const eventPill = document.getElementById("tycoon-event-pill");
  if (eventPill) eventPill.hidden = !isPeakHour();
}

function seatPointPct(seatKey) {
  const fromArt = window.cafeArt?.tray?.(seatKey);
  if (fromArt) return fromArt;
  const seat = seatByKey.get(seatKey);
  if (!seat) return { x: 50, y: 50 };
  return { x: seat.foot.x / 768 * 100, y: (seat.foot.y - 16) / 512 * 100 };
}

function spawnFloat(xPct, yPct, text, tone = "gold") {
  const layer = document.getElementById("tycoon-world-layer");
  if (!layer) return;
  const el = document.createElement("span");
  el.className = "tycoon-float-fx";
  el.dataset.tone = tone;
  el.style.left = xPct + "%";
  el.style.top = yPct + "%";
  el.textContent = text;
  layer.append(el);
  setTimeout(() => el.remove(), 1400);
}

function addRewards({ gold = 0, hearts = 0, exp = 0, atSeat = null, ledgerKey = null }) {
  state.gold += gold;
  state.hearts += hearts;
  state.exp += exp;
  if (gold > 0) state.stats.totalEarned += gold;
  if (ledgerKey && gold > 0) state.dayLedger[ledgerKey] = (state.dayLedger[ledgerKey] || 0) + gold;
  while (state.exp >= expNeedFor(state.level)) {
    state.exp -= expNeedFor(state.level);
    state.level += 1;
    playChime("level");
    spawnFloat(50, 26, `🎉 카페 Lv.${state.level} 달성!`, "level");
  }
  if (atSeat) {
    const p = seatPointPct(atSeat);
    if (gold) spawnFloat(p.x, Math.max(8, p.y - 3), `+${gold}G`, "gold");
    if (hearts) setTimeout(() => spawnFloat(p.x + 2, Math.max(8, p.y - 6), `❤️+${hearts}`, "heart"), 180);
  }
  saveState();
  renderHud();
}

function bumpQuest(id, delta = 1) {
  const q = state.quests.find((item) => item.id === id);
  if (!q || q.claimed) return;
  q.progress = Math.min(q.goal, q.progress + delta);
  saveState();
  renderQuests();
}

function renderHud() {
  const lvEl = document.getElementById("tycoon-level");
  const expEl = document.getElementById("tycoon-exp-fill");
  const heartsEl = document.getElementById("tycoon-hearts");
  const clockEl = document.getElementById("tycoon-clock");
  const energyEl = document.getElementById("tycoon-energy");
  const energyPill = document.getElementById("tycoon-energy-pill");
  const season = currentSeason();

  if (lvEl) lvEl.textContent = `Lv.${state.level}`;
  if (expEl) expEl.style.width = `${Math.min(100, Math.round(state.exp / expNeedFor(state.level) * 100))}%`;
  if (heartsEl) heartsEl.textContent = String(state.hearts);
  if (energyEl) energyEl.textContent = String(state.energy);
  if (energyPill) energyPill.classList.toggle("is-low", state.energy < 20);
  document.querySelectorAll("[data-gpoints]").forEach((node) => {
    node.textContent = `${state.gold.toLocaleString("ko-KR")} G`;
  });
  if (clockEl) {
    const h = Math.floor(state.minutes / 60) % 24;
    const min = state.minutes % 60;
    clockEl.textContent = `${season.icon}${season.label} ${state.day}일 · ${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
  }
  document.querySelectorAll("[data-tycoon-speed]").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(Number(btn.dataset.tycoonSpeed) === state.speed));
  });
  syncEnvironment();
}

function renderQuests() {
  const board = document.getElementById("tycoon-quest-board");
  const list = document.getElementById("tycoon-quest-list");
  const heading = document.getElementById("tycoon-quest-heading");
  const toggleBtn = document.getElementById("tycoon-quest-toggle");
  if (!board || !list) return;
  const doneCount = state.quests.filter((q) => q.claimed || q.progress >= q.goal).length;
  board.classList.toggle("is-collapsed", Boolean(state.questCollapsed));
  if (heading) heading.textContent = state.questCollapsed ? `📌 미션 (${doneCount}/${state.quests.length})` : "📌 오늘의 미션";
  if (toggleBtn) toggleBtn.textContent = state.questCollapsed ? "▸" : "▾";

  list.replaceChildren();
  for (const q of state.quests) {
    const item = document.createElement("div");
    const ready = !q.claimed && q.progress >= q.goal;
    item.className = "tycoon-quest-item" + (q.claimed ? " is-done" : "");
    const title = document.createElement("div");
    title.className = "tycoon-quest-title";
    title.textContent = (q.claimed ? "✓ " : "- ") + q.title;
    const meta = document.createElement("div");
    meta.className = "tycoon-quest-meta";
    const status = document.createElement("span");
    status.textContent = q.claimed ? "완료!" : `(${q.progress}/${q.goal}) · +${q.rewardGold}G`;
    meta.append(status);
    if (ready) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tycoon-quest-claim";
      btn.textContent = "보상 받기";
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        q.claimed = true;
        playChime("level");
        addRewards({ gold: q.rewardGold, hearts: q.rewardHeart, exp: q.rewardExp, ledgerKey: "bonus" });
        spawnFloat(22, 28, `미션 보상! +${q.rewardGold}G`, "level");
        renderQuests();
      });
      meta.append(btn);
    }
    item.append(title, meta);
    list.append(item);
  }
}

function getFriendship(npcId) {
  if (!state.friendships[npcId]) state.friendships[npcId] = { hearts: 1, talkedDay: 0, giftedDay: 0 };
  return state.friendships[npcId];
}

function renderDialoguePanel() {
  const panel = document.getElementById("tycoon-dialogue");
  if (!panel || !activeNpc) return;
  const f = getFriendship(activeNpc.id);
  const season = currentSeason();
  const canvas = document.getElementById("tycoon-dialogue-portrait");
  const nameEl = document.getElementById("tycoon-dialogue-name");
  const roleEl = document.getElementById("tycoon-dialogue-role");
  const heartsEl = document.getElementById("tycoon-dialogue-hearts");
  const textEl = document.getElementById("tycoon-dialogue-text");
  const talkBtn = document.getElementById("tycoon-dialogue-talk");
  const giftBtn = document.getElementById("tycoon-dialogue-gift");

  if (canvas) renderAvatarPortrait(canvas, activeNpc.avatar);
  if (nameEl) nameEl.textContent = activeNpc.name;
  if (roleEl) roleEl.textContent = activeNpc.role || "단골 손님";
  if (heartsEl) heartsEl.textContent = "♥".repeat(Math.min(5, f.hearts)) + "♡".repeat(Math.max(0, 5 - f.hearts));
  if (textEl && !activeNpc._overrideLine) {
    const sample = activeNpc.lines?.length ? activeNpc.lines[Math.floor(Math.random() * activeNpc.lines.length)] : SEASON_LINES[season.id];
    textEl.textContent = `${sample} (${season.icon} ${SEASON_LINES[season.id]})`;
  } else if (textEl && activeNpc._overrideLine) {
    textEl.textContent = activeNpc._overrideLine;
  }
  if (talkBtn) {
    const doneTalk = f.talkedDay >= state.day;
    talkBtn.disabled = false;
    talkBtn.textContent = doneTalk ? "💬 수다 또 떨기" : "💬 수다 떨기 (+♥)";
  }
  if (giftBtn) {
    const doneGift = f.giftedDay >= state.day;
    giftBtn.disabled = doneGift || state.gold < 25;
    giftBtn.textContent = doneGift ? "🎁 오늘 선물 완료 ✓" : "🎁 간식 선물 (25 G -> +♥)";
  }
  panel.hidden = false;
}

function openNpcDialogue(detail) {
  if (!detail?.id) return;
  activeNpc = { ...detail, _overrideLine: "" };
  playChime("talk");
  renderDialoguePanel();
}

function completeSeatTask(seatKey, byStaff = false) {
  const task = activeTasks.get(seatKey);
  if (!task) return;
  if (!byStaff && state.energy >= 2) state.energy = Math.max(0, state.energy - 2);
  activeTasks.delete(seatKey);
  const mult = (task.vip ? 2 : 1) * (isPeakHour() ? 1.5 : 1);
  if (task.kind === "order") {
    const kitchenLv = state.upgrades.kitchen || 1;
    const gold = Math.round((42 + kitchenLv * 12) * mult);
    const hearts = (task.vip ? 10 : 4) + Math.floor((state.upgrades.chair || 1) / 2);
    state.stats.served += 1;
    playChime(task.vip ? "heart" : "coin");
    addRewards({ gold, hearts, exp: task.vip ? 26 : 16, atSeat: seatKey, ledgerKey: task.vip ? "bonus" : "orders" });
    bumpQuest("serve", 1);
  } else {
    const gold = Math.round((30 + (state.upgrades.chair || 1) * 6) * mult);
    state.stats.cleaned += 1;
    playChime("clean");
    addRewards({ gold, hearts: 3, exp: 12, atSeat: seatKey, ledgerKey: "clean" });
    bumpQuest("clean", 1);
    const p = seatPointPct(seatKey);
    if (!byStaff) setTimeout(() => spawnFloat(p.x - 2, Math.max(8, p.y - 5), "✨ 반짝!", "gold"), 120);
  }
  renderTasks();
}

function renderTasks() {
  const layer = document.getElementById("tycoon-world-layer");
  if (!layer) return;
  const scene = document.querySelector(".scene");
  const isHall = scene?.dataset.space === "hall";
  layer.querySelectorAll(".tycoon-task-bubble").forEach((n) => n.remove());
  if (!isHall) return;
  for (const [seatKey, task] of activeTasks) {
    const p = seatPointPct(seatKey);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tycoon-task-bubble";
    btn.dataset.kind = task.kind;
    if (task.vip) btn.dataset.vip = "true";
    btn.style.left = p.x + "%";
    btn.style.top = Math.max(8, p.y - 2) + "%";
    btn.textContent = task.label;
    btn.title = task.kind === "order" ? "클릭해서 간식 서빙하기" : "클릭해서 좌석 청소하기";
    btn.addEventListener("pointerdown", (e) => e.stopPropagation());
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      completeSeatTask(seatKey, false);
    });
    layer.append(btn);
  }
}

function renderBuildDialog() {
  const decorRoot = document.getElementById("tycoon-decor-list");
  const upgRoot = document.getElementById("tycoon-upgrade-list");
  if (!decorRoot || !upgRoot) return;
  decorRoot.replaceChildren();
  upgRoot.replaceChildren();

  for (const item of DECOR_CATALOG) {
    const owned = state.decor.includes(item.id);
    const card = document.createElement("div");
    card.className = "tycoon-card";
    const head = document.createElement("div");
    head.className = "tycoon-card-head";
    head.innerHTML = `<span>${item.name}</span><span>${owned ? "보유중" : item.cost + "G"}</span>`;
    const desc = document.createElement("p");
    desc.textContent = `${item.desc} (인기도 ❤️+${item.heartBonus})`;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tycoon-card-btn" + (owned ? " is-active" : "");
    btn.textContent = owned ? "배치됨 ✓ (클릭해 숨김/표시)" : `구매 및 배치 (${item.cost} G)`;
    btn.disabled = !owned && state.gold < item.cost;
    btn.addEventListener("click", () => {
      if (owned) {
        state.decor = state.decor.filter((d) => d !== item.id);
      } else if (state.gold >= item.cost) {
        state.gold -= item.cost;
        state.decor.push(item.id);
        state.hearts += item.heartBonus;
        state.exp += 20;
        playChime("heart");
      }
      saveState();
      window.cafeArt?.setTycoonDecor?.(new Set(state.decor));
      renderHud();
      renderBuildDialog();
    });
    card.append(head, desc, btn);
    decorRoot.append(card);
  }

  for (const u of UPGRADE_CATALOG) {
    const lv = state.upgrades[u.id] || 1;
    const maxed = lv >= u.maxLv;
    const cost = u.baseCost + (lv - 1) * u.stepCost;
    const card = document.createElement("div");
    card.className = "tycoon-card";
    const head = document.createElement("div");
    head.className = "tycoon-card-head";
    head.innerHTML = `<span>${u.name}</span><span>Lv.${lv}/${u.maxLv}</span>`;
    const desc = document.createElement("p");
    desc.textContent = u.desc;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tycoon-card-btn";
    btn.textContent = maxed ? "최고 레벨 달성 ★" : `업그레이드 (${cost} G)`;
    btn.disabled = maxed || state.gold < cost;
    btn.addEventListener("click", () => {
      if (maxed || state.gold < cost) return;
      state.gold -= cost;
      state.upgrades[u.id] = lv + 1;
      playChime("level");
      addRewards({ hearts: 5, exp: 25 });
      renderBuildDialog();
    });
    card.append(head, desc, btn);
    upgRoot.append(card);
  }
}

function renderHireDialog() {
  const root = document.getElementById("tycoon-hire-list");
  if (!root) return;
  root.replaceChildren();
  for (const s of STAFF_CATALOG) {
    const lv = state.staff[s.id] || 0;
    const maxed = lv >= s.maxLv;
    const cost = s.baseCost + lv * s.stepCost;
    const card = document.createElement("div");
    card.className = "tycoon-card";
    const head = document.createElement("div");
    head.className = "tycoon-card-head";
    head.innerHTML = `<span>${s.name}</span><span>${lv === 0 ? "미고용" : "Lv." + lv}</span>`;
    const desc = document.createElement("p");
    desc.textContent = s.desc;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tycoon-card-btn" + (lv > 0 ? " is-active" : "");
    btn.textContent = maxed ? "최고 숙련도 ★" : (lv === 0 ? `고용하기 (${cost} G)` : `교육하기 (${cost} G)`);
    btn.disabled = maxed || state.gold < cost;
    btn.addEventListener("click", () => {
      if (maxed || state.gold < cost) return;
      state.gold -= cost;
      state.staff[s.id] = lv + 1;
      playChime("heart");
      addRewards({ hearts: 8, exp: 30 });
      renderHireDialog();
    });
    card.append(head, desc, btn);
    root.append(card);
  }
}

function renderStatsDialog() {
  const grid = document.getElementById("tycoon-stats-grid");
  const attBtn = document.getElementById("tycoon-claim-attendance");
  if (grid) {
    const staffSum = Object.values(state.staff).reduce((a, b) => a + b, 0);
    const s = currentSeason();
    const items = [
      ["카페 등급 · 계절", `Lv.${state.level} · ${s.icon} ${s.label} ${state.day}일차`],
      ["보유 골드 · 인기도", `${state.gold.toLocaleString("ko-KR")} G · ❤️ ${state.hearts}`],
      ["누적 매점 서빙", `${state.stats.served}회`],
      ["누적 테이블 정리", `${state.stats.cleaned}회`],
      ["고용 스태프", `${staffSum}레벨 활약 중`],
      ["누적 총 매출", `${state.stats.totalEarned.toLocaleString("ko-KR")} G`],
    ];
    grid.replaceChildren(...items.map(([k, v]) => {
      const box = document.createElement("div");
      box.className = "tycoon-stat-box";
      box.innerHTML = `<small>${k}</small><strong>${v}</strong>`;
      return box;
    }));
  }
  document.querySelectorAll("#tycoon-season-row [data-season]").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.season === currentSeason().id);
  });
  if (attBtn) {
    const claimedToday = state.stats.lastAttendanceDay >= state.day;
    attBtn.disabled = claimedToday;
    attBtn.textContent = claimedToday
      ? `Day ${state.day} 출석 보상 수령 완료 ✓`
      : `🎁 Day ${state.day} 출석 보상 받기 (+150G · ❤️+15)`;
  }
}

function openDaySummary() {
  const dlg = document.getElementById("tycoon-day-summary");
  const rowsRoot = document.getElementById("tycoon-summary-rows");
  const sub = document.getElementById("tycoon-summary-sub");
  if (!dlg || !rowsRoot) return;
  const statsDlg = document.getElementById("tycoon-stats");
  if (statsDlg?.open) statsDlg.close();
  state.speed = 0;
  playChime("day");
  const L = state.dayLedger;
  const decorBonus = Math.max(25, state.decor.length * 12);
  const net = L.seats + L.orders + L.clean + L.bonus + decorBonus;
  const s = currentSeason();
  if (sub) sub.textContent = `${s.icon} ${s.label} ${state.day}일차 영업을 성공적으로 마감했어요! (인테리어 보너스 +${decorBonus}G 지급)`;
  const entries = [
    ["🖥️ PC 좌석 수익", `+${L.seats.toLocaleString("ko-KR")} G`],
    ["🍜 매점 서빙 수익", `+${L.orders.toLocaleString("ko-KR")} G`],
    ["🧹 청소 · 정리 보너스", `+${L.clean.toLocaleString("ko-KR")} G`],
    ["👑 VIP · 퀘스트 · 인테리어", `+${(L.bonus + decorBonus).toLocaleString("ko-KR")} G`],
    ["📈 오늘 총 수익 합계", `+${net.toLocaleString("ko-KR")} G`],
    ["⭐ 현재 카페 인기도", `❤️ ${state.hearts} (Lv.${state.level})`],
  ];
  rowsRoot.replaceChildren(...entries.map(([k, v]) => {
    const box = document.createElement("div");
    box.className = "tycoon-stat-box";
    box.innerHTML = `<small>${k}</small><strong>${v}</strong>`;
    return box;
  }));
  renderHud();
  if (!dlg.open) dlg.showModal();
}

function startNextDay() {
  const decorBonus = Math.max(25, state.decor.length * 12);
  state.day += 1;
  if ((state.day - 1) % 7 === 0) state.seasonIndex = (state.seasonIndex + 1) % SEASONS.length;
  state.minutes = 9 * 60;
  state.energy = 100;
  state.speed = 1;
  state.dayLedger = { seats: 0, orders: 0, clean: 0, bonus: 0, staffCost: 0 };
  state.quests.forEach((q) => { q.progress = 0; q.claimed = false; });
  addRewards({ gold: decorBonus, hearts: 4, exp: 20 });
  document.getElementById("tycoon-day-summary")?.close();
  renderQuests();
  renderHud();
  const s = currentSeason();
  spawnFloat(50, 26, `${s.icon} ${s.label} ${state.day}일차 오픈! +${decorBonus}G`, "level");
}

function seedInitialTasks() {
  if (activeTasks.size > 0) return;
  const npcs = window.cafeWorld?.getNpcOccupancy?.() || [];
  const sampleSeats = npcs.filter((n) => n.seat?.startsWith("hall:")).slice(0, 2);
  if (sampleSeats[0]) activeTasks.set(sampleSeats[0].seat, { kind: "order", vip: false, label: "⚡ 주문 대기", createdAt: Date.now() });
  if (sampleSeats[1]) activeTasks.set(sampleSeats[1].seat, { kind: "clean", vip: false, label: "🧹 청소 필요!", createdAt: Date.now() });
  renderTasks();
}

function runSimulationStep() {
  if (state.speed === 0) return;
  state.minutes += 10 * state.speed;
  if (state.minutes >= 24 * 60) {
    openDaySummary();
    return;
  }

  const npcs = window.cafeWorld?.getNpcOccupancy?.() || [];
  const hallNpcs = npcs.filter((n) => n.seat?.startsWith("hall:"));

  if (hallNpcs.length && Math.random() < 0.45 * state.speed) {
    const pick = hallNpcs[Math.floor(Math.random() * hallNpcs.length)];
    if (!activeTasks.has(pick.seat) && activeTasks.size < 4) {
      const isOrder = Math.random() < 0.62;
      const isVip = isOrder && Math.random() < (isPeakHour() ? 0.35 : 0.2);
      activeTasks.set(pick.seat, {
        kind: isOrder ? "order" : "clean",
        vip: isVip,
        label: isVip ? "👑 VIP 주문! (2×)" : (isOrder ? "⚡ 주문 대기" : "🧹 청소 필요!"),
        createdAt: Date.now(),
      });
    } else {
      const baseFee = 15 + (state.upgrades.monitor || 1) * 8 + (state.staff.dog_manager || 0) * 10;
      const seatIncome = Math.round(baseFee * (isPeakHour() ? 1.5 : 1));
      addRewards({ gold: seatIncome, hearts: state.staff.dog_manager ? 1 : 0, exp: 4, atSeat: pick.seat, ledgerKey: "seats" });
    }
  }

  if (state.staff.cat_server > 0 && Math.random() < 0.35 * state.staff.cat_server) {
    const entry = [...activeTasks.entries()].find(([, t]) => t.kind === "order");
    if (entry) completeSeatTask(entry[0], true);
  }
  if (state.staff.bear_cleaner > 0 && Math.random() < 0.35 * state.staff.bear_cleaner) {
    const entry = [...activeTasks.entries()].find(([, t]) => t.kind === "clean");
    if (entry) completeSeatTask(entry[0], true);
  }

  saveState();
  renderHud();
  renderTasks();
}

function initTycoon() {
  document.querySelector(".tycoon-quest-head")?.addEventListener("click", () => {
    state.questCollapsed = !state.questCollapsed;
    saveState();
    renderQuests();
  });

  document.querySelectorAll("[data-tycoon-speed]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.speed = Number(btn.dataset.tycoonSpeed) || 0;
      saveState();
      renderHud();
    });
  });

  document.getElementById("tycoon-energy-pill")?.addEventListener("click", () => {
    if (state.energy >= 100) return;
    state.energy = Math.min(100, state.energy + 45);
    playChime("heart");
    spawnFloat(18, 12, "☕ 기력 +45⚡", "heart");
    saveState();
    renderHud();
  });

  document.getElementById("tycoon-dialogue-close")?.addEventListener("click", () => {
    activeNpc = null;
    const panel = document.getElementById("tycoon-dialogue");
    if (panel) panel.hidden = true;
  });

  document.getElementById("tycoon-dialogue-talk")?.addEventListener("click", () => {
    if (!activeNpc) return;
    const f = getFriendship(activeNpc.id);
    if (f.talkedDay < state.day) {
      f.talkedDay = state.day;
      f.hearts = Math.min(5, f.hearts + 1);
      playChime("heart");
      addRewards({ hearts: 4, exp: 12 });
      bumpQuest("talk", 1);
      activeNpc._overrideLine = `${josa(activeNpc.name, "와/과")} 즐겁게 수다를 떨었어요! (친밀도 ♥${f.hearts}/5)`;
      spawnFloat(50, 72, `💬 ${activeNpc.name} ♥+1`, "heart");
    } else {
      playChime("talk");
      activeNpc._overrideLine = `"오늘도 장사 파이팅이에요 사장님!" (친밀도 ♥${f.hearts}/5)`;
    }
    saveState();
    renderDialoguePanel();
  });

  document.getElementById("tycoon-dialogue-gift")?.addEventListener("click", () => {
    if (!activeNpc || state.gold < 25) return;
    const f = getFriendship(activeNpc.id);
    if (f.giftedDay >= state.day) return;
    state.gold -= 25;
    f.giftedDay = state.day;
    f.hearts = Math.min(5, f.hearts + 1);
    playChime("level");
    addRewards({ hearts: 8, exp: 22 });
    bumpQuest("talk", 1);
    activeNpc._overrideLine = `"우와 간식 선물 감사해요!! 너무 감동이에요 ✨" (친밀도 ♥${f.hearts}/5)`;
    spawnFloat(50, 70, `🎁 ${activeNpc.name} 감동! ❤️+8`, "level");
    saveState();
    renderDialoguePanel();
  });

  document.addEventListener("cafe-npc-interact", (e) => openNpcDialogue(e.detail));
  document.addEventListener("cafe-avatar-sheet-ready", () => {
    if (activeNpc) renderDialoguePanel();
  });

  document.getElementById("tycoon-build")?.addEventListener("toggle", renderBuildDialog);
  document.querySelectorAll('[data-open="tycoon-build"]').forEach((b) => b.addEventListener("click", renderBuildDialog));
  document.querySelectorAll('[data-open="tycoon-hire"]').forEach((b) => b.addEventListener("click", renderHireDialog));
  document.querySelectorAll('[data-open="tycoon-stats"]').forEach((b) => b.addEventListener("click", renderStatsDialog));

  document.querySelectorAll("#tycoon-season-row [data-season]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = SEASONS.findIndex((s) => s.id === btn.dataset.season);
      if (idx >= 0) {
        state.seasonIndex = idx;
        playChime("talk");
        saveState();
        renderHud();
        renderStatsDialog();
      }
    });
  });

  document.getElementById("tycoon-open-summary")?.addEventListener("click", openDaySummary);
  document.getElementById("tycoon-summary-close")?.addEventListener("click", startNextDay);
  document.getElementById("tycoon-next-day")?.addEventListener("click", startNextDay);

  document.getElementById("tycoon-claim-attendance")?.addEventListener("click", () => {
    if (state.stats.lastAttendanceDay >= state.day) return;
    state.stats.lastAttendanceDay = state.day;
    playChime("level");
    addRewards({ gold: 150, hearts: 15, exp: 35, ledgerKey: "bonus" });
    spawnFloat(50, 32, "🎁 출석 보상 +150G!", "level");
    renderStatsDialog();
  });

  const applyDecor = () => window.cafeArt?.setTycoonDecor?.(new Set(state.decor));
  applyDecor();
  document.addEventListener("cafe-art-ready", () => {
    applyDecor();
    syncEnvironment();
    setTimeout(seedInitialTasks, 400);
  }, { once: true });
  setTimeout(() => {
    applyDecor();
    syncEnvironment();
    seedInitialTasks();
  }, 900);

  renderHud();
  renderQuests();
  setInterval(runSimulationStep, 3200);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initTycoon, { once: true });
} else {
  initTycoon();
}
