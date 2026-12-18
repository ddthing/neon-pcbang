// e스포츠 상주 팀 (컨텐츠 확장 축 9, 1단계: 육성 + NPC 리그). 사용자 확정 2026-12-07.
// - 창단은 3층이 열리는 지역 대표부터. 선수 5명이 모여야 리그에 나간다.
// - 스카우트 3경로: 손님 숨은 재능(단골 중에서 가끔) · 돈 스카우트(즉시, 실력 높음) · 유스(싸고 잘 큼)
// - 매일 정산 때 훈련(잠재력까지 성장) · 연봉(인건비로 정산서에 잡힘)
// - 7일마다 리그 경기(3판 2선승) → 4경기가 한 시즌: 3승 이상 승격, 1승 이하 강등, 프로 리그 3승 이상이면 우승 배너
// - 시너지: 아레나를 지으면 홈경기(전력 +3·상금 ×1.25), 스튜디오를 지으면 중계(훈련 +30%·상금 ×1.1),
//   우승 배너마다 1층 손님 +3%(최대 +12%), 이긴 다음 날 손님 +5%
// 2단계(12-07): 스토브리그 — 시즌이 끝나면 다음 리그 날까지 재계약 · FA 시장 · 전지훈련(하나).
//   연봉은 계약할 때 정해진다(p.salary). 많이 큰 선수는 재계약 때 연봉을 올려 달라고 한다.
// 3단계(12-07): 나이·이적·은퇴 — 시즌마다 한 살, 28세부터 하락, 은퇴 나이(30~32)에 은퇴 → 코치(훈련 ↑)·해설(경기마다 중계 수입).
//   스토브리그에 NPC 팀 이적 제안(팔면 목돈)과 상대 팀 에이스 이적 시장.
// 유저 배틀은 다음 차수.
import { isRankFloorOpen, isRankZoneBuilt, TOURNAMENT_EVERY } from "./tycoon-rank-floor.mjs";
/** 팀 시설(경기장·방송실)은 사장님 가게 중 한 곳에만 지어도 팀이 쓴다 (2호점, tycoon-branches 검수 7) */
const teamZoneBuilt = (state, id) => isRankZoneBuilt(state, id)
  || (Array.isArray(state?.branches) && state.branches.some((b) => isRankZoneBuilt(b?.shop, id)));
import { recordOutsideCash } from "./tycoon-economy.mjs";
import { checkName } from "./tycoon-names.mjs";
import { josa } from "./tycoon-ko.mjs";
import { FINALS } from "./tycoon-kdays.mjs";

export const ESPORTS = {
  foundCost: 1500,
  roster: 5,
  season: 4, // 한 시즌 경기 수
  tiers: [
    { id: "amateur", name: "아마추어 리그", opp: 40, prize: 150 },
    { id: "semipro", name: "세미프로 리그", opp: 57, prize: 550 },
    { id: "pro", name: "프로 리그", opp: 74, prize: 1400 },
  ],
  oppSpread: 8,
  winScale: 6, // 전력 차 6이면 한 판 이길 확률 약 73%
  home: { power: 3, prize: 1.25 },
  broadcast: { train: 1.3, prize: 1.1 },
  salary: { base: 8, perSkill: 0.4 },
  train: 0.05, // 하루에 (잠재력 − 실력)의 5% 성장
  origin: {
    talent: { label: "손님 숨은 재능", grow: 1.3 },
    scout: { label: "스카우트", grow: 1.0 },
    youth: { label: "유스", grow: 1.6 },
    fa: { label: "FA", grow: 1.0 },
  },
  scoutCost: [1200, 1800, 2600],
  youthCost: 250,
  talentCost: 300,
  talentChance: 0.25,
  talentDays: 3,
  // 팀 장비: 종류마다 Lv.0~3, 한 단계마다 팀 전력 +1 (12-07 사용자 「팀 옷이든 장비가 따로 있어야」)
  gear: [
    { id: "keyboard", name: "키보드·마우스", costs: [800, 1800, 3500] },
    { id: "headset", name: "게이밍 헤드셋", costs: [800, 1800, 3500] },
    { id: "chair", name: "게이밍 의자", costs: [800, 1800, 3500] },
  ],
  gearPower: 1,
  bannerSpawn: 0.03,
  bannerSpawnMax: 0.12,
  winSpawn: 0.05,
  // 선수단 회식 (12-07 사용자 확정, 매점 응원 메뉴): 이긴 날 사장님이 쏘는 선택지. 다음 경기 전력 +2, 안 쏴도 손해 없음
  feast: { cost: [150, 250, 400], power: 2 },
  // 라이벌 (12-13): 같은 리그에서 우리에게 가장 많이 이긴 팀(상대 전적 열세). 라이벌전에 이기면 상금 ×1.5
  rival: { prize: 1.5 },
  // 팬 (12-13): 이기면 늘고 지면 조금 준다. 팬은 1층에 팀 유니폼을 입고 놀러 온다(손님 중 팬 비율 · 만족도 +4),
  // 팬이 많을수록 손님도 조금 더 온다 (250명마다 +1%, 최대 +8%)
  fans: { win: 30, sweep: 15, rivalMult: 2, loss: 10, up: 60, champion: 150, max: 3000, sharePer: 1 / 5000, shareMax: 0.2, sat: 4, spawnPer: 250, spawnMax: 0.08 },
  // 나이: 시즌마다 +1, 28세부터 시즌마다 (나이−27)×2 하락, 은퇴 나이 30~32
  age: {
    start: { scout: [21, 25], youth: [16, 18], talent: [18, 23], fa: [22, 26] },
    faStart: { veteran: [27, 29], prospect: [18, 20], value: [22, 26], transfer: [22, 25] },
    decline: 28, declinePer: 2, retire: [30, 32],
  },
  // 이적 제안: 리그 상대 전력 −3 이상인 선수에게. 이적료 = 스카우트비 × min(1.5, 0.7 + 상대보다 강한 만큼×0.03 + 22세 이하 0.2)
  //   (상한이 없으면 유스 250G를 한 시즌 키워 4,000G 넘게 파는 돈 복사가 됨 — 12-07 시뮬)
  //   제안은 팀에 두 시즌(56일) 넘게 있던 선수에게만 (12-07 검수: 싸게 사서 한 시즌 만에 되파는 고리 차단)
  transfer: { minVsOpp: -3, base: 0.7, perPower: 0.03, youngAge: 22, youngBonus: 0.2, maxMult: 1.5, secondChance: 0.5, minTenure: 56 },
  // 은퇴 선수의 두 번째 직업 (자리 하나씩)
  staff: {
    coach: { label: "코치", salary: 15, trainPerPeak: 1 / 300, trainMax: 0.3 },
    caster: { label: "해설", salary: 12, base: 80, perPeak: 2, studio: 1.5 },
  },
  // 스토브리그: 시즌 종료 ~ 다음 리그 날(7일)
  stove: {
    minRaise: 3,       // 연봉이 이만큼 안 오르면 조용히 자동 재계약
    starGrowth: 0.3,   // 지난 계약보다 실력이 30% 넘게 크면 「많이 큰 선수」
    starPremium: 1.15, // 많이 큰 선수는 연봉 15% 더 요구
    fa: [
      { kind: "veteran", label: "베테랑", fee: 0.8, salary: 1.2 }, // 지금 강함 · 거의 안 큼 · 연봉 비쌈
      { kind: "prospect", label: "유망주", fee: 0.6, salary: 1.0 }, // 약하지만 잠재력 높음
      { kind: "value", label: "알짜", fee: 0.4, salary: 1.0 },      // 리그 평균보다 조금 약함 · 쌈
      { kind: "transfer", label: "상대 팀 에이스", fee: 1.6, salary: 1.1 }, // 이적료 비쌈 · 바로 리그 상위
    ],
    camps: [
      { id: "skill", name: "실력 캠프", icon: "bolt", cost: [600, 1000, 1600], skillGain: 0.2 },
      { id: "synergy", name: "호흡 캠프", icon: "heart", cost: [600, 1000, 1600], power: 2 },
      { id: "stamina", name: "체력 캠프", icon: "fire", cost: [600, 1000, 1600], potential: 4 },
    ],
  },
};

