/**
 * 축 10 장기 이벤트 1차 — 가게 기념일(10-6) · 예고형 방문(10-3).
 *
 * 공통 원칙(10-0): 벌칙 없이 보너스만 · 최소 하루 전 예고 · 자동 참여(선택지는 하루 한 번) · 동시에 최대 2개(기념일 1 + 방문 1).
 * 이 모듈은 엔진을 import 하지 않는다. 가게 등급·꾸미기 점수처럼 엔진이 아는 값은 ctx 로 받는다.
 *   ctx = { rankTier, decor, regulars: string[], guests }
 * 수치는 전부 사용자 확정값(2026-12-07).
 */

export const OCCASIONS = {
  noticeDays: 3, // 날짜가 정해진 기념일·방문은 3일 전부터 예고
  sale: { feeMult: 0.8, spawnMult: 1.25 }, // 기념 세일(당일 선택): 요금 −20%, 손님 +25%
  regularMult: 2, // 기념일 당일 단골이 올 확률 2배
  frameDecor: 12, // 기념 액자 꾸미기 점수
  open: [
    { days: 30, hearts: 100 },
    { days: 100, hearts: 300 },
    { days: 200, hearts: 500 },
    { days: 365, hearts: 1000 },
  ],
  guests: [
    { n: 1000, hearts: 200 },
    { n: 5000, hearts: 500 },
    { n: 10000, hearts: 1000 },
  ],
  // 첫 단골 1주년·전국구 기념일 인기도는 개업 100일/365일과 같은 값
  regular: [{ days: 365, hearts: 1000 }],
  national: [
    { days: 100, hearts: 300 },
    { days: 365, hearts: 1000 },
  ],
  visit: {
    everyDays: 14,
    satGoal: 75, // 준비 3일 평균 만족도
    stockGoal: 5, // 방문 당일 매점 재고 종류별
    hearts: [100, 200, 350, 600], // 체크리스트 0·1·2·3개 충족
    buff: [0.05, 0.08, 0.12, 0.15], // 방송 후 손님 증가
    buffDays: 3,
    comeAtMin: 13 * 60, // 방문자는 오후 1시 이후 첫 빈자리에 앉는다
  },
};

/** 방문자 풀. decorGoal = 꾸미기 점수 기준 (참고: 업적 「인테리어 장인」이 300점) */
export const VISITORS = [
  { id: "visitor:youtuber", tier: 2, name: "단비", role: "동네 유튜버", kind: "동네 유튜버", persona: "party_snacker", avatar: "125d27", heartsMult: 0.5, decorGoal: 150,
    lines: ["구독자 여러분, 오늘은 동네 PC방 탐방!", "여기 분위기 영상에 잘 담기겠다~"] },
  { id: "visitor:streamer", tier: 3, name: "라온", role: "중견 스트리머", kind: "중견 스트리머", persona: "pro_gamer", avatar: "364d34", heartsMult: 1, decorGoal: 250,
    lines: ["오늘 방송은 여기서 켭니다!", "채팅창이 여기 어디냐고 난리예요"] },
  { id: "visitor:star", tier: 4, name: "하늘", role: "대형 스트리머", kind: "방송 촬영 온 대형 스트리머", persona: "pro_gamer", avatar: "a126d2", heartsMult: 2, decorGoal: 400,
    lines: ["전국구 PC방은 역시 다르네요!", "오늘 촬영분 조회수 좀 나오겠는데요"] },
];

export function visitorDef(id) {
  return VISITORS.find((v) => v.id === id) || null;
}
function visitorForTier(tier) {
  let pick = null;
  for (const v of VISITORS) if (tier >= v.tier) pick = v;
  return pick;
}

const fmtN = (n) => Number(n).toLocaleString("ko-KR");

/** 기념일 정의 전체 (key · 제목 · 인기도 · 기념 액자 가구 id) */
export const ANNIVERSARIES = [
  ...OCCASIONS.open.map((o) => ({ key: `open:${o.days}`, type: "open", days: o.days, hearts: o.hearts, title: `개업 ${o.days === 365 ? "1주년" : `${o.days}일`} 기념일`, frame: `anniv_open${o.days}`, engrave: o.days === 365 ? "개업 1주년" : `개업 ${o.days}일` })),
  ...OCCASIONS.guests.map((o) => ({ key: `guests:${o.n}`, type: "guests", n: o.n, hearts: o.hearts, title: `누적 손님 ${fmtN(o.n)}명 기념일`, frame: `anniv_guests${o.n}`, engrave: `손님 ${fmtN(o.n)}명` })),
  ...OCCASIONS.regular.map((o) => ({ key: `regular:${o.days}`, type: "regular", days: o.days, hearts: o.hearts, title: "첫 단골 1주년", frame: `anniv_regular${o.days}`, engrave: "첫 단골 1주년" })),
  ...OCCASIONS.national.map((o) => ({ key: `national:${o.days}`, type: "national", days: o.days, hearts: o.hearts, title: `전국구 달성 ${o.days === 365 ? "1주년" : `${o.days}일`}`, frame: `anniv_national${o.days}`, engrave: o.days === 365 ? "전국구 1주년" : `전국구 ${o.days}일` })),
];
export function anniversaryDef(key) {
  return ANNIVERSARIES.find((a) => a.key === key) || null;
}

