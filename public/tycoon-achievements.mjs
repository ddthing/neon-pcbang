// 타이쿤 v3 업적 도감 + 영구 특성(Perk) 슬롯.
// 업적·해금 특성·해금 가구·단골은 state.meta 에 두어 폐업(새 매장) 후에도 유지된다.
import { BALANCE } from "./tycoon-balance.mjs";
import { STAFF_TYPES, computeDecorScore, TOWN_CHARACTERS, ZONES } from "./tycoon-engine.mjs";
import { DEX_TITLES, DEX_BOOKS } from "./tycoon-collection-data.mjs";
import { SCENARIOS } from "./tycoon-scenarios.mjs";
import { evaluateCollections } from "./tycoon-collection.mjs";
import { COOP_TITLES } from "./tycoon-coop.mjs";
import { RANK_FLOOR_ZONES, isRankZoneBuilt } from "./tycoon-rank-floor.mjs";
import { HIDDEN_RECIPES, isHiddenFound } from "./tycoon-lab.mjs";

// ── 특성 ──────────────────────────────────────────────────
export const PERKS = [
  { id: "lease", name: "장기 임대 계약", desc: "임대료 −10%" },
  { id: "bios", name: "절전 BIOS", desc: "전기세 −15%" },
  { id: "chef", name: "손맛", desc: "매점 원가율 −5%p" },
  { id: "ledgerbook", name: "단골 장부", desc: "단골 방문 확률 +25%" },
  { id: "viral", name: "입소문", desc: "매장 평점 +0.2" },
  { id: "kind", name: "친절 교육", desc: "알바 피로 누적 −20%" },
  { id: "quiet", name: "소음 관리사", desc: "전 구역 소음 방출 −15%" },
  { id: "redundant", name: "회선 이중화", desc: "회선 장애 시간 −50%" },
  { id: "nightowl", name: "야행성", desc: "심야 손님 +20%" },
  { id: "grit", name: "불굴", desc: "긴급 대출 하루 상환 절반", hidden: true },
  // v4: 플레이 방식을 바꾸는 특성 (장단이 함께 있다)
  { id: "ramenhouse", name: "라면 맛집", desc: "매점 매출 +40%, PC 요금 −20%", build: true },
  { id: "premium", name: "프리미엄 라운지", desc: "PC 요금 +30%, 손님 −20%. 손님이 소음에 더 예민해요", build: true },
  { id: "turnover", name: "박리다매", desc: "손님 +20%, 머무는 시간 −20%, 팁 없음", build: true },
  { id: "esports", name: "e스포츠 성지", desc: "유행 게임 손님이 몰리고 요금 +30%. 다른 게임은 요금 −10%", build: true },
];

export const TITLES = [
  { id: "초보 사장님", name: "초보 사장님", tier: "normal", desc: "모퉁이 PC방을 막 연 새내기 사장님" },
  { id: "얼리 테스터", name: "얼리 테스터", tier: "normal", desc: "모퉁이 PC방과 함께 걸음을 뗀 개척자" },
  { id: "럭키 박스 오너", name: "럭키 박스 오너", tier: "normal", desc: "행운의 코스메틱 상자에서 찾아낸 칭호" },
  { id: "단호한 사장님", name: "단호한 사장님", tier: "rare", desc: "진상 손님을 단호하게 퇴장시킨 강단" },
  { id: "라면 마스터", name: "라면 마스터", tier: "rare", desc: "피크타임 라면 5연속 30초 컷" },
  { id: "골목의 승자", name: "골목의 승자", tier: "rare", desc: "길 건너 경쟁점을 이겨낸 주인장" },
  { id: "수다왕", name: "수다왕", tier: "rare", desc: "주민과 깊은 우정을 나눈 이야기꾼" },
  { id: "무인 매장", name: "무인 매장", tier: "rare", desc: "손 하나 까딱 않고 흑자를 낸 자동화의 달인" },
  { id: "지역 대표 사장님", name: "지역 대표 사장님", tier: "legendary", desc: "가게를 지역 대표 PC방으로 키워 낸 사장님" },
  { id: "전국구 사장님", name: "전국구 사장님", tier: "legendary", desc: "가게를 전국구 PC방으로 키워 낸 사장님" },
  { id: "팬클럽 회장", name: "팬클럽 회장", tier: "rare", desc: "e스포츠 팀 팬 1,000명을 모은 사장님" },
  { id: "우승 감독", name: "우승 감독", tier: "legendary", desc: "프로 리그 우승컵을 들어 올린 감독" },
  { id: "복수의 화신", name: "복수의 화신", tier: "rare", desc: "라이벌에게 진 빚을 바로 갚아 준 사장님" },
  { id: "1년 차 사장님", name: "1년 차 사장님", tier: "rare", desc: "개업 1주년을 맞은 사장님" },
  { id: "동네 산책러", name: "동네 산책러", tier: "normal", desc: "쉬는 날 사진을 10장 모은 사장님" },
  { id: "레시피 박사", name: "레시피 박사", tier: "legendary", desc: "숨은 레시피를 모두 찾아낸 사장님" },
  { id: "튀김 장인", name: "튀김 장인", tier: "rare", desc: "세 조각을 모두 노릇하게 건져 낸 사장님" },
  { id: "2호점 사장님", name: "2호점 사장님", tier: "rare", desc: "두 번째 가게를 연 사장님" },
  { id: "3호점 사장님", name: "3호점 사장님", tier: "rare", desc: "세 번째 가게를 연 사장님" },
  { id: "온 동네 사장님", name: "온 동네 사장님", tier: "legendary", desc: "네 동네에 모두 가게를 낸 사장님" },
  { id: "심야의 제왕", name: "심야의 제왕", tier: "legendary", desc: "새벽 PC방 매출 1,000G를 돌파한 밤의 주인" },
  { id: "24시 무정전", name: "24시 무정전", tier: "legendary", desc: "풀세팅 전 구역 무고장·무클레임 완주" },
  { id: "체인점 킬러", name: "체인점 킬러", tier: "legendary", desc: "경쟁 PC방 3곳을 연달아 제압" },
  { id: "길모퉁이 재벌", name: "길모퉁이 재벌", tier: "legendary", desc: "누적 매출 100,000G를 이룬 전설" },
];

