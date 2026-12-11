// Shared Real-Time Hall Leaderboard Client Widget & Score Submitter
import { iconSVG } from "./ui-icons.mjs";
function getMemberToken() {
  return cafeDeviceToken("corner-cafe-member");
}

/**
 * 순위·대국에 보일 이름: 타이쿤 저장의 사장님 이름을 읽기만 한다 (타이쿤 코드는 불러오지 않는다).
 * 서버가 받는 글자(글자·숫자·공백·_·-, 12자)만 남기고, 없으면 "" → 서버가 「단골 XXXX」를 붙인다.
 */
export function cafePlayerName(storage) {
  try {
    const save = JSON.parse((storage || localStorage).getItem("gilmotungi-tycoon-v2-save") || "null");
    const raw = typeof save?.ownerName === "string" ? save.ownerName : "";
    return raw.replace(/[^\p{L}\p{N} _·-]/gu, "").trim().slice(0, 12).trim();
  } catch {
    return "";
  }
}

const uuidRe = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const memoryTokens = new Map();
/** 기기마다 하나뿐인 익명 토큰. 저장소를 못 쓰면 이 페이지가 열려 있는 동안만 같은 값을 돌려준다 */
export function cafeDeviceToken(key, storage) {
  let token = "";
  try { token = (storage || localStorage).getItem(key) || ""; } catch {}
  if (uuidRe.test(token)) return token;
  token = memoryTokens.get(key) || crypto.randomUUID();
  memoryTokens.set(key, token);
  try { (storage || localStorage).setItem(key, token); } catch {}
  return token;
}

export async function fetchLeaderboard(game, mode = "standard") {
  const res = await fetch("./api/arcade", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "list", game, mode }),
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error("leaderboard");
  return res.json();
}

export async function submitArcadeScore(game, score, { mode = "standard", metric = "" } = {}) {
  if (!Number.isInteger(score) || score <= 0) return null;
  try {
    const res = await fetch("./api/arcade", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "submit",
        game,
        mode,
        member: getMemberToken(),
        nickname: cafePlayerName(),
        score,
        metric,
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    document.dispatchEvent(new CustomEvent("arcade-leaderboard-updated", { detail: { game, mode, data } }));
    return data;
  } catch {
    return null;
  }
}

export function mountLeaderboardBox(dialogEl, game, getMode = () => "standard", formatScore = (s, m) => m || `${s.toLocaleString()}점`) {
  if (!dialogEl || dialogEl.querySelector(".arcade-rank-box")) return { refresh: () => {} };
  const inner = dialogEl.querySelector(".dialog-inner") || dialogEl;
  const details = document.createElement("details");
  details.className = "arcade-rank-box";
  details.innerHTML = `
    <summary class="mono"><span class="game-food-icon" aria-hidden="true">${iconSVG("crown", 1)}</span> 매장 실시간 TOP 5 랭킹</summary>
    <ol class="arcade-rank-list"><li class="empty">랭킹을 불러오는 중...</li></ol>`;
  inner.append(details);
  const list = details.querySelector(".arcade-rank-list");

  function renderEntries(entries = []) {
    if (!entries.length) {
      list.innerHTML = `<li class="empty">아직 기록이 없어요. 첫 1등 해 볼래요?</li>`;
      return;
    }
    list.replaceChildren(...entries.slice(0, 5).map((e) => {
      const li = document.createElement("li");
      // 시스템 이모지 메달 대신 「1위」 글자 (12-11 뮤즈: 랭킹 이모지)
      const medal = `${e.rank}위`;
      const rankSpan = document.createElement("span");
      rankSpan.className = "rk mono";
      rankSpan.textContent = medal;
      const nameStrong = document.createElement("strong");
      nameStrong.textContent = e.nickname;
      const valSpan = document.createElement("em");
      valSpan.className = "mono";
      valSpan.textContent = formatScore(e.score, e.metric);
      li.append(rankSpan, nameStrong, valSpan);
      return li;
    }));
  }

  // getMode 가 게임의 나중에 선언되는 변수를 읽을 수 있어 여기서 미리 부르지 않는다
  let lastMode = null;
  let requestSeq = 0;
  async function refresh() {
    lastMode = getMode();
    if (!dialogEl.open || !details.open) return;
    const seq = ++requestSeq;
    try {
      const data = await fetchLeaderboard(game, lastMode);
      // 불러오는 사이 모드가 또 바뀌었으면 늦게 온 응답은 버린다
      if (seq === requestSeq) renderEntries(data.entries);
    } catch {
      if (seq === requestSeq) list.innerHTML = `<li class="empty">오프라인 상태예요.</li>`;
    }
  }
  // 난이도·모드를 바꾸면 그 모드 순위로 다시 불러온다 (전에는 이전 모드 순위가 그대로 남았다)
  const refreshIfModeChanged = () => { if (lastMode !== null && getMode() !== lastMode) refresh(); };

  details.addEventListener("toggle", () => { if (details.open) refresh(); });
  dialogEl.addEventListener("change", refreshIfModeChanged);
  dialogEl.addEventListener("click", refreshIfModeChanged);
  document.addEventListener("arcade-leaderboard-mode-changed", ({ detail }) => {
    if (detail?.game === game) refreshIfModeChanged();
  });
  document.addEventListener("arcade-leaderboard-updated", ({ detail }) => {
    if (detail.game === game && detail.mode === getMode()) renderEntries(detail.data.entries);
  });
  return { refresh };
}
