// 테스트 서버 전용 검수 시드 (12-13 뮤즈 요청: 「지역 대표 해금 상태로 바로 e스포츠 화면 보기」)
// - 운영 서버에서는 절대 동작하지 않는다: 호스트가 neon-pcbang-staging.* · localhost · 127.0.0.1 일 때만.
// - 등급·e스포츠 조건 수치는 바꾸지 않는다. 진짜 승급 조건(누적 매출·평점·단골·운영 구역·경쟁점 승리)을
//   채운 뒤 평소 판정(evaluateShopRank)으로 올라가게 해서, 보상·안내도 실제와 같은 길로 나온다.
import { evaluateShopRank, shopRankDef } from "./tycoon-achievements.mjs";
import { ZONES, TOWN_CHARACTERS } from "./tycoon-engine.mjs";
import { INCOME_KEYS, EXPENSE_KEYS } from "./tycoon-economy.mjs";
import { ESPORTS } from "./tycoon-esports.mjs";
import { ensureAwards, judgeAwards } from "./tycoon-awards.mjs";

export function isSeedHost(hostname) {
  const h = String(hostname || "");
  return h.startsWith("neon-pcbang-staging.") || h === "localhost" || h === "127.0.0.1";
}

/** URL 의 ?seed=landmark 를 읽는다 (없으면 null) */
export function seedFromSearch(search) {
  const m = /[?&]seed=([a-z]+)\b/.exec(String(search || ""));
  return m ? m[1] : null;
}

const SEEDS = {
  landmark: { earned: 50000, sat: 75, regulars: 3, zones: 5, rivals: 1, gold: ESPORTS.foundCost * 2 },
  awards: {},
};

/** ?seed=awards (12-14 시상식 검수): 한 해치 기록을 채우고 바로 시상해서, 다음 화면에 시상식 카드가 뜨게 한다 */
function seedAwards(state) {
  const a = ensureAwards(state);
  if (a.pending || a.history.length) return { ok: true, already: true }; // 다시 불러도 트로피를 또 주지 않는다
  Object.assign(a.cur, { days: 27, satSum: 77 * 27, satDays: 27, shareSum: 0.7 * 27, shareDays: 27, guests: 600, lost: 30 });
  const result = judgeAwards(state);
  return { ok: Boolean(result), medals: result?.medals };
}

/** 지역 대표 조건을 채우고 평소 판정으로 승급시킨다. 이미 그 위면 아무것도 안 한다. */
export function applyStagingSeed(state, id = "landmark") {
  const seed = SEEDS[id];
  if (!state || !seed) return { ok: false, reason: "unknown" };
  if (id === "awards") return seedAwards(state);
  const goalTier = shopRankDef(id).tier;
  if (shopRankDef(state.meta?.shopRank?.id).tier >= goalTier) return { ok: true, already: true };
  state.meta ||= {};
  state.meta.stats ||= {};
  const st = state.meta.stats;
  st.earned = Math.max(st.earned || 0, seed.earned);
  st.rivalsBeaten = Math.max(st.rivalsBeaten || 0, seed.rivals);
  // 평점 = 최근 7일 평균 만족도: 기록이 없으면 하루치를 만들고, 최근 7일 값은 목표 아래면 올린다
  state.econ ||= {};
  if (!Array.isArray(state.econ.history)) state.econ.history = [];
  const hist = state.econ.history;
  if (!hist.length) {
    hist.push({ d: Math.max(1, (state.day || 1) - 1), i: INCOME_KEYS.map(() => 0), e: EXPENSE_KEYS.map(() => 0), net: 0, sat: seed.sat, g: 0, l: 0 });
  }
  for (const h of hist.slice(-7)) if (!(h.sat >= seed.sat)) h.sat = seed.sat;
  // 단골: 동네 주민 친밀도 3
  state.friendships ||= {};
  let regs = 0;
  for (const t of TOWN_CHARACTERS) {
    if (regs >= seed.regulars) break;
    const f = state.friendships[t.id] ||= { hearts: 1, talkedDay: 0, giftedDay: 0 };
    f.hearts = Math.max(f.hearts || 0, 3);
    regs += 1;
  }
  // 운영 구역: 1층 구역을 앞에서부터 연다
  const zones = new Set(state.unlockedZones || ["starter"]);
  for (const z of ZONES) {
    if (zones.size >= seed.zones) break;
    zones.add(z.id);
  }
  state.unlockedZones = ZONES.map((z) => z.id).filter((zid) => zones.has(zid));
  state.gold = Math.max(state.gold || 0, seed.gold);
  const promoted = evaluateShopRank(state);
  const now = shopRankDef(state.meta?.shopRank?.id);
  return { ok: now.tier >= goalTier, promoted: promoted.map((r) => r.id), rank: now.id };
}

export const STAGING_SEED_IDS = Object.freeze(Object.keys(SEEDS));