// ── 칭호 사다리 (2026-12-07 사용자 확정, 노션 「칭호 사다리 확장」) ──────────────
// 계열마다 일반(며칠) → 희귀(몇 주) → 전설(시즌 단위). 칭호만 주고 특성·골드 보상은 없다 (밸런스 불변).
// 판정은 evaluateAchievements 가 같이 한다. hidden = 얻기 전에는 이름만 보이고 조건은 「비공개」.
// 수치는 여기 한 곳에서만 고친다.
const st = (s, k) => s.meta?.stats?.[k] || 0;
const rankTier = (s) => shopRankDef(s.meta?.shopRank?.id).tier || 0;
// 잔고 −400G 이하를 찍은 적이 있다 (히든 업적 「벼랑 끝」을 이미 받았으면 그것도 인정)
const hitRockBottom = (s) => (s.econ?.lowestGold ?? 0) <= -400 || Boolean(s.meta?.achv?.done?.["H-02"]);
const bestMenuSold = (s) => Math.max(0, ...Object.values(s.meta?.menuMastery || {}).map((v) => Math.floor(Number(v) || 0)));
// 조건·수치 = 노션 「칭호 사다리 확장 (E-6 보강)」 수치 대조표의 확정안 (12-07 사용자 확정). 임의로 바꾸지 않는다.
export const TITLE_LADDER = [
  // 돈
  { id: "흑자 장인", line: "money", tier: "normal", goal: 7, desc: "7일 내리 흑자 내기", value: (s) => s.econ?.profitStreak || 0 },
  { id: "동네 부자", line: "money", tier: "rare", goal: 50000, desc: "누적 매출 5만 G", value: (s) => st(s, "earned") }, // 10만 G는 길모퉁이 재벌(전설)과 같은 순간이라 5만 G로 (사용자 결정 12-18)
  { id: "백만장자 사장", line: "money", tier: "legendary", goal: 1000000, desc: "누적 매출 100만 G", value: (s) => st(s, "earned") },
  // 일
  { id: "청소부 사장", line: "work", tier: "normal", goal: 100, desc: "사장님이 직접 자리 100번 치우기 (알바 청소 제외)", value: (s) => st(s, "bossCleaned") },
  { id: "서빙왕", line: "work", tier: "rare", goal: 1000, desc: "주문 1,000번 갖다주기", value: (s) => st(s, "served") },
  { id: "청소왕", line: "work", tier: "rare", goal: 500, desc: "사장님이 직접 자리 500번 치우기 (알바 청소 제외)", value: (s) => st(s, "bossCleaned") },
  { id: "라면 장인", line: "work", tier: "legendary", goal: 5000, desc: "메뉴 하나만 5,000개 팔기", value: bestMenuSold },
  // 손님
  { id: "풀하우스", line: "guest", tier: "normal", goal: 1, desc: "모든 자리가 꽉 찬 날 하루", value: (s) => st(s, "fullHouseDays") },
  { id: "단골 제조기", line: "guest", tier: "normal", goal: 5, desc: "단골 5명 만들기", value: (s) => regularCount(s) },
  { id: "단골 부자", line: "guest", tier: "rare", goal: 10, desc: "단골 10명 만들기", value: (s) => regularCount(s) },
  { id: "동네 명물", line: "guest", tier: "legendary", goal: 14, desc: "동네 주민 14명 모두 단골로", value: (s) => regularCount(s) },
  // 경쟁 (우위 1승 = 옆 가게보다 손님을 더 끈 하루, 점유율 60% 이상)
  { id: "옆집 울리기", line: "rival", tier: "normal", goal: 1, desc: "옆 가게를 이긴 날 1일 (점유율 60% 이상)", value: (s) => st(s, "leadDays") },
  { id: "상권 깡패", line: "rival", tier: "rare", goal: 10, desc: "옆 가게를 이긴 날 10일 (점유율 60% 이상)", value: (s) => st(s, "leadDays") },
  { id: "상권 제패자", line: "rival", tier: "legendary", goal: 30, desc: "옆 가게를 이긴 날 30일 (점유율 60% 이상)", value: (s) => st(s, "leadDays") },
  // 생존
  { id: "무사고 사장", line: "survive", tier: "normal", goal: 7, desc: "고장도 사고도 없이 영업한 날 7일", value: (s) => st(s, "safeDays") },
  { id: "존버 사장", line: "survive", tier: "rare", goal: 1, desc: "잔고 −400G 아래로 떨어졌다가 다시 일어서기",
    value: (s) => (hitRockBottom(s) && ((s.gold || 0) >= 0 || s.meta?.achv?.done?.["H-02"]) ? 1 : 0) },
  { id: "불사조", line: "survive", tier: "legendary", goal: 1, desc: "잔고 −400G 아래로 떨어졌던 가게를 전국구로 키우기",
    value: (s) => (hitRockBottom(s) && rankTier(s) >= 4 ? 1 : 0) },
  // 패턴·숨은 (야행성 사장 3일 → 10일: 12-09 사용자 확정, 밤샘 장인 50일의 아래 단계)
  { id: "야행성 사장", line: "pattern", tier: "normal", goal: 10, desc: "자정 넘겨 영업한 날 10일", value: (s) => st(s, "nightDays") },
  { id: "밤샘 장인", line: "pattern", tier: "rare", goal: 50, desc: "자정 넘겨 영업한 날 50일", value: (s) => st(s, "nightDays") },
  { id: "정전 극복자", line: "pattern", tier: "rare", goal: 5, desc: "정전 5번 복구하기", value: (s) => st(s, "blackoutFixed") },
  { id: "무대출의 왕", line: "pattern", tier: "legendary", hidden: true, goal: 1, desc: "대출 없이 전국구까지 키우기",
    // 대출 기록은 사장님 기준: 다른 가게에서 받은 대출도 센다 (사용자 결정 12-18)
    value: (s) => (!(s.econ?.loanUsed || s.meta?.loanUsed || (s.branches || []).some((b) => b?.shop?.econ?.loanUsed)) && rankTier(s) >= 4 ? 1 : 0) },
  // 축 11 세금 (12-09 사용자 채택, 수치는 시뮬 기준: 보통 손놀림 50~57일·느슨하게 71일째)
  { id: "성실 납세자", line: "pattern", tier: "rare", goal: 6, desc: "세금 붙은 시즌을 탈세 없이 직접 신고 6번 (줄여 적으면 처음부터)", value: (s) => s.meta?.taxHonest ?? s.tax?.honest ?? 0 }, // 사장님 기준 (meta.taxHonest, 사용자 결정 12-18). 예전 저장은 이 가게 기록
  { id: "진상 킬러", line: "pattern", tier: "legendary", hidden: true, goal: 30, desc: "진상 손님 30번 해결하기", value: (s) => st(s, "rudeSolved") },
  // 시즌·기념 (시즌 칭호는 grantSeasonAwards, 개업 공신은 정식 전환 때 서버가 알려 주면 grantBetaGraduate)
  { id: "시즌 입상자", line: "season", tier: "rare", goal: 1, desc: "시즌 랭킹 상위 10% 안에 들기", value: (s) => Object.keys(s.meta?.seasonTop || {}).length },
  { id: "시즌 챔피언", line: "season", tier: "legendary", goal: 1, desc: "시즌 랭킹 1위 하기",
    value: (s) => Object.values(s.meta?.seasonAwards || {}).filter((r) => Number(r) === 1).length },
  { id: "개업 공신", line: "season", tier: "rare", goal: 1, desc: "정식 오픈 때 베타 참여 사장님 모두에게", value: (s) => (s.meta?.betaGraduate === true ? 1 : 0) },
];
// 숨은 전설 2종(무대출의 왕·진상 킬러)만 조건을 「???」로 가린다 (12-09 사용자 확정: 나머지는 전부 조건·지급 문구 표시)
export const HIDDEN_TITLE_DESC = "???";
for (const t of TITLE_LADDER) {
  TITLES.push({ id: t.id, name: t.id, tier: t.tier, desc: t.hidden ? HIDDEN_TITLE_DESC : t.desc, line: t.line, hidden: Boolean(t.hidden) });
}
// 축 14-2 시나리오 완료 칭호
for (const sc of SCENARIOS) TITLES.push({ id: sc.title.id, name: sc.title.id, tier: sc.title.tier, desc: sc.title.desc, line: "scenario" });
// 축 14-8 서버 공동 목표 100% 칭호 (지급은 tycoon-coop.mjs claimCoopStages, 기간 한정이라 칭호 도감 분모에서 뺀다)
for (const t of COOP_TITLES) TITLES.push({ id: t.id, name: t.id, tier: "rare", desc: t.desc, line: "coop" });
// 축 14-5 도감 완성 보상 칭호 (판정은 tycoon-collection.mjs evaluateCollections)
for (const t of DEX_TITLES) TITLES.push({ id: t.id, name: t.id, tier: t.tier, desc: t.desc, line: "dex" });

/** 칭호 사다리 진행도: { cur, goal, done } */
export function titleLadderProgress(state, id) {
  const t = TITLE_LADDER.find((x) => x.id === id);
  if (!t) return null;
  const done = Boolean(state?.meta?.unlocks?.titles?.includes(id));
  if (done) return { cur: t.goal, goal: t.goal, done };
  return { cur: Math.min(t.goal, Math.max(0, Math.floor(Number(t.value(state)) || 0))), goal: t.goal, done };
}

