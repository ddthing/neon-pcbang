// Dual Tycoon Suite:
// 1. initBungeoppang() - 길모퉁이 붕어빵 포차 (6-mold cast-iron pastry tycoon)
// 2. initSnackTycoon() - 알바냥의 매점 러시 (Korean PC Bang open-kitchen recipe tycoon)
import { mountLeaderboardBox, submitArcadeScore } from "./arcade-leaderboard.js";
import { showCafeGameResult } from "./cafe-game-result.js";
import { iconSVG } from "./ui-icons.mjs";

// 음식 그림 = 본게임 매점과 같은 로우폴리 아이콘(ui-icons.mjs). 옛 16px 픽셀 PNG 그림은 2026-12-10에 뺐다.
const FOOD_ICON = {
  bungeoppang: "food_bungeoppang",
  jjagyechi: "food_jjagyechi", eolbaksa: "food_eolbaksa", ashatchu: "food_ashatchu",
  rabokki: "mg_cheese_tteok", cheeseskewer: "mg_cheese_skewer",
  batter: "mix", pat: "mg_redbean", cream: "pudding", pizza: "mg_cheese", flip: "mg_flip",
  jjajang: "mg_jjajang", tteok: "mg_tteok", skewer: "mg_skewer", cheese: "mg_cheese", egg: "pan",
  ice: "ice", bacchus: "food_energy_drink", cider: "mg_cider", peachtea: "mg_peachtea", shot: "coffee",
};
export function foodIconId(id) {
  return FOOD_ICON[id] || null;
}
function foodIcon(id) {
  const icon = document.createElement("span");
  icon.className = "game-food-icon";
  icon.setAttribute("aria-hidden", "true");
  const iconId = foodIconId(id);
  if (iconId) icon.innerHTML = iconSVG(iconId, 1);
  return icon;
}

