// 제야의 종 + 신년 한정 (한국 특화 날짜 이벤트). 게임 속 날짜가 아니라 실제 달력(한국 시각)에 맞춘다.
//   · 12/31 18시 ~ 1/1 06시(제야): 게임 속 자정을 넘기면 타종. 심야 영업을 안 하는 가게는 그날 마감 정산 때 짧게.
//     실제 0시 정각에 접속해 있으면 그때도 한 번 울린다 (보상은 해마다 한 번).
//   · 1/1 ~ 1/7(새해 첫 주): 떡국 한정 메뉴 · 복주머니/양털 모자 자동 지급 · 양 손님 하루 1번 방문 · 새해 소원 한 줄.
// 벌칙 없음: 밤 영업을 못 했어도 새해 첫 주에 파츠·메뉴·양 손님으로 따라잡는다. 수치는 사용자 확정(2026-12-07).
// 순수 ESM (브라우저·Node 테스트 공용, 시스템 이모지 금지). 엔진과 서로 import 하지 않는다.

import { kstClock } from "./tycoon-kdays.mjs";

export const NEWYEAR = {
  eveFromHour: 18, // 12/31 이 시각부터
  eveToHour: 6, //   1/1 이 시각 전까지 제야
  weekDays: 7, //    1/1 ~ 1/7
  bellCount: 33, //  보신각 제야의 종 타종 수 (연출은 압축)
  bellHearts: 300, // 타종을 본 보상
  firstGuestHearts: 100, // 새해 첫 손님
  sheepHearts: 50, // 양 손님 방문 1번
  tteokgukPrice: 60, // 떡국 판매가
  sheepFromMin: 12 * 60, // 양 손님은 낮 12시 이후 첫 빈자리에
  countdownGameMin: 60, // 게임 속 자정 전 이만큼부터 카운트다운
  countdownRealSec: 60, // 실제 자정 전 이만큼부터 카운트다운
  cheerMs: 9000, // 손님들이 일어나 새해를 맞는 연출 길이
  wishMax: 30,
  parts: ["cp_newyear_lucky_pouch", "cp_newyear_wool_hat"],
};

/** 그 해의 띠 (2027 = 양). 다른 해는 한정 방문 손님 없이 종·떡국·복주머니만 돈다 */
export const ZODIAC = ["원숭이", "닭", "개", "돼지", "쥐", "소", "호랑이", "토끼", "용", "뱀", "말", "양"];
export function zodiacOf(year) {
  return ZODIAC[((year % 12) + 12) % 12];
}

/** 양의 해 한정 방문 손님 (상주 주민이 아니라 기간이 지나면 떠난다) */
export const SHEEP_GUEST = {
  id: "visitor:sheep", name: "몽실", role: "양의 해 손님", persona: "cozy_regular", avatar: "sheep",
  lines: ["새해 복 많이 받으세요. 메에.", "양의 해라서 인사드리러 왔어요.", "여기 떡국이 그렇게 맛있다면서요?", "올해는 포근한 일만 있을 거예요."],
};

/** 타종 뒤 손님들이 남기는 새해 인사 (알림 한 줄씩) */
export const NEWYEAR_GREETINGS = [
  "새해 복 많이 받으세요, 사장님!", "올해도 여기서 게임할게요.", "새해 첫 판은 꼭 이길 거예요.",
  "사장님 올해 대박 나세요.", "올해도 단골 자리 지킬게요.", "새해엔 랭크 올리게 해 주세요.",
];

const two = (n) => String(n).padStart(2, "0");

/**
 * 실제 시각으로 본 신년 단계. { eve, week, year(맞이하는 새해), dateKey, toMidnightSec(제야 저녁에만) }
 * 1/1 새벽(06시 전)은 eve 와 week 가 둘 다 참이다.
 */
export function newYearPhase(now = Date.now()) {
  const d = kstClock(now);
  const m = d.getMonth(), day = d.getDate(), h = d.getHours();
  const dateKey = `${d.getFullYear()}-${two(m + 1)}-${two(day)}`;
  if (m === 11 && day === 31 && h >= NEWYEAR.eveFromHour) {
    const toMidnightSec = (23 - h) * 3600 + (59 - d.getMinutes()) * 60 + (60 - d.getSeconds());
    return { eve: true, week: false, year: d.getFullYear() + 1, dateKey, toMidnightSec };
  }
  if (m === 0 && day <= NEWYEAR.weekDays) {
    return { eve: day === 1 && h < NEWYEAR.eveToHour, week: true, year: d.getFullYear(), dateKey, toMidnightSec: null };
  }
  return { eve: false, week: false, year: null, dateKey, toMidnightSec: null };
}

export function freshNewYear(year = null) {
  return { year, eve: false, week: false, dateKey: "", bell: false, realRung: false, firstPending: false, firstGuest: null,
    wish: "", gifted: false, sheepDate: "", sheepCount: 0, cheerUntil: 0, queue: [] };
}

// 한 번 점검한 기록은 다시 훑지 않는다 (엔진이 매 틱 부른다)
const checkedNewYear = new WeakSet();
export function ensureNewYear(state) {
  const n = state.newYear;
  if (n && checkedNewYear.has(n)) return n;
  if (!n || typeof n !== "object" || Array.isArray(n)) state.newYear = freshNewYear();
  else {
    const f = freshNewYear();
    for (const k of Object.keys(f)) if (n[k] == null || typeof n[k] !== typeof f[k]) { if (k !== "year" && k !== "firstGuest") n[k] = f[k]; }
    if (!Array.isArray(n.queue)) n.queue = [];
    if (typeof n.wish === "string" && n.wish.length > NEWYEAR.wishMax) n.wish = n.wish.slice(0, NEWYEAR.wishMax);
  }
  checkedNewYear.add(state.newYear);
  return state.newYear;
}