/** 조건을 채운 사다리 칭호를 준다. 새로 받은 칭호 목록. 전설만 축하 연출(celebrate) */
export function evaluateTitleLadder(state, { quiet = false } = {}) {
  const owned = state.meta.unlocks.titles;
  const fresh = [];
  for (const t of TITLE_LADDER) {
    if (owned.includes(t.id)) continue;
    if ((Number(t.value(state)) || 0) < t.goal) continue;
    owned.push(t.id);
    fresh.push(t);
    if (quiet) continue;
    if (!state.events) state.events = [];
    const legend = t.tier === "legendary";
    state.events.push({
      id: "ev-title-" + t.id, kind: "achv", icon: legend ? "crown" : "achv",
      x: 400, y: 150, text: `${legend ? "전설 칭호" : "칭호"} 획득: ${t.id}`,
      ...(legend ? { sound: "level", legendTitle: t.id } : {}),
    });
  }
  return fresh;
}

// 시즌 칭호: 「2026년 12월 시즌 1위 / TOP 3 / TOP 10」 (서버 cafe_season_results 가 준 순위로만 받는다)
const SEASON_TITLE_RE = /^(\d{4})년 (\d{1,2})월 시즌 (1위|TOP 3|TOP 10)$/;
export function seasonTitleName(seasonKey, rank) {
  const m = /^(\d{4})-(\d{2})$/.exec(seasonKey || "");
  if (!m || !(rank >= 1 && rank <= 10)) return null;
  return `${m[1]}년 ${Number(m[2])}월 시즌 ${rank === 1 ? "1위" : rank <= 3 ? "TOP 3" : "TOP 10"}`;
}

export function titleDef(id) {
  const fixed = TITLES.find((t) => t.id === id);
  if (fixed) return fixed;
  const sm = SEASON_TITLE_RE.exec(id || "");
  if (sm) {
    const tier = sm[3] === "1위" ? "legendary" : sm[3] === "TOP 3" ? "rare" : "normal";
    return { id, name: id, tier, desc: `${sm[1]}년 ${sm[2]}월 시즌 매출 랭킹 ${sm[3]}에 오른 사장님` };
  }
  return id ? { id, name: id, tier: "normal", desc: "" } : null;
}

/**
 * 서버가 알려 준 지난 시즌 순위로 시즌 칭호를 준다. 새로 받은 것만 돌려준다.
 * awards: [{ season: "2026-12", rank: 1, title }]
 */
export function grantSeasonAwards(state, awards) {
  if (!state || !Array.isArray(awards)) return [];
  const meta = ensureMeta(state);
  if (!meta.seasonAwards || typeof meta.seasonAwards !== "object") meta.seasonAwards = {};
  if (!meta.seasonTop || typeof meta.seasonTop !== "object") meta.seasonTop = {};
  const fresh = [];
  let topFresh = false;
  for (const a of awards) {
    const rank = Number(a?.rank), total = Number(a?.total);
    // 상위 10% (참가 매장 수는 서버가 알려 준다. 10곳 미만이어도 1위는 든다)
    if (/^\d{4}-\d{2}$/.test(a?.season || "") && rank >= 1 && total >= rank && rank <= Math.max(1, Math.ceil(total * 0.1)) && !meta.seasonTop[a.season]) {
      meta.seasonTop[a.season] = rank;
      topFresh = true;
    }
    const title = seasonTitleName(a?.season, rank);
    if (!title || meta.seasonAwards[a.season]) continue;
    meta.seasonAwards[a.season] = rank;
    if (!meta.unlocks.titles.includes(title)) meta.unlocks.titles.push(title);
    fresh.push({ season: a.season, rank, title });
  }
  if (fresh.length || topFresh) evaluateTitleLadder(state);
  return fresh;
}

/**
 * 칭호 옆에 붙일 사장님 이름. 칭호가 이미 이름으로 끝나면(기본 이름 "사장님" + 칭호 "초보 사장님")
 * 이름을 빈 문자열로 돌려 "초보 사장님 사장님"처럼 겹쳐 보이지 않게 한다.
 */
export function ownerNameBesideTitle(ownerName, titleId) {
  const name = String(ownerName || "").trim() || "사장님";
  const t = titleId ? titleDef(titleId) : null;
  if (!t) return name;
  const tName = String(t.name || "").trim();
  return tName === name || tName.endsWith(` ${name}`) ? "" : name;
}

/** 기능과 함께 없앤 칭호. 옛 저장에 남아 있으면 ensureMeta 가 지운다 */
export const RETIRED_TITLES = Object.freeze(["골목 단골손님"]);
export const EARLY_TESTER_TITLE = "얼리 테스터";
/** 정식 오픈 시각 (2026-12-13 00:00 한국 시간, 서버 LAUNCH_AT 과 같다). 이 뒤로는 어느 가게도 「얼리 테스터」를 갖지 않는다 */
export const OFFICIAL_LAUNCH_MS = Date.UTC(2026, 11, 12, 15, 0, 0);

/**
 * 베타(초대 코드) 기간에 들어온 사장님 표시. 서버가 확인해 줄 때만 부른다.
 * 처음 받으면 true. 기본 칭호를 달고 있었으면 얼리 테스터로 바꿔 단다.
 */
/** 정식 전환 뒤 서버가 베타 참여자라고 확인해 준 매장에 「개업 공신」을 준다. 처음 받으면 true */
export function grantBetaGraduate(state) {
  if (!state) return false;
  const meta = ensureMeta(state);
  if (meta.betaGraduate === true) return false; // 서버가 베타 명단으로 확인해 줄 때만 부른다 (오픈 뒤 새 가게에는 얼리 테스터 표시가 없다)
  meta.betaGraduate = true;
  evaluateTitleLadder(state, { quiet: true });
  return true;
}

export function grantEarlyTester(state) {
  if (!state || Date.now() >= OFFICIAL_LAUNCH_MS) return false;
  const meta = ensureMeta(state);
  const fresh = meta.earlyTester !== true;
  meta.earlyTester = true;
  if (!meta.unlocks.titles.includes(EARLY_TESTER_TITLE)) {
    const at = meta.unlocks.titles.indexOf("초보 사장님");
    meta.unlocks.titles.splice(at + 1, 0, EARLY_TESTER_TITLE);
  }
  if (fresh && (!state.equippedTitle || state.equippedTitle === "초보 사장님")) state.equippedTitle = EARLY_TESTER_TITLE;
  return fresh;
}

export function freshMeta() {
  return {
    achv: { done: {}, prog: {} },
    perks: { points: 0, unlocked: [], slots: BALANCE.perkSlotsBase },
    unlocks: { furniture: [], regulars: [], titles: ["초보 사장님"], cosmetics: [], buffs: [], recipes: [] },
    stats: {
      guests: 0, served: 0, cleaned: 0, repaired: 0, earned: 0, days: 0,
      catDays: 0, cleanPeakDays: 0, perfectRun: 0, maxPerfectRun: 0, stores: 1,
      quietDays: 0, midnightRamen: 0,
      ramenMaster: 0, strictEvicts: 0,
      rivalsBeaten: 0,
      // 칭호 사다리용 (12-07)
      bestDayGuests: 0, leadDays: 0, noLossDays: 0, nightDays: 0, blackoutWins: 0,
      bossCleaned: 0, fullHouseDays: 0, safeDays: 0, blackoutFixed: 0, rudeSolved: 0,
    },
    attendance: { lastDate: "", streak: 0 },
    coupons: 0,
    legacy: null,
    migrationNotice: false,
    retroPerkPoints: 0,
  };
}

