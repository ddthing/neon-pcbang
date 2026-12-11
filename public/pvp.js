// Seat-to-Seat Real-Time Multiplayer Arena (Omok 15x15 & Alkkagi Physics + Cat Clerk AI)
import { cafeDeviceToken, cafePlayerName, mountLeaderboardBox, submitArcadeScore } from "./arcade-leaderboard.js";
import { cafeReduceMotion, clearCafeGameResult, showCafeGameResult } from "./cafe-game-result.js";
import { chooseAlkkagiAiShot, chooseOmokAiMove } from "./pvp-ai.mjs";
import { hasFiveInARow, omokForbiddenMessage, omokForbiddenMove } from "./omok-rules.mjs";

// withFrames=false 면 연출용 프레임을 만들지 않는다 (AI 탐색이 수백 번 부르므로)
export function stepLocalAlkkagi(stonesInput, stoneId, rawVx, rawVy, withFrames = true) {
  const R = 4.2;
  const stones = stonesInput.map((s) => ({ ...s, vx: 0, vy: 0 }));
  const shooter = stones.find((s) => s.id === stoneId && s.alive);
  if (!shooter) return null;
  const speed = Math.min(3.8, Math.hypot(rawVx, rawVy));
  const len = Math.hypot(rawVx, rawVy) || 1;
  shooter.vx = (rawVx / len) * speed;
  shooter.vy = (rawVy / len) * speed;
  const frames = [];
  for (let tick = 0; tick < 160; tick++) {
    let moving = false;
    for (const s of stones) {
      if (!s.alive) continue;
      if (Math.hypot(s.vx, s.vy) > 0.03) {
        moving = true;
        s.x += s.vx; s.y += s.vy;
        s.vx *= 0.962; s.vy *= 0.962;
        if (s.x < 3 || s.x > 97 || s.y < 3 || s.y > 97) { s.alive = false; s.vx = s.vy = 0; }
      } else s.vx = s.vy = 0;
    }
    for (let i = 0; i < stones.length; i++) {
      const a = stones[i]; if (!a.alive) continue;
      for (let j = i + 1; j < stones.length; j++) {
        const b = stones[j]; if (!b.alive) continue;
        const dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy);
        if (dist > 0 && dist < R * 2) {
          const nx = dx / dist, ny = dy / dist, overlap = (R * 2 - dist) * 0.52;
          a.x -= nx * overlap; a.y -= ny * overlap; b.x += nx * overlap; b.y += ny * overlap;
          const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
          if (rel > 0) {
            const imp = rel * 0.94;
            a.vx -= imp * nx; a.vy -= imp * ny; b.vx += imp * nx; b.vy += imp * ny;
            moving = true;
          }
        }
      }
    }
    if (withFrames && tick % 2 === 0) frames.push(stones.map((s) => ({ ...s })));
    if (!moving) break;
  }
  const hostAlive = stones.filter((s) => s.owner === "host" && s.alive).length;
  const guestAlive = stones.filter((s) => s.owner === "guest" && s.alive).length;
  const winner = !hostAlive && !guestAlive ? "draw" : !guestAlive ? "host" : !hostAlive ? "guest" : null;
  return { stones, frames, winner };
}