/** 팀 유니폼 색 (창단할 때 고르고, 언제든 바꿀 수 있다). 파스텔 + 단일 강조 규칙 */
export const TEAM_COLORS = [
  { id: "lavender", name: "라벤더", body: "#B9A6E0", sub: "#8F7BC0", trim: "#FFF3CF" },
  { id: "mint", name: "민트", body: "#9ED9C5", sub: "#5FAF95", trim: "#FFFFFF" },
  { id: "coral", name: "코랄", body: "#F4A9A0", sub: "#D9786C", trim: "#FFF3CF" },
  { id: "sky", name: "하늘", body: "#A9CFF2", sub: "#6E9FD0", trim: "#FFFFFF" },
  { id: "butter", name: "버터", body: "#F5D98B", sub: "#D2AE4F", trim: "#6B5B95" },
  { id: "charcoal", name: "차콜", body: "#4A4744", sub: "#23211F", trim: "#F4C2D7" },
];
export const TEAM_COLOR_BY_ID = Object.fromEntries(TEAM_COLORS.map((c) => [c.id, c]));

/** 유니폼 무늬: 프로 리그 우승 배너를 딸 때마다 그 시즌 무늬가 붙는다 (0 = 민무늬) */
export function teamPattern(e) {
  return e?.banners > 0 ? 1 + ((e.banners - 1) % 5) : 0;
}

const NICKS = ["번개", "솜사탕", "라떼", "모카", "별똥", "도토리", "콩떡", "꿀벌", "구름", "달토끼", "초코", "버터", "민트", "자두", "호두", "보리", "나비", "새싹", "감자", "하늘"];
const AVATARS = ["010545", "300545", "7009a3", "100350", "800899", "942899", "500620", "200410"];
// 리그 상대 팀 (단계별). 프로 리그는 실존 리그를 비튼 연상 이름 — 실제 팀명·선수명은 쓰지 않는다 (12-08 사용자 확정 목록).
// id는 저장(이름 바꾸기·경기 기록)에 남으므로 바꾸지 않는다. 플레이어가 바꾼 이름은 e.names.teams[id].
export const LEAGUE_TEAMS = [
  [
    { id: "am_alley", name: "골목 연합" }, { id: "am_hyung", name: "동네 형들" }, { id: "am_friends", name: "PC방 친구들" },
    { id: "am_dawn", name: "새벽 파티" }, { id: "am_weekend", name: "주말 용사" },
  ],
  [
    // 「번개 게이밍」은 길 건너 번개 PC존·번개신 선수와 헷갈려 스파크로 (12-08)
    { id: "sp_spark", name: "스파크 게이밍" }, { id: "sp_nova", name: "하이퍼 노바" }, { id: "sp_fox", name: "레드 폭스" },
    { id: "sp_whale", name: "블루 웨일" }, { id: "sp_storm", name: "스톰 크루" },
  ],
  [
    { id: "pro_red", name: "레드 왕조" }, { id: "pro_gold", name: "골드 젠" }, { id: "pro_eagles", name: "이글스 게이밍" },
    { id: "pro_coaster", name: "롤러코스터 게이밍" }, { id: "pro_dragon", name: "블루 드래곤" }, { id: "pro_tigers", name: "타이거즈 게이밍" },
    { id: "pro_spicy", name: "매운맛 포스" }, { id: "pro_lion", name: "초록 사자" }, { id: "pro_fearless", name: "피어리스" },
    { id: "pro_ssanghwa", name: "쌍화 게이밍" },
  ],
];
export const LEAGUE_TEAM_BY_ID = Object.fromEntries(LEAGUE_TEAMS.flatMap((l, tier) => l.map((t) => [t.id, { ...t, tier }])));
// 프로 리그 스타 선수 (상대 팀 에이스). 바꾼 이름은 e.names.players[id]
export const LEAGUE_STARS = [
  { id: "st_god", name: "협곡의 신", team: "pro_red" }, { id: "st_bok", name: "복덩이", team: "pro_red" },
  { id: "st_gom", name: "곰마", team: "pro_red" }, { id: "st_doran", name: "도란도란", team: "pro_red" },
  { id: "st_farm", name: "파밍왕", team: "pro_gold" }, { id: "st_ruler", name: "통치자", team: "pro_gold" },
  { id: "st_canyon", name: "계곡", team: "pro_gold" }, { id: "st_zeus", name: "번개신", team: "pro_eagles" },
  { id: "st_peanut", name: "땅콩이", team: "pro_eagles" }, { id: "st_alpaca", name: "알파카", team: "pro_coaster" },
  { id: "st_show", name: "쇼쟁이", team: "pro_tigers" },
];
export const LEAGUE_STAR_BY_ID = Object.fromEntries(LEAGUE_STARS.map((p) => [p.id, p]));
const TEAM_NAMES = ["길모퉁이 펭귄즈", "길모퉁이 래빗츠", "길모퉁이 코알라즈", "길모퉁이 판다즈"];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = (arr, rng) => arr[Math.floor(rng() * arr.length) % arr.length];
const pickTeam = (tier, rng) => pick(LEAGUE_TEAMS[clamp(tier, 0, LEAGUE_TEAMS.length - 1)], rng);
const range = (a, b, rng) => Math.round(a + (b - a) * rng());

export function freshEsports() {
  return { founded: false, name: "", color: "lavender", gear: {}, tier: 0, players: [], talents: [], season: { no: 1, played: 0, wins: 0 }, history: [], banners: 0, nextId: 1, lastMatchDay: 0, lastWinDay: 0, dayDone: 0, names: { teams: {}, players: {} }, tactic: "balance", fans: 0 };
}

const hashId = (id) => { let h = 7; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };

// 선수 개성 (12-13 사용자 「경기 결과 카드랑 선수 개성 먼저」): 포지션은 겉모습·경기 장면용,
// 성향은 경기 세트마다 팀 전력 ±1 정도로 작게. 새 난수를 쓰지 않고 선수 id로 정한다 (옛 저장·경기 결과 재현).
export const ROLES = [
  { id: "top", name: "탑", move: "버티기" },
  { id: "jungle", name: "정글", move: "기습" },
  { id: "mid", name: "미드", move: "한타 마무리" },
  { id: "adc", name: "원딜", move: "딜 폭발" },
  { id: "support", name: "서폿", move: "든든한 보호" },
];
export const ROLE_BY_ID = Object.fromEntries(ROLES.map((r) => [r.id, r]));
export const TRAITS = [
  { id: "clutch", icon: "crown", name: "강심장", desc: "3세트 +1" },
  { id: "nervous", icon: "drop", name: "긴장형", desc: "1세트는 −1, 그 뒤로는 +1" },
  { id: "grinder", icon: "hammer", name: "연습벌레", desc: "훈련 ×1.2" },
  { id: "mood", icon: "party", name: "분위기메이커", desc: "진 다음 +1" },
  { id: "comeback", icon: "bolt", name: "역전의 명수", desc: "0:1이면 +1" },
  { id: "loyal", icon: "paw", name: "원클럽맨", desc: "56일 넘으면 +1" },
];
export const TRAIT_BY_ID = Object.fromEntries(TRAITS.map((t) => [t.id, t]));
const TRAIT_CFG = { grinderTrain: 1.2, loyalDays: 56 };
const traitOf = (id) => TRAITS[hashId(`${id}:t`) % TRAITS.length].id;

const normPlayer = (p) => ({
  // 나이 (옛 저장: id로 정해지는 20~24세) · 은퇴 나이 · 최고 실력
  age: clamp(Math.floor(Number(p.age) || 20 + (hashId(p.id) % 5)), 15, 40),
  retireAge: clamp(Math.floor(Number(p.retireAge) || ESPORTS.age.retire[0] + (hashId(p.id) % 3)), 28, 36),
  peak: clamp(Math.max(Number(p.peak) || 0, Number(p.skill) || 20), 1, 99),
  id: String(p.id), name: String(p.name || "선수"), avatar: String(p.avatar || AVATARS[0]),
  // 이름을 바꾸면 처음 이름을 남겨 「기본 이름으로」에 쓴다
  ...(p.baseName ? { baseName: String(p.baseName) } : {}),
  origin: ESPORTS.origin[p.origin] ? p.origin : "scout",
  skill: clamp(Number(p.skill) || 20, 1, 99), potential: clamp(Number(p.potential) || 50, 1, 99),
  joinedDay: Number(p.joinedDay) || 1, wins: Number(p.wins) || 0,
  // 계약 연봉 (옛 저장: 지금 실력 기준) · 계약할 때 실력
  salary: Math.max(1, Math.round(Number(p.salary) || salaryFor(clamp(Number(p.skill) || 20, 1, 99)))),
  signedSkill: clamp(Number(p.signedSkill) || Number(p.skill) || 20, 1, 99),
  // 포지션은 팀에 들어올 때 비어 있는 자리로 채운다(fillRoles) · 성향은 id로 정해진다
  role: ROLE_BY_ID[p.role] ? p.role : "",
  trait: TRAIT_BY_ID[p.trait] ? p.trait : traitOf(p.id),
  seasonMvps: Math.max(0, Math.floor(Number(p.seasonMvps) || 0)),
});