/** 구버전·부분 객체를 안전하게 채움 */
export function ensureMeta(state) {
  const base = freshMeta();
  const m = state.meta || {};
  state.meta = {
    ...base, ...m,
    achv: { ...base.achv, ...(m.achv || {}) },
    perks: { ...base.perks, ...(m.perks || {}) },
    unlocks: { ...base.unlocks, ...(m.unlocks || {}) },
    stats: { ...base.stats, ...(m.stats || {}) },
    attendance: { ...base.attendance, ...(m.attendance || {}) },
  };
  if (!Array.isArray(state.meta.unlocks.cosmetics)) state.meta.unlocks.cosmetics = [];
  if (!Array.isArray(state.meta.unlocks.titles)) state.meta.unlocks.titles = [];
  if (!state.meta.unlocks.titles.includes("초보 사장님")) state.meta.unlocks.titles.unshift("초보 사장님");
  // 「얼리 테스터」는 서버의 베타 참여 명단이 확인해 준 매장만 가진다 (예전 저장은 누구나 받아 두었다)
  // 정식 오픈 뒤에는 누구도 갖지 않는다 (오픈 뒤 새로 만든 가게에 베타 참여자라고 붙던 것, 12-13 사용자)
  if (Date.now() >= OFFICIAL_LAUNCH_MS) delete state.meta.earlyTester;
  if (state.meta.earlyTester !== true) {
    state.meta.unlocks.titles = state.meta.unlocks.titles.filter((t) => t !== EARLY_TESTER_TITLE);
    if (state.equippedTitle === EARLY_TESTER_TITLE) state.equippedTitle = "초보 사장님";
  }
  // 없앤 기능(놀러가기, 12-10)의 기록·칭호는 옛 저장에서도 뺀다 — 누구는 있고 누구는 없으면 안 된다.
  // 12-13 정식 오픈 초기화 뒤에는 이런 저장이 없으니 이 블록과 RETIRED_TITLES 를 지워도 된다
  delete state.meta.visitedShops;
  delete state.meta.stats.alleyVisits;
  for (const gone of RETIRED_TITLES) {
    if (state.meta.unlocks.titles.includes(gone)) state.meta.unlocks.titles = state.meta.unlocks.titles.filter((t) => t !== gone);
    if (state.equippedTitle === gone) state.equippedTitle = "초보 사장님";
  }
  if (!Array.isArray(state.perksEquipped)) state.perksEquipped = [];
  return state.meta;
}

export function perkSlots(state) {
  return Math.min(BALANCE.perkSlotsMax, state.meta?.perks?.slots || BALANCE.perkSlotsBase);
}

export function hasPerk(state, id) {
  return Boolean(state?.perksEquipped?.includes(id) && state.meta?.perks?.unlocked?.includes(id));
}

/** 지금 포인트로 열 수 있는 특성 수 (숨은 특성·이미 연 특성 제외) — 업적 탭 빨간 배지 기준 */
export function unlockablePerkCount(state) {
  const p = state?.meta?.perks;
  if (!p || (p.points || 0) < 1) return 0;
  const left = PERKS.filter((d) => !d.hidden && !p.unlocked?.includes(d.id)).length;
  return Math.min(p.points, left);
}

/**
 * 아직 확인하지 않은 새 포인트 수 — 게시판 배지·프로필 빨간 점 기준.
 * 프로필이나 업적 탭을 한 번 열면 0 이 되고, 포인트를 새로 받아야 다시 뜬다(쓰지 않은 포인트로 계속 조르지 않는다).
 */
export function newPerkPointCount(state) {
  const can = unlockablePerkCount(state);
  if (can <= 0) return 0;
  const seen = state.meta.hints?.perkPointsSeen || 0;
  return Math.max(0, Math.min(can, state.meta.perks.points - seen));
}
/** 프로필·업적 탭을 열었을 때: 지금 포인트까지는 봤다고 적는다. 바뀌었으면 true */
export function markPerkPointsSeen(state) {
  const m = state?.meta;
  if (!m?.perks) return false;
  if (!m.hints) m.hints = {};
  const pts = m.perks.points || 0;
  if ((m.hints.perkPointsSeen || 0) === pts) return false;
  m.hints.perkPointsSeen = pts;
  return true;
}

export function unlockPerk(state, id) {
  const def = PERKS.find((p) => p.id === id);
  const p = state.meta.perks;
  if (!def || def.hidden || p.unlocked.includes(id)) return { ok: false, reason: "invalid" };
  if (p.points < 1) return { ok: false, reason: "points" };
  p.points -= 1;
  p.unlocked.push(id);
  const h = state.meta.hints;
  if (h && h.perkPointsSeen > p.points) h.perkPointsSeen = p.points;
  return { ok: true };
}

export function equipPerk(state, id) {
  if (!state.meta.perks.unlocked.includes(id)) return { ok: false, reason: "locked" };
  if (state.perksEquipped.includes(id)) return { ok: false, reason: "already" };
  if (state.perksEquipped.length >= perkSlots(state)) return { ok: false, reason: "slots" };
  state.perksEquipped.push(id);
  return { ok: true };
}

export function unequipPerk(state, id) {
  const i = state.perksEquipped.indexOf(id);
  if (i < 0) return { ok: false };
  // 오늘 문 열 때 운영비를 깎아 준 특성(임대·전기)은 영업 중에 뺄 수 없다 — 할인만 받고 매출 특성으로 갈아 끼우는 것 방지
  if (state.dayPhase === "open" && state.ledger?.openPaid && state.ledger.open?.costPerks?.includes(id)) return { ok: false, reason: "applied" };
  state.perksEquipped.splice(i, 1);
  return { ok: true };
}

// ── 업적 정의 ─────────────────────────────────────────────
// progress(state) → 현재값 (goal 과 비교) | dayCheck(state, summary) → bool (정산 시 판정)
const zonesOpen = (s) => (s.unlockedZones || []).length;
const hiddenFound = (s) => HIDDEN_RECIPES.filter((h) => isHiddenFound(s, h.id)).length;
const ESPORTS_TOP_TIER = 2; // tycoon-esports.mjs ESPORTS.tiers 의 마지막 (프로 리그)
const staffKinds = (s) => STAFF_TYPES.filter((t) => (s.staffHired?.[t.id] || 0) > 0).length;
const maxRecipeLv = (s) => Math.max(0, ...Object.values(s.recipes || {}));
const maxFriend = (s) => Math.max(0, ...Object.values(s.friendships || {}).map((f) => f.hearts || 0));

