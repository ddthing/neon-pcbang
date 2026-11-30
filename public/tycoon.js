// Cozy Pastel PC방 Tycoon Gameplay Engine, Quests, Decor & Interactive Popups
import { SEATS } from "./cafe-map.mjs";

const STORE_KEY = "neon-cafe-tycoon-v1";

const DECOR_CATALOG = [
  { id: "bear-rugs", name: "곰돌이 러그 · 발바닥 데코", cost: 80, desc: "메인 통로에 포근한 곰돌이 러그와 고양이 발바닥을 깔아요.", heartBonus: 6 },
  { id: "vip-rugs", name: "하트 · 별 VIP 러그", cost: 120, desc: "2인룸·5인룸·6인룸에 핑크 하트와 별빛 러그를 배치해요.", heartBonus: 8 },
  { id: "garlands", name: "파스텔 가랜드 파티줄", cost: 95, desc: "창가와 룸 입구에 알록달록 파스텔 깃발을 달아요.", heartBonus: 6 },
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
  minutes: 9 * 60,
  speed: 1,
  questCollapsed: false,
  decor: ["bear-rugs", "vip-rugs", "garlands", "planters"],
  upgrades: { monitor: 1, chair: 1, kitchen: 1 },
  staff: { cat_server: 0, bear_cleaner: 0, dog_manager: 0 },
  stats: { served: 0, cleaned: 0, totalEarned: 0, lastAttendanceDay: 0 },
  quests: [
    { id: "serve", title: "손님 주문 서빙하기", goal: 3, progress: 0, rewardGold: 80, rewardHeart: 8, rewardExp: 30, claimed: false },
    { id: "clean", title: "PC 좌석 반짝 청소하기", goal: 2, progress: 0, rewardGold: 65, rewardHeart: 6, rewardExp: 25, claimed: false },
    { id: "decor", title: "인테리어 · 업그레이드 하기", goal: 1, progress: 0, rewardGold: 120, rewardHeart: 12, rewardExp: 40, claimed: false },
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
      stats: { ...DEFAULT_STATE.stats, ...(parsed.stats || {}) },
      quests: Array.isArray(parsed.quests) && parsed.quests.length ? parsed.quests : structuredClone(DEFAULT_STATE.quests),
    };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

const state = loadState();
const seatByKey = new Map(SEATS.map((s) => [s.key, s]));
const activeTasks = new Map(); // seatKey -> { kind: "order" | "clean", label: string, createdAt: number }

function saveState() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch {}
}

