// 타이쿤 v3 Phase 2 — 알바 피로도, 근무 교대, 교육(특성), 결근.
import { BALANCE } from "./tycoon-balance.mjs";
import { recordOutsideCash, payLive, staffWageRows } from "./tycoon-economy.mjs";
import { STAFF_TYPES } from "./tycoon-engine.mjs";
import { hasPerk } from "./tycoon-achievements.mjs";
import { featureOpen } from "./tycoon-unlocks.mjs";

const S = () => BALANCE.staff;

export const SHIFTS = {
  full: { label: "풀타임", desc: "영업 내내 (심야 포함)" },
  am: { label: "오전", desc: "09:00–16:00", legacy: true },
  pm: { label: "오후", desc: "16:00–마감 (심야 포함)", legacy: true },
  peak: { label: "피크", desc: "12:00-14:00 · 19:00-22:00" },
  day: { label: "주간 전담", desc: "09:00–19:00" },
  night: { label: "심야 전담", desc: "22:00–마감 (심야 수당 ×1.5)" },
  custom: { label: "직접 편성", desc: "시간대 막대를 눌러 근무 블록을 고르세요", hidden: true },
};

// ── 근무 블록 (축 4) ─────────────────────────────────────
// 하루를 시간대(브리핑과 같은 DAY_PARTS)로 나누고, 알바마다 일하는 블록을 고른다.
// tycoon-market 의 DAY_PARTS 와 같은 경계 (순환 import 를 피하려고 시각만 여기 둔다).
export const SHIFT_BLOCKS = [
  { id: "morning", from: 9, to: 12, name: "오전" },
  { id: "lunch", from: 12, to: 14, name: "점심" },
  { id: "afternoon", from: 14, to: 16, name: "오후" },
  { id: "school", from: 16, to: 19, name: "하교" },
  { id: "evening", from: 19, to: 22, name: "퇴근" },
  { id: "late", from: 22, to: 24, name: "심야 전" },
  { id: "night", from: 24, to: 30, name: "심야", needsNight: true },
];
const ALL_BLOCKS = SHIFT_BLOCKS.map((b) => b.id);
/** 프리셋 → 근무 블록 */
export const SHIFT_PRESET_BLOCKS = {
  full: ALL_BLOCKS,
  am: ["morning", "lunch", "afternoon"],
  pm: ["school", "evening", "late", "night"],
  peak: ["lunch", "evening"],
  day: ["morning", "lunch", "afternoon", "school"],
  night: ["late", "night"],
};
/** 22시 이후 근무 시간당 일급 가산 (심야 수당) */
export const NIGHT_WAGE_MULT = 1.5;
/** 연속 근무가 이 시간(분)을 넘으면 피로가 더 빨리 쌓인다 */
export const LONG_SHIFT_MINUTES = 8 * 60;
export const LONG_SHIFT_FATIGUE_MULT = 1.2;
const DAY_HOURS = 15; // 09~24시: 일급 1.0 기준 시간

function blockAt(minutes) {
  const h = minutes / 60;
  return SHIFT_BLOCKS.find((b) => h >= b.from && h < b.to) || SHIFT_BLOCKS[0];
}

function nightOpen(state) {
  return !!(state?.pricing?.night && state?.licenses?.night);
}

/** 피크 교대 근무 구간(분). 점심 12~14시, 저녁 19~22시. */
export const PEAK_WINDOWS = [[12 * 60, 14 * 60], [19 * 60, 22 * 60]];

/** BALANCE.staff.shiftWage 에 없는 교대의 일급 배율 (balance 파일은 공용이라 여기 둔다).
 *  day·night·custom 은 블록 시간 비례 + 심야 수당으로 계산한다 (blockWageFactor). */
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

/** 이 알바가 일하는 블록 id 목록 (프리셋이면 프리셋 블록, 직접 편성이면 rec.blocks) */
export function shiftBlocks(state, typeId) {
  const rec = staffRecord(state, typeId);
  if (rec.shift === "custom") {
    const list = Array.isArray(rec.blocks) ? rec.blocks.filter((id) => ALL_BLOCKS.includes(id)) : [];
    return list.length ? list : ALL_BLOCKS.slice();
  }
  return (SHIFT_PRESET_BLOCKS[rec.shift] || ALL_BLOCKS).slice();
}