let phaseCacheKey = -1, phaseCache = null;
/**
 * 실제 시각에 맞춰 단계를 갱신한다 (엔진이 매 틱 부른다 — 초 단위로만 다시 계산).
 * 새해가 바뀌면 기록을 새로 시작하고, 새해 첫 주에 들어오면 한정 파츠를 한 번 지급한다.
 */
export function syncNewYear(state, now = Date.now()) {
  const n = ensureNewYear(state);
  const key = Math.floor(now / 1000);
  if (key !== phaseCacheKey) { phaseCacheKey = key; phaseCache = newYearPhase(now); }
  const p = phaseCache;
  if (p.year && n.year !== p.year) state.newYear = ensureNewYear({ newYear: freshNewYear(p.year) });
  const s = state.newYear;
  s.eve = p.eve;
  s.week = p.week;
  s.dateKey = p.dateKey;
  if (s.week && !s.gifted) {
    s.gifted = true;
    const owned = state.meta?.unlocks?.cosmetics;
    const got = [];
    if (Array.isArray(owned)) for (const id of NEWYEAR.parts) if (!owned.includes(id)) { owned.push(id); got.push(id); }
    s.queue.push({ kind: "gift", year: s.year, parts: got });
  }
  return s;
}

/** 지금 타종할 수 있는지 (제야이고 올해 종을 아직 안 쳤다) */
export function bellDue(state) {
  const n = state.newYear;
  return Boolean(n && n.eve && !n.bell);
}

/**
 * 타종. 보상은 해마다 한 번(first=true 일 때만 호출자가 인기도를 준다).
 * real=true 는 실제 0시 정각 타종: 이미 쳤어도 연출만 한 번 더 보여 준다.
 */
export function ringBell(state, now = Date.now(), { short = false, real = false } = {}) {
  const n = ensureNewYear(state);
  if (!n.eve && !(real && n.week)) return null;
  if (n.bell && (!real || n.realRung)) return null;
  const first = !n.bell;
  n.bell = true;
  if (real) n.realRung = true;
  if (first) n.firstPending = true;
  n.cheerUntil = now + NEWYEAR.cheerMs;
  const ev = { kind: "bell", year: n.year, short, real, first, hearts: first ? NEWYEAR.bellHearts : 0, count: NEWYEAR.bellCount };
  n.queue.push(ev);
  return ev;
}

/** 타종 뒤 첫 손님이면 기록하고 true */
export function claimFirstGuest(state, name) {
  const n = state.newYear;
  if (!n || !n.firstPending) return false;
  n.firstPending = false;
  n.firstGuest = String(name || "손님");
  n.queue.push({ kind: "first", year: n.year, name: n.firstGuest, hearts: NEWYEAR.firstGuestHearts });
  return true;
}

/** 오늘(실제 날짜) 양 손님이 올 차례인지 — 양의 해 새해 첫 주, 하루 1번, 낮 12시 이후 */
export function sheepDue(state) {
  const n = state.newYear;
  if (!n || !n.week || zodiacOf(n.year) !== "양") return false;
  if (n.sheepDate === n.dateKey) return false;
  if ((state.minutes || 0) < NEWYEAR.sheepFromMin) return false;
  return !(state.customers || []).some((c) => c.sheep);
}

export function markSheepCame(state) {
  const n = state.newYear;
  n.sheepDate = n.dateKey;
  n.sheepCount = (n.sheepCount || 0) + 1;
  n.queue.push({ kind: "sheep", year: n.year, hearts: NEWYEAR.sheepHearts });
}

/** 새해 소원 한 줄 (새해 첫 주에만, 고쳐 쓸 수 있다). 처음 남길 때 first=true */
export function setWish(state, text) {
  const n = ensureNewYear(state);
  if (!n.week) return { ok: false, reason: "closed" };
  const t = String(text || "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, NEWYEAR.wishMax);
  if (!t) return { ok: false, reason: "empty" };
  const first = !n.wish;
  n.wish = t;
  return { ok: true, first, wish: t, year: n.year };
}

/** 화면이 가져가서 연출할 일들 (가져가면 비운다) */
export function drainNewYear(state) {
  const n = state.newYear;
  if (!n || !n.queue?.length) return [];
  const out = n.queue;
  n.queue = [];
  return out;
}

/**
 * 상단 배너 한 줄. 평소엔 null. 제야 저녁 = 종 예고 / 자정 직전 = 카운트다운 / 새해 첫 주 = 새해 인사.
 * { kind: "countdown"|"eve"|"week", text, strong }
 */
export function newYearBanner(state, now = Date.now()) {
  const n = state.newYear;
  if (!n || (!n.eve && !n.week)) return null;
  if (n.eve && !n.week) {
    const p = newYearPhase(now);
    if (p.toMidnightSec != null && p.toMidnightSec <= NEWYEAR.countdownRealSec && !n.realRung) {
      return { kind: "countdown", strong: `${p.toMidnightSec}초`, text: `${n.year}년까지` };
    }
  }
  if (n.eve && !n.bell) {
    const left = 24 * 60 - (state.minutes || 0);
    if (state.dayPhase === "open" && left > 0 && left <= NEWYEAR.countdownGameMin) {
      return { kind: "countdown", strong: `${Math.ceil(left)}분`, text: "제야의 종까지" };
    }
    return { kind: "eve", strong: n.week ? "새해" : "오늘 밤", text: "제야의 종" };
  }
  if (n.week) return { kind: "week", strong: `${n.year}`, text: `${zodiacOf(n.year)}의 해예요. 새해 복 많이 받으세요` };
  return null;
}