// ============================================================================
// 1. BUNGEOPPANG TYCOON (길모퉁이 붕어빵 포차)
// ============================================================================
export function initBungeoppang() {
  const dialog = document.getElementById("bungeoppang");
  const moldsRoot = document.getElementById("bungeo-molds");
  const orderEl = document.getElementById("bungeo-order");
  const scoreEl = document.getElementById("bungeo-score");
  const timeEl = document.getElementById("bungeo-time");
  const comboEl = document.getElementById("bungeo-combo");
  const bagEl = document.getElementById("bungeo-bag");
  const statusEl = document.getElementById("bungeo-status");
  const startBtn = document.getElementById("bungeo-start");
  const serveBtn = document.getElementById("bungeo-serve");
  const trashBtn = document.getElementById("bungeo-trash");

  mountLeaderboardBox(dialog, "bungeoppang", () => "standard", (s, m) => `${s.toLocaleString()}점${m ? ` (${m})` : ""}`);

  const FILLINGS = {
    pat: { name: "통팥", color: "#6e2c2b", badge: "통팥" },
    cream: { name: "슈크림", color: "#f7d469", badge: "슈크림" },
    pizza: { name: "피자치즈", color: "#e85d3f", badge: "피자" },
  };

  /** 앙금 아이콘 + 글자 한 덩어리 (봉투·주문서) */
  function fillChip(k, text) {
    const chip = document.createElement("span");
    chip.className = "bungeo-chip";
    chip.append(foodIcon(k), text);
    return chip;
  }
  // 서빙 버튼도 다른 도구처럼 그린 아이콘 (봉투) — 12-11 뮤즈 재검수: 글자만 있던 것
  if (!serveBtn.querySelector(".game-food-icon")) {
    const bagIcon = document.createElement("span");
    bagIcon.className = "game-food-icon";
    bagIcon.setAttribute("aria-hidden", "true");
    bagIcon.innerHTML = iconSVG("acc_bag", 1);
    serveBtn.prepend(bagIcon, " ");
  }
  dialog.querySelectorAll("[data-bungeo-tool]").forEach((btn) => {
    if (!btn.querySelector(".game-food-icon")) btn.prepend(foodIcon(btn.dataset.bungeoTool));
  });

  let tool = "batter"; // batter | pat | cream | pizza | flip
  let molds = [];
  let bag = { pat: 0, cream: 0, pizza: 0 };
  let customer = null;
  let score = 0, combo = 0, servedCount = 0, remaining = 75;
  let running = false, paused = false, timer = 0;

  function resetMolds() {
    molds = Array.from({ length: 6 }, (_, idx) => ({
      idx,
      stage: "empty", // empty | batter | filled | flipped | golden | burnt
      filling: null,
      heat: 0,
    }));
  }

  function nextCustomer() {
    const types = ["pat", "cream", "pizza"];
    const req = { pat: 0, cream: 0, pizza: 0 };
    const total = 2 + Math.floor(Math.random() * 3); // 2~4 fishes
    for (let i = 0; i < total; i++) {
      req[types[Math.floor(Math.random() * types.length)]]++;
    }
    const guests = ["A03석 밤샘러", "2인석 커플 손님", "테라스 단골", "5인룸 정글러", "고양이 알바 친구"];
    customer = {
      who: guests[Math.floor(Math.random() * guests.length)],
      req,
    };
    renderUi();
  }

  function selectTool(nextTool) {
    tool = nextTool;
    dialog.querySelectorAll("[data-bungeo-tool]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.bungeoTool === tool));
    });
  }

  function clickMold(m) {
    if (!running) {
      statusEl.textContent = "먼저 [장사 시작]을 눌러 불판부터 달궈 주세요.";
      return;
    }
    if (m.stage === "burnt") {
      m.stage = "empty"; m.filling = null; m.heat = 0;
      window.cafeAudioPlay?.("thud");
      statusEl.textContent = "탄 붕어빵은 버렸어요. 불 조절 조심해요.";
      renderMolds();
      return;
    }
    if (m.stage === "golden") {
      bag[m.filling]++;
      m.stage = "empty"; m.filling = null; m.heat = 0;
      window.cafeAudioPlay?.("pop");
      statusEl.textContent = "바삭한 황금 붕어빵을 봉투에 담았어요!";
      renderUi();
      return;
    }
    if (tool === "batter" && m.stage === "empty") {
      m.stage = "batter"; m.heat = 0;
      window.cafeAudioPlay?.("tick");
      statusEl.textContent = "반죽을 부었어요. 이제 통팥, 슈크림, 피자 중에 골라 넣어 주세요.";
    } else if ((tool === "pat" || tool === "cream" || tool === "pizza") && m.stage === "batter") {
      m.stage = "filled"; m.filling = tool; m.heat = 0;
      window.cafeAudioPlay?.("tick");
      statusEl.textContent = `${FILLINGS[tool].name} 소를 넣었어요. 아랫면이 익으면 [뒤집기].`;
    } else if (tool === "flip" && m.stage === "filled") {
      if (m.heat < 2.2) {
        statusEl.textContent = "아직 반죽이 덜 굳었어요. 조금만 더 익혀서 뒤집어요.";
        return;
      }
      m.stage = "flipped"; m.heat = 0;
      window.cafeAudioPlay?.("pop");
      statusEl.textContent = "착, 예쁘게 뒤집었어요. 노릇해지면 눌러서 꺼내요.";
    } else {
      // Smart one-click assist: if clicking filled ready-to-flip mold, flip it automatically!
      if (m.stage === "filled" && m.heat >= 2.2) {
        m.stage = "flipped"; m.heat = 0;
        window.cafeAudioPlay?.("pop");
        statusEl.textContent = "착, 잘 뒤집었어요. 황금빛이 돌면 꺼내요.";
      }
    }
    renderMolds();
  }

  const moldSlots = Array.from({ length: 6 }, (_, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "bungeo-mold";
    const fish = document.createElement("span");
    fish.className = "bungeo-fish";
    const label = document.createElement("small");
    btn.append(fish, label);
    btn.addEventListener("click", () => clickMold(molds[idx]));
    return { btn, fish, label };
  });
  moldsRoot.replaceChildren(...moldSlots.map((s) => s.btn));

  function renderMolds() {
    for (let i = 0; i < molds.length; i++) {
      const m = molds[i];
      const slot = moldSlots[i];
      const fillBadge = m.filling ? FILLINGS[m.filling].badge : "";
      const stageLabel = {
        empty: "빈 철판 (반죽 붓기)",
        batter: "반죽됨 (앙금 넣기)",
        filled: m.heat >= 2.2 ? `지금 뒤집기! (${fillBadge})` : `익는 중… (${fillBadge})`,
        flipped: "노릇하게 굽는 중…",
        golden: `황금 완성! 담기 (${fillBadge})`,
        burnt: "탔어요 (눌러서 버리기)",
      }[m.stage];
      if (slot.btn.dataset.stage !== m.stage) slot.btn.dataset.stage = m.stage;
      const fillVal = m.filling || "";
      if (slot.fish.dataset.fill !== fillVal) slot.fish.dataset.fill = fillVal;
      if (slot.label.textContent !== stageLabel) slot.label.textContent = stageLabel;
    }
  }

  function renderUi() {
    scoreEl.textContent = score.toLocaleString();
    // 0.5초씩 줄어드므로 올림해서 보여 준다 (「63.5초」 표시 방지)
    timeEl.textContent = Math.ceil(remaining) + "초";
    comboEl.textContent = combo + "콤보";
    const bagText = Object.keys(FILLINGS).map((k) => `${k}:${bag[k]}`).join("|");
    if (bagEl.dataset.v !== bagText) {
      bagEl.dataset.v = bagText;
      const items = Object.keys(FILLINGS).flatMap((k, i) => [...(i ? [" · "] : []), fillChip(k, `${FILLINGS[k].badge} ${bag[k]}`)]);
      bagEl.replaceChildren("봉투: ", ...items);
    }
    if (customer) {
      const who = document.createElement("strong");
      who.append(foodIcon("bungeoppang"), " ", customer.who);
      const order = document.createElement("span");
      const parts = Object.entries(customer.req).filter(([, n]) => n > 0);
      order.append("주문: ", ...parts.flatMap(([k, n], i) => [...(i ? [" + "] : []), fillChip(k, `${FILLINGS[k].badge} ×${n}`)]));
      orderEl.replaceChildren(who, order);
      const exact = Object.keys(FILLINGS).every((k) => bag[k] >= customer.req[k]);
      serveBtn.disabled = !running || !exact;
    } else {
      orderEl.innerHTML = `<strong>손님 대기 중</strong><span>장사를 시작하면 손님이 와요.</span>`;
      serveBtn.disabled = true;
    }
    renderMolds();
  }

  serveBtn.addEventListener("click", () => {
    if (!running || !customer) return;
    for (const k of Object.keys(FILLINGS)) {
      if (bag[k] < customer.req[k]) return;
    }
    let count = 0;
    for (const k of Object.keys(FILLINGS)) {
      bag[k] -= customer.req[k];
      count += customer.req[k];
    }
    combo++;
    servedCount++;
    const pts = count * 120 + combo * 40;
    score += pts;
    window.cafeAudioPlay?.("chime");
    statusEl.textContent = `"${customer.who}님 감사합니다!" +${pts}점 · ${combo}콤보`;
    nextCustomer();
  });

  trashBtn.addEventListener("click", () => {
    bag = { pat: 0, cream: 0, pizza: 0 };
    combo = 0;
    renderUi();
  });

  dialog.querySelectorAll("[data-bungeo-tool]").forEach((btn) => {
    btn.addEventListener("click", () => selectTool(btn.dataset.bungeoTool));
  });

  function stopGame(finished = false, pauseOnly = false) {
    running = false;
    clearInterval(timer);
    if (pauseOnly) {
      paused = true;
      startBtn.textContent = "이어서 장사";
      statusEl.textContent = "잠깐 불을 줄여 뒀어요. [이어서 장사]를 누르면 다시 구워요.";
      renderUi();
      return;
    }
    paused = false;
    startBtn.textContent = "다시 장사 시작";
    if (finished) {
      const reward = window.cafeRewardGameEnd?.("bungeoppang", score, { label: "붕어빵 포차 알바" });
      const gText = reward ? ` · +${reward.awarded} G` : "";
      statusEl.textContent = `영업 끝! 손님 ${servedCount}명, ${score.toLocaleString()}점이에요.${gText}`;
      const record = submitArcadeScore("bungeoppang", score, { metric: `${servedCount}봉투 완판` });
      showCafeGameResult(dialog, { title: "포차 영업 종료", metric: `${score.toLocaleString()}점 · ${servedCount}명 서빙`, record: score > 0 ? record : null, action: startBtn });
    }
    renderUi();
  }

  function startLoop() {
    clearInterval(timer);
    timer = setInterval(() => {
      if (!running || document.hidden) return;
      remaining -= 0.5;
      for (const m of molds) {
        if (m.stage === "filled") {
          m.heat += 0.5;
          if (m.heat >= 9.0) { m.stage = "burnt"; combo = 0; }
        } else if (m.stage === "flipped") {
          m.heat += 0.5;
          if (m.heat >= 3.0) { m.stage = "golden"; m.heat = 0; }
        } else if (m.stage === "golden") {
          m.heat += 0.5;
          if (m.heat >= 6.5) { m.stage = "burnt"; combo = 0; }
        }
      }
      if (remaining <= 0) {
        remaining = 0;
        stopGame(true);
      } else {
        timeEl.textContent = Math.ceil(remaining) + "초";
        renderMolds();
      }
    }, 500);
  }

  startBtn.addEventListener("click", () => {
    if (paused && remaining > 0) {
      paused = false;
      running = true;
      startBtn.textContent = "영업 중 (재시작)";
      window.cafeWorld?.setActivity("game:bungeoppang");
      statusEl.textContent = "다시 영업 중이에요. 황금빛일 때 꺼내서 내 주세요.";
      renderUi();
      startLoop();
      return;
    }
    resetMolds();
    bag = { pat: 0, cream: 0, pizza: 0 };
    score = 0; combo = 0; servedCount = 0; remaining = 75;
    running = true;
    paused = false;
    startBtn.textContent = "영업 중 (재시작)";
    selectTool("batter");
    window.cafeWorld?.setActivity("game:bungeoppang");
    nextCustomer();
    statusEl.textContent = "1. 반죽 붓기 → 2. 앙금 넣기 → 3. 뒤집기 → 4. 황금빛일 때 꺼내 서빙";
    startLoop();
  });

  dialog.addEventListener("close", () => {
    if (running && remaining > 0) stopGame(false, true);
    else stopGame(false, false);
    window.cafeWorld?.setActivity("");
  });

  resetMolds();
  selectTool("batter");
  renderUi();
}