export const ACHIEVEMENTS = [
  // 마일스톤 (누적)
  { id: "M-01", cat: "milestone", title: "동네 PC방", desc: "누적 손님 100명", goal: 100,
    progress: (s) => s.meta.stats.guests, reward: { type: "regular", id: "town:minji" }, retro: false },
  { id: "M-02", cat: "milestone", title: "부지런한 서빙", desc: "누적 서빙 300회", goal: 300,
    progress: (s) => s.meta.stats.served, reward: { type: "furniture", id: "induction", cosmetic: "gold_apron" }, retro: true },
  { id: "M-03", cat: "milestone", title: "확장의 시작", desc: "구역 3개 운영", goal: 3,
    progress: zonesOpen, reward: { type: "perk" }, retro: true },
  { id: "M-04", cat: "milestone", title: "온 가게 개장", desc: "6개 구역 모두 운영", goal: 6,
    progress: zonesOpen, reward: { type: "perk", also: { type: "furniture", id: "red_carpet" }, cosmetic: "vip_uniform" }, retro: true },
  { id: "M-05", cat: "milestone", title: "첫 만 골드", desc: "누적 매출 10,000G", goal: 10000,
    progress: (s) => s.meta.stats.earned, reward: { type: "perk" }, retro: true },
  { id: "M-06", cat: "milestone", title: "길모퉁이 재벌", desc: "누적 매출 100,000G", goal: 100000,
    progress: (s) => s.meta.stats.earned, reward: { type: "perk", also: { type: "title", id: "길모퉁이 재벌" } }, retro: true },
  { id: "M-07", cat: "milestone", title: "알바 패밀리", desc: "알바 4종 모두 고용", goal: 4,
    progress: staffKinds, reward: { type: "furniture", id: "rest_sofa" }, retro: true },
  { id: "M-08", cat: "milestone", title: "100일 영업", desc: "100일차 도달", goal: 100,
    progress: (s) => s.day, reward: { type: "perk", also: { type: "regular", id: "town:coco" } }, retro: true },
  { id: "M-09", cat: "milestone", title: "레시피 마스터", desc: "레시피 1종 Lv.5", goal: 5,
    progress: maxRecipeLv, reward: { type: "buff", id: "masterRecipe", label: "Lv.5 레시피 원가율 −8%p" }, retro: true },
  { id: "M-10", cat: "milestone", title: "인테리어 장인", desc: "인테리어 점수 300점", goal: 300,
    progress: (s) => computeDecorScore(s), reward: { type: "furniture", id: "sound_panel" }, retro: true },

  // 챌린지 (조건부)
  { id: "C-01", cat: "challenge", title: "무결점 피크", desc: "블루스크린 방치 0건으로 피크타임 10일 (피크 손님 5명 이상)", goal: 10,
    progress: (s) => s.meta.stats.cleanPeakDays, reward: { type: "furniture", id: "pro_cooler" } },
  { id: "C-02", cat: "challenge", title: "별점 맛집", desc: "평균 만족도 90% 이상 + 일매출 3,000G", goal: 1,
    dayCheck: (s, d) => d.avgSat !== null && d.avgSat >= 90 && d.incTotal >= 3000,
    reward: { type: "perk", also: { type: "regular", id: "town:taeyang" }, cosmetic: "heart_shades" } },
  { id: "C-03", cat: "challenge", title: "흑자 행진", desc: "7일 연속 흑자", goal: 7,
    progress: (s) => s.econ?.profitStreak || 0, reward: { type: "slot" } },
  { id: "C-04", cat: "challenge", title: "원맨쇼", desc: "알바 없이 하루 순이익 500G", goal: 1,
    dayCheck: (s, d) => staffKinds(s) === 0 && d.net >= 500, reward: { type: "furniture", id: "self_kiosk" } },
  { id: "C-05", cat: "challenge", title: "황금 국자", desc: "직접 조리 PERFECT 10연속", goal: 10,
    progress: (s) => s.meta.stats.maxPerfectRun, reward: { type: "furniture", id: "golden_ladle" } },
  { id: "C-06", cat: "challenge", title: "기사회생", desc: "잔고 10G 이하 위기나 적자에서 흑자 전환·회복", goal: 1,
    dayCheck: (s, d) => s.econ?.recoveredFast === true || ((s.ledger?.minGold ?? s.gold) <= 10 && d.net > 0), reward: { type: "perk" } },
  { id: "C-07", cat: "challenge", title: "정숙 엄수", desc: "1인 부스와 길드 테이블을 함께 운영하며 소음 불만 0건인 날 5일 (손님 15명+)", goal: 5,
    progress: (s) => s.meta.stats.quietDays, reward: { type: "furniture", id: "partition2" } },
  { id: "C-08", cat: "challenge", title: "심야의 제왕", desc: "심야 영업(24시 이후) 매출 하루 1,000G", goal: 1,
    dayCheck: (s, d) => (d.nightInc || 0) >= 1000, reward: { type: "perk", also: { type: "title", id: "심야의 제왕" }, cosmetic: "rgb_visor" } },
  { id: "C-09", cat: "challenge", title: "라면 마스터", desc: "피크타임에 라면 주문 5건을 30초 안에 연속 서빙", goal: 1,
    progress: (s) => s.meta.stats.ramenMaster || 0, reward: { type: "perk", also: { type: "title", id: "라면 마스터" } } },
  { id: "C-10", cat: "challenge", title: "단호한 사장님", desc: "진상 손님 원격 강제종료 후 퇴장 처리", goal: 1,
    progress: (s) => s.meta.stats.strictEvicts || 0, reward: { type: "perk", also: { type: "title", id: "단호한 사장님" } } },
  { id: "C-11", cat: "challenge", title: "24시 무정전", desc: "전 구역 최고사양(PC Lv.3) 풀세팅으로 고장·컴플레인 없이 하루 완주", goal: 1,
    dayCheck: (s, d) => ZONES.every((z) => s.unlockedZones.includes(z.id) && (s.zonePcTier?.[z.id] || 1) >= 3) && d.lostBy.repair === 0 && (d.noiseComplaints || 0) === 0,
    reward: { type: "perk", also: { type: "title", id: "24시 무정전" } } },
  // C-12 「골목 단골손님」(동네 PC방 놀러가기)은 기능과 함께 없앴다 (12-10). 칭호도 없앴고, 받았던 저장에서는 ensureMeta 가 뺀다
  // v4: 경쟁 PC방 (첫 승리의 특성 포인트는 폐업 소식과 함께 바로 지급된다)
  { id: "C-13", cat: "challenge", title: "골목의 승자", desc: "길 건너 경쟁 PC방을 폐업시키기", goal: 1,
    progress: (s) => s.meta.stats.rivalsBeaten || 0, reward: { type: "title", id: "골목의 승자" } },
  { id: "C-14", cat: "challenge", title: "체인점 킬러", desc: "경쟁 PC방 3곳을 연달아 폐업시키기", goal: 3,
    progress: (s) => s.meta.stats.rivalsBeaten || 0, reward: { type: "perk", also: { type: "title", id: "체인점 킬러" } } },

  // 12-14 새 콘텐츠 업적 (사용자 승인 표). 놀다 보면 저절로 깨지는 것 위주, 매일 챙기는 연속 조건 없음
  { id: "M-11", cat: "milestone", title: "우리 팀 창단", desc: "e스포츠 팀을 만들어요", goal: 1,
    progress: (s) => (s.esports?.founded ? 1 : 0), reward: { type: "perk" }, retro: true },
  { id: "M-12", cat: "milestone", title: "팬클럽 결성", desc: "팬 1,000명을 모아요", goal: 1000,
    progress: (s) => s.esports?.fans || 0, reward: { type: "title", id: "팬클럽 회장" }, retro: true },
  { id: "M-13", cat: "milestone", title: "3층 완공", desc: "3층 구역을 모두 지어요", get goal() { return RANK_FLOOR_ZONES.length; }, // 모듈 순환을 피해 읽을 때 센다
    progress: (s) => RANK_FLOOR_ZONES.filter((z) => isRankZoneBuilt(s, z.id)).length, reward: { type: "perk" }, retro: true },
  { id: "M-14", cat: "milestone", title: "지역 대표", desc: "가게 등급 「지역 대표」에 올라요", goal: 3,
    progress: (s) => shopRankDef(s.meta?.shopRank?.id).tier || 0, reward: { type: "perk" }, retro: true },
  { id: "M-15", cat: "milestone", title: "개업 1주년", desc: "개업 1주년 기념일을 맞아요", goal: 1,
    progress: (s) => (s.occasions?.done && Object.hasOwn(s.occasions.done, "open:365") ? 1 : 0), reward: { type: "title", id: "1년 차 사장님" }, retro: true },
  { id: "M-16", cat: "milestone", title: "추억 앨범", desc: "쉬는 날 사진을 10장 모아요", goal: 10,
    progress: (s) => (Array.isArray(s.meta?.holiday?.album) ? s.meta.holiday.album.length : 0), reward: { type: "title", id: "동네 산책러" }, retro: true },
  { id: "M-17", cat: "milestone", title: "시간 연장 장인", desc: "손님 시간을 100번 충전해 줘요", goal: 100,
    progress: (s) => s.meta.stats.extends || 0, reward: { type: "perk" }, retro: true },
  { id: "M-18", cat: "milestone", title: "패치 완료", desc: "패치 데이에 패치를 5번 받아요", goal: 5,
    progress: (s) => s.meta.stats.patches || 0, reward: { type: "perk" }, retro: true },
  // 2호점(tycoon-branches): 가게를 연 표시(activeBranch)는 2호점을 닫아도 남는다
  { id: "M-19", cat: "milestone", title: "2호점 사장님", desc: "두 번째 가게를 열어요", goal: 1,
    progress: (s) => (s.activeBranch || s.branches?.length ? 1 : 0), reward: { type: "title", id: "2호점 사장님" }, retro: true },
  // 3, 4호점: 지금 가진 가게 수로 센다 (가게를 닫으면 다시 열어야)
  { id: "M-20", cat: "milestone", title: "3호점 사장님", desc: "세 번째 가게를 열어요", goal: 3,
    progress: (s) => 1 + (Array.isArray(s.branches) ? s.branches.length : 0), reward: { type: "title", id: "3호점 사장님" }, retro: true },
  { id: "M-21", cat: "milestone", title: "온 동네 사장님", desc: "네 동네에 모두 가게를 내요", goal: 4,
    progress: (s) => 1 + (Array.isArray(s.branches) ? s.branches.length : 0), reward: { type: "title", id: "온 동네 사장님" }, retro: true },
  { id: "C-15", cat: "challenge", title: "첫 우승컵", desc: "리그에서 우승해요", goal: 1,
    progress: (s) => s.esports?.banners || 0, reward: { type: "perk", also: { type: "title", id: "우승 감독" } }, retro: true },
  { id: "C-16", cat: "challenge", title: "꿈의 무대", desc: "최고 리그까지 올라가요", goal: 1,
    progress: (s) => (s.esports?.founded && (s.esports.tier || 0) >= ESPORTS_TOP_TIER ? 1 : 0), reward: { type: "perk" }, retro: true },
  { id: "C-17", cat: "challenge", title: "방송 대박", desc: "스트리머 방문을 준비 3/3으로 맞이해요", goal: 1,
    progress: (s) => ((s.occasions?.timeline || []).some((e) => / 방문 \(준비 3\/3\)$/.test(e.t || "")) ? 1 : 0), reward: { type: "perk" }, retro: true },
  { id: "C-18", cat: "challenge", title: "비밀 레시피", desc: "실험실에서 숨은 레시피를 3개 찾아요", goal: 3,
    progress: hiddenFound, reward: { type: "perk" }, retro: true },
  { id: "C-19", cat: "challenge", title: "바삭바삭", desc: "치킨 건지기에서 세 조각을 모두 노릇하게 건져요", goal: 1,
    progress: (s) => s.meta.stats.fryPerfect || 0, reward: { type: "title", id: "튀김 장인" }, retro: true },

  // 히든
  { id: "H-01", cat: "hidden", title: "토끼가 사장", desc: "기본 토끼 사장님 모습으로 30일 영업", hint: "사장님의 모습을 바꾸지 않고 오래 버텨 보세요", goal: 30,
    progress: (s) => s.meta.stats.catDays, reward: { type: "regular", id: "town:mochi" } },
  { id: "H-02", cat: "hidden", title: "벼랑 끝", desc: "잔고 −400G 이하에서 폐업 없이 0G 이상 회복", hint: "바닥까지 떨어져 봐야 보이는 것도 있어요", goal: 1,
    dayCheck: (s) => (s.econ?.lowestGold ?? 0) <= -400 && s.gold >= 0, reward: { type: "perkUnlock", id: "grit" } },
  { id: "H-03", cat: "hidden", title: "수다왕", desc: "주민 한 명과 친밀도 5 달성", hint: "매일 손님과 이야기를 나눠 보세요", goal: 5,
    progress: maxFriend, reward: { type: "bestFriendRegular", also: { type: "title", id: "수다왕" } }, retro: true },
  { id: "H-04", cat: "hidden", title: "무인 매장", desc: "맵을 한 번도 누르지 않고 흑자 (알바 1명 이상, 서빙 10회 이상)", hint: "직원을 믿고 손을 떼 보세요", goal: 1,
    dayCheck: (s, d) => d.manual === 0 && staffKinds(s) > 0 && d.served >= 10 && d.net > 0,
    reward: { type: "perk", also: { type: "title", id: "무인 매장" } } },
  { id: "H-05", cat: "hidden", title: "새벽의 라면", desc: "자정이 넘은 심야에 김치 컵라면을 직접 PERFECT 조리", hint: "모두가 잠든 시간, 라면 한 그릇", goal: 1,
    progress: (s) => s.meta.stats.midnightRamen, reward: { type: "recipe", id: "night_ramen" } },
  { id: "H-06", cat: "hidden", title: "복수는 달콤해", desc: "라이벌에게 진 뒤 다음 라이벌전에서 이겨요", hint: "지고만 있을 순 없죠", goal: 1,
    progress: (s) => ((s.esports?.history || []).some((r) => r?.revenge) ? 1 : 0), reward: { type: "title", id: "복수의 화신" }, retro: true },
  { id: "H-07", cat: "hidden", title: "레시피 박사", desc: "숨은 레시피를 모두 찾아요", hint: "실험실 재료를 이리저리 섞어 보세요", get goal() { return HIDDEN_RECIPES.length; },
    progress: hiddenFound, reward: { type: "title", id: "레시피 박사" }, retro: true },
];

