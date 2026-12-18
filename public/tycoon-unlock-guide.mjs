// 해금 안내 (노션 작업 보드 「[PC방] 해금 안내 시스템」, 사용자 제안 2026-12-10)
//
// 기능·이벤트가 열리는 순간 그 기능만 카드 한 장으로 알려 준다. 처음부터 전부 설명하지 않는다.
// - 본 안내는 state.meta.unlockSeen 에 { 키: 본 날(게임 일차) } 로 남긴다 → 저장·기기 연결 코드와 함께 옮겨 가고,
//   데이터를 초기화하면 다시 열리는 기능의 안내가 다시 뜬다.
// - 이 기능이 생기기 전부터 하던 가게(하루 이상 영업)는 처음 볼 때 지금 열려 있는 것을 모두 「본 것」으로 채운다
//   (사용자 승인 12-10: 앞으로 새로 열리는 것만 안내). 이렇게 채운 것은 값이 0이다.
// - 여러 개가 한꺼번에 열리면 아래 표 순서대로 하나씩 보여 준다. 화면(tycoon-v2.js)은 영업 준비 중에만 띄운다.
// - 업데이트 노트(버전 단위)와 달리 이건 유저 진행 단위다. 코치 카드(처음 겪는 상황 안내, meta.hints)와도 따로다.
// 순수 모듈: state 와 시각만 읽는다 (저장은 meta 아래 한 칸).

import { BALANCE } from "./tycoon-balance.mjs";
import { SHOP_RANKS } from "./tycoon-achievements.mjs";
import { isRankFloorOpen } from "./tycoon-rank-floor.mjs";
import { xmasSeasonYear } from "./tycoon-xmas.mjs";
import { coopGoalAt } from "./tycoon-coop.mjs";
import { TAX } from "./tycoon-tax.mjs";
import { FLOOR2_UNLOCK_COST } from "./tycoon-floors.mjs";
import { newYearPhase } from "./tycoon-newyear.mjs";
import { featureOpen } from "./tycoon-unlocks.mjs";
import { canOpenBranch } from "./tycoon-branches.mjs";

const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
export function rankTier(state) {
  return Math.max(0, SHOP_RANKS.findIndex((r) => r.id === state?.meta?.shopRank?.id));
}
const rankName = (tier) => SHOP_RANKS[tier]?.name || "";
const PERK_LINE = "운영 방식 특성을 하나 더 고를 수 있어요 (사장님 얼굴을 누르면 열려요).";

/**
 * 안내 목록. id 는 저장에 남으니 바꾸지 않는다. 매년 돌아오는 행사(yearly)는 「id-해」 키로 해마다 한 번.
 * open(state, now) → 열렸으면 true 또는 저장 키(문자열), 아니면 거짓. tab 은 「열어 보기」로 갈 시트(없으면 버튼 없음).
 * 문구 원칙(스펙): 짧고 담백하게, 무엇이 열렸고 어디서 쓰는지까지만. 과장·홍보 문구 금지.
 * 탭 이름은 하단 독 글자 그대로: 가게(배치·경영) · 매점 · 직원(알바·e스포츠 팀) · 꾸미기 · 게시판.
 */
