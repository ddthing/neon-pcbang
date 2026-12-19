import { TITLE_IDS } from "./tycoon-title-ids.mjs";
import { clientIpKey, readTextCapped } from "./security-headers.mjs";
import { esportsBattleApi, invalidateBattleCache } from "./cafe-esports-battle.mjs";
import { coopPayload, invalidateCoopCache, recordCoopContributionDetail } from "./cafe-coop.mjs";
import { isOwnSave } from "../public/tycoon-save-sig.mjs";

const uuidRe = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const validSeasons = new Set(["spring", "summer", "autumn", "winter"]);
const initializedDbs = new WeakSet();
const initializingDbs = new WeakMap();

export const RATE_LIMITS = Object.freeze({
  // IP 하나당. 통신사·공유기가 여러 사람을 한 IP 로 묶으므로 정상 유저 10~20명이 몰려도 안 걸리게 잡는다 (12-10: 40·10 → 120·30)
  writeMax: 120,
  writeWindowMs: 60_000,
  newStoreMax: 30,
  newStoreWindowMs: 15 * 60_000,
  linkCreateMax: 10,
  linkCreateWindowMs: 10 * 60_000,
  battleMax: 30,
  battleWindowMs: 60_000,
  loadMax: 240,
  loadWindowMs: 60_000,
});

function reply(data, status = 200, extraHeaders = null) {
  const headers = new Headers({ "Cache-Control": "private, no-store" });
  if (extraHeaders) {
    for (const [k, v] of Object.entries(extraHeaders)) headers.set(k, v);
  }
  return Response.json(data, { status, headers });
}

function isCrossOrigin(request) {
  if (request.headers.get("Sec-Fetch-Site") === "cross-site") return true;
  const origin = request.headers.get("Origin");
  if (!origin) return false;
  try {
    return origin !== new URL(request.url).origin;
  } catch {
    return true;
  }
}

export async function memberHash(token) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function ensureTycoonTable(db) {
  if (initializedDbs.has(db)) return;
  let pending = initializingDbs.get(db);
  if (!pending) {
    pending = (async () => {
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
          updated_at INTEGER NOT NULL,
          save_version INTEGER NOT NULL DEFAULT 3,
          equipped_title TEXT NOT NULL DEFAULT ''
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
        // 베타(초대 코드) 참여 명단: 플레이 데이터 초기화와 상관없이 남긴다. 키는 해시만 (m:기기 / p:증표 / i:초대 코드 id)
        db.prepare(`CREATE TABLE IF NOT EXISTS cafe_early_testers (
          key TEXT PRIMARY KEY NOT NULL,
          created_at INTEGER NOT NULL
        )`).bind(),
        // 0024 세이브 이력 (유저 한 명 되돌리기용 스냅샷)
        db.prepare(SAVE_HISTORY_TABLE_SQL).bind(),
        // 0026 관리자 작업 기록 (저장 옮기기·되돌리기)
        db.prepare(ADMIN_ACTIONS_TABLE_SQL).bind(),
        db.prepare(`CREATE TABLE IF NOT EXISTS cafe_tycoon_rate_limits (
          id TEXT PRIMARY KEY NOT NULL,
          count INTEGER NOT NULL,
          reset_at INTEGER NOT NULL
        )`).bind(),
      ]);

      // 0015 이전 스키마로 이미 생성된 테스트/로컬 DB 호환 보정
      let hasV3Cols = true;
      try {
        await db.prepare("SELECT save_version, equipped_title FROM cafe_tycoon_saves LIMIT 0").bind().all();
      } catch {
        hasV3Cols = false;
      }
      if (!hasV3Cols) {
        await db.prepare("ALTER TABLE cafe_tycoon_saves ADD COLUMN save_version INTEGER NOT NULL DEFAULT 3").bind().run();
        await db.prepare("ALTER TABLE cafe_tycoon_saves ADD COLUMN equipped_title TEXT NOT NULL DEFAULT ''").bind().run();
        await db.prepare(`UPDATE cafe_tycoon_saves SET
          save_version = CASE WHEN json_valid(state_json) THEN COALESCE(CAST(json_extract(state_json, '$.version') AS INTEGER), 2) ELSE 0 END,
          equipped_title = CASE WHEN json_valid(state_json) THEN COALESCE(CAST(json_extract(state_json, '$.equippedTitle') AS TEXT), '') ELSE '' END`).bind().run();
      }

      // 0017 시즌제 이전 스키마 호환
      let hasSeasonCols = true;
      try {
        await db.prepare("SELECT season_key, season_base FROM cafe_tycoon_saves LIMIT 0").bind().all();
      } catch {
        hasSeasonCols = false;
      }
      if (!hasSeasonCols) {
        await db.prepare("ALTER TABLE cafe_tycoon_saves ADD COLUMN season_key TEXT NOT NULL DEFAULT ''").bind().run();
        await db.prepare("ALTER TABLE cafe_tycoon_saves ADD COLUMN season_base INTEGER NOT NULL DEFAULT 0").bind().run();
      }

      // 0021 서버 첫 저장 시각 (유저 배틀 부계정 차단). 0 = 그 전부터 있던 가게
      let hasFirstSaved = true;
      try {
        await db.prepare("SELECT first_saved_at FROM cafe_tycoon_saves LIMIT 0").bind().all();
      } catch {
        hasFirstSaved = false;
      }
      if (!hasFirstSaved) {
        await db.prepare("ALTER TABLE cafe_tycoon_saves ADD COLUMN first_saved_at INTEGER NOT NULL DEFAULT 0").bind().run();
      }

      // 0025 관리자 되돌리기 플래그 (0 = 없음, 그 밖 = 되돌린 시각)
      let hasRestoredAt = true;
      try {
        await db.prepare("SELECT restored_at FROM cafe_tycoon_saves LIMIT 0").bind().all();
      } catch {
        hasRestoredAt = false;
      }
      if (!hasRestoredAt) {
        await db.prepare("ALTER TABLE cafe_tycoon_saves ADD COLUMN restored_at INTEGER NOT NULL DEFAULT 0").bind().run();
      }

      await db.batch([
        db.prepare(`CREATE TABLE IF NOT EXISTS cafe_season_results (
          season_key TEXT NOT NULL,
          member_id TEXT NOT NULL,
          shop_name TEXT NOT NULL,
          owner_name TEXT NOT NULL,
          earned INTEGER NOT NULL,
          rank INTEGER NOT NULL,
          PRIMARY KEY (season_key, member_id)
        )`).bind(),
        db.prepare(`CREATE INDEX IF NOT EXISTS cafe_tycoon_v3_rank ON cafe_tycoon_saves (total_earned DESC, level DESC) WHERE save_version >= 3`).bind(),
        db.prepare(`CREATE INDEX IF NOT EXISTS cafe_tycoon_rate_limits_reset ON cafe_tycoon_rate_limits (reset_at)`).bind(),
        db.prepare(`CREATE INDEX IF NOT EXISTS cafe_device_link_attempts_reset ON cafe_device_link_attempts (reset_at)`).bind(),
        // 0024 세이브 이력 색인 (표는 첫 batch 에서 만든다)
        db.prepare(`CREATE INDEX IF NOT EXISTS cafe_tycoon_save_history_member ON cafe_tycoon_save_history (member_id, taken_at)`).bind(),
        db.prepare(`CREATE INDEX IF NOT EXISTS cafe_admin_actions_at ON cafe_admin_actions (at)`).bind(),
      ]);
      initializedDbs.add(db);
    })().finally(() => {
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

/**
 * 가게 저장 한도(글자 수). public/tycoon-cloud.mjs CLOUD_STATE_LIMIT 과 같아야 한다.
 * 24,000 이던 때는 가게가 커지면(손님 16명만 앉아도 3만 자) 영업 중 저장이 통째로 건너뛰어져 랭킹·누적 매출이 멈춰 보였다 (12-10)
 */
export const STATE_JSON_LIMIT = 450_000; // 가구를 빈칸 없이 채운 가게(약 105KB) 4곳도 들어가게 (12-18 가게 4곳, 12-14 200KB, 예전 80KB)
/** 한도 안의 유효한 JSON 객체 문자열만 저장 (랭킹 쿼리의 json_extract 가 깨지지 않도록) */
export function sanitizeStateJson(raw) {
  if (typeof raw !== "string" || raw.length > STATE_JSON_LIMIT) return "{}";
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? raw : "{}";
  } catch {
    return "{}";
  }
}

/** 저장 본문이 2호점을 한 번이라도 낸 저장인가. 서버 저장을 통째로 풀지 않고 글자로 본다 (serializeSave 는 공백 없이 쓴다).
 *  비워 둔 가게가 있거나, 가게를 연 표시(activeBranch)나 닫은 가게 매출(closedEarned)이 남아 있으면 (검수: 두 가게 중 하나를 닫은 저장) */
export const hasBranches = (stateJson) => typeof stateJson === "string"
  && /"branches":\[\{|"activeBranch":"|"closedEarned":[1-9]/.test(stateJson);
/** 이 저장 요청에 2호점을 아는 기기가 필요한가: 서버 저장이나 보내는 저장에 2호점이 있으면 */
export const needsBranchCap = (current, body) => hasBranches(current?.state_json) || hasBranches(body?.stateJson);
export const clientHasCap = (body, cap) => Array.isArray(body?.caps) && body.caps.includes(cap);
/** 비워 둔 가게가 2곳 이상인 저장인가 (3, 4호점). 가게 하나에 awayEarned 가 하나씩 있다 */
export const hasManyBranches = (stateJson) => typeof stateJson === "string" && (stateJson.match(/"awayEarned":/g) || []).length >= 2;
/** 3, 4호점이 있는 저장은 가게 4곳을 아는 기기만 저장한다 (2곳까지만 아는 기기는 불러올 때 3, 4호점을 버린다) */
export const needsManyBranchCap = (current, body) => hasManyBranches(current?.state_json) || hasManyBranches(body?.stateJson);

export function parseStateMeta(stateJson) {
  try {
    const parsed = JSON.parse(stateJson);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed) || Object.keys(parsed).length === 0) {
      return { saveVersion: 0, equippedTitle: "", parsedTotalEarned: null, parsedLevel: null, parsedDay: null, shops: 1 };
    }
    const verNum = Number(parsed.version);
    const saveVersion = Number.isInteger(verNum) ? verNum : 2;
    const rawTitle = typeof parsed.equippedTitle === "string" ? parsed.equippedTitle.trim() : "";
    const equippedTitle = /^[\p{L}\p{N} _·\-!]{0,24}$/u.test(rawTitle) ? rawTitle : "";
    // 2~4호점(public/tycoon-branches.mjs): 랭킹 누적 매출은 지금 가게 + 비워 둔 가게 합. 가게는 최대 4곳(비워 둔 가게 3곳)
    // 비워 둔 가게는 번호(b1~b9)와 개업일이 맞는 것만, 그 가게 매출은 연 뒤 지난 날수만큼만 인정한다 (재검수 4: 가짜 가게로 상한 올리기)
    const dayNow = Number(parsed.day);
    const branches = (Array.isArray(parsed.branches) ? parsed.branches : []).filter((b) => (
      b && typeof b === "object" && /^b[1-9]$/.test(b.id || "") && Number.isInteger(b.openedDay) && b.openedDay >= 1
      && Number.isFinite(dayNow) && b.openedDay <= dayNow && b.shop && typeof b.shop === "object"
    )).slice(0, 3);
    // 하루 상한은 지금 하는 가게가 받는 상한(아래 maxReasonableEarned: 하루 30,000G × 가게 수)과 같게 한다.
    // 예전 20,000G(가게 수와 무관)는 하루 평균이 그보다 많은 가게를 비워 두는 순간 그 가게 매출이 깎여 합이 줄었고,
    // 서버가 새 매장으로 보고 랭킹을 거의 0으로 돌렸다 (12-19 문의). 부풀리기는 전체 상한과 시간 상한(clampRankProgress)이 막는다
    const shopsN = 1 + branches.length;
    const branchEarned = branches.reduce((sum, b) => {
      const v = Number(b.shop.totalEarned);
      const cap = (dayNow - b.openedDay + 1) * RANK_GUARD.awayEarnPerDayMax * shopsN;
      return sum + (Number.isFinite(v) && v > 0 ? Math.min(v, cap) : 0);
    }, 0);
    const closedRaw = Number(parsed.meta?.closedEarned);
    const closedEarned = Number.isFinite(closedRaw) && closedRaw > 0 ? closedRaw : 0;
    const te = Number(parsed.totalEarned) + branchEarned + closedEarned;
    const lv = Number(parsed.level);
    const dy = Number(parsed.day);
    return {
      saveVersion,
      equippedTitle,
      parsedTotalEarned: Number.isFinite(te) ? Math.round(te) : null,
      parsedLevel: Number.isFinite(lv) ? Math.round(lv) : null,
      parsedDay: Number.isFinite(dy) ? Math.round(dy) : null,
      shops: 1 + branches.length,
      closedEarned,
    };
  } catch {
    return { saveVersion: 0, equippedTitle: "", parsedTotalEarned: null, parsedLevel: null, parsedDay: null, shops: 1 };
  }
}

/** v3 랭킹: partial index (cafe_tycoon_v3_rank) 기반 조회. store_id/member_id 는 클라이언트에 노출하지 않는다 */
// branch: 비워 둔 가게 수 (랭킹 「n호점」 표시, 0 = 가게 하나). 10~11줄만 읽으니 저장 글자에서 바로 센다.
// 비워 둔 가게마다 "awayEarned": 가 하나씩 있다 (hasManyBranches 와 같은 표시). 옛 화면은 0보다 크면 「2호점」으로 본다
const BRANCH_COL = `((length(state_json) - length(replace(state_json, '"awayEarned":', ''))) / 13) AS branch`;
export const RANKING_SQL = `SELECT member_id, shop_name, owner_name, avatar, level, reputation, total_earned, day, season, equipped_title, ${BRANCH_COL}
    FROM cafe_tycoon_saves
    WHERE save_version >= 3
    ORDER BY total_earned DESC, level DESC
    LIMIT 10`;

// ---------------------------------------------------------------------------
// 시즌제 랭킹 (컨텐츠 확장 계획 축 2). 매월 1일 0시(KST)에 시즌이 바뀐다.
// 시즌 매출 = total_earned - season_base. 시즌이 바뀐 뒤 첫 요청이 지난 시즌 순위를 굳히고 base 를 다시 잡는다.
// ---------------------------------------------------------------------------
const KST_MS = 9 * 60 * 60 * 1000;
export const SEASON_REWARD_MAX_RANK = 10;

export function seasonKeyAt(now = Date.now()) {
  return new Date(now + KST_MS).toISOString().slice(0, 7);
}

/** 이 시즌이 끝나는 시각(다음 달 1일 0시 KST, ms) */
export function seasonEndsAt(now = Date.now()) {
  const d = new Date(now + KST_MS);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) - KST_MS;
}