/** 포지션이 없는 선수에게 팀에서 비어 있는 자리를 준다 (없으면 id로) */
function fillRoles(e) {
  const used = new Set(e.players.map((p) => p.role).filter(Boolean));
  for (const p of e.players) {
    if (p.role) continue;
    const free = ROLES.find((r) => !used.has(r.id));
    p.role = free ? free.id : ROLES[hashId(p.id) % ROLES.length].id;
    used.add(p.role);
  }
}

/** 실력에 맞는 연봉 (계약할 때 기준) */
export function salaryFor(skill) {
  return Math.round(ESPORTS.salary.base + skill * ESPORTS.salary.perSkill);
}

export function ensureEsports(state) {
  let e = state.esports;
  if (!e || typeof e !== "object") e = state.esports = freshEsports();
  const base = freshEsports();
  for (const k of Object.keys(base)) if (e[k] === undefined) e[k] = base[k];
  e.founded = Boolean(e.founded);
  e.tier = clamp(Math.floor(Number(e.tier) || 0), 0, ESPORTS.tiers.length - 1);
  e.players = (Array.isArray(e.players) ? e.players : []).slice(0, ESPORTS.roster).map(normPlayer);
  e.talents = (Array.isArray(e.talents) ? e.talents : []).slice(0, 2).map((t) => ({ ...normPlayer(t), until: Number(t.until) || 0 }));
  if (!e.season || typeof e.season !== "object") e.season = { ...base.season };
  e.season = { no: Number(e.season.no) || 1, played: Number(e.season.played) || 0, wins: Number(e.season.wins) || 0 };
  fillRoles(e);
  e.history = (Array.isArray(e.history) ? e.history : []).slice(-8);
  for (const k of ["banners", "nextId", "lastMatchDay", "lastWinDay", "dayDone"]) e[k] = Math.max(0, Number(e[k]) || 0);
  if (!e.nextId) e.nextId = 1;
  if (!TEAM_COLOR_BY_ID[e.color]) e.color = "lavender";
  if (!e.gear || typeof e.gear !== "object") e.gear = {};
  for (const g of ESPORTS.gear) e.gear[g.id] = clamp(Math.floor(Number(e.gear[g.id]) || 0), 0, g.costs.length);
  e.stove = normStove(e.stove);
  e.coach = normStaff(e.coach);
  e.caster = normStaff(e.caster);
  e.feast = e.feast && typeof e.feast === "object" ? { day: Number(e.feast.day) || 0, cost: Math.max(0, Number(e.feast.cost) || 0) } : null;
  e.feastBuff = Boolean(e.feastBuff);
  e.names = normNames(e.names);
  if (!TACTIC_BY_ID[e.tactic]) e.tactic = "balance";
  e.h2h = normH2h(e.h2h);
  e.fans = clamp(Math.floor(Number(e.fans) || 0), 0, ESPORTS.fans.max);
  // 중계를 본 마지막 경기 (옛 저장은 지난 경기를 본 것으로)
  e.seenMatchDay = e.seenMatchDay === undefined ? e.history.at(-1)?.day || 0 : Math.max(0, Number(e.seenMatchDay) || 0);
  if (e.baseName !== undefined) e.baseName = String(e.baseName);
  e.campBuff = e.campBuff && typeof e.campBuff === "object" ? { season: Number(e.campBuff.season) || 0, power: Number(e.campBuff.power) || 0 } : null;
  return e;
}

/** 리그 팀별 상대 전적 { teamId: { w, l } } */
function normH2h(h) {
  const out = {};
  if (!h || typeof h !== "object") return out;
  for (const id of Object.keys(h)) {
    if (!LEAGUE_TEAM_BY_ID[id]) continue;
    out[id] = { w: Math.max(0, Math.floor(Number(h[id]?.w) || 0)), l: Math.max(0, Math.floor(Number(h[id]?.l) || 0)) };
  }
  return out;
}

/** 지금 리그의 라이벌: 상대 전적에서 가장 많이 밀리는 팀 (밀리는 팀이 없으면 없음) */
export function rivalId(state) {
  const e = state?.esports;
  if (!e?.founded) return null;
  const list = LEAGUE_TEAMS[clamp(Math.floor(Number(e.tier) || 0), 0, LEAGUE_TEAMS.length - 1)];
  let best = null, gap = 0;
  for (const t of list) {
    const r = e.h2h?.[t.id];
    if (!r) continue;
    const d = r.l - r.w;
    if (d > gap || (d === gap && d > 0 && r.l > (e.h2h[best]?.l || 0))) { best = t.id; gap = d; }
  }
  return gap > 0 ? best : null;
}

/** 상대 전적 (없으면 0승 0패) */
export function headToHead(state, teamId) {
  const r = state?.esports?.h2h?.[teamId];
  return { w: r?.w || 0, l: r?.l || 0 };
}

function normNames(n) {
  const out = { teams: {}, players: {} };
  if (!n || typeof n !== "object") return out;
  for (const [k, ids] of [["teams", LEAGUE_TEAM_BY_ID], ["players", LEAGUE_STAR_BY_ID]]) {
    const src = n[k] && typeof n[k] === "object" ? n[k] : {};
    for (const id of Object.keys(src)) {
      const c = ids[id] ? checkName(src[id]) : null;
      if (c?.ok) out[k][id] = c.name;
    }
  }
  return out;
}

/** 리그 팀 이름 (플레이어가 바꾼 이름 우선) */
export function leagueTeamName(state, id) {
  return state?.esports?.names?.teams?.[id] || LEAGUE_TEAM_BY_ID[id]?.name || "";
}

/** 리그 스타 선수 이름 (플레이어가 바꾼 이름 우선) */
export function leagueStarName(state, id) {
  return state?.esports?.names?.players?.[id] || LEAGUE_STAR_BY_ID[id]?.name || "";
}

/** 그 팀의 대표 선수(에이스) id — 없으면 null */
export function leagueTeamAce(teamId) {
  return LEAGUE_STARS.find((p) => p.team === teamId)?.id || null;
}

/** 다음 리그 경기 상대 (시즌·경기 순서로 정해져 미리 보여 줄 수 있다) */
export function nextOpponent(state) {
  const e = state?.esports;
  const tier = clamp(Math.floor(Number(e?.tier) || 0), 0, LEAGUE_TEAMS.length - 1);
  const list = LEAGUE_TEAMS[tier];
  const seed = hashId(`t${Number(e?.foundedDay) || 1}`);
  const n = (seed + (Number(e?.season?.no) || 1) * ESPORTS.season + (Number(e?.season?.played) || 0)) % list.length;
  return list[n].id;
}

// 경기 전 작전 (12-13 사용자 「e스포츠 다음 거」): 상대 팀마다 스타일이 있고, 작전이 맞으면 세트마다 전력 +2,
// 엇갈리면 −1. 기본은 「균형」(0). 상대는 가끔(4경기에 1번꼴, 날짜로 정해짐) 스타일을 바꿔 온다.
// 고르지 않아도 손해 없음 · 고른 작전은 바꿀 때까지 유지 (매 경기 고르라고 조르지 않음).
export const OPP_STYLES = [
  { id: "aggro", icon: "fire", name: "초반 공격형" },
  { id: "defense", icon: "heart", name: "수비형" },
  { id: "macro", icon: "stats", name: "장기 운영형" },
];
export const OPP_STYLE_BY_ID = Object.fromEntries(OPP_STYLES.map((x) => [x.id, x]));
export const TACTICS = [
  { id: "balance", icon: "star", name: "균형", desc: "어떤 상대든 그대로", vs: {} },
  { id: "rush", icon: "fire", name: "초반 러시", desc: "장기 운영형에 강하고 수비형에 약해요", vs: { macro: 2, defense: -1 } },
  { id: "counter", icon: "heart", name: "수비 카운터", desc: "초반 공격형에 강하고 장기 운영형에 약해요", vs: { aggro: 2, macro: -1 } },
  { id: "macro", icon: "stats", name: "장기 운영", desc: "수비형에 강하고 초반 공격형에 약해요", vs: { defense: 2, aggro: -1 } },
];
export const TACTIC_BY_ID = Object.fromEntries(TACTICS.map((t) => [t.id, t]));