export const UNLOCK_GUIDES = Object.freeze([
  {
    id: "lv-pricing", icon: "gold", tab: "stats",
    open: (s) => featureOpen(s, "pricing"),
    title: "요금제",
    line: "가게 › 경영에서 PC 요금과 해피아워를 정할 수 있어요.",
    detail: ["요금을 올리면 한 명당 수입이 늘지만, 비싸다고 느낀 손님은 만족도가 떨어져요.", "해피아워는 손님이 뜸한 시간에 걸어 두면 좋아요."],
  },
  {
    id: "lv-snackops", icon: "bowl", tab: "menu",
    open: (s) => featureOpen(s, "snackOps"),
    title: "매점 운영",
    line: "매점 탭에서 메뉴 가격, 재고 미리 사 두기, 세트 메뉴를 다룰 수 있어요.",
    detail: ["재고를 한꺼번에 사 두면 원가가 싸져요.", "요즘 잘 팔리는 메뉴(트렌드)도 매점 탭에 보여요."],
  },
  {
    id: "lv-staffmgmt", icon: "staff", tab: "staff",
    open: (s) => featureOpen(s, "staffMgmt"),
    title: "알바 교대와 교육",
    line: "가게 › 알바에서 일하는 시간대를 나누고 교육을 보낼 수 있어요.",
    detail: ["주간, 피크, 심야로 나눠 두면 바쁜 시간에 손이 모자라지 않아요.", "교육을 보내면 특성이 하나 붙어요. 대신 다음 날 하루 쉬어요."],
  },
  {
    id: "lv-floor2", icon: "build", tab: "build",
    open: (s) => featureOpen(s, "floor2"),
    title: "2층 놀이공간",
    line: `가게 › 배치에서 ${FLOOR2_UNLOCK_COST.toLocaleString("ko-KR")}G로 2층을 열 수 있어요.`,
    detail: ["2층에는 가챠샵, 인형뽑기, 오락실, 코인노래방을 들일 수 있어요.", "층 버튼으로 1층과 2층을 오가요."],
  },
  {
    id: "lv-missions", icon: "quest", tab: null,
    open: (s) => featureOpen(s, "missions"),
    title: "실버 미션",
    line: "오늘의 미션이 한 단계 어려워지고 보상이 늘어요.",
    detail: ["Lv.10이 되면 골드 미션으로 한 번 더 올라가요."],
  },
  {
    id: "lv-night", icon: "moon", tab: "stats",
    open: (s) => featureOpen(s, "night"),
    title: "심야 영업",
    line: `가게 › 경영에서 심야 영업 허가(${BALANCE.night?.license ?? 0}G)를 사면 새벽 2시까지 문을 열 수 있어요.`,
    detail: ["심야에 영업할지, 심야 정액권을 팔지는 매일 고를 수 있어요.", "자정을 넘기면 알바 심야 수당이 나가요."],
  },
  {
    id: "lv-missions-gold", icon: "quest", tab: null,
    open: (s) => featureOpen(s, "missionsGold"),
    title: "골드 미션",
    line: "오늘의 미션이 가장 어려운 단계가 되고 보상도 가장 커요.",
    detail: [],
  },
  {
    id: "rank-town", icon: "crown", tab: "build",
    open: (s) => rankTier(s) >= 1,
    title: `가게 등급 「${rankName(1)}」`,
    line: "등급 전용 가구와 인테리어가 열렸어요.",
    detail: ["「동네 아지트 우드 세트」 가구와 인더스트리얼·한옥 모던 인테리어는 가게 › 배치에 있어요.", PERK_LINE, "등급이 오를수록 손님이 늘고, 손님이 기대하는 만족도도 올라가요."],
  },
  {
    id: "rank-hotspot", icon: "crown", tab: "build",
    open: (s) => rankTier(s) >= 2,
    title: `가게 등급 「${rankName(2)}」`,
    line: "등급 전용 가구와 인테리어가 열렸어요.",
    detail: ["「명소 포토스팟 세트」 가구와 RGB 게이밍 인테리어가 가게 › 배치에 있어요.", PERK_LINE, "세금 신고를 문어 세무사에게 맡길 수 있어요 (가게 › 경영 세금)."],
  },
  {
    id: "rank-landmark", icon: "crown", tab: "build",
    open: (s) => rankTier(s) >= 3,
    title: `가게 등급 「${rankName(3)}」`,
    line: "3층과 등급 전용 가구가 열렸어요.",
    detail: ["3층에 스트리머 스튜디오를 지을 수 있어요 (층 버튼 3층).", "「지역 대표 크리에이터 세트」 가구가 가게 › 배치에 있어요.", PERK_LINE],
  },
  {
    // 2호점 (docs/second-shop-plan.md): 등급과 구역 조건을 채우면. 돈과 준비 시간은 조건이 아니다
    id: "branch", icon: "build", tab: "stats",
    open: (s) => !s.activeBranch && !["rank", "zones", "max"].includes(canOpenBranch({ ...s, dayPhase: "prep", gold: Infinity }).reason),
    title: "새 가게",
    line: "가게 등급 시트에서 새 가게를 낼 수 있어요. 동네마다 하나씩, 4곳까지예요.",
    detail: ["개업 자금은 2호점이 25,000 G, 3호점이 60,000 G, 4호점이 120,000 G예요. 골드는 모든 가게가 같이 써요.", "비워 둔 가게는 망하지 않고, 평소 벌이의 6할쯤을 알아서 벌어 둬요."],
  },
  {
    id: "esports", icon: "joystick", tab: "esports",
    open: (s) => isRankFloorOpen(s),
    title: "e스포츠 팀",
    line: "게시판 › e스포츠 팀에서 우리 가게 팀을 만들고 선수를 뽑을 수 있어요.",
    detail: ["팀은 리그 경기에 나가 상금을 벌어 와요.", "3층에 스튜디오나 아레나를 지으면 팀에 도움이 돼요."],
  },
  {
    id: "rank-national", icon: "crown", tab: "build",
    open: (s) => rankTier(s) >= 4,
    title: `가게 등급 「${rankName(4)}」`,
    line: "최고 등급이에요. e스포츠 아레나와 마지막 등급 가구가 열렸어요.",
    detail: ["3층에 e스포츠 아레나를 지을 수 있어요.", "「전국구 플래그십 아레나 세트」 가구가 가게 › 배치에 있어요.", PERK_LINE],
  },
  {
    id: "tax", icon: "stats", tab: "stats",
    open: (s) => Boolean(s?.tax?.bill) || (s?.tax?.filings || 0) > 0,
    title: "세금 신고",
    line: `시즌(7일)마다 세금 정산서가 와요. 가게 › 경영의 세금에서 ${TAX.fileDays}일 안에 신고해요.`,
    detail: ["세금은 그 시즌에 남긴 순이익에만 붙어요. 적자 시즌엔 0이에요.", "공제 칸을 고르면 세금이 줄어요. 기한을 넘기면 자동으로 신고돼요.", `가게 등급 「${rankName(TAX.octopus.minRankTier)}」부터 문어 세무사에게 맡길 수 있어요.`],
  },
  {
    // 실제 12-18 ~ 12-31 (한국 날짜)
    id: "xmas", icon: "gift", tab: null, yearly: true,
    open: (s, now) => { const y = xmasSeasonYear(now); return y ? `xmas-${y}` : null; },
    title: "크리스마스 시즌",
    line: "12월 31일까지 영업을 마칠 때마다 크리스마스 한정 옷이나 가구를 하나씩 받아요.",
    detail: ["팔지 않는 한정품이라 이 기간에만 받을 수 있어요.", "옷은 꾸미기, 가구는 가게 › 배치에 들어가요."],
  },
  {
    id: "coop", icon: "heart", tab: null, yearly: true,
    open: (s, now) => { const g = coopGoalAt(now); return g?.phase === "active" ? `coop-${g.goal.id}` : null; },
    title: "서버 공동 목표",
    line: "모든 사장님이 함께 채우는 목표예요. 정해진 한정 메뉴를 팔면 함께 쌓여요.",
    detail: ["25, 50, 75, 100%마다 작은 보상이 있고, 100%면 함께한 사장님 모두 한정 칭호를 받아요.", "기여가 적어도 보상은 똑같이 받아요. 못 채워도 벌칙은 없어요.", "진행도는 화면 위 행사 알림에서 볼 수 있어요."],
  },
  {
    // 실제 12-31 저녁(NEWYEAR.eveFromHour 시)부터
    id: "bell", icon: "moon", tab: null, yearly: true,
    open: (s, now) => { const p = newYearPhase(now); return p.eve && p.year ? `bell-${p.year}` : null; },
    title: "제야의 종",
    line: "오늘 밤 게임 시계가 자정을 넘기면 매장에서 제야의 종이 울려요.",
    detail: ["해마다 처음 울릴 때 인기도를 받아요.", "새해 첫 주에는 떡국을 팔 수 있어요."],
  },
]);