export function getAchievement(id) {
  return ACHIEVEMENTS.find((a) => a.id === id);
}

export function achievementProgress(state, def) {
  const done = Boolean(state.meta.achv.done[def.id]);
  if (done) return { cur: def.goal, goal: def.goal, done };
  const cur = def.progress ? Math.min(def.goal, Math.max(0, Math.floor(def.progress(state) || 0))) : 0;
  return { cur, goal: def.goal, done };
}

const COSMETIC_REWARD_NAMES = {
  heart_shades: "하트 선글라스",
  gold_apron: "PC방 알바 앞치마",
  rgb_visor: "고양이귀 게이밍 바이저",
  vip_uniform: "VIP 사장님 제복",
};

export function rewardLabel(reward) {
  if (!reward) return "";
  const one = (r) => {
    switch (r.type) {
      case "perk": return "특성 포인트 +1";
      case "slot": return "특성 슬롯 +1 (최대 3)";
      case "perkUnlock": return `특성 '${PERKS.find((p) => p.id === r.id)?.name || r.id}' 해금`;
      case "furniture": return `가구 해금: ${FURNITURE_REWARD_NAMES[r.id] || r.id}`;
      case "regular": return `단골 해금: ${TOWN_CHARACTERS.find((t) => t.id === r.id)?.name || r.id}`;
      case "bestFriendRegular": return "가장 친한 주민이 단골로";
      case "buff": return r.label || "영구 버프";
      case "recipe": return "비밀 레시피 해금";
      case "cosmetic": return `코스메틱 '${COSMETIC_REWARD_NAMES[r.id] || r.id}'`;
      case "title": return `칭호 '${r.id}'`;
      default: return "";
    }
  };
  return [
    one(reward),
    reward.also ? one(reward.also) : "",
    reward.cosmetic ? `코스메틱 '${COSMETIC_REWARD_NAMES[reward.cosmetic] || reward.cosmetic}'` : "",
  ].filter(Boolean).join(" · ");
}

export const FURNITURE_REWARD_NAMES = {
  induction: "업소용 인덕션", red_carpet: "VIP 레드카펫", rest_sofa: "휴게실 소파", sound_panel: "흡음 패널",
  pro_cooler: "고성능 쿨러", self_kiosk: "셀프 키오스크", golden_ladle: "황금 국자", partition2: "방음 파티션 II",
};

