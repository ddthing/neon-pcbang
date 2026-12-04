// 타이쿤 v3 Phase 2 — 알바 피로도, 근무 교대, 교육(특성), 결근.
import { BALANCE } from "./tycoon-balance.mjs";
import { recordOutsideCash } from "./tycoon-economy.mjs";
import { STAFF_TYPES } from "./tycoon-engine.mjs";
import { hasPerk } from "./tycoon-achievements.mjs";

const S = () => BALANCE.staff;

export const SHIFTS = {
  full: { label: "풀타임", desc: "영업 내내 (심야 포함)" },
  am: { label: "오전", desc: "09:00–16:00" },
  pm: { label: "오후", desc: "16:00–마감 (심야 포함)" },
  peak: { label: "피크", desc: "12:00-14:00 · 19:00-22:00" },
};

/** 피크 교대 근무 구간(분). 점심 12~14시, 저녁 19~22시. */
export const PEAK_WINDOWS = [[12 * 60, 14 * 60], [19 * 60, 22 * 60]];

/** BALANCE.staff.shiftWage 에 없는 교대의 일급 배율 (balance 파일은 공용이라 여기 둔다) */
const EXTRA_SHIFT_WAGE = { peak: 0.75 };

export function isPeakMinute(m) {
  return PEAK_WINDOWS.some(([a, b]) => m >= a && m < b);
}

// ── 숙련도 ────────────────────────────────────────────────
// 작업 1건 = XP 1. xp 는 해당 레벨에 도달하는 누적 XP.
export const PROFICIENCY_LEVELS = [
  { lv: 0, xp: 0, label: "신입", speedMult: 1.0, fatigueMult: 1.0, tipBonus: 0 },
  { lv: 1, xp: 20, label: "적응", speedMult: 1.04, fatigueMult: 0.96, tipBonus: 0.02 },
  { lv: 2, xp: 60, label: "능숙", speedMult: 1.08, fatigueMult: 0.92, tipBonus: 0.04 },
  { lv: 3, xp: 140, label: "베테랑", speedMult: 1.12, fatigueMult: 0.88, tipBonus: 0.06 },
  { lv: 4, xp: 280, label: "에이스", speedMult: 1.16, fatigueMult: 0.84, tipBonus: 0.08 },
  { lv: 5, xp: 500, label: "전설의 알바", speedMult: 1.2, fatigueMult: 0.8, tipBonus: 0.1 },
];
export const PROFICIENCY_MAX_LV = PROFICIENCY_LEVELS.length - 1;

function profLevelForXp(xp) {
  let lv = 0;
  for (const p of PROFICIENCY_LEVELS) if (xp >= p.xp) lv = p.lv;
  return lv;
}

export const TRAITS = {
  fast: { label: "손이 빠름", desc: "이동 속도 +20%" },
  careful: { label: "꼼꼼함", desc: "피로해도 실수 없음" },
  charm: { label: "친화력", desc: "손님 팁 +15%" },
  stamina: { label: "체력왕", desc: "피로 누적 −30%" },
};

export function freshStaffMgmt() {
  const out = {};
  for (const t of STAFF_TYPES) out[t.id] = freshStaffRecord();
  return out;
}

function freshStaffRecord() {
  return { fatigue: 0, shift: "full", trait: null, offDay: null, xp: 0, lv: 0 };
}

function findRosterEntry(state, key) {
  return (state?.staffRoster || []).find((r) => r.uid === key || r.mgmtKey === key || r.type === key) || null;
}

function resolveHiredLv(state, key) {
  const r = findRosterEntry(state, key);
  if (r) return r.lv || 1;
  return state?.staffHired?.[key] || 0;
}

export function staffRecord(state, typeId) {
  if (!state.staffMgmt) state.staffMgmt = freshStaffMgmt();
  if (!state.staffMgmt[typeId]) state.staffMgmt[typeId] = freshStaffRecord();
  const rec = state.staffMgmt[typeId];
  // 구세이브: xp/lv 가 없거나 깨진 값이면 보정
  if (!Number.isFinite(rec.xp) || rec.xp < 0) rec.xp = 0;
  if (!Number.isFinite(rec.lv) || rec.lv < 0) rec.lv = 0;
  rec.lv = Math.min(PROFICIENCY_MAX_LV, Math.max(rec.lv, profLevelForXp(rec.xp)));
  return rec;
}

/** 숙련도 요약: 현재 XP·레벨·다음 레벨 XP와 보너스 배율 */
export function staffProficiency(state, typeId) {
  const rec = staffRecord(state, typeId);
  const p = PROFICIENCY_LEVELS[rec.lv];
  const next = PROFICIENCY_LEVELS[rec.lv + 1] || null;
  return {
    xp: rec.xp,
    lv: rec.lv,
    label: p.label,
    nextXp: next ? next.xp : null,
    progressPct: next ? Math.min(100, Math.round(((rec.xp - p.xp) / (next.xp - p.xp)) * 100)) : 100,
    speedMult: p.speedMult,
    fatigueMult: p.fatigueMult,
    tipBonus: p.tipBonus,
  };
}

export function isAbsent(state, typeId) {
  return staffRecord(state, typeId).offDay === state.day;
}

