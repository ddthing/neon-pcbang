// 타이쿤 v4 — 맞은편 경쟁 PC방. 개업 며칠 뒤 길 건너에 들어와 손님을 나눠 가진다.
// 점유율 = 내 매력 / (내 매력 + 경쟁점 매력). 매력 = 평점 × 가격 × PC 사양.
// 며칠 연속 우위를 지키면 경쟁점이 폐업하고, 얼마 뒤 더 센 체인점이 들어온다.
import { ZONES, computeReputation, activeZoneSeats } from "./tycoon-engine.mjs";
import { ensureMeta } from "./tycoon-achievements.mjs";
import { rankRivalMult } from "./tycoon-scaling.mjs";

export const RIVAL = {
  announceAfterDays: 7,   // 개업 n일 뒤 입점 예고
  buildDays: 2,           // 예고 후 오픈까지
  moveEvery: [4, 6],      // 다음 수까지 일수 (최소, 최대)
  priceElasticity: 0.9,
  parShare: 0.6,          // 점유율이 이 이상이면 손님을 뺏기지 않는다
  shareFloor: 0.55, shareFloorRelaxed: 0.8,
  // 우위는 점유율에 비례해 쌓인다: (점유율 − loseShare) ÷ (winShare − loseShare) 를 [−1, 1] 로 자른 값이 하루치.
  // 60% 이상 = 하루 +1, 56% = +0.5, 52% = 0, 48% = −0.5. 근소한 우세도 천천히 승리로 이어진다.
  // (scripts/sim-balance.mjs long: 완벽 플레이는 1호점 ~7일, 절반 플레이는 ~15일 · 2호점부터는 투자 없이 못 이긴다)
  winShare: 0.6, loseShare: 0.52, winDays: 6,
  counterShare: 0.62,     // 이 점유율 이상으로 밀리면 경쟁점이 다음 수를 앞당긴다 (일방적 압승 방지)
  monopolyMult: 1.1,      // 경쟁점이 없을 때(폐업시킨 뒤) 유입 보너스
  nextRivalAfterDays: 10,
  // 맞불 할인: 내 요금 −15% 로 상대 인하를 상쇄 · 쿠폰: 1회 비용으로 일부 방어 + 만족도 · 버티기: 손님을 내주고 단가 유지
  priceWar: { price: 0.7, days: 3, matchFee: 0.85, matchPrice: 0.7, couponCost: 150, couponBoost: 1.15, couponSat: 4 },
  openingPromo: { price: 0.75, days: 3 },
  eventPromo: { boost: 1.25, days: 2 },
  reward: { hearts: 40, gold: 300 },
  // 홍보 캠페인: 골드로 내 매력을 며칠 올린다. 후반에 쌓이는 골드의 쓸 곳 + 3호점 이후 벽 해소
  // (80일 장기 시뮬: 캠페인 없이는 PC 전부 Lv.3·잔고 9만 G 매장도 3호점을 33일간 못 이겼다)
  campaign: { baseCost: 600, perLevel: 600, boost: 1.22, days: 3, cooldown: 2 },
  // 유행 게임 대회: 이틀간 손님이 쏠린다. 같은 날 내가 요금제 탭에서 대회 이벤트를 열면 맞불로 상쇄된다
  tourney: { boost: 1.3, days: 2 },
  // 경쟁점 사고(정전·악평 등): 이틀간 매력 −30%. 몰아붙일 기회
  mishap: { chance: 0.07, mult: 0.7, days: 2 },
  // 내 약점 노리기: 내 평균 요금이 이보다 비싸면 가격 전쟁을, 내 PC 등급이 같거나 높으면 PC 교체를 더 자주 고른다
  weakness: { priceAbove: 1.05, priceWeight: 1.6, tierWeight: 1.5 },
  repGrowsWhenBehindOnly: true, // 12-07 후반 검토: 이기고 있는 경쟁점은 평판이 더 오르지 않는다
  // 가게가 여럿이면 다른 가게에서 이긴 경쟁점도 다음 경쟁점 세기에 센다 (12-18, docs/second-shop-plan.md 15절).
  // 가게를 매일 옮겨 다니며 약한 경쟁점만 상대하는 쪽이 한 가게에 머무는 쪽보다 크게 앞서지 않게. 가게 하나면 그대로
  levelFromOtherShops: 0, // 꺼 둠 (사용자 결정 12-18). 1이면 다른 가게 승리를 모두 셈
};