export function initPvp() {
  const dialog = document.getElementById("pvp");
  const canvas = document.getElementById("pvp-canvas");
  const ctx = canvas.getContext("2d");
  const statusEl = document.getElementById("pvp-status");
  const roomsList = document.getElementById("pvp-rooms");
  const modeSelect = document.getElementById("pvp-game-type");
  const whiteRule = document.getElementById("pvp-restrict-white");
  const keyboardHelp = document.getElementById("pvp-keyboard-help");
  const keyboardStatus = document.getElementById("pvp-keyboard-status");
  let keyboardCell = 112;
  let keyboardStone = 0;
  let keyboardAngle = 0;
  let keyboardPower = 10;
  modeSelect.addEventListener("change", () => {
    whiteRule.parentElement.hidden = modeSelect.value !== "omok";
  });
  const aiLevelSelect = document.getElementById("pvp-ai-level");
  const seatInviteSelect = document.getElementById("pvp-invite-seat");
  const createBtn = document.getElementById("pvp-create");
  const aiBtn = document.getElementById("pvp-vs-ai");
  const resignBtn = document.getElementById("pvp-resign");
  const leaveBtn = document.getElementById("pvp-leave");
  const winsKey = "neon-pcbang-pvp-wins";

  mountLeaderboardBox(dialog, "pvp", () => modeSelect.value, (s) => `${s}승`);

  let wins = 0;
  try { wins = Number(localStorage.getItem(winsKey)) || 0; } catch {}

  let mode = "lobby"; // "lobby" | "online" | "ai"
  let activeMatch = null;
  let matchId = "";
  let pollTimer = 0;
  let pollSeq = 0;
  let pollFails = 0;
  // 판 번호: 새 판·나가기마다 올린다. 늦게 도착한 AI 수·알까기 연출이 다른 판에 끼어들지 않게 한다
  let roundSerial = 0;
  let dragShot = null;
  let animFrames = null;
  let hoverCell = -1;

  // 토큰은 기기에 하나만 저장한다. 요청마다 새로 만들면 서버가 방 주인을 못 알아봐 본인이 「관전 중」이 됐다
  function profile() {
    return { name: cafePlayerName(), token: cafeDeviceToken("gilmotungi-pvp-token") };
  }

  function newRound() {
    roundSerial++;
    animFrames = null;
    dragShot = null;
  }

  const lobbyHint = "게임을 고르고 상대를 부르거나 AI랑 둬 보세요.";
  function backToLobby(message = lobbyHint) {
    newRound();
    clearCafeGameResult(dialog);
    mode = "lobby";
    matchId = "";
    activeMatch = null;
    leaveBtn.hidden = true;
    if (resignBtn) resignBtn.hidden = true;
    roomsList.hidden = false;
    window.cafeWorld?.setActivity?.("");
    statusEl.textContent = message;
    drawBoard();
  }

  async function api(action, extra = {}) {
    const prof = profile();
    const seat = window.cafeSeating?.current?.() || "";
    const res = await fetch("./api/pvp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: prof.token, name: prof.name, seat, action, ...extra }),
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) throw new Error("pvp");
    return res.json();
  }

  function populateSeatInvite() {
    const peers = (window.cafeWorld?.getPeers?.() || []).filter((p) => p.seat);
    seatInviteSelect.replaceChildren();
    const allOpt = document.createElement("option");
    allOpt.value = "";
    allOpt.textContent = "매장 전체 공개 대국방";
    seatInviteSelect.append(allOpt);
    for (const p of peers) {
      const opt = document.createElement("option");
      opt.value = p.seat;
      opt.textContent = `${window.cafeSeating?.label?.(p.seat) || p.seat} · ${p.name}님 초대`;
      seatInviteSelect.append(opt);
    }
  }

  function recordWin(gameName) {
    wins++;
    try { localStorage.setItem(winsKey, String(wins)); } catch {}
    window.cafeRewardGameEnd?.("pvp", 350, { winBonus: true, label: "대국 승리 보너스" });
    const record = submitArcadeScore("pvp", wins, { mode: gameName, metric: `누적 ${wins}승` });
    showCafeGameResult(dialog, { title: gameName === "alkkagi" ? "알까기 승리" : "오목 승리", metric: `누적 ${wins}승`, win: true, record, action: mode === "ai" ? aiBtn : leaveBtn, nextLabel: mode === "ai" ? "다시 하기" : "대국장으로" });
  }

  function showOtherResult() {
    showCafeGameResult(dialog, {
      title: activeMatch.winner === "draw" ? "무승부" : "대국 종료",
      metric: statusEl.textContent,
      action: mode === "ai" ? aiBtn : leaveBtn,
      nextLabel: mode === "ai" ? "다시 하기" : "대국장으로",
    });
  }

  function startAiMatch() {
    clearCafeGameResult(dialog);
    const game = modeSelect.value;
    newRound();
    keyboardCell = 112;
    keyboardStone = 0;
    keyboardAngle = 0;
    keyboardPower = 10;
    mode = "ai";
    matchId = "";
    leaveBtn.hidden = false;
    if (resignBtn) resignBtn.hidden = false;
    roomsList.hidden = true;
    activeMatch = {
      game,
      status: "playing",
      hostName: cafePlayerName() || "나",
      guestName: "고양이 알바 AI 🐱",
      role: "host",
      turn: "host",
      winner: null,
      state: game === "alkkagi"
        ? {
          stones: [
            ...[18, 34, 50, 66, 82].map((x, i) => ({ id: "h" + i, owner: "host", x, y: i % 2 ? 78 : 82, alive: true })),
            ...[18, 34, 50, 66, 82].map((x, i) => ({ id: "g" + i, owner: "guest", x, y: i % 2 ? 22 : 18, alive: true })),
          ],
        }
        : { size: 15, board: new Array(225).fill(0), lastMove: -1, moveCount: 0, restrictWhite: whiteRule.checked },
    };
    window.cafeWorld?.setActivity("game:pvp");
    statusEl.textContent = game === "alkkagi"
      ? "내 차례(흑돌●). 내 돌을 끌어서 튕겨요."
      : "내 차례(흑돌●). 교차점을 눌러 두세요.";
    drawBoard();
  }

  function runAiTurn() {
    if (mode !== "ai" || !activeMatch || activeMatch.status !== "playing" || activeMatch.turn !== "guest") return;
    const difficulty = aiLevelSelect?.value || "hard";
    const serial = roundSerial;
    setTimeout(() => {
      // 생각하는 사이 새 판이 시작됐으면 이 수는 버린다 (새 판에 AI 돌이 먼저 놓이던 문제)
      if (serial !== roundSerial) return;
      if (mode !== "ai" || !activeMatch || activeMatch.status !== "playing" || activeMatch.turn !== "guest") return;
      if (activeMatch.game === "omok") {
        const { restrictWhite } = activeMatch.state;
        const idx = chooseOmokAiMove(activeMatch.state.board, difficulty, 2, restrictWhite);
        if (idx < 0) {
          activeMatch.status = "finished";
          activeMatch.winner = "draw";
          window.cafeRewardGameEnd?.("pvp", 80, { label: "대국 참가 보너스" });
          statusEl.textContent = "놓을 수 있는 자리가 없어 무승부예요.";
          showOtherResult();
          drawBoard();
          return;
        }
        activeMatch.state.board[idx] = 2;
        activeMatch.state.lastMove = idx;
        activeMatch.state.moveCount++;
        window.cafeAudioPlay?.("tick");
        if (hasFiveInARow(activeMatch.state.board, idx, 2, restrictWhite)) {
          activeMatch.status = "finished";
          activeMatch.winner = "guest";
          const reward = window.cafeRewardGameEnd?.("pvp", 60, { label: "대국 도전 보너스" });
          statusEl.textContent = `고양이 알바 AI 승리 🐱 '냐하하, 한 수 배웠냥?'${reward ? ` (+${reward.awarded} G)` : ""}`;
          showOtherResult();
        } else {
          activeMatch.turn = "host";
          statusEl.textContent = "내 차례(흑돌●). 빈 교차점에 두세요.";
        }
        drawBoard();
      } else {
        const best = chooseAlkkagiAiShot(activeMatch.state.stones, stepLocalAlkkagi, difficulty, "guest");
        const sim = best?.sim;
        if (!sim) return;
        playAlkkagiAnimation(sim, () => {
          activeMatch.state.stones = sim.stones;
          if (sim.winner) {
            activeMatch.status = "finished";
            activeMatch.winner = sim.winner;
            if (sim.winner === "host") {
              statusEl.textContent = "🎉 승리! 알바냥 돌을 다 밀어냈어요!";
              recordWin("alkkagi");
            } else {
              const reward = window.cafeRewardGameEnd?.("pvp", 60, { label: "알까기 도전 보너스" });
              statusEl.textContent = (sim.winner === "draw" ? "둘 다 밖으로, 무승부" : "고양이 알바 AI 승리. 한 번 더 해 볼까요?") + (reward ? ` (+${reward.awarded} G)` : "");
              showOtherResult();
            }
          } else {
            activeMatch.turn = "host";
            statusEl.textContent = "내 차례(흑돌●). 돌을 당겼다 놓으면 튕겨요.";
          }
          drawBoard();
        });
      }
    }, 420);
  }

  function playAlkkagiAnimation(sim, onDone) {
    if (cafeReduceMotion() || !sim?.frames?.length) { onDone(); return; }
    window.cafeAudioPlay?.("pop");
    const serial = roundSerial;
    animFrames = sim.frames.slice();
    function stepAnim() {
      // 연출 도중 판이 바뀌면 결과를 새 판에 적용하지 않는다
      if (serial !== roundSerial) return;
      if (!animFrames?.length) {
        animFrames = null;
        onDone();
        return;
      }
      drawBoard(animFrames.shift());
      requestAnimationFrame(stepAnim);
    }
    requestAnimationFrame(stepAnim);
  }

  function drawStone(px, py, r, isBlack, highlight = false) {
    ctx.fillStyle = "#1a130d55";
    ctx.beginPath(); ctx.arc(px + 1.5, py + 2, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = isBlack ? "#493646" : "#f7efe5";
    ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#5c4742";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = isBlack ? "#8c7390" : "#f9e1d9";
    ctx.fillRect(px - r * 0.45, py - r * 0.45, Math.max(2, r * 0.32), Math.max(2, r * 0.32));
    if (highlight) {
      ctx.strokeStyle = "#755089";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(px, py, r + 2.5, 0, Math.PI * 2); ctx.stroke();
    }
  }

  function drawBoard(overrideStones = null) {
    const W = canvas.width, H = canvas.height;
    ctx.fillStyle = "#efd4b9";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#5c4742";
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, W - 4, H - 4);

    keyboardHelp.hidden = activeMatch?.status !== "playing";
    if (!activeMatch) return;
    const instructions = activeMatch.game === "omok"
      ? "키보드로 두기 · 방향키로 이동, Enter로 착수"
      : "키보드로 튕기기 · [ ]로 돌 선택, ← →로 각도, ↑ ↓로 세기, Enter로 발사";
    if (keyboardHelp.textContent !== instructions) keyboardHelp.textContent = instructions;

    if (activeMatch.game === "omok") {
      const pad = 20;
      const step = (W - pad * 2) / 14;
      ctx.strokeStyle = "#6e4c26";
      ctx.lineWidth = 1;
      for (let i = 0; i < 15; i++) {
        const pos = Math.round(pad + i * step) + 0.5;
        ctx.beginPath(); ctx.moveTo(pad, pos); ctx.lineTo(W - pad, pos); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(pos, pad); ctx.lineTo(pos, H - pad); ctx.stroke();
      }
      for (const [sr, sc] of [[3,3],[3,11],[7,7],[11,3],[11,11]]) {
        ctx.fillStyle = "#593b1b";
        ctx.fillRect(pad + sc * step - 2.5, pad + sr * step - 2.5, 5, 5);
      }
      if (hoverCell >= 0 && activeMatch.status === "playing" && activeMatch.turn === activeMatch.role && activeMatch.state.board[hoverCell] === 0) {
        const hr = Math.floor(hoverCell / 15), hc = hoverCell % 15;
        const hx = pad + hc * step, hy = pad + hr * step;
        const hoverStone = activeMatch.role === "host" ? 1 : 2;
        if (!omokForbiddenMove(activeMatch.state.board, hoverCell, hoverStone, activeMatch.state.restrictWhite)) {
          ctx.globalAlpha = 0.42;
          drawStone(hx, hy, step * 0.43, activeMatch.role === "host");
          ctx.globalAlpha = 1;
        } else {
          // 금수 자리는 돌 대신 빨간 X 로 표시한다(색 + 모양).
          const k = step * 0.3;
          ctx.strokeStyle = "#b52b27";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(hx - k, hy - k); ctx.lineTo(hx + k, hy + k);
          ctx.moveTo(hx + k, hy - k); ctx.lineTo(hx - k, hy + k);
          ctx.stroke();
        }
      }
      activeMatch.state.board.forEach((cell, idx) => {
        if (!cell) return;
        const r = Math.floor(idx / 15), c = idx % 15;
        drawStone(pad + c * step, pad + r * step, step * 0.44, cell === 1, idx === activeMatch.state.lastMove);
      });
      if (document.activeElement === canvas && activeMatch.status === "playing") {
        ctx.strokeStyle = "#614378";
        ctx.lineWidth = 2;
        ctx.strokeRect(pad + (keyboardCell % 15) * step - 9, pad + Math.floor(keyboardCell / 15) * step - 9, 18, 18);
      }
    } else {
      // Alkkagi arena grid + stones
      ctx.strokeStyle = "#8a623655";
      ctx.lineWidth = 1;
      for (let i = 1; i < 8; i++) {
        const p = (W / 8) * i;
        ctx.beginPath(); ctx.moveTo(p, 10); ctx.lineTo(p, H - 10); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(10, p); ctx.lineTo(W - 10, p); ctx.stroke();
      }
      const stones = overrideStones || activeMatch.state.stones;
      for (const s of stones) {
        if (!s.alive) continue;
        const px = (s.x / 100) * W;
        const py = (s.y / 100) * H;
        const isMine = s.owner === activeMatch.role && activeMatch.turn === activeMatch.role && activeMatch.status === "playing";
        drawStone(px, py, W * 0.042, s.owner === "host", isMine);
      }
      if (dragShot) {
        const { stone, curX, curY } = dragShot;
        const sx = (stone.x / 100) * W;
        const sy = (stone.y / 100) * H;
        const vx = sx - curX;
        const vy = sy - curY;
        ctx.strokeStyle = "#614378";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + vx * 1.35, sy + vy * 1.35);
        ctx.stroke();
      } else if (document.activeElement === canvas && !animFrames && activeMatch.turn === activeMatch.role && activeMatch.status === "playing") {
        const choices = ownStones();
        const stone = choices[keyboardStone % choices.length];
        if (stone) {
          const x = stone.x * W / 100, y = stone.y * H / 100;
          const { vx, vy } = keyboardShot();
          ctx.strokeStyle = "#614378";
          ctx.lineWidth = 3;
          ctx.strokeRect(x - 18, y - 18, 36, 36);
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + vx * 5, y + vy * 5); ctx.stroke();
        }
      }
    }
  }

  function renderLobbyRooms(rooms = []) {
    const mySeat = window.cafeSeating?.current?.() || "";
    if (!rooms.length) {
      roomsList.innerHTML = `<p class="pvp-empty">열린 방이 없어요. 방을 새로 만들거나 AI랑 둬 보세요.</p>`;
      return;
    }
    roomsList.replaceChildren(...rooms.map((r) => {
      const row = document.createElement("div");
      row.className = "pvp-room-row";
      const gameLabel = r.game === "alkkagi" ? "🎯 알까기" : "⚫ 오목";
      const inviteBadge = r.invitedSeat && r.invitedSeat === mySeat ? " · 💌 내 좌석 초대!" : "";
      const info = document.createElement("span");
      const titleEl = document.createElement("strong");
      titleEl.textContent = `${gameLabel} · ${r.hostName}`;
      const subEl = document.createElement("small");
      subEl.textContent = `${r.status === "waiting" ? "대기 중" : `대국 중 (${r.guestName})`}${inviteBadge}`;
      info.append(titleEl, subEl);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "walk-button";
      btn.textContent = r.isMine ? "내 대국 보기" : r.status === "waiting" ? "참가하기" : "관전";
      btn.addEventListener("click", async () => {
        try {
          const res = r.status === "waiting" && !r.isMine
            ? await api("join", { matchId: r.id })
            : await api("lobby", { matchId: r.id });
          if (!res.match) throw new Error("gone");
          newRound();
          clearCafeGameResult(dialog);
          mode = "online";
          activeMatch = res.match;
          matchId = r.id;
          leaveBtn.hidden = false;
          if (resignBtn) resignBtn.hidden = true;
          roomsList.hidden = false;
          window.cafeWorld?.setActivity("game:pvp");
          syncMatchUi();
          pollLobby();
        } catch {
          statusEl.textContent = "방에 못 들어갔어요.";
        }
      });
      row.append(info, btn);
      return row;
    }));
  }

  let presentedMatchId = "";
  function syncMatchUi() {
    if (!activeMatch) { drawBoard(); return; }
    const gName = activeMatch.game === "alkkagi" ? "알까기" : "오목";
    if (activeMatch.status === "waiting") {
      statusEl.textContent = `[${gName}] 상대 손님 기다리는 중… (${activeMatch.hostName})`;
    } else if (activeMatch.status === "finished") {
      const present = activeMatch.id !== presentedMatchId && activeMatch.role !== "spectator";
      if (activeMatch.winner === "draw") {
        statusEl.textContent = "무승부. 팽팽했네요.";
        if (present) showOtherResult();
      } else if (activeMatch.winner === activeMatch.role) {
        statusEl.textContent = `🎉 대국 승리! (${activeMatch.hostName} vs ${activeMatch.guestName})`;
        if (present) recordWin(activeMatch.game);
      } else {
        const winName = activeMatch.winner === "host" ? activeMatch.hostName : activeMatch.guestName;
        statusEl.textContent = `${winName}님 승리. 한 판 더 할까요?`;
        if (present) showOtherResult();
      }
      if (present) presentedMatchId = activeMatch.id;
    } else {
      const myTurn = activeMatch.turn === activeMatch.role;
      const roleStone = activeMatch.role === "host" ? "흑돌●" : activeMatch.role === "guest" ? "백돌○" : "관전 모드";
      statusEl.textContent = activeMatch.role === "spectator"
        ? `관전 중: ${activeMatch.hostName}(●) vs ${activeMatch.guestName}(○)`
        : myTurn
          ? `내 차례(${roleStone}). ${activeMatch.game === "alkkagi" ? "돌을 당겨서 튕겨요." : "교차점을 눌러 두세요."}`
          : `상대 차례 기다리는 중… (${activeMatch.turn === "host" ? activeMatch.hostName : activeMatch.guestName})`;
    }
    drawBoard();
  }

  // 폴링하던 방이 서버에서 사라졌다(15분 만료·상대가 방을 닫음)
  function roomGone() {
    const wasLive = activeMatch && activeMatch.status !== "finished";
    matchId = "";
    // 끝난 판은 결과 화면을 그대로 둔다. 기다리던·두던 방만 닫혔다고 알린다
    if (wasLive) backToLobby("방이 닫혔어요. 새로 만들거나 다른 방에 들어가 보세요.");
  }

  async function pollLobby() {
    clearTimeout(pollTimer);
    // 겹쳐 부른 폴링은 마지막 것만 다음 타이머를 건다 (타이머가 둘로 불어나지 않게)
    const seq = ++pollSeq;
    if (!dialog.open || document.hidden) return;
    let failed = false;
    if (mode !== "ai") {
      const askedId = matchId;
      try {
        const res = await api("lobby", askedId ? { matchId: askedId } : {});
        if (seq !== pollSeq) return;
        renderLobbyRooms(res.rooms || []);
        if (askedId && askedId === matchId) {
          if (res.match) {
            activeMatch = res.match;
            syncMatchUi();
          } else {
            roomGone();
          }
        }
      } catch {
        if (seq !== pollSeq) return;
        failed = true;
      }
    }
    // 오류가 이어지면 간격을 두 배씩 늘린다(최대 10초). 성공하면 원래 간격으로
    pollFails = failed ? pollFails + 1 : 0;
    const base = matchId && activeMatch?.status !== "finished" ? 1300 : 3200;
    pollTimer = setTimeout(pollLobby, Math.min(10_000, base * 2 ** pollFails));
  }

  createBtn.addEventListener("click", async () => {
    clearCafeGameResult(dialog);
    try {
      const res = await api("create", { game: modeSelect.value, targetSeat: seatInviteSelect.value, restrictWhite: whiteRule.checked });
      newRound();
      mode = "online";
      activeMatch = res.match;
      matchId = res.match.id;
      leaveBtn.hidden = false;
      window.cafeWorld?.setActivity("game:pvp");
      syncMatchUi();
      pollLobby();
    } catch {
      statusEl.textContent = "대국방을 못 열었어요. 조금 있다 다시 눌러 주세요.";
    }
  });

  aiBtn.addEventListener("click", startAiMatch);

  resignBtn?.addEventListener("click", () => {
    if (!activeMatch || activeMatch.status !== "playing") return;
    if (mode === "ai") {
      newRound();
      activeMatch.status = "finished";
      activeMatch.winner = "guest";
      statusEl.textContent = "기권했어요. 고양이 알바 AI 승리 🐱";
      resignBtn.hidden = true;
      drawBoard();
    } else {
      leaveBtn.click();
    }
  });

  leaveBtn.addEventListener("click", () => {
    if (mode === "online" && matchId) {
      api("leave", { matchId }).catch(() => {});
    }
    backToLobby();
    pollLobby();
  });

  function canvasCoords(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * canvas.width / rect.width,
      y: (e.clientY - rect.top) * canvas.height / rect.height,
    };
  }

  function ownStones() {
    return activeMatch.state.stones.filter((stone) => stone.alive && stone.owner === activeMatch.role);
  }

  function keyboardShot() {
    const angle = keyboardAngle * Math.PI / 180;
    const direction = activeMatch.role === "guest" ? 1 : -1;
    return { vx: Math.sin(angle) * keyboardPower, vy: direction * Math.cos(angle) * keyboardPower };
  }

  function announceKeyboardPosition() {
    if (activeMatch?.status !== "playing") return;
    if (activeMatch.game === "omok") {
      const stone = activeMatch.state.board[keyboardCell];
      keyboardStatus.textContent = `${Math.floor(keyboardCell / 15) + 1}행 ${keyboardCell % 15 + 1}열 · ${stone === 1 ? "흑돌" : stone === 2 ? "백돌" : "빈 교차점"}`;
    } else {
      const stones = ownStones();
      const stone = stones[keyboardStone % stones.length];
      if (stone) keyboardStatus.textContent = `내 돌 ${keyboardStone % stones.length + 1}번 · 위치 ${Math.round(stone.x)}, ${Math.round(stone.y)} · 각도 ${keyboardAngle}도 · 세기 ${keyboardPower}`;
    }
  }

  canvas.addEventListener("focus", () => { announceKeyboardPosition(); drawBoard(); });
  canvas.addEventListener("blur", () => drawBoard());
  canvas.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || activeMatch?.status !== "playing" || animFrames) return;
    const key = event.key;
    const activate = key === "Enter" || key === " ";
    if (!activate && !["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "[", "]"].includes(key)) return;
    event.preventDefault();
    if (activeMatch.game === "omok") {
      const row = Math.floor(keyboardCell / 15), col = keyboardCell % 15;
      const nextRow = Math.max(0, Math.min(14, row + (key === "ArrowDown") - (key === "ArrowUp")));
      const nextCol = Math.max(0, Math.min(14, col + (key === "ArrowRight") - (key === "ArrowLeft")));
      keyboardCell = nextRow * 15 + nextCol;
      if (activate && activeMatch.turn === activeMatch.role && !event.repeat) void playOmokAt(keyboardCell);
    } else if (activeMatch.turn === activeMatch.role) {
      const stones = ownStones();
      if (!stones.length) return;
      keyboardStone = (keyboardStone + (key === "]") - (key === "[") + stones.length) % stones.length;
      keyboardAngle = (keyboardAngle + 15 * ((key === "ArrowRight") - (key === "ArrowLeft")) + 360) % 360;
      keyboardPower = Math.max(2, Math.min(16, keyboardPower + (key === "ArrowUp") - (key === "ArrowDown")));
      if (activate && !event.repeat) {
        const { vx, vy } = keyboardShot();
        void playAlkkagiShot(stones[keyboardStone], vx, vy);
      }
    }
    announceKeyboardPosition();
    drawBoard();
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!activeMatch || activeMatch.status !== "playing") return;
    const { x, y } = canvasCoords(e);
    if (activeMatch.game === "omok") {
      const pad = 20, step = (canvas.width - 40) / 14;
      const c = Math.round((x - pad) / step), r = Math.round((y - pad) / step);
      const nextHover = (r >= 0 && r < 15 && c >= 0 && c < 15) ? r * 15 + c : -1;
      if (nextHover !== hoverCell) { hoverCell = nextHover; drawBoard(); }
    } else if (dragShot) {
      dragShot.curX = x;
      dragShot.curY = y;
      drawBoard();
    }
  });

  canvas.addEventListener("pointerdown", (e) => {
    if (!activeMatch || activeMatch.status !== "playing" || animFrames) return;
    if (activeMatch.turn !== activeMatch.role) return;
    const { x, y } = canvasCoords(e);

    if (activeMatch.game === "omok") {
      const pad = 20, step = (canvas.width - 40) / 14;
      const c = Math.round((x - pad) / step), r = Math.round((y - pad) / step);
      if (r < 0 || r >= 15 || c < 0 || c >= 15) return;
      keyboardCell = r * 15 + c;
      void playOmokAt(keyboardCell);
    } else {
      const picked = ownStones().find((s) => Math.hypot((s.x / 100) * canvas.width - x, (s.y / 100) * canvas.height - y) <= canvas.width * 0.065);
      if (!picked) return;
      canvas.setPointerCapture(e.pointerId);
      dragShot = { id: e.pointerId, stone: picked, curX: x, curY: y };
      drawBoard();
    }
  });

  async function playOmokAt(index) {
    if (activeMatch.state.board[index] !== 0) return;
    const { restrictWhite } = activeMatch.state;
    const stone = activeMatch.role === "host" ? 1 : 2;
    const violation = omokForbiddenMove(activeMatch.state.board, index, stone, restrictWhite);
    if (violation) {
      window.cafeAudioPlay?.("tick");
      statusEl.textContent = "🚫 " + omokForbiddenMessage(violation);
      return;
    }

    if (mode === "ai") {
      activeMatch.state.board[index] = 1;
      activeMatch.state.lastMove = index;
      activeMatch.state.moveCount++;
      window.cafeAudioPlay?.("tick");
      if (hasFiveInARow(activeMatch.state.board, index, 1, restrictWhite)) {
        activeMatch.status = "finished";
        activeMatch.winner = "host";
        statusEl.textContent = "🎉 오목 승리! 알바냥을 이겼어요!";
        recordWin("omok");
      } else {
        activeMatch.turn = "guest";
        statusEl.textContent = "고양이 알바 AI가 고민 중…";
        runAiTurn();
      }
      drawBoard();
    } else {
      try {
        const res = await api("move", { matchId, index });
        window.cafeAudioPlay?.("tick");
        activeMatch = res.match;
        syncMatchUi();
      } catch {}
    }
  }

  canvas.addEventListener("pointerup", (e) => {
    if (!dragShot || dragShot.id !== e.pointerId) return;
    const { stone, curX, curY } = dragShot;
    dragShot = null;
    const sx = (stone.x / 100) * canvas.width;
    const sy = (stone.y / 100) * canvas.height;
    const vx = (sx - curX) * 0.055;
    const vy = (sy - curY) * 0.055;
    if (Math.hypot(vx, vy) < 0.25) { drawBoard(); return; }
    void playAlkkagiShot(stone, vx, vy);
  });

  async function playAlkkagiShot(stone, vx, vy) {
    if (mode === "ai") {
      const sim = stepLocalAlkkagi(activeMatch.state.stones, stone.id, vx, vy);
      if (!sim) return;
      playAlkkagiAnimation(sim, () => {
        activeMatch.state.stones = sim.stones;
        if (sim.winner) {
          activeMatch.status = "finished";
          activeMatch.winner = sim.winner;
          if (sim.winner === "host") {
            statusEl.textContent = "🎉 알까기 승리! 깔끔하게 날렸어요!";
            recordWin("alkkagi");
          } else {
            const reward = window.cafeRewardGameEnd?.("pvp", 60, { label: "알까기 도전 보너스" });
            statusEl.textContent = (sim.winner === "draw" ? "둘 다 밖으로, 무승부" : "아깝다, 내 돌이 나갔어요.") + (reward ? ` (+${reward.awarded} G)` : "");
            showOtherResult();
          }
        } else {
          activeMatch.turn = "guest";
          statusEl.textContent = "고양이 알바 AI가 조준 중…";
          runAiTurn();
        }
        drawBoard();
      });
    } else {
      try {
        const res = await api("move", { matchId, stoneId: stone.id, vx, vy });
        window.cafeAudioPlay?.("pop");
        activeMatch = res.match;
        syncMatchUi();
      } catch {
        drawBoard();
      }
    }
  }

  function onOpen() {
    populateSeatInvite();
    drawBoard();
    pollLobby();
  }

  function onClose() {
    clearTimeout(pollTimer);
    pollSeq++;
    window.cafeWorld?.setActivity("");
    // 자리에 앉은 채 창을 닫으면 방이 15분 남아 상대가 계속 기다린다 → 나간다고 알리고 대국장으로 돌려 둔다
    if (mode === "online" && matchId && activeMatch && activeMatch.role !== "spectator" && activeMatch.status !== "finished") {
      api("leave", { matchId }).catch(() => {});
      backToLobby();
    }
  }

  new MutationObserver(() => {
    if (dialog.open) onOpen();
    else onClose();
  }).observe(dialog, { attributes: true, attributeFilter: ["open"] });

  // 다른 탭에 다녀오면 폴링이 멈춰 있다 → 돌아오면 바로 다시 받는다
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && dialog.open) pollLobby();
  });

  drawBoard();
  // 처음 열 때는 창이 먼저 열리고 이 코드가 나중에 불려서 위 감시가 울리지 않는다 → 한 번 직접 실행
  if (dialog.open) onOpen();
}
