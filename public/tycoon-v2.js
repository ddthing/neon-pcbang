// 길모퉁이 PC방 타이쿤 v2 — Interactive Controller, Free-Pan Camera, Bottom Sheets, Cloud Save & Reset
import { AVATAR_WARDROBE, renderAvatarPreview, renderAvatarPortrait, normalizeAvatarCode, encodeAvatarCode, isSpeciesSheetReady } from "./avatar-sprites.js";
import {
  WORLD_W, WORLD_H, TILE, ZONES, FURNITURE_CATALOG, RECIPES, STAFF_TYPES, SEASONS,
  createCleanState, expForLevel, unlockZone, canPlaceFurniture, placeFurniture, removeFurniture,
  upgradeZonePcs, unlockOrUpgradeRecipe, hireOrUpgradeStaff, resolveSeatAction, claimQuest,
  talkToNpc, giftNpc, stepSimulation, bossSkin, DEFAULT_AVATAR, computeDaySummary, completeDay, computeDecorScore, computeReputation, isPeakTime,
} from "./tycoon-engine.mjs";
import { createTycoonRenderer } from "./tycoon-renderer.js";

const CLEAN_FLAG = "gilmotungi-tycoon-v2-clean";
const SAVE_KEY = "gilmotungi-tycoon-v2-save";
const MEMBER_KEY = "gilmotungi-tycoon-v2-member";
const SFX_KEY = "gilmotungi-tycoon-v2-sfx";

function resetLegacyClientStorage() {
  try {
    if (localStorage.getItem(CLEAN_FLAG) === "1") return false;
    const legacyKeys = [
      "neon-cafe-tycoon-v1", "neon-cafe-avatar-v2", "neon-cafe-nickname",
      "neon-cafe-onboarded-v2", "corner-cafe-member", "neon-cafe-mute",
      "neon-cafe-mute-all", "neon-cafe-focus", "corner-cafe-best",
    ];
    for (const k of legacyKeys) localStorage.removeItem(k);
    sessionStorage.clear();
    localStorage.setItem(CLEAN_FLAG, "1");
    return true;
  } catch {
    return false;
  }
}

function ensureMemberId() {
  try {
    let id = localStorage.getItem(MEMBER_KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(MEMBER_KEY, id);
    }
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

function loadLocalSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.version !== 2) return null;
    return parsed;
  } catch {
    return null;
  }
}

function persistLocalSave(state) {
  try {
    const copy = { ...state, events: [] };
    localStorage.setItem(SAVE_KEY, JSON.stringify(copy));
  } catch {}
}