/** 지금 가지고 있는 다른 가게(비워 둔 가게)들이 이긴 경쟁점 수. 닫은 가게, 새 매장 전 기록은 세지 않는다 */
function otherShopsDefeated(state) {
  const list = Array.isArray(state?.branches) ? state.branches : [];
  return list.reduce((a, b) => a + Math.max(0, Number(b?.shop?.rival?.defeated) || 0), 0);
}

/**
 * 경쟁점 성격. 입점 예고 때 정해지고(직전 경쟁점과 다른 성격), 고르는 수의 비중과 시작 조건이 다르다.
 * moves: 다음 수를 고르는 기본 비중 (pricewar 가격 전쟁 · upgrade PC 교체 · event 경품 · tourney 유행 게임 대회)
 */
export const RIVAL_STYLES = {
  budget: {
    name: "저가형", desc: "요금을 깎아 손님을 끌어요. 가격 전쟁이 잦아요",
    price: -0.05, rep: -0.1, tier: 0,
    moves: { pricewar: 0.6, upgrade: 0.15, event: 0.15, tourney: 0.1 },
  },
  tech: {
    name: "고사양형", desc: "PC 사양으로 승부해요. 요금은 조금 비싸요",
    price: 0.05, rep: 0, tier: 1,
    moves: { pricewar: 0.15, upgrade: 0.55, event: 0.15, tourney: 0.15 },
  },
  showman: {
    name: "이벤트형", desc: "경품·대회로 손님을 몰아가요",
    price: 0, rep: 0.1, tier: 0,
    moves: { pricewar: 0.2, upgrade: 0.15, event: 0.35, tourney: 0.3 },
  },
};
const STYLE_ORDER = ["budget", "tech", "showman"];
const MISHAPS = ["정전으로 반나절 문을 닫았어요", "위생 악평 리뷰가 퍼졌어요", "에어컨이 고장 나 손님이 빠져나갔어요", "와이파이 장애로 게임이 끊겨요"];

/** 내 매장 평균 요금 배율·PC 등급 (좌석 가중) */
function myShopProfile(state) {
  let seats = 0, priceSum = 0, tierSum = 0;
  for (const z of ZONES.filter((zz) => (state.unlockedZones || ["starter"]).includes(zz.id))) {
    const n = activeZoneSeats(state, z).length;
    seats += n;
    priceSum += (state.pricing?.mult?.[z.id] || 1) * n;
    tierSum += (state.zonePcTier?.[z.id] || 1) * n;
  }
  return { price: seats ? priceSum / seats : 1, tier: seats ? tierSum / seats : 1 };
}

/**
 * 경쟁점이 다음에 둘 수의 비중. 성격 기본값에 내 약점을 얹는다.
 * PC가 이미 최고(3)면 교체는 없다.
 */
export function rivalMoveWeights(state) {
  const r = state.rival || {};
  const style = RIVAL_STYLES[r.style] || RIVAL_STYLES.budget;
  const w = { ...style.moves };
  const me = myShopProfile(state);
  if (me.price > RIVAL.weakness.priceAbove) w.pricewar *= RIVAL.weakness.priceWeight;
  if ((r.tier || 1) >= 3) w.upgrade = 0;
  else if (me.tier >= (r.tier || 1)) w.upgrade *= RIVAL.weakness.tierWeight;
  const total = Object.values(w).reduce((a, b) => a + b, 0) || 1;
  for (const k of Object.keys(w)) w[k] /= total;
  return w;
}

function pickMove(weights, roll) {
  let acc = 0;
  for (const k of ["pricewar", "upgrade", "event", "tourney"]) {
    acc += weights[k] || 0;
    if (roll < acc) return k;
  }
  return "event";
}

const myTournamentToday = (state) => state.pricing?.promo?.kind === "tournament" && state.pricing.promo.day === state.day;

/** 이번 경쟁점 상대로 홍보 캠페인 비용 (경쟁점 레벨이 높을수록 비싸다) */
export const campaignCost = (state) => RIVAL.campaign.baseCost + RIVAL.campaign.perLevel * Math.max(1, state.rival?.level || 1);

