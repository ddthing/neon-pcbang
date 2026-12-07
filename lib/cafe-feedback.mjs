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

const STATUS_SET = new Set(FEEDBACK_STATUSES.map((s) => s.id));
const SHOP_RANK_LABELS = Object.freeze({
  alley: "골목 가게",
  town: "동네 가게",
  hotspot: "동네 명소",
  landmark: "지역 대표",
  national: "전국구",
});

const RATE_INVITE_WINDOW_MS = 10 * 60 * 1000;
const RATE_INVITE_MAX = 5;
const RATE_IP_WINDOW_MS = 10 * 60 * 1000;
const RATE_IP_MAX = 10;
const MAX_BODY_BYTES = 16 * 1024;
const TOPIC_RE = /^[a-zA-Z0-9_-]{8,128}$/;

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
    .prepare(`DELETE FROM cafe_feedback_rate_limits WHERE id = ? AND reset_at < ?`)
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
  return { allowed: hits <= maxHits, hits };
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
      return parsed.toString().replace(/\/+$/, "");
    }
  } catch {}
  return FEEDBACK_NTFY_DEFAULT_BASE_URL;
}

export async function resolveNtfyConfig(db, env = {}, now = Date.now()) {
  const baseUrl = normalizeNtfyBaseUrl(env?.NEON_NTFY_BASE_URL);
  const envTopic = typeof env?.NEON_NTFY_TOPIC === "string" ? env.NEON_NTFY_TOPIC.trim() : "";
  if (TOPIC_RE.test(envTopic)) {
    return {
      baseUrl,
      topic: envTopic,
      source: "env",
      subscribeUrl: `${baseUrl}/${envTopic}`,
    };
  }
  if (!db) {
    const topic = generateNtfyTopic();
    return { baseUrl, topic, source: "ephemeral", subscribeUrl: `${baseUrl}/${topic}` };
  }
  await ensureFeedbackTable(db);
  const existing = await db
    .prepare(`SELECT value FROM cafe_feedback_config WHERE key = 'ntfy_topic'`)
    .first();
  if (existing?.value && TOPIC_RE.test(existing.value)) {
    return {
      baseUrl,
      topic: existing.value,
      source: "db",
      subscribeUrl: `${baseUrl}/${existing.value}`,
    };
  }
  const fresh = generateNtfyTopic();
  await db
    .prepare(`INSERT OR IGNORE INTO cafe_feedback_config (key, value, updated_at) VALUES ('ntfy_topic', ?, ?)`)
    .bind(fresh, now)
    .run();
  const saved = await db
    .prepare(`SELECT value FROM cafe_feedback_config WHERE key = 'ntfy_topic'`)
    .first();
  const topic = saved?.value && TOPIC_RE.test(saved.value) ? saved.value : fresh;
  return {
    baseUrl,
    topic,
    source: "db",
    subscribeUrl: `${baseUrl}/${topic}`,
  };
}

export async function rotateNtfyTopic(db, env = {}, now = Date.now()) {
  await ensureFeedbackTable(db);
  const baseUrl = normalizeNtfyBaseUrl(env?.NEON_NTFY_BASE_URL);
  const nextTopic = generateNtfyTopic();
  await db
    .prepare(
      `INSERT INTO cafe_feedback_config (key, value, updated_at) VALUES ('ntfy_topic', ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    )
    .bind(nextTopic, now)
    .run();
  return {
    baseUrl,
    topic: nextTopic,
    source: "db",
    subscribeUrl: `${baseUrl}/${nextTopic}`,
  };
}

export async function sendNtfyArrival({
  baseUrl = FEEDBACK_NTFY_DEFAULT_BASE_URL,
  topic = "",
  fetchImpl = globalThis.fetch,
  isTest = false,
  timeoutMs = 2500,
} = {}) {
  if (!topic || !TOPIC_RE.test(topic) || typeof fetchImpl !== "function") {
    return { sent: false, error: "invalid_topic" };
  }
  const target = `${normalizeNtfyBaseUrl(baseUrl)}/${encodeURIComponent(topic)}`;
  const body = isTest ? FEEDBACK_NTFY_TEST_TEXT : FEEDBACK_NTFY_ARRIVAL_TEXT;
  const controller = typeof AbortController === "function" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const res = await fetchImpl(target, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        Title: "Gilmotungi PC Bang Feedback",
        Priority: "default",
        Tags: "inbox_tray",
      },
      body,
      signal: controller?.signal,
    });
    return { sent: Boolean(res?.ok), status: Number(res?.status || 0) };
  } catch (err) {
    return { sent: false, error: err?.message || "fetch_failed" };
  } finally {
    if (timer) clearTimeout(timer);
  }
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
  if (!session || (session.role !== "user" && session.role !== "admin") || !session.inviteId) {
    return { status: 401, body: { error: "invite_required" } };
  }

  let rawText = "";
  try {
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

  const now = Number.isFinite(options.now) ? options.now : Date.now();
  await ensureFeedbackTable(db);

  const inviteRate = await consumeFeedbackRateLimit(
    db,
    `fb-inv:${session.inviteId}`,
    RATE_INVITE_MAX,
    RATE_INVITE_WINDOW_MS,
    now,
  );
  if (!inviteRate.allowed) {
    return { status: 429, body: { error: "rate_limited" } };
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
    return { status: 429, body: { error: "rate_limited" } };
  }

  // 오직 서버가 신뢰할 수 있는 메타데이터만 자동 첨부한다 (클라이언트 위조 필드 무시)
  const memberHash = await feedbackMemberHash(payload.memberId);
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
      String(session.inviteId).slice(0, 80),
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

  const ntfyCfg = await resolveNtfyConfig(db, env, now);
  const notify = await sendNtfyArrival({
    baseUrl: ntfyCfg.baseUrl,
    topic: ntfyCfg.topic,
    fetchImpl: options.fetchImpl || globalThis.fetch,
    isTest: false,
  });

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