const BY_ID = new Map(UNLOCK_GUIDES.map((g) => [g.id, g]));

/** 안내 하나가 지금 열려 있으면 저장 키, 아니면 null */
function openKey(g, state, now) {
  try {
    const r = g.open(state, now);
    if (!r) return null;
    return typeof r === "string" ? r : g.id;
  } catch { return null; }
}

/** 저장 키 → 안내 정의 (해마다 도는 행사는 「id-해」) */
export function guideFor(key) {
  if (BY_ID.has(key)) return BY_ID.get(key);
  for (const g of UNLOCK_GUIDES) if (g.yearly && key.startsWith(`${g.id}-`)) return g;
  return null;
}

/**
 * 본 안내 기록을 준비한다. 처음이면: 하루 이상 영업한 기존 가게는 지금 열린 것을 모두 본 것(값 0)으로, 새 가게는 빈 기록.
 */
export function ensureUnlockSeen(state, now = Date.now()) {
  const meta = state?.meta;
  if (!meta) return null;
  if (isObj(meta.unlockSeen)) return meta.unlockSeen;
  const seen = {};
  const veteran = (meta.stats?.days || 0) > 0 || (state.day || 1) > 1;
  if (veteran) for (const g of UNLOCK_GUIDES) { const k = openKey(g, state, now); if (k) seen[k] = 0; }
  meta.unlockSeen = seen;
  return seen;
}

