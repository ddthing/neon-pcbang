// 서로 게임 홍보 영상 (12-15 사용자 「서로 게임 홍보해 주려고 영상 붙이는 거」).
// 보상형 광고 자리(tycoon-ads.mjs)에 다른 게임의 유튜브 홍보 영상을 틀고, 끝까지 보면 같은 혜택을 준다.
// 유튜브 스크립트는 불러오지 않는다. 쿠키를 덜 쓰는 youtube-nocookie 플레이어를 iframe 으로 띄우고,
// 플레이어가 postMessage 로 보내 주는 재생 상태만 읽어 끝까지 봤는지 판단한다.

export const PROMO_EMBED_ORIGIN = "https://www.youtube-nocookie.com";

/** 우리 게임 홍보 영상 (상대 게임에 넘기는 쪽, 이 게임 안에서는 틀지 않는다) */
export const OUR_PROMO_VIDEO = Object.freeze({ id: "neon-pcbang", videoId: "nfUJlfY2XPc", url: "https://youtube.com/shorts/nfUJlfY2XPc" });

/** 이 게임에서 틀어 주는 다른 게임 영상. 여럿이면 번갈아 튼다 */
export const PROMOS = Object.freeze([
  Object.freeze({ id: "nyang-merge", name: "냥다방 머지", videoId: "Q5gOzcSXFTM", link: "" }),
]);

/** 플레이어에 보낼 명령 (유튜브 스크립트 없이 postMessage 로) */
export function playerCommand(func, args = []) {
  return JSON.stringify({ event: "command", func, args });
}

/**
 * 운영에서 영상 혜택을 여는 시각: 개인정보처리방침 개정(유튜브 플레이어, 제8조제5항) 시행일인 한국 2026-12-22 0시.
 * 방침은 시행 7일 전에 공지해야 해서(제12조) 그 전에는 버튼을 숨긴다. 테스트 서버와 로컬은 바로 연다.
 */
export const PROMO_START_AT = Date.UTC(2026, 11, 21, 15, 0, 0);
export function promoOpen(now = Date.now(), hostname = "") {
  const h = String(hostname || "");
  if (h.startsWith("neon-pcbang-staging.") || h === "localhost" || h === "127.0.0.1") return true;
  return now >= PROMO_START_AT;
}

export const PROMO_EVENT_KINDS = Object.freeze(["play", "complete", "click"]);
const PROMO_IDS = new Set(PROMOS.map((p) => p.id));
export function isPromoId(id) {
  return PROMO_IDS.has(String(id || ""));
}

/** n번째로 볼 영상 (본 횟수로 돌린다) */
export function pickPromo(seq = 0) {
  if (!PROMOS.length) return null;
  const i = Math.abs(Math.floor(Number(seq) || 0)) % PROMOS.length;
  return PROMOS[i];
}

/**
 * iframe 주소. origin 을 넘겨야 플레이어가 재생 상태를 보내 준다.
 * 12-15 사용자 「자동재생되게 해, 유튜브 넘어가지 말고」: 소리 없이 바로 재생(브라우저가 소리 있는 자동재생을 막는다),
 * 유튜브 조작 버튼과 키보드, 전체 화면을 끈다. 화면을 눌러 유튜브로 넘어가는 건 게임 쪽 덮개가 막는다.
 */
export function promoEmbedUrl(promo, origin = "") {
  if (!promo || !/^[\w-]{11}$/.test(promo.videoId)) return "";
  const q = new URLSearchParams({
    enablejsapi: "1", playsinline: "1", rel: "0", modestbranding: "1", autoplay: "1", mute: "1",
    controls: "0", disablekb: "1", fs: "0", iv_load_policy: "3", loop: "0",
  });
  if (/^https?:\/\/[^/]+$/.test(origin)) q.set("origin", origin);
  return `${PROMO_EMBED_ORIGIN}/embed/${promo.videoId}?${q}`;
}

/**
 * 플레이어 메시지 한 건을 읽는다. 유튜브 플레이어는 JSON 문자열로
 * { event: "infoDelivery", info: { playerState, currentTime, duration } } 또는 { event: "onStateChange", info: 상태 } 를 보낸다.
 * 상태: -1 시작 전, 0 끝, 1 재생 중, 2 멈춤, 3 버퍼링, 5 준비. 모르는 메시지는 null.
 */
export function readPlayerMessage(origin, data) {
  if (origin !== PROMO_EMBED_ORIGIN) return null;
  let msg = data;
  if (typeof data === "string") {
    try { msg = JSON.parse(data); } catch { return null; }
  }
  if (!msg || typeof msg !== "object") return null;
  if (msg.event === "onStateChange" && Number.isFinite(Number(msg.info))) return { state: Number(msg.info) };
  if (msg.event === "onReady") return { ready: true };
  if (msg.event === "infoDelivery" && msg.info && typeof msg.info === "object") {
    const out = {};
    if (Number.isFinite(msg.info.playerState)) out.state = msg.info.playerState;
    if (Number.isFinite(msg.info.currentTime)) out.time = msg.info.currentTime;
    if (Number.isFinite(msg.info.duration) && msg.info.duration > 0) out.duration = msg.info.duration;
    return Object.keys(out).length ? out : null;
  }
  return null;
}

/**
 * 끝까지 봤는지 세는 계산기. 재생 중인 동안 흐른 실제 시간을 모아,
 * 영상 길이의 90% 이상 재생했거나(앞으로 넘긴 시간은 세지 않는다) 끝 상태가 왔을 때 80% 이상 재생했으면 다 본 것으로 친다.
 */
export function createWatchTracker() {
  const t = { state: -1, duration: 0, watchedMs: 0, playingSince: null, ended: false, seen: false };
  const settle = (now) => {
    if (t.playingSince != null) { t.watchedMs += Math.max(0, now - t.playingSince); t.playingSince = now; }
  };
  return {
    /** 메시지 하나를 반영한다 (readPlayerMessage 결과) */
    feed(info, now = Date.now()) {
      if (!info) return;
      t.seen = true;
      if (info.duration) t.duration = info.duration;
      if (info.state == null) return;
      settle(now);
      t.state = info.state;
      if (info.state === 1) { if (t.playingSince == null) t.playingSince = now; } else t.playingSince = null;
      if (info.state === 0) t.ended = true;
    },
    /** 다 봤으면 true */
    done(now = Date.now()) {
      settle(now);
      if (!t.duration) return false;
      const need = t.duration * 1000;
      return t.watchedMs >= need * 0.9 || (t.ended && t.watchedMs >= need * 0.8);
    },
    /** 0~1 진행 */
    progress(now = Date.now()) {
      settle(now);
      return t.duration ? Math.min(1, t.watchedMs / (t.duration * 1000 * 0.9)) : 0;
    },
    get seen() { return t.seen; },
    get state() { return t.state; },
    get duration() { return t.duration; },
  };
}