/** 리그 팀의 평소 스타일 (팀 id로 정해짐) */
export function oppStyle(teamId) {
  return OPP_STYLES[hashId(`s:${teamId}`) % OPP_STYLES.length].id;
}

/** 경기 날 상대가 실제로 쓰는 스타일: 4경기에 1번꼴로 다른 스타일 (날짜·팀으로 정해져 난수를 쓰지 않음) */
export function oppStyleOnDay(teamId, day) {
  const base = oppStyle(teamId);
  if (hashId(`sw:${day}:${teamId}`) % 4 !== 0) return base;
  const i = OPP_STYLES.findIndex((x) => x.id === base);
  return OPP_STYLES[(i + 1 + (hashId(`sx:${day}`) % 2)) % OPP_STYLES.length].id;
}

/** 작전 대 상대 스타일: 세트마다 더해지는 전력 */
export function tacticDelta(tacticId, styleId) {
  return (TACTIC_BY_ID[tacticId] || TACTICS[0]).vs[styleId] || 0;
}

export function setTactic(state, id) {
  const e = state.esports;
  if (!e?.founded || !TACTIC_BY_ID[id]) return { ok: false };
  e.tactic = id;
  return { ok: true };
}

/** 경기 기록·이적 제안의 상대 이름: id가 있으면 지금 이름(바꾼 이름 반영), 옛 기록은 남은 글자 그대로 */
export function oppLabel(state, rec) {
  return (rec?.oppId && leagueTeamName(state, rec.oppId)) || (rec?.teamId && leagueTeamName(state, rec.teamId)) || rec?.opp || rec?.team || "";
}

// ── 이름 바꾸기 (12-08 사용자 확정: 우리 팀·우리 선수·리그 팀·리그 선수 모두, 기본 이름으로 되돌리기) ──

/** kind: team(우리 팀) · player(우리 선수 id) · league(리그 팀 id) · star(리그 선수 id) */
export function renameEsports(state, kind, id, value) {
  const e = state?.esports;
  if (!e) return { ok: false, reason: "team" };
  const c = checkName(value);
  if (!c.ok) return c;
  if (kind === "team") {
    if (!e.founded) return { ok: false, reason: "team" };
    if (e.baseName === undefined) e.baseName = e.name;
    e.name = c.name;
  } else if (kind === "player") {
    const p = e.players.find((x) => x.id === id);
    if (!p) return { ok: false, reason: "gone" };
    if (!p.baseName) p.baseName = p.name;
    p.name = c.name;
  } else if (kind === "league" || kind === "star") {
    const [table, key] = kind === "league" ? [LEAGUE_TEAM_BY_ID, "teams"] : [LEAGUE_STAR_BY_ID, "players"];
    if (!table[id]) return { ok: false, reason: "gone" };
    e.names = normNames(e.names);
    if (c.name === table[id].name) delete e.names[key][id];
    else e.names[key][id] = c.name;
  } else return { ok: false, reason: "kind" };
  return { ok: true, name: c.name };
}

/** 바꾼 이름이 하나라도 있는가 (「기본 이름으로」 버튼) */
export function hasRenamedEsports(state) {
  const e = state?.esports;
  if (!e) return false;
  return Boolean((e.baseName !== undefined && e.baseName !== e.name) || e.players?.some((p) => p.baseName && p.baseName !== p.name)
    || Object.keys(e.names?.teams || {}).length || Object.keys(e.names?.players || {}).length);
}

/** 모든 이름을 기본 이름(창단 때 이름·처음 이름·연상 목록)으로 */
export function resetEsportsNames(state) {
  const e = state?.esports;
  if (!e) return { ok: false };
  if (e.baseName !== undefined) { e.name = e.baseName; delete e.baseName; }
  for (const p of e.players || []) if (p.baseName) { p.name = p.baseName; delete p.baseName; }
  e.names = { teams: {}, players: {} };
  return { ok: true };
}

/** 창단 가능 등급 = 3층이 열리는 지역 대표 */
export function isEsportsOpen(state) {
  return isRankFloorOpen(state);
}

export function canFoundTeam(state) {
  if (!isEsportsOpen(state)) return { ok: false, reason: "rank" };
  if (state.esports?.founded) return { ok: false, reason: "already" };
  if ((state.gold || 0) < ESPORTS.foundCost) return { ok: false, reason: "gold" };
  return { ok: true };
}

export function foundTeam(state, rng = Math.random, color = null) {
  const chk = canFoundTeam(state);
  if (!chk.ok) return chk;
  const e = ensureEsports(state);
  if (TEAM_COLOR_BY_ID[color]) e.color = color;
  state.gold -= ESPORTS.foundCost;
  recordOutsideCash(state, "e스포츠 팀 창단", -ESPORTS.foundCost);
  e.founded = true;
  e.foundedDay = state.day || 1;
  e.name = pick(TEAM_NAMES, rng);
  delete e.baseName;
  pushEvent(state, `e스포츠 팀 「${e.name}」 창단! 선수 ${ESPORTS.roster}명이 모이면 리그에 나갈 수 있어요`, "level");
  return { ok: true };
}

function pushEvent(state, text, kind = "level", extra = {}) {
  if (!state.events) state.events = [];
  state.events.push({ id: "ev-esp-" + (++state.nextUid), kind, icon: "star", x: 400, y: 300, text, sound: kind === "level" ? "level" : undefined, ...extra });
}

const ageIn = ([a, b], rng) => range(a, b, rng);
const retireAgeOf = (rng) => ageIn(ESPORTS.age.retire, rng);

function newPlayer(state, origin, rng, extra = {}) {
  const e = ensureEsports(state);
  const t = e.tier;
  let skill, potential;
  if (origin === "scout") { skill = range(45, 60, rng) + t * 8; potential = skill + range(8, 18, rng); }
  else if (origin === "youth") { skill = range(18, 28, rng); potential = range(65, 90, rng); }
  else { skill = range(25, 40, rng); potential = range(70, 92, rng); }
  return normPlayer({
    id: `p${e.nextId++}`, name: extra.name || `${pick(NICKS, rng)}${range(1, 99, rng)}`,
    avatar: extra.avatar || pick(AVATARS, rng), origin, skill, potential: Math.max(skill, potential), joinedDay: state.day || 1,
    age: ageIn(ESPORTS.age.start[origin] || ESPORTS.age.start.scout, rng), retireAge: retireAgeOf(rng),
  });
}

export function scoutCost(state) {
  return ESPORTS.scoutCost[ensureEsports(state).tier] || ESPORTS.scoutCost[0];
}

/** 돈 스카우트 · 유스 · 손님 재능(talentId) 영입 */
export function canRecruit(state, kind, talentId = null) {
  const e = state.esports;
  if (!e?.founded) return { ok: false, reason: "team" };
  if (e.players.length >= ESPORTS.roster) return { ok: false, reason: "full" };
  if (kind === "talent" && !e.talents.some((t) => t.id === talentId && t.until >= (state.day || 1))) return { ok: false, reason: "gone" };
  const cost = recruitCost(state, kind);
  if ((state.gold || 0) < cost) return { ok: false, reason: "gold", cost };
  return { ok: true, cost };
}

export function recruitCost(state, kind) {
  return kind === "scout" ? scoutCost(state) : kind === "youth" ? ESPORTS.youthCost : ESPORTS.talentCost;
}

export function recruit(state, kind, talentId = null, rng = Math.random) {
  const chk = canRecruit(state, kind, talentId);
  if (!chk.ok) return chk;
  const e = state.esports;
  let p;
  if (kind === "talent") {
    const i = e.talents.findIndex((t) => t.id === talentId);
    const { until, ...rest } = e.talents[i];
    e.talents.splice(i, 1);
    p = normPlayer({ ...rest, joinedDay: state.day || 1 });
  } else p = newPlayer(state, kind, rng);
  state.gold -= chk.cost;
  recordOutsideCash(state, `e스포츠 선수 영입`, -chk.cost);
  e.players.push(p);
  fillRoles(e);
  pushEvent(state, `${p.name} 선수 영입! 실력 ${Math.round(p.skill)}, 잠재력 ${Math.round(p.potential)}`, "level");
  return { ok: true, player: p };
}