/** 시즌 칭호 이름. 순위 밖이면 null */
export function seasonTitleFor(seasonKey, rank) {
  const m = /^(\d{4})-(\d{2})$/.exec(seasonKey || "");
  if (!m || !(rank >= 1 && rank <= SEASON_REWARD_MAX_RANK)) return null;
  const label = rank === 1 ? "1위" : rank <= 3 ? "TOP 3" : "TOP 10";
  return `${m[1]}년 ${Number(m[2])}월 시즌 ${label}`;
}
const SEASON_TITLE_RE = /^(\d{4})년 (\d{1,2})월 시즌 (1위|TOP 3|TOP 10)$/;

/** 시즌 교체가 필요하면 지난 시즌 순위를 남기고 새 시즌 기준점을 잡는다. 현재 시즌 키를 돌려준다 */
const seasonChecked = new WeakMap();
export async function ensureSeason(db, now = Date.now()) {
  await ensureTycoonTable(db);
  const key = seasonKeyAt(now);
  // 시즌 키는 앞으로만 바뀐다: 이 isolate 가 이미 지금 키를 확인했으면 다시 읽지 않는다 (저장마다 D1 1번 아낌)
  if (seasonChecked.get(db) === key) return key;
  const row = await db.prepare(`SELECT value FROM cafe_tycoon_meta WHERE key = 'season_key'`).bind().first();
  if (row?.value === key) { seasonChecked.set(db, key); return key; }
  const stmts = [];
  if (row?.value) {
    stmts.push(db.prepare(`INSERT OR IGNORE INTO cafe_season_results (season_key, member_id, shop_name, owner_name, earned, rank)
      SELECT season_key, member_id, shop_name, owner_name, total_earned - season_base,
        ROW_NUMBER() OVER (ORDER BY total_earned - season_base DESC, level DESC, updated_at ASC)
      FROM cafe_tycoon_saves
      WHERE save_version >= 3 AND season_key = ? AND total_earned - season_base > 0`).bind(row.value));
  }
  stmts.push(
    db.prepare(`UPDATE cafe_tycoon_saves SET season_key = ?, season_base = total_earned WHERE season_key != ?`).bind(key, key),
    db.prepare(`INSERT INTO cafe_tycoon_meta (key, value) VALUES ('season_key', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`).bind(key),
  );
  await db.batch(stmts);
  seasonChecked.set(db, key);
  return key;
}

const SEASON_RANK_COLS = `member_id, shop_name, owner_name, avatar, level, equipped_title, total_earned - season_base AS season_earned, updated_at, ${BRANCH_COL}`;
const SEASON_RANK_SHOWN = 10;
// 시즌 순위는 그 시즌 가게 전체를 정렬하는 읽기라(임시 B-tree) 워커 인스턴스마다 잠깐 기억한다 (12-11 검수 1-4).
// 인스턴스마다 따로라 남의 순위는 최대 이만큼 늦을 수 있다. 보는 사람 자기 줄은 늘 새로 읽어 끼워 넣는다.
export const SEASON_RANK_CACHE_MS = 20_000;
const seasonRankCache = new WeakMap(); // db → { key, rows, expiresAt }

/** 이 인스턴스에서 순위가 달라질 수 있는 쓰기를 했을 때 */
export function invalidateSeasonRankCache(db) {
  seasonRankCache.delete(db);
}

/** 방금 한 저장이 기억해 둔 목록을 바꿀 수 있으면 버린다. 누적 매출은 시즌 매출의 상한이라, 목록 끝줄보다 낮으면 못 들어온다 */
function seasonRankTouched(db, memberId, totalEarned) {
  const hit = seasonRankCache.get(db);
  if (!hit) return;
  const last = hit.rows[hit.rows.length - 1];
  if (hit.rows.length <= SEASON_RANK_SHOWN || totalEarned >= Number(last.season_earned) || hit.rows.some((r) => r.member_id === memberId)) {
    seasonRankCache.delete(db);
  }
}

const seasonRankOrder = (a, b) => b.season_earned - a.season_earned || b.level - a.level || a.updated_at - b.updated_at;

export async function listSeasonRankings(db, seasonKey, viewerMemberId = null, now = Date.now()) {
  const hit = seasonRankCache.get(db);
  let rows;
  if (hit && hit.key === seasonKey && hit.expiresAt > now) {
    rows = hit.rows;
    if (viewerMemberId) {
      // 내 줄만 새로 읽어 바꿔 끼운다 (다른 인스턴스에서 방금 저장했어도 내 순위는 바로 보이게). 목록은 한 줄 여유(11줄)를 두고 기억한다
      const mine = await db.prepare(`SELECT ${SEASON_RANK_COLS} FROM cafe_tycoon_saves
        WHERE member_id = ? AND save_version >= 3 AND season_key = ? AND total_earned - season_base > 0`).bind(viewerMemberId, seasonKey).first();
      rows = rows.filter((r) => r.member_id !== viewerMemberId);
      if (mine) rows = [...rows, mine].sort(seasonRankOrder);
    }
  } else {
    const res = await db.prepare(`SELECT ${SEASON_RANK_COLS}
      FROM cafe_tycoon_saves
      WHERE save_version >= 3 AND season_key = ? AND total_earned - season_base > 0
      ORDER BY season_earned DESC, level DESC, updated_at ASC
      LIMIT ?`).bind(seasonKey, SEASON_RANK_SHOWN + 1).all();
    rows = res?.results || [];
    seasonRankCache.set(db, { key: seasonKey, rows, expiresAt: now + SEASON_RANK_CACHE_MS });
  }
  return rows.slice(0, SEASON_RANK_SHOWN).map(({ member_id, updated_at, ...row }) => ({
    ...row,
    isMine: Boolean(viewerMemberId && member_id === viewerMemberId),
  }));
}

/** 내가 받은 지난 시즌 순위 (최근 12시즌, 보상 순위 안이거나 상위 10% 안). total = 그 시즌 참가 매장 수 */
export async function listSeasonAwards(db, memberId) {
  const res = await db.prepare(`SELECT r.season_key, r.rank,
      (SELECT COUNT(*) FROM cafe_season_results t WHERE t.season_key = r.season_key) AS total
    FROM cafe_season_results r
    WHERE r.member_id = ? ORDER BY r.season_key DESC LIMIT 12`).bind(memberId).all();
  return (res?.results || [])
    .filter((r) => r.rank <= SEASON_REWARD_MAX_RANK || r.rank <= Math.ceil((Number(r.total) || 0) * 0.1))
    .map((r) => ({ season: r.season_key, rank: r.rank, total: Number(r.total) || 0, title: seasonTitleFor(r.season_key, r.rank) }));
}

/** 시즌 칭호는 실제로 그 순위를 받은 매장만 랭킹에 싣는다 */
export async function seasonTitleAllowed(db, memberId, title) {
  const m = SEASON_TITLE_RE.exec(title || "");
  if (!m) return true;
  const key = `${m[1]}-${String(m[2]).padStart(2, "0")}`;
  const row = await db.prepare(`SELECT rank FROM cafe_season_results WHERE season_key = ? AND member_id = ?`).bind(key, memberId).first();
  return Boolean(row && seasonTitleFor(key, row.rank) === title);
}

async function seasonPayload(db, now, memberId = null) {
  const key = await ensureSeason(db, now);
  const [rankings, awards] = await Promise.all([
    listSeasonRankings(db, key, memberId, now),
    memberId ? listSeasonAwards(db, memberId) : Promise.resolve([]),
  ]);
  return { key, endsAt: seasonEndsAt(now), rankings, awards };
}

export async function loadTycoonSave(db, memberId) {
  await ensureTycoonTable(db);
  return await db.prepare(`SELECT shop_name, owner_name, avatar, level, gold, hearts, day, season, reputation, total_earned, state_json, updated_at, restored_at
    FROM cafe_tycoon_saves WHERE member_id = ?`).bind(memberId).first();
}

export async function loadTycoonSaveMeta(db, memberId) {
  await ensureTycoonTable(db);
  return await db.prepare(`SELECT updated_at, restored_at FROM cafe_tycoon_saves WHERE member_id = ?`).bind(memberId).first();
}

export const EARLY_TESTER_TITLE = "얼리 테스터";

/**
 * 얼리 테스터 판정. invite = { inviteId, open } (초대 세션이 있을 때만).
 * 초대 전용(open)이고 정식 오픈(launchAt) 전일 때 들어온 기기·증표·초대 코드를 명단에 적고, 그 뒤에는 명단만 확인한다.
 */
export async function resolveEarlyTester(db, memberId, proofHash, invite, now = Date.now(), launchAt = LAUNCH_AT) {
  await ensureTycoonTable(db);
  const keys = [`m:${memberId}`];
  if (proofHash) keys.push(`p:${proofHash}`);
  if (invite?.inviteId) keys.push(`i:${invite.inviteId}`);
  // 명단에 올리는 것은 정식 오픈 전까지만. 오픈 뒤에도 초대제가 이어지면 신규 유저가 「개업 공신」이 되던 문제 (12-11 검수)
  if (invite?.open && now < launchAt) {
    await db.batch(keys.map((k) => db.prepare("INSERT OR IGNORE INTO cafe_early_testers (key, created_at) VALUES (?, ?)").bind(k, now)));
    return true;
  }
  const row = await db.prepare(`SELECT 1 AS hit FROM cafe_early_testers WHERE key IN (${keys.map(() => "?").join(", ")}) LIMIT 1`)
    .bind(...keys).first();
  return Boolean(row);
}

export const BETA_GRADUATE_TITLE = "개업 공신";
const TITLE_ID_SET = new Set(TITLE_IDS);

/**
 * 랭킹 수치 상한 (서버는 게임을 직접 돌리지 않으므로 「실제 시간 안에 가능한 최대치」로만 자른다).
 * 하루는 1배속 약 196초 — 가장 빠른 배속을 넉넉히 잡아 45초에 하루, 하루 매출은 시뮬 최고치의 몇 배인 20,000G 까지.
 * 저장 본문(state_json)은 건드리지 않고 랭킹에 쓰는 day·total_earned 열만 자른다.
 */
export const RANK_GUARD = Object.freeze({ minDaySec: 45, earnPerDayMax: 20_000, awayEarnPerDayMax: 30_000, firstSaveDays: 30, maxShops: 4 });