export function onShift(state, typeId) {
  if (isAbsent(state, typeId)) return false;
  return shiftBlocks(state, typeId).includes(blockAt(state.minutes).id);
}

/** 블록 근무 시간과 심야 수당으로 낸 일급 배율 (09~24시 15시간 = 1.0) */
export function blockWageFactor(state, blocks) {
  let units = 0;
  for (const b of SHIFT_BLOCKS) {
    if (!blocks.includes(b.id)) continue;
    if (b.needsNight && !nightOpen(state)) continue;
    const hours = b.to - b.from;
    units += hours * (b.from >= 22 ? NIGHT_WAGE_MULT : 1);
  }
  return Math.round((units / DAY_HOURS) * 100) / 100;
}

/** 오늘 일급 배율 (교대 · 결근) */
export function wageFactor(state, typeId) {
  if (isAbsent(state, typeId)) return 0;
  return shiftWageFactor(state, typeId);
}

/** 교대 편성만 본 일급 배율 (결근 무시) */
export function shiftWageFactor(state, typeId) {
  const shift = staffRecord(state, typeId).shift;
  const fixed = S().shiftWage[shift] ?? EXTRA_SHIFT_WAGE[shift];
  if (fixed != null) return fixed;
  if (shift === "full" || !SHIFTS[shift]) return 1;
  return blockWageFactor(state, shiftBlocks(state, typeId));
}

/** 지금까지 쉬지 않고 이어서 일한 분 (현재 블록까지, 근무 중이 아니면 0) */
export function continuousWorkMinutes(state, typeId) {
  if (!onShift(state, typeId)) return 0;
  const blocks = shiftBlocks(state, typeId);
  const m = state.minutes;
  let start = blockAt(m).from * 60;
  for (let i = SHIFT_BLOCKS.findIndex((b) => b.id === blockAt(m).id) - 1; i >= 0; i -= 1) {
    if (!blocks.includes(SHIFT_BLOCKS[i].id)) break;
    start = SHIFT_BLOCKS[i].from * 60;
  }
  return Math.max(0, m - start);
}

/** 블록 묶음의 일급 배율: 프리셋과 같은 묶음이면 프리셋 값, 아니면 시간 비례 */
function blocksWageFactor(state, blocks) {
  const ordered = ALL_BLOCKS.filter((id) => blocks.includes(id));
  const preset = Object.keys(SHIFT_PRESET_BLOCKS).find((k) => !SHIFTS[k]?.legacy
    && SHIFT_PRESET_BLOCKS[k].length === ordered.length && SHIFT_PRESET_BLOCKS[k].every((id, i) => id === ordered[i]));
  const fixed = preset ? (S().shiftWage[preset] ?? EXTRA_SHIFT_WAGE[preset]) : null;
  if (fixed != null) return fixed;
  return blockWageFactor(state, ordered);
}

/**
 * 영업 중 교대 변경 정산. 일급은 문 열 때 그 순간의 편성으로 한 번 내므로, 짧은 교대로 열고 나서 늘리면 공짜 근무가 된다.
 * 문 열 때 값을 치른 블록(ledger.open.wageBlocks)에 아직 안 끝난 새 블록이 더해지면 그 차액을 바로 낸다. 줄일 때 환불은 없다.
 * 골드가 모자라면 편성을 되돌리고 { ok:false, reason:"gold", cost } 를 돌려준다. 영업 준비 중·마감 뒤 변경은 무료.
 */
function settleShiftRaise(state, key, rec, prev) {
  const L = state.ledger;
  const open = L?.open;
  if (!L?.openPaid || state.dayPhase !== "open" || !open?.wageFactor || !(key in open.wageFactor)) return null;
  const paidBlocks = open.wageBlocks?.[key] || [];
  const now = shiftBlocks(state, key);
  const left = SHIFT_BLOCKS.filter((b) => b.to * 60 > state.minutes).map((b) => b.id); // 이미 지난 시간대 몫은 받지 않는다
  const union = ALL_BLOCKS.filter((id) => paidBlocks.includes(id) || (now.includes(id) && left.includes(id)));
  if (union.length === paidBlocks.length) return null;
  const target = blocksWageFactor(state, union);
  const base = staffWageRows(state).find((r) => r.key === key)?.base || 0;
  const due = Math.max(0, Math.round(base * (target - open.wageFactor[key]) * (open.grace?.fixed ?? 1)));
  if (due > 0 && !isAbsent(state, key)) {
    if (state.gold < due) {
      rec.shift = prev.shift;
      if (prev.blocks) rec.blocks = prev.blocks; else delete rec.blocks;
      return { ok: false, reason: "gold", cost: due };
    }
    payLive(state, "wage", due);
  } else if (due > 0) return null; // 오늘 결근이면 일하지 않으니 받지 않는다 (기록도 그대로)
  open.wageFactor[key] = Math.max(open.wageFactor[key], target);
  (open.wageBlocks ||= {})[key] = union;
  return due > 0 ? { ok: true, charged: due } : null;
}

