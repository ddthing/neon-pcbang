// 한국 특화 날짜 이벤트 (축 10 보강). 게임 속 날짜가 아니라 실제 달력(한국 시각, kstClock)에 맞추고, 해마다 같은 날짜에 다시 열린다.
// 전부 자동 연출형: 챙기지 않아도 손해가 없고 챙기면 보너스만 붙는다. 제야의 종·신년은 tycoon-newyear.mjs.
//   · 동지(12/21~12/23): 팥죽 한정 메뉴. 팥죽을 팔 때마다 그날(게임 하루) PC 고장 확률이 조금 줄어든다 (액운 방지).
//   · 정월대보름(음력 1/15 하루 = 설 14일 뒤): 오곡밥 한정 메뉴, 부럼 깨기 1번(인기도 + 그날 PC 고장 소폭 감소).
//   · 삼일절(3/1)·광복절(8/15): 입구에 태극기 게양 + 태극기 장식 파츠 지급. 기념·장식만 (효과 없음).
//   · 설 연휴(음력 1/1 앞뒤 하루 + 일요일이 끼면 대체 하루): 손님 유입 소폭 증가, 설 당일은 가족 단위 입장,
//     떡국 재판매, 한복 저고리 파츠 지급, 알바 세뱃돈(선택), 단골 덕담 1번. 추석은 날짜 표만 미리 둔다.
//   · 협곡 챔피언십 결승(11월 첫째 토요일, 사용자 확정 12-08): 3일 전부터 예고. 그날 저녁(게임 17~23시) 단체 관람 —
//     아레나가 있으면 관람석 만석·응원 매대 매출 2배·중계 수입 1.5배, 없으면 입구 큰 스크린 + 손님 유입 +10%.
//     대회 시즌 응원 메뉴도 그날은 판다. 한국 팀이 결승에 오르면(70%) 손님들이 환호하고 인기도 +30, 이기면 +30 더.
// 수치는 사용자 확정(2026-12-07). 순수 ESM (브라우저·Node 테스트 공용, 시스템 이모지 금지). 엔진과 서로 import 하지 않는다.

/**
 * 한국 시각(UTC+9 고정)의 달력·시계를 현지 getter(getFullYear·getHours…)로 읽을 수 있는 Date.
 * 해외·기기 시간대가 달라도 날짜 이벤트가 한국 날짜에 열리고 닫힌다 (한국 기기에서는 그대로).
 */
export function kstClock(now = Date.now()) {
  const d = new Date(now);
  return new Date(d.getTime() + (d.getTimezoneOffset() + 540) * 60000);
}