export function releasePlayer(state, id) {
  const e = state.esports;
  const i = e?.players?.findIndex((p) => p.id === id) ?? -1;
  if (i < 0) return { ok: false };
  e.players.splice(i, 1);
  // 스토브리그 중이면 그 선수에게 걸린 재계약·이적 제안도 지운다 (12-07 검수)
  if (e.stove) {
    e.stove.resign = (e.stove.resign || []).filter((r) => r.id !== id);
    e.stove.offers = (e.stove.offers || []).filter((o) => o.id !== id);
  }
  return { ok: true };
}

/** 유니폼 색 바꾸기 (무료) */
export function setTeamColor(state, color) {
  const e = state.esports;
  if (!e?.founded || !TEAM_COLOR_BY_ID[color]) return { ok: false };
  e.color = color;
  return { ok: true };
}

export function gearInfo(state, id) {
  const def = ESPORTS.gear.find((g) => g.id === id);
  if (!def) return null;
  const lv = state.esports?.gear?.[id] || 0;
  const maxed = lv >= def.costs.length;
  return { ...def, level: lv, max: def.costs.length, maxed, cost: maxed ? 0 : def.costs[lv] };
}

export function canBuyGear(state, id) {
  if (!state.esports?.founded) return { ok: false, reason: "team" };
  const g = gearInfo(state, id);
  if (!g) return { ok: false, reason: "invalid" };
  if (g.maxed) return { ok: false, reason: "max" };
  if ((state.gold || 0) < g.cost) return { ok: false, reason: "gold" };
  return { ok: true, cost: g.cost };
}

export function buyGear(state, id) {
  const chk = canBuyGear(state, id);
  if (!chk.ok) return chk;
  const g = gearInfo(state, id);
  state.gold -= chk.cost;
  recordOutsideCash(state, "e스포츠 팀 장비", -chk.cost);
  state.esports.gear[id] = g.level + 1;
  pushEvent(state, `${g.name} Lv.${g.level + 1}! 팀 전력 +${ESPORTS.gearPower}`, "level");
  return { ok: true };
}

/** 장비로 오른 팀 전력 */
export function gearPower(state) {
  const gear = state?.esports?.gear || {};
  return ESPORTS.gear.reduce((a, g) => a + (gear[g.id] || 0), 0) * ESPORTS.gearPower;
}

/** 하루 연봉 합계 (정산서 인건비) */
export function esportsDailySalary(state) {
  const e = state?.esports;
  if (!e?.founded) return 0;
  return e.players.reduce((a, p) => a + playerSalary(p), 0) + (e.coach ? ESPORTS.staff.coach.salary : 0) + (e.caster ? ESPORTS.staff.caster.salary : 0);
}

export function playerSalary(p) {
  return p.salary || salaryFor(p.skill);
}

/** 팀 전력: 선수 평균 실력 + 장비 (+ 아레나 홈경기) */
export function teamPower(state) {
  const e = state?.esports;
  if (!e?.founded || e.players.length < ESPORTS.roster) return 0;
  const avg = e.players.reduce((a, p) => a + p.skill, 0) / e.players.length;
  return avg + gearPower(state) + campPower(state) + (e.feastBuff ? ESPORTS.feast.power : 0) + (teamZoneBuilt(state, "esports_arena") ? ESPORTS.home.power : 0);
}

export function winChance(power, opp) {
  return 1 / (1 + Math.exp(-(power - opp) / ESPORTS.winScale));
}

/** 다음 리그 경기까지 남은 날 (오늘이 대회 날이면 0) */
export function daysToMatch(state) {
  const d = state.day || 1;
  return (TOURNAMENT_EVERY - (d % TOURNAMENT_EVERY)) % TOURNAMENT_EVERY;
}

/** 리그 경기 날: 7일마다 (아레나가 없어도 원정 경기로 열림, 아레나 대회 날과 같은 날) */
export function isLeagueDay(state) {
  return (state.day || 1) % TOURNAMENT_EVERY === 0;
}

/** 새 손님이 우리 팀 팬일 확률 (팬 수에 비례, 최대 20%) */
export function fanChance(state) {
  const e = state?.esports;
  if (!e?.founded || !e.fans) return 0;
  return Math.min(ESPORTS.fans.shareMax, e.fans * ESPORTS.fans.sharePer);
}

export function esportsSpawnMult(state) {
  const e = state?.esports;
  if (!e?.founded) return 1;
  let m = 1 + Math.min(ESPORTS.bannerSpawnMax, e.banners * ESPORTS.bannerSpawn);
  m *= 1 + Math.min(ESPORTS.fans.spawnMax, Math.floor((e.fans || 0) / ESPORTS.fans.spawnPer) * 0.01);
  if (e.lastWinDay && e.lastWinDay === (state.day || 0) - 1) m *= 1 + ESPORTS.winSpawn;
  return m;
}

