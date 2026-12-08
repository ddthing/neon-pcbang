// 축 14-3 단골 대사·작은 이벤트 풀 — 「내 가게를 보고 하는 말」 위주의 조건부 대사.
// 대사 템플릿 + 조건 칸(가게 변화·기념일·같이 온 단골·날씨·시간대·간판 메뉴·주 게임·친밀도·계절)을 섞어 적은 원고로 많은 변주를 만든다.
// 읽기만 한다: 경제·만족도·친밀도 수치는 바꾸지 않는다. 같은 날 같은 손님은 같은 줄을 고른다(다시 열어도 바뀌지 않게).
// 엔진과 서로 import 하지만 최상위에서는 상대 모듈 값을 쓰지 않는다.
import { FURNITURE_CATALOG, RECIPES, TOWN_CHARACTERS } from "./tycoon-engine.mjs";
import { calendarEventsForDay } from "./tycoon-events.mjs";
import { menuMastery } from "./tycoon-menu.mjs";
import { mainGameOf } from "./tycoon-market.mjs";
import { josa } from "./tycoon-ko.mjs";

/** 가게 변화를 「최근」으로 치는 날 수 (그날 포함 3일) */
export const CHATTER_RECENT_DAYS = 3;
/** 조건 칸 가중치: 가게를 보고 하는 말이 잡담보다 먼저 나온다 */
export const CHATTER_WEIGHT = Object.freeze({ change: 6, anniv: 6, friend: 4, weather: 2, time: 2, menu: 2, game: 2, bond: 1, season: 1, base: 1 });

