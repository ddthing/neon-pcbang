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
};

export const TRAITS = {
  fast: { label: "손이 빠름", desc: "이동 속도 +20%" },
  careful: { label: "꼼꼼함", desc: "피로해도 실수 없음" },
  charm: { label: "친화력", desc: "손님 팁 +15%" },
  stamina: { label: "체력왕", desc: "피로 누적 −30%" },
};

export function freshStaffMgmt() {
  const out = {};
  for (const t of STAFF_TYPES) out[t.id] = { fatigue: 0, shift: "full", trait: null, offDay: null };
  return out;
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
  if (!state.staffMgmt[typeId]) state.staffMgmt[typeId] = { fatigue: 0, shift: "full", trait: null, offDay: null };
  return state.staffMgmt[typeId];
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
  return true;
}

/** 오늘 일급 배율 (교대 · 결근) */
export function wageFactor(state, typeId) {
  if (isAbsent(state, typeId)) return 0;
  return S().shiftWage[staffRecord(state, typeId).shift] ?? 1;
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
  return m;
}

/** 작업 1건 처리 후 피로 누적. 실수 여부를 돌려줌 */
export function staffWorked(state, typeId, rand = Math.random) {
  const rec = staffRecord(state, typeId);
  const lv = resolveHiredLv(state, typeId) || 1;
  let gain = S().fatiguePerTask;
  if (lv >= 3) gain *= S().fatigueLv3Mult;
  if (hasPerk(state, "kind")) gain *= S().kindPerkMult;
  if (rec.trait === "stamina") gain *= S().staminaTraitMult;
  const mistake = rec.fatigue >= S().mistakeAt && rec.trait !== "careful" && rand() < S().mistakeChance;
  rec.fatigue = Math.min(100, rec.fatigue + gain);
  return { mistake };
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