function expNeedFor(lv) {
  return 60 + (lv - 1) * 45;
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

function addRewards({ gold = 0, hearts = 0, exp = 0, atSeat = null }) {
  state.gold += gold;
  state.hearts += hearts;
  state.exp += exp;
  if (gold > 0) state.stats.totalEarned += gold;
  while (state.exp >= expNeedFor(state.level)) {
    state.exp -= expNeedFor(state.level);
    state.level += 1;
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
  if (lvEl) lvEl.textContent = `Lv.${state.level}`;
  if (expEl) expEl.style.width = `${Math.min(100, Math.round(state.exp / expNeedFor(state.level) * 100))}%`;
  if (heartsEl) heartsEl.textContent = String(state.hearts);
  document.querySelectorAll("[data-gpoints]").forEach((node) => {
    node.textContent = `${state.gold.toLocaleString("ko-KR")} G`;
  });
  if (clockEl) {
    const h = Math.floor(state.minutes / 60) % 24;
    const min = state.minutes % 60;
    clockEl.textContent = `Day ${state.day} · ${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
  }
  document.querySelectorAll("[data-tycoon-speed]").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(Number(btn.dataset.tycoonSpeed) === state.speed));
  });
}

function renderQuests() {
  const board = document.getElementById("tycoon-quest-board");
  const list = document.getElementById("tycoon-quest-list");
  if (!board || !list) return;
  board.classList.toggle("is-collapsed", Boolean(state.questCollapsed));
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
      btn.addEventListener("click", () => {
        q.claimed = true;
        addRewards({ gold: q.rewardGold, hearts: q.rewardHeart, exp: q.rewardExp });
        spawnFloat(20, 28, `미션 완료! +${q.rewardGold}G`, "level");
        renderQuests();
      });
      meta.append(btn);
    }
    item.append(title, meta);
    list.append(item);
  }
}

function completeSeatTask(seatKey, byStaff = false) {
  const task = activeTasks.get(seatKey);
  if (!task) return;
  activeTasks.delete(seatKey);
  if (task.kind === "order") {
    const kitchenLv = state.upgrades.kitchen || 1;
    const gold = 42 + kitchenLv * 12;
    const hearts = 4 + Math.floor((state.upgrades.chair || 1) / 2);
    state.stats.served += 1;
    addRewards({ gold, hearts, exp: 16, atSeat: seatKey });
    bumpQuest("serve", 1);
  } else {
    const gold = 30 + (state.upgrades.chair || 1) * 6;
    state.stats.cleaned += 1;
    addRewards({ gold, hearts: 3, exp: 12, atSeat: seatKey });
    bumpQuest("clean", 1);
    const p = seatPointPct(seatKey);
    if (!byStaff) setTimeout(() => spawnFloat(p.x - 2, Math.max(8, p.y - 5), "✨ 깔끔!", "gold"), 120);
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
    btn.style.left = p.x + "%";
    btn.style.top = Math.max(8, p.y - 2) + "%";
    btn.textContent = task.label;
    btn.title = task.kind === "order" ? "클릭해서 간식 서빙하기" : "클릭해서 좌석 청소하기";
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
        bumpQuest("decor", 1);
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
      addRewards({ hearts: 5, exp: 25 });
      bumpQuest("decor", 1);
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
    const items = [
      ["카페 등급", `Lv.${state.level} (${state.decor.length}개 인테리어)`],
      ["보유 골드 · 인기도", `${state.gold.toLocaleString("ko-KR")} G · ❤️ ${state.hearts}`],
      ["누적 매점 서빙", `${state.stats.served}회`],
      ["누적 테이블 정리", `${state.stats.cleaned}회`],
      ["고용 스태프", `${staffSum}레벨 활약 중`],
      ["누적 매출", `${state.stats.totalEarned.toLocaleString("ko-KR")} G`],
    ];
    grid.replaceChildren(...items.map(([k, v]) => {
      const box = document.createElement("div");
      box.className = "tycoon-stat-box";
      box.innerHTML = `<small>${k}</small><strong>${v}</strong>`;
      return box;
    }));
  }
  if (attBtn) {
    const claimedToday = state.stats.lastAttendanceDay >= state.day;
    attBtn.disabled = claimedToday;
    attBtn.textContent = claimedToday
      ? `Day ${state.day} 출석 보상 수령 완료 ✓`
      : `🎁 Day ${state.day} 출석 보상 받기 (+150G · ❤️+15)`;
  }
}

function seedInitialTasks() {
  if (activeTasks.size > 0) return;
  const npcs = window.cafeWorld?.getNpcOccupancy?.() || [];
  const sampleSeats = npcs.filter((n) => n.seat?.startsWith("hall:")).slice(0, 2);
  if (sampleSeats[0]) activeTasks.set(sampleSeats[0].seat, { kind: "order", label: "⚡ 주문 대기", createdAt: Date.now() });
  if (sampleSeats[1]) activeTasks.set(sampleSeats[1].seat, { kind: "clean", label: "🧹 청소 필요!", createdAt: Date.now() });
  renderTasks();
}

function runSimulationStep() {
  if (state.speed === 0) return;
  state.minutes += 10 * state.speed;
  if (state.minutes >= 24 * 60) {
    state.minutes -= 24 * 60;
    state.day += 1;
    // Reset daily quests cleanly on a new in-game day
    state.quests.forEach((q) => { q.progress = 0; q.claimed = false; });
    renderQuests();
  }

  const npcs = window.cafeWorld?.getNpcOccupancy?.() || [];
  const hallNpcs = npcs.filter((n) => n.seat?.startsWith("hall:"));

  // Periodic seat income & random customer orders / cleanups
  if (hallNpcs.length && Math.random() < 0.42 * state.speed) {
    const pick = hallNpcs[Math.floor(Math.random() * hallNpcs.length)];
    if (!activeTasks.has(pick.seat) && activeTasks.size < 4) {
      const kind = Math.random() < 0.6 ? "order" : "clean";
      activeTasks.set(pick.seat, {
        kind,
        label: kind === "order" ? "⚡ 주문 대기" : "🧹 청소 필요!",
        createdAt: Date.now(),
      });
    } else {
      const seatIncome = 15 + (state.upgrades.monitor || 1) * 8 + (state.staff.dog_manager || 0) * 10;
      addRewards({ gold: seatIncome, hearts: state.staff.dog_manager ? 1 : 0, exp: 4, atSeat: pick.seat });
    }
  }

  // Auto-staff helpers resolve queued tasks smoothly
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
  document.getElementById("tycoon-quest-toggle")?.addEventListener("click", () => {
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

  document.getElementById("tycoon-build")?.addEventListener("toggle", renderBuildDialog);
  document.querySelectorAll('[data-open="tycoon-build"]').forEach((b) => b.addEventListener("click", renderBuildDialog));
  document.querySelectorAll('[data-open="tycoon-hire"]').forEach((b) => b.addEventListener("click", renderHireDialog));
  document.querySelectorAll('[data-open="tycoon-stats"]').forEach((b) => b.addEventListener("click", renderStatsDialog));

  document.getElementById("tycoon-claim-attendance")?.addEventListener("click", () => {
    if (state.stats.lastAttendanceDay >= state.day) return;
    state.stats.lastAttendanceDay = state.day;
    addRewards({ gold: 150, hearts: 15, exp: 35 });
    spawnFloat(50, 32, "🎁 출석 보상 +150G!", "level");
    renderStatsDialog();
  });

  // Sync saved interior decor as soon as cafeArt initializes
  const applyDecor = () => window.cafeArt?.setTycoonDecor?.(new Set(state.decor));
  applyDecor();
  document.addEventListener("cafe-art-ready", () => {
    applyDecor();
    setTimeout(seedInitialTasks, 400);
  }, { once: true });
  setTimeout(() => {
    applyDecor();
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