/**
 * 아직 안 본, 지금 열려 있는 안내 (표 순서) — [{ key, guide }]. 시나리오(따로 하는 가게)에서는 안내하지 않는다.
 * 기능 안내는 하루 한 장(12-14 개선 계획 ①): 오늘 이미 하나 봤으면 내일로 미룬다. 기능은 이미 열려 있어 손해는 없다.
 * 실제 달력에 맞춘 행사(yearly)는 그날 지나가면 의미가 없어서 이 제한을 받지 않는다. perDay: 0 이면 제한 없음.
 */
export function pendingUnlockGuides(state, now = Date.now(), { perDay = 1 } = {}) {
  if (!state?.meta || state.scenario) return [];
  const seen = ensureUnlockSeen(state, now) || {};
  const today = Math.max(1, (state.day || 1) | 0);
  let room = perDay > 0
    ? Math.max(0, perDay - Object.entries(seen).filter(([k, d]) => d === today && !guideFor(k)?.yearly).length)
    : Infinity;
  const out = [];
  for (const g of UNLOCK_GUIDES) {
    const k = openKey(g, state, now);
    if (!k || k in seen) continue;
    if (!g.yearly) { if (room <= 0) continue; room -= 1; }
    out.push({ key: k, guide: g });
  }
  return out;
}

/** 본 것으로 남긴다 (확인·건너뛰기 모두). 값은 본 날(게임 일차) */
export function markUnlockSeen(state, keys, day = state?.day || 1) {
  const seen = ensureUnlockSeen(state);
  if (!seen) return;
  for (const k of [].concat(keys)) if (typeof k === "string" && k && !(k in seen)) seen[k] = Math.max(1, day | 0);
}

/** 「해금 안내 모아보기」: 지금까지 받은 안내 (기존 가게라 자동으로 채운 것도 포함), 표 순서 */
export function seenUnlockGuides(state) {
  const seen = state?.meta?.unlockSeen;
  if (!isObj(seen)) return [];
  return Object.keys(seen)
    .map((key) => ({ key, guide: guideFor(key), day: seen[key] }))
    .filter((x) => x.guide)
    .sort((a, b) => UNLOCK_GUIDES.indexOf(a.guide) - UNLOCK_GUIDES.indexOf(b.guide) || a.key.localeCompare(b.key));
}

/** 저장에서 읽은 값 정리: 40자 이하 키 → 0 이상 정수만, 최대 200개. 망가졌으면 없음(다음에 다시 준비) */
export function normalizeUnlockSeen(raw) {
  if (!isObj(raw)) return undefined;
  const out = {};
  for (const [k, v] of Object.entries(raw).slice(0, 200)) {
    if (k.length > 40) continue;
    const n = Math.floor(Number(v));
    out[k] = Number.isFinite(n) && n > 0 ? n : 0;
  }
  return out;
}