/** 가구 카탈로그에 들어갈 기념 액자 (무료 · 기념일에 해금 · 종류별 1개만) */
export const ANNIV_FURNITURE = ANNIVERSARIES.map((a, i) => ({
  id: a.frame, name: `기념 액자 (${a.engrave})`, category: "prop", cost: 0, decor: OCCASIONS.frameDecor, w: 1, h: 1,
  reward: true, limit: 1, anniv: a.key, variant: i,
  stats: [`데코 +${OCCASIONS.frameDecor}`, "기념 한정"], desc: `${a.title}에 받은 기념 액자. 세상에 딱 하나뿐이에요`,
}));

export function freshOccasions(day = 1) {
  return {
    v: 1, startDay: day, done: {}, timeline: [], queue: [], anniv: null,
    firstRegularDay: null, nationalDay: null,
    visit: null, nextVisitDay: null, buff: null,
  };
}

const int = (v, fb = null) => (Number.isFinite(Number(v)) && v !== null ? Math.floor(Number(v)) : fb);

/** 저장분 정리. 처음 생길 때는 이미 지난 기념일을 조용히 지난 것으로 표시한다 (소급 지급 없음) */
export function ensureOccasions(state, ctx = {}) {
  let o = state.occasions;
  const day = state.day || 1;
  if (!o || typeof o !== "object" || Array.isArray(o)) {
    o = state.occasions = freshOccasions(day);
    for (const a of ANNIVERSARIES) {
      if (a.type === "open" && a.days < day) o.done[a.key] = 0;
      if (a.type === "guests" && (ctx.guests || 0) >= a.n) o.done[a.key] = 0;
    }
    if (day <= 1) o.timeline.push({ d: 1, key: "opening", t: "가게 문을 열었어요" });
  }
  const base = freshOccasions(day);
  for (const k of Object.keys(base)) if (o[k] === undefined) o[k] = base[k];
  o.startDay = int(o.startDay, day);
  if (!o.done || typeof o.done !== "object" || Array.isArray(o.done)) o.done = {};
  for (const k of Object.keys(o.done)) if (!anniversaryDef(k)) delete o.done[k];
  o.timeline = (Array.isArray(o.timeline) ? o.timeline : [])
    .filter((e) => e && typeof e === "object" && typeof e.t === "string")
    .slice(-80)
    .map((e) => ({ d: int(e.d, 1), key: String(e.key || "").slice(0, 40), t: e.t.slice(0, 60), ...(Array.isArray(e.notes) ? { notes: e.notes.slice(0, 4).map((n) => String(n).slice(0, 80)) } : {}) }));
  o.queue = (Array.isArray(o.queue) ? o.queue : []).filter((k) => anniversaryDef(k) && o.done[k] == null).slice(0, 6);
  if (o.anniv && (!anniversaryDef(o.anniv.key) || !Number.isFinite(o.anniv.day))) o.anniv = null;
  if (o.anniv) o.anniv = { key: o.anniv.key, day: int(o.anniv.day), sale: o.anniv.sale === "on" || o.anniv.sale === "off" ? o.anniv.sale : null };
  o.firstRegularDay = int(o.firstRegularDay);
  o.nationalDay = int(o.nationalDay);
  if (o.openDay !== undefined) { o.openDay = int(o.openDay); if (o.openDay == null || o.openDay < 1) delete o.openDay; }
  if (o.visit && (!visitorDef(o.visit.id) || !Number.isFinite(o.visit.day))) o.visit = null;
  if (o.visit) {
    const r = o.visit.ready;
    o.visit = { id: o.visit.id, day: int(o.visit.day), came: Boolean(o.visit.came), ready: r && typeof r === "object" ? { sat: Boolean(r.sat), stock: Boolean(r.stock), decor: Boolean(r.decor) } : null };
  }
  o.nextVisitDay = int(o.nextVisitDay);
  if (o.buff && !(Number.isFinite(o.buff.until) && Number.isFinite(o.buff.mult))) o.buff = null;
  if (o.buff) o.buff = { until: int(o.buff.until), mult: Math.max(0, Math.min(0.15, Number(o.buff.mult))), from: String(o.buff.from || "").slice(0, 30) };
  noteOrigins(state, ctx);
  return o;
}