function initTycoonV2() {
  const canvas = document.getElementById("tycoon-v2-canvas");
  if (!canvas) return;
  document.body.classList.add("tycoon-v2-mode");

  const didResetLegacy = resetLegacyClientStorage();
  const memberId = ensureMemberId();
  let sfxOn = true;
  try { sfxOn = localStorage.getItem(SFX_KEY) !== "0"; } catch {}

  let state = (!didResetLegacy && loadLocalSave()) || createCleanState();
  const needsOnboarding = !loadLocalSave() || didResetLegacy;

  const renderer = createTycoonRenderer(canvas);
  renderer.resetSmartCamera(false);
  // pixelfx sheets (~70 KB) load after first paint so they never slow the initial load
  (window.requestIdleCallback || ((fn) => setTimeout(fn, 1200)))(() => renderer.preloadFx());

  let activeTab = null;
  let buildItemId = null;
  let hoverTile = null;
  let activeNpc = null;
  let wardrobeCfg = normalizeAvatarCode(state.avatar, 0);
  let wardrobeDir = "down";
  let audioCtx = null;
  let ledgerOpen = false;
  let cloudRankings = [];

  function playChime(kind) {
    if (!sfxOn) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audioCtx = audioCtx || new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
      const seqs = {
        coin: [[987.77, 0.05], [1318.5, 0.09]],
        heart: [[659.25, 0.05], [880, 0.05], [1046.5, 0.1]],
        clean: [[587.33, 0.05], [880, 0.08]],
        level: [[523.25, 0.06], [659.25, 0.06], [783.99, 0.06], [1046.5, 0.14]],
        day: [[440, 0.07], [554.37, 0.07], [659.25, 0.12]],
      };
      let t = audioCtx.currentTime;
      for (const [f, d] of (seqs[kind] || seqs.coin)) {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.05, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + d);
        osc.connect(g);
        g.connect(audioCtx.destination);
        osc.start(t);
        osc.stop(t + d + 0.01);
        t += d * 0.85;
      }
    } catch {}
  }

  function spawnFloat(wx, wy, text, kind = "gold") {
    const layer = document.getElementById("tv2-fx-layer");
    if (!layer) return;
    const sp = renderer.worldToScreen(wx, wy);
    const el = document.createElement("span");
    el.className = "tv2-float";
    el.dataset.kind = kind;
    el.style.left = Math.max(40, Math.min(window.innerWidth - 40, sp.sx)) + "px";
    el.style.top = Math.max(40, Math.min(window.innerHeight - 80, sp.sy)) + "px";
    el.textContent = text;
    layer.append(el);
    setTimeout(() => el.remove(), 1380);
  }

  function flushEvents() {
    if (!state.events?.length) return;
    for (const ev of state.events.splice(0, state.events.length)) {
      if (ev.text) spawnFloat(ev.x, ev.y, ev.text, ev.kind);
      if (ev.sound) playChime(ev.sound);
      // world coordinates in, the renderer converts while drawing (camera pan/zoom safe)
      if (ev.fx) renderer.spawnFx(ev.fx, ev.x, ev.y);
    }
  }

  async function syncCloud(action = "save") {
    try {
      const payload = action === "reset"
        ? { member: memberId, action: "reset" }
        : {
          member: memberId,
          action: "save",
          shopName: state.shopName,
          ownerName: state.ownerName,
          avatar: state.avatar,
          level: state.level,
          gold: state.gold,
          hearts: state.hearts,
          day: state.day,
          season: SEASONS[state.seasonIndex % SEASONS.length].id,
          reputation: computeReputation(state),
          totalEarned: state.totalEarned,
          stateJson: JSON.stringify({ ...state, events: [] }),
        };
      const res = await fetch("./api/tycoon", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.rankings)) cloudRankings = data.rankings;
      }
    } catch {}
  }

  function renderHud() {
    const season = SEASONS[state.seasonIndex % SEASONS.length];
    const h = Math.floor(state.minutes / 60) % 24;
    const min = Math.floor(state.minutes % 60 / 10) * 10;
    document.getElementById("tv2-shop-name").textContent = state.shopName;
    document.getElementById("tv2-level").textContent = `Lv.${state.level}`;
    document.getElementById("tv2-exp").style.width = `${Math.min(100, Math.round(state.exp / expForLevel(state.level) * 100))}%`;
    document.getElementById("tv2-gold").textContent = `${state.gold.toLocaleString("ko-KR")} G`;
    document.getElementById("tv2-hearts").textContent = String(state.hearts);
    document.getElementById("tv2-rep").textContent = computeReputation(state).toFixed(1);
    document.getElementById("tv2-clock").textContent = `${season.icon}${season.name} ${state.day}일 · ${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
    document.querySelectorAll("[data-tv2-speed]").forEach((b) => {
      b.setAttribute("aria-pressed", String(Number(b.dataset.tv2Speed) === state.speed));
    });
    const peak = document.getElementById("tv2-peak");
    if (peak) peak.hidden = !isPeakTime(state.minutes);
    const portrait = document.getElementById("tv2-portrait");
    if (portrait) renderAvatarPortrait(portrait, state.avatar);
  }

  function renderQuests() {
    const box = document.getElementById("tv2-quests");
    const list = document.getElementById("tv2-quest-list");
    const title = document.getElementById("tv2-quest-title");
    if (!box || !list) return;
    const done = state.quests.filter((q) => q.claimed || q.progress >= q.goal).length;
    title.textContent = box.classList.contains("is-collapsed") ? `📌 미션 (${done}/${state.quests.length})` : "📌 오늘의 미션";
    list.replaceChildren();
    for (const q of state.quests) {
      const row = document.createElement("div");
      row.className = "tv2-quest-item";
      const ready = !q.claimed && q.progress >= q.goal;
      row.innerHTML = `<strong>${q.claimed ? "✓ " : ""}${q.title}</strong>`;
      const meta = document.createElement("div");
      meta.className = "tv2-quest-meta";
      meta.innerHTML = `<span>${q.claimed ? "완료!" : `${q.progress}/${q.goal} · +${q.gold}G`}</span>`;
      if (ready) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "tv2-btn is-mint";
        btn.style.minHeight = "22px";
        btn.style.padding = "1px 6px";
        btn.textContent = "보상";
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          claimQuest(state, q.id);
          flushEvents();
          persistLocalSave(state);
          renderHud();
          renderQuests();
        });
        meta.append(btn);
      }
      row.append(meta);
      list.append(row);
    }
  }

  function openSheet(tabId) {
    if (activeTab === tabId) {
      closeSheet();
      return;
    }
    activeTab = tabId;
    document.querySelectorAll("[data-tab]").forEach((t) => {
      t.setAttribute("aria-selected", String(t.dataset.tab === tabId));
    });
    const sheet = document.getElementById("tv2-sheet");
    if (sheet) sheet.hidden = false;
    renderSheet();
  }

  function closeSheet() {
    activeTab = null;
    document.querySelectorAll("[data-tab]").forEach((t) => t.setAttribute("aria-selected", "false"));
    const sheet = document.getElementById("tv2-sheet");
    if (sheet) sheet.hidden = true;
  }

  function enterBuildMode(itemId) {
    buildItemId = itemId;
    closeSheet();
    canvas.classList.add("is-build");
    const bar = document.getElementById("tv2-buildbar");
    const def = FURNITURE_CATALOG.find((f) => f.id === itemId);
    if (bar && def) {
      bar.hidden = false;
      document.getElementById("tv2-build-label").textContent = `🏗️ ${def.name} (${def.cost}G) · 배치할 바닥 탭`;
    }
  }

  function exitBuildMode() {
    buildItemId = null;
    hoverTile = null;
    canvas.classList.remove("is-build");
    const bar = document.getElementById("tv2-buildbar");
    if (bar) bar.hidden = true;
  }

  function renderSheet() {
    const title = document.getElementById("tv2-sheet-title");
    const body = document.getElementById("tv2-sheet-body");
    if (!title || !body || !activeTab) return;
    body.replaceChildren();

    if (activeTab === "build") {
      title.textContent = "🏗️ 구역 확장 · 가구 배치 · PC 업그레이드";
      const zHead = document.createElement("h3");
      zHead.className = "tv2-section-title";
      zHead.textContent = "매장 구역 확장 (6석 → 31석 성장)";
      const zGrid = document.createElement("div");
      zGrid.className = "tv2-grid";
      for (const z of ZONES) {
        const unlocked = state.unlockedZones.includes(z.id);
        const tier = state.zonePcTier[z.id] || 1;
        const upgCost = tier === 1 ? Math.round(180 * z.mult) : Math.round(360 * z.mult);
        const card = document.createElement("div");
        card.className = "tv2-item-card";
        card.innerHTML = `<div class="tv2-item-head"><span>${z.name} (${z.seats.length}석)</span><span>${unlocked ? `PC Lv.${tier}` : z.cost + "G"}</span></div><p>${z.desc}</p>`;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "tv2-btn" + (unlocked ? " is-mint" : "");
        if (!unlocked) {
          btn.textContent = `구역 해금 (${z.cost} G)`;
          btn.disabled = state.gold < z.cost;
          btn.addEventListener("click", () => {
            if (unlockZone(state, z.id).ok) {
              flushEvents(); persistLocalSave(state); renderHud(); renderQuests(); renderSheet();
            }
          });
        } else if (tier < 3) {
          btn.textContent = `PC Lv.${tier + 1} 업그레이드 (${upgCost} G)`;
          btn.disabled = state.gold < upgCost;
          btn.addEventListener("click", () => {
            if (upgradeZonePcs(state, z.id).ok) {
              flushEvents(); persistLocalSave(state); renderHud(); renderQuests(); renderSheet();
            }
          });
        } else {
          btn.textContent = "최고급 골드 PC ★";
          btn.disabled = true;
        }
        card.append(btn);
        zGrid.append(card);
      }

      const fHead = document.createElement("h3");
      fHead.className = "tv2-section-title";
      fHead.textContent = `인테리어 가구 직접 배치 (인테리어 점수 ${computeDecorScore(state)}점)`;
      const fGrid = document.createElement("div");
      fGrid.className = "tv2-grid";
      for (const item of FURNITURE_CATALOG) {
        const card = document.createElement("div");
        card.className = "tv2-item-card";
        card.innerHTML = `<div class="tv2-item-head"><span>${item.name}</span><span>${item.cost}G</span></div><p>${item.desc} (+데코 ${item.decor})</p>`;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "tv2-btn is-pink";
        btn.textContent = "바닥에 배치하기";
        btn.disabled = state.gold < item.cost;
        btn.addEventListener("click", () => enterBuildMode(item.id));
        card.append(btn);
        fGrid.append(card);
      }
      body.append(zHead, zGrid, fHead, fGrid);
    } else if (activeTab === "menu") {
      title.textContent = "🍽️ 매점 오픈키친 레시피";
      const grid = document.createElement("div");
      grid.className = "tv2-grid";
      for (const rec of RECIPES) {
        const lv = state.recipes[rec.id] || 0;
        const cost = lv === 0 ? rec.unlockCost : 80 + lv * 55;
        const card = document.createElement("div");
        card.className = "tv2-item-card";
        card.innerHTML = `<div class="tv2-item-head"><span>${rec.name}</span><span>${lv ? `Lv.${lv}/5` : "미개발"}</span></div><p>${rec.desc} (판매가 ${rec.basePrice + Math.max(0, lv - 1) * 14}G)</p>`;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "tv2-btn" + (lv > 0 ? " is-pink" : "");
        btn.textContent = lv >= 5 ? "마스터 레시피 ★" : lv === 0 ? `레시피 해금 (${cost} G)` : `레시피 강화 (${cost} G)`;
        btn.disabled = lv >= 5 || state.gold < cost;
        btn.addEventListener("click", () => {
          if (unlockOrUpgradeRecipe(state, rec.id).ok) {
            flushEvents(); persistLocalSave(state); renderHud(); renderSheet();
          }
        });
        card.append(btn);
        grid.append(card);
      }
      body.append(grid);
    } else if (activeTab === "staff") {
      title.textContent = "🐾 동물 아르바이트 채용";
      const grid = document.createElement("div");
      grid.className = "tv2-grid";
      for (const st of STAFF_TYPES) {
        const lv = state.staffHired[st.id] || 0;
        const cost = st.baseCost + lv * st.stepCost;
        const card = document.createElement("div");
        card.className = "tv2-item-card";
        card.innerHTML = `<div class="tv2-item-head"><span>${st.name} (${st.role})</span><span>${lv ? `Lv.${lv}/${st.maxLv}` : "미고용"}</span></div><p>${st.desc} (일급 ${st.wage * Math.max(1, lv)}G)</p>`;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "tv2-btn is-lavender";
        btn.textContent = lv >= st.maxLv ? "최고 숙련도 ★" : lv === 0 ? `고용하기 (${cost} G)` : `숙련도 교육 (${cost} G)`;
        btn.disabled = lv >= st.maxLv || state.gold < cost;
        btn.addEventListener("click", () => {
          if (hireOrUpgradeStaff(state, st.id).ok) {
            flushEvents(); persistLocalSave(state); renderHud(); renderSheet();
          }
        });
        card.append(btn);
        grid.append(card);
      }
      body.append(grid);
    } else if (activeTab === "wardrobe") {
      title.textContent = "👕 사장님 캐릭터 옷장 (11종족 × 16의상)";
      const top = document.createElement("div");
      top.className = "tv2-wardrobe-top";
      const cvs = document.createElement("canvas");
      cvs.id = "tv2-wardrobe-preview";
      cvs.width = 72;
      cvs.height = 96;
      const meta = document.createElement("div");
      meta.style.display = "grid";
      meta.style.gap = "6px";
      const rotRow = document.createElement("div");
      rotRow.style.display = "flex";
      rotRow.style.gap = "6px";
      const dirLabels = { down: "정면", right: "옆모습", up: "뒷모습", left: "좌측" };
      for (const d of ["down", "right", "up", "left"]) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "tv2-mini-btn";
        b.textContent = dirLabels[d];
        b.setAttribute("aria-pressed", String(wardrobeDir === d));
        b.addEventListener("click", () => { wardrobeDir = d; renderSheet(); });
        rotRow.append(b);
      }
      const randBtn = document.createElement("button");
      randBtn.type = "button";
      randBtn.className = "tv2-btn is-pink";
      randBtn.textContent = "🎲 랜덤 스타일 적용";
      randBtn.addEventListener("click", () => {
        wardrobeCfg = {
          skin: Math.floor(Math.random() * AVATAR_WARDROBE.skins.length),
          hair: Math.floor(Math.random() * AVATAR_WARDROBE.hairs.length),
          hairColor: Math.floor(Math.random() * AVATAR_WARDROBE.hairColors.length),
          outfit: Math.floor(Math.random() * AVATAR_WARDROBE.outfits.length),
          headset: Math.floor(Math.random() * AVATAR_WARDROBE.headsets.length),
          accessory: Math.floor(Math.random() * AVATAR_WARDROBE.accessories.length),
        };
        state.avatar = encodeAvatarCode(wardrobeCfg);
        state.bossSkin = "custom";
        persistLocalSave(state); renderHud(); renderSheet();
      });
      const catBtn = document.createElement("button");
      catBtn.type = "button";
      catBtn.className = "tv2-btn" + (bossSkin(state) === "cat" ? " is-mint" : "");
      catBtn.textContent = bossSkin(state) === "cat" ? "🐱 고양이 사장님 사용 중" : "🐱 고양이 사장님으로 되돌리기";
      catBtn.addEventListener("click", () => {
        state.bossSkin = "cat";
        persistLocalSave(state); renderHud(); renderSheet();
      });
      meta.append(rotRow, randBtn, catBtn);
      top.append(cvs, meta);
      body.append(top);
      renderAvatarPreview(cvs, encodeAvatarCode(wardrobeCfg), "idle", 0, wardrobeDir);

      const parts = [
        ["종족", "skin", AVATAR_WARDROBE.skins],
        ["의상", "outfit", AVATAR_WARDROBE.outfits],
        ["모자", "headset", AVATAR_WARDROBE.headsets],
        ["소품", "accessory", AVATAR_WARDROBE.accessories],
      ];
      for (const [label, key, list] of parts) {
        const row = document.createElement("div");
        row.className = "tv2-stepper";
        const idx = wardrobeCfg[key] % list.length;
        const step = (delta) => {
          wardrobeCfg[key] = (wardrobeCfg[key] + delta + list.length) % list.length;
          state.avatar = encodeAvatarCode(wardrobeCfg);
          state.bossSkin = "custom";
          persistLocalSave(state); renderHud(); renderSheet();
        };
        const prev = document.createElement("button"); prev.type = "button"; prev.className = "tv2-mini-btn"; prev.textContent = "◀";
        const next = document.createElement("button"); next.type = "button"; next.className = "tv2-mini-btn"; next.textContent = "▶";
        prev.addEventListener("click", () => step(-1));
        next.addEventListener("click", () => step(1));
        row.innerHTML = `<strong>${label}</strong>`;
        const nameSpan = document.createElement("span");
        nameSpan.textContent = `${list[idx].name} (${idx + 1}/${list.length})`;
        row.append(prev, nameSpan, next);
        body.append(row);
      }
    } else if (activeTab === "stats") {
      title.textContent = "📊 경영 통계 · 계절 · 클라우드 랭킹";
      const grid = document.createElement("div");
      grid.className = "tv2-ledger-grid";
      const unlockedSeatsCount = ZONES.filter((z) => state.unlockedZones.includes(z.id)).reduce((a, z) => a + z.seats.length, 0);
      for (const [k, v] of [
        ["매장 평점 · 데코", `⭐ ${computeReputation(state).toFixed(1)} · ${computeDecorScore(state)}점`],
        ["보유 좌석 수", `${unlockedSeatsCount} / 31석`],
        ["누적 서빙 / 청소", `${state.stats.served}회 / ${state.stats.cleaned}회`],
        ["누적 총 매출", `${state.totalEarned.toLocaleString("ko-KR")} G`],
      ]) {
        const cell = document.createElement("div");
        cell.className = "tv2-ledger-cell";
        cell.innerHTML = `<small>${k}</small><strong>${v}</strong>`;
        grid.append(cell);
      }
      const actionRow = document.createElement("div");
      actionRow.style.display = "flex";
      actionRow.style.flexWrap = "wrap";
      actionRow.style.gap = "6px";
      const attBtn = document.createElement("button");
      attBtn.type = "button";
      attBtn.className = "tv2-btn is-mint";
      const claimedAtt = state.stats.attendanceDay >= state.day;
      attBtn.disabled = claimedAtt;
      attBtn.textContent = claimedAtt ? "출석 보상 수령 완료 ✓" : "🎁 일일 출석 보상 (+150G · ❤️+12)";
      attBtn.addEventListener("click", () => {
        state.stats.attendanceDay = state.day;
        state.gold += 150;
        state.hearts += 12;
        state.totalEarned += 150;
        playChime("level");
        persistLocalSave(state); renderHud(); renderSheet(); syncCloud("save");
      });
      const closeDayBtn = document.createElement("button");
      closeDayBtn.type = "button";
      closeDayBtn.className = "tv2-btn";
      closeDayBtn.textContent = "🌙 오늘 영업 정산";
      closeDayBtn.addEventListener("click", () => { closeSheet(); showLedgerModal(); });
      actionRow.append(attBtn, closeDayBtn);

      const sTitle = document.createElement("h3");
      sTitle.className = "tv2-section-title";
      sTitle.textContent = "계절 테마 변경";
      const sRow = document.createElement("div");
      sRow.style.display = "flex";
      sRow.style.gap = "6px";
      SEASONS.forEach((s, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "tv2-btn" + (state.seasonIndex === i ? " is-pink" : "");
        b.textContent = `${s.icon} ${s.name}`;
        b.addEventListener("click", () => {
          state.seasonIndex = i;
          persistLocalSave(state); renderHud(); renderSheet();
        });
        sRow.append(b);
      });

      const rTitle = document.createElement("h3");
      rTitle.className = "tv2-section-title";
      rTitle.textContent = "🏆 서버 PC방 매출 명예의 전당";
      const rBox = document.createElement("div");
      rBox.className = "tv2-item-card";
      rBox.innerHTML = cloudRankings.length
        ? cloudRankings.map((rk, i) => `<p>${i + 1}. <strong>${rk.shop_name}</strong> (${rk.owner_name}) · Lv.${rk.level} · ${Number(rk.total_earned).toLocaleString("ko-KR")}G</p>`).join("")
        : "<p>영업 정산 시 자동으로 서버 랭킹에 등록됩니다!</p>";

      body.append(grid, actionRow, sTitle, sRow, rTitle, rBox);
    } else if (activeTab === "settings") {
      title.textContent = "⚙️ 게임 설정 · 데이터 초기화";
      const sfxBtn = document.createElement("button");
      sfxBtn.type = "button";
      sfxBtn.className = "tv2-btn" + (sfxOn ? " is-mint" : "");
      sfxBtn.textContent = sfxOn ? "🔊 효과음 켜짐 (클릭해 끄기)" : "🔇 효과음 꺼짐 (클릭해 켜기)";
      sfxBtn.addEventListener("click", () => {
        sfxOn = !sfxOn;
        try { localStorage.setItem(SFX_KEY, sfxOn ? "1" : "0"); } catch {}
        renderSheet();
      });
      const restBtn = document.createElement("button");
      restBtn.type = "button";
      restBtn.className = "tv2-btn is-lavender";
      restBtn.textContent = "🕹️ 사장님 휴식 오락기 (미니게임 열기)";
      restBtn.addEventListener("click", () => {
        closeSheet();
        document.getElementById("pc-desktop")?.showModal?.();
      });
      const resetBtn = document.createElement("button");
      resetBtn.type = "button";
      resetBtn.className = "tv2-btn is-pink";
      resetBtn.textContent = "🗑️ 저장 데이터 초기화 (새 게임 시작)";
      resetBtn.addEventListener("click", async () => {
        localStorage.removeItem(SAVE_KEY);
        localStorage.removeItem(CLEAN_FLAG);
        await syncCloud("reset");
        location.reload();
      });
      const infoTitle = document.createElement("h3");
      infoTitle.className = "tv2-section-title";
      infoTitle.textContent = "정보";
      const credits = document.createElement("footer");
      credits.className = "tv2-credits";
      credits.innerHTML = [
        `<p>Pixel art effects: <a href="https://github.com/patch-gg/pixelfx" target="_blank" rel="noopener">pixelfx</a> by Patch (MIT)</p>`,
        `<p><a href="https://github.com/ddthing/neon-pcbang/blob/main/README.md#에셋-라이선스" target="_blank" rel="noopener license">전체 에셋 라이선스 보기</a></p>`,
      ].join("");
      body.append(sfxBtn, restBtn, resetBtn, infoTitle, credits);
    }
  }

  function showNpcDialogue(c) {
    activeNpc = c;
    const panel = document.getElementById("tv2-dialogue");
    if (!panel || !c) return;
    const f = state.friendships[c.townId] || { hearts: 1, talkedDay: 0, giftedDay: 0 };
    const season = SEASONS[state.seasonIndex % SEASONS.length];
    const cvs = document.getElementById("tv2-dlg-portrait");
    if (cvs) renderAvatarPortrait(cvs, c.avatar);
    document.getElementById("tv2-dlg-name").textContent = c.name;
    document.getElementById("tv2-dlg-role").textContent = c.role;
    document.getElementById("tv2-dlg-hearts").textContent = "♥".repeat(Math.min(5, f.hearts)) + "♡".repeat(Math.max(0, 5 - f.hearts));
    document.getElementById("tv2-dlg-text").textContent = c._reply || `${c.lines?.[0] || "안녕하세요!"} (${season.icon} ${season.name})`;
    const giftBtn = document.getElementById("tv2-dlg-gift");
    giftBtn.disabled = f.giftedDay >= state.day || state.gold < 25;
    giftBtn.textContent = f.giftedDay >= state.day ? "🎁 선물 완료 ✓" : "🎁 간식 선물 (25 G)";
    panel.hidden = false;
  }

  function showLedgerModal() {
    if (ledgerOpen) return;
    ledgerOpen = true;
    state.speed = 0;
    playChime("day");
    const sum = computeDaySummary(state);
    document.getElementById("tv2-ledger-sub").textContent = `${sum.season.icon} ${sum.season.name} ${sum.day}일차 영업을 마감했어요!`;
    const grid = document.getElementById("tv2-ledger-grid");
    grid.replaceChildren();
    for (const [k, v] of [
      ["🖥️ PC 좌석 요금", `+${sum.seats.toLocaleString("ko-KR")} G`],
      ["🍜 매점 주문 매출", `+${sum.orders.toLocaleString("ko-KR")} G`],
      ["🧹 청소 · 수리 보너스", `+${sum.repairClean.toLocaleString("ko-KR")} G`],
      ["🎯 미션 · 인테리어", `+${sum.bonus.toLocaleString("ko-KR")} G`],
      ["🐾 직원 일급 지출", `-${sum.staffWage.toLocaleString("ko-KR")} G`],
      ["📈 순수익 · 평점", `+${sum.net.toLocaleString("ko-KR")} G (⭐${sum.reputation})`],
    ]) {
      const d = document.createElement("div");
      d.className = "tv2-ledger-cell";
      d.innerHTML = `<small>${k}</small><strong>${v}</strong>`;
      grid.append(d);
    }
    document.getElementById("tv2-ledger").hidden = false;
  }

  // Camera & World Pointer Events (1-finger drag pan, 2-finger pinch zoom, crisp tap hit-testing)
  const pointers = new Map();
  let dragging = false;
  let pinchDist = 0;
  let dragStart = null;
  let camStart = null;

  canvas.addEventListener("pointerdown", (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const pts = [...pointers.values()];
      pinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      dragging = true;
    } else if (pointers.size === 1) {
      dragging = false;
      dragStart = { x: e.clientX, y: e.clientY };
      camStart = { x: renderer.camera.x, y: renderer.camera.y };
    }
  });

  canvas.addEventListener("pointermove", (e) => {
    if (buildItemId) {
      const { wx, wy } = renderer.screenToWorld(e.clientX, e.clientY);
      hoverTile = { tx: Math.floor(wx / TILE), ty: Math.floor(wy / TILE) };
    }
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const pts = [...pointers.values()];
      const nd = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (pinchDist > 0) {
        renderer.camera.fitAll = false;
        renderer.camera.zoom *= nd / pinchDist;
      }
      pinchDist = nd;
      dragging = true;
    } else if (pointers.size === 1 && dragStart && camStart) {
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      if (Math.hypot(dx, dy) > 8) {
        dragging = true;
        canvas.classList.add("is-dragging");
        renderer.camera.fitAll = false;
        renderer.camera.x = camStart.x - dx / renderer.camera.zoom;
        renderer.camera.y = camStart.y - dy / renderer.camera.zoom;
      }
    }
  });

  canvas.addEventListener("pointerup", (e) => {
    const wasDrag = dragging;
    pointers.delete(e.pointerId);
    if (pointers.size === 0) {
      dragging = false;
      canvas.classList.remove("is-dragging");
    }
    if (wasDrag || pointers.size > 0) return;

    // Clean Tap / Click Hit-Testing!
    const { wx, wy } = renderer.screenToWorld(e.clientX, e.clientY);
    if (buildItemId) {
      const tx = Math.floor(wx / TILE);
      const ty = Math.floor(wy / TILE);
      if (placeFurniture(state, buildItemId, tx, ty).ok) {
        flushEvents();
        persistLocalSave(state);
        renderHud();
        renderQuests();
      } else {
        spawnFloat(wx, wy, "배치 불가 또는 골드 부족!", "heart");
      }
      return;
    }

    const hit = renderer.hitTest(e.clientX, e.clientY);
    if (hit?.kind === "seat-task") {
      const act = resolveSeatAction(state, hit.seatId, { byStaff: false });
      if (act.ok) {
        renderer.queueBossPose("serve_clean");
        flushEvents(); persistLocalSave(state); renderHud(); renderQuests();
      }
      return;
    }
    if (hit?.kind === "unlock-zone") {
      const res = unlockZone(state, hit.zoneId);
      if (res.ok) {
        flushEvents(); persistLocalSave(state); renderHud(); renderQuests(); syncCloud("save");
      } else if (res.reason === "gold") {
        spawnFloat(wx, wy, "골드가 부족해요!", "heart");
      }
      return;
    }
    if (hit?.kind === "npc") {
      showNpcDialogue(hit.data);
      return;
    }
    // Tap walkable floor -> walk playable Boss character there!
    state.boss.targetX = Math.max(24, Math.min(WORLD_W - 24, wx));
    state.boss.targetY = Math.max(56, Math.min(WORLD_H - 24, wy));
  });

  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    renderer.camera.fitAll = false;
    renderer.camera.zoom *= e.deltaY < 0 ? 1.12 : 0.89;
  }, { passive: false });

  // Bind UI Buttons
  document.querySelectorAll("[data-tv2-speed]").forEach((b) => {
    b.addEventListener("click", () => {
      state.speed = Number(b.dataset.tv2Speed) || 0;
      renderHud();
    });
  });
  document.getElementById("tv2-zoom-btn")?.addEventListener("click", (e) => {
    const nextFit = !renderer.camera.fitAll;
    renderer.resetSmartCamera(nextFit);
    e.currentTarget.setAttribute("aria-pressed", String(nextFit));
    e.currentTarget.textContent = nextFit ? "🔍 확대" : "🔍 전체";
  });
  document.getElementById("tv2-settings-btn")?.addEventListener("click", () => openSheet("settings"));
  document.getElementById("tv2-quest-head")?.addEventListener("click", () => {
    document.getElementById("tv2-quests")?.classList.toggle("is-collapsed");
    renderQuests();
  });
  document.querySelectorAll("[data-tab]").forEach((t) => t.addEventListener("click", () => openSheet(t.dataset.tab)));
  document.getElementById("tv2-sheet-close")?.addEventListener("click", closeSheet);
  document.getElementById("tv2-build-done")?.addEventListener("click", exitBuildMode);

  document.getElementById("tv2-dlg-close")?.addEventListener("click", () => {
    activeNpc = null;
    document.getElementById("tv2-dialogue").hidden = true;
  });
  document.getElementById("tv2-dlg-talk")?.addEventListener("click", () => {
    if (!activeNpc) return;
    const res = talkToNpc(state, activeNpc.townId);
    renderer.queueBossPose("happy_chat");
    activeNpc._reply = res.firstToday
      ? `${activeNpc.name}와(과) 즐겁게 인사했어요! (♥${res.hearts}/5)`
      : `"오늘 매장 분위기 최고예요 사장님!" (♥${res.hearts}/5)`;
    flushEvents(); persistLocalSave(state); renderHud(); renderQuests(); showNpcDialogue(activeNpc);
  });
  document.getElementById("tv2-dlg-gift")?.addEventListener("click", () => {
    if (!activeNpc) return;
    const res = giftNpc(state, activeNpc.townId);
    if (res.ok) {
      renderer.queueBossPose("happy_chat");
      activeNpc._reply = `"헐 간식 선물 감사해요!! 너무 감동이에요 ✨" (♥${res.hearts}/5)`;
      flushEvents(); persistLocalSave(state); renderHud(); renderQuests(); showNpcDialogue(activeNpc);
    }
  });
  document.getElementById("tv2-ledger-next")?.addEventListener("click", () => {
    ledgerOpen = false;
    completeDay(state);
    document.getElementById("tv2-ledger").hidden = true;
    flushEvents(); persistLocalSave(state); renderHud(); renderQuests(); syncCloud("save");
  });

  // Grand Opening Onboarding Card
  const onb = document.getElementById("tv2-onboarding");
  if (needsOnboarding && onb) {
    let obCfg = normalizeAvatarCode(state.avatar, 0);
    const drawOb = () => {
      const c = document.getElementById("tv2-onboard-canvas");
      if (c) renderAvatarPreview(c, encodeAvatarCode(obCfg), "idle", 0, "down");
    };
    drawOb();
    document.addEventListener("cafe-avatar-sheet-ready", () => {
      drawOb();
      renderHud();
    });
    document.getElementById("tv2-ob-prev")?.addEventListener("click", () => {
      obCfg.skin = (obCfg.skin + AVATAR_WARDROBE.skins.length - 1) % AVATAR_WARDROBE.skins.length;
      drawOb();
    });
    document.getElementById("tv2-ob-next")?.addEventListener("click", () => {
      obCfg.skin = (obCfg.skin + 1) % AVATAR_WARDROBE.skins.length;
      drawOb();
    });
    document.getElementById("tv2-ob-rand")?.addEventListener("click", () => {
      obCfg = {
        skin: Math.floor(Math.random() * AVATAR_WARDROBE.skins.length),
        hair: Math.floor(Math.random() * AVATAR_WARDROBE.hairs.length),
        hairColor: Math.floor(Math.random() * AVATAR_WARDROBE.hairColors.length),
        outfit: Math.floor(Math.random() * AVATAR_WARDROBE.outfits.length),
        headset: Math.floor(Math.random() * AVATAR_WARDROBE.headsets.length),
        accessory: Math.floor(Math.random() * AVATAR_WARDROBE.accessories.length),
      };
      drawOb();
    });
    document.getElementById("tv2-ob-start")?.addEventListener("click", () => {
      const sName = document.getElementById("tv2-ob-shop")?.value?.trim() || "길모퉁이 PC방";
      const oName = document.getElementById("tv2-ob-owner")?.value?.trim() || "사장님";
      const obCode = encodeAvatarCode(obCfg);
      state = createCleanState({ shopName: sName, ownerName: oName, avatar: obCode, bossSkin: obCode === DEFAULT_AVATAR ? "cat" : "custom" });
      wardrobeCfg = normalizeAvatarCode(state.avatar, 0);
      onb.hidden = true;
      playChime("level");
      persistLocalSave(state);
      renderHud();
      renderQuests();
      syncCloud("save");
      spawnFloat(400, 320, `🎉 ${state.shopName} 그랜드 오픈!`, "level");
    });
    onb.hidden = false;
  }

  // Collapse quests by default on phones
  if (window.innerWidth <= 768) {
    document.getElementById("tv2-quests")?.classList.add("is-collapsed");
  }

  renderHud();
  renderQuests();
  fetch(`./api/tycoon?member=${encodeURIComponent(memberId)}`).then((r) => r.ok ? r.json() : null).then((data) => {
    if (Array.isArray(data?.rankings)) cloudRankings = data.rankings;
  }).catch(() => {});

  // Smooth 60fps Game & Canvas Loop
  let lastT = performance.now();
  let lastHudSync = 0;
  let lastSave = 0;
  function tick(now) {
    const dt = Math.min(0.1, (now - lastT) / 1000);
    lastT = now;
    if (onb?.hidden !== false && !ledgerOpen) {
      const { endOfDay } = stepSimulation(state, dt, Date.now());
      flushEvents();
      if (endOfDay) showLedgerModal();
    }
    renderer.render(state, { buildItemId, hoverTile, now });
    if (now - lastHudSync > 350) {
      lastHudSync = now;
      renderHud();
      renderQuests();
    }
    if (now - lastSave > 8000) {
      lastSave = now;
      persistLocalSave(state);
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  // Expose debug/inspection handle
  window.tycoonV2 = {
    getState: () => state,
    openTab: openSheet,
    openLedger: showLedgerModal,
    resetAll: () => { localStorage.removeItem(CLEAN_FLAG); localStorage.removeItem(SAVE_KEY); },
    ready: () => isSpeciesSheetReady(),
  };
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initTycoonV2, { once: true });
} else {
  initTycoonV2();
}
