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
  // 「활성 사장님」으로 세는 최소 조건: 서버 첫 저장 뒤 하루가 지났고 2일차 이상.
  // 방금 만든 일회용 기기 ID 로 목표치(1인당 × 활성 수)를 흔들지 못하게 한다. 새 유저가 첫날 빠져도 목표치가 조금 낮아질 뿐이라 느슨한 쪽으로 잡았다
  // 서버 첫 저장 뒤 이만큼 지난 가게의 기여만 받는다. 여유(burst)만으로도 새 ID 20개면 최소 목표치(1인당 60 × 10명)가 차므로,
  // 일회용 ID 를 만들자마자 기여를 넣지 못하게 한다. 새 유저의 기여는 누적값으로 보고되니 30분 뒤부터 분당 상한만큼 따라 들어온다
  contribMinAgeMs: 30 * 60_000,
  activeMinAgeMs: 86_400_000,
  activeMinDay: 2,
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

/**
 * 이전 기여와 흐른 시간으로 받아 줄 새 기여 (줄지 않고, 실제 시간만큼만 는다).
 * 처음 보고하는 매장은 여유(burst)만 받는다 — 예전엔 「목표 시작부터 흐른 시간」을 쳐 줘서 새 기기 ID 의 첫 저장 한 번이
 * 상한(1,200)을 통째로 받았고, 새 ID 30개면 서버 목표가 100% 가 됐다 (12-11 검수). 정상 유저는 분당 상한이 실제의 3배쯤이라 금방 따라잡는다
 */
export function clampContribution(goal, prev, reported, now) {
  const before = prev ? Math.max(0, Number(prev.amount) || 0) : 0;
  const since = prev ? Number(prev.updated_at) || now : now;
  const minutes = Math.max(0, (now - since) / 60_000);
  const allow = before + COOP_LIMITS.burst + Math.floor(minutes * COOP_LIMITS.perMinute);
  const cap = goal.perPerson * COOP_LIMITS.maxPerPersonMult;
  return Math.max(before, Math.min(reported, allow, cap));
}

/** 저장 때 부른다: 목표 기간이면 내 기여를 갱신. 바뀐 새 값 또는 null */
export async function recordCoopContribution(db, memberId, stateJson, now = Date.now()) {
  return (await recordCoopContributionDetail(db, memberId, stateJson, now)).next;
}

/**
 * 위와 같되 { next, mine } 을 돌려준다. mine = 이 호출이 알아낸 내 현재 기여(읽지 않았으면 undefined).
 * 저장 응답이 게이지를 만들 때 내 기여를 다시 읽지 않게 하려는 것 (12-11 검수 1-4)
 */
export async function recordCoopContributionDetail(db, memberId, stateJson, now = Date.now()) {
  const none = { next: null, mine: undefined };
  const g = coopGoalAt(now);
  if (!g || g.phase !== "active") return none;
  const reported = reportedContribution(stateJson, g.goal.id);
  if (reported === null || reported <= 0) return none;
  await ensureCoopTable(db);
  const [prev, shop] = await Promise.all([
    db.prepare(`SELECT amount, updated_at FROM cafe_coop_contrib WHERE goal_id = ? AND member_id = ?`).bind(g.goal.id, memberId).first(),
    db.prepare(`SELECT first_saved_at FROM cafe_tycoon_saves WHERE member_id = ?`).bind(memberId).first(),
  ]);
  // 저장이 없거나 방금 생긴 가게는 아직 받지 않는다 (first_saved_at 0 = 그 열이 생기기 전부터 있던 가게)
  const before = Math.max(0, Number(prev?.amount) || 0);
  if (!shop || now - (Number(shop.first_saved_at) || 0) < COOP_LIMITS.contribMinAgeMs) return { next: null, mine: before };
  const next = clampContribution(g.goal, prev, reported, now);
  if (prev && next === Number(prev.amount)) return { next: null, mine: before };
  await db.prepare(`INSERT INTO cafe_coop_contrib (goal_id, member_id, amount, updated_at) VALUES (?, ?, ?, ?)
    ON CONFLICT(goal_id, member_id) DO UPDATE SET amount = excluded.amount, updated_at = excluded.updated_at`)
    .bind(g.goal.id, memberId, next, now).run();
  // 기억해 둔 합계에 내가 방금 더한 만큼을 바로 얹는다 (내 저장 직후 게이지가 그대로인 것처럼 보이지 않게)
  const hit = totalsCache.get(db);
  if (hit && hit.goalId === g.goal.id) hit.total += next - before;
  return { next, mine: next };
}

const reachedKey = (id) => `coop_reached:${id}`;