/** prev = 직전 서버 저장({ day, total_earned, updated_at }) 또는 null, anchorAt = 첫 저장일 때 기준 시각(베타 초기화 시각 등) */
export function clampRankProgress({ day, totalEarned }, prev, now, anchorAt = null, shops = 1) {
  const G = RANK_GUARD;
  const perDay = G.earnPerDayMax * Math.max(1, Math.min(G.maxShops, shops)); // 가게가 여럿이면 하루 상한도 가게 수만큼 (4호점까지)
  // 일차가 줄었으면 새 매장: 1일차·0G 에서 다시 센다.
  // 일차는 그대로인데 누적 매출만 줄면 새 매장이 아니다 (가게 옮기기, 서버가 읽는 값이 조금 달라짐). 줄어든 값을 그대로 쓰고 기준은 지킨다.
  // 예전엔 이것도 새 매장으로 봐서 기준이 1일차·0G로 돌아가 랭킹이 거의 0이 됐다 (12-19 문의: 2호점에서 1호점으로 옮겼더니 랭킹이 내려감)
  if (prev && day >= prev.day && totalEarned < prev.total_earned) {
    const since0 = prev.updated_at;
    const elapsed0 = Number.isFinite(since0) && since0 > 0 ? Math.ceil(Math.max(0, now - since0) / 1000 / G.minDaySec) : 0;
    return { day: Math.max(1, Math.min(day, prev.day + 1 + elapsed0)), totalEarned: Math.max(0, totalEarned) };
  }
  const restarted = prev && day < prev.day;
  const base = prev && !restarted ? { day: prev.day, earned: prev.total_earned } : { day: 1, earned: 0 };
  const since = prev ? prev.updated_at : anchorAt;
  const elapsedDays = Number.isFinite(since) && since > 0
    ? Math.ceil(Math.max(0, now - since) / 1000 / G.minDaySec)
    : G.firstSaveDays;
  const maxDay = base.day + 1 + Math.max(prev ? 0 : G.firstSaveDays, elapsedDays);
  const d = Math.max(1, Math.min(day, maxDay));
  const e = Math.max(0, Math.min(totalEarned, base.earned + (d - base.day + 1) * perDay));
  return { day: d, totalEarned: e };
}

export async function upsertTycoonSave(db, memberId, payload, now = Date.now(), {
  allowEarlyTitle = true, allowBetaTitle = true, seasonKey = seasonKeyAt(now), prev = undefined, anchorAt = null, guard = null,
} = {}) {
  await ensureTycoonTable(db);
  const shopName = cleanText(payload.shopName, "길모퉁이 PC방", 14);
  const ownerName = cleanText(payload.ownerName, "사장님", 12);
  const avatar = typeof payload.avatar === "string" && /^[0-9a-f]{6}([0-9a-f]{2})?$/i.test(payload.avatar) ? payload.avatar.toLowerCase() : "000000";
  const stateJson = sanitizeStateJson(payload.stateJson);
  const meta = parseStateMeta(stateJson);
  // 명단에 없는 매장이 얼리 테스터 칭호를 달고 와도 랭킹에는 싣지 않는다
  // (파싱한 값으로 비교한다 — 원문 문자열 검사는 \\u 이스케이프로 피해 갈 수 있었다)
  const allowed = async (flag) => (typeof flag === "function" ? Boolean(await flag()) : Boolean(flag));
  if (meta.equippedTitle === EARLY_TESTER_TITLE && !(await allowed(allowEarlyTitle))) meta.equippedTitle = "";
  if (meta.equippedTitle === BETA_GRADUATE_TITLE && !(await allowed(allowBetaTitle))) meta.equippedTitle = "";
  if (SEASON_TITLE_RE.test(meta.equippedTitle)) {
    if (!(await seasonTitleAllowed(db, memberId, meta.equippedTitle))) meta.equippedTitle = "";
  } else if (meta.equippedTitle && !TITLE_ID_SET.has(meta.equippedTitle)) {
    meta.equippedTitle = ""; // 게임에 없는 이름(「운영자」 등)은 랭킹에 싣지 않는다
  }

  let level = clampInt(payload.level, 1, 99, 1);
  // v3: 잔고는 부채 한도(−500G)까지 음수가 될 수 있다
  const gold = clampInt(payload.gold, -9_999, 99_999_999, 500);
  const hearts = clampInt(payload.hearts, 0, 9_999_999, 30);
  let day = clampInt(payload.day, 1, 99999, 1);
  if (meta.parsedDay !== null && meta.parsedDay >= 1) day = Math.min(day, meta.parsedDay);
  if (meta.parsedLevel !== null && meta.parsedLevel >= 1) level = Math.min(level, meta.parsedLevel);

  const season = validSeasons.has(payload.season) ? payload.season : "spring";
  const repNum = Number(payload.reputation);
  const reputation = Number.isFinite(repNum) ? Math.round(Math.max(1, Math.min(5, repNum)) * 10) / 10 : 3.0;

  let totalEarned = clampInt(payload.totalEarned, 0, 999_999_999, 0);
  if (meta.parsedTotalEarned !== null && meta.parsedTotalEarned >= 0) {
    totalEarned = Math.min(totalEarned, meta.parsedTotalEarned);
  }
  // 닫은 가게가 벌었던 돈(meta.closedEarned)은 남은 가게 수와 따로 더한다. 안 그러면 가게를 닫아 수가 줄 때 랭킹이 깎인다 (12-19)
  const maxReasonableEarned = Math.max(50_000, day * 30_000 * meta.shops) + (meta.closedEarned || 0);
  totalEarned = Math.min(totalEarned, maxReasonableEarned);
  // 실제 흐른 시간으로 가능한 만큼만 (일차·누적 매출을 한 번에 부풀려 랭킹·시즌 순위에 오르는 것을 막는다)
  const before = prev === undefined
    ? await db.prepare(`SELECT day, total_earned, updated_at FROM cafe_tycoon_saves WHERE member_id = ?`).bind(memberId).first()
    : prev;
  ({ day, totalEarned } = clampRankProgress({ day, totalEarned }, before || null, now, anchorAt, meta.shops));

  // guard = 요청이 읽은 값({ updatedAt, restoredAt, resetAt }). 주면 「읽은 그대로일 때만」 쓴다 (12-11 검수: 읽고 → 검사 → 조건 없는 덮어쓰기라
  // 폰·PC 동시 저장이면 한쪽이, 관리자 되돌리기와 겹치면 되돌린 저장이 경고 없이 덮였다).
  //  · 행: updated_at·restored_at 이 읽은 값과 같을 때만 덮어쓴다. 읽을 때 행이 없었으면(updatedAt null) 새로 넣기만 한다(= NULL 은 늘 거짓).
  //  · 서버 전체 초기화: play_reset_at 이 읽은 값과 같을 때만. 초기화 직전에 시작된 요청이 지운 뒤에 써져 옛 저장이 살아남는 것을 막는다.
  // 못 썼으면 { conflict: true } — 이력도 남기지 않는다(스냅샷에 같은 조건).
  const g = guard
    ? { updatedAt: guard.updatedAt ?? null, restoredAt: Number(guard.restoredAt) || 0, resetAt: Number(guard.resetAt) || 0 }
    : null;
  const res = await db.batch([...saveHistoryStatements(db, memberId, now, "auto", g ? g.updatedAt : undefined), db.prepare(`INSERT INTO cafe_tycoon_saves (
      member_id, shop_name, owner_name, avatar, level, gold, hearts, day, season, reputation, total_earned, state_json, updated_at, save_version, equipped_title,
      season_key, season_base, first_saved_at
    )
    SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?
    WHERE ${g ? `COALESCE((SELECT CAST(value AS INTEGER) FROM cafe_tycoon_meta WHERE key = 'play_reset_at'), 0) = ?` : "true"}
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
      updated_at = excluded.updated_at,
      save_version = excluded.save_version,
      equipped_title = excluded.equipped_title,
      -- 새 매장(일차가 줄어듦)으로 누적 매출이 줄면 시즌 기준점을 0으로 (새 매장 매출은 이번 시즌에 그대로 센다).
      -- 일차는 그대로인데 매출만 잠깐 줄면 기준점을 지킨다. 0으로 두면 매출이 돌아왔을 때 시즌 매출이 누적 매출 전체로 커진다 (12-19)
      season_base = CASE WHEN cafe_tycoon_saves.season_key != excluded.season_key THEN cafe_tycoon_saves.total_earned
        WHEN excluded.total_earned < cafe_tycoon_saves.season_base AND excluded.day < cafe_tycoon_saves.day THEN 0
        ELSE cafe_tycoon_saves.season_base END,
      season_key = excluded.season_key${g ? `,
      -- 되돌린 저장을 불러온 기기가 그 위에 저장했다: 「확인됨」으로 바꾼다(음수). 새 매장 저장은 다시 받고, 되돌리기 전 저장을 든 기기는 계속 막는다
      restored_at = -ABS(cafe_tycoon_saves.restored_at)
      WHERE cafe_tycoon_saves.updated_at = ? AND cafe_tycoon_saves.restored_at = ?` : ""}`)
    .bind(
      memberId, shopName, ownerName, avatar, level, gold, hearts, day, season, reputation,
      totalEarned, stateJson, now, meta.saveVersion, meta.equippedTitle, seasonKey, now,
      ...(g ? [g.resetAt, g.updatedAt, g.restoredAt] : []),
    )]);
  if (g && res?.at(-1)?.meta?.changes === 0) return { conflict: true };
  seasonRankTouched(db, memberId, totalEarned);

  return { shopName, ownerName, avatar, level, gold, hearts, day, season, reputation, totalEarned, updatedAt: now };
}

export async function resetTycoonSave(db, memberId) {
  await ensureTycoonTable(db);
  // 가게에 딸려 이 유저를 가리키는 줄도 지운다 (12-11 검수 1-15: 시즌 결과에 가게·사장 이름이 남았다).
  // 지우는 것: 시즌 결과, 공동 목표 기여, 오늘 받은 배틀 상대 목록. 표가 아직 없을 수 있어 먼저 걸러 낸다(묶음 안에서 없는 표를 건드리면 전체 실패).
  // 남기는 것: 배틀 전적(cafe_esports_battles) — 이름 없이 해시·전력·점수뿐이고 상대 가게의 승패 기록이기도 하다. 가게가 없으면 순위에는 안 나온다.
  // 오락기 순위·대국은 다른 기기 토큰(corner-cafe-member)으로 적혀 여기서 찾을 수 없고, 건의는 운영 기록이라 남긴다
  await db.batch(forgetMembersStatements(db, [memberId], await existingTables(db)));
  forgetListCaches(db);
  // 서버 초기화 때 남긴 저장 백업(0시 베타·10시 조금 열린 기간)에서도 지운다 (표는 초기화 뒤에만 생긴다)
  for (const table of [LAUNCH_BACKUP_TABLE, OPEN_BACKUP_TABLE]) {
    try {
      await db.prepare(`DELETE FROM ${table} WHERE member_id = ?`).bind(memberId).run();
    } catch (err) {
      if (!/no such table/i.test(String(err?.message || err))) throw err;
    }
  }
}

async function existingTables(db) {
  const have = await db.prepare(`SELECT name FROM sqlite_master WHERE type = 'table'`).bind().all();
  return new Set((have?.results || []).map((r) => r.name));
}

/**
 * 유저 여럿의 가게 데이터를 지우는 문장들 (한 batch 로 묶어 전부 되거나 전부 안 되게).
 * 「저장 데이터 완전 초기화」(유저가 직접)와 휴면 가게 정리(1년 미접속)가 같은 범위를 지운다.
 * staleBefore 를 주면 가게 저장은 그 시각보다 오래된 것만 지운다 (정리 직전에 돌아온 유저의 새 저장은 살린다).
 * 표가 아직 없을 수 있어 existing 으로 먼저 걸러 낸다(묶음 안에서 없는 표를 건드리면 전체 실패).
 */
function forgetMembersStatements(db, ids, existing, staleBefore = null) {
  const marks = ids.map(() => "?").join(", ");
  // staleBefore 가 있으면 나머지 표도 「가게 저장이 실제로 지워진 유저」만 (batch 는 차례대로 돌아 앞 DELETE 결과가 보인다).
  // 대상을 고른 뒤 정리 전에 돌아와 저장한 유저의 이력·시즌 기록이 지워지지 않게 (12-14 검수)
  const gone = (col) => (staleBefore === null ? `${col} IN (${marks})` : `(${col} IN (${marks}) AND ${col} NOT IN (SELECT member_id FROM cafe_tycoon_saves))`);
  const stmts = [
    staleBefore === null
      ? db.prepare(`DELETE FROM cafe_tycoon_saves WHERE member_id IN (${marks})`).bind(...ids)
      : db.prepare(`DELETE FROM cafe_tycoon_saves WHERE member_id IN (${marks}) AND updated_at < ?`).bind(...ids, staleBefore),
    // 개인정보 삭제이므로 되돌리기 이력도 함께 지운다
    db.prepare(`DELETE FROM cafe_tycoon_save_history WHERE ${gone("member_id")}`).bind(...ids),
    // 관리자 작업 기록은 「언제 무슨 작업이 있었는지」만 남기고 이 유저를 가리키는 값은 비운다
    db.prepare(`UPDATE cafe_admin_actions SET member_id = '', from_id = '', shop_name = '', owner_name = '', detail = ''
      WHERE ${gone("member_id")} OR ${gone("from_id")}`).bind(...ids, ...ids),
  ];
  for (const table of ["cafe_season_results", "cafe_coop_contrib"]) {
    if (existing.has(table)) stmts.push(db.prepare(`DELETE FROM ${table} WHERE ${gone("member_id")}`).bind(...ids));
  }
  if (existing.has("cafe_esports_offers")) {
    stmts.push(db.prepare(`DELETE FROM cafe_esports_offers WHERE ${gone("attacker")} OR ${gone("defender")}`).bind(...ids, ...ids));
  }
  return stmts;
}

