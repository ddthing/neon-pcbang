// 서버 공동 목표 (컨텐츠 확장 축 14-8). 목표 정의·날짜는 게임과 같은 표(public/tycoon-coop.mjs)를 쓴다.
//  · 기여: 저장(state_json)의 meta.coop[목표 id] 를 받아 매장별로 남긴다. 실제 흐른 시간으로 상한을 건다(한 번에 부풀리기 차단),
//    줄어들지 않는다(기기를 바꿔 0이 와도 그대로).
//  · 목표치 = 1인당 목표량 × 활성 사장님 수(최근 7일 저장, 하한 minActive). 도달 구간은 meta 표에 남겨 뒤로 가지 않는다.
import { coopGoalAt, coopGoalById, kstDayStart } from "../public/tycoon-coop.mjs";

export const COOP_LIMITS = Object.freeze({
  perMinute: 6, //   실제 1분에 셀 수 있는 최대 판매 (시뮬 평균 약 1.7개/분, 완벽 플레이도 이 아래)
  burst: 30, //      처음 저장·짧은 간격에 한 번에 받아 주는 여유
  maxPerPersonMult: 20, // 한 매장 기여 상한 = 1인당 목표량 × 이 배수
  activeWindowMs: 7 * 86_400_000,
});

const initialized = new WeakSet();
export async function ensureCoopTable(db) {
  if (initialized.has(db)) return;
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS cafe_coop_contrib (
      goal_id TEXT NOT NULL,
      member_id TEXT NOT NULL,
      amount INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (goal_id, member_id)
    )`).bind(),
  ]);
  initialized.add(db);
}

/** 저장 원문에서 이 목표에 보고한 기여 (없거나 이상하면 null) */
export function reportedContribution(stateJson, goalId) {
  try {
    const parsed = JSON.parse(stateJson);
    const n = Number(parsed?.meta?.coop?.[goalId]);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : null;
  } catch {
    return null;
  }
}

/** 이전 기여와 흐른 시간으로 받아 줄 새 기여 (줄지 않고, 실제 시간만큼만 는다) */
export function clampContribution(goal, prev, reported, now) {
  const before = prev ? Math.max(0, Number(prev.amount) || 0) : 0;
  const since = prev ? Number(prev.updated_at) || now : kstDayStart(goal.from);
  const minutes = Math.max(0, (now - since) / 60_000);
  const allow = before + COOP_LIMITS.burst + Math.floor(minutes * COOP_LIMITS.perMinute);
  const cap = goal.perPerson * COOP_LIMITS.maxPerPersonMult;
  return Math.max(before, Math.min(reported, allow, cap));
}

/** 저장 때 부른다: 목표 기간이면 내 기여를 갱신. 바뀐 새 값 또는 null */
export async function recordCoopContribution(db, memberId, stateJson, now = Date.now()) {
  const g = coopGoalAt(now);
  if (!g || g.phase !== "active") return null;
  const reported = reportedContribution(stateJson, g.goal.id);
  if (reported === null || reported <= 0) return null;
  await ensureCoopTable(db);
  const prev = await db.prepare(`SELECT amount, updated_at FROM cafe_coop_contrib WHERE goal_id = ? AND member_id = ?`)
    .bind(g.goal.id, memberId).first();
  const next = clampContribution(g.goal, prev, reported, now);
  if (prev && next === Number(prev.amount)) return null;
  await db.prepare(`INSERT INTO cafe_coop_contrib (goal_id, member_id, amount, updated_at) VALUES (?, ?, ?, ?)
    ON CONFLICT(goal_id, member_id) DO UPDATE SET amount = excluded.amount, updated_at = excluded.updated_at`)
    .bind(g.goal.id, memberId, next, now).run();
  return next;
}

const reachedKey = (id) => `coop_reached:${id}`;

/**
 * 화면에 보낼 공동 목표 한 줄. 기간이 아니면 null.
 * { id, phase, total, target, reached, mine, active }
 */
export async function coopPayload(db, now = Date.now(), memberId = null) {
  try {
    return await buildCoopPayload(db, now, memberId);
  } catch (err) {
    // 공동 목표가 실패해도 저장·랭킹은 그대로 간다
    console.error("Coop payload error", err instanceof Error ? err.message : "err");
    return null;
  }
}

async function buildCoopPayload(db, now, memberId) {
  const g = coopGoalAt(now);
  if (!g) return null;
  const goal = coopGoalById(g.goal.id);
  await ensureCoopTable(db);
  const [sum, act, reachedRow, mineRow] = await Promise.all([
    db.prepare(`SELECT COALESCE(SUM(amount), 0) AS total FROM cafe_coop_contrib WHERE goal_id = ?`).bind(goal.id).first(),
    db.prepare(`SELECT COUNT(*) AS n FROM cafe_tycoon_saves WHERE save_version >= 3 AND updated_at >= ?`)
      .bind(Math.min(now, kstDayStart(goal.to) + 86_400_000) - COOP_LIMITS.activeWindowMs).first(),
    db.prepare(`SELECT value FROM cafe_tycoon_meta WHERE key = ?`).bind(reachedKey(goal.id)).first(),
    memberId
      ? db.prepare(`SELECT amount FROM cafe_coop_contrib WHERE goal_id = ? AND member_id = ?`).bind(goal.id, memberId).first()
      : Promise.resolve(null),
  ]);
  const total = Math.max(0, Number(sum?.total) || 0);
  const active = Math.max(0, Number(act?.n) || 0);
  const target = goal.perPerson * Math.max(goal.minActive, active);
  const pct = Math.floor((total / target) * 100);
  const before = Math.max(0, Number(reachedRow?.value) || 0);
  // 기간 안에 넘은 구간만 새로 굳힌다 (끝난 뒤 보상 기간에는 더 오르지 않는다)
  const crossed = g.phase === "active" ? goal.stages.map((s) => s.pct).filter((p) => p <= pct).pop() || 0 : 0;
  const reached = Math.max(before, crossed);
  if (reached > before) {
    await db.prepare(`INSERT INTO cafe_tycoon_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET
        value = CASE WHEN CAST(cafe_tycoon_meta.value AS INTEGER) < CAST(excluded.value AS INTEGER) THEN excluded.value ELSE cafe_tycoon_meta.value END`)
      .bind(reachedKey(goal.id), String(reached)).run();
  }
  return { id: goal.id, phase: g.phase, total, target, reached, mine: Math.max(0, Number(mineRow?.amount) || 0), active };
}
