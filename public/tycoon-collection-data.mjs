// 축 14-5 도감 완성 보상 — 데이터만 (엔진·업적 모듈을 import 하지 않는 잎 모듈).
// 엔진(가구 카탈로그)과 업적(칭호 목록)이 최상위에서 이 값을 펼쳐 쓰므로 순환 import 가 생기지 않게 따로 둔다.
// 판정·진행률은 tycoon-collection.mjs.
import { OCCASIONS } from "./tycoon-occasions.mjs";

/** 단계: 절반이면 칭호, 다 모으면 전설 칭호 + 완성 기념 액자. 보상은 칭호·장식뿐 (골드·특성 없음 → 경제 수치 불변) */
export const DEX_STAGES = Object.freeze([50, 100]);

export const DEX_BOOKS = Object.freeze([
  {
    id: "regular", name: "단골 도감", unit: "명", icon: "heart",
    titles: { 50: { id: "동네 반장", tier: "rare", desc: "동네 주민 절반과 단골이 된 사장님" },
      100: { id: "골목 터줏대감", tier: "legendary", desc: "동네 주민 모두와 단골이 된 사장님" } },
    frame: { id: "dex_regular", name: "완성 기념 액자 · 단골 도감", desc: "동네 주민 모두와 찍은 단체 사진을 넣은 액자" },
  },
  {
    id: "menu", name: "메뉴 도감", unit: "종", icon: "bowl",
    titles: { 50: { id: "맛 탐험가", tier: "rare", desc: "메뉴 절반을 한 번 이상 판 사장님" },
      100: { id: "메뉴 백과사전", tier: "legendary", desc: "한정·숨은 레시피까지 모든 메뉴를 판 사장님" } },
    frame: { id: "dex_menu", name: "완성 기념 액자 · 메뉴 도감", desc: "모든 메뉴의 첫 주문서를 모아 붙인 액자" },
  },
  {
    id: "title", name: "칭호 도감", unit: "개", icon: "achv",
    titles: { 50: { id: "칭호 수집가", tier: "rare", desc: "칭호 절반을 모은 사장님" },
      100: { id: "칭호 박물관장", tier: "legendary", desc: "모을 수 있는 칭호를 모두 모은 사장님" } },
    frame: { id: "dex_title", name: "완성 기념 액자 · 칭호 도감", desc: "그동안 받은 칭호 배지를 빼곡히 꽂은 액자" },
  },
]);

/** 도감 보상 칭호 전체 (칭호 도감의 분모에서는 뺀다: 칭호 도감을 채워야 받는 칭호가 다시 분모에 들어가지 않게) */
export const DEX_TITLES = Object.freeze(DEX_BOOKS.flatMap((b) => DEX_STAGES.map((p) => ({ ...b.titles[p], book: b.id, pct: p }))));

/**
 * 칭호 도감 분모에서 빼는 칭호: 지금 시작한 사장님이 다시 얻을 길이 없는 것.
 * 베타 참여 증표(얼리 테스터·개업 공신)와 시즌 순위 상위권(시즌 입상자·챔피언: 다른 사장님과의 경쟁이라 모두가 채울 수 없음).
 * 갖고 있으면 도감에 「특별 칭호」로만 따로 보인다.
 */
export const DEX_TITLE_EXCLUDE = Object.freeze(["얼리 테스터", "개업 공신", "골목 단골손님", "시즌 입상자", "시즌 챔피언", "산타의 일손"]);

/** 가구 카탈로그에 들어갈 완성 기념 액자 (무료 · 100% 완성 때 해금 · 1개만). 꾸미기 점수는 기념일 액자와 같다 */
export const DEX_FURNITURE = DEX_BOOKS.map((b) => ({
  id: b.frame.id, name: b.frame.name, category: "prop", cost: 0, decor: OCCASIONS.frameDecor, w: 1, h: 1,
  reward: true, limit: 1, dex: b.id, stats: [`데코 +${OCCASIONS.frameDecor}`, "도감 완성"], desc: b.frame.desc,
}));
