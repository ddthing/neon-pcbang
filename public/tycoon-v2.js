// 길모퉁이 PC방 타이쿤 v2 — Interactive Controller, Free-Pan Camera, Bottom Sheets, Cloud Save & Reset
import { AVATAR_WARDROBE, renderAvatarPreview, renderAvatarPortrait, normalizeAvatarCode, encodeAvatarCode, isSpeciesSheetReady } from "./avatar-sprites.js";
import {
  WORLD_W, WORLD_H, TILE, KITCHEN_ANCHOR, ZONES, FURNITURE_CATALOG, RECIPES, STAFF_TYPES, SEASONS, COOK_QUALITY,
  pcUpgradeCost, recipeUpgradeCost, recipeSellPrice, getCookingSpec, evaluateCookingGauge, evaluateCookingSequence,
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
  renderer.resetSmartCamera();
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
  let cookSession = null;
  let cookSessionSeq = 0;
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
        tap: [[783.99, 0.04], [1046.5, 0.05]],
        miss: [[311.13, 0.07], [233.08, 0.11]],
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
    if (portrait) {
      if (bossSkin(state) !== "cat" || !renderer.drawBossPortrait(portrait)) {
        renderAvatarPortrait(portrait, state.avatar);
      }
    }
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
        const upgCost = pcUpgradeCost(z, tier);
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
      const modeLabels = { timing: "🔥 불조절", pour: "🧊 붓기", sequence: "🥞 3콤보" };
      for (const rec of RECIPES) {
        const lv = state.recipes[rec.id] || 0;
        const cost = recipeUpgradeCost(rec, lv);
        const card = document.createElement("div");
        card.className = "tv2-item-card";
        card.innerHTML = `<div class="tv2-item-head"><span>${rec.cookIcon || "🍽️"} ${rec.name}</span><span>${lv ? `Lv.${lv}/5` : "미개발"}</span></div><p>${rec.desc} (${modeLabels[rec.cookMode] || "조리"} · 판매가 ${recipeSellPrice(rec, lv)}G)</p>`;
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
      attBtn.textContent = claimedAtt ? "출석 보상 수령 완료 ✓" : "🎁 일일 출석 보상 (+80G · ❤️+6)";
      attBtn.addEventListener("click", () => {
        state.stats.attendanceDay = state.day;
        state.gold += 80;
        state.hearts += 6;
        state.totalEarned += 80;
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
        `<p>폰트: 뚝딱감자체 (귀댕이) · 이 페이지에는 마비노기가 제공한 마비옛체 서체가 적용되어 있습니다 (㈜넥슨코리아)</p>`,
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
    const netSign = sum.net >= 0 ? "+" : "";
    for (const [k, v, cls] of [
      ["🖥️ PC 좌석 요금", `+${sum.seats.toLocaleString("ko-KR")} G`],
      ["🍜 매점 주문 매출", `+${sum.orders.toLocaleString("ko-KR")} G`],
      ["🧹 청소 · 수리 보너스", `+${sum.repairClean.toLocaleString("ko-KR")} G`],
      ["🎯 미션 · 인테리어", `+${sum.bonus.toLocaleString("ko-KR")} G`],
      ["🐾 직원 일급 지출", `-${sum.staffWage.toLocaleString("ko-KR")} G`],
      ["⚡ 전기·임대 유지비", `-${sum.upkeep.toLocaleString("ko-KR")} G`],
      ["📈 오늘 순수익 · 평점", `${netSign}${sum.net.toLocaleString("ko-KR")} G (⭐${sum.reputation})`, " is-total"],
    ]) {
      const d = document.createElement("div");
      d.className = "tv2-ledger-cell" + (cls || "");
      d.innerHTML = `<small>${k}</small><strong>${v}</strong>`;
      grid.append(d);
    }
    document.getElementById("tv2-ledger").hidden = false;
  }

  function closeCookingMinigame() {
    cookSession = null;
    const wrap = document.getElementById("tv2-cook");
    if (wrap) wrap.hidden = true;
  }

  function finishCookingMinigame(quality, customNote = null) {
    if (!cookSession || cookSession.done) return;
    const sess = cookSession;
    sess.done = true;
    const sid = sess.id;
    const resEl = document.getElementById("tv2-cook-result");
    const ss = state.seatStates[sess.seatId];

    if (!ss || ss.need !== "order") {
      if (resEl) {
        resEl.hidden = false;
        resEl.className = "tv2-cook-result is-good";
        resEl.textContent = "🐾 알바냥이 먼저 서빙했어요!";
      }
      setTimeout(() => { if (cookSession?.id === sid) closeCookingMinigame(); }, 420);
      return;
    }

    const act = resolveSeatAction(state, sess.seatId, { byStaff: false, cookQuality: quality });
    if (act.ok) {
      renderer.queueBossPose("serve_clean");
      flushEvents();
      persistLocalSave(state);
      renderHud();
      renderQuests();
    }
    if (quality === "miss") playChime("miss");
    const qDef = COOK_QUALITY[quality] || COOK_QUALITY.good;
    if (resEl) {
      resEl.hidden = false;
      resEl.className = `tv2-cook-result is-${qDef.id}`;
      const suffix = act.ok ? ` +${act.gold}G` : "";
      resEl.textContent = `${customNote || qDef.label}${suffix}`;
    }
    setTimeout(() => { if (cookSession?.id === sid) closeCookingMinigame(); }, 480);
  }

  function startCookingMinigame(seatId) {
    const ss = state.seatStates[seatId];
    if (!ss || ss.need !== "order") return false;
    const wrap = document.getElementById("tv2-cook");
    const stage = document.getElementById("tv2-cook-stage");
    const resEl = document.getElementById("tv2-cook-result");
    if (!wrap || !stage) {
      const act = resolveSeatAction(state, seatId, { byStaff: false, cookQuality: "good" });
      if (act.ok) {
        renderer.queueBossPose("serve_clean");
        flushEvents(); persistLocalSave(state); renderHud(); renderQuests();
      }
      return act.ok;
    }

    closeSheet();
    const spec = getCookingSpec(ss.recipeId);
    const modeTagMap = { timing: "🔥 불조절", pour: "🧊 붓기", sequence: "🥞 3콤보" };
    document.getElementById("tv2-cook-icon").textContent = spec.cookIcon || "🍜";
    document.getElementById("tv2-cook-name").textContent = spec.name;
    document.getElementById("tv2-cook-mode").textContent = modeTagMap[spec.cookMode] || "🍳 조리";
    document.getElementById("tv2-cook-hint").textContent = spec.cookHint;
    const vipEl = document.getElementById("tv2-cook-vip");
    if (vipEl) vipEl.hidden = !ss.vip;
    if (resEl) { resEl.hidden = true; resEl.textContent = ""; }

    // Walk boss to open kitchen stove while cooking
    state.boss.targetX = KITCHEN_ANCHOR.x;
    state.boss.targetY = KITCHEN_ANCHOR.y;
    playChime("tap");

    stage.replaceChildren();
    const id = ++cookSessionSeq;

    if (spec.cookMode === "timing") {
      const [gMin, gMax] = spec.goodRange;
      const [pMin, pMax] = spec.perfectRange;
      const track = document.createElement("div");
      track.className = "tv2-cook-track";
      const zGood = document.createElement("div");
      zGood.className = "tv2-cook-zone-good";
      zGood.style.left = `${gMin}%`;
      zGood.style.width = `${gMax - gMin}%`;
      const zPerf = document.createElement("div");
      zPerf.className = "tv2-cook-zone-perfect";
      zPerf.style.left = `${pMin}%`;
      zPerf.style.width = `${pMax - pMin}%`;
      const needle = document.createElement("div");
      needle.className = "tv2-cook-needle";
      needle.style.left = "6%";
      track.append(zGood, zPerf, needle);

      const scale = document.createElement("div");
      scale.className = "tv2-cook-scale-row";
      scale.innerHTML = "<span>약불</span><span>★ 황금 타이밍 ★</span><span>강불</span>";

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tv2-btn is-mint tv2-cook-action-btn";
      btn.textContent = "🔥 지금 멈추기! (Space)";
      const triggerStop = (e) => {
        e?.preventDefault?.();
        if (!cookSession || cookSession.id !== id || cookSession.done) return;
        const q = evaluateCookingGauge(cookSession.pos, spec);
        finishCookingMinigame(q);
      };
      btn.addEventListener("pointerdown", triggerStop);
      stage.append(track, scale, btn);

      cookSession = {
        id, seatId, spec, mode: "timing", done: false,
        pos: 6, dir: 1, needle, triggerStop,
      };
    } else if (spec.cookMode === "pour") {
      const [gMin, gMax] = spec.goodRange;
      const [pMin, pMax] = spec.perfectRange;
      const cupRow = document.createElement("div");
      cupRow.className = "tv2-cook-pour-wrap";

      const cup = document.createElement("div");
      cup.className = "tv2-cook-cup";
      const zGood = document.createElement("div");
      zGood.className = "tv2-cook-cup-good";
      zGood.style.bottom = `${gMin}%`;
      zGood.style.height = `${gMax - gMin}%`;
      const zPerf = document.createElement("div");
      zPerf.className = "tv2-cook-cup-perfect";
      zPerf.style.bottom = `${pMin}%`;
      zPerf.style.height = `${pMax - pMin}%`;
      const liquid = document.createElement("div");
      liquid.className = "tv2-cook-liquid";
      if (spec.id === "eolbaksa") liquid.style.background = "linear-gradient(180deg, #f8e185 0%, #e7b848 100%)";
      else if (spec.id === "ashatchu") liquid.style.background = "linear-gradient(180deg, #b88462 0%, #734c3a 100%)";
      cup.append(liquid, zGood, zPerf);

      const meta = document.createElement("div");
      meta.className = "tv2-cook-pour-meta";
      const pctRow = document.createElement("div");
      pctRow.className = "tv2-cook-pour-pct";
      const pctLabel = document.createElement("strong");
      pctLabel.textContent = "0%";
      pctRow.innerHTML = `<span>목표: ${pMin}~${pMax}%</span>`;
      pctRow.append(pctLabel);

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tv2-btn is-pink tv2-cook-action-btn";
      btn.textContent = "🧊 꾹 눌러서 붓기 (Space)";

      const startPour = (e) => {
        e?.preventDefault?.();
        if (!cookSession || cookSession.id !== id || cookSession.done) return;
        cookSession.holding = true;
        cookSession.started = true;
        btn.classList.add("is-holding");
        btn.textContent = "🫧 붓는 중... 눈금에 떼기!";
      };
      const releasePour = () => {
        if (!cookSession || cookSession.id !== id || cookSession.done || !cookSession.holding) return;
        cookSession.holding = false;
        btn.classList.remove("is-holding");
        const q = evaluateCookingGauge(cookSession.fill, spec);
        finishCookingMinigame(q);
      };
      btn.addEventListener("pointerdown", startPour);
      meta.append(pctRow, btn);
      cupRow.append(cup, meta);
      stage.append(cupRow);

      cookSession = {
        id, seatId, spec, mode: "pour", done: false,
        fill: 0, holding: false, started: false, liquid, pctLabel, startPour, releasePour,
      };
    } else {
      const steps = spec.cookSteps || [["🥣", "반죽"], ["🍮", "속재료"], ["🔥", "완성"]];
      const timeLimit = spec.cookTimeLimit || 3.4;

      const timerWrap = document.createElement("div");
      timerWrap.className = "tv2-cook-timer-bar";
      const timerFill = document.createElement("i");
      timerWrap.append(timerFill);

      const stepRow = document.createElement("div");
      stepRow.className = "tv2-cook-steps";
      const stepChips = steps.map(([ico, lbl], idx) => {
        const chip = document.createElement("div");
        chip.className = "tv2-cook-step-chip" + (idx === 0 ? " is-current" : "");
        chip.textContent = `${idx + 1}. ${ico} ${lbl}`;
        stepRow.append(chip);
        return chip;
      });

      const orderIdx = [0, 1, 2];
      for (let i = orderIdx.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [orderIdx[i], orderIdx[j]] = [orderIdx[j], orderIdx[i]];
      }
      if (orderIdx[0] === 0 && orderIdx[1] === 1 && orderIdx[2] === 2) {
        [orderIdx[0], orderIdx[2]] = [orderIdx[2], orderIdx[0]];
      }

      const pad = document.createElement("div");
      pad.className = "tv2-cook-pad";
      const padBtns = [];
      const tapSlot = (slotIdx) => {
        if (!cookSession || cookSession.id !== id || cookSession.done) return;
        const pickedStep = orderIdx[slotIdx];
        if (pickedStep === cookSession.stepIndex) {
          playChime("tap");
          stepChips[cookSession.stepIndex].classList.remove("is-current");
          stepChips[cookSession.stepIndex].classList.add("is-done");
          stepChips[cookSession.stepIndex].textContent = `✓ ${steps[cookSession.stepIndex][0]} ${steps[cookSession.stepIndex][1]}`;
          cookSession.stepIndex += 1;
          if (cookSession.stepIndex >= steps.length) {
            const q = evaluateCookingSequence({
              completed: true,
              mistakes: cookSession.mistakes,
              remainingSec: cookSession.remaining,
              timeLimit,
            });
            finishCookingMinigame(q);
          } else {
            stepChips[cookSession.stepIndex].classList.add("is-current");
          }
        } else {
          playChime("miss");
          cookSession.mistakes += 1;
          const b = padBtns[slotIdx];
          if (b) {
            b.classList.remove("is-wrong");
            void b.offsetWidth;
            b.classList.add("is-wrong");
          }
          if (cookSession.mistakes >= 2) {
            finishCookingMinigame("miss", "💨 재료 순서 실수!");
          }
        }
      };

      orderIdx.forEach((stepIdx, slotIdx) => {
        const [ico, lbl] = steps[stepIdx];
        const b = document.createElement("button");
        b.type = "button";
        b.className = "tv2-cook-pad-btn";
        b.innerHTML = `<span>${ico}</span><strong>${lbl}</strong><small>키 ${slotIdx + 1}</small>`;
        b.addEventListener("pointerdown", (e) => { e.preventDefault(); tapSlot(slotIdx); });
        padBtns.push(b);
        pad.append(b);
      });

      stage.append(timerWrap, stepRow, pad);
      cookSession = {
        id, seatId, spec, mode: "sequence", done: false,
        stepIndex: 0, mistakes: 0, remaining: timeLimit, timeLimit, timerFill, tapSlot,
      };
    }

    wrap.hidden = false;
    return true;
  }

  function stepCookingMinigame(dt) {
    if (!cookSession || cookSession.done) return;
    const ss = state.seatStates[cookSession.seatId];
    if (!ss || ss.need !== "order") {
      finishCookingMinigame("good");
      return;
    }
    if (cookSession.mode === "timing") {
      cookSession.pos += cookSession.dir * (cookSession.spec.cookSpeed || 1.1) * 100 * dt;
      if (cookSession.pos >= 96) { cookSession.pos = 96; cookSession.dir = -1; }
      else if (cookSession.pos <= 4) { cookSession.pos = 4; cookSession.dir = 1; }
      cookSession.needle.style.left = `${cookSession.pos.toFixed(1)}%`;
    } else if (cookSession.mode === "pour") {
      if (cookSession.holding) {
        cookSession.fill = Math.min(100, cookSession.fill + (cookSession.spec.cookSpeed || 0.65) * 100 * dt);
        cookSession.liquid.style.height = `${cookSession.fill.toFixed(1)}%`;
        cookSession.pctLabel.textContent = `${Math.round(cookSession.fill)}%`;
        if (cookSession.fill >= 99) {
          cookSession.holding = false;
          finishCookingMinigame("miss", "💧 컵이 넘쳤어요!");
        }
      }
    } else if (cookSession.mode === "sequence") {
      cookSession.remaining = Math.max(0, cookSession.remaining - dt);
      const ratio = Math.max(0, Math.min(100, (cookSession.remaining / cookSession.timeLimit) * 100));
      cookSession.timerFill.style.width = `${ratio.toFixed(1)}%`;
      if (ratio < 30) cookSession.timerFill.style.background = "#e26f6c";
      if (cookSession.remaining <= 0) {
        finishCookingMinigame("miss", "⏰ 시간 초과!");
      }
    }
  }

  window.addEventListener("pointerup", () => {
    if (cookSession?.mode === "pour" && cookSession.holding && !cookSession.done) {
      cookSession.releasePour();
    }
  });
  window.addEventListener("pointercancel", () => {
    if (cookSession?.mode === "pour" && cookSession.holding && !cookSession.done) {
      cookSession.releasePour();
    }
  });
  window.addEventListener("keydown", (e) => {
    if (!cookSession || cookSession.done) return;
    if (e.key === "Escape") { e.preventDefault(); closeCookingMinigame(); return; }
    if (cookSession.mode === "timing" && (e.code === "Space" || e.key === "Enter")) {
      e.preventDefault();
      cookSession.triggerStop();
    } else if (cookSession.mode === "pour" && e.code === "Space" && !e.repeat) {
      e.preventDefault();
      cookSession.startPour();
    } else if (cookSession.mode === "sequence" && (e.key === "1" || e.key === "2" || e.key === "3")) {
      e.preventDefault();
      cookSession.tapSlot(Number(e.key) - 1);
    }
  });
  window.addEventListener("keyup", (e) => {
    if (!cookSession || cookSession.done) return;
    if (cookSession.mode === "pour" && e.code === "Space" && cookSession.holding) {
      e.preventDefault();
      cookSession.releasePour();
    }
  });
  document.getElementById("tv2-cook-close")?.addEventListener("click", closeCookingMinigame);

  // Fixed Full-Fit Camera Pointer Events (crisp tap/click hit-testing, no pan/zoom drift)
  let tapStart = null;

  canvas.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary) return;
    tapStart = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });

  canvas.addEventListener("pointermove", (e) => {
    if (buildItemId) {
      const { wx, wy } = renderer.screenToWorld(e.clientX, e.clientY);
      hoverTile = { tx: Math.floor(wx / TILE), ty: Math.floor(wy / TILE) };
    }
  });

  canvas.addEventListener("pointercancel", (e) => {
    if (tapStart?.id === e.pointerId) tapStart = null;
  });

  canvas.addEventListener("pointerup", (e) => {
    if (tapStart && tapStart.id === e.pointerId) {
      const moved = Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y);
      tapStart = null;
      if (moved > 14) return;
    }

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
      const ss = state.seatStates[hit.seatId];
      if (ss?.need === "order") {
        startCookingMinigame(hit.seatId);
        return;
      }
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

  // Bind UI Buttons
  document.querySelectorAll("[data-tv2-speed]").forEach((b) => {
    b.addEventListener("click", () => {
      state.speed = Number(b.dataset.tv2Speed) || 0;
      renderHud();
    });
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

  // Keep quest board collapsed into a compact pill by default so all 6 zones stay unobstructed
  document.getElementById("tv2-quests")?.classList.add("is-collapsed");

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
      if (cookSession) stepCookingMinigame(dt);
      const simDt = cookSession ? dt * 0.25 : dt;
      const { endOfDay } = stepSimulation(state, simDt, Date.now());
      flushEvents();
      if (endOfDay) {
        if (cookSession) closeCookingMinigame();
        showLedgerModal();
      }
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
    openCook: startCookingMinigame,
    resetAll: () => { localStorage.removeItem(CLEAN_FLAG); localStorage.removeItem(SAVE_KEY); },
    ready: () => isSpeciesSheetReady(),
  };
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initTycoonV2, { once: true });
} else {
  initTycoonV2();
}