/** 캠페인을 지금 걸 수 있는지: 영업 중인 경쟁점이 있고, 진행 중·재정비 중이 아니고, 골드가 있어야 한다 */
export function canStartCampaign(state) {
  const r = state.rival;
  if (!r || r.disabled || r.status !== "open") return { ok: false, reason: "none" };
  const c = r.campaign;
  if (c && c.until >= state.day) return { ok: false, reason: "active" };
  if (c && c.until + RIVAL.campaign.cooldown >= state.day) return { ok: false, reason: "cooldown", readyDay: c.until + RIVAL.campaign.cooldown + 1 };
  if (state.gold < campaignCost(state)) return { ok: false, reason: "gold" };
  return { ok: true };
}

export function startCampaign(state) {
  const can = canStartCampaign(state);
  if (!can.ok) return can;
  const cost = campaignCost(state);
  state.gold -= cost;
  if (state.ledger) { state.ledger.exp.event = (state.ledger.exp.event || 0) + cost; state.ledger.paidLive = (state.ledger.paidLive || 0) + cost; }
  state.rival.campaign = { until: state.day + RIVAL.campaign.days - 1, cost };
  return { ok: true, cost, until: state.rival.campaign.until };
}

const campaignActive = (state) => Boolean(state.rival?.campaign && state.rival.campaign.until >= state.day);

const NAMES = ["번개 PC존", "제로핑 PC방", "풀옵 게임라운지", "스타 24시 PC"];

export function freshRival(day = 1) {
  return {
    status: "none",     // none | announced | open | closed
    name: "", level: 0, tier: 1, price: 1, rep: 2.8,
    announceDay: day + RIVAL.announceAfterDays, openDay: 0,
    promo: null,        // { kind: "opening" | "pricewar" | "event", until }
    match: null,        // 내 대응: { kind: "price" | "coupon", until }
    nextMoveDay: 0, pressure: 0, defeated: 0, lastShare: null,
    style: "", lastStyle: "",
    disabled: false,
  };
}

export function ensureRival(state) {
  state.rival = { ...freshRival(state.day || 1), ...(state.rival || {}) };
  const r = state.rival;
  // 성격이 생기기 전 저장: 이미 들어온 경쟁점은 레벨 순서대로 성격을 붙인다
  if (!RIVAL_STYLES[r.style] && (r.status === "announced" || r.status === "open")) {
    r.style = STYLE_ORDER[Math.max(0, (r.level || 1) - 1) % STYLE_ORDER.length];
    r.lastStyle = r.style;
  }
  return r;
}

const active = (x, day) => Boolean(x && x.until >= day);

/** 하루치 우위 증감 (−1..+1). 점유율에 비례 */
export function dailyPressure(share) {
  const v = (share - RIVAL.loseShare) / (RIVAL.winShare - RIVAL.loseShare);
  return Math.max(-1, Math.min(1, v));
}

export const rivalMatch = (state, kind) => {
  const m = state.rival?.match;
  return active(m, state.day) && m.kind === kind;
};

/** 내 매장의 매력 (평점 × 평균 요금 × 평균 PC 등급 × 대응 보너스) */
export function myAttraction(state) {
  const unlocked = ZONES.filter((z) => (state.unlockedZones || ["starter"]).includes(z.id));
  let seats = 0, priceSum = 0, tierSum = 0;
  for (const z of unlocked) {
    const n = activeZoneSeats(state, z).length;
    seats += n;
    priceSum += (state.pricing?.mult?.[z.id] || 1) * n;
    tierSum += (state.zonePcTier?.[z.id] || 1) * n;
  }
  let price = seats ? priceSum / seats : 1;
  if (rivalMatch(state, "price")) price *= RIVAL.priceWar.matchPrice;
  const tier = seats ? tierSum / seats : 1;
  let a = (computeReputation(state) / 3) * Math.pow(1 / price, RIVAL.priceElasticity) * (0.85 + 0.15 * tier);
  if (rivalMatch(state, "coupon")) a *= RIVAL.priceWar.couponBoost;
  if (campaignActive(state)) a *= RIVAL.campaign.boost;
  return a;
}

