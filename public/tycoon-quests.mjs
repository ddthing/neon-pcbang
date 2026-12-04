// 타이쿤 v3 일일 미션 — 레벨 구간별 풀에서 매일 3개.
// kind "count": 영업 중 직접 수령 또는 마감 때 자동 지급 / kind "close": 마감 때 판정
const sales = (entries) => (entries.pc || 0) + (entries.snack || 0) + (entries.floor2 || 0);
export const QUEST_POOL = [
  // 브론즈 (Lv1–4)
  { id: "b_perfect4", tier: 0, kind: "count", title: "PERFECT 조리 4회", goal: 4, gold: 40, hearts: 4, exp: 30, read: (L) => L.perfect },
  { id: "b_serve6", tier: 0, kind: "count", title: "주문 서빙 6회", goal: 6, gold: 35, hearts: 4, exp: 25, read: (L) => L.served },
  { id: "b_clean5", tier: 0, kind: "count", title: "빈 자리 청소 5회", goal: 5, gold: 30, hearts: 3, exp: 20, read: (L) => L.cleaned },
  { id: "b_repair2", tier: 0, kind: "count", title: "블루스크린 수리 2회", goal: 2, gold: 35, hearts: 3, exp: 25, read: (L) => L.repaired },
  { id: "b_peak0", tier: 0, kind: "close", title: "피크타임 블루스크린 놓치지 않고 처리하기 (피크 손님 3명 이상)", gold: 50, hearts: 6, exp: 35,
    check: (d) => d.peakGuests >= 3 && d.peakNeglect === 0 },
  { id: "b_sat70", tier: 0, kind: "close", title: "평균 만족도 70% 이상으로 마감", gold: 45, hearts: 5, exp: 30,
    check: (d) => d.avgSat !== null && d.avgSat >= 70 },
  // 실버 (Lv5–9)
  { id: "s_rev1500", tier: 1, kind: "count", title: "하루 매출 1,500G", goal: 1500, gold: 140, hearts: 8, exp: 60,
    read: (L) => sales(L.inc) },
  { id: "s_perfect10", tier: 1, kind: "count", title: "PERFECT 조리 10회", goal: 10, gold: 120, hearts: 8, exp: 60, read: (L) => L.perfect },
  { id: "s_cogs38", tier: 1, kind: "close", title: "매점 원가율 38% 이하 (매점 매출 300G+)", gold: 120, hearts: 6, exp: 50,
    check: (d) => d.inc.snack >= 300 && d.cogsRatio <= 0.38 },
  { id: "s_sat80", tier: 1, kind: "close", title: "평균 만족도 80% 이상으로 마감", gold: 150, hearts: 10, exp: 60,
    check: (d) => d.avgSat !== null && d.avgSat >= 80 },
  { id: "s_lost2", tier: 1, kind: "close", title: "이탈 손님 2명 이하 (손님 25명+)", gold: 130, hearts: 8, exp: 55,
    check: (d, q) => d.guests >= (q.minGuests ?? 25) && d.lost <= (q.maxLost ?? 2) },
  { id: "s_noise0", tier: 1, kind: "close", title: "소음 불만 0건으로 마감 (손님 25명+)", gold: 130, hearts: 8, exp: 55,
    check: (d) => d.guests >= 25 && (d.noiseComplaints || 0) === 0 },
  // 골드 (Lv10+)
  { id: "g_net1200", tier: 2, kind: "close", title: "하루 순이익 1,200G", gold: 250, hearts: 12, exp: 90,
    check: (d) => d.netBeforeFinance >= 1200 },
  { id: "g_guests60", tier: 2, kind: "close", title: "손님 60명 + 평균 만족도 85%", gold: 250, hearts: 12, exp: 90,
    check: (d) => d.guests >= 60 && d.avgSat !== null && d.avgSat >= 85 },
  { id: "g_rev4000", tier: 2, kind: "count", title: "하루 매출 4,000G", goal: 4000, gold: 260, hearts: 12, exp: 90,
    read: (L) => sales(L.inc) },
  { id: "g_perfect15", tier: 2, kind: "count", title: "PERFECT 조리 15회", goal: 15, gold: 220, hearts: 10, exp: 80, read: (L) => L.perfect },
  { id: "g_night500", tier: 2, kind: "count", title: "심야 매출 500G (심야 영업)", goal: 500, gold: 240, hearts: 10, exp: 80, read: (L) => L.nightInc || 0 },
];

export function questDef(id) {
  return QUEST_POOL.find((q) => q.id === id);
}

export function questTier(level) {
  return level >= 10 ? 2 : level >= 5 ? 1 : 0;
}

/** 일차·레벨로 결정되는 3개 (같은 날 다시 뽑아도 동일) */
export function rollQuests(level, day, previous = null) {
  const pool = QUEST_POOL.filter((q) => q.tier === questTier(level));
  const start = (day * 7) % pool.length;
  const picked = [];
  for (let i = 0; picked.length < 3 && i < pool.length; i++) picked.push(pool[(start + i * 2) % pool.length]);
  const uniq = [...new Map(picked.map((q) => [q.id, q])).values()];
  for (let i = 0; uniq.length < 3 && i < pool.length; i++) if (!uniq.includes(pool[i])) uniq.push(pool[i]);
  return uniq.slice(0, 3).map((def) => {
    const q = { id: def.id, claimed: false };
    if (!previous) return q;
    if (def.id === "s_rev1500" || def.id === "g_rev4000") {
      const baseline = Math.max(def.tier === 1 ? 250 : 700, sales(previous.inc));
      q.goal = Math.min(def.goal, Math.ceil(baseline * 1.15 / 10) * 10);
    }
    if (def.id === "s_lost2") {
      q.minGuests = Math.max(5, Math.min(25, Math.ceil(previous.guests * 0.85)));
      q.maxLost = Math.max(2, Math.floor(previous.lost * 0.75));
    }
    return q;
  });
}

function titleFor(def, quest) {
  if (quest.goal) return `하루 매출 ${quest.goal.toLocaleString("ko-KR")}G`;
  if (quest.minGuests) return `이탈 손님 ${quest.maxLost}명 이하 (입장 손님 ${quest.minGuests}명 이상)`;
  return def.title;
}

/** UI용: 정의 + 진행도 */
export function listQuests(state) {
  return (state.quests || []).map((q) => {
    const def = questDef(q.id);
    if (!def) return null;
    const goal = q.goal ?? def.goal;
    const cur = def.kind === "count" ? Math.min(goal, Math.floor(def.read(state.ledger) || 0)) : null;
    return {
      ...def, goal, title: titleFor(def, q), claimed: q.claimed,
      progress: cur, ready: def.kind === "count" && !q.claimed && cur >= goal,
    };
  }).filter(Boolean);
}

/** 정산 미리보기용: 마감 판정과 이미 달성한 미수령 보상 */
export function judgeCloseQuests(state, preview) {
  return (state.quests || []).map((q) => {
    const def = questDef(q.id);
    if (!def || q.claimed) return null;
    const count = def.kind === "count";
    if (count && (def.read(state.ledger) || 0) < (q.goal ?? def.goal)) return null;
    return { id: def.id, title: titleFor(def, q), ok: count || Boolean(def.check(preview, q)), gold: def.gold, hearts: def.hearts, exp: def.exp };
  }).filter(Boolean);
}