// 말투: persona 별로 한 줄씩. {n}=손님 이름 자리, 나머지 슬롯은 아래 fill 이 채운다.
const T = {
  furniture: {
    budget_student: ["어? {item} 새로 들어왔네요! 사진 찍어도 돼요?", "{item} 생긴 거 보고 친구한테 바로 자랑했어요"],
    pro_gamer: ["{item} 놓으니까 자리 분위기가 달라졌네요", "사장님, {item} 센스 있으세요"],
    party_snacker: ["{item}! 이거 완전 제 취향이에요", "{item} 옆자리 예약 되나요? 농담이에요 ㅎㅎ"],
  },
  menu: {
    budget_student: ["{menu} 새로 나왔다면서요? 용돈 모아서 먹으러 왔어요", "{menu} 메뉴판에서 보고 궁금했어요"],
    pro_gamer: ["{menu} 한 판 끝나고 먹으면 딱이겠네요", "{menu}, 손 안 더럽히고 먹을 수 있죠?"],
    party_snacker: ["{menu} 신메뉴 맞죠? 일단 하나 주세요!", "{menu} 냄새가 입구까지 나요"],
  },
  upgrade: {
    budget_student: ["{menu} 맛이 전보다 좋아졌어요. 뭐 바꾸셨어요?"],
    pro_gamer: ["{menu} 레벨 올리셨죠? 맛이 다르던데요"],
    party_snacker: ["{menu} 업그레이드됐다는 소문 듣고 왔어요"],
  },
  rank: {
    budget_student: ["여기 {rank} 됐다면서요? 학교에서 다 그 얘기예요", "{rank}! 제가 처음부터 다닌 거 아시죠?"],
    pro_gamer: ["{rank} 축하드려요. 단골로서 뿌듯하네요"],
    party_snacker: ["{rank} 기념 파티 안 해요? 저 과자 사 올게요"],
  },
  rename: {
    budget_student: ["간판 바뀌었네요! {shop}, 이름 예뻐요", "{shop}… 아직 입에 안 붙는데 금방 익숙해지겠죠?"],
    pro_gamer: ["{shop}. 새 이름 괜찮네요"],
    party_snacker: ["{shop}! 새 간판 기념으로 한 시간 더 할게요"],
  },
  anniv: {
    budget_student: ["오늘 무슨 날이에요? 가게가 반짝반짝해요", "기념일 축하드려요! 작은 거지만 마음은 커요"],
    pro_gamer: ["기념일이네요. 오늘은 오래 있다 갈게요"],
    party_snacker: ["기념일엔 역시 파티죠! 축하해요 사장님"],
  },
  friend: {
    budget_student: ["{other}도 와 있네요? 이따 같이 {game} 하기로 했어요", "{other|이랑/랑} 여기서 자주 마주쳐요. 동네 사랑방이에요"],
    pro_gamer: ["{other}한테 오늘 설욕전 하러 왔어요", "{other} 실력 많이 늘었더라고요"],
    party_snacker: ["{other} 왔다! 오늘 간식은 제가 쏠게요", "{other|이랑/랑} 같이 오니까 더 재밌네요"],
  },
  rainy_day: {
    budget_student: ["비 와서 우산 들고 뛰어왔어요. 여기 들어오면 따뜻해요"],
    pro_gamer: ["비 오는 날은 집중이 잘돼요"],
    party_snacker: ["비 오는 날엔 국물이죠. 뭐 따뜻한 거 있어요?"],
  },
  snowy_day: {
    budget_student: ["눈 와요! 오는 길에 눈사람 봤어요"],
    pro_gamer: ["눈길 뚫고 왔어요. 오늘 랭크 꼭 올릴 거예요"],
    party_snacker: ["눈 오는 날엔 호떡 생각나요"],
  },
  hot_day: {
    budget_student: ["밖에 너무 더워요… 에어컨 바람 최고"],
    pro_gamer: ["더워서 손에 땀나요. 시원한 거 하나 주세요"],
    party_snacker: ["이런 날엔 빙수죠! 빙수!"],
  },
  sunny_day: {
    budget_student: ["날씨 좋아서 놀다가 결국 여기 왔어요 ㅎㅎ"],
    pro_gamer: ["날 좋은 날 PC방이 제일 조용해서 좋아요"],
    party_snacker: ["햇살 좋은 날 창가 자리 최고예요"],
  },
  morning: {
    budget_student: ["아침부터 와 버렸어요. 오늘 공강이에요"],
    pro_gamer: ["아침 연습은 루틴이에요"],
    party_snacker: ["아침엔 컵라면이 국룰 아니에요?"],
  },
  afternoon: {
    budget_student: ["학교 끝나자마자 왔어요!"],
    pro_gamer: ["오후 시간대가 매칭이 제일 빨라요"],
    party_snacker: ["점심 먹고 왔는데 또 배고파요"],
  },
  evening: {
    budget_student: ["저녁 먹고 딱 두 시간만 할게요"],
    pro_gamer: ["저녁엔 랭크 돌리는 사람이 많아요. 긴장되네요"],
    party_snacker: ["저녁 피크타임이라 북적북적하네요"],
  },
  late: {
    budget_student: ["밤늦게까지 열어 주셔서 감사해요"],
    pro_gamer: ["새벽 감성으로 한 판 더…"],
    party_snacker: ["야식 타임이에요. 뭐가 제일 맛있어요?"],
  },
  signature: {
    budget_student: ["여기 {menu} 맛집이라고 소문났어요"],
    pro_gamer: ["{menu}는 여기가 동네 최고예요"],
    party_snacker: ["{menu} 먹으러 오는 거예요. 게임은 덤이고요"],
  },
  game: {
    budget_student: ["요즘 {game}만 해요. 여기 자리가 제일 편해요"],
    pro_gamer: ["{game} 랭크 올리는 중이에요. 응원해 주세요"],
    party_snacker: ["{game} 같이 할 사람 구해요!"],
  },
  bondLow: {
    budget_student: ["여기 처음엔 좀 어색했는데 이제 편해요"],
    pro_gamer: ["자리 깔끔해서 또 왔어요"],
    party_snacker: ["사장님 친절하셔서 또 왔어요"],
  },
  bondMid: {
    budget_student: ["사장님, 저 오늘 시험 잘 봤어요!"],
    pro_gamer: ["사장님 덕분에 연습할 맛 나요"],
    party_snacker: ["사장님 오늘 기분 좋아 보이세요"],
  },
  bondHigh: {
    budget_student: ["{shop|은/는} 제 두 번째 집이에요"],
    pro_gamer: ["대회 나가면 {shop} 이름 꼭 말할게요"],
    party_snacker: ["{shop} 없으면 저 어디 가요?"],
  },
  spring: { _: ["벚꽃 보고 오는 길이에요"] },
  summer: { _: ["여름엔 역시 시원한 PC방이죠"] },
  autumn: { _: ["가을이라 그런지 게임이 더 잘돼요"] },
  winter: { _: ["손 녹이러 왔어요. 여기 따뜻하다"] },
};

/** 대사 칸 이름 목록 (테스트·문서용) */
export const CHATTER_SLOTS = Object.freeze(Object.keys(T));

function pool(key, persona) {
  const g = T[key];
  return g ? g[persona] || g.budget_student || g._ || [] : [];
}

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function dayPartKey(minutes) {
  const h = Math.floor((Number(minutes) || 0) / 60) % 24;
  if (h >= 9 && h < 12) return "morning";
  if (h >= 12 && h < 17) return "afternoon";
  if (h >= 17 && h < 22) return "evening";
  return "late";
}

/** 최근 가게 변화 기록 (placeFurniture·레시피 강화·이름 변경이 남긴다): state.recent = { furniture, recipe, rename } 각각 { id, day } */
export function noteRecent(state, kind, id) {
  if (!state) return;
  if (!state.recent || typeof state.recent !== "object" || Array.isArray(state.recent)) state.recent = {};
  state.recent[kind] = { id: String(id || ""), day: state.day || 1 };
}

const isRecent = (state, rec) => rec && rec.day != null && (state.day || 1) - rec.day < CHATTER_RECENT_DAYS && (state.day || 1) >= rec.day;

