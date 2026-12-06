const uuidRe = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const validSeasons = new Set(["spring", "summer", "autumn", "winter"]);
const initializedDbs = new WeakSet();
const initializingDbs = new WeakMap();

function reply(data, status = 200, extraHeaders = null) {
  const headers = new Headers({ "Cache-Control": "private, no-store" });
  if (extraHeaders) {
    for (const [k, v] of Object.entries(extraHeaders)) headers.set(k, v);
  }
  return Response.json(data, { status, headers });
}

export async function memberHash(token) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function ensureTycoonTable(db) {
  if (initializedDbs.has(db)) return;
  let pending = initializingDbs.get(db);
  if (!pending) {
    pending = db.batch([
      db.prepare(`CREATE TABLE IF NOT EXISTS cafe_tycoon_saves (
        member_id TEXT PRIMARY KEY NOT NULL,
        shop_name TEXT NOT NULL,
        owner_name TEXT NOT NULL,
        avatar TEXT NOT NULL DEFAULT '000000',
        level INTEGER NOT NULL DEFAULT 1,
        gold INTEGER NOT NULL DEFAULT 500,
        hearts INTEGER NOT NULL DEFAULT 30,
        day INTEGER NOT NULL DEFAULT 1,
        season TEXT NOT NULL DEFAULT 'spring',
        reputation REAL NOT NULL DEFAULT 3.0,
        total_earned INTEGER NOT NULL DEFAULT 0,
        state_json TEXT NOT NULL,
        updated_at INTEGER NOT NULL
      )`).bind(),
      db.prepare(`CREATE INDEX IF NOT EXISTS cafe_tycoon_rank ON cafe_tycoon_saves (total_earned DESC, level DESC)`).bind(),
      // 기기 연결 코드: 10분·1회용. 기기 ID 원문은 저장하지 않고 봉인해서 둔다
      db.prepare(`CREATE TABLE IF NOT EXISTS cafe_device_links (
        code_hash TEXT PRIMARY KEY NOT NULL,
        member_id TEXT NOT NULL,
        sealed_member TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        expires_at INTEGER NOT NULL,
        used_at INTEGER
      )`).bind(),
      db.prepare(`CREATE TABLE IF NOT EXISTS cafe_device_link_attempts (
        id TEXT PRIMARY KEY NOT NULL,
        count INTEGER NOT NULL,
        reset_at INTEGER NOT NULL
      )`).bind(),
      db.prepare(`CREATE TABLE IF NOT EXISTS cafe_tycoon_meta (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      )`).bind(),
    ]).then(() => {
      initializedDbs.add(db);
    }).finally(() => {
      initializingDbs.delete(db);
    });
    initializingDbs.set(db, pending);
  }
  await pending;
}

function cleanText(raw, fallback, maxLen = 16) {
  const s = typeof raw === "string" ? raw.trim().slice(0, maxLen) : "";
  return /^[\p{L}\p{N} _·\-!]{1,16}$/u.test(s) ? s : fallback;
}

function clampInt(val, min, max, fallback) {
  const n = Math.round(Number(val));
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
}

/** 한도 안의 유효한 JSON 객체 문자열만 저장 (랭킹 쿼리의 json_extract 가 깨지지 않도록) */
export function sanitizeStateJson(raw) {
  if (typeof raw !== "string" || raw.length > 24_000) return "{}";
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? raw : "{}";
  } catch {
    return "{}";
  }
}

/** v3 랭킹: 세이브 버전 3 이상만 (D1 스키마 변경 없이 state_json 안의 version 으로 구분) */
export const RANKING_SQL = `WITH eligible AS (
      SELECT *, CASE WHEN json_valid(state_json) THEN json_extract(state_json, '$.storeId') END AS store_id
      FROM cafe_tycoon_saves
      WHERE CASE WHEN json_valid(state_json) THEN COALESCE(json_extract(state_json, '$.version'), 2) ELSE 0 END >= 3
    ), latest AS (
      SELECT *, ROW_NUMBER() OVER (
        PARTITION BY COALESCE(NULLIF(store_id, ''), member_id)
        ORDER BY updated_at DESC, day DESC, level DESC, member_id
      ) AS row_num
      FROM eligible
    )
    SELECT shop_name, owner_name, level, reputation, total_earned, day, season, store_id,
      CASE WHEN json_valid(state_json) THEN json_extract(state_json, '$.avatar') END AS avatar,
      CASE WHEN json_valid(state_json) THEN json_extract(state_json, '$.equippedTitle') END AS equipped_title
    FROM latest WHERE row_num = 1
    ORDER BY total_earned DESC, level DESC LIMIT 10`;

