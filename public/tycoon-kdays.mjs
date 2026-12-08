// 한국 특화 날짜 이벤트 (축 10 보강). 게임 속 날짜가 아니라 실제 달력(기기 현지 시각)에 맞추고, 해마다 같은 날짜에 다시 열린다.
// 전부 자동 연출형: 챙기지 않아도 손해가 없고 챙기면 보너스만 붙는다. 제야의 종·신년은 tycoon-newyear.mjs.
//   · 동지(12/21~12/23): 팥죽 한정 메뉴. 팥죽을 팔 때마다 그날(게임 하루) PC 고장 확률이 조금 줄어든다 (액운 방지).
//   · 정월대보름(음력 1/15 하루 = 설 14일 뒤): 오곡밥 한정 메뉴, 부럼 깨기 1번(인기도 + 그날 PC 고장 소폭 감소).
//   · 삼일절(3/1)·광복절(8/15): 입구에 태극기 게양 + 태극기 장식 파츠 지급. 기념·장식만 (효과 없음).
//   · 설 연휴(음력 1/1 앞뒤 하루 + 일요일이 끼면 대체 하루): 손님 유입 소폭 증가, 설 당일은 가족 단위 입장,
//     떡국 재판매, 한복 저고리 파츠 지급, 알바 세뱃돈(선택), 단골 덕담 1번. 추석은 날짜 표만 미리 둔다.
// 수치는 사용자 확정(2026-12-07). 순수 ESM (브라우저·Node 테스트 공용, 시스템 이모지 금지). 엔진과 서로 import 하지 않는다.

export const KDAYS = {
  dongji: {
    id: "dongji", title: "동지", month: 12, fromDay: 21, toDay: 23,
    recipeId: "dongji_patjuk", price: 56,
    wardPerBowl: 0.02, // 팥죽 1그릇마다 그날 PC 고장 확률 -2%
    wardMax: 0.2, //      하루 최대 -20% (10그릇)
    desc: "팥죽을 팔 때마다 그날 PC 고장이 조금 줄어요. 안 팔아도 손해는 없어요.",
  },
};

/** 설 연휴 수치 (사용자 확정 2026-12-07) */
export const SEOL = {
  id: "seol", title: "설 연휴",
  spawnMult: 1.15, //   연휴 내내 손님 유입
  dayCrowdMult: 1.3, // 설 당일 학생·직장인 비중
  familyChance: 0.3, // 설 당일 입장 손님이 가족(2~3명)일 확률 — 유입 총량은 그대로, 같이 들어오기만 한다
  sebaePerStaff: 100, // 세뱃돈: 고용 중인 알바 1명당
  deokdamHearts: 30, // 단골 덕담
  part: "cp_seol_hanbok",
  desc: "연휴엔 손님이 조금 더 오고, 설 당일엔 가족끼리 와요. 세뱃돈은 안 줘도 괜찮아요.",
};

/** 정월대보름 수치 (사용자 확정 2026-12-07). 음력 1/15 = 설 14일 뒤 하루 */
export const BOREUM = {
  id: "daeboreum", title: "정월대보름",
  recipeId: "boreum_ogokbap", price: 58,
  crackHearts: 30, // 부럼 깨기 (그날 1번)
  crackWard: 0.1, //  부럼을 깨면 그날(실제 하루) PC 고장 확률 -10%
  desc: "부럼을 깨면 오늘 PC 고장이 조금 줄어요. 안 깨도 손해는 없어요.",
};

/** 국경일 (기념·장식만 — 할인·매출·유입 효과 없음). 현충일 같은 추모일은 넣지 않는다 */
export const NATIONAL = {
  samil: { id: "samil", title: "삼일절", month: 3, day: 1 },
  gwangbok: { id: "gwangbok", title: "광복절", month: 8, day: 15 },
};
export const NATIONAL_PART = "cp_national_taegeuk_flag";

/** 음력 명절의 양력 날짜 (월, 일). 표에 없는 해는 열리지 않는다 — 해마다 표를 이어 붙인다 */
export const LUNAR_DATES = {
  seol: { 2027: [2, 6], 2028: [1, 26], 2029: [2, 13], 2030: [2, 3] },
  chuseok: { 2027: [9, 15], 2028: [10, 3], 2029: [9, 22], 2030: [9, 12] }, // 추석(송편)은 아직 이벤트 없음 — 날짜만
};

