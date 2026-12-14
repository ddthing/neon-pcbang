import { consumeIpRateLimit } from "./cafe-tycoon.mjs";
import { readTextCapped } from "./security-headers.mjs";
export const ARCADE_SUBMIT_MAX = 30;
/**
 * 게임별로 받는 모드와 점수 범위 (12-11 검수: 모드가 자유 문자열이었고 지뢰찾기 1초 제출이 영구 1위가 됐다).
 * 서버는 게임을 돌리지 않으므로 「사람이 낼 수 없는 값」만 거른다. 정상 기록이 걸리지 않게 넉넉히 잡았다 — 게임 규칙을 바꾸면 여기도 본다.
 *  · modes: 화면(public/*.js)이 보내는 모드 이름. 문자열 목록 또는 정규식
 *  · min/max: 숫자 또는 (모드) => 숫자
 */
const SEC_MAX = 99 * 60 + 59;
export const ARCADE_RULES = Object.freeze({
  // 누적 승수 (기기에 쌓인 값)
  pvp: { modes: ["omok", "alkkagi"], min: 1, max: 9_999 },
  tetris: { modes: ["standard"], min: 1, max: 2_000_000 },
  // 75초·70초 한 판. 시뮬 최고치의 몇 배
  bungeoppang: { modes: ["standard"], min: 1, max: 200_000 },
  tycoon: { modes: ["standard"], min: 1, max: 200_000 },
  acidrain: { modes: ["standard"], min: 1, max: 1_000_000 },
  // 점수 = 클리어 초(낮을수록 좋다). 하한은 세계 기록 수준보다 조금 아래 (초급 9×9·10개 / 중급 16×16·40개 / 고급 24×16·80개)
  mines: { modes: ["easy", "medium", "hard"], min: (m) => ({ easy: 2, medium: 8, hard: 25 })[m], max: SEC_MAX },
  arcade: { modes: ["standard"], min: 1, max: 100_000 },
  // 2048: 화면은 256점부터 올린다. 4×4 판의 이론 최고점이 약 390만
  merge: { modes: ["standard"], min: 256, max: 4_000_000 },
  // 모드 = 처음 채워진 칸 수. 점수 = max(100, (55 − 칸 수) × 80 − 초). 빈칸 하나에 1초보다 빠를 수는 없다
  sudoku: { modes: ["42", "34", "28"], min: 100, max: (m) => (55 - Number(m)) * 80 - (81 - Number(m)) },
  // 완성 칸 52장 × 15 + 뒤집기·옮기기 + 시간 보너스 최대 600
  solitaire: { modes: ["draw1", "draw3"], min: 1, max: 3_000 },
  knit: { modes: /^stage[1-9]\d{0,2}(?:-col)?$/, min: 1, max: 100_000 },
});
const validGames = new Set(Object.keys(ARCADE_RULES));

function modeAllowed(rule, mode) {
  return Array.isArray(rule.modes) ? rule.modes.includes(mode) : rule.modes.test(mode);
}
const boundOf = (v, mode) => (typeof v === "function" ? v(mode) : v);
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const initializedDbs = new WeakSet();