export function rivalAttraction(state) {
  const r = state.rival;
  if (!r || r.status !== "open") return 0;
  let price = r.price;
  let boost = 1;
  if (active(r.promo, state.day)) {
    if (r.promo.kind === "pricewar") price = RIVAL.priceWar.price;
    else if (r.promo.kind === "opening") price = RIVAL.openingPromo.price;
    else if (r.promo.kind === "event") boost = RIVAL.eventPromo.boost;
    else if (r.promo.kind === "tourney") boost = myTournamentToday(state) ? 1 : RIVAL.tourney.boost;
    else if (r.promo.kind === "mishap") boost = RIVAL.mishap.mult;
  }
  // 장기 스케일링: 내 가게 등급이 오를수록 경쟁점도 본격적으로 덤빈다
  return (r.rep / 3) * Math.pow(1 / price, RIVAL.priceElasticity) * (0.85 + 0.15 * r.tier) * boost * rankRivalMult(state);
}

/** 골목 점유율 0..1 (경쟁점이 없으면 1) */
export function marketShare(state) {
  const rv = rivalAttraction(state);
  if (!rv) return 1;
  const me = myAttraction(state);
  return me / (me + rv);
}

/** 손님 유입 배율. 경쟁점은 손님을 뺏기만 한다: 점유율 parShare 이상 = 1.0, 그 아래로 비례 감소. 폐업시키면 독점 보너스 */
export function rivalSpawnMult(state) {
  const r = state.rival;
  if (!r || r.disabled) return 1;
  if (r.status !== "open") return r.defeated > 0 && r.status === "closed" ? RIVAL.monopolyMult : 1;
  const floor = state.relaxed ? RIVAL.shareFloorRelaxed : RIVAL.shareFloor;
  return Math.max(floor, Math.min(1, marketShare(state) / RIVAL.parShare));
}

function news(state, id, extra = {}) {
  state.event = { id, day: state.day, status: "scheduled", at: 9 * 60, choice: null, seen: false, rivalName: state.rival.name, ...extra };
  return state.event;
}

const promoText = (r, day) => {
  if (!active(r.promo, day)) return "";
  const left = r.promo.until - day + 1;
  if (r.promo.kind === "pricewar") return `가격 인하 전쟁 중 (요금 ×${RIVAL.priceWar.price}, ${left}일 남음)`;
  if (r.promo.kind === "opening") return `개업 할인 중 (요금 ×${RIVAL.openingPromo.price}, ${left}일 남음)`;
  if (r.promo.kind === "tourney") return `유행 게임 대회 중이에요 (${left}일 남음). 같은 날 우리도 대회 이벤트를 열면 맞불을 놓을 수 있어요`;
  if (r.promo.kind === "mishap") return `${r.promo.note || "사고"} (${left}일 남음). 지금이 치고 나갈 기회예요`;
  return `이벤트 진행 중 (${left}일 남음)`;
};

/** UI 표시용 요약 */
export function rivalInfo(state) {
  const r = state.rival;
  if (!r || r.disabled) return null;
  const share = r.status === "open" ? marketShare(state) : 1;
  return {
    status: r.status, name: r.name, level: r.level, tier: r.tier, price: r.price,
    style: r.style || "", styleName: RIVAL_STYLES[r.style]?.name || "", styleDesc: RIVAL_STYLES[r.style]?.desc || "",
    share, spawnMult: rivalSpawnMult(state), promo: promoText(r, state.day),
    dailyPressure: r.status === "open" ? dailyPressure(share) : 0,
    pressure: r.pressure, winDays: RIVAL.winDays, defeated: r.defeated,
    daysToOpen: r.status === "announced" ? Math.max(0, r.openDay - state.day) : null,
    match: active(r.match, state.day) ? r.match.kind : null,
    campaign: campaignActive(state) ? { until: r.campaign.until } : null,
    campaignCost: campaignCost(state),
    canCampaign: canStartCampaign(state),
  };
}

/**
 * 하루가 넘어간 직후(state.day 가 새 날) 호출. 경쟁점의 상태 변화와 수를 처리하고,
 * 알릴 일이 있으면 state.event 를 경쟁점 소식으로 바꾼다.
 */