function applyReward(state, r, ctx) {
  const m = state.meta;
  const pushUnique = (arr, v) => { if (v && !arr.includes(v)) arr.push(v); };
  switch (r.type) {
    case "perk":
      if (ctx.retro) {
        if (m.retroPerkPoints >= 2) break;
        m.retroPerkPoints += 1;
      }
      m.perks.points += 1;
      break;
    case "slot": m.perks.slots = Math.min(BALANCE.perkSlotsMax, (m.perks.slots || BALANCE.perkSlotsBase) + 1); break;
    case "perkUnlock": pushUnique(m.perks.unlocked, r.id); break;
    case "furniture": pushUnique(m.unlocks.furniture, r.id); break;
    case "regular": pushUnique(m.unlocks.regulars, r.id); break;
    case "bestFriendRegular": {
      const best = Object.entries(state.friendships || {}).sort((a, b) => (b[1].hearts || 0) - (a[1].hearts || 0))[0];
      if (best) pushUnique(m.unlocks.regulars, best[0]);
      break;
    }
    case "buff": pushUnique(m.unlocks.buffs, r.id); break;
    case "recipe":
      pushUnique(m.unlocks.recipes, r.id);
      if (state.recipes && !state.recipes[r.id]) state.recipes[r.id] = 1;
      break;
    case "cosmetic": pushUnique(m.unlocks.cosmetics, r.id); break;
    case "title": pushUnique(m.unlocks.titles, r.id); break;
  }
  if (r.cosmetic) pushUnique(m.unlocks.cosmetics, r.cosmetic);
  if (r.also) applyReward(state, r.also, ctx);
}

/**
 * 업적 판정. trigger: "tick" | "dayClose" | "retro"
 * dayClose 에는 summary 를 넘긴다. 새로 달성한 업적 목록을 반환하고 events 에 토스트를 쌓는다.
 */
export function evaluateAchievements(state, { trigger = "tick", summary = null } = {}) {
  ensureMeta(state);
  if (state.scenario) return []; // 시나리오 판(축 14-2)은 본편 업적·칭호·도감에 들어가지 않는다 (보상은 시나리오 칭호만)
  const retro = trigger === "retro";
  const newly = [];
  for (const def of ACHIEVEMENTS) {
    if (state.meta.achv.done[def.id]) continue;
    if (retro && !def.retro) continue;
    let ok = false;
    if (def.progress) ok = (def.progress(state) || 0) >= def.goal;
    else if (def.dayCheck) ok = trigger === "dayClose" && summary ? def.dayCheck(state, summary) : false;
    if (!ok) continue;
    state.meta.achv.done[def.id] = state.day;
    applyReward(state, def.reward, { retro });
    newly.push(def);
    if (!retro) {
      if (!state.events) state.events = [];
      state.events.push({
        id: "ev-achv-" + def.id, kind: "achv", icon: "achv",
        x: 400, y: 150, text: `업적 달성: ${def.title}`, sound: "level",
      });
    }
  }
  evaluateTitleLadder(state, { quiet: retro });
  evaluateCollections(state, { quiet: retro });
  return newly;
}

// ── 가게 장기 등급 (골목 가게 → 동네 가게 → 동네 명소 → 지역 대표 → 전국구) ─────────
// 컨텐츠 확장 계획 축 1 (2026-12-07): 한 수치만 올리면 끝나지 않게 누적 매출·평점·단골 수를 섞는다.
// 승급만 있고 강등은 없다. 판정 결과는 state.meta.shopRank 에 저장.
const recentHistory = (s, days) => (s.econ?.history || []).slice(-days);
const recentAvgSat = (s, days = 7) => {
  const h = recentHistory(s, days).filter((x) => x.sat != null);
  return h.length ? h.reduce((a, x) => a + x.sat, 0) / h.length : 0;
};
const recentNet = (s, days = 7) => recentHistory(s, days).reduce((a, x) => a + (x.net || 0), 0);
const earnedTotal = (s) => s.meta?.stats?.earned || 0;
/**
 * 새로 낸 가게(2~4호점)는 등급 조건을 자기 기록으로 센다: 이 가게 매출, 이 가게 단골, 이 가게 경쟁점 승리 (사용자 결정 12-18).
 * 1호점(b1)과 가게가 하나인 사장님은 예전처럼 사장님 기록을 쓴다 (이미 쌓은 진행이 줄지 않게)
 */
const ownShopRank = (s) => typeof s?.activeBranch === "string" && s.activeBranch !== "b1";
const rankEarned = (s) => (ownShopRank(s) ? Number(s.totalEarned) || 0 : earnedTotal(s));
const rankRegulars = (s) => {
  if (!ownShopRank(s)) return regularCount(s);
  return Object.values(s?.friendships || {}).filter((f) => (f?.hearts || 0) >= REGULAR_FRIEND_HEARTS).length;
};
const rankRivals = (s) => (ownShopRank(s) ? s.rival?.defeated || 0 : s.meta?.stats?.rivalsBeaten || 0);
/** 단골 손님 수: 단골로 해금된 주민 + 친밀도 3 이상인 주민 (중복 없이) */
export const REGULAR_FRIEND_HEARTS = 3;
/** 단골이 된 주민 id 집합 (도감·등급·칭호가 같은 기준을 쓴다) */
export function regularIds(s) {
  const ids = new Set(s?.meta?.unlocks?.regulars || []);
  for (const [id, f] of Object.entries(s?.friendships || {})) if ((f?.hearts || 0) >= REGULAR_FRIEND_HEARTS) ids.add(id);
  return ids;
}
const regularCount = (s) => regularIds(s).size;

// 승급 조건 = 누적 매출 + 평점 유지(최근 7일 평균 만족도) + 단골 수 (컨텐츠 확장 계획 축 1: 한 수치만 올려서는 안 끝나게).
// 상위 등급은 운영 구역·경쟁점 승리가 더해진다.
const SAT_LABEL = "평점 (최근 7일 평균 만족도)";
const REG_LABEL = "단골 손님 (친밀도 3 이상 주민 포함)";
export const SHOP_RANKS = [
  {
    id: "alley", name: "골목 가게", tier: 0, desc: "막 문을 연 골목 모퉁이 PC방",
    reqs: [], reward: null, bonus: { spawnMult: 1, capBonus: 0, heartsPerDay: 0 },
  },
  {
    id: "town", name: "동네 가게", tier: 1, desc: "동네 사람들이 이름을 알기 시작한 PC방",
    reqs: [
      { id: "earned", label: "누적 매출", goal: 3000, value: rankEarned },
      { id: "sat", label: SAT_LABEL, goal: 60, value: (s) => recentAvgSat(s, 7) },
      { id: "regulars", label: REG_LABEL, goal: 1, value: rankRegulars },
    ],
    reward: { type: "perk" },
    bonus: { spawnMult: 1.08, capBonus: 2, heartsPerDay: 0 },
  },
  {
    id: "hotspot", name: "동네 명소", tier: 2, desc: "동네 사람들이 약속 장소로 고르는 PC방",
    reqs: [
      { id: "earned", label: "누적 매출", goal: 15000, value: rankEarned },
      { id: "sat", label: SAT_LABEL, goal: 66, value: (s) => recentAvgSat(s, 7) },
      { id: "regulars", label: REG_LABEL, goal: 2, value: rankRegulars },
      { id: "zones", label: "운영 구역", goal: 3, value: zonesOpen },
    ],
    reward: { type: "perk" },
    bonus: { spawnMult: 1.2, capBonus: 5, heartsPerDay: 1 },
  },
  {
    id: "landmark", name: "지역 대표", tier: 3, desc: "옆 동네에서도 찾아오는 이 지역 대표 PC방",
    reqs: [
      { id: "earned", label: "누적 매출", goal: 50000, value: rankEarned },
      { id: "sat", label: SAT_LABEL, goal: 72, value: (s) => recentAvgSat(s, 7) },
      { id: "regulars", label: REG_LABEL, goal: 3, value: rankRegulars },
      { id: "zones", label: "운영 구역", goal: 5, value: zonesOpen },
      { id: "rivals", label: "경쟁점 승리", goal: 1, value: rankRivals },
    ],
    reward: { type: "perk", also: { type: "title", id: "지역 대표 사장님" } },
    bonus: { spawnMult: 1.35, capBonus: 9, heartsPerDay: 2 },
  },
  {
    id: "national", name: "전국구", tier: 4, desc: "전국에서 원정 오는 이름난 PC방",
    reqs: [
      { id: "earned", label: "누적 매출", goal: 200000, value: rankEarned },
      { id: "sat", label: SAT_LABEL, goal: 76, value: (s) => recentAvgSat(s, 7) },
      { id: "regulars", label: REG_LABEL, goal: 5, value: rankRegulars },
      { id: "zones", label: "운영 구역", goal: 6, value: zonesOpen },
      { id: "rivals", label: "경쟁점 승리", goal: 2, value: rankRivals },
    ],
    reward: { type: "perk", also: { type: "title", id: "전국구 사장님" } },
    bonus: { spawnMult: 1.5, capBonus: 14, heartsPerDay: 3 },
  },
];