export const KDAYS = {
  dongji: {
    id: "dongji", title: "동지", month: 12, fromDay: 21, toDay: 23,
    recipeId: "dongji_patjuk", price: 56,
    wardPerBowl: 0.02, // 팥죽 1그릇마다 그날 PC 고장 확률 -2%
    wardMax: 0.2, //      하루 최대 -20% (10그릇)
    desc: "팥죽이 한 그릇 나갈 때마다 그날 PC 고장이 조금씩 줄어요.",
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
  desc: "연휴엔 손님이 좀 더 오고, 설 당일엔 가족끼리 놀러 와요.",
};

/** 정월대보름 수치 (사용자 확정 2026-12-07). 음력 1/15 = 설 14일 뒤 하루 */
export const BOREUM = {
  id: "daeboreum", title: "정월대보름",
  recipeId: "boreum_ogokbap", price: 58,
  crackHearts: 30, // 부럼 깨기 (그날 1번)
  crackWard: 0.1, //  부럼을 깨면 그날(실제 하루) PC 고장 확률 -10%
  desc: "부럼을 깨면 오늘 하루 PC 고장이 조금 줄어요.",
};

/** 국경일 (기념·장식만 — 할인·매출·유입 효과 없음). 현충일 같은 추모일은 넣지 않는다 */
export const NATIONAL = {
  samil: { id: "samil", title: "삼일절", month: 3, day: 1 },
  gwangbok: { id: "gwangbok", title: "광복절", month: 8, day: 15 },
};
export const NATIONAL_PART = "cp_national_taegeuk_flag";

/** 협곡 챔피언십 결승 (롤드컵 연상, 사용자 확정 2026-12-08) */
export const FINALS = {
  id: "finals", title: "협곡 챔피언십 결승", month: 11, weekday: 6, // 11월 첫째 토요일
  noticeDays: 3,
  watchHours: [17, 23], // 게임 시각 17~23시 단체 관람
  arenaStall: 2, //       아레나 응원 매대 매출 배율
  caster: 1.5, //         해설 중계 수입 배율
  spawnNoArena: 1.1, //   아레나가 없는 가게: 입구 큰 스크린 관람 손님 유입
  koreaChance: 0.7, //    한국 연상 팀이 결승에 오를 확률
  cheerHearts: 30, //     한국 팀 결승 진출 응원
  winHearts: 30, //       한국 팀 우승
};
/** 결승 상대로 나오는 해외 연상 팀 (실존 팀명이 아닌 지역 분위기 이름) */
export const FINALS_OVERSEAS = ["판다 왕조", "바이킹 레드", "황금 용 게이밍", "로열 크라운", "자유 독수리", "북극 늑대단"];

/** 그해 11월 첫째 토요일 (날짜) */
export function finalsDay(year) {
  const w = new Date(year, FINALS.month - 1, 1).getDay();
  return 1 + ((FINALS.weekday - w + 7) % 7);
}

// 해마다 같은 대진이 나오도록 연도로 고정한 난수 (다시 켜도 바뀌지 않는다)
function yearRand(year, salt) {
  let h = (Math.imul(year, 2654435761) ^ Math.imul(salt, 40503)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** 그해 결승 대진: korea = 한국 연상 팀 진출, home/away = 팀 뽑기용 수(화면에서 팀 목록 길이로 나눈다), homeWins */
export function finalsMatch(year) {
  return {
    year,
    korea: yearRand(year, 1) < FINALS.koreaChance,
    home: Math.floor(yearRand(year, 2) * 1e6),
    away: Math.floor(yearRand(year, 3) * 1e6),
    homeWins: yearRand(year, 4) < 0.5,
  };
}

/** 결승 팀 이름 (koreanNames = 프로 리그 팀 이름 목록). 해외끼리면 겹치지 않게 고른다 */
export function finalsTeams(match, koreanNames) {
  const os = FINALS_OVERSEAS;
  const kr = koreanNames?.length ? koreanNames : ["레드 왕조"];
  const home = match.korea ? kr[match.home % kr.length] : os[match.home % os.length];
  let ai = match.away % os.length;
  if (!match.korea && os[ai] === home) ai = (ai + 1) % os.length;
  const away = os[ai];
  return { home, away, winner: match.homeWins ? home : away, koreaWon: match.korea && match.homeWins };
}

/** 결승 예고: 그날 전 1~3일이면 { dday, day }, 아니면 null */
export function finalsNotice(now = Date.now()) {
  const d = kstClock(now);
  const y = d.getFullYear();
  const target = new Date(y, FINALS.month - 1, finalsDay(y));
  const today = new Date(y, d.getMonth(), d.getDate());
  const dday = Math.round((target - today) / 86_400_000);
  return dday >= 1 && dday <= FINALS.noticeDays ? { dday, day: finalsDay(y) } : null;
}

/**
 * 음력 명절의 양력 날짜 (월, 일). 표에 없는 해는 열리지 않는다 — 해마다 표를 이어 붙인다.
 * 한국 시각 기준이다: 2027·2028 설은 합삭이 한국에서 자정을 넘겨(2027-02-07 00:56, 2028-01-27 00:12) 중국 달력보다 하루 늦다.
 */
export const LUNAR_DATES = {
  seol: { 2027: [2, 7], 2028: [1, 27], 2029: [2, 13], 2030: [2, 3] },
  chuseok: { 2027: [9, 15], 2028: [10, 3], 2029: [9, 22], 2030: [9, 12] }, // 추석(송편)은 아직 이벤트 없음 — 날짜만
};

export const SEOL_DEOKDAM = [
  "새해 복 많이 받게. 올해도 가게 번창하시게.", "사장님, 올해는 하는 일마다 술술 풀릴 거요.",
  "건강이 제일이야. 밥 잘 챙겨 먹고 장사하시게.", "작년에도 여기 덕에 잘 놀았네. 올해도 잘 부탁하네.",
];

const two = (n) => String(n).padStart(2, "0");
const DAY_MS = 86400000;

/** 그 해 명절 연휴: 당일 앞뒤 하루, 사흘 중 일요일이 있으면 하루 더(대체공휴일). { from, to, main } (kstClock 기준 0시 ms) 또는 null */
export function lunarHoliday(kind, year) {
  const md = LUNAR_DATES[kind]?.[year];
  if (!md) return null;
  const at = (off) => new Date(year, md[0] - 1, md[1] + off);
  const sunday = [-1, 0, 1].some((o) => at(o).getDay() === 0);
  return { from: at(-1).getTime(), to: at(sunday ? 2 : 1).getTime(), main: at(0).getTime() };
}

/** 실제 시각의 설 연휴 상태. { year, main(설 당일인지), until } 또는 null */
export function seolPhase(now = Date.now()) {
  const d = kstClock(now);
  const h = lunarHoliday("seol", d.getFullYear());
  if (!h) return null;
  const today = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  if (today < h.from || today > h.to) return null;
  const end = new Date(h.to);
  return { year: d.getFullYear(), main: today === h.main, until: `${end.getMonth() + 1}월 ${end.getDate()}일까지` };
}

/** 실제 시각이 정월대보름(설 14일 뒤)이면 그 해, 아니면 0 */
export function boreumYear(now = Date.now()) {
  const d = kstClock(now);
  const md = LUNAR_DATES.seol[d.getFullYear()];
  if (!md) return 0;
  const b = new Date(d.getFullYear(), md[0] - 1, md[1] + 14);
  return b.getMonth() === d.getMonth() && b.getDate() === d.getDate() ? d.getFullYear() : 0;
}

/** 실제 시각에 열려 있는 날짜 이벤트 id ("" = 없음) */
export function kdayActive(now = Date.now()) {
  const d = kstClock(now);
  const m = d.getMonth() + 1, day = d.getDate();
  for (const k of Object.values(KDAYS)) if (m === k.month && day >= k.fromDay && day <= k.toDay) return k.id;
  for (const n of Object.values(NATIONAL)) if (m === n.month && day === n.day) return n.id;
  if (seolPhase(now)) return "seol";
  if (boreumYear(now)) return "daeboreum";
  if (m === FINALS.month && day === finalsDay(d.getFullYear())) return "finals";
  return "";
}

const freshFinals = (year = null) => ({ year, cheered: false, done: false });
const freshSeol = (year = null) => ({ year, main: false, gifted: false, sebae: false, deokdam: "" });

// 한 번 점검한 기록은 다시 훑지 않는다 (엔진이 매 틱 부른다). seol·boreum 을 통째로 바꾸는 곳은 이 파일뿐이고 항상 올바른 모양으로 넣는다
const checkedKdays = new WeakSet();
export function ensureKdays(state) {
  const k = state.kdays;
  if (k && checkedKdays.has(k)) return k;
  if (!k || typeof k !== "object" || Array.isArray(k)) state.kdays = { active: "", until: "", wardDay: 0, bowls: 0, seol: freshSeol(), boreum: { year: null, cracked: false }, finals: freshFinals(), queue: [] };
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
    if (!k.finals || typeof k.finals !== "object" || Array.isArray(k.finals)) k.finals = freshFinals();
    else { k.finals.cheered = k.finals.cheered === true; k.finals.done = k.finals.done === true; if (!Number.isFinite(k.finals.year)) k.finals.year = null; }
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
    cacheUntil = def ? `${def.month}월 ${def.toDay}일까지` : cacheSeol ? cacheSeol.until : cacheBoreum || NATIONAL[cacheId] || cacheId === "finals" ? "오늘 하루" : "";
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
  if (cacheId === "finals") {
    const y = kstClock(now).getFullYear();
    if (k.finals.year !== y) k.finals = freshFinals(y); // 해마다 결승을 새로
  }
  if (cacheBoreum && k.boreum.year !== cacheBoreum) k.boreum = { year: cacheBoreum, cracked: false }; // 해마다 부럼을 새로
  return k;
}

/** 설 연휴 효과 (평소엔 전부 1). 설 당일만 학생·직장인 비중이 오른다 */
const NO_FX = Object.freeze({ spawnMult: 1, crowdMult: Object.freeze({}) });
const SEOL_FX = Object.freeze({ spawnMult: SEOL.spawnMult, crowdMult: Object.freeze({}) });
const SEOL_MAIN_FX = Object.freeze({ spawnMult: SEOL.spawnMult, crowdMult: Object.freeze({ student: SEOL.dayCrowdMult, worker: SEOL.dayCrowdMult }) });
const FINALS_FX = Object.freeze({ spawnMult: FINALS.spawnNoArena, crowdMult: Object.freeze({}) });
/** arena = 아레나가 손님을 받는지 (결승 날 아레나가 없으면 입구 스크린 관람 손님이 더 온다) */
export function kdayEffects(state, { arena = false } = {}) {
  const k = state?.kdays;
  if (k?.active === "finals") return arena ? NO_FX : FINALS_FX;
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

/** 결승 단체 관람 중인지 (결승 날 게임 시각 17~23시) */
export function finalsWatching(state) {
  if (state?.kdays?.active !== "finals") return false;
  const hour = Math.floor((state.minutes || 0) / 60) % 24;
  return hour >= FINALS.watchHours[0] && hour < FINALS.watchHours[1];
}

/**
 * 결승 진행 (엔진이 영업 중 매 틱 부른다): 관람이 시작되면 한 번 응원, 끝나면 한 번 결과.
 * 해마다 한 번씩만 — 게임 하루가 여러 번 지나가도 다시 하지 않는다.
 */
export function stepFinals(state) {
  const k = state?.kdays;
  if (!k || k.active !== "finals" || state.dayPhase !== "open") return null;
  const f = k.finals;
  const hour = Math.floor((state.minutes || 0) / 60) % 24;
  const m = finalsMatch(f.year || kstClock().getFullYear());
  if (!f.cheered && hour >= FINALS.watchHours[0] && hour < FINALS.watchHours[1]) {
    f.cheered = true;
    const hearts = m.korea ? FINALS.cheerHearts : 0;
    if (hearts) {
      state.hearts = (state.hearts || 0) + hearts;
      if (!state.events) state.events = [];
      const sitting = (state.customers || []).filter((c) => c.state === "sitting").slice(0, 6);
      sitting.forEach((c, i) => state.events.push({
        id: "ev-finals-cheer-" + (++state.nextUid), kind: "level", icon: "heart",
        x: c.x, y: (c.y || 0) - 24, text: i === 0 ? `와아! 인기도 +${hearts}` : "와아!", sound: i === 0 ? "level" : undefined,
      }));
    }
    k.queue.push({ kind: "finals-start", year: m.year, match: m, hearts });
    return "start";
  }
  if (f.cheered && !f.done && !(hour >= FINALS.watchHours[0] && hour < FINALS.watchHours[1])) { // 관람 시간이 지나면 (마감 뒤 다음 날 아침이어도)
    f.done = true;
    const hearts = m.korea && m.homeWins ? FINALS.winHearts : 0;
    if (hearts) state.hearts = (state.hearts || 0) + hearts;
    k.queue.push({ kind: "finals-result", year: m.year, match: m, hearts });
    return "result";
  }
  return null;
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
  if (k.active === "finals") return { kind: "finals", strong: "협곡 결승", text: k.finals?.done ? "결승이 끝났어요" : "오늘 저녁 다 같이 봐요" };
  if (k.active === "seol") return { kind: "seol", strong: k.seol.main ? "설날" : "설 연휴", text: k.seol.main ? "가족 손님이 와요 · 떡국 판매" : "손님이 조금 더 와요 · 떡국 판매" };
  return null;
}
