import {
  FEEDBACK_CATEGORIES,
  FEEDBACK_STATUSES,
  validateFeedbackDraft,
} from "../public/tycoon-feedback.mjs";

export { FEEDBACK_CATEGORIES, FEEDBACK_STATUSES, validateFeedbackDraft };

export const FEEDBACK_NTFY_DEFAULT_BASE_URL = "https://ntfy.sh";
export const FEEDBACK_NTFY_ARRIVAL_TEXT =
  "길모퉁이 PC방에 새 건의가 도착했어요. /admin에서 확인해 주세요.";
export const FEEDBACK_NTFY_TEST_TEXT =
  "길모퉁이 PC방 건의함 알림 테스트예요. /admin 연결이 정상 동작합니다.";

const PREVIEW_MAX_CHARS = 40;
const FEEDBACK_CAT_LABEL = Object.freeze({ bug: "버그", suggestion: "건의", other: "기타" });

/**
 * 알림에 넣을 짧은 미리보기: 「[버그] 앞 40자…」.
 * 토픽은 추측 불가 160비트라 앞부분만 싣고, 가게 이름·초대 ID·기기 정보는 넣지 않는다 (사용자 요청 12-07).
 */
export function feedbackPreviewText({ category = "", content = "" } = {}) {
  const label = FEEDBACK_CAT_LABEL[category] || FEEDBACK_CAT_LABEL.other;
  const flat = String(content || "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
  const chars = [...flat];
  const head = chars.length > PREVIEW_MAX_CHARS ? `${chars.slice(0, PREVIEW_MAX_CHARS).join("")}…` : flat;
  return `[${label}] ${head}`.trim();
}

/** 알림을 누르면 열 관리 화면 주소 (해당 건의 카드로 바로 이동). https 만 허용 */
export function feedbackAdminLink(origin, id) {
  try {
    const u = new URL(String(origin || ""));
    if (u.protocol !== "https:" || !/^[0-9a-f-]{8,64}$/i.test(String(id || ""))) return "";
    return `${u.origin}/admin?fbStatus=all#fb-${id}`;
  } catch {
    return "";
  }
}

const NOTIFY_TEST_TITLE = "Gilmotungi PC Bang Feedback";
const NO_SHOP_NAME = "이름 없는 가게";

/**
 * 알림 제목: 「보낸 가게 이름 · 분류」 (사용자 요청 12-08 — 누가 보냈는지 알림에서 바로 보이게).
 * 가게 이름은 서버 저장본에서만 가져온다(클라이언트가 보낸 값은 쓰지 않음).
 */
export function feedbackNotifyTitle({ category = "", shopName = "" } = {}) {
  const label = FEEDBACK_CAT_LABEL[category] || FEEDBACK_CAT_LABEL.other;
  const name = String(shopName || "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 40);
  return `${name || NO_SHOP_NAME} · ${label}`;
}

/** 알림 본문: 건의 내용 전체(최대 1000자, 줄바꿈 유지). 토픽은 추측 불가 160비트 */
export function feedbackNotifyMessage({ content = "" } = {}) {
  return String(content || "")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** HTTP 헤더는 ASCII만 되므로 한글 제목은 RFC 2047(base64)로 싣는다 — ntfy가 풀어서 보여 준다 */
function rfc2047(text) {
  const bytes = new TextEncoder().encode(String(text || ""));
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return `=?UTF-8?B?${btoa(bin)}?=`;
}

function arrivalMessage(isTest, message) {
  if (isTest) return FEEDBACK_NTFY_TEST_TEXT;
  return message || FEEDBACK_NTFY_ARRIVAL_TEXT;
}

const STATUS_SET = new Set(FEEDBACK_STATUSES.map((s) => s.id));
const SHOP_RANK_LABELS = Object.freeze({
  alley: "골목 가게",
  town: "동네 가게",
  hotspot: "동네 명소",
  landmark: "지역 대표",
  national: "전국구",
});

const RATE_COOLDOWN_WINDOW_MS = 60 * 1000;
const RATE_COOLDOWN_MAX = 1;
const RATE_INVITE_WINDOW_MS = 10 * 60 * 1000;
const RATE_INVITE_MAX = 5;
const RATE_IP_WINDOW_MS = 10 * 60 * 1000;
const RATE_IP_MAX = 10;
const MAX_BODY_BYTES = 16 * 1024;
const TOPIC_RE = /^[a-zA-Z0-9_-]{8,128}$/;
const NTFY_TOKEN_RE = /^[\x21-\x7e]{4,256}$/;
const TG_TOKEN_RE = /^\d{5,16}:[A-Za-z0-9_-]{20,80}$/;
const TG_CHAT_RE = /^-?\d{5,20}$/;
export const FEEDBACK_COOLDOWN_SEC = Math.round(RATE_COOLDOWN_WINDOW_MS / 1000);

const ensuredDbs = new WeakSet();
const ensuringDbs = new WeakMap();

export async function ensureFeedbackTable(db) {
  if (!db) return;
  if (ensuredDbs.has(db)) return;
  const inflight = ensuringDbs.get(db);
  if (inflight) return inflight;
  const task = (async () => {
    await db
      .prepare(
        `CREATE TABLE IF NOT EXISTS cafe_feedback (
        id TEXT PRIMARY KEY,
        invite_id TEXT NOT NULL,
        member_id TEXT NOT NULL DEFAULT '',
        category TEXT NOT NULL CHECK (category IN ('bug', 'suggestion', 'other')),
        content TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'received' CHECK (status IN ('received', 'checked', 'applied', 'rejected')),
        shop_name TEXT NOT NULL DEFAULT '',
        shop_level INTEGER NOT NULL DEFAULT 1,
        shop_rank TEXT NOT NULL DEFAULT '',
        build_version TEXT NOT NULL DEFAULT '',
        device_info TEXT NOT NULL DEFAULT '',
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      )`,
      )
      .run();
    await db
      .prepare(
        `CREATE TABLE IF NOT EXISTS cafe_feedback_rate_limits (
        id TEXT PRIMARY KEY,
        hits INTEGER NOT NULL,
        reset_at INTEGER NOT NULL
      )`,
      )
      .run();
    await db
      .prepare(
        `CREATE TABLE IF NOT EXISTS cafe_feedback_config (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at INTEGER NOT NULL
      )`,
      )
      .run();
    await db
      .prepare(
        `CREATE INDEX IF NOT EXISTS idx_cafe_feedback_status_created ON cafe_feedback (status, created_at DESC)`,
      )
      .run();
    await db
      .prepare(
        `CREATE INDEX IF NOT EXISTS idx_cafe_feedback_created ON cafe_feedback (created_at DESC)`,
      )
      .run();
    await db
      .prepare(
        `CREATE INDEX IF NOT EXISTS idx_cafe_feedback_rate_limits_reset ON cafe_feedback_rate_limits (reset_at)`,
      )
      .run();
    ensuredDbs.add(db);
  })().finally(() => {
    ensuringDbs.delete(db);
  });
  ensuringDbs.set(db, task);
  return task;
}

async function sha256Hex(value) {
  const bytes = new TextEncoder().encode(String(value ?? ""));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function feedbackMemberHash(rawToken) {
  const token = typeof rawToken === "string" ? rawToken.trim() : "";
  if (!/^[a-zA-Z0-9_-]{8,128}$/.test(token)) return "";
  return sha256Hex(token);
}

export function parseDeviceInfo(headers) {
  const ua = (headers?.get?.("user-agent") || "").replace(/[\u0000-\u001f\u007f]/g, " ").trim();
  const chMobile = (headers?.get?.("sec-ch-ua-mobile") || "").trim();
  if (!ua) return chMobile === "?1" ? "Mobile" : "Unknown";

  const isTablet = /iPad|Tablet|PlayBook|Silk/i.test(ua);
  const isMobile = chMobile === "?1" || (!isTablet && /Mobile|Android|iPhone|iPod/i.test(ua));
  const form = isTablet ? "Tablet" : isMobile ? "Mobile" : "Desktop";

  let os = "";
  if (/iPhone|iPad|iPod/i.test(ua)) os = "iOS";
  else if (/Android/i.test(ua)) os = "Android";
  else if (/Windows/i.test(ua)) os = "Windows";
  else if (/Mac OS X|Macintosh/i.test(ua)) os = "macOS";
  else if (/Linux/i.test(ua)) os = "Linux";

  let browser = "";
  if (/EdgA?\/|EdgiOS\//i.test(ua)) browser = "Edge";
  else if (/SamsungBrowser\//i.test(ua)) browser = "Samsung Internet";
  else if (/Whale\//i.test(ua)) browser = "Whale";
  else if (/CriOS\/|Chrome\//i.test(ua)) browser = "Chrome";
  else if (/FxiOS\/|Firefox\//i.test(ua)) browser = "Firefox";
  else if (/Safari\//i.test(ua)) browser = "Safari";

  const parts = [form, browser && os ? `${browser} (${os})` : browser || os].filter(Boolean);
  return parts.join(" · ").slice(0, 80);
}

export async function lookupServerShopMeta(db, memberIdHash) {
  if (!db || !memberIdHash) return { shopName: "", shopLevel: 1, shopRank: "" };
  try {
    const row = await db
      .prepare(`SELECT shop_name, level, state_json FROM cafe_tycoon_saves WHERE member_id = ? LIMIT 1`)
      .bind(memberIdHash)
      .first();
    if (!row) return { shopName: "", shopLevel: 1, shopRank: "" };
    const shopName = String(row.shop_name || "").slice(0, 40);
    const rawLevel = Number(row.level);
    const shopLevel = Number.isFinite(rawLevel) && rawLevel > 0 ? Math.round(rawLevel) : 1;
    let rankId = "alley";
    try {
      const parsed = typeof row.state_json === "string" ? JSON.parse(row.state_json) : null;
      const cand = parsed?.meta?.shopRank?.id;
      if (typeof cand === "string" && SHOP_RANK_LABELS[cand]) rankId = cand;
    } catch {}
    return {
      shopName,
      shopLevel,
      shopRank: SHOP_RANK_LABELS[rankId] || "골목 가게",
    };
  } catch {
    return { shopName: "", shopLevel: 1, shopRank: "" };
  }
}

export async function resolveBuildVersion(request, env) {
  const fromEnv = typeof env?.NEON_BUILD_VERSION === "string" ? env.NEON_BUILD_VERSION.trim() : "";
  if (fromEnv) return fromEnv.slice(0, 48);
  const metaTag =
    typeof env?.CF_VERSION_METADATA?.tag === "string" ? env.CF_VERSION_METADATA.tag.trim() : "";
  if (metaTag) return metaTag.slice(0, 48);
  if (env?.ASSETS && typeof env.ASSETS.fetch === "function" && request?.url) {
    try {
      const res = await env.ASSETS.fetch(new URL("/version.json", request.url));
      if (res?.ok) {
        const data = await res.json();
        const ver = typeof data?.version === "string" ? data.version.trim() : "";
        const rel =
          Array.isArray(data?.notes) && typeof data.notes[0]?.version === "string"
            ? data.notes[0].version.trim()
            : "";
        if (ver && rel) return `${rel} (${ver})`.slice(0, 48);
        if (ver || rel) return (ver || rel).slice(0, 48);
      }
    } catch {}
  }
  return "";
}

export async function consumeFeedbackRateLimit(db, key, maxHits, windowMs, now = Date.now()) {
  await ensureFeedbackTable(db);
  await db
    .prepare(`DELETE FROM cafe_feedback_rate_limits WHERE id = ? AND reset_at <= ?`)
    .bind(key, now)
    .run();
  const row = await db
    .prepare(
      `INSERT INTO cafe_feedback_rate_limits (id, hits, reset_at) VALUES (?, 1, ?)
       ON CONFLICT(id) DO UPDATE SET hits = hits + 1
       RETURNING hits, reset_at`,
    )
    .bind(key, now + windowMs)
    .first();
  const hits = Number(row?.hits || 1);
  const resetAt = Number(row?.reset_at || now + windowMs);
  const retryAfterSec = Math.max(1, Math.ceil((resetAt - now) / 1000));
  return { allowed: hits <= maxHits, hits, retryAfterSec };
}

export function generateNtfyTopic() {
  const bytes = new Uint8Array(20);
  crypto.getRandomValues(bytes);
  return "gilmotungi-fb-" + Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function normalizeNtfyBaseUrl(raw) {
  const val = typeof raw === "string" ? raw.trim().replace(/\/+$/, "") : "";
  if (!val) return FEEDBACK_NTFY_DEFAULT_BASE_URL;
  try {
    const parsed = new URL(val);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return (parsed.origin + parsed.pathname).replace(/\/+$/, "");
    }
  } catch {}
  return FEEDBACK_NTFY_DEFAULT_BASE_URL;
}

function isDisallowedPrivateHost(hostname) {
  const host = String(hostname || "").toLowerCase().replace(/^\[|\]$/g, "");
  if (!host || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") ||
      host.endsWith(".internal") || host.endsWith(".lan") || host.endsWith(".home") || host.endsWith(".arpa")) {
    return true;
  }
  const ipv4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (ipv4) {
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
    if (a === 0 || a === 10 || a === 127 || a >= 224) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  if (host.includes(":")) {
    if (host === "::" || host === "::1" || host.startsWith("fe80:") ||
        host.startsWith("fc") || host.startsWith("fd") || host.startsWith("::ffff:")) {
      return true;
    }
  }
  return !host.includes(".");
}

export function validatePublicHttpsUrl(raw) {
  const trimmed = typeof raw === "string" ? raw.trim().replace(/\/+$/, "") : "";
  if (!trimmed) return { ok: true, value: "" };
  if (trimmed.length > 256) return { ok: false, error: "invalid_ntfy_url" };
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: "invalid_ntfy_url" };
  }
  if (parsed.protocol !== "https:" || parsed.username || parsed.password || parsed.search || parsed.hash) {
    return { ok: false, error: "invalid_ntfy_url" };
  }
  if (isDisallowedPrivateHost(parsed.hostname)) {
    return { ok: false, error: "invalid_ntfy_url" };
  }
  return { ok: true, value: (parsed.origin + parsed.pathname).replace(/\/+$/, "") };
}

// 알림 토큰은 금고 키(NEON_INVITE_VAULT_KEY)가 있으면 봉인해서 저장한다 (DB만 봐서는 토큰을 알 수 없게).
// 키가 없으면 예전처럼 그대로 저장하고, 예전에 그대로 저장된 값도 계속 읽는다.
const SEALED_PREFIX = "enc1:";
const SEALED_KEYS = new Set(["ntfy_token", "tg_bot_token"]);
async function configSealKey(env) {
  const secret = typeof env?.NEON_INVITE_VAULT_KEY === "string" && /^[0-9a-f]{64}$/i.test(env.NEON_INVITE_VAULT_KEY) ? env.NEON_INVITE_VAULT_KEY : "";
  if (!secret) return null;
  const raw = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`feedback-config:${secret}`));
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
}
export async function sealConfigSecret(env, value) {
  const key = await configSealKey(env);
  if (!key || !value) return value;
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const enc = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(value));
  return SEALED_PREFIX + btoa(String.fromCharCode(...iv, ...new Uint8Array(enc)));
}
export async function openConfigSecret(env, stored) {
  if (typeof stored !== "string" || !stored.startsWith(SEALED_PREFIX)) return stored;
  try {
    const key = await configSealKey(env);
    if (!key) return "";
    const bytes = Uint8Array.from(atob(stored.slice(SEALED_PREFIX.length)), (c) => c.charCodeAt(0));
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.slice(0, 12) }, key, bytes.slice(12));
    return new TextDecoder().decode(plain);
  } catch {
    return "";
  }
}

async function readNotifyConfigRows(db, env = {}) {
  const map = {};
  if (!db) return map;
  await ensureFeedbackTable(db);
  const res = await db
    .prepare(
      `SELECT key, value FROM cafe_feedback_config
       WHERE key IN ('ntfy_topic', 'ntfy_base_url', 'ntfy_token', 'tg_bot_token', 'tg_chat_id')`,
    )
    .all();
  for (const row of res?.results || []) {
    if (typeof row?.key === "string" && typeof row?.value === "string") {
      map[row.key] = SEALED_KEYS.has(row.key) ? await openConfigSecret(env, row.value) : row.value;
    }
  }
  return map;
}

async function upsertConfigValue(db, key, value, now) {
  await db
    .prepare(
      `INSERT INTO cafe_feedback_config (key, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    )
    .bind(key, value, now)
    .run();
}

export async function resolveNotifyConfig(db, env = {}, now = Date.now()) {
  const cfgMap = await readNotifyConfigRows(db, env);
  const envBase = typeof env?.NEON_NTFY_BASE_URL === "string" ? env.NEON_NTFY_BASE_URL.trim() : "";
  const dbBaseCheck = validatePublicHttpsUrl(cfgMap.ntfy_base_url || "");
  const baseUrl = envBase
    ? normalizeNtfyBaseUrl(envBase)
    : dbBaseCheck.ok && dbBaseCheck.value
      ? dbBaseCheck.value
      : FEEDBACK_NTFY_DEFAULT_BASE_URL;
  const baseUrlSource = envBase ? "env" : dbBaseCheck.ok && dbBaseCheck.value ? "db" : "default";

  const envTopic = typeof env?.NEON_NTFY_TOPIC === "string" ? env.NEON_NTFY_TOPIC.trim() : "";
  let topic = "";
  let source = "ephemeral";
  if (TOPIC_RE.test(envTopic)) {
    topic = envTopic;
    source = "env";
  } else if (!db) {
    topic = generateNtfyTopic();
    source = "ephemeral";
  } else if (cfgMap.ntfy_topic && TOPIC_RE.test(cfgMap.ntfy_topic)) {
    topic = cfgMap.ntfy_topic;
    source = "db";
  } else {
    const fresh = generateNtfyTopic();
    await db
      .prepare(`INSERT OR IGNORE INTO cafe_feedback_config (key, value, updated_at) VALUES ('ntfy_topic', ?, ?)`)
      .bind(fresh, now)
      .run();
    const saved = await db
      .prepare(`SELECT value FROM cafe_feedback_config WHERE key = 'ntfy_topic'`)
      .first();
    topic = saved?.value && TOPIC_RE.test(saved.value) ? saved.value : fresh;
    source = "db";
  }

  const envToken = typeof env?.NEON_NTFY_TOKEN === "string" ? env.NEON_NTFY_TOKEN.trim() : "";
  const dbToken = typeof cfgMap.ntfy_token === "string" ? cfgMap.ntfy_token.trim() : "";
  const ntfyToken = NTFY_TOKEN_RE.test(envToken)
    ? envToken
    : NTFY_TOKEN_RE.test(dbToken)
      ? dbToken
      : "";
  const ntfyTokenSource = NTFY_TOKEN_RE.test(envToken)
    ? "env"
    : NTFY_TOKEN_RE.test(dbToken)
      ? "db"
      : "none";

  const envTgToken = typeof env?.NEON_FEEDBACK_TG_TOKEN === "string" ? env.NEON_FEEDBACK_TG_TOKEN.trim() : "";
  const envTgChat = typeof env?.NEON_FEEDBACK_TG_CHAT_ID === "string" ? env.NEON_FEEDBACK_TG_CHAT_ID.trim() : "";
  const dbTgToken = typeof cfgMap.tg_bot_token === "string" ? cfgMap.tg_bot_token.trim() : "";
  const dbTgChat = typeof cfgMap.tg_chat_id === "string" ? cfgMap.tg_chat_id.trim() : "";
  const envTgValid = TG_TOKEN_RE.test(envTgToken) && TG_CHAT_RE.test(envTgChat);
  const dbTgValid = TG_TOKEN_RE.test(dbTgToken) && TG_CHAT_RE.test(dbTgChat);
  const tgBotToken = envTgValid ? envTgToken : dbTgValid ? dbTgToken : "";
  const tgChatId = envTgValid ? envTgChat : dbTgValid ? dbTgChat : "";
  const telegramSource = envTgValid ? "env" : dbTgValid ? "db" : "none";

  return {
    baseUrl,
    baseUrlSource,
    topic,
    source,
    subscribeUrl: `${baseUrl}/${topic}`,
    hasNtfyToken: Boolean(ntfyToken),
    ntfyTokenSource,
    hasTelegram: Boolean(tgBotToken && tgChatId),
    telegramSource,
    _ntfyToken: ntfyToken,
    _tgBotToken: tgBotToken,
    _tgChatId: tgChatId,
  };
}

export async function resolveNtfyConfig(db, env = {}, now = Date.now()) {
  const cfg = await resolveNotifyConfig(db, env, now);
  return {
    baseUrl: cfg.baseUrl,
    baseUrlSource: cfg.baseUrlSource,
    topic: cfg.topic,
    source: cfg.source,
    subscribeUrl: cfg.subscribeUrl,
    hasNtfyToken: cfg.hasNtfyToken,
    ntfyTokenSource: cfg.ntfyTokenSource,
    hasTelegram: cfg.hasTelegram,
    telegramSource: cfg.telegramSource,
  };
}

export async function rotateNtfyTopic(db, env = {}, now = Date.now()) {
  await ensureFeedbackTable(db);
  const nextTopic = generateNtfyTopic();
  await upsertConfigValue(db, "ntfy_topic", nextTopic, now);
  const cfg = await resolveNtfyConfig(db, env, now);
  return cfg;
}

export async function saveNotifySettings(db, env = {}, input = {}, now = Date.now()) {
  if (!db) return { ok: false, error: "db_unavailable" };
  const existing = await readNotifyConfigRows(db, env);
  const baseCheck = validatePublicHttpsUrl(input.ntfyBaseUrl ?? "");
  if (!baseCheck.ok) return baseCheck;

  const clearNtfyToken = Boolean(input.clearNtfyToken);
  const rawToken = typeof input.ntfyToken === "string" ? input.ntfyToken.trim() : "";
  if (!clearNtfyToken && rawToken && !NTFY_TOKEN_RE.test(rawToken)) {
    return { ok: false, error: "invalid_ntfy_token" };
  }

  const clearTelegram = Boolean(input.clearTelegram);
  const rawTgToken = typeof input.tgBotToken === "string" ? input.tgBotToken.trim() : "";
  const rawTgChat = typeof input.tgChatId === "string" ? input.tgChatId.trim() : "";
  if (!clearTelegram && (rawTgToken || rawTgChat)) {
    const nextToken = rawTgToken || existing.tg_bot_token || "";
    const nextChat = rawTgChat || existing.tg_chat_id || "";
    if (!TG_TOKEN_RE.test(nextToken) || !TG_CHAT_RE.test(nextChat)) {
      return { ok: false, error: "invalid_telegram" };
    }
  }

  if (baseCheck.value) {
    await upsertConfigValue(db, "ntfy_base_url", baseCheck.value, now);
  } else if (Object.prototype.hasOwnProperty.call(input, "ntfyBaseUrl")) {
    await db.prepare(`DELETE FROM cafe_feedback_config WHERE key = 'ntfy_base_url'`).run();
  }

  if (clearNtfyToken) {
    await db.prepare(`DELETE FROM cafe_feedback_config WHERE key = 'ntfy_token'`).run();
  } else if (rawToken) {
    await upsertConfigValue(db, "ntfy_token", await sealConfigSecret(env, rawToken), now);
  }

  if (clearTelegram) {
    await db.prepare(`DELETE FROM cafe_feedback_config WHERE key IN ('tg_bot_token', 'tg_chat_id')`).run();
  } else if (rawTgToken || rawTgChat) {
    if (rawTgToken) await upsertConfigValue(db, "tg_bot_token", await sealConfigSecret(env, rawTgToken), now);
    if (rawTgChat) await upsertConfigValue(db, "tg_chat_id", rawTgChat, now);
  }

  return { ok: true };
}

export async function readLastNotifyResult(db) {
  if (!db) return null;
  await ensureFeedbackTable(db);
  const row = await db
    .prepare(`SELECT value FROM cafe_feedback_config WHERE key = 'last_notify_result'`)
    .first();
  if (!row?.value) return null;
  try {
    const parsed = JSON.parse(row.value);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

export async function sendNtfyArrival({
  baseUrl = FEEDBACK_NTFY_DEFAULT_BASE_URL,
  topic = "",
  token = "",
  fetchImpl = globalThis.fetch,
  isTest = false,
  title = "",
  message = "",
  clickUrl = "",
  timeoutMs = 8000,
} = {}) {
  if (!topic || !TOPIC_RE.test(topic) || typeof fetchImpl !== "function") {
    return { sent: false, status: 0, code: 0, error: "invalid_topic" };
  }
  const target = `${normalizeNtfyBaseUrl(baseUrl)}/${encodeURIComponent(topic)}`;
  const body = arrivalMessage(isTest, message);
  const controller = typeof AbortController === "function" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const headers = {
      "Content-Type": "text/plain; charset=utf-8",
      Title: !isTest && title ? rfc2047(title) : NOTIFY_TEST_TITLE,
      Priority: "default",
      Tags: isTest ? "inbox_tray" : "speech_balloon",
    };
    if (clickUrl && !isTest) headers.Click = clickUrl;
    if (token && NTFY_TOKEN_RE.test(token)) {
      headers.Authorization = `Bearer ${token}`;
    }
    const res = await fetchImpl(target, {
      method: "POST",
      headers,
      body,
      signal: controller?.signal,
    });
    const status = Number(res?.status || 0);
    if (res?.ok) {
      return { sent: true, status, code: 0, error: "" };
    }
    let code = 0;
    let errText = "";
    try {
      const raw = (await res?.text?.()) || "";
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          code = Number(parsed?.code || 0);
          errText = String(parsed?.error || raw);
        } catch {
          errText = raw;
        }
      }
    } catch {}
    return {
      sent: false,
      status,
      code,
      error: errText.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 200),
    };
  } catch (err) {
    return {
      sent: false,
      status: 0,
      code: 0,
      error: String(err?.message || "fetch_failed").slice(0, 200),
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function sendTelegramArrival({
  botToken = "",
  chatId = "",
  fetchImpl = globalThis.fetch,
  isTest = false,
  title = "",
  message = "",
  clickUrl = "",
  timeoutMs = 8000,
} = {}) {
  if (!TG_TOKEN_RE.test(botToken) || !TG_CHAT_RE.test(chatId) || typeof fetchImpl !== "function") {
    return { configured: false, sent: false, status: 0, error: "" };
  }
  const head = !isTest && title ? `💬 ${title}\n` : "";
  const text = head + arrivalMessage(isTest, message) + (clickUrl && !isTest ? `\n\n${clickUrl}` : "");
  const controller = typeof AbortController === "function" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  const scrub = (s) =>
    String(s || "")
      .replace(/bot\d+:[A-Za-z0-9_-]+/gi, "bot***")
      .replace(/[\u0000-\u001f\u007f]/g, " ")
      .trim()
      .slice(0, 200);
  try {
    const res = await fetchImpl(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text }),
      signal: controller?.signal,
    });
    const status = Number(res?.status || 0);
    if (res?.ok) {
      return { configured: true, sent: true, status, error: "" };
    }
    let errText = "";
    try {
      const raw = (await res?.text?.()) || "";
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          errText = parsed?.description || raw;
        } catch {
          errText = raw;
        }
      }
    } catch {}
    return { configured: true, sent: false, status, error: scrub(errText) };
  } catch (err) {
    return { configured: true, sent: false, status: 0, error: scrub(err?.message || "fetch_failed") };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function sendFeedbackArrivalNotifications(
  db,
  env = {},
  { fetchImpl = globalThis.fetch, isTest = false, now = Date.now(), title = "", message = "", clickUrl = "" } = {},
) {
  const cfg = await resolveNotifyConfig(db, env, now);
  const [ntfy, telegram] = await Promise.all([
    sendNtfyArrival({
      baseUrl: cfg.baseUrl,
      topic: cfg.topic,
      token: cfg._ntfyToken,
      fetchImpl,
      isTest,
      title,
      message,
      clickUrl,
    }),
    cfg.hasTelegram
      ? sendTelegramArrival({
          botToken: cfg._tgBotToken,
          chatId: cfg._tgChatId,
          fetchImpl,
          isTest,
          title,
          message,
          clickUrl,
        })
      : Promise.resolve({ configured: false, sent: false, status: 0, error: "" }),
  ]);
  const summary = {
    at: now,
    isTest: Boolean(isTest),
    ntfy: {
      sent: Boolean(ntfy.sent),
      status: Number(ntfy.status || 0),
      code: Number(ntfy.code || 0),
      error: String(ntfy.error || "").slice(0, 200),
    },
    telegram: {
      configured: Boolean(telegram.configured),
      sent: Boolean(telegram.sent),
      status: Number(telegram.status || 0),
      error: String(telegram.error || "").slice(0, 200),
    },
  };
  if (db) {
    try {
      await upsertConfigValue(db, "last_notify_result", JSON.stringify(summary), now);
    } catch {}
  }
  return {
    sent: Boolean(summary.ntfy.sent || summary.telegram.sent),
    ntfy: summary.ntfy,
    telegram: summary.telegram,
  };
}

function clientIpFromHeaders(headers) {
  const cf = (headers?.get?.("cf-connecting-ip") || "").trim();
  if (cf) return cf;
  const xff = (headers?.get?.("x-forwarded-for") || "").split(",")[0]?.trim() || "";
  return xff || "unknown";
}

export async function submitFeedbackApi(request, env = {}, options = {}) {
  const db = env?.DB;
  if (!db) {
    return { status: 503, body: { error: "db_unavailable" } };
  }

  const session = options.session || null;
  const hasInviteSession = Boolean(session && (session.role === "user" || session.role === "admin") && session.inviteId);

  let rawText = "";
  try {
    // 본문을 읽기 전에 Content-Length 로 먼저 거른다
    const declared = Number(request.headers.get("Content-Length"));
    if (Number.isFinite(declared) && declared > MAX_BODY_BYTES * 4) return { status: 400, body: { error: "too_long" } };
    rawText = await request.text();
  } catch {
    return { status: 400, body: { error: "empty_content" } };
  }
  if (!rawText || rawText.length > MAX_BODY_BYTES) {
    return { status: 400, body: { error: rawText ? "too_long" : "empty_content" } };
  }

  let payload;
  try {
    payload = JSON.parse(rawText);
  } catch {
    return { status: 400, body: { error: "empty_content" } };
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { status: 400, body: { error: "empty_content" } };
  }

  const checked = validateFeedbackDraft(payload);
  if (!checked.ok) {
    return { status: 400, body: { error: checked.error } };
  }

  // 정식 공개(12-13) 뒤엔 초대코드 없이 들어온 손님이 대부분이다. 초대 세션이 없으면 게임 기기 ID로 받는다
  // (사용자 제보 12-14 「건의하기를 옛날 초대코드 있는 사람만 보낼 수 있대」). 연속 전송 제한은 기기 기준 + 주소 기준 그대로.
  const memberHash = await feedbackMemberHash(payload.memberId);
  if (!hasInviteSession && !memberHash) {
    return { status: 401, body: { error: "invite_required" } };
  }
  const senderKey = hasInviteSession ? String(session.inviteId) : `member:${memberHash.slice(0, 32)}`;
  const inviteLabel = hasInviteSession ? String(session.inviteId) : "public";

  const now = Number.isFinite(options.now) ? options.now : Date.now();
  await ensureFeedbackTable(db);

  const cooldown = await consumeFeedbackRateLimit(
    db,
    `fb-cd:${senderKey}`,
    RATE_COOLDOWN_MAX,
    RATE_COOLDOWN_WINDOW_MS,
    now,
  );
  if (!cooldown.allowed) {
    return { status: 429, body: { error: "rate_limited", retryAfterSec: cooldown.retryAfterSec } };
  }

  const inviteRate = await consumeFeedbackRateLimit(
    db,
    `fb-inv:${senderKey}`,
    RATE_INVITE_MAX,
    RATE_INVITE_WINDOW_MS,
    now,
  );
  if (!inviteRate.allowed) {
    return { status: 429, body: { error: "rate_limited", retryAfterSec: inviteRate.retryAfterSec } };
  }

  const ipHash = (await sha256Hex(clientIpFromHeaders(request.headers))).slice(0, 16);
  const ipRate = await consumeFeedbackRateLimit(
    db,
    `fb-ip:${ipHash}`,
    RATE_IP_MAX,
    RATE_IP_WINDOW_MS,
    now,
  );
  if (!ipRate.allowed) {
    return { status: 429, body: { error: "rate_limited", retryAfterSec: ipRate.retryAfterSec } };
  }

  // 오직 서버가 신뢰할 수 있는 메타데이터만 자동 첨부한다 (클라이언트 위조 필드 무시)
  const shopMeta = await lookupServerShopMeta(db, memberHash);
  const buildVersion =
    typeof options.buildVersion === "string"
      ? options.buildVersion.slice(0, 48)
      : await resolveBuildVersion(request, env);
  const deviceInfo = parseDeviceInfo(request.headers);

  const id = crypto.randomUUID();
  await db
    .prepare(
      `INSERT INTO cafe_feedback
       (id, invite_id, member_id, category, content, status, shop_name, shop_level, shop_rank, build_version, device_info, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 'received', ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      inviteLabel.slice(0, 80),
      memberHash,
      checked.category,
      checked.content,
      shopMeta.shopName,
      shopMeta.shopLevel,
      shopMeta.shopRank,
      buildVersion,
      deviceInfo,
      now,
      now,
    )
    .run();

  const notifying = sendFeedbackArrivalNotifications(db, env, {
    fetchImpl: options.fetchImpl || globalThis.fetch,
    isTest: false,
    now,
    title: feedbackNotifyTitle({ category: checked.category, shopName: shopMeta.shopName }),
    message: feedbackNotifyMessage({ content: checked.content }),
    clickUrl: feedbackAdminLink(new URL(request.url).origin, id),
  });
  // 외부 알림(ntfy·텔레그램, 각 최대 8초)을 기다리느라 건의 응답이 늦지 않게: waitUntil 을 받으면 뒤에서 보내고 바로 답한다 (notified = null)
  let notify = { sent: null };
  if (typeof options.waitUntil === "function") options.waitUntil(Promise.resolve(notifying).catch(() => {}));
  else notify = await notifying;

  return {
    status: 201,
    body: {
      ok: true,
      id,
      status: "received",
      createdAt: now,
      notified: notify.sent,
    },
  };
}

export async function listFeedbackForAdmin(db, { status = "all", limit = 60 } = {}) {
  await ensureFeedbackTable(db);
  const counts = { all: 0, received: 0, checked: 0, applied: 0, rejected: 0 };
  const agg = await db
    .prepare(`SELECT status, COUNT(*) AS cnt FROM cafe_feedback GROUP BY status`)
    .all();
  for (const row of agg?.results || []) {
    const cnt = Number(row?.cnt || 0);
    if (STATUS_SET.has(row?.status)) counts[row.status] = cnt;
    counts.all += cnt;
  }

  const filter = STATUS_SET.has(status) ? status : "all";
  const safeLimit = Math.max(1, Math.min(200, Number(limit) || 60));
  const res =
    filter === "all"
      ? await db
          .prepare(
            `SELECT id, invite_id, member_id, category, content, status, shop_name, shop_level, shop_rank, build_version, device_info, created_at, updated_at
             FROM cafe_feedback
             ORDER BY created_at DESC
             LIMIT ?`,
          )
          .bind(safeLimit)
          .all()
      : await db
          .prepare(
            `SELECT id, invite_id, member_id, category, content, status, shop_name, shop_level, shop_rank, build_version, device_info, created_at, updated_at
             FROM cafe_feedback
             WHERE status = ?
             ORDER BY created_at DESC
             LIMIT ?`,
          )
          .bind(filter, safeLimit)
          .all();

  return {
    counts,
    statusFilter: filter,
    items: res?.results || [],
  };
}

export async function updateFeedbackStatus(db, { id, status, now = Date.now() }) {
  await ensureFeedbackTable(db);
  const cleanId = typeof id === "string" ? id.trim() : "";
  const cleanStatus = typeof status === "string" ? status.trim() : "";
  if (!cleanId || cleanId.length > 80 || !STATUS_SET.has(cleanStatus)) {
    return { ok: false, error: "invalid_input" };
  }
  const info = await db
    .prepare(`UPDATE cafe_feedback SET status = ?, updated_at = ? WHERE id = ?`)
    .bind(cleanStatus, now, cleanId)
    .run();
  return { ok: true, changes: Number(info?.meta?.changes || 0) };
}