function reply(data, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

async function fingerprint(token) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function ensureTable(db) {
  if (initializedDbs.has(db)) return;
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS cafe_leaderboard (
      id TEXT PRIMARY KEY NOT NULL,
      game TEXT NOT NULL,
      mode TEXT NOT NULL DEFAULT 'standard',
      member_id TEXT NOT NULL,
      nickname TEXT NOT NULL,
      score INTEGER NOT NULL,
      metric TEXT NOT NULL DEFAULT '',
      updated_at INTEGER NOT NULL
    )`).bind(),
    db.prepare(`CREATE UNIQUE INDEX IF NOT EXISTS cafe_leaderboard_member_game ON cafe_leaderboard(game, mode, member_id)`).bind(),
    db.prepare(`CREATE INDEX IF NOT EXISTS cafe_leaderboard_top ON cafe_leaderboard(game, mode, score DESC, updated_at ASC)`).bind(),
  ]);
  // seen_at: 마지막으로 점수를 낸 시각 (12-14). updated_at 은 최고 기록을 세운 시각이라 휴면 정리 기준으로 못 쓴다
  try {
    await db.prepare(`ALTER TABLE cafe_leaderboard ADD COLUMN seen_at INTEGER`).bind().run();
  } catch (err) {
    if (!/duplicate column/i.test(String(err?.message || err))) throw err;
  }
  initializedDbs.add(db);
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

function cleanMetric(raw) {
  if (typeof raw !== "string") return "";
  return raw.replace(/[^\p{L}\p{N} .,:·+%\-!/()]/gu, "").trim().slice(0, 24);
}

export async function arcadeLeaderboard(request, db, now = Date.now()) {
  if (!db) return reply({ error: "unavailable" }, 503);
  if (isCrossOrigin(request)) return reply({ error: "origin" }, 403);

  let body;
  try {
    const raw = await readTextCapped(request, 2048);
    if (raw === null) return reply({ error: "size" }, 413);
    body = JSON.parse(raw);
  } catch {
    return reply({ error: "request" }, 400);
  }

  const game = typeof body?.game === "string" && validGames.has(body.game) ? body.game : "";
  const action = body?.action === "submit" ? "submit" : "list";
  if (!game) return reply({ error: "game" }, 400);
  const rule = ARCADE_RULES[game];
  // 모드를 안 보내면 예전처럼 "standard". 그 게임에 없는 모드는 조회도 받지 않는다 (아무 이름으로 순위표를 만들지 못하게)
  const mode = body?.mode === undefined || body?.mode === null ? "standard" : typeof body.mode === "string" ? body.mode.toLowerCase() : "";
  if (!modeAllowed(rule, mode)) return reply({ error: "mode" }, 400);

  try {
    await ensureTable(db);
    const lowerIsBetter = game === "mines";
    const ops = [];

    if (action === "submit") {
      if (typeof body.member !== "string" || !uuid.test(body.member)) return reply({ error: "member" }, 400);
      // 기기 ID 를 바꿔 가며 가짜 점수·행을 무한히 넣지 못하게 (한 주소에서 1분에 30번)
      const rl = await consumeIpRateLimit(db, request, "arcade-submit", ARCADE_SUBMIT_MAX, 60_000, now);
      if (!rl.allowed) return reply({ error: "rate_limit" }, 429);
      const score = Number(body.score);
      if (!Number.isInteger(score) || score < boundOf(rule.min, mode) || score > boundOf(rule.max, mode)) return reply({ error: "score" }, 400);
      const memberId = await fingerprint(body.member);
      const rawName = typeof body.nickname === "string" ? body.nickname.trim().slice(0, 12) : "";
      const nickname = /^[\p{L}\p{N} _·-]{1,12}$/u.test(rawName) ? rawName : "단골 " + memberId.slice(0, 4).toUpperCase();
      const metric = cleanMetric(body.metric);

      ops.push(db.prepare(`INSERT INTO cafe_leaderboard (id, game, mode, member_id, nickname, score, metric, updated_at, seen_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(game, mode, member_id) DO UPDATE SET
          nickname = excluded.nickname,
          seen_at = excluded.seen_at,
          metric = CASE WHEN ${lowerIsBetter ? "excluded.score < cafe_leaderboard.score" : "excluded.score > cafe_leaderboard.score"}
            THEN excluded.metric ELSE cafe_leaderboard.metric END,
          updated_at = CASE WHEN ${lowerIsBetter ? "excluded.score < cafe_leaderboard.score" : "excluded.score > cafe_leaderboard.score"}
            THEN excluded.updated_at ELSE cafe_leaderboard.updated_at END,
          score = ${lowerIsBetter ? "MIN(cafe_leaderboard.score, excluded.score)" : "MAX(cafe_leaderboard.score, excluded.score)"}`)
        .bind(crypto.randomUUID(), game, mode, memberId, nickname, score, metric, now, now));
    }

    ops.push(db.prepare(`SELECT nickname, score, metric, updated_at FROM cafe_leaderboard
      WHERE game = ? AND mode = ?
      ORDER BY score ${lowerIsBetter ? "ASC" : "DESC"}, updated_at ASC LIMIT 10`)
      .bind(game, mode));

    const results = await db.batch(ops);
    const entries = results.at(-1).results.map((row, index) => ({
      rank: index + 1,
      nickname: row.nickname,
      score: row.score,
      metric: row.metric,
      updatedAt: row.updated_at,
    }));
    return reply({ game, mode, lowerIsBetter, entries });
  } catch (error) {
    console.error("Leaderboard error", error instanceof Error ? error.message : "D1");
    return reply({ error: "unavailable" }, 503);
  }
}