// ── 칭호 획득 조건 한 줄 (12-09 사용자 지적: 어떤 칭호는 조건이 있고 어떤 건 없었다) ──────────
// 칭호 목록·도감은 이 문구를 똑같이 보여 준다. 조건은 판정하는 곳(업적·가게 등급·사다리·시나리오·도감)에서 그대로 끌어온다.
const GRANTED_TITLE_COND = {
  "초보 사장님": "처음 가게를 연 사장님 모두에게 지급",
  "얼리 테스터": "베타 기간에 플레이한 사장님에게 지급 (정식 공개 후에는 얻을 수 없음)",
  "럭키 박스 오너": "광고 보상 「깜짝 코스메틱 상자」로 액세서리를 다 모은 뒤 한 번 더 열기",
};
const grantsTitle = (reward, id) => Boolean(reward) && ((reward.type === "title" && reward.id === id) || grantsTitle(reward.also, id));
/** 칭호 획득 조건 한 줄. 숨은 전설은 얻기 전까지 「???」, 모르는 칭호는 「특별 해금 칭호」 */
export function titleCondition(id, { owned = false } = {}) {
  const ladder = TITLE_LADDER.find((t) => t.id === id);
  if (ladder) return ladder.hidden && !owned ? HIDDEN_TITLE_DESC : ladder.desc;
  if (GRANTED_TITLE_COND[id]) return GRANTED_TITLE_COND[id];
  const achv = ACHIEVEMENTS.find((a) => grantsTitle(a.reward, id));
  if (achv) return achv.desc;
  const rank = SHOP_RANKS.find((r) => grantsTitle(r.reward, id));
  if (rank) return `가게를 ${rank.name} PC방으로 키우기`;
  const coop = COOP_TITLES.find((t) => t.id === id);
  if (coop) return coop.desc;
  const sc = SCENARIOS.find((x) => x.title.id === id);
  if (sc) return `시나리오 「${sc.name}」 깨기`;
  const dex = DEX_TITLES.find((t) => t.id === id);
  if (dex) {
    const book = DEX_BOOKS.find((b) => b.id === dex.book);
    return `${book?.name || "도감"} ${dex.pct === 100 ? "모두" : `${dex.pct}%`} 채우기`;
  }
  return "특별 해금 칭호";
}

export function shopRankDef(id) {
  return SHOP_RANKS.find((r) => r.id === id) || SHOP_RANKS[0];
}

/** state.meta.shopRank 를 안전하게 채움 */
export function ensureShopRank(state) {
  if (!state.meta) state.meta = freshMeta();
  const cur = state.meta.shopRank;
  if (!cur || typeof cur !== "object" || !SHOP_RANKS.some((r) => r.id === cur.id)) {
    state.meta.shopRank = { id: "alley", reached: { alley: cur?.reached?.alley ?? (state.day || 1) } };
  }
  if (!state.meta.shopRank.reached || typeof state.meta.shopRank.reached !== "object") {
    state.meta.shopRank.reached = { [state.meta.shopRank.id]: state.day || 1 };
  }
  return state.meta.shopRank;
}

function rankReqProgress(state, def) {
  return def.reqs.map((r) => {
    const raw = Number(r.value(state)) || 0;
    const value = Math.round(raw * 10) / 10;
    return { id: r.id, label: r.label, value, goal: r.goal, met: raw >= r.goal, pct: Math.max(0, Math.min(100, Math.round((raw / r.goal) * 100))) };
  });
}

/**
 * 등급 판정. 조건을 모두 채운 다음 등급이 있으면 한 단계씩 승급하고 보상을 준다.
 * 새로 오른 등급 목록을 반환한다 (없으면 빈 배열).
 */
export function evaluateShopRank(state) {
  ensureMeta(state);
  const rank = ensureShopRank(state);
  const promoted = [];
  for (;;) {
    const idx = SHOP_RANKS.findIndex((r) => r.id === rank.id);
    const next = SHOP_RANKS[idx + 1];
    if (!next) break;
    if (!rankReqProgress(state, next).every((r) => r.met)) break;
    rank.id = next.id;
    rank.reached[next.id] = state.day || 1;
    // 승급 보상은 사장님 한 명에 등급마다 한 번 (2호점이 같은 등급에 올라도 다시 주지 않는다. meta.rankRewarded = tycoon-branches)
    const rewarded = state.meta.rankRewarded;
    const paid = rewarded && typeof rewarded === "object" && rewarded[next.id] != null;
    if (next.reward && !paid) applyReward(state, next.reward, { retro: false });
    if (rewarded && typeof rewarded === "object" && !paid) rewarded[next.id] = state.day || 1;
    promoted.push(next);
    if (!state.events) state.events = [];
    state.events.push({
      id: "ev-shoprank-" + next.id, kind: "achv", icon: "crown",
      x: 400, y: 150, sound: "level",
      text: SHOP_RANKS[idx + 2] ? `「${next.name}」로 올라섰어요! 다음 「${SHOP_RANKS[idx + 2].name}」 조건은 경영 탭에서 볼 수 있어요` : `「${next.name}」로 올라섰어요! 이제 최고 등급이에요`,
    });
  }
  return promoted;
}

/** UI 요약: 현재 등급, 다음 등급과 조건별 진행도 */
export function shopRankSummary(state) {
  const rank = ensureShopRank(state);
  const cur = shopRankDef(rank.id);
  const idx = SHOP_RANKS.indexOf(cur);
  const next = SHOP_RANKS[idx + 1] || null;
  const reqs = next ? rankReqProgress(state, next) : [];
  return {
    id: cur.id,
    name: cur.name,
    tier: cur.tier,
    desc: cur.desc,
    bonus: { ...cur.bonus },
    reachedDay: rank.reached?.[cur.id] ?? null,
    next: next ? { id: next.id, name: next.name, rewardLabel: rewardLabel(next.reward) } : null,
    reqs,
    progressPct: next ? Math.round(reqs.reduce((a, r) => a + r.pct, 0) / reqs.length) : 100,
    maxed: !next,
  };
}

/** 현재 등급의 상시 보너스 (엔진 연결용) */
export function shopRankBonus(state) {
  return { ...shopRankDef(state?.meta?.shopRank?.id).bonus };
}

export function achievementSummary(state) {
  const total = ACHIEVEMENTS.length;
  const done = ACHIEVEMENTS.filter((a) => state.meta.achv.done[a.id]).length;
  return { total, done };
}