// 합계·활성 사장님 수·도달 구간은 전체 가게 수에 비례하는 읽기라 워커 인스턴스마다 잠깐 기억한다 (12-11 검수 1-4: 저장마다 다시 셌다).
// 인스턴스마다 따로라 최대 이만큼 늦을 수 있는 「참고용」이다. 내 기여(mine)는 기억하지 않고 늘 새로 읽거나 방금 쓴 값을 쓴다.
export const COOP_CACHE_MS = 20_000;
const totalsCache = new WeakMap(); // db → { goalId, total, active, reached, expiresAt }

/** 가게를 지우거나 옮겨 합계가 달라졌을 때 (lib/cafe-tycoon.mjs) */
export function invalidateCoopCache(db) {
  totalsCache.delete(db);
}

async function readCoopTotals(db, goal, now) {
  const [sum, act, reachedRow] = await Promise.all([
    db.prepare(`SELECT COALESCE(SUM(amount), 0) AS total FROM cafe_coop_contrib WHERE goal_id = ?`).bind(goal.id).first(),
    db.prepare(`SELECT COUNT(*) AS n FROM cafe_tycoon_saves WHERE save_version >= 3 AND updated_at >= ? AND first_saved_at <= ? AND day >= ?`)
      .bind(Math.min(now, kstDayStart(goal.to) + 86_400_000) - COOP_LIMITS.activeWindowMs, now - COOP_LIMITS.activeMinAgeMs, COOP_LIMITS.activeMinDay).first(),
    db.prepare(`SELECT value FROM cafe_tycoon_meta WHERE key = ?`).bind(reachedKey(goal.id)).first(),
  ]);
  return {
    goalId: goal.id,
    total: Math.max(0, Number(sum?.total) || 0),
    active: Math.max(0, Number(act?.n) || 0),
    reached: Math.max(0, Number(reachedRow?.value) || 0),
  };
}

/**
 * 화면에 보낼 공동 목표 한 줄. 기간이 아니면 null.
 * { id, phase, total, target, reached, mine, active }
 * options.cached: 합계·활성 수를 COOP_CACHE_MS 동안 기억한 값으로 답한다 (API 경로만 켠다).
 * options.mine: 호출한 쪽이 이미 아는 내 기여 (주면 다시 읽지 않는다).
 */
export async function coopPayload(db, now = Date.now(), memberId = null, options = {}) {
  try {
    return await buildCoopPayload(db, now, memberId, options);
  } catch (err) {
    // 공동 목표가 실패해도 저장·랭킹은 그대로 간다
    console.error("Coop payload error", err instanceof Error ? err.message : "err");
    return null;
  }
}

async function buildCoopPayload(db, now, memberId, { cached = false, mine = undefined } = {}) {
  const g = coopGoalAt(now);
  if (!g) return null;
  const goal = coopGoalById(g.goal.id);
  await ensureCoopTable(db);
  const hit = cached ? totalsCache.get(db) : null;
  const fresh = hit && hit.goalId === goal.id && hit.expiresAt > now ? null : readCoopTotals(db, goal, now);
  const knowMine = Number.isFinite(mine);
  const [read, mineRow] = await Promise.all([
    fresh,
    memberId && !knowMine
      ? db.prepare(`SELECT amount FROM cafe_coop_contrib WHERE goal_id = ? AND member_id = ?`).bind(goal.id, memberId).first()
      : Promise.resolve(null),
  ]);
  const totals = read || hit;
  if (read && cached) totalsCache.set(db, Object.assign(read, { expiresAt: now + COOP_CACHE_MS }));
  const { total, active } = totals;
  const target = goal.perPerson * Math.max(goal.minActive, active);
  const pct = Math.floor((total / target) * 100);
  const before = totals.reached;
  // 기간 안에 넘은 구간만 새로 굳힌다 (끝난 뒤 보상 기간에는 더 오르지 않는다)
  const crossed = g.phase === "active" ? goal.stages.map((s) => s.pct).filter((p) => p <= pct).pop() || 0 : 0;
  const reached = Math.max(before, crossed);
  if (reached > before) {
    await db.prepare(`INSERT INTO cafe_tycoon_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET
        value = CASE WHEN CAST(cafe_tycoon_meta.value AS INTEGER) < CAST(excluded.value AS INTEGER) THEN excluded.value ELSE cafe_tycoon_meta.value END`)
      .bind(reachedKey(goal.id), String(reached)).run();
    totals.reached = reached; // 기억한 값도 올려 둔다 (같은 구간을 요청마다 다시 쓰지 않게)
  }
  const myAmount = knowMine ? mine : Number(mineRow?.amount) || 0;
  return { id: goal.id, phase: g.phase, total, target, reached, mine: Math.max(0, myAmount), active };
}