export async function loadTycoonSave(db, memberId) {
  await ensureTycoonTable(db);
  return await db.prepare(`SELECT shop_name, owner_name, avatar, level, gold, hearts, day, season, reputation, total_earned, state_json, updated_at
    FROM cafe_tycoon_saves WHERE member_id = ?`).bind(memberId).first();
}

export async function upsertTycoonSave(db, memberId, payload, now = Date.now()) {
  await ensureTycoonTable(db);
  const shopName = cleanText(payload.shopName, "길모퉁이 PC방", 14);
  const ownerName = cleanText(payload.ownerName, "사장님", 12);
  const avatar = typeof payload.avatar === "string" && /^[0-9a-f]{6}([0-9a-f]{2})?$/i.test(payload.avatar) ? payload.avatar.toLowerCase() : "000000";
  const level = clampInt(payload.level, 1, 99, 1);
  // v3: 잔고는 부채 한도(−500G)까지 음수가 될 수 있다
  const gold = clampInt(payload.gold, -9_999, 99_999_999, 500);
  const hearts = clampInt(payload.hearts, 0, 9_999_999, 30);
  const day = clampInt(payload.day, 1, 99999, 1);
  const season = validSeasons.has(payload.season) ? payload.season : "spring";
  const repNum = Number(payload.reputation);
  const reputation = Number.isFinite(repNum) ? Math.round(Math.max(1, Math.min(5, repNum)) * 10) / 10 : 3.0;
  const totalEarned = clampInt(payload.totalEarned, 0, 999_999_999, 0);
  const stateJson = sanitizeStateJson(payload.stateJson);

  await db.prepare(`INSERT INTO cafe_tycoon_saves (member_id, shop_name, owner_name, avatar, level, gold, hearts, day, season, reputation, total_earned, state_json, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(member_id) DO UPDATE SET
      shop_name = excluded.shop_name,
      owner_name = excluded.owner_name,
      avatar = excluded.avatar,
      level = excluded.level,
      gold = excluded.gold,
      hearts = excluded.hearts,
      day = excluded.day,
      season = excluded.season,
      reputation = excluded.reputation,
      total_earned = excluded.total_earned,
      state_json = excluded.state_json,
      updated_at = excluded.updated_at`)
    .bind(memberId, shopName, ownerName, avatar, level, gold, hearts, day, season, reputation, totalEarned, stateJson, now)
    .run();

  return { shopName, ownerName, avatar, level, gold, hearts, day, season, reputation, totalEarned, updatedAt: now };
}

export async function resetTycoonSave(db, memberId) {
  await ensureTycoonTable(db);
  await db.prepare(`DELETE FROM cafe_tycoon_saves WHERE member_id = ?`).bind(memberId).run();
}

// ---------------------------------------------------------------------------
// 기기 연결 코드 (폰·PC 이어하기). 설계: docs/device-link-plan.md
// ---------------------------------------------------------------------------
/** 헷갈리는 0/O/1/I/L 을 뺀 31자 */
export const LINK_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const LINK = { length: 6, lifeMs: 10 * 60_000, maxFails: 10, failWindowMs: 15 * 60_000 };

export function normalizeLinkCode(raw) {
  if (typeof raw !== "string") return "";
  const code = raw.toUpperCase().replace(/[^0-9A-Z]/g, "");
  if (code.length !== LINK.length) return "";
  for (const ch of code) if (!LINK_ALPHABET.includes(ch)) return "";
  return code;
}

export function generateLinkCode() {
  let out = "";
  // 31자에 고르게 떨어지도록 248 이상은 버린다
  while (out.length < LINK.length) {
    for (const b of crypto.getRandomValues(new Uint8Array(16))) {
      if (b < 248 && out.length < LINK.length) out += LINK_ALPHABET[b % 31];
    }
  }
  return out;
}

const linkHash = (code) => memberHash("device-link:" + code);