export const SEOL_DEOKDAM = [
  "새해 복 많이 받게. 올해도 가게 번창하시게.", "사장님, 올해는 하는 일마다 술술 풀릴 거요.",
  "건강이 제일이야. 밥 잘 챙겨 먹고 장사하시게.", "작년에도 여기 덕에 잘 놀았네. 올해도 잘 부탁하네.",
];

const two = (n) => String(n).padStart(2, "0");
const DAY_MS = 86400000;

/** 그 해 명절 연휴: 당일 앞뒤 하루, 사흘 중 일요일이 있으면 하루 더(대체공휴일). { from, to, main } (현지 0시 ms) 또는 null */
export function lunarHoliday(kind, year) {
  const md = LUNAR_DATES[kind]?.[year];
  if (!md) return null;
  const at = (off) => new Date(year, md[0] - 1, md[1] + off);
  const sunday = [-1, 0, 1].some((o) => at(o).getDay() === 0);
  return { from: at(-1).getTime(), to: at(sunday ? 2 : 1).getTime(), main: at(0).getTime() };
}

/** 실제 시각의 설 연휴 상태. { year, main(설 당일인지), until } 또는 null */
export function seolPhase(now = Date.now()) {
  const d = new Date(now);
  const h = lunarHoliday("seol", d.getFullYear());
  if (!h) return null;
  const today = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  if (today < h.from || today > h.to) return null;
  const end = new Date(h.to);
  return { year: d.getFullYear(), main: today === h.main, until: `${end.getMonth() + 1}월 ${end.getDate()}일까지` };
}

/** 실제 시각이 정월대보름(설 14일 뒤)이면 그 해, 아니면 0 */
export function boreumYear(now = Date.now()) {
  const d = new Date(now);
  const md = LUNAR_DATES.seol[d.getFullYear()];
  if (!md) return 0;
  const b = new Date(d.getFullYear(), md[0] - 1, md[1] + 14);
  return b.getMonth() === d.getMonth() && b.getDate() === d.getDate() ? d.getFullYear() : 0;
}

/** 실제 시각에 열려 있는 날짜 이벤트 id ("" = 없음) */
export function kdayActive(now = Date.now()) {
  const d = new Date(now);
  const m = d.getMonth() + 1, day = d.getDate();
  for (const k of Object.values(KDAYS)) if (m === k.month && day >= k.fromDay && day <= k.toDay) return k.id;
  for (const n of Object.values(NATIONAL)) if (m === n.month && day === n.day) return n.id;
  if (seolPhase(now)) return "seol";
  if (boreumYear(now)) return "daeboreum";
  return "";
}

const freshSeol = (year = null) => ({ year, main: false, gifted: false, sebae: false, deokdam: "" });

// 한 번 점검한 기록은 다시 훑지 않는다 (엔진이 매 틱 부른다). seol·boreum 을 통째로 바꾸는 곳은 이 파일뿐이고 항상 올바른 모양으로 넣는다
const checkedKdays = new WeakSet();
export function ensureKdays(state) {
  const k = state.kdays;
  if (k && checkedKdays.has(k)) return k;
  if (!k || typeof k !== "object" || Array.isArray(k)) state.kdays = { active: "", until: "", wardDay: 0, bowls: 0, seol: freshSeol(), boreum: { year: null, cracked: false }, queue: [] };
  else {
    if (typeof k.active !== "string") k.active = "";
    if (typeof k.until !== "string") k.until = "";
    k.wardDay = Number.isFinite(k.wardDay) ? k.wardDay : 0;
    k.bowls = Number.isFinite(k.bowls) && k.bowls > 0 ? Math.floor(k.bowls) : 0;
    if (!k.seol || typeof k.seol !== "object" || Array.isArray(k.seol)) k.seol = freshSeol();
    else {
      const f = freshSeol();
      for (const key of Object.keys(f)) if (key !== "year" && typeof k.seol[key] !== typeof f[key]) k.seol[key] = f[key];
      if (!Number.isFinite(k.seol.year)) k.seol.year = null;
    }
    if (!k.boreum || typeof k.boreum !== "object" || Array.isArray(k.boreum)) k.boreum = { year: null, cracked: false };
    else { k.boreum.cracked = k.boreum.cracked === true; if (!Number.isFinite(k.boreum.year)) k.boreum.year = null; }
    if (!Array.isArray(k.queue)) k.queue = [];
  }
  checkedKdays.add(state.kdays);
  return state.kdays;
}