// ============================================================================
// 2. CAT SNACK BAR TYCOON (알바냥의 매점 러시)
// ============================================================================
export function initSnackTycoon() {
  const dialog = document.getElementById("snack-tycoon");
  const ticketsEl = document.getElementById("tycoon-tickets");
  const trayEl = document.getElementById("tycoon-tray");
  const stationsEl = document.getElementById("tycoon-stations");
  const scoreEl = document.getElementById("tycoon-score");
  const timeEl = document.getElementById("tycoon-time");
  const comboEl = document.getElementById("tycoon-combo");
  const statusEl = document.getElementById("tycoon-status");
  const startBtn = document.getElementById("tycoon-start");
  const serveBtn = document.getElementById("tycoon-serve");
  const clearBtn = document.getElementById("tycoon-clear");

  mountLeaderboardBox(dialog, "tycoon", () => "standard", (s, m) => `${s.toLocaleString()}점${m ? ` (${m})` : ""}`);

  const INGREDIENTS = [
    { id: "jjajang", name: "짜장면" },
    { id: "tteok", name: "떡볶이" },
    { id: "skewer", name: "소떡꼬치" },
    { id: "cheese", name: "치즈" },
    { id: "egg", name: "반숙계란" },
    { id: "ice", name: "얼음컵" },
    { id: "bacchus", name: "박카스" },
    { id: "cider", name: "사이다" },
    { id: "peachtea", name: "복숭아티" },
    { id: "shot", name: "샷추가" },
  ];

  const RECIPES = [
    { id: "jjagyechi", name: "짜계치", steps: ["jjajang", "cheese", "egg"], hint: "짜장면 + 치즈 + 반숙계란" },
    { id: "eolbaksa", name: "얼박사", steps: ["ice", "bacchus", "cider"], hint: "얼음컵 + 박카스 + 사이다" },
    { id: "ashatchu", name: "아샷추", steps: ["ice", "peachtea", "shot"], hint: "얼음컵 + 복숭아티 + 샷추가" },
    { id: "rabokki", name: "치즈떡볶이", steps: ["tteok", "cheese", "egg"], hint: "떡볶이 + 치즈 + 반숙계란" },
    { id: "cheeseskewer", name: "치즈소떡", steps: ["skewer", "cheese"], hint: "소떡꼬치 + 치즈" },
  ];

  let tickets = [];
  let tray = [];
  let score = 0, combo = 0, delivered = 0, remaining = 70;
  let running = false, paused = false, timer = 0;

  const seatsPool = ["A01", "A14", "A27", "A42", "1인석 1", "2인룸 1", "2인룸 2", "5인룸", "6인룸"];

  function spawnTicket() {
    const recipe = RECIPES[Math.floor(Math.random() * RECIPES.length)];
    const seat = seatsPool[Math.floor(Math.random() * seatsPool.length)];
    tickets.push({ id: crypto.randomUUID(), seat, recipe });
  }

  stationsEl.replaceChildren(...INGREDIENTS.map((ing) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "walk-button tycoon-ing";
    btn.append(foodIcon(ing.id), ing.name);
    btn.addEventListener("click", () => {
      if (!running) {
        statusEl.textContent = "[알바 시작]을 누르면 주방이 열려요.";
        return;
      }
      if (tray.length >= 4) {
        // 말없이 무시하지 않는다: 왜 안 담기는지 알려 준다
        statusEl.textContent = "조리대가 꽉 찼어요. [배달 출발!]을 누르거나 조리대를 비워 주세요.";
        return;
      }
      tray.push(ing);
      window.cafeAudioPlay?.("tick");
      render();
    });
    return btn;
  }));

  function render() {
    scoreEl.textContent = score.toLocaleString();
    timeEl.textContent = remaining + "초";
    comboEl.textContent = combo + "콤보";

    ticketsEl.replaceChildren(...tickets.map((t, idx) => {
      const card = document.createElement("div");
      card.className = "tycoon-ticket" + (idx === 0 ? " is-next" : "");
      card.innerHTML = `<span class="mono">${t.seat}</span><strong>${t.recipe.name}</strong><small>${t.recipe.hint}</small>`;
      card.querySelector("strong").prepend(foodIcon(t.recipe.id), " ");
      return card;
    }));

    trayEl.textContent = tray.length
      ? "현재 조리대: " + tray.map((i) => i.name).join(" → ")
      : "조리대가 비어 있어요. 재료는 순서 상관없이 담으면 돼요.";

    serveBtn.disabled = !running || tray.length === 0;
  }

  serveBtn.addEventListener("click", () => {
    if (!running || !tray.length) return;
    const pickedIds = tray.map((i) => i.id).sort().join(",");
    const matchIndex = tickets.findIndex((t) => t.recipe.steps.slice().sort().join(",") === pickedIds);
    if (matchIndex >= 0) {
      const done = tickets.splice(matchIndex, 1)[0];
      tray = [];
      combo++;
      delivered++;
      const pts = 130 + combo * 35;
      score += pts;
      window.cafeAudioPlay?.("chime");
      statusEl.textContent = `${done.seat} [${done.recipe.name}] 나왔어요 +${pts}점`;
      while (tickets.length < 3) spawnTicket();
    } else {
      combo = 0;
      tray = [];
      window.cafeAudioPlay?.("thud");
      statusEl.textContent = "앗, 주문서랑 재료가 달라요. 조리대를 비웠어요.";
    }
    render();
  });

  clearBtn.addEventListener("click", () => {
    tray = [];
    render();
  });

  function stopTycoon(finished = false, pauseOnly = false) {
    running = false;
    clearInterval(timer);
    if (pauseOnly) {
      paused = true;
      startBtn.textContent = "이어서 알바";
      statusEl.textContent = "잠깐 쉬는 중이에요. [이어서 알바]를 누르면 다시 배달해요.";
      render();
      return;
    }
    paused = false;
    startBtn.textContent = "알바 다시 시작";
    if (finished) {
      const reward = window.cafeRewardGameEnd?.("tycoon", score, { label: "알바냥 매점 러시" });
      const gText = reward ? ` · +${reward.awarded} G` : "";
      statusEl.textContent = `교대 시간! 배달 ${delivered}건, ${score.toLocaleString()}점이에요.${gText}`;
      const record = submitArcadeScore("tycoon", score, { metric: `${delivered}건 조리` });
      showCafeGameResult(dialog, { title: "매점 교대 시간", metric: `${score.toLocaleString()}점 · ${delivered}건 배달`, record: score > 0 ? record : null, action: startBtn });
    }
    render();
  }

  function startTycoonLoop() {
    clearInterval(timer);
    timer = setInterval(() => {
      if (!running || document.hidden) return;
      remaining--;
      if (remaining <= 0) {
        remaining = 0;
        stopTycoon(true);
      } else {
        timeEl.textContent = remaining + "초";
      }
    }, 1000);
  }

  startBtn.addEventListener("click", () => {
    if (paused && remaining > 0) {
      paused = false;
      running = true;
      startBtn.textContent = "근무 중 (재시작)";
      window.cafeWorld?.setActivity("game:tycoon");
      statusEl.textContent = "다시 배달 중이에요. 주문서 보고 재료를 맞춰 주세요.";
      render();
      startTycoonLoop();
      return;
    }
    tickets = [];
    tray = [];
    score = 0; combo = 0; delivered = 0; remaining = 70;
    running = true;
    paused = false;
    for (let i = 0; i < 3; i++) spawnTicket();
    startBtn.textContent = "근무 중 (재시작)";
    window.cafeWorld?.setActivity("game:tycoon");
    statusEl.textContent = "주문서를 보고 재료를 담은 다음 [배달 출발!]을 눌러요.";
    render();
    startTycoonLoop();
  });

  dialog.addEventListener("close", () => {
    if (running && remaining > 0) stopTycoon(false, true);
    else stopTycoon(false, false);
    window.cafeWorld?.setActivity("");
  });

  render();
}