/**
 * 휴면 가게 정리 (2026-12-13 사용자 결정 「법대로」: 1년 미이용이면 정리, 30일 전 안내). 개인정보처리방침 제3조.
 *  · 기준: 서버 가게 저장의 마지막 저장 시각(updated_at). 게임을 켜면 바로 저장되므로 「마지막 접속」과 같다.
 *  · 범위: 「저장 데이터 완전 초기화」와 같다(가게·저장 이력·시즌 결과·공동 목표 기여·배틀 상대 목록, 관리자 기록의 이름).
 *    남기는 것: 베타 참여 명단(cafe_early_testers)·약관 동의 기록(legal_consents)·건의함. 기기에만 있는 저장은 서버가 건드릴 수 없다.
 *  · 서버 초기화 백업 표(0시·10시)의 1년 넘은 줄도 같이 지운다.
 *  · 시각: 날마다 한 번, 그날 첫 게임 요청이 batch 만큼 지운다(남으면 다음 요청이 이어서). 방침 시행일(startAt) 전에는 아무것도 안 한다.
 */
export const DORMANT = Object.freeze({
  idleMs: 365 * 86_400_000,
  noticeMs: 30 * 86_400_000,
  everyMs: 86_400_000,
  batch: 40, //            한 번에 지우는 가게 수 (D1 문장 하나의 바인딩 한도 100 안: OR 두 번 = 80)
  startAt: Date.UTC(2026, 11, 20, 15, 0, 0), // 2026-12-21 00:00 KST — 개인정보처리방침 개정 시행일
});
const DORMANT_SWEEP_KEY = "dormant_sweep_at";
const DORMANT_LIST_MAX = 30;
const DORMANT_LAST_KEY = "dormant_last"; // "시각:지운 수" — 관리자 화면에 보여 준다
let dormantCheckedAt = 0; // 이 인스턴스가 마지막으로 확인한 시각 (매 요청마다 DB를 두드리지 않게)

/** 정리할 차례가 됐으면 한 batch 정리하고 지운 가게 수를 돌려준다. 다른 요청이 잡았거나 차례가 아니면 0 */
export async function sweepDormantSaves(db, now = Date.now(), { startAt = DORMANT.startAt } = {}) {
  if (!db || now < startAt) return 0;
  if (now - dormantCheckedAt < 10 * 60_000) return 0;
  dormantCheckedAt = now;
  await ensureTycoonTable(db);
  // 하루에 한 요청만: 마지막 정리 시각이 하루 넘게 지났을 때만 바꿔 넣고, 바꾼 쪽이 정리한다
  const claim = await db.prepare(`INSERT INTO cafe_tycoon_meta (key, value) VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value WHERE CAST(cafe_tycoon_meta.value AS INTEGER) <= ?`)
    .bind(DORMANT_SWEEP_KEY, String(now), now - DORMANT.everyMs).run();
  if (!(claim?.meta?.changes > 0)) return 0;
  const cutoff = now - DORMANT.idleMs;
  const { results } = await db.prepare(`SELECT member_id FROM cafe_tycoon_saves WHERE updated_at < ? ORDER BY updated_at ASC LIMIT ?`)
    .bind(cutoff, DORMANT.batch).all();
  const ids = (results || []).map((r) => r.member_id);
  let removed = 0;
  if (ids.length) {
    const stmts = forgetMembersStatements(db, ids, await existingTables(db), cutoff);
    const res = await db.batch(stmts);
    removed = Number(res?.[0]?.meta?.changes) || 0;
    forgetListCaches(db);
  }
  for (const table of [LAUNCH_BACKUP_TABLE, OPEN_BACKUP_TABLE]) {
    try {
      await db.prepare(`DELETE FROM ${table} WHERE updated_at < ?`).bind(cutoff).run();
    } catch (err) {
      if (!/no such table/i.test(String(err?.message || err))) throw err;
    }
  }
  // 오락기 순위표: 1년 넘게 점수를 안 낸 기기의 줄 (기기 토큰이라 가게와 묶을 수 없어 따로, 12-14 검수)
  try {
    await db.prepare(`DELETE FROM cafe_leaderboard WHERE COALESCE(seen_at, updated_at) < ?`).bind(cutoff).run();
  } catch (err) {
    if (!/no such (table|column)/i.test(String(err?.message || err))) throw err;
  }
  // 한 batch 를 꽉 채웠으면 남은 게 있을 수 있다: 다음 요청(이 인스턴스는 10분 뒤)이 바로 이어서 하게 차례를 돌려놓는다
  const statements = [db.prepare(`INSERT INTO cafe_tycoon_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`)
    .bind(DORMANT_LAST_KEY, `${now}:${removed}`)];
  if (ids.length >= DORMANT.batch) {
    statements.push(db.prepare(`UPDATE cafe_tycoon_meta SET value = ? WHERE key = ?`).bind(String(now - DORMANT.everyMs), DORMANT_SWEEP_KEY));
  }
  await db.batch(statements);
  return removed;
}

/** 관리자 화면용: 30일 안에 정리될 가게 수, 이미 1년 지난(다음 정리 때 지워질) 가게 수, 마지막 정리 */
export async function dormantSummary(db, now = Date.now()) {
  await ensureTycoonTable(db);
  const cutoff = now - DORMANT.idleMs;
  const row = await db.prepare(`SELECT
      SUM(CASE WHEN updated_at < ? THEN 1 ELSE 0 END) AS due,
      SUM(CASE WHEN updated_at >= ? AND updated_at < ? THEN 1 ELSE 0 END) AS soon
    FROM cafe_tycoon_saves`).bind(cutoff, cutoff, cutoff + DORMANT.noticeMs).first();
  const last = await db.prepare(`SELECT value FROM cafe_tycoon_meta WHERE key = ?`).bind(DORMANT_LAST_KEY).first();
  const [at, count] = String(last?.value || "").split(":").map(Number);
  // 곧 정리될 가게(오래된 순, 최대 listMax) — 관리자가 눈으로 확인만 한다
  const { results } = await db.prepare(`SELECT shop_name, owner_name, level, updated_at FROM cafe_tycoon_saves
    WHERE updated_at < ? ORDER BY updated_at ASC LIMIT ?`).bind(cutoff + DORMANT.noticeMs, DORMANT_LIST_MAX).all();
  return {
    due: Number(row?.due) || 0, soon: Number(row?.soon) || 0, lastAt: at > 0 ? at : 0, lastRemoved: Number(count) || 0,
    list: (results || []).map((r) => ({ ...r, removeAt: Number(r.updated_at) + DORMANT.idleMs })),
  };
}

/** 테스트 전용: 인스턴스 기억(10분 간격) 비우기 */
export function resetDormantMemoryForTest() {
  dormantCheckedAt = 0;
}

/**
 * 관리자 작업 기록 (2026-12-09): 「가게 저장 옮기기」·「세이브 되돌리기」를 실행할 때마다 한 줄.
 * 작업과 같은 batch 에 넣어, 작업만 되고 기록이 빠지는 일이 없게 한다. keepMs 지난 줄은 다음 기록 때 지운다.
 * 관리자 계정은 비밀번호 하나라 「누가」는 남기지 않는다. 기기 ID 원문은 서버에 없으므로 해시만 남는다.
 */
export const ADMIN_ACTIONS = Object.freeze({ keepMs: 180 * 86_400_000, listMax: 30 });
const ADMIN_ACTIONS_TABLE_SQL = `CREATE TABLE IF NOT EXISTS cafe_admin_actions (
  id INTEGER PRIMARY KEY,
  at INTEGER NOT NULL,
  action TEXT NOT NULL,
  member_id TEXT NOT NULL,
  from_id TEXT NOT NULL,
  shop_name TEXT NOT NULL,
  owner_name TEXT NOT NULL,
  detail TEXT NOT NULL
)`;
/**
 * 저장 거절 이유별 횟수 (12-14 사용자 「순위가 안 바뀌는 것 같아」 → 관리자 화면에서 바로 확인).
 * cafe_tycoon_meta 에 「save_reject:한국 날짜:이유」 = 횟수로 센다. 거절될 때만 한 번 써서 정상 저장에는 부담이 없다.
 * client_size 는 서버까지 오지 않고 기기에서 건너뛴 큰 저장(기기가 하루 한 번쯤 알려 줌). 가장 큰 크기는 「save_reject_max:날짜」.
 */
export const SAVE_REJECT = Object.freeze({
  keepDays: 7,
  reasons: Object.freeze([
    { id: "size", label: "크기 초과 (서버)", hint: "서버 한도를 넘는 저장이 왔어요" },
    { id: "client_size", label: "크기 초과 (기기)", hint: "기기가 한도를 넘어 보내지 않았어요" },
    { id: "stale", label: "다른 기기 충돌", hint: "다른 기기가 더 최근에 저장했어요. 어느 쪽을 쓸지 고를 때까지 멈춰요" },
    { id: "restored", label: "되돌린 저장 대기", hint: "관리자가 되돌린 저장을 아직 안 불러온 기기예요" },
    { id: "reset", label: "초기화 전 저장", hint: "서버 초기화 전에 만든 옛 저장이에요" },
    { id: "rate_limit", label: "너무 잦은 요청", hint: "같은 주소에서 1분 한도를 넘었어요" },
    { id: "busy", label: "초기화 진행 중", hint: "서버 초기화를 하는 동안 잠깐 막혔어요" },
    { id: "server", label: "서버 오류", hint: "저장하다 서버에서 오류가 났어요" },
  ]),
});
const SAVE_REJECT_IDS = new Set(SAVE_REJECT.reasons.map((r) => r.id));
function kstDay(ms) {
  return new Date((Number(ms) || 0) + KST_MS).toISOString().slice(0, 10);
}
/**
 * 거절 세기. 요청마다 바로 쓰지 않고 인스턴스 메모리에 모았다가 10초에 한 번 더해 쓴다
 * (12-14 재검수: 큰 본문·429 홍수가 요청마다 D1 쓰기를 늘리지 않게). 실패해도 응답에는 영향이 없다.
 */
const SAVE_REJECT_FLUSH_MS = 10_000;
const rejectPending = new WeakMap(); // db → { counts: Map(키 → 수), max: Map(날짜 → 글자 수), flushedAt }
function pendingOf(db) {
  let p = rejectPending.get(db);
  if (!p) rejectPending.set(db, (p = { counts: new Map(), max: new Map(), flushedAt: 0 }));
  return p;
}
export async function recordSaveReject(db, reason, now = Date.now(), { chars = 0 } = {}) {
  if (!db || !SAVE_REJECT_IDS.has(reason)) return;
  const p = pendingOf(db);
  const day = kstDay(now);
  const key = `save_reject:${day}:${reason}`;
  if (p.counts.size < 200 || p.counts.has(key)) p.counts.set(key, (p.counts.get(key) || 0) + 1);
  const n = Math.max(0, Math.min(10_000_000, Math.round(Number(chars) || 0)));
  if (n > (p.max.get(day) || 0)) p.max.set(day, n);
  if (now - p.flushedAt >= SAVE_REJECT_FLUSH_MS) await flushSaveRejects(db, now);
}
/** 모아 둔 거절 수를 D1에 더한다 (관리자 화면을 그리기 전에도 부른다) */
export async function flushSaveRejects(db, now = Date.now()) {
  const p = pendingOf(db);
  p.flushedAt = now;
  if (!p.counts.size && !p.max.size) return;
  const counts = [...p.counts], max = [...p.max];
  p.counts.clear();
  p.max.clear();
  try {
    await ensureTycoonTable(db); // 본문이 너무 커서 표를 만들기 전에 거절된 첫 요청도 셀 수 있게
    const oldest = kstDay(now - SAVE_REJECT.keepDays * 86_400_000);
    const stmts = counts.map(([key, add]) => db.prepare(`INSERT INTO cafe_tycoon_meta (key, value) VALUES (?, ?)
        ON CONFLICT(key) DO UPDATE SET value = CAST(CAST(cafe_tycoon_meta.value AS INTEGER) + CAST(excluded.value AS INTEGER) AS TEXT)`).bind(key, String(add)));
    for (const [day, n] of max) {
      if (n > 0) stmts.push(db.prepare(`INSERT INTO cafe_tycoon_meta (key, value) VALUES (?, ?)
        ON CONFLICT(key) DO UPDATE SET value = excluded.value WHERE CAST(cafe_tycoon_meta.value AS INTEGER) < CAST(excluded.value AS INTEGER)`)
        .bind(`save_reject_max:${day}`, String(n)));
    }
    // 지난 기록은 쓸 때 같이 정리한다 (날짜가 글자 순서와 같다)
    stmts.push(db.prepare(`DELETE FROM cafe_tycoon_meta WHERE (key >= 'save_reject:' AND key < ?) OR (key >= 'save_reject_max:' AND key < ?)`)
      .bind(`save_reject:${oldest}`, `save_reject_max:${oldest}`));
    await db.batch(stmts);
  } catch (err) {
    console.error("save reject count failed", err instanceof Error ? err.message : "err");
  }
}
/** 기기가 알린 「크기 때문에 안 보냄」은 기기마다 하루 한 번만 센다 (아무 ID로 숫자를 부풀리지 못하게) */
const skipSeen = new Set();
/** 관리자 화면용: 최근 keepDays 일, 날짜마다 { date, counts: { 이유: 횟수 }, maxChars } (최근 날짜 먼저) */
export async function saveRejectSummary(db, now = Date.now()) {
  await ensureTycoonTable(db);
  await flushSaveRejects(db, now);
  const { results } = await db.prepare(`SELECT key, value FROM cafe_tycoon_meta WHERE key >= 'save_reject' AND key < 'save_rejecu'`).bind().all();
  const days = new Map();
  for (let i = 0; i < SAVE_REJECT.keepDays; i++) {
    const date = kstDay(now - i * 86_400_000);
    days.set(date, { date, counts: {}, maxChars: 0 });
  }
  for (const r of results || []) {
    const m = /^save_reject(_max)?:(\d{4}-\d{2}-\d{2})(?::([a-z_]+))?$/.exec(String(r.key));
    const d = m && days.get(m[2]);
    if (!d) continue;
    if (m[1]) d.maxChars = Number(r.value) || 0;
    else if (SAVE_REJECT_IDS.has(m[3])) d.counts[m[3]] = Number(r.value) || 0;
  }
  return [...days.values()];
}