export function rivalOvernight(state, rand = Math.random, { share: closedShare = null } = {}) {
  const r = ensureRival(state);
  if (r.disabled) return null;
  const day = state.day;

  if (r.status === "none" || r.status === "closed") {
    if (day >= r.announceDay) {
      r.status = "announced";
      r.level = r.defeated + 1 + Math.floor(otherShopsDefeated(state) * RIVAL.levelFromOtherShops);
      r.name = NAMES[(r.level - 1) % NAMES.length];
      // 성격: 직전 경쟁점과 겹치지 않게 고른다
      let si = Math.floor(rand() * STYLE_ORDER.length) % STYLE_ORDER.length;
      if (STYLE_ORDER[si] === r.lastStyle) si = (si + 1) % STYLE_ORDER.length;
      r.style = STYLE_ORDER[si];
      r.lastStyle = r.style;
      const st = RIVAL_STYLES[r.style];
      r.tier = Math.min(3, r.level + st.tier);
      r.rep = 2.6 + 0.35 * r.level + st.rep;
      r.price = Math.max(0.75, 1 - 0.05 * r.level + st.price);
      r.openDay = day + RIVAL.buildDays;
      r.pressure = 0;
      r.promo = null;
      return news(state, "rival_news", { kind: "announce", style: r.style });
    }
    return null;
  }

  if (r.status === "announced") {
    if (day >= r.openDay) {
      r.status = "open";
      r.promo = { kind: "opening", until: day + RIVAL.openingPromo.days - 1 };
      r.nextMoveDay = day + RIVAL.openingPromo.days + 1 + Math.floor(rand() * 2);
      return news(state, "rival_news", { kind: "open" });
    }
    return null;
  }

  // open: 어제 점유율로 우위 판정. completeDay 가 날짜를 넘기기 전에 잰 값을 넘겨준다
  // (여기서 재면 어제 끝난 캠페인·맞불 대회가 이미 빠져 있다). 직접 부르면 지금 값을 쓴다
  const share = Number.isFinite(closedShare) ? closedShare : marketShare(state);
  r.lastShare = share;
  r.pressure = Math.max(0, Math.round((r.pressure + dailyPressure(share)) * 100) / 100);
  // 크게 밀리는 경쟁점은 가만히 있지 않는다: 다음 수(가격 전쟁·PC 교체·이벤트)를 내일로 당긴다
  if (share >= RIVAL.counterShare && r.nextMoveDay > day + 1) r.nextMoveDay = day + 1;
  if (!active(r.promo, day)) r.promo = null;
  if (!active(r.match, day)) r.match = null;
  // 경쟁점 평판은 밀릴 때만 올라간다 (이기고 있는 경쟁점은 안주). 예전엔 매일 올라가서 보통 플레이로는 2호점을 못 이겼다
  if (!RIVAL.repGrowsWhenBehindOnly || share >= RIVAL.parShare) r.rep = Math.min(3.2 + 0.3 * r.level, r.rep + 0.02);

  if (r.pressure >= RIVAL.winDays) {
    r.status = "closed";
    r.defeated += 1;
    r.promo = null;
    r.match = null;
    r.announceDay = day + RIVAL.nextRivalAfterDays;
    const meta = ensureMeta(state);
    meta.stats.rivalsBeaten = (meta.stats.rivalsBeaten || 0) + 1;
    state.hearts += RIVAL.reward.hearts;
    state.gold += RIVAL.reward.gold;
    state.totalEarned += RIVAL.reward.gold;
    meta.stats.earned += RIVAL.reward.gold;
    if (state.ledger) state.ledger.inc.other += RIVAL.reward.gold;
    if (r.defeated === 1) meta.perks.points += 1;
    return news(state, "rival_news", { kind: "closed", firstWin: r.defeated === 1 });
  }

  if (day >= r.nextMoveDay) {
    const [a, b] = RIVAL.moveEvery;
    r.nextMoveDay = day + a + Math.floor(rand() * (b - a + 1));
    const move = pickMove(rivalMoveWeights(state), rand());
    if (move === "pricewar") {
      r.promo = { kind: "pricewar", until: day + RIVAL.priceWar.days - 1 };
      return news(state, "rival_pricewar", {});
    }
    if (move === "upgrade" && r.tier < 3) {
      r.tier += 1;
      r.rep += 0.15;
      return news(state, "rival_news", { kind: "upgrade", tier: r.tier });
    }
    if (move === "tourney") {
      r.promo = { kind: "tourney", until: day + RIVAL.tourney.days - 1 };
      return news(state, "rival_news", { kind: "tourney" });
    }
    r.promo = { kind: "event", until: day + RIVAL.eventPromo.days - 1 };
    return news(state, "rival_news", { kind: "event" });
  }
  // 아무 수도 두지 않은 날, 가끔 경쟁점에 사고가 난다 (역전 기회)
  if (!r.promo && rand() < RIVAL.mishap.chance) {
    const note = MISHAPS[Math.floor(rand() * MISHAPS.length) % MISHAPS.length];
    r.promo = { kind: "mishap", until: day + RIVAL.mishap.days - 1, note };
    return news(state, "rival_news", { kind: "mishap", note });
  }
  return null;
}

