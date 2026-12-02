const uuidRe = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const validSeasons = new Set(["spring", "summer", "autumn", "winter"]);
const initializedDbs = new WeakSet();

function reply(data, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function memberHash(token) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function ensureTycoonTable(db) {
  if (initializedDbs.has(db)) return;
  await db.batch([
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
  ]);
  initializedDbs.add(db);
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
export const RANKING_SQL = `SELECT shop_name, owner_name, level, reputation, total_earned, day, season
    FROM cafe_tycoon_saves
    WHERE CASE WHEN json_valid(state_json) THEN COALESCE(json_extract(state_json, '$.version'), 2) ELSE 0 END >= 3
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

export async function listTycoonRankings(db) {
  await ensureTycoonTable(db);
  const res = await db.prepare(RANKING_SQL).bind().all();
  return res?.results || [];
}

export async function tycoonApi(request, db, now = Date.now()) {
  if (!db) return reply({ error: "unavailable" }, 503);
  if (request.headers.get("Sec-Fetch-Site") === "cross-site") return reply({ error: "origin" }, 403);

  try {
    if (request.method === "GET") {
      const url = new URL(request.url);
      const member = url.searchParams.get("member") || "";
      const save = uuidRe.test(member) ? await loadTycoonSave(db, await memberHash(member)) : null;
      const rankings = await listTycoonRankings(db);
      return reply({ ok: true, save, rankings });
    }

    const raw = await request.text();
    if (raw.length > 32_000) return reply({ error: "size" }, 413);
    const body = JSON.parse(raw);
    if (typeof body?.member !== "string" || !uuidRe.test(body.member)) return reply({ error: "member" }, 400);
    const memberId = await memberHash(body.member);

    if (body.action === "reset") {
      await resetTycoonSave(db, memberId);
      const rankings = await listTycoonRankings(db);
      return reply({ ok: true, reset: true, rankings });
    }

    const saved = await upsertTycoonSave(db, memberId, body, now);
    const rankings = await listTycoonRankings(db);
    return reply({ ok: true, saved, rankings });
  } catch (err) {
    return reply({ error: "server", detail: err?.message || "err" }, 500);
  }
}