/** ms → "12/09 14:30" (한국 시각) */
function kstStamp(ms) {
  const d = new Date((Number(ms) || 0) + KST_MS);
  const p = (n) => String(n).padStart(2, "0");
  return `${p(d.getUTCMonth() + 1)}/${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
}
const won = (v) => (Number(v) || 0).toLocaleString("ko-KR");

function adminActionStatements(db, now, action, row) {
  return [
    db.prepare(`INSERT INTO cafe_admin_actions (at, action, member_id, from_id, shop_name, owner_name, detail)
      VALUES (?, ?, ?, ?, ?, ?, ?)`).bind(now, action, row.memberId, row.fromId || "",
      String(row.shopName ?? ""), String(row.ownerName ?? ""), String(row.detail ?? "").slice(0, 300)),
    db.prepare(`DELETE FROM cafe_admin_actions WHERE at < ?`).bind(now - ADMIN_ACTIONS.keepMs),
  ];
}

/**
 * 관리자 화면 목록 (최근 순). 관리자 화면을 열 때마다 불리므로 표 만들기(ensureTycoonTable)를 돌리지 않는다 —
 * 표는 마이그레이션 0026 이나 첫 옮기기·되돌리기가 만들고, 아직 없으면 빈 목록.
 */
export async function listAdminActions(db) {
  try {
    const { results } = await db.prepare(`SELECT id, at, action, member_id, from_id, shop_name, owner_name, detail
      FROM cafe_admin_actions ORDER BY at DESC, id DESC LIMIT ?`).bind(ADMIN_ACTIONS.listMax).all();
    return results || [];
  } catch (error) {
    if (/no such table/i.test(String(error?.message))) return [];
    throw error;
  }
}

/**
 * 관리자 「가게 저장 옮기기」: 브라우저 데이터를 지워 기기 ID를 잃은 테스터의 가게를 되찾아 준다.
 * 테스터가 새로 연 임시 가게(새 기기 ID)에 옛 가게 저장을 옮긴다. 관리자 화면(lib/invite-gate.ts)에서만 부른다.
 */
export const SAVE_MOVE = Object.freeze({ nameMax: 40, listMax: 10 });
const memberIdRe = /^[a-f0-9]{64}$/;

/** 가게 이름이 정확히 같은 저장 목록 (최근 저장 순). 기기 ID 원문은 서버에 없으므로 해시만 돌려준다 */
export async function findTycoonSavesByShop(db, shopName) {
  const name = String(shopName ?? "").trim().slice(0, SAVE_MOVE.nameMax);
  if (!name) return [];
  await ensureTycoonTable(db);
  const { results } = await db.prepare(`SELECT member_id, shop_name, owner_name, level, day, total_earned, updated_at
    FROM cafe_tycoon_saves WHERE shop_name = ? ORDER BY updated_at DESC LIMIT ?`).bind(name, SAVE_MOVE.listMax).all();
  return results || [];
}

/**
 * fromId 의 저장을 toId(테스터의 새 기기)로 옮긴다. toId 의 임시 저장은 지운다.
 * updated_at 을 지금으로 올려 테스터 화면에 「그 가게 불러오기」 안내가 뜨게 한다(cloudDecision "newer").
 */
export async function moveTycoonSave(db, fromId, toId, now = Date.now()) {
  if (!memberIdRe.test(String(fromId)) || !memberIdRe.test(String(toId))) return { error: "id" };
  if (fromId === toId) return { error: "same" };
  await ensureTycoonTable(db);
  const [from, to] = await Promise.all([
    db.prepare(`SELECT member_id, shop_name, owner_name, level, day FROM cafe_tycoon_saves WHERE member_id = ?`).bind(fromId).first(),
    db.prepare(`SELECT member_id, shop_name, owner_name, level, day FROM cafe_tycoon_saves WHERE member_id = ?`).bind(toId).first(),
  ]);
  if (!from || !to) return { error: "missing" };
  // 가게에 딸린 기록(시즌 순위·공동 목표 기여·유저 배틀)도 따라간다. 옛 ID에 남으면 시즌 칭호가 빠지고 배틀 승수가 사라지고
  // 공동 목표가 두 번 세진다 (12-11 검수). 표가 아직 없을 수 있고, 묶음 안에서 없는 표를 건드리면 전체가 실패하므로 먼저 걸러 낸다
  const have = await db.prepare(`SELECT name FROM sqlite_master WHERE type = 'table'`).bind().all();
  const existing = new Set((have?.results || []).map((r) => r.name));
  const follow = [];
  // 임시 가게 쪽 기록은 임시 저장과 함께 버린다 (같은 키가 겹치지 않게 먼저 지운다)
  for (const table of ["cafe_season_results", "cafe_coop_contrib"]) {
    if (!existing.has(table)) continue;
    follow.push(
      db.prepare(`DELETE FROM ${table} WHERE member_id = ?`).bind(toId),
      db.prepare(`UPDATE ${table} SET member_id = ? WHERE member_id = ?`).bind(toId, fromId),
    );
  }
  if (existing.has("cafe_esports_battles")) {
    follow.push(
      // 임시 가게의 배틀은 버린다. 그러면 (도전자, 날짜, 상대) 유일 색인에 걸릴 줄은 두 가게가 서로 싸운 것뿐인데, 한 가게가 되므로 그것도 버린다
      db.prepare(`DELETE FROM cafe_esports_battles WHERE attacker = ? OR defender = ?`).bind(toId, toId),
      db.prepare(`UPDATE cafe_esports_battles SET attacker = ? WHERE attacker = ?`).bind(toId, fromId),
      db.prepare(`UPDATE cafe_esports_battles SET defender = ? WHERE defender = ?`).bind(toId, fromId),
    );
  }
  // 오늘 받은 상대 목록(하루짜리)은 옮기지 않고 지운다 — 다음에 목록을 열면 새로 뽑힌다
  if (existing.has("cafe_esports_offers")) {
    follow.push(db.prepare(`DELETE FROM cafe_esports_offers WHERE attacker IN (?, ?) OR defender IN (?, ?)`).bind(fromId, toId, fromId, toId));
  }
  await db.batch([
    ...adminActionStatements(db, now, "move", {
      memberId: toId, fromId, shopName: from.shop_name, ownerName: from.owner_name,
      detail: `레벨 ${Number(from.level) || 0} · ${Number(from.day) || 0}일차 가게를 옮김. 지운 임시 가게: 「${to.shop_name}」 ${to.owner_name} · 레벨 ${Number(to.level) || 0} · ${Number(to.day) || 0}일차`,
    }),
    db.prepare(`DELETE FROM cafe_tycoon_saves WHERE member_id = ?`).bind(toId),
    db.prepare(`UPDATE cafe_tycoon_saves SET member_id = ?, updated_at = ?, restored_at = 0 WHERE member_id = ?`).bind(toId, now, fromId),
    // 되돌리기 이력도 가게를 따라간다 (임시 가게 이력은 버린다)
    db.prepare(`DELETE FROM cafe_tycoon_save_history WHERE member_id = ?`).bind(toId),
    db.prepare(`UPDATE cafe_tycoon_save_history SET member_id = ? WHERE member_id = ?`).bind(toId, fromId),
    // 옛 기기 ID로 발급돼 아직 안 쓴 연결 코드는 주인이 없어졌으므로 지운다
    db.prepare(`DELETE FROM cafe_device_links WHERE member_id = ?`).bind(fromId),
    ...follow,
  ]);
  forgetListCaches(db);
  return { ok: true };
}

/**
 * 세이브 이력 (2026-12-09): 유저 한 명만 예전 시점으로 되돌린다. 관리자 화면 「세이브 되돌리기」(lib/invite-gate.ts)에서 쓴다.
 * 저장할 때 덮어쓰기 직전 행을 유저마다 everyMs 에 한 번 남긴다. recentMs 안은 전부, keepMs 까지는 하루(한국 날짜) 1개, 그 뒤는 지운다.
 * 서버 전체 되돌리기는 D1 Time Travel 로 한다 (docs/rollback-runbook.md).
 */
// 무료 D1(500MB) 에 맞춰 1시간에 한 번 (12-10, 30분일 때는 유저당 이력이 두 배였다)
export const SAVE_HISTORY = Object.freeze({ everyMs: 60 * 60_000, recentMs: 24 * 3_600_000, keepMs: 7 * 86_400_000, listMax: 80 });
const SAVE_HISTORY_COLS = `shop_name, owner_name, avatar, level, gold, hearts, day, season, reputation, total_earned, state_json`;
const SAVE_HISTORY_TABLE_SQL = `CREATE TABLE IF NOT EXISTS cafe_tycoon_save_history (
  id INTEGER PRIMARY KEY,
  member_id TEXT NOT NULL,
  taken_at INTEGER NOT NULL,
  reason TEXT NOT NULL,
  shop_name TEXT NOT NULL,
  owner_name TEXT NOT NULL,
  avatar TEXT NOT NULL,
  level INTEGER NOT NULL,
  gold INTEGER NOT NULL,
  hearts INTEGER NOT NULL,
  day INTEGER NOT NULL,
  season TEXT NOT NULL,
  reputation REAL NOT NULL,
  total_earned INTEGER NOT NULL,
  state_json TEXT NOT NULL,
  saved_at INTEGER NOT NULL,
  save_version INTEGER NOT NULL,
  equipped_title TEXT NOT NULL,
  first_saved_at INTEGER NOT NULL
)`;

/**
 * 지금 행을 이력에 남기는 문장 2개 (스냅샷 + 정리). reason "auto" 는 everyMs 안에 이미 남긴 게 있으면 건너뛴다.
 * 정리는 방금 스냅샷을 남긴 때(taken_at = now)만 돈다 — 저장마다 지우기를 돌리지 않게.
 */
function saveHistoryStatements(db, memberId, now, reason, ifUpdatedAt = undefined) {
  let throttle = reason === "auto"
    ? ` AND NOT EXISTS (SELECT 1 FROM cafe_tycoon_save_history h WHERE h.member_id = ? AND h.taken_at > ?)`
    : "";
  const snapBinds = reason === "auto" ? [now, reason, memberId, memberId, now - SAVE_HISTORY.everyMs] : [now, reason, memberId];
  // 조건부 저장: 읽은 행 그대로일 때만 남긴다 (경합에서 져 저장이 안 되는데 이력만 남지 않게)
  if (ifUpdatedAt !== undefined) {
    throttle += ` AND updated_at = ?`;
    snapBinds.push(ifUpdatedAt);
  }
  return [
    db.prepare(`INSERT INTO cafe_tycoon_save_history (
        member_id, taken_at, reason, ${SAVE_HISTORY_COLS}, saved_at, save_version, equipped_title, first_saved_at
      )
      SELECT member_id, ?, ?, ${SAVE_HISTORY_COLS}, updated_at, save_version, equipped_title, first_saved_at
      FROM cafe_tycoon_saves WHERE member_id = ?${throttle}`).bind(...snapBinds),
    db.prepare(`DELETE FROM cafe_tycoon_save_history
      WHERE member_id = ?
        AND EXISTS (SELECT 1 FROM cafe_tycoon_save_history n WHERE n.member_id = ? AND n.taken_at = ?)
        AND (taken_at < ? OR (taken_at < ? AND id NOT IN (
          SELECT MAX(id) FROM cafe_tycoon_save_history d
          WHERE d.member_id = ? AND d.taken_at < ?
          GROUP BY (d.taken_at + ${KST_MS}) / 86400000
        )))`).bind(
      memberId, memberId, now,
      now - SAVE_HISTORY.keepMs, now - SAVE_HISTORY.recentMs,
      memberId, now - SAVE_HISTORY.recentMs,
    ),
  ];
}

/** 관리자 검색: 가게 이름 일부 또는 사장 이름이 같은 저장 (최근 저장 순). LIKE 특수문자는 글자 그대로 찾는다 */
export async function searchTycoonSaves(db, query) {
  const q = String(query ?? "").trim().slice(0, SAVE_MOVE.nameMax);
  if (!q) return [];
  await ensureTycoonTable(db);
  const like = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  const { results } = await db.prepare(`SELECT member_id, shop_name, owner_name, level, gold, day, total_earned, updated_at
    FROM cafe_tycoon_saves WHERE shop_name LIKE ? ESCAPE '\\' OR owner_name = ?
    ORDER BY updated_at DESC LIMIT ?`).bind(like, q, SAVE_MOVE.listMax).all();
  return results || [];
}

/** 한 유저의 이력 목록 (최근 순). state_json 은 무거우니 빼고 고르는 데 필요한 값만 */
export async function listTycoonSaveHistory(db, memberId) {
  if (!memberIdRe.test(String(memberId))) return [];
  await ensureTycoonTable(db);
  const { results } = await db.prepare(`SELECT id, taken_at, reason, saved_at, shop_name, level, gold, hearts, day, total_earned
    FROM cafe_tycoon_save_history WHERE member_id = ? ORDER BY taken_at DESC, id DESC LIMIT ?`)
    .bind(memberId, SAVE_HISTORY.listMax).all();
  return results || [];
}

/**
 * 이력 하나로 그 유저의 저장을 되돌린다. 되돌리기 직전 상태도 이력(reason "restore")에 남겨 다시 되돌릴 수 있다.
 * updated_at 을 지금으로 올린다 — 그래야 ① 유저 화면에 「서버에 더 최신 가게 → 불러오기」가 뜨고
 * ② 망가진 저장을 들고 있는 기기가 옛 baseAt 으로 다시 덮어쓰려 하면 "stale" 로 거절된다.
 * 시즌 순위는 되돌린 누적 매출 기준으로 기준점을 낮춰, 되돌리기로 이번 시즌 매출이 부풀지 않게 한다.
 */
export async function restoreTycoonSave(db, memberId, historyId, now = Date.now()) {
  const id = Number(historyId);
  if (!memberIdRe.test(String(memberId)) || !Number.isSafeInteger(id) || id <= 0) return { error: "id" };
  await ensureTycoonTable(db);
  const [snap, cur] = await Promise.all([
    db.prepare(`SELECT id, shop_name, owner_name, level, gold, day, saved_at FROM cafe_tycoon_save_history WHERE id = ? AND member_id = ?`).bind(id, memberId).first(),
    db.prepare(`SELECT level, gold, day FROM cafe_tycoon_saves WHERE member_id = ?`).bind(memberId).first(),
  ]);
  if (!snap) return { error: "missing" };
  const brief = (r) => `레벨 ${Number(r.level) || 0} · 골드 ${won(r.gold)} · ${Number(r.day) || 0}일차`;
  await db.batch([
    ...adminActionStatements(db, now, "restore", {
      memberId, shopName: snap.shop_name, ownerName: snap.owner_name,
      detail: `${cur ? brief(cur) : "저장 없음"} → ${brief(snap)} (${kstStamp(snap.saved_at)} 저장분)`,
    }),
    ...saveHistoryStatements(db, memberId, now, "restore"),
    db.prepare(`INSERT INTO cafe_tycoon_saves (
        member_id, ${SAVE_HISTORY_COLS}, updated_at, save_version, equipped_title, season_key, season_base, first_saved_at, restored_at
      )
      SELECT member_id, ${SAVE_HISTORY_COLS}, ?, save_version, equipped_title, '', 0, first_saved_at, ?
      FROM cafe_tycoon_save_history WHERE id = ? AND member_id = ?
      ON CONFLICT(member_id) DO UPDATE SET
        shop_name = excluded.shop_name, owner_name = excluded.owner_name, avatar = excluded.avatar,
        level = excluded.level, gold = excluded.gold, hearts = excluded.hearts, day = excluded.day,
        season = excluded.season, reputation = excluded.reputation, total_earned = excluded.total_earned,
        state_json = excluded.state_json, updated_at = excluded.updated_at, save_version = excluded.save_version,
        equipped_title = excluded.equipped_title,
        -- 「관리자가 되돌림」 플래그: 이 시각 이후 저장을 본 적 없는 기기는 강제 저장(「이 기기 걸로 계속」)도 거절한다
        restored_at = excluded.restored_at,
        season_base = MIN(cafe_tycoon_saves.season_base, excluded.total_earned)`).bind(now, now, id, memberId),
  ]);
  forgetListCaches(db);
  return { ok: true };
}

/**
 * 저장 행의 restored_at 플래그 → 되돌린 시각 (없으면 null). 양수 = 되돌린 뒤 아직 아무 기기도 그 위에 저장하지 않음.
 * 음수 = 「확인됨」: 되돌린 저장을 불러온 기기가 그 위에 저장했다 (화면에는 더 알리지 않는다 → null).
 */
export function restoredAtOf(row) {
  const at = Number(row?.restored_at);
  return Number.isFinite(at) && at > 0 ? at : null;
}
/** 확인 여부와 상관없이 되돌린 시각 (없으면 null) */
export function restoreFloorOf(row) {
  const at = Math.abs(Number(row?.restored_at));
  return Number.isFinite(at) && at > 0 ? at : null;
}
/**
 * 이 저장 요청을 되돌리기 때문에 막아야 하는가 (force 여도 막는다).
 *  · baseAt 이 되돌린 시각보다 이르다 = 되돌리기 전(망가진) 저장을 든 기기 → 확인 뒤에도 계속 막는다.
 *  · baseAt 이 없다 → 확인 전에는 막고, 확인 뒤에는 받는다. 폐업 뒤 새 매장 저장은 baseAt 없이 오는데,
 *    예전엔 restored_at 이 영영 남아 한 번 되돌린 가게는 새 매장을 열면 클라우드 저장이 계속 409 였다 (12-11 검수).
 */
export function saveBlockedByRestore(row, baseAt) {
  const floor = restoreFloorOf(row);
  if (floor === null) return false;
  if (Number.isFinite(baseAt)) return baseAt < floor;
  return restoredAtOf(row) !== null;
}
/** 오락기·대전 등 다른 API 도 같은 횟수 제한 표를 쓴다 */
export async function consumeIpRateLimit(db, request, scope, limit, windowMs, now = Date.now()) {
  try {
    await ensureTycoonTable(db);
    return await consumeRateLimit(db, request, scope, limit, windowMs, now);
  } catch (err) {
    // 제한 표에 문제가 생겨도 게임 자체는 막지 않는다 (제한은 보조 장치)
    console.error("Rate limit error", err instanceof Error ? err.message : "err");
    return { allowed: true };
  }
}

async function consumeRateLimit(db, request, scope, limit, windowMs, now) {
  const ip = clientIpKey(request);
  const key = await memberHash(`${scope}:${ip}`);
  const until = now + windowMs;
  // 올린 횟수를 같은 문장에서 돌려받는다(RETURNING): 예전엔 batch 뒤 SELECT 를 한 번 더 해 D1 을 2번 오갔다.
  // 만료 줄 지우기는 결과와 상관없어 동시에 보낸다 (12-09 성능 점검)
  const [, row] = await Promise.all([
    db.prepare(`DELETE FROM cafe_tycoon_rate_limits WHERE reset_at < ?`).bind(now).run(),
    db.prepare(`INSERT INTO cafe_tycoon_rate_limits (id, count, reset_at) VALUES (?, 1, ?)
      ON CONFLICT(id) DO UPDATE SET
        count = CASE WHEN reset_at < ? THEN 1 ELSE count + 1 END,
        reset_at = CASE WHEN reset_at < ? THEN ? ELSE reset_at END
      RETURNING count`)
      .bind(key, until, now, now, until).first(),
  ]);
  return { allowed: (row?.count ?? 0) <= limit };
}

// ---------------------------------------------------------------------------
// 기기 연결 코드 (폰·PC 이어하기). 설계: docs/device-link-plan.md
// ---------------------------------------------------------------------------
/** 헷갈리는 0/O/1/I/L 을 뺀 31자 */
export const LINK_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
// 틀린 입력 상한 (15분): 주소 하나 10번, 같은 망(IPv4 /24 · IPv6 /48) 20번, 전체 1000번.
// 전체 상한은 주소를 바꿔 가며 코드를 대입하는 것을 막지만, 너무 낮으면 몇 사람이 일부러 틀려서 모두의 이어하기를 막을 수 있다
// (12-08 보안 점검: 200번이면 주소 20개로 15분마다 전원 차단 가능). 망 단위 상한으로 한 곳에서 쏟아지는 시도를 먼저 막고 전체 상한은 올렸다.
// 1000번이어도 31^6 ≈ 8.9억 개 중 살아 있는 코드를 맞힐 확률은 15분에 대략 100만분의 1 × 살아 있는 코드 수.
export const LINK = { length: 6, lifeMs: 10 * 60_000, maxFails: 10, netMaxFails: 20, globalMaxFails: 1000, failWindowMs: 15 * 60_000 };

function hasValidLinkSecret(secret) {
  return typeof secret === "string" && secret.length >= 32;
}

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
  const raw = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${secret}:device-link:${code}`));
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
  return memberHash("device-link-ip:" + clientIpKey(request));
}
/** 같은 망: IPv4 앞 세 자리(/24), IPv6 앞 세 묶음(/48) */
export function linkNetKey(request) {
  const ip = clientIpKey(request);
  if (ip.endsWith("::/64")) return ip.split(":").slice(0, 3).join(":") + "::/48";
  const v4 = /(\d+)\.(\d+)\.(\d+)\.\d+$/.exec(ip);
  return v4 ? `${v4[1]}.${v4[2]}.${v4[3]}.0/24` : ip;
}
async function netAttemptKey(request) {
  return memberHash("device-link-net:" + linkNetKey(request));
}
// 주소를 바꿔 가며 코드를 대입하는 것을 막는 전체 상한 (15분에 틀린 입력 LINK.globalMaxFails번이 넘으면 모두 잠시 막는다)
const LINK_GLOBAL_KEY = "device-link-global";
const LINK_ATTEMPT_SQL = `INSERT INTO cafe_device_link_attempts (id, count, reset_at) VALUES (?, 1, ?)
  ON CONFLICT(id) DO UPDATE SET count = CASE WHEN reset_at < ? THEN 1 ELSE count + 1 END,
  reset_at = CASE WHEN reset_at < ? THEN ? ELSE reset_at END
  RETURNING count`;