function playMatch(state, rng) {
  const e = state.esports;
  const tier = ESPORTS.tiers[e.tier];
  const opp = tier.opp + (rng() * 2 - 1) * ESPORTS.oppSpread;
  const oppId = nextOpponent(state);
  const oppName = leagueTeamName(state, oppId);
  const power = teamPower(state);
  const fed = Boolean(e.feastBuff);
  e.feastBuff = false; // 회식 사기는 이번 경기 한 번
  e.feast = null;      // 안 쏜 회식 제안은 다음 경기 전에 사라진다
  let w = 0, l = 0;
  const sets = [];
  const style = oppStyleOnDay(oppId, state.day);
  const tactic = e.tactic || "balance";
  const tDelta = power > 0 ? tacticDelta(tactic, style) : 0;
  const rival = power > 0 && rivalId(state) === oppId;
  if (power > 0) {
    const lostLast = e.history.length > 0 && !e.history.at(-1).win;
    while (w < 2 && l < 2) {
      const n = w + l + 1;
      const boost = traitBoosts(state, n, w, l, lostLast);
      const setWin = rng() < winChance(power + boost.total + tDelta, opp); // 세트마다 난수 한 번 (예전과 같은 수)
      if (setWin) w++; else l++;
      const scene = n === 1 && tDelta && !boost.who.length && !boost.neg.length ? { line: tacticLine(state, setWin, tDelta, tactic, oppName), tag: tDelta > 0 ? "tactic_hit" : "tactic_miss" } : setLine(state, n, setWin, boost.who, oppName, boost.neg);
      sets.push({ win: setWin, ...scene });
    }
  } else l = 2; // 선수가 모자라면 부전패
  const win = w > l;
  let prize = 0;
  if (win) {
    prize = tier.prize;
    if (teamZoneBuilt(state, "esports_arena")) prize *= ESPORTS.home.prize;
    if (teamZoneBuilt(state, "streaming_studio")) prize *= ESPORTS.broadcast.prize;
    if (rival) prize *= ESPORTS.rival.prize;
    prize = Math.round(prize);
    state.gold += prize;
    if (state.ledger?.inc) state.ledger.inc.other = (state.ledger.inc.other || 0) + prize;
    state.totalEarned = (Number(state.totalEarned) || 0) + prize; // 다른 수입처럼 누적 매출에도 넣는다 (12-18 점검)
    if (state.meta?.stats) state.meta.stats.earned = (state.meta.stats.earned || 0) + prize;
    e.lastWinDay = state.day;
    for (const pl of e.players) pl.wins += 1;
    e.feast = { day: state.day, cost: feastCost(state) };
  }
  e.season.played += 1;
  if (win) e.season.wins += 1;
  if (power > 0) {
    const r = e.h2h[oppId] || (e.h2h[oppId] = { w: 0, l: 0 });
    if (win) r.w += 1; else r.l += 1;
  }
  const F = ESPORTS.fans;
  let fansDelta = power <= 0 ? 0 : win ? (F.win + (l === 0 ? F.sweep : 0)) * (rival ? F.rivalMult : 1) : -F.loss;
  // 해설: 경기가 열리면(부전패 제외) 이기든 지든 중계 수입
  const cast = power > 0 ? casterIncome(state) : 0;
  if (cast) {
    state.gold += cast;
    if (state.ledger?.inc) state.ledger.inc.other = (state.ledger.inc.other || 0) + cast;
    state.totalEarned = (Number(state.totalEarned) || 0) + cast; // 다른 수입처럼 누적 매출에도 넣는다 (12-18 점검)
    if (state.meta?.stats) state.meta.stats.earned = (state.meta.stats.earned || 0) + cast;
  }
  const rec = { fed, day: state.day, oppId, opp: oppName, oppPower: Math.round(opp), power: Math.round(power), w, l, win, prize, cast, forfeit: power <= 0, tier: e.tier, sets, mvp: power > 0 ? matchMvp(e, win, state.day) : null, tactic, style, tDelta, styleSwitched: style !== oppStyle(oppId), season: e.season.no, rival, h2h: power > 0 ? { ...e.h2h[oppId] } : null, revenge: rival && win && rivalId(state) !== oppId };
  e.history.push(rec);
  e.history = e.history.slice(-8);
  e.lastMatchDay = state.day;
  // 결과는 알림에 쓰지 않는다: 중계 화면에서 세트마다 공개 (12-13 사용자 「배틀에 긴장감」)
  if (power <= 0) pushEvent(state, `선수가 모자라 부전패했어요 (${e.players.length}/${ESPORTS.roster}명)`, "info");
  else pushEvent(state, `${josa(oppName, "와/과")} 리그 경기가 끝났어요. 눌러서 중계를 봐요`, "info", { esportsMatch: rec.day });
  // 시즌 마감: 3승 이상 승격, 1승 이하 강등, 프로 리그 3승 이상은 우승 배너
  if (e.season.played >= ESPORTS.season) {
    const wins = e.season.wins;
    const tier0 = e.tier;
    // 시즌 시상식: 이번 시즌 경기 MVP를 가장 많이 받은 선수 (같으면 실력)
    const count = {};
    for (const h of e.history) if (h.season === e.season.no && h.mvp) count[h.mvp.id] = (count[h.mvp.id] || 0) + 1;
    const top = e.players.filter((p) => count[p.id]).sort((a, b) => count[b.id] - count[a.id] || b.skill - a.skill)[0];
    if (top) { top.seasonMvps += 1; rec.seasonMvp = { id: top.id, name: top.name, n: count[top.id] }; }
    let note = `${josa(`시즌 ${e.season.no}`, "이/가")} 끝났어요 (${wins}승 ${ESPORTS.season - wins}패).`;
    if (e.tier === ESPORTS.tiers.length - 1 && wins >= 3) { e.banners += 1; note += " 프로 리그 우승! 우승 배너를 받았어요"; }
    if (wins >= 3 && e.tier < ESPORTS.tiers.length - 1) { e.tier += 1; note += ` ${ESPORTS.tiers[e.tier].name}로 올라가요`; }
    else if (wins <= 1 && e.tier > 0) { e.tier -= 1; note += ` ${ESPORTS.tiers[e.tier].name}로 내려가요`; }
    rec.seasonEnd = note;
    rec.seasonMove = e.tier > tier0 ? "up" : e.tier < tier0 ? "down" : tier0 === ESPORTS.tiers.length - 1 && wins >= 3 ? "champion" : "stay";
    rec.seasonWins = wins;
    if (power > 0) fansDelta += rec.seasonMove === "champion" ? F.champion : rec.seasonMove === "up" ? F.up : 0;
    e.season = { no: e.season.no + 1, played: 0, wins: 0 };
    if (power <= 0) pushEvent(state, note, "level"); // 경기가 열렸으면 시즌 결과도 중계 끝에 보여 준다
    openStove(state, rng);
  }
  const before = e.fans || 0;
  e.fans = clamp(before + fansDelta, 0, F.max);
  rec.fans = e.fans - before;
  return rec;
}

/** 이번 세트에 성향이 켜진 선수들과 더해지는 전력 (n = 몇 세트째, w:l = 지금까지 점수) */
export function traitBoosts(state, n, w, l, lostLast) {
  const e = state.esports;
  let total = 0;
  const who = [], neg = [];
  for (const p of e.players) {
    let d = 0;
    if (p.trait === "clutch" && n === 3) d = 1;
    else if (p.trait === "nervous") d = n === 1 ? -1 : 1;
    else if (p.trait === "mood" && lostLast) d = 1;
    else if (p.trait === "comeback" && w === 0 && l === 1) d = 1;
    else if (p.trait === "loyal" && (state.day || 1) - p.joinedDay >= TRAIT_CFG.loyalDays) d = 1;
    if (d) { total += d; (d > 0 ? who : neg).push(p); }
  }
  return { total, who, neg };
}

/** 작전이 맞았거나 엇갈린 첫 세트 한 줄 */
function tacticLine(state, win, delta, tactic, oppName) {
  const t = TACTIC_BY_ID[tactic].name;
  if (delta > 0) return win ? `${t} 작전 적중! ${oppName}의 계획이 무너졌어요` : `${t} 작전이 맞았지만 ${oppName} 쪽이 버텼어요`;
  return win ? `${t} 작전이 엇갈렸지만 실력으로 가져왔어요` : `${t} 작전이 읽혔어요. ${oppName}에 세트를 내줬어요`;
}

/** 세트 한 줄 장면: 성향이 켜진 선수가 있으면 그 선수, 없으면 날짜로 고른 선수의 포지션 장면 */
function setLine(state, n, win, who, oppName, neg = []) {
  const e = state.esports;
  const seed = hashId(`${state.day}:${n}`);
  if (!win && neg.length) {
    const p = neg[seed % neg.length];
    return { line: `${p.name} 선수가 몸이 덜 풀렸어요`, pid: p.id, tag: "nervous" };
  }
  const tp = who.length ? who[seed % who.length] : null;
  const p = tp || e.players[seed % e.players.length];
  const role = ROLE_BY_ID[p.role] || ROLES[0];
  if (!win) return { line: `${oppName}의 반격에 ${role.name} 라인이 밀렸어요`, pid: p.id };
  if (tp) return { line: `${TRAIT_BY_ID[tp.trait].name} ${p.name} 선수가 ${n === 3 ? "마지막 세트를" : "세트를"} 가져왔어요`, pid: p.id, tag: tp.trait };
  return { line: `${role.name} ${p.name} 선수의 ${role.move}!`, pid: p.id };
}

/** 경기 MVP: 이기면 가장 잘하는 선수, 지면 그중 분전한 선수 (같으면 날짜로) */
function matchMvp(e, win, day) {
  if (!e.players.length) return null;
  const best = [...e.players].sort((a, b) => b.skill - a.skill || hashId(`${day}${a.id}`) - hashId(`${day}${b.id}`));
  const p = win ? best[0] : best[hashId(`${day}`) % Math.min(2, best.length)];
  return { id: p.id, name: p.name, role: p.role };
}

/**
 * 하루 마감 (closeShop·completeDay 둘 다 부르므로 하루 한 번만):
 * 훈련 → 손님 재능 발견 → 대회 날이면 리그 경기.
 */
export function closeEsportsDay(state, rng = Math.random) {
  const e = state.esports;
  if (!e?.founded || e.dayDone === state.day) return null;
  e.dayDone = state.day;
  const train = ESPORTS.train * (teamZoneBuilt(state, "streaming_studio") ? ESPORTS.broadcast.train : 1) * (1 + coachTrainBonus(state));
  for (const p of e.players) {
    const g = ESPORTS.origin[p.origin].grow * (p.trait === "grinder" ? TRAIT_CFG.grinderTrain : 1);
    p.skill = clamp(p.skill + Math.max(0, p.potential - p.skill) * train * g, 1, p.potential);
    p.peak = Math.max(p.peak, p.skill);
  }
  e.talents = e.talents.filter((t) => t.until >= state.day);
  if (e.talents.length < 2 && rng() < ESPORTS.talentChance) {
    const regs = state.meta?.unlocks?.regulars || [];
    const who = regs.length ? pick(regs, rng) : null;
    const town = who ? TOWN_LOOKUP(state, who) : null;
    const t = newPlayer(state, "talent", rng, town ? { name: town.name, avatar: town.avatar } : {});
    if (!e.players.some((p) => p.name === t.name) && !e.talents.some((x) => x.name === t.name)) {
      e.talents.push({ ...t, until: state.day + ESPORTS.talentDays });
      pushEvent(state, `단골 ${t.name} 손님, 게임 실력이 예사롭지 않아요. ${ESPORTS.talentDays}일 안에 팀으로 데려올 수 있어요`, "info");
    }
  }
  if (isLeagueDay(state)) {
    closeStove(state); // 새 시즌 첫 경기 전에 스토브리그를 닫는다 (안 고른 재계약은 자동 재계약)
    return playMatch(state, rng);
  }
  return null;
}