export function onShift(state, typeId) {
  if (isAbsent(state, typeId)) return false;
  const shift = staffRecord(state, typeId).shift;
  const m = state.minutes;
  if (shift === "am") return m < 16 * 60;
  if (shift === "pm") return m >= 16 * 60;
  if (shift === "peak") return isPeakMinute(m);
  return true;
}

/** 오늘 일급 배율 (교대 · 결근) */
export function wageFactor(state, typeId) {
  if (isAbsent(state, typeId)) return 0;
  const shift = staffRecord(state, typeId).shift;
  return S().shiftWage[shift] ?? EXTRA_SHIFT_WAGE[shift] ?? 1;
}

export function setShift(state, typeId, shift) {
  if ((state.level || 1) < BALANCE.unlockLevel.staffMgmt) return { ok: false, reason: "level" };
  if (!SHIFTS[shift]) return { ok: false };
  if (!resolveHiredLv(state, typeId)) return { ok: false, reason: "hire" };
  staffRecord(state, typeId).shift = shift;
  return { ok: true };
}

export function trainCost(state, typeId) {
  return S().trainCostBase + S().trainCostPerLv * resolveHiredLv(state, typeId);
}

/** 교육: 비용 지불 + 다음 날 결근(일급 없음), 특성은 즉시 부여 */
export function trainStaff(state, typeId, trait) {
  if ((state.level || 1) < BALANCE.unlockLevel.staffMgmt) return { ok: false, reason: "level" };
  if (!TRAITS[trait]) return { ok: false };
  if (!resolveHiredLv(state, typeId)) return { ok: false, reason: "hire" };
  const rec = staffRecord(state, typeId);
  if (rec.offDay === state.day + 1) return { ok: false, reason: "already" };
  const cost = trainCost(state, typeId);
  if (state.gold < cost) return { ok: false, reason: "gold" };
  state.gold -= cost;
  recordOutsideCash(state, "직원 교육", -cost);
  rec.trait = trait;
  rec.offDay = state.day + 1;
  return { ok: true, cost };
}

export function staffSpeedMult(state, typeId) {
  const rec = staffRecord(state, typeId);
  let m = 1;
  if (rec.fatigue >= S().slowAt) m *= S().slowMult;
  if (rec.trait === "fast") m *= S().fastTraitMult;
  m *= PROFICIENCY_LEVELS[rec.lv].speedMult;
  return m;
}

/** 작업 1건 처리 후 피로 누적 + 숙련도 XP 적립. 실수·레벨업 여부를 돌려줌 */
export function staffWorked(state, typeId, rand = Math.random) {
  const rec = staffRecord(state, typeId);
  const lv = resolveHiredLv(state, typeId) || 1;
  let gain = S().fatiguePerTask;
  if (lv >= 3) gain *= S().fatigueLv3Mult;
  if (hasPerk(state, "kind")) gain *= S().kindPerkMult;
  if (rec.trait === "stamina") gain *= S().staminaTraitMult;
  gain *= PROFICIENCY_LEVELS[rec.lv].fatigueMult;
  const mistake = rec.fatigue >= S().mistakeAt && rec.trait !== "careful" && rand() < S().mistakeChance;
  rec.fatigue = Math.min(100, rec.fatigue + gain);
  rec.xp += 1;
  const prevLv = rec.lv;
  rec.lv = Math.min(PROFICIENCY_MAX_LV, Math.max(rec.lv, profLevelForXp(rec.xp)));
  return { mistake, leveledUp: rec.lv > prevLv, profLv: rec.lv };
}

/** 대기·비번 중 회복 */
export function staffRest(state, typeId, gameMin, { offShift = false } = {}) {
  const rec = staffRecord(state, typeId);
  let r = S().recoverPer10Min * (gameMin / 10);
  if ((state.placedFurniture || []).some((f) => f.itemId === "rest_sofa")) r *= S().sofaRecoverMult;
  if (offShift) r *= S().offShiftRecoverMult;
  rec.fatigue = Math.max(0, rec.fatigue - r);
}

/** 정산 때: 피로 100이면 다음 날 결근, 아니면 밤사이 회복 */
export function staffOvernight(state) {
  const absentNext = [];
  const roster = Array.isArray(state.staffRoster) && state.staffRoster.length
    ? state.staffRoster.map((r) => ({ type: r.type, key: r.mgmtKey || r.type }))
    : STAFF_TYPES.filter((t) => state.staffHired?.[t.id]).map((t) => ({ type: t.id, key: t.id }));
  const handled = new Set();
  for (const w of roster) {
    if (handled.has(w.key)) continue;
    handled.add(w.key);
    const rec = staffRecord(state, w.key);
    if (rec.fatigue >= S().absentAt && rec.offDay !== state.day + 1) {
      rec.offDay = state.day + 1;
      rec.fatigue = 40;
      absentNext.push(w.type);
    } else {
      rec.fatigue = Math.max(0, rec.fatigue - S().overnightRecover);
    }
  }
  return absentNext;
}

export function tipMult(state) {
  if (!state.staffHired?.cat_server) return 1;
  if (staffRecord(state, "cat_server").trait === "charm") return S().charmTipMult;
  for (const r of state.staffRoster || []) {
    if (r.type === "cat_server" && staffRecord(state, r.mgmtKey || r.type).trait === "charm") return S().charmTipMult;
  }
  return 1;
}