/**
 * 시도를 먼저 세고(한 문장에서 올리고 돌려받는다) 넘었으면 막는다. 예전엔 「확인 후 기록」이라 동시에 보낸 200개가 모두 검사를 통과했다 (12-11 검수).
 * 주소 → 같은 망 → 전체 순서로 세고, 앞에서 막히면 뒤는 올리지 않는다 (막힌 주소 하나가 전체 상한을 채워 모두를 막지 못하게).
 * 맞는 코드였으면 refundLinkAttempt 로 되돌린다. 돌려주는 값 = 올린 키 목록 또는 null(막힘)
 */
async function takeLinkAttempt(db, request, now) {
  const until = now + LINK.failWindowMs;
  db.prepare(`DELETE FROM cafe_device_link_attempts WHERE reset_at < ?`).bind(now).run().catch(() => {});
  const steps = [
    [await attemptKey(request), LINK.maxFails],
    [await netAttemptKey(request), LINK.netMaxFails],
    [LINK_GLOBAL_KEY, LINK.globalMaxFails],
  ];
  const taken = [];
  for (const [key, max] of steps) {
    const row = await db.prepare(LINK_ATTEMPT_SQL).bind(key, until, now, now, until).first();
    taken.push(key);
    if ((row?.count ?? 0) > max) return null;
  }
  return taken;
}
async function refundLinkAttempt(db, keys) {
  await db.batch(keys.map((key) => db.prepare(`UPDATE cafe_device_link_attempts SET count = count - 1 WHERE id = ? AND count > 0`).bind(key)));
}