/** 첫 단골·전국구 달성일 기록 (기존 가게는 기록을 시작한 날 기준) */
function noteOrigins(state, ctx) {
  const o = state.occasions;
  const day = state.day || 1;
  if (o.firstRegularDay == null && (ctx.regulars?.length || 0) > 0) o.firstRegularDay = day;
  if (o.nationalDay == null && (ctx.rankTier || 0) >= 4) o.nationalDay = day;
}

/** 날짜가 정해진 기념일의 당일 (없으면 null) */
function fixedDay(o, a) {
  // 개업 n일: 1호점은 1일차가 개업일, 2호점은 openDay(tycoon-branches openBranch)가 개업일
  if (a.type === "open") return (Number.isInteger(o.openDay) && o.openDay >= 1 ? o.openDay - 1 : 0) + a.days;
  if (a.type === "regular") return o.firstRegularDay == null ? null : o.firstRegularDay + a.days;
  if (a.type === "national") return o.nationalDay == null ? null : o.nationalDay + a.days;
  return null;
}

// 자동 발주는 주문마다 바로 사 오는 방식이라 재고가 늘 0이고 품절도 없다 → 재고 조건은 충족으로 본다
// (예전엔 자동 발주 가게가 이 조건을 절대 못 채워 대형 스트리머 체크리스트가 2/3에서 멈춤 — 사용자 제보 12-08)
const autoStock = (state) => (state.snack?.mode || "auto") !== "bulk";
function stockOk(state) {
  if (autoStock(state)) return true;
  const st = state.snack?.stock || {};
  const kinds = Object.keys(st);
  return kinds.length > 0 && kinds.every((k) => (st[k] || 0) >= OCCASIONS.visit.stockGoal);
}
function prepSat(state, visitDay) {
  const hist = (state.econ?.history || []).filter((h) => h.sat != null);
  let rows = hist.filter((h) => h.d >= visitDay - OCCASIONS.noticeDays && h.d < visitDay);
  // 비워 둔 가게(2호점)는 돌아올 때 방문일만 미뤄지고 장부 날짜는 그대로라 창이 비는 수가 있다: 그땐 최근 기록으로 (검수 9)
  if (!rows.length && Array.isArray(state.branches) && state.branches.length) rows = hist.filter((h) => h.d < visitDay).slice(-OCCASIONS.noticeDays);
  if (!rows.length) return null;
  return Math.round(rows.reduce((s, h) => s + h.sat, 0) / rows.length);
}

/** 방문 준비 체크리스트 (준비 화면 진행도). 당일 영업을 열면 재고·꾸미기는 그 순간 값으로 고정된다 */
export function visitChecklist(state, ctx = {}) {
  const v = state.occasions?.visit;
  const def = v && visitorDef(v.id);
  if (!def) return [];
  const V = OCCASIONS.visit;
  const sat = prepSat(state, v.day);
  const st = state.snack?.stock || {};
  const minStock = Object.keys(st).length ? Math.min(...Object.values(st).map((n) => n || 0)) : 0;
  const decor = Math.round(ctx.decor || 0);
  const locked = v.ready;
  return [
    { id: "sat", label: `준비 3일 평균 만족도 ${V.satGoal}% 이상`, value: sat == null ? "기록 없음" : `${sat}%`, ok: locked ? locked.sat : sat != null && sat >= V.satGoal },
    { id: "stock", label: `방문 당일 매점 재고 종류별 ${V.stockGoal}개 이상`, value: autoStock(state) ? "자동 발주라 품절이 없어요" : `가장 적은 재고 ${minStock}개`, ok: locked ? locked.stock : stockOk(state) },
    { id: "decor", label: `꾸미기 점수 ${def.decorGoal}점 이상`, value: `${decor}점`, ok: locked ? locked.decor : decor >= def.decorGoal },
  ];
}

function lockReady(state, ctx) {
  const v = state.occasions.visit;
  const def = visitorDef(v.id);
  const sat = prepSat(state, v.day);
  v.ready = { sat: sat != null && sat >= OCCASIONS.visit.satGoal, stock: stockOk(state), decor: (ctx.decor || 0) >= def.decorGoal };
}