let cacheKey = -1, cacheId = "", cacheUntil = "", cacheSeol = null, cacheBoreum = 0;
/** 실제 시각에 맞춰 열린 이벤트를 갱신한다 (엔진이 매 틱 부른다 — 분 단위로만 다시 계산) */
export function syncKdays(state, now = Date.now()) {
  const k = ensureKdays(state);
  const key = Math.floor(now / 60000);
  if (key !== cacheKey) {
    cacheKey = key;
    cacheId = kdayActive(now);
    const def = KDAYS[cacheId];
    cacheSeol = cacheId === "seol" ? seolPhase(now) : null;
    cacheBoreum = cacheId === "daeboreum" ? boreumYear(now) : 0;
    cacheUntil = def ? `${def.month}월 ${def.toDay}일까지` : cacheSeol ? cacheSeol.until : cacheBoreum || NATIONAL[cacheId] ? "오늘 하루" : "";
  }
  k.active = cacheId;
  k.until = cacheUntil;
  if (cacheSeol) {
    if (k.seol.year !== cacheSeol.year) k.seol = freshSeol(cacheSeol.year); // 해가 바뀌면 세뱃돈·덕담·선물을 새로
    k.seol.main = cacheSeol.main;
    if (!k.seol.gifted) {
      k.seol.gifted = true;
      const owned = state.meta?.unlocks?.cosmetics;
      const got = Array.isArray(owned) && !owned.includes(SEOL.part);
      if (got) owned.push(SEOL.part);
      k.queue.push({ kind: "seol-gift", year: k.seol.year, parts: got ? [SEOL.part] : [] });
    }
  } else if (k.seol.main) k.seol.main = false;
  if (NATIONAL[cacheId]) {
    // 국경일: 태극기 장식 파츠를 한 번 받는다 (이미 있으면 조용히 넘어간다)
    const owned = state.meta?.unlocks?.cosmetics;
    if (Array.isArray(owned) && !owned.includes(NATIONAL_PART)) {
      owned.push(NATIONAL_PART);
      k.queue.push({ kind: "national-gift", id: cacheId, title: NATIONAL[cacheId].title, parts: [NATIONAL_PART] });
    }
  }
  if (cacheBoreum && k.boreum.year !== cacheBoreum) k.boreum = { year: cacheBoreum, cracked: false }; // 해마다 부럼을 새로
  return k;
}

/** 설 연휴 효과 (평소엔 전부 1). 설 당일만 학생·직장인 비중이 오른다 */
const NO_FX = Object.freeze({ spawnMult: 1, crowdMult: Object.freeze({}) });
const SEOL_FX = Object.freeze({ spawnMult: SEOL.spawnMult, crowdMult: Object.freeze({}) });
const SEOL_MAIN_FX = Object.freeze({ spawnMult: SEOL.spawnMult, crowdMult: Object.freeze({ student: SEOL.dayCrowdMult, worker: SEOL.dayCrowdMult }) });
export function kdayEffects(state) {
  const k = state?.kdays;
  if (!k || k.active !== "seol") return NO_FX;
  return k.seol?.main ? SEOL_MAIN_FX : SEOL_FX;
}

/** 설 당일인지 (가족 단위 입장 연출) */
export function seolMainDay(state) {
  return Boolean(state?.kdays?.active === "seol" && state.kdays.seol?.main);
}

/** 세뱃돈을 줄 수 있는지 (연휴 중 1번) */
export function sebaeDue(state) {
  const k = state?.kdays;
  return Boolean(k && k.active === "seol" && !k.seol.sebae);
}
export function markSebae(state) {
  state.kdays.seol.sebae = true;
}