/** 내 가게를 다른 기기에서 열 수 있는 1회용 코드를 만든다. 서버에 저장된 가게가 있어야 한다 */
export async function createDeviceLink(db, member, secret, now = Date.now()) {
  if (!hasValidLinkSecret(secret)) return { error: "unavailable" };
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
  if (!hasValidLinkSecret(secret)) return { error: "unavailable" };
  await ensureTycoonTable(db);
  const attempt = await takeLinkAttempt(db, request, now);
  if (!attempt) return { error: "blocked" };
  const code = normalizeLinkCode(rawCode);
  const hash = code ? await linkHash(code) : "";
  const claimed = hash
    ? await db.prepare(`UPDATE cafe_device_links SET used_at = ? WHERE code_hash = ? AND used_at IS NULL AND expires_at > ?`).bind(now, hash, now).run()
    : null;
  if (!claimed?.meta?.changes) return { error: "code" };
  // 맞는 코드는 틀린 입력으로 세지 않는다
  await refundLinkAttempt(db, attempt).catch(() => {});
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

export async function listTycoonRankings(db, viewerMemberId = null) {
  await ensureTycoonTable(db);
  const res = await db.prepare(RANKING_SQL).bind().all();
  return (res?.results || []).map(({ member_id, store_id, ...row }) => ({
    ...row,
    isMine: Boolean(viewerMemberId && member_id === viewerMemberId),
  }));
}

/** 서버 전체 플레이 기록 초기화 시각(ms). 설정되지 않았으면 null */
export async function loadServerResetAt(db) {
  await ensureTycoonTable(db);
  const row = await db.prepare(`SELECT value FROM cafe_tycoon_meta WHERE key = ?`).bind("play_reset_at").first();
  const n = Number(row?.value);
  const resetAt = Number.isFinite(n) && n > 0 ? n : null;
  // 다른 인스턴스가 서버 전체 초기화를 끝냈다: 지워진 가게가 기억해 둔 순위·상대 목록에 남지 않게 버린다
  if (seenResetAt.has(db) && seenResetAt.get(db) !== resetAt) forgetListCaches(db);
  seenResetAt.set(db, resetAt);
  return resetAt;
}
const seenResetAt = new WeakMap();

/** 가게가 지워지거나 옮겨지거나 되돌려졌을 때: 이 인스턴스가 기억해 둔 순위·공동 목표 합계·배틀 목록을 버린다 */
export function forgetListCaches(db) {
  invalidateSeasonRankCache(db);
  invalidateCoopCache(db);
  invalidateBattleCache(db);
}

/** 정식 전환 여부. 전환할 때 cafe_tycoon_meta 에 launched_at(시각)을 넣으면 베타 참여자에게 「개업 공신」이 나간다 */
export async function loadLaunched(db) {
  const row = await db.prepare(`SELECT value FROM cafe_tycoon_meta WHERE key = ?`).bind("launched_at").first();
  return Number(row?.value) > 0;
}

/** 정식 오픈 시각: 2026-12-13 00:00 (한국 시간). 이때 베타 플레이 기록을 한 번 비우고 정식 전환(launched_at)을 켠다 */
export const LAUNCH_AT = Date.UTC(2026, 11, 12, 15, 0, 0);
// 비우는 것: 가게 저장·저장 이력·기기 연결·시즌 순위·공동 목표·대항전. 남기는 것: 베타 참여 명단(cafe_early_testers)·초대·건의·약관 동의·관리자 기록
const LAUNCH_WIPE_TABLES = [
  "cafe_tycoon_saves", "cafe_tycoon_save_history", "cafe_device_links", "cafe_device_link_attempts",
  "cafe_season_results", "cafe_coop_contrib", "cafe_esports_battles", "cafe_esports_offers",
  "cafe_leaderboard", "cafe_pvp_matches",
];
/** 초기화 직전 가게 저장 복사본. 게임에서는 읽지 않고, 문제가 생겼을 때 관리자가 꺼내 쓴다. 자동으로 지워지지 않는다 */
export const LAUNCH_BACKUP_TABLE = "cafe_beta_backup_saves";
/** 2차 초기화(완전 공개 10:00) 직전 가게 저장 복사본. 0시~10시 「조금 열린」 동안 만든 가게. 게임에서는 읽지 않는다 */
export const OPEN_BACKUP_TABLE = "cafe_softopen_backup_saves";
/**
 * 완전 공개 시각: 2026-12-13 10:00 (한국 시간). 0시 초기화 뒤 「조금 열린」 동안 만든 가게(얼리 테스터 포함)를
 * 한 번 더 비워 모두 같은 출발선에서 시작한다 (12-13 사용자 결정 「다 지워」). 베타 명단·개업 공신은 그대로 둔다
 */
export const OPEN_RESET_AT = Date.UTC(2026, 11, 13, 1, 0, 0);
/** 표시(claim)만 잡고 이만큼 지나도록 끝나지 않았으면 그 요청은 죽은 것으로 보고 다른 요청이 이어받는다 */
export const LAUNCH_RESET_RETRY_MS = 60_000;

const WIPE_SPECS = Object.freeze({
  launch: { claimKey: "launch_reset_done", doneKey: "launched_at", backupTable: LAUNCH_BACKUP_TABLE, recordInvites: true, fixedAt: LAUNCH_AT },
  open: { claimKey: "open_reset_done", doneKey: "open_reset_at", backupTable: OPEN_BACKUP_TABLE, recordInvites: false, fixedAt: OPEN_RESET_AT },
});
const wipeSettled = new Set(); // 이 워커 인스턴스에서 끝난 것을 확인한 초기화 (운영 시각일 때만 기억한다)

async function wipeDone(db, doneKey) {
  const row = await db.prepare(`SELECT value FROM cafe_tycoon_meta WHERE key = ?`).bind(doneKey).first();
  return Number(row?.value) > 0;
}

/**
 * 서버 전체 초기화. at 시각이 지난 뒤 첫 요청에서 딱 한 번 실행된다 (여러 요청이 겹쳐도 claimKey 를 먼저 잡은 쪽만).
 * 실행했으면 true. 지우기와 doneKey 기록은 한 묶음(batch)이라 전부 되거나 전부 안 된다.
 * 잡은 요청이 중간에 죽어 표시만 남아도, LAUNCH_RESET_RETRY_MS 뒤 다른 요청이 표시를 이어받아 다시 한다 (저장이 영영 503 으로 막히지 않게).
 */
async function runServerWipe(db, now, at, spec) {
  if (!at || now < at) return false;
  const fixed = at === spec.fixedAt;
  if (fixed && wipeSettled.has(spec.doneKey)) return false;
  await ensureTycoonTable(db);
  const { claimKey, doneKey } = spec;
  const claim = await db.prepare(`INSERT OR IGNORE INTO cafe_tycoon_meta (key, value) VALUES (?, ?)`).bind(claimKey, String(now)).run();
  if (!(claim?.meta?.changes > 0)) {
    if (await wipeDone(db, doneKey)) {
      if (fixed) wipeSettled.add(doneKey);
      return false;
    }
    // 표시는 있는데 끝나지 않았다: 다른 요청이 하는 중이거나 하다가 죽었다. 오래됐으면 표시를 이어받는다 (읽은 값 그대로일 때만 = 한 요청만)
    const row = await db.prepare(`SELECT value FROM cafe_tycoon_meta WHERE key = ?`).bind(claimKey).first();
    const claimedAt = Number(row?.value);
    if (row && Number.isFinite(claimedAt) && now - claimedAt < LAUNCH_RESET_RETRY_MS) return false;
    const retake = row
      ? await db.prepare(`UPDATE cafe_tycoon_meta SET value = ? WHERE key = ? AND value = ?`).bind(String(now), claimKey, String(row.value)).run()
      : await db.prepare(`INSERT OR IGNORE INTO cafe_tycoon_meta (key, value) VALUES (?, ?)`).bind(claimKey, String(now)).run();
    if (!(retake?.meta?.changes > 0)) return false;
  }
  try {
    if (spec.recordInvites) {
      // 「개업 공신」 명단: 초대 코드를 한 번이라도 쓴 사람은 모두 베타 참여자다. 12-07 명단 도입 전에만 접속한 사람도
      // 초대 세션(1년 쿠키)으로 알아보게 코드 id 를 명단에 넣는다 (초기화 뒤에는 기기 ID 가 새로 바뀌어 m: 키로는 못 찾는다)
      try {
        await db.prepare(`INSERT OR IGNORE INTO cafe_early_testers (key, created_at)
          SELECT 'i:' || id, ? FROM invite_codes WHERE uses > 0`).bind(now).run();
      } catch (err) {
        if (!/no such table/i.test(String(err?.message || err))) throw err;
      }
    }
    // 지우기 전에 가게 저장을 백업 표로 복사한다 (복사가 실패하면 아무것도 지우지 않는다). 다시 시도할 때 첫 복사본을 덮어쓰지 않는다
    await db.prepare(`CREATE TABLE IF NOT EXISTS ${spec.backupTable} AS SELECT * FROM cafe_tycoon_saves`).bind().run();
    // 아직 만들어지지 않은 표는 비울 것도 없다 (묶음 안에서 없는 표를 지우면 전체가 실패하므로 먼저 걸러 낸다)
    const have = await db.prepare(`SELECT name FROM sqlite_master WHERE type = 'table'`).bind().all();
    const existing = new Set((have?.results || []).map((r) => r.name));
    await db.batch([
      ...LAUNCH_WIPE_TABLES.filter((table) => existing.has(table)).map((table) => db.prepare(`DELETE FROM ${table}`).bind()),
      db.prepare(`DELETE FROM cafe_tycoon_meta WHERE key = 'season_key' OR key LIKE 'coop_reached:%'`).bind(),
      db.prepare(`INSERT INTO cafe_tycoon_meta (key, value) VALUES ('play_reset_at', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`).bind(String(now)),
      db.prepare(`INSERT INTO cafe_tycoon_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`).bind(doneKey, String(at)),
    ]);
  } catch (err) {
    await db.prepare(`DELETE FROM cafe_tycoon_meta WHERE key = ?`).bind(claimKey).run().catch(() => {});
    throw err;
  }
  forgetListCaches(db);
  if (fixed) wipeSettled.add(doneKey);
  return true;
}

/** 정식 오픈(0시) 초기화: 베타 기록을 비우고 정식 전환(launched_at)을 켠다 */
export function applyLaunchReset(db, now = Date.now(), launchAt = LAUNCH_AT) {
  return runServerWipe(db, now, launchAt, WIPE_SPECS.launch);
}

/** 완전 공개(10시) 초기화: 0시~10시에 만든 가게를 한 번 더 비운다. 정식 오픈 초기화가 끝난 뒤에만 */
export async function applyOpenReset(db, now = Date.now(), openAt = OPEN_RESET_AT) {
  if (!openAt || now < openAt) return false;
  if (!(await loadLaunched(db).catch(() => false))) return false;
  return runServerWipe(db, now, openAt, WIPE_SPECS.open);
}

const pendingSeen = new Set();
async function wipePending(db, now, at, spec) {
  if (!at || now < at) return false;
  const fixed = at === spec.fixedAt;
  if (fixed && pendingSeen.has(spec.doneKey)) return false;
  const done = await wipeDone(db, spec.doneKey).catch(() => false);
  if (done && fixed) pendingSeen.add(spec.doneKey);
  return !done;
}

/**
 * 초기화 시각이 지났는데 초기화가 아직 끝나지 않았으면(다른 요청이 지우는 중) true.
 * 그 사이에 들어온 저장이 지운 뒤에 써져 옛 저장이 살아남는 것을 막는다. 완료 표시는 초기화 마지막 batch 에서 들어간다.
 * 시각 직전에 시작돼 이 검사를 지나친 요청은 쓰는 순간에 걸린다: 저장은 「읽은 play_reset_at 그대로일 때만」 써지고(upsertTycoonSave guard),
 * 초기화 마지막 batch 가 지우기와 함께 play_reset_at 을 바꾸므로 그 뒤에 도착한 쓰기는 0줄이 된다.
 */
export async function launchResetPending(db, now, launchAt, openAt = null) {
  if (await wipePending(db, now, launchAt, WIPE_SPECS.launch)) return true;
  return wipePending(db, now, openAt, WIPE_SPECS.open);
}

export async function tycoonApi(request, db, now = Date.now(), { linkSecret = "", onReset = null, earlyInvite = null, launchAt = null, openAt = null, dormant = false } = {}) {
  if (!db) return reply({ error: "unavailable" }, 503);
  // 운영 경로(app/api/tycoon/route.ts)만 launchAt 을 넘긴다
  if (launchAt) await applyLaunchReset(db, now, launchAt).catch((err) => console.error("launch reset failed", err));
  if (openAt) await applyOpenReset(db, now, openAt).catch((err) => console.error("open reset failed", err));
  // 휴면 가게 정리(1년 미접속)도 운영 경로만. 실패해도 게임 요청은 그대로 처리한다
  if (dormant) await sweepDormantSaves(db, now).catch((err) => console.error("dormant sweep failed", err));
  if (isCrossOrigin(request)) return reply({ error: "origin" }, 403);

  let savePath = false;
  try {
    if (request.method === "GET") {
      // 기기 ID는 주소에 싣지 않는다 (로그·방문 기록에 남는다). 저장 불러오기는 POST action:"load"
      const [rankings, resetAt, season] = await Promise.all([listTycoonRankings(db), loadServerResetAt(db), seasonPayload(db, now)]);
      const coop = await coopPayload(db, now, null, { cached: true });
      return reply({ ok: true, rankings, resetAt, season, coop });
    }

    // 요청 본문 안에서 stateJson 은 따옴표마다 \\ 가 붙어 1.3배쯤 길어진다. 저장 한도의 2.5배까지 받는다
    const raw = await readTextCapped(request, STATE_JSON_LIMIT * 2.5);
    if (raw === null) {
      await recordSaveReject(db, "size", now); // 이만큼 큰 본문은 저장뿐이다
      return reply({ error: "size" }, 413);
    }
    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      return reply({ error: "request" }, 400);
    }
    if (typeof body?.member !== "string" || !uuidRe.test(body.member)) return reply({ error: "member" }, 400);
    const memberId = await memberHash(body.member);
    const proofHash = typeof body.earlyProof === "string" && uuidRe.test(body.earlyProof)
      ? await memberHash(`early-proof:${body.earlyProof}`)
      : null;
    const earlyTester = async () => {
      try {
        const invite = typeof earlyInvite === "function" ? await earlyInvite(request) : null;
        // launchAt 을 안 넘긴 경로(테스트·로컬)는 오픈 시각이 없는 것으로 본다
        return await resolveEarlyTester(db, memberId, proofHash, invite, now, launchAt || Infinity);
      } catch {
        return false;
      }
    };

    if (body.action === "reset") {
      await ensureTycoonTable(db);
      const wl = await consumeRateLimit(db, request, "tycoon-write", RATE_LIMITS.writeMax, RATE_LIMITS.writeWindowMs, now);
      if (!wl.allowed) return reply({ error: "rate_limit" }, 429);
      await resetTycoonSave(db, memberId);
      const setCookie = typeof onReset === "function" ? await onReset(request) : null;
      const [rankings, resetAt] = await Promise.all([listTycoonRankings(db, memberId), loadServerResetAt(db)]);
      return reply(
        { ok: true, reset: true, rankings, resetAt, inviteCleared: Boolean(setCookie) },
        200,
        setCookie ? { "Set-Cookie": setCookie } : null,
      );
    }

    if (body.action === "load") {
      // 불러오기는 가게 전체를 읽고 (오픈 전에는) 베타 명단에도 적는다. 정상 사용(켤 때·충돌 확인 때)보다 훨씬 넉넉하게만 막는다
      const lr = await consumeIpRateLimit(db, request, "tycoon-load", RATE_LIMITS.loadMax, RATE_LIMITS.loadWindowMs, now);
      if (!lr.allowed) return reply({ error: "rate_limit" }, 429);
      const [save, rankings, resetAt, early, season] = await Promise.all([
        loadTycoonSave(db, memberId),
        listTycoonRankings(db, memberId),
        loadServerResetAt(db),
        earlyTester(),
        seasonPayload(db, now, memberId),
      ]);
      const restoredAt = restoredAtOf(save);
      // 「얼리 테스터」는 베타 기간에만 준다. 정식 오픈 뒤 새로 만든 가게에는 베타 참여자라도 「개업 공신」만 (12-13 사용자)
      const launched = early === true && Boolean(await loadLaunched(db).catch(() => false));
      const betaGraduate = early === true && launched;
      const coop = await coopPayload(db, now, memberId, { cached: true });
      return reply({ ok: true, save, rankings, resetAt, earlyTester: early === true && !launched, betaGraduate, season, coop, restoredAt });
    }

    if (body.action === "rankings") {
      const [rankings, resetAt, season] = await Promise.all([
        listTycoonRankings(db, memberId),
        loadServerResetAt(db),
        seasonPayload(db, now, memberId),
      ]);
      const coop = await coopPayload(db, now, memberId, { cached: true });
      return reply({ ok: true, rankings, resetAt, season, coop });
    }

    if (body.action === "peek") {
      const [meta, resetAt] = await Promise.all([
        loadTycoonSaveMeta(db, memberId),
        loadServerResetAt(db),
      ]);
      return reply({ ok: true, updatedAt: meta?.updated_at ?? null, resetAt, restoredAt: restoredAtOf(meta) });
    }

    if (body.action === "link-create") {
      await ensureTycoonTable(db);
      const ll = await consumeRateLimit(db, request, "tycoon-link-create", RATE_LIMITS.linkCreateMax, RATE_LIMITS.linkCreateWindowMs, now);
      if (!ll.allowed) return reply({ error: "rate_limit" }, 429);
      const made = await createDeviceLink(db, body.member, linkSecret, now);
      if (made.error) {
        return reply({ error: made.error }, made.error === "unavailable" ? 503 : 409);
      }
      return reply({ ok: true, ...made });
    }

    if (body.action === "link-use") {
      const used = await useDeviceLink(db, request, body.code, linkSecret, now);
      if (used.error) {
        const status = used.error === "unavailable" ? 503 : used.error === "blocked" ? 429 : used.error === "nosave" ? 409 : 400;
        return reply({ error: used.error }, status);
      }
      // 이 기기가 쓰던 가게는 사용자가 덮어쓰기를 확인한 뒤이므로 랭킹에 유령으로 남지 않게 지운다
      if (used.member !== body.member && body.dropOld === true) await resetTycoonSave(db, memberId);
      return reply({ ok: true, member: used.member, save: used.save });
    }

    // e스포츠 유저 배틀: 서버에 저장된 내 팀 vs 다른 가게 팀 (판정은 서버). lib/cafe-esports-battle.mjs
    // 기기가 한도를 넘어 보내지 않은 저장 알림 (본문 없이 크기만). 주소당 1분 10번
    if (body.action === "save-skip") {
      await ensureTycoonTable(db);
      const sl = await consumeIpRateLimit(db, request, "tycoon-save-skip", 10, 60_000, now);
      if (!sl.allowed) return reply({ error: "rate_limit" }, 429);
      // 서버에 가게가 있는 기기만, 기기마다 하루 한 번 (12-14 재검수)
      const seenKey = `${kstDay(now)}:${memberId}`;
      if (body.reason === "size" && !skipSeen.has(seenKey) && await loadTycoonSaveMeta(db, memberId)) {
        if (skipSeen.size > 5000) skipSeen.clear();
        skipSeen.add(seenKey);
        await recordSaveReject(db, "client_size", now, { chars: body.chars });
      }
      return reply({ ok: true });
    }

    if (body.action === "battle-list" || body.action === "battle-fight") {
      await ensureTycoonTable(db);
      const bl = await consumeRateLimit(db, request, "tycoon-battle", RATE_LIMITS.battleMax, RATE_LIMITS.battleWindowMs, now);
      if (!bl.allowed) return reply({ error: "rate_limit" }, 429);
      const r = await esportsBattleApi(db, memberId, body, now);
      return reply(r.data, r.status);
    }

    await ensureTycoonTable(db);
    savePath = true;
    // 여기서부터는 저장. 거절하면 이유별로 센다 (관리자 화면 「저장 거절」)
    const rejectSave = async (reason, data, status) => {
      await recordSaveReject(db, reason, now, { chars: reason === "size" && typeof body.stateJson === "string" ? body.stateJson.length : 0 });
      return reply(data, status);
    };
    const wl = await consumeRateLimit(db, request, "tycoon-write", RATE_LIMITS.writeMax, RATE_LIMITS.writeWindowMs, now);
    if (!wl.allowed) return rejectSave("rate_limit", { error: "rate_limit" }, 429);
    if (await launchResetPending(db, now, launchAt, openAt)) return rejectSave("busy", { error: "busy" }, 503);

    let saved = null;
    let resetAt = null;
    let newStoreCounted = false;
    // 쓰기는 「읽은 그대로일 때만」(upsertTycoonSave guard). 그사이 바뀌었으면 한 번만 다시 읽어 처음부터 검사한다
    for (let attempt = 0; ; attempt += 1) {
      // 초기화 시각과 지금 저장은 서로 상관없어 한 번에 읽는다 (D1 왕복 1번 아낌)
      let current;
      const seenResetAt = resetAt;
      [resetAt, current] = await Promise.all([loadServerResetAt(db), loadTycoonSave(db, memberId)]);
      // 쓰려는 사이 서버 전체 초기화가 끝났다: 이 요청은 초기화 전에 만든 저장이므로(새 매장이어도) 받지 않는다
      if (attempt > 0 && resetAt !== seenResetAt) return rejectSave("reset", { error: "reset", resetAt }, 409);
      // 서버 전체 초기화 이후 초기화 시각을 아직 반영하지 않은 기기·열어 둔 옛 탭이 옛 저장을 다시 올리지 못하게 막는다.
      // 새 매장 개업(newShop: true, baseAt 없음)만 첫 저장을 허용한다.
      if (resetAt) {
        const seenReset = Number(body.seenResetAt);
        const staleByBase = Number.isFinite(body.baseAt) && body.baseAt <= resetAt;
        const unseenReset = !Number.isFinite(seenReset) || seenReset < resetAt;
        if (staleByBase || (unseenReset && body.newShop !== true)) {
          return rejectSave("reset", { error: "reset", resetAt }, 409);
        }
      }

      if (!current && !newStoreCounted) {
        newStoreCounted = true;
        const nsl = await consumeRateLimit(db, request, "tycoon-new-store", RATE_LIMITS.newStoreMax, RATE_LIMITS.newStoreWindowMs, now);
        if (!nsl.allowed) return rejectSave("rate_limit", { error: "rate_limit" }, 429);
      }

      // 관리자가 되돌린 저장을 아직 안 불러온 기기는 force 여도 거절한다 (화면은 「불러오기」만 보여 준다)
      if (current && saveBlockedByRestore(current, Number(body.baseAt))) {
        return rejectSave("restored", { error: "stale", restored: true, updatedAt: current.updated_at }, 409);
      }
      // 쓰려는 사이 다른 저장이 먼저 들어갔다(경합에서 짐). 그 저장이 이 기기 것(같은 기기의 저장 두 개가 겹침)일 때만 이어서 쓰고,
      // 아니면 force 여도 평소 충돌 응답을 준다 — 「이 기기 걸로 계속」은 사용자가 본 적 없는 새 저장까지 덮으라는 뜻이 아니다
      if (attempt > 0 && !(current && isOwnSave(current.state_json, body.ownSigs))) {
        return rejectSave("stale", { error: "stale", updatedAt: current?.updated_at ?? null }, 409);
      }
      // 다른 기기가 그사이 저장했으면 거절한다 (오래된 기기가 새 진행을 덮어쓰지 않게).
      // baseAt = 이 기기가 마지막으로 본 서버 저장 시각. 없으면(예전 클라이언트·첫 저장) 그대로 받는다.
      if (Number.isFinite(body.baseAt) && body.force !== true) {
        // 단, 서버에 있는 저장이 이 기기가 보낸 것이면(응답만 못 받은 경우) 다른 기기가 아니므로 받는다
        if (current && current.updated_at > body.baseAt && !isOwnSave(current.state_json, body.ownSigs)) {
          return rejectSave("stale", { error: "stale", updatedAt: current.updated_at }, 409);
        }
      }
      // 2호점(public/tycoon-branches.mjs): 2호점을 모르는 옛 버전 기기는 2호점이 있는 저장을 덮어쓰지 못한다 (force 여도).
      // 옛 버전은 branches 를 지우거나(새 매장) 한 가게 매출만 보내 랭킹을 새 매장으로 착각하게 한다. 저장 버전 번호는 올리지 않는다
      // (옛 기기가 저장을 깨진 것으로 볼 수 있어서) 대신 새 기기는 body.caps 에 "branches" 를 넣어 보낸다
      if (needsBranchCap(current, body) && !clientHasCap(body, "branches")) {
        return reply({ error: "update", need: "branches" }, 409);
      }
      if (needsManyBranchCap(current, body) && !clientHasCap(body, "branches4")) {
        return reply({ error: "update", need: "branches4" }, 409);
      }
      // 크기 초과·깨진 저장으로 멀쩡한 서버 저장을 "{}" 로 덮어쓰지 않는다
      if (!usableStateJson(sanitizeStateJson(body.stateJson))) {
        if (current && usableStateJson(current.state_json)) {
          // 한도를 넘었으면 크기 초과로, 아니면(깨진 저장) 서버 오류 칸이 아니라 세지 않는다
          if (typeof body.stateJson === "string" && body.stateJson.length > STATE_JSON_LIMIT) return rejectSave("size", { error: "state" }, 400);
          return reply({ error: "state" }, 400);
        }
      }

      const seasonKey = await ensureSeason(db, now);
      saved = await upsertTycoonSave(db, memberId, body, now, {
        allowEarlyTitle: async () => !(await loadLaunched(db)) && (await earlyTester()),
        allowBetaTitle: async () => (await earlyTester()) && Boolean(await loadLaunched(db)),
        seasonKey,
        prev: current || null,
        anchorAt: resetAt || null,
        guard: { updatedAt: current ? current.updated_at : null, restoredAt: current?.restored_at, resetAt },
      });
      if (!saved.conflict) { savePath = false; break; } // 저장은 됐다: 뒤에서 난 오류는 저장 거절이 아니다
      if (attempt >= 1) {
        const meta = await loadTycoonSaveMeta(db, memberId);
        return rejectSave("stale", { error: "stale", updatedAt: meta?.updated_at ?? null }, 409);
      }
    }
    // 서버 공동 목표 (축 14-8): 목표 기간이면 기여를 받고 게이지를 돌려준다 (실패해도 저장은 성공)
    const contrib = await recordCoopContributionDetail(db, memberId, sanitizeStateJson(body.stateJson), now).catch(() => null);
    // 합계는 잠깐 기억한 값, 내 기여는 방금 읽거나 쓴 값 그대로 (저장마다 전체를 다시 세지 않는다)
    const coop = await coopPayload(db, now, memberId, { cached: true, mine: contrib?.mine });
    return reply({ ok: true, saved, resetAt, coop });
  } catch (err) {
    console.error("Tycoon API error", err instanceof Error ? err.message : "err");
    if (savePath) await recordSaveReject(db, "server", now);
    return reply({ error: "server" }, 500);
  }
}