const RANK_NAMES = { town: "동네 가게", landmark: "지역 대표", national: "전국구" };

/**
 * 지금 이 손님이 할 수 있는 말 후보: [{ slot, w, text }]. 슬롯을 다 채우지 못하면 그 줄은 빠진다.
 */
export function chatterCandidates(state, c) {
  const persona = c?.persona || "budget_student";
  const fill = (tpl, vars) => {
    let ok = true;
    // {key} 는 값 그대로, {key|이랑/랑} 은 값 + 받침에 맞는 조사
    const text = tpl.replace(/\{(\w+)(?:\|([^}]+))?\}/g, (_, k, pair) => { const v = vars[k]; if (!v) { ok = false; return ""; } return pair ? josa(v, pair) : v; });
    return ok ? text : null;
  };
  const out = [];
  const add = (slot, w, key, vars = {}) => {
    for (const tpl of pool(key, persona)) {
      const text = fill(tpl, { shop: state.shopName, ...vars });
      if (text) out.push({ slot, w, text });
    }
  };
  const W = CHATTER_WEIGHT;
  const recent = state.recent || {};
  // 가게 변화
  if (isRecent(state, recent.furniture)) {
    const item = FURNITURE_CATALOG.find((f) => f.id === recent.furniture.id);
    if (item) add("change", W.change, "furniture", { item: item.name });
  }
  if (isRecent(state, recent.recipe)) {
    const def = RECIPES.find((r) => r.id === recent.recipe.id);
    const name = def?.name?.replace(/\s*\(.*\)$/, "");
    if (name) add("change", W.change, (state.recipes?.[def.id] || 0) > 1 ? "upgrade" : "menu", { menu: name });
  }
  if (isRecent(state, recent.rename)) add("change", W.change, "rename");
  const reached = state.meta?.shopRank?.reached || {};
  const rankNow = state.meta?.shopRank?.id;
  if (RANK_NAMES[rankNow] && isRecent(state, { day: reached[rankNow] })) add("change", W.change, "rank", { rank: RANK_NAMES[rankNow] });
  // 기념일 당일
  if (state.occasions?.anniv?.day === (state.day || 1)) add("anniv", W.anniv, "anniv");
  // 같이 와 있는 단골 (작은 이벤트: 단골끼리의 대화)
  const other = (state.customers || []).find((x) => x && x.townId && x.townId !== c?.townId && x.regular && !x.visitor && x.state !== "leaving");
  if (other) {
    const g = mainGameOf(state, other.townId) || mainGameOf(state, c?.townId);
    add("friend", W.friend, "friend", { other: other.name, game: g?.name });
  }
  // 날씨·시간대·계절
  let cal = null;
  try { cal = calendarEventsForDay(state); } catch { cal = null; }
  if (cal?.weather) add("weather", W.weather, cal.weather);
  add("time", W.time, dayPartKey(state.minutes));
  if (cal?.seasonId) add("season", W.season, cal.seasonId);
  // 간판 메뉴 (숙련 「간판 메뉴」 이상)
  let best = null;
  for (const r of RECIPES) { const m = menuMastery(state, r.id); if (m.lv >= 3 && (!best || m.qty > best.qty)) best = { name: r.name.replace(/\s*\(.*\)$/, ""), qty: m.qty }; }
  if (best) add("menu", W.menu, "signature", { menu: best.name });
  // 주 게임
  const mg = c?.townId ? mainGameOf(state, c.townId) : null;
  if (mg?.name) add("game", W.game, "game", { game: mg.name });
  // 친밀도
  const hearts = state.friendships?.[c?.townId]?.hearts || 1;
  add("bond", W.bond, hearts >= 5 ? "bondHigh" : hearts >= 3 ? "bondMid" : "bondLow");
  // 원래 캐릭터 대사
  const town = TOWN_CHARACTERS.find((t) => t.id === c?.townId);
  for (const line of town?.lines || c?.lines || []) out.push({ slot: "base", w: W.base, text: line });
  return out;
}

/**
 * 오늘 이 손님이 할 말 한 줄. salt 를 바꾸면(수다 떨기) 같은 날 다른 줄이 나온다.
 * { text, slot } — 후보가 없으면 기본 인사.
 */
export function chatterLine(state, c, { salt = 0 } = {}) {
  const cands = chatterCandidates(state, c);
  if (!cands.length) return { text: "안녕하세요!", slot: "base" };
  const total = cands.reduce((a, x) => a + x.w, 0);
  let r = (hashStr(`${state.day || 1}|${c?.townId || c?.id || ""}|${salt}`) % 10000) / 10000 * total;
  for (const x of cands) { if (r < x.w) return { text: x.text, slot: x.slot }; r -= x.w; }
  const last = cands[cands.length - 1];
  return { text: last.text, slot: last.slot };
}