// ── 스토브리그 ─────────────────────────────────────────────

function normStove(st) {
  if (!st || typeof st !== "object") return null;
  return {
    season: Number(st.season) || 0,
    until: Number(st.until) || 0,
    resign: (Array.isArray(st.resign) ? st.resign : []).map((r) => ({ id: String(r.id), from: Number(r.from) || 0, ask: Number(r.ask) || 0, star: Boolean(r.star) })),
    fa: (Array.isArray(st.fa) ? st.fa : []).slice(0, 4).map((f) => ({ ...normPlayer(f), kind: String(f.kind || "value"), fee: Number(f.fee) || 0, team: f.team ? String(f.team) : "", teamId: LEAGUE_TEAM_BY_ID[f.teamId] ? f.teamId : "" })),
    camp: st.camp ? String(st.camp) : null,
    offers: (Array.isArray(st.offers) ? st.offers : []).slice(0, 2).map((o) => ({ id: String(o.id), fee: Number(o.fee) || 0, team: String(o.team || ""), teamId: LEAGUE_TEAM_BY_ID[o.teamId] ? o.teamId : "" })),
    // 은퇴 선수는 화면·코치·해설에 필요한 값만 (저장 크기, 12-07 검수)
    retired: (Array.isArray(st.retired) ? st.retired : []).slice(0, ESPORTS.roster).map((r) => {
      const p = normPlayer(r);
      return { id: p.id, name: p.name, avatar: p.avatar, age: p.age, peak: p.peak, skill: p.skill, potential: p.potential };
    }),
  };
}

function normStaff(x) {
  if (!x || typeof x !== "object") return null;
  return { name: String(x.name || "코치"), avatar: String(x.avatar || AVATARS[0]), peak: clamp(Number(x.peak) || 50, 1, 99), since: Number(x.since) || 1 };
}

/** 코치: 최고 실력에 비례해 훈련 속도 + (최대 30%) */
export function coachTrainBonus(state) {
  const c = state?.esports?.coach;
  const d = ESPORTS.staff.coach;
  return c ? Math.min(d.trainMax, c.peak * d.trainPerPeak) : 0;
}

/** 해설: 리그 경기마다 중계 수입 (스튜디오가 있으면 ×1.5) */
export function casterIncome(state) {
  const c = state?.esports?.caster;
  const d = ESPORTS.staff.caster;
  if (!c) return 0;
  const finals = state.kdays?.active === "finals" ? FINALS.caster : 1; // 협곡 결승 날 중계
  return Math.round((d.base + c.peak * d.perPeak) * (teamZoneBuilt(state, "streaming_studio") ? d.studio : 1) * finals);
}

/** 시즌이 끝날 때: 한 살 더, 28세부터 하락, 은퇴 나이면 은퇴 명단으로 */
function ageSeason(state) {
  const e = state.esports;
  const A = ESPORTS.age;
  const retired = [];
  for (const p of [...e.players]) {
    p.age += 1;
    if (p.age >= A.decline) {
      p.skill = clamp(p.skill - (p.age - A.decline + 1) * A.declinePer, 1, 99);
      p.potential = Math.min(p.potential, p.skill);
    }
    if (p.age >= p.retireAge) {
      retired.push(p);
      e.players.splice(e.players.indexOf(p), 1);
    }
  }
  for (const p of retired) pushEvent(state, `${p.name} 선수(${p.age}세)가 은퇴해요. 코치나 해설로 남겨 둘 수 있어요`, "level");
  return retired;
}

/** 스토브리그 중인가 (시즌이 끝난 뒤 ~ 다음 리그 날 마감 전) */
export function isStoveOpen(state) {
  const st = state?.esports?.stove;
  return Boolean(state?.esports?.founded && st && (state.day || 1) <= st.until);
}

export function stoveDaysLeft(state) {
  const st = state?.esports?.stove;
  return st ? Math.max(0, st.until - (state.day || 1)) : 0;
}

/** 시즌이 끝날 때: 재계약 명단 · FA 3명 */
export function openStove(state, rng = Math.random) {
  const e = ensureEsports(state);
  const S = ESPORTS.stove;
  const retired = ageSeason(state);
  const resign = [];
  for (const p of e.players) {
    const fair = salaryFor(p.skill);
    if (fair - p.salary < S.minRaise) { p.salary = Math.max(p.salary, fair); p.signedSkill = p.skill; continue; }
    const star = p.skill >= p.signedSkill * (1 + S.starGrowth);
    resign.push({ id: p.id, from: p.salary, ask: Math.round(fair * (star ? S.starPremium : 1)), star });
  }
  const t = e.tier;
  const base = scoutCost(state);
  const fa = S.fa.map((def) => {
    let skill, potential;
    if (def.kind === "veteran") { skill = 50 + t * 10 + range(0, 8, rng); potential = skill + range(0, 3, rng); }
    else if (def.kind === "prospect") { skill = range(30, 42, rng) + t * 6; potential = range(80, 95, rng); }
    else if (def.kind === "transfer") { skill = ESPORTS.tiers[t].opp + range(4, 10, rng); potential = skill + range(3, 8, rng); }
    else { const opp = ESPORTS.tiers[t].opp; skill = opp - range(4, 10, rng); potential = skill + range(6, 12, rng); }
    skill = clamp(skill, 1, 99);
    const p = normPlayer({
      id: `p${e.nextId++}`, name: `${pick(NICKS, rng)}${range(1, 99, rng)}`, avatar: pick(AVATARS, rng), origin: "fa", skill, potential: clamp(Math.max(skill, potential), 1, 99), joinedDay: state.day || 1,
      age: ageIn(ESPORTS.age.faStart[def.kind], rng), retireAge: retireAgeOf(rng),
    });
    p.salary = Math.round(salaryFor(p.skill) * def.salary);
    const from = def.kind === "transfer" ? pickTeam(t, rng) : null;
    return { ...p, kind: def.kind, fee: Math.round((base * def.fee) / 10) * 10, team: from ? leagueTeamName(state, from.id) : "", teamId: from?.id || "" };
  });
  // 이적 제안: 리그 상대만큼 잘하는 선수에게 윗리그(또는 같은 프로) 팀이
  const T = ESPORTS.transfer;
  const opp = ESPORTS.tiers[t].opp;
  const offers = [];
  const cands = e.players.filter((p) => p.skill >= opp + T.minVsOpp && (state.day || 1) - p.joinedDay >= T.minTenure).sort((a, b) => b.skill - a.skill);
  cands.slice(0, 2).forEach((p, i) => {
    if (i === 1 && rng() >= T.secondChance) return;
    const mult = Math.min(T.maxMult, T.base + Math.max(0, p.skill - opp) * T.perPower + (p.age <= T.youngAge ? T.youngBonus : 0));
    const to = pickTeam(t + 1, rng);
    offers.push({ id: p.id, fee: Math.round((base * mult) / 10) * 10, team: leagueTeamName(state, to.id), teamId: to.id });
  });
  e.stove = normStove({ season: e.season.no - 1, until: (state.day || 1) + TOURNAMENT_EVERY, resign, fa, camp: null, offers, retired });
  for (const o of offers) pushEvent(state, `${o.team}에서 ${e.players.find((p) => p.id === o.id)?.name} 선수를 데려가고 싶대요 (이적료 ${o.fee}G)`, "info");
  pushEvent(state, `스토브리그예요. ${TOURNAMENT_EVERY}일 안에 재계약, FA 영입, 전지훈련을 정해 두세요`, "level");
  return e.stove;
}

/** 다음 시즌 첫 경기 직전: 남은 재계약은 요구 연봉으로 자동 재계약 */
export function closeStove(state) {
  const e = state.esports;
  if (!e?.stove) return;
  for (const r of e.stove.resign) {
    const p = e.players.find((x) => x.id === r.id);
    if (p) { p.salary = r.ask; p.signedSkill = p.skill; }
  }
  for (const r of e.stove.retired || []) pushEvent(state, `${r.name} 선수와 작별했어요`, "info");
  e.stove = null;
}

export function faKindDef(kind) {
  return ESPORTS.stove.fa.find((f) => f.kind === kind) || ESPORTS.stove.fa[2];
}