/** 가격 전쟁 대응. 반환 result 는 이벤트 결과 키 */
/**
 * 시나리오 「길 건너 맞불」: 개업 날 바로 경쟁점이 문을 연다. 입점 예고와 개업을 평소 순서대로 한 번에 거친다
 * (성격·평판·가격·개업 할인이 평소 첫 경쟁점과 같게). 화면에는 개업 소식이 오늘의 이벤트로 뜬다.
 */
export function openRivalNow(state, rand = Math.random) {
  const r = ensureRival(state);
  if (r.disabled || r.status === "open") return false;
  r.announceDay = state.day || 1;
  rivalOvernight(state, rand);
  state.rival.openDay = state.day || 1; // ensureRival 이 매번 새 객체를 만드니 state.rival 로 다시 잡는다
  rivalOvernight(state, rand);
  return state.rival.status === "open";
}

export function respondPriceWar(state, choice) {
  const r = ensureRival(state);
  const until = active(r.promo, state.day) ? r.promo.until : state.day + RIVAL.priceWar.days - 1;
  if (choice === "match") {
    r.match = { kind: "price", until };
    return "rival_match";
  }
  if (choice === "coupon") {
    const cost = RIVAL.priceWar.couponCost;
    state.gold -= cost;
    state.ledger.exp.event += cost;
    state.ledger.paidLive += cost;
    r.match = { kind: "coupon", until };
    return "rival_coupon";
  }
  return "rival_hold";
}

export function rivalNewsText(ev) {
  const n = ev.rivalName || "경쟁 PC방";
  switch (ev.kind) {
    case "announce": {
      const st = RIVAL_STYLES[ev.style];
      return `길 건너 건물에 '${n}'이(가) 입점 공사를 시작했어요. ${RIVAL.buildDays}일 뒤에 문을 연대요. ${st ? `${st.name} 가게라는 소문이에요. ${st.desc}. ` : ""}문을 열면 며칠은 손님이 줄어드니, 큰 구역·증설 같은 큰 구매는 그 뒤로 미루는 게 안전해요. 이제부터는 평점, 요금, PC 사양을 보고 손님이 갈라져요. 점유율은 경영 탭에서 볼 수 있어요.`;
    }
    case "tourney": return `'${n}'에서 ${RIVAL.tourney.days}일 동안 유행 게임 대회를 열어요. 손님이 그쪽으로 확 쏠릴 거예요. 같은 날 요금제 탭에서 우리도 대회 이벤트를 열면 맞불을 놓을 수 있어요.`;
    case "mishap": return `'${n}' 소식: ${ev.note || "사고가 났어요"}. ${RIVAL.mishap.days}일 동안은 손님이 우리 쪽으로 넘어와요. 우위를 쌓아 둘 때예요.`;
    case "open": return `'${n}'이(가) 문을 열었어요. ${RIVAL.openingPromo.days}일 동안 개업 할인(요금 ×${RIVAL.openingPromo.price})으로 손님을 끌어가요. 점유율이 ${Math.round(RIVAL.winShare * 100)}%를 넘는 날마다 우위가 1씩 쌓이고, 살짝 앞선 날은 조금씩 쌓여요. ${RIVAL.winDays}이 차면 이겨요.`;
    case "upgrade": return `'${n}'이(가) PC를 Lv.${ev.tier}로 바꿨어요. 우리 사양이 밀리면 손님을 뺏겨요.`;
    case "event": return `'${n}'에서 ${RIVAL.eventPromo.days}일 동안 경품 이벤트를 해요. 그동안은 손님이 좀 빠질 거예요.`;
    case "closed": return `'${n}'이(가) 결국 문을 닫았어요! 이제 골목 손님은 우리 차지예요. 인기도 +${RIVAL.reward.hearts}, ${RIVAL.reward.gold}G${ev.firstWin ? ", 특성 포인트 +1" : ""} 보상을 받았어요. 그런데 ${RIVAL.nextRivalAfterDays}일쯤 뒤에 더 큰 체인점이 들어온다는 소문이…`;
    default: return `'${n}' 소식이 있어요.`;
  }
}