/** 단골 덕담: 연휴 중 처음 온 단골이 한 번 남긴다. 남겼으면 덕담 문장, 아니면 "" */
export function claimDeokdam(state, name, rand = Math.random) {
  const k = state?.kdays;
  if (!k || k.active !== "seol" || k.seol.deokdam) return "";
  const line = SEOL_DEOKDAM[Math.floor(rand() * SEOL_DEOKDAM.length)] || SEOL_DEOKDAM[0];
  k.seol.deokdam = `${String(name || "단골")}: ${line}`;
  k.queue.push({ kind: "deokdam", year: k.seol.year, name: String(name || "단골"), line, hearts: SEOL.deokdamHearts });
  return line;
}

/** 화면이 가져가서 연출할 일들 (가져가면 비운다) */
export function drainKdays(state) {
  const k = state?.kdays;
  if (!k || !k.queue?.length) return [];
  const out = k.queue;
  k.queue = [];
  return out;
}

/** 한정 메뉴가 지금 열려 있는지 (RECIPES 의 limited.real 값) */
export function kdayMenuOpen(state, id) {
  if (id === "newyear") return state?.kdays?.active === "seol"; // 떡국은 설 연휴에도 다시 판다
  return Boolean(id && state?.kdays?.active === id);
}

/** 오늘(게임 하루) 판 팥죽 그릇 수 */
export function dongjiBowls(state) {
  const k = state?.kdays;
  return k && k.active === "dongji" && k.wardDay === (state.day || 1) ? k.bowls : 0;
}

/** 팥죽 한 그릇 판매 기록 (동지 기간에만 센다) */
export function recordDongjiBowl(state, recipeId) {
  const k = state?.kdays;
  if (!k || k.active !== "dongji" || recipeId !== KDAYS.dongji.recipeId) return 0;
  const day = state.day || 1;
  if (k.wardDay !== day) { k.wardDay = day; k.bowls = 0; }
  k.bowls += 1;
  return k.bowls;
}

/** 액운 방지: 오늘 PC 고장 확률 감소율 (0 ~ wardMax) */
export function dongjiWard(state) {
  const D = KDAYS.dongji;
  return Math.min(D.wardMax, dongjiBowls(state) * D.wardPerBowl);
}

/** 오늘 부럼을 깰 수 있는지 (정월대보름, 1번) */
export function crackDue(state) {
  const k = state?.kdays;
  return Boolean(k && k.active === "daeboreum" && !k.boreum.cracked);
}
export function markCracked(state) {
  state.kdays.boreum.cracked = true;
}
/** 부럼 효과: 정월대보름에 부럼을 깼으면 그날 PC 고장 감소율 */
export function boreumWard(state) {
  const k = state?.kdays;
  return k && k.active === "daeboreum" && k.boreum?.cracked ? BOREUM.crackWard : 0;
}

/** PC 고장 확률에 곱하는 배율 (평소 1) */
export function kdayBluescreenMult(state) {
  return 1 - dongjiWard(state) - boreumWard(state);
}

/** 상단 배너 한 줄. 평소엔 null */
export function kdayBanner(state) {
  const k = state?.kdays;
  if (!k || !k.active) return null;
  if (k.active === "dongji") {
    const pct = Math.round(dongjiWard(state) * 100);
    return { kind: "dongji", strong: "동지", text: pct ? `팥죽 · PC 고장 -${pct}%` : "팥죽 한정 판매" };
  }
  if (NATIONAL[k.active]) return { kind: "national", strong: NATIONAL[k.active].title, text: "태극기를 달았어요" };
  if (k.active === "daeboreum") return { kind: "daeboreum", strong: "정월대보름", text: k.boreum.cracked ? `오곡밥 · PC 고장 -${Math.round(BOREUM.crackWard * 100)}%` : "부럼 깨기 · 오곡밥 판매" };
  if (k.active === "seol") return { kind: "seol", strong: k.seol.main ? "설날" : "설 연휴", text: k.seol.main ? "가족 손님이 와요 · 떡국 판매" : "손님이 조금 더 와요 · 떡국 판매" };
  return null;
}