/** 재계약: 요구 연봉으로 남긴다 */
export function resignPlayer(state, id) {
  const e = state.esports;
  if (!isStoveOpen(state)) return { ok: false, reason: "closed" };
  const i = e.stove.resign.findIndex((r) => r.id === id);
  const p = e.players.find((x) => x.id === id);
  if (i < 0 || !p) return { ok: false, reason: "invalid" };
  p.salary = e.stove.resign[i].ask;
  p.signedSkill = p.skill;
  e.stove.resign.splice(i, 1);
  pushEvent(state, `${p.name} 선수와 재계약했어요. 일급 ${p.salary}G`, "info");
  return { ok: true };
}

/** 재계약 안 함: 팀을 떠난다 */
export function letPlayerGo(state, id) {
  const e = state.esports;
  if (!isStoveOpen(state)) return { ok: false, reason: "closed" };
  const i = e.stove.resign.findIndex((r) => r.id === id);
  if (i < 0) return { ok: false, reason: "invalid" };
  e.stove.resign.splice(i, 1);
  const p = e.players.find((x) => x.id === id);
  releasePlayer(state, id);
  if (p) pushEvent(state, `${p.name} 선수와 계약을 끝냈어요`, "info");
  return { ok: true };
}

export function canSignFreeAgent(state, id) {
  const e = state.esports;
  if (!isStoveOpen(state)) return { ok: false, reason: "closed" };
  const f = e.stove.fa.find((x) => x.id === id);
  if (!f) return { ok: false, reason: "gone" };
  if (e.players.length >= ESPORTS.roster) return { ok: false, reason: "full", cost: f.fee };
  if ((state.gold || 0) < f.fee) return { ok: false, reason: "gold", cost: f.fee };
  return { ok: true, cost: f.fee };
}

export function signFreeAgent(state, id) {
  const chk = canSignFreeAgent(state, id);
  if (!chk.ok) return chk;
  const e = state.esports;
  const i = e.stove.fa.findIndex((x) => x.id === id);
  const { kind, fee, ...rest } = e.stove.fa[i];
  e.stove.fa.splice(i, 1);
  const p = normPlayer({ ...rest, joinedDay: state.day || 1 });
  state.gold -= fee;
  recordOutsideCash(state, "e스포츠 FA 영입", -fee);
  e.players.push(p);
  fillRoles(e);
  pushEvent(state, `FA ${p.name} 선수 영입! 실력 ${Math.round(p.skill)}, 일급 ${p.salary}G`, "level");
  return { ok: true, player: p };
}

export function campCost(state, id) {
  const c = ESPORTS.stove.camps.find((x) => x.id === id);
  return c ? c.cost[ensureEsports(state).tier] || c.cost[0] : 0;
}

export function canRunCamp(state, id) {
  const e = state.esports;
  if (!isStoveOpen(state)) return { ok: false, reason: "closed" };
  if (!ESPORTS.stove.camps.some((c) => c.id === id)) return { ok: false, reason: "invalid" };
  if (e.stove.camp) return { ok: false, reason: "done" };
  if (!e.players.length) return { ok: false, reason: "team" };
  const cost = campCost(state, id);
  if ((state.gold || 0) < cost) return { ok: false, reason: "gold", cost };
  return { ok: true, cost };
}

/** 전지훈련 (스토브리그마다 하나) */
export function runCamp(state, id) {
  const chk = canRunCamp(state, id);
  if (!chk.ok) return chk;
  const e = state.esports;
  const c = ESPORTS.stove.camps.find((x) => x.id === id);
  state.gold -= chk.cost;
  recordOutsideCash(state, "e스포츠 전지훈련", -chk.cost);
  if (c.skillGain) for (const p of e.players) p.skill = clamp(p.skill + (p.potential - p.skill) * c.skillGain, 1, p.potential);
  if (c.potential) for (const p of e.players) p.potential = clamp(p.potential + c.potential, 1, 99);
  if (c.power) e.campBuff = { season: e.season.no, power: c.power };
  e.stove.camp = id;
  pushEvent(state, `${c.name} 잘 다녀왔어요`, "level");
  return { ok: true };
}

/** 호흡 캠프: 그 시즌 동안만 팀 전력 + */
export function campPower(state) {
  const e = state?.esports;
  return e?.campBuff && e.campBuff.season === e.season?.no ? e.campBuff.power : 0;
}

// 단골 이름·아바타는 엔진 TOWN_CHARACTERS 에 있다 (순환 import 를 피해 state 에 붙은 조회만 쓴다)
let townLookup = null;
export function setTownLookup(fn) { townLookup = fn; }
function TOWN_LOOKUP(state, id) { return townLookup ? townLookup(id) : null; }

/** 이적 제안 수락: 이적료를 받고 선수를 보낸다 */
export function acceptOffer(state, id) {
  const e = state.esports;
  if (!isStoveOpen(state)) return { ok: false, reason: "closed" };
  const i = e.stove.offers.findIndex((o) => o.id === id);
  const p = e.players.find((x) => x.id === id);
  if (i < 0 || !p) return { ok: false, reason: "invalid" };
  const o = e.stove.offers[i];
  e.stove.offers.splice(i, 1);
  e.stove.resign = e.stove.resign.filter((r) => r.id !== id);
  releasePlayer(state, id);
  state.gold += o.fee;
  recordOutsideCash(state, "e스포츠 이적료", o.fee);
  pushEvent(state, `${p.name} 선수를 ${oppLabel(state, o)}에 보냈어요. 이적료 +${o.fee}G`, "level");
  return { ok: true, fee: o.fee };
}

export function declineOffer(state, id) {
  const e = state.esports;
  if (!isStoveOpen(state)) return { ok: false, reason: "closed" };
  const i = e.stove.offers.findIndex((o) => o.id === id);
  if (i < 0) return { ok: false, reason: "invalid" };
  e.stove.offers.splice(i, 1);
  return { ok: true };
}

/** 은퇴 선수: 코치 · 해설 (자리마다 한 명, 있던 사람은 바뀐다) · 작별 */
export function assignRetired(state, id, role) {
  const e = state.esports;
  if (!isStoveOpen(state)) return { ok: false, reason: "closed" };
  const i = e.stove.retired.findIndex((r) => r.id === id);
  if (i < 0) return { ok: false, reason: "invalid" };
  if (role !== "coach" && role !== "caster" && role !== "farewell") return { ok: false, reason: "invalid" };
  const p = e.stove.retired[i];
  e.stove.retired.splice(i, 1);
  if (role === "farewell") { pushEvent(state, `${p.name} 선수와 작별했어요`, "info"); return { ok: true }; }
  e[role] = { name: p.name, avatar: p.avatar, peak: p.peak, since: state.day || 1 };
  pushEvent(state, `${p.name}, 이제 우리 팀 ${ESPORTS.staff[role].label}!`, "level");
  return { ok: true };
}

/** 유저 배틀 상금 (판정은 서버 lib/cafe-esports-battle.mjs, 골드는 클라이언트 장부에) */
export function applyBattleReward(state, reward) {
  const g = Math.max(0, Math.min(1000, Math.round(Number(reward) || 0)));
  if (!g) return 0;
  state.gold += g;
  recordOutsideCash(state, "e스포츠 유저 배틀 상금", g);
  return g;
}

// ── 선수단 회식 ─────────────────────────────────────────────

export function feastCost(state) {
  const t = state?.esports?.tier || 0;
  return ESPORTS.feast.cost[t] ?? ESPORTS.feast.cost[0];
}

export function canBuyFeast(state) {
  const e = state?.esports;
  if (!e?.founded || !e.feast) return { ok: false, reason: "none" };
  if ((state.gold || 0) < e.feast.cost) return { ok: false, reason: "gold", cost: e.feast.cost };
  return { ok: true, cost: e.feast.cost };
}

/** 회식 쏘기: 골드 − · 다음 경기 전력 + */
export function buyFeast(state) {
  const chk = canBuyFeast(state);
  if (!chk.ok) return chk;
  const e = state.esports;
  state.gold -= chk.cost;
  recordOutsideCash(state, "e스포츠 선수단 회식", -chk.cost);
  e.feast = null;
  e.feastBuff = true;
  pushEvent(state, `선수단 회식! 다음 경기 전력 +${ESPORTS.feast.power}`, "level");
  return { ok: true };
}