/**
 * 영업 중에 결근이 정해진 알바의 오늘 일급을 돌려준다. 일급은 문 열 때 미리 냈으므로
 * 「알바 결근」 이벤트(9시)가 영업 시작 뒤에 나면 오지 않은 알바 몫까지 빠져나가던 문제 (12-18 점검).
 * 돌려준 금액을 돌려준다 (없으면 0). 같은 날 두 번 돌려주지 않는다
 */
export function refundAbsentWage(state, key) {
  const L = state?.ledger;
  const open = L?.open;
  if (!L?.openPaid || !open?.wageFactor || !(open.wageFactor[key] > 0)) return 0;
  const base = staffWageRows(state).find((r) => r.key === key)?.base || 0;
  const back = Math.round(base * open.wageFactor[key] * (open.grace?.fixed ?? 1));
  open.wageFactor[key] = 0;
  if (open.wageBlocks) open.wageBlocks[key] = [];
  if (back > 0) payLive(state, "wage", -back);
  return back;
}

export function setShift(state, typeId, shift) {
  if (!featureOpen(state, "staffMgmt")) return { ok: false, reason: "level" };
  if (!SHIFTS[shift]) return { ok: false };
  if (!resolveHiredLv(state, typeId)) return { ok: false, reason: "hire" };
  const rec = staffRecord(state, typeId);
  const prev = { shift: rec.shift, blocks: rec.blocks };
  if (shift === "custom") rec.blocks = shiftBlocks(state, typeId);
  rec.shift = shift;
  return settleShiftRaise(state, typeId, rec, prev) || { ok: true };
}

/** 시간대 막대에서 블록 하나를 켜고 끈다. 최소 한 블록은 남긴다. */
export function toggleShiftBlock(state, typeId, blockId) {
  if (!featureOpen(state, "staffMgmt")) return { ok: false, reason: "level" };
  if (!ALL_BLOCKS.includes(blockId)) return { ok: false };
  if (!resolveHiredLv(state, typeId)) return { ok: false, reason: "hire" };
  const rec = staffRecord(state, typeId);
  const cur = shiftBlocks(state, typeId);
  const next = cur.includes(blockId) ? cur.filter((id) => id !== blockId) : [...cur, blockId];
  if (!next.length) return { ok: false, reason: "empty" };
  const ordered = ALL_BLOCKS.filter((id) => next.includes(id));
  const preset = Object.keys(SHIFT_PRESET_BLOCKS).find((k) => !SHIFTS[k]?.legacy
    && SHIFT_PRESET_BLOCKS[k].length === ordered.length && SHIFT_PRESET_BLOCKS[k].every((id, i) => id === ordered[i]));
  const prev = { shift: rec.shift, blocks: rec.blocks };
  rec.shift = preset || "custom";
  if (preset) delete rec.blocks; else rec.blocks = ordered;
  const settled = settleShiftRaise(state, typeId, rec, prev);
  if (settled && !settled.ok) return settled;
  return { ok: true, shift: rec.shift, ...(settled ? { charged: settled.charged } : {}) };
}

export function trainCost(state, typeId) {
  return S().trainCostBase + S().trainCostPerLv * resolveHiredLv(state, typeId);
}

/** 교육: 비용 지불 + 다음 날 결근(일급 없음), 특성은 즉시 부여 */
export function trainStaff(state, typeId, trait) {
  if (!featureOpen(state, "staffMgmt")) return { ok: false, reason: "level" };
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
  // 연속 근무 8시간이 넘으면 피로가 더 빨리 쌓인다 (교대 편성 · 추가 고용 동기)
  if (continuousWorkMinutes(state, typeId) >= LONG_SHIFT_MINUTES) gain *= LONG_SHIFT_FATIGUE_MULT;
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