/** 영업 시작 시: 방문 당일이면 준비 상태를 확정한다 */
export function occasionsOnOpen(state, ctx = {}) {
  const o = state.occasions;
  if (o?.visit && o.visit.day === state.day && !o.visit.ready) lockReady(state, ctx);
}

/** 오늘 가게에 올 방문자 (아직 안 왔고 시간이 됐으면). 엔진이 손님으로 앉힌 뒤 markVisitorCame 을 부른다 */
export function visitorDue(state) {
  const v = state.occasions?.visit;
  if (!v || v.came || v.day !== state.day || (state.minutes || 0) < OCCASIONS.visit.comeAtMin) return null;
  return visitorDef(v.id);
}
export function markVisitorCame(state) {
  if (state.occasions?.visit) state.occasions.visit.came = true;
}

/** 오늘 적용되는 효과 (전부 보너스) */
export function occasionEffects(state) {
  const o = state.occasions;
  const fx = { spawnMult: 1, feeMult: 1, regularMult: 1 };
  if (!o) return fx;
  const day = state.day || 1;
  if (o.anniv && o.anniv.day === day) {
    fx.regularMult = OCCASIONS.regularMult;
    if (o.anniv.sale === "on") {
      fx.feeMult = OCCASIONS.sale.feeMult;
      fx.spawnMult *= OCCASIONS.sale.spawnMult;
    }
  }
  if (o.buff && day <= o.buff.until) fx.spawnMult *= 1 + o.buff.mult;
  return fx;
}

/** 기념 세일 선택 (당일 한 번) */
export function chooseAnnivSale(state, on) {
  const a = state.occasions?.anniv;
  if (!a || a.day !== state.day) return { ok: false, reason: "none" };
  if (a.sale) return { ok: false, reason: "chosen" };
  a.sale = on ? "on" : "off";
  return { ok: true, sale: a.sale };
}

const GUESTBOOK = ["사장님, 축하해요! 앞으로도 매일 올게요", "여기 우리 동네 자랑인 거 알죠?", "처음 왔던 날이 아직도 생각나요", "오래오래 영업해 주세요!", "다음 기념일에도 꼭 올게요"];

/**
 * 하루 넘김 (엔진 completeDay 가 날짜를 올린 직후 호출).
 * 반환: { awards:[{hearts,text}], ended:[...], started:[...], announced:[...] } — 인기도 지급·화면 연출은 호출한 쪽이 한다.
 */