/** 봉인 키 = SHA-256(서버 시크릿 + 코드). DB만 봐서는 기기 ID를 풀 수 없다 */
async function linkKey(code, secret) {
  const raw = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${secret || ""}:device-link:${code}`));
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
}
async function sealMember(member, code, secret) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const enc = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await linkKey(code, secret), new TextEncoder().encode(member));
  return btoa(String.fromCharCode(...iv, ...new Uint8Array(enc)));
}
async function openMember(sealed, code, secret) {
  const bytes = Uint8Array.from(atob(sealed), (c) => c.charCodeAt(0));
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.slice(0, 12) }, await linkKey(code, secret), bytes.slice(12));
  return new TextDecoder().decode(plain);
}

async function attemptKey(request) {
  return memberHash("device-link-ip:" + (request.headers.get("CF-Connecting-IP") || "unknown"));
}
async function linkBlocked(db, request, now) {
  const row = await db.prepare(`SELECT count, reset_at FROM cafe_device_link_attempts WHERE id = ?`).bind(await attemptKey(request)).first();
  return Boolean(row && row.count >= LINK.maxFails && row.reset_at > now);
}
async function noteLinkFail(db, request, now) {
  const until = now + LINK.failWindowMs;
  await db.prepare(`INSERT INTO cafe_device_link_attempts (id, count, reset_at) VALUES (?, 1, ?)
    ON CONFLICT(id) DO UPDATE SET count = CASE WHEN reset_at < ? THEN 1 ELSE count + 1 END,
    reset_at = CASE WHEN reset_at < ? THEN ? ELSE reset_at END`)
    .bind(await attemptKey(request), until, now, now, until).run();
}

/** 내 가게를 다른 기기에서 열 수 있는 1회용 코드를 만든다. 서버에 저장된 가게가 있어야 한다 */
export async function createDeviceLink(db, member, secret, now = Date.now()) {
  await ensureTycoonTable(db);
  const memberId = await memberHash(member);
  const save = await loadTycoonSave(db, memberId);
  if (!save || !usableStateJson(save.state_json)) return { error: "nosave" };
  await db.prepare(`DELETE FROM cafe_device_links WHERE member_id = ? OR expires_at < ?`).bind(memberId, now).run();
  const code = generateLinkCode();
  const expiresAt = now + LINK.lifeMs;
  await db.prepare(`INSERT INTO cafe_device_links (code_hash, member_id, sealed_member, created_at, expires_at, used_at) VALUES (?, ?, ?, ?, ?, NULL)`)
    .bind(await linkHash(code), memberId, await sealMember(member, code, secret), now, expiresAt).run();
  return { code, expiresAt };
}

/** 코드를 쓰면 원래 기기 ID와 그 가게를 돌려준다. 만료·사용된 코드와 틀린 코드는 모두 같은 오류 */
export async function useDeviceLink(db, request, rawCode, secret, now = Date.now()) {
  await ensureTycoonTable(db);
  if (await linkBlocked(db, request, now)) return { error: "blocked" };
  const code = normalizeLinkCode(rawCode);
  const hash = code ? await linkHash(code) : "";
  const claimed = hash
    ? await db.prepare(`UPDATE cafe_device_links SET used_at = ? WHERE code_hash = ? AND used_at IS NULL AND expires_at > ?`).bind(now, hash, now).run()
    : null;
  if (!claimed?.meta?.changes) {
    await noteLinkFail(db, request, now);
    return { error: "code" };
  }
  const row = await db.prepare(`SELECT sealed_member FROM cafe_device_links WHERE code_hash = ?`).bind(hash).first();
  let member = "";
  try { member = await openMember(row.sealed_member, code, secret); } catch {}
  if (!uuidRe.test(member)) return { error: "code" };
  const save = await loadTycoonSave(db, await memberHash(member));
  if (!save || !usableStateJson(save.state_json)) return { error: "nosave" };
  return { member, save };
}

/** 서버가 크기 초과·깨진 저장을 "{}" 로 바꿔 둔 경우를 걸러낸다 */
export function usableStateJson(raw) {
  if (typeof raw !== "string" || raw.length < 3) return false;
  try {
    const parsed = JSON.parse(raw);
    return Boolean(parsed && typeof parsed === "object" && !Array.isArray(parsed) && Object.keys(parsed).length);
  } catch {
    return false;
  }
}

export async function listTycoonRankings(db) {
  await ensureTycoonTable(db);
  const res = await db.prepare(RANKING_SQL).bind().all();
  return res?.results || [];
}

/** 서버 전체 플레이 기록 초기화 시각(ms). 설정되지 않았으면 null */
export async function loadServerResetAt(db) {
  await ensureTycoonTable(db);
  const row = await db.prepare(`SELECT value FROM cafe_tycoon_meta WHERE key = ?`).bind("play_reset_at").first();
  const n = Number(row?.value);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export async function tycoonApi(request, db, now = Date.now(), { linkSecret = "", onReset = null } = {}) {
  if (!db) return reply({ error: "unavailable" }, 503);
  if (request.headers.get("Sec-Fetch-Site") === "cross-site") return reply({ error: "origin" }, 403);

  try {
    if (request.method === "GET") {
      // 기기 ID는 주소에 싣지 않는다 (로그·방문 기록에 남는다). 저장 불러오기는 POST action:"load"
      const [rankings, resetAt] = await Promise.all([listTycoonRankings(db), loadServerResetAt(db)]);
      return reply({ ok: true, rankings, resetAt });
    }

    const raw = await request.text();
    if (raw.length > 32_000) return reply({ error: "size" }, 413);
    const body = JSON.parse(raw);
    if (typeof body?.member !== "string" || !uuidRe.test(body.member)) return reply({ error: "member" }, 400);
    const memberId = await memberHash(body.member);

    if (body.action === "reset") {
      await resetTycoonSave(db, memberId);
      const setCookie = typeof onReset === "function" ? await onReset(request) : null;
      const [rankings, resetAt] = await Promise.all([listTycoonRankings(db), loadServerResetAt(db)]);
      return reply(
        { ok: true, reset: true, rankings, resetAt, inviteCleared: Boolean(setCookie) },
        200,
        setCookie ? { "Set-Cookie": setCookie } : null,
      );
    }

    if (body.action === "load") {
      const [save, rankings, resetAt] = await Promise.all([
        loadTycoonSave(db, memberId),
        listTycoonRankings(db),
        loadServerResetAt(db),
      ]);
      return reply({ ok: true, save, rankings, resetAt });
    }

    if (body.action === "peek") {
      const [save, resetAt] = await Promise.all([
        loadTycoonSave(db, memberId),
        loadServerResetAt(db),
      ]);
      return reply({ ok: true, updatedAt: save?.updated_at ?? null, resetAt });
    }

    if (body.action === "link-create") {
      const made = await createDeviceLink(db, body.member, linkSecret, now);
      return made.error ? reply({ error: made.error }, 409) : reply({ ok: true, ...made });
    }

    if (body.action === "link-use") {
      const used = await useDeviceLink(db, request, body.code, linkSecret, now);
      if (used.error) return reply({ error: used.error }, used.error === "blocked" ? 429 : used.error === "nosave" ? 409 : 400);
      // 이 기기가 쓰던 가게는 사용자가 덮어쓰기를 확인한 뒤이므로 랭킹에 유령으로 남지 않게 지운다
      if (used.member !== body.member && body.dropOld === true) await resetTycoonSave(db, memberId);
      return reply({ ok: true, member: used.member, save: used.save });
    }

    const resetAt = await loadServerResetAt(db);
    // 서버 전체 초기화 이후 초기화 시각을 아직 반영하지 않은 기기·열어 둔 옛 탭이 옛 저장을 다시 올리지 못하게 막는다.
    // 새 매장 개업(newShop: true, baseAt 없음)만 첫 저장을 허용한다.
    if (resetAt) {
      const seenReset = Number(body.seenResetAt);
      const staleByBase = Number.isFinite(body.baseAt) && body.baseAt <= resetAt;
      const unseenReset = !Number.isFinite(seenReset) || seenReset < resetAt;
      if (staleByBase || (unseenReset && body.newShop !== true)) {
        return reply({ error: "reset", resetAt }, 409);
      }
    }

    // 다른 기기가 그사이 저장했으면 거절한다 (오래된 기기가 새 진행을 덮어쓰지 않게).
    // baseAt = 이 기기가 마지막으로 본 서버 저장 시각. 없으면(예전 클라이언트·첫 저장) 그대로 받는다.
    if (Number.isFinite(body.baseAt) && body.force !== true) {
      const current = await loadTycoonSave(db, memberId);
      if (current && current.updated_at > body.baseAt) return reply({ error: "stale", updatedAt: current.updated_at }, 409);
    }
    // 크기 초과·깨진 저장으로 멀쩡한 서버 저장을 "{}" 로 덮어쓰지 않는다
    if (!usableStateJson(sanitizeStateJson(body.stateJson))) {
      const current = await loadTycoonSave(db, memberId);
      if (current && usableStateJson(current.state_json)) return reply({ error: "state" }, 400);
    }

    const saved = await upsertTycoonSave(db, memberId, body, now);
    const rankings = await listTycoonRankings(db);
    return reply({ ok: true, saved, rankings, resetAt });
  } catch (err) {
    return reply({ error: "server", detail: err?.message || "err" }, 500);
  }
}