export function occasionsRollover(state, ctx = {}, { regularName = () => "", holiday = false } = {}) {
  const o = ensureOccasions(state, ctx);
  const day = state.day || 1;
  const out = { awards: [], ended: [], started: [], announced: [] };
  // 어제가 쉬는 날이었으면 방문 손님은 문 여는 오늘로 미룬다 (문 안 연 날 보상이 나가지 않게, 12-14 검수)
  if (holiday && o.visit && o.visit.day === day - 1) { o.visit.day = day; o.visit.ready = null; }

  // 1) 어제 끝난 것 정리
  if (o.anniv && o.anniv.day < day) {
    const def = anniversaryDef(o.anniv.key);
    const regs = (ctx.regulars || []).slice().sort(() => Math.random() - 0.5).slice(0, 3);
    const notes = regs.map((id, i) => `${regularName(id) || "단골"}: ${GUESTBOOK[(o.anniv.day + i) % GUESTBOOK.length]}`);
    const entry = o.timeline.find((e) => e.key === o.anniv.key && e.d === o.anniv.day);
    if (entry && notes.length) entry.notes = notes;
    out.ended.push({ kind: "anniv", key: o.anniv.key, title: def.title, notes, sale: o.anniv.sale === "on" });
    o.anniv = null;
  }
  if (o.buff && day > o.buff.until) o.buff = null;
  if (o.visit && o.visit.day < day) {
    const def = visitorDef(o.visit.id);
    if (!o.visit.ready) lockReady(state, ctx);
    const r = o.visit.ready;
    const n = [r.sat, r.stock, r.decor].filter(Boolean).length;
    const V = OCCASIONS.visit;
    const hearts = Math.round(V.hearts[n] * def.heartsMult);
    o.buff = { until: day + V.buffDays - 1, mult: V.buff[n], from: def.kind };
    const joined = n === 3 && !(ctx.regulars || []).includes(def.id);
    if (joined) {
      const regs = state.meta?.unlocks?.regulars;
      if (Array.isArray(regs) && !regs.includes(def.id)) regs.push(def.id);
    }
    o.timeline.push({ d: o.visit.day, key: def.id, t: `${def.kind} ${def.name} 방문 (준비 ${n}/3)` });
    out.awards.push({ hearts, text: `${def.name} 방송 반응이 좋아요! 인기도 +${hearts}` });
    out.ended.push({ kind: "visit", id: def.id, name: def.name, role: def.kind, score: n, ready: { ...r }, hearts, buffPct: Math.round(V.buff[n] * 100), buffDays: V.buffDays, joined });
    o.nextVisitDay = o.visit.day + V.everyDays;
    o.visit = null;
  }

  noteOrigins(state, ctx);

  // 2) 누적 손님 기념일: 달성한 다음 날이 기념일
  for (const a of ANNIVERSARIES) {
    if (a.type === "guests" && o.done[a.key] == null && (ctx.guests || 0) >= a.n && !o.queue.includes(a.key)) o.queue.push(a.key);
  }
  // 날짜가 정해진 기념일 중 오늘(또는 밀려서 지난) 것도 대기열로
  for (const a of ANNIVERSARIES) {
    const fd = fixedDay(o, a);
    if (fd != null && fd <= day && o.done[a.key] == null && !o.queue.includes(a.key)) {
      if (fd >= o.startDay) o.queue.unshift(a.key);
      else o.done[a.key] = 0;
    }
  }
  // 3) 오늘의 기념일 (하루에 하나. 겹치면 다음 날로 밀린다)
  if (!o.anniv && o.queue.length) {
    const key = o.queue.shift();
    const def = anniversaryDef(key);
    o.anniv = { key, day, sale: null };
    o.done[key] = day;
    o.timeline.push({ d: day, key, t: def.title });
    const furn = state.meta?.unlocks?.furniture;
    if (Array.isArray(furn) && !furn.includes(def.frame)) furn.push(def.frame);
    out.awards.push({ hearts: def.hearts, text: `${def.title}! 인기도 +${def.hearts}` });
    out.started.push({ kind: "anniv", key, title: def.title, hearts: def.hearts, frame: def.frame });
  }

  // 4) 예고형 방문 일정 (동네 명소부터, 14일마다)
  const visitor = visitorForTier(ctx.rankTier || 0);
  if (visitor && !o.visit) {
    if (o.nextVisitDay == null) o.nextVisitDay = day + OCCASIONS.visit.everyDays;
    if (o.nextVisitDay - day < OCCASIONS.noticeDays) o.nextVisitDay = day + OCCASIONS.noticeDays; // 예고 기간을 못 채웠으면 미룬다
    if (o.nextVisitDay - day === OCCASIONS.noticeDays) {
      o.visit = { id: visitor.id, day: o.nextVisitDay, came: false, ready: null };
      out.announced.push({ kind: "visit", id: visitor.id, name: visitor.name, role: visitor.kind, day: o.visit.day });
    }
  }
  while (o.timeline.length > 80) o.timeline.shift();
  return out;
}

/** 준비 화면 예고 배너용 목록 (가까운 순). dday 0 = 오늘 */
export function occasionForecast(state) {
  const o = state.occasions;
  if (!o) return [];
  const day = state.day || 1;
  const list = [];
  const queue = Array.isArray(o.queue) ? o.queue : [];
  const done = o.done || {};
  if (o.anniv && o.anniv.day === day) {
    const def = anniversaryDef(o.anniv.key);
    list.push({ kind: "anniv", key: def.key, title: def.title, dday: 0, sale: o.anniv.sale, hearts: def.hearts });
  }
  for (const key of queue) {
    const def = anniversaryDef(key);
    list.push({ kind: "anniv", key, title: def.title, dday: Math.max(1, list.filter((x) => x.kind === "anniv").length), hearts: def.hearts });
  }
  for (const a of ANNIVERSARIES) {
    const fd = fixedDay(o, a);
    if (fd == null || done[a.key] != null || queue.includes(a.key)) continue;
    const dd = fd - day;
    if (dd >= 1 && dd <= OCCASIONS.noticeDays) list.push({ kind: "anniv", key: a.key, title: a.title, dday: dd, hearts: a.hearts });
  }
  if (o.visit) {
    const def = visitorDef(o.visit.id);
    list.push({ kind: "visit", id: def.id, title: `${def.kind} ${def.name} 방문`, name: def.name, role: def.kind, dday: Math.max(0, o.visit.day - day) });
  }
  if (o.buff && day <= o.buff.until) {
    list.push({ kind: "buff", title: `방송 효과로 손님 +${Math.round(o.buff.mult * 100)}%`, dday: 0, left: o.buff.until - day + 1 });
  }
  return list.sort((a, b) => a.dday - b.dday);
}

/** 가게 연표 (최근 것이 위) */
export function occasionTimeline(state) {
  return (state.occasions?.timeline || []).slice().reverse();
}
