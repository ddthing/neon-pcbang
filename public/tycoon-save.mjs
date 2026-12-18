// 타이쿤 세이브 버전 관리: v2 → v3 마이그레이션, v3 기본값 보정, 저장 크기 가드.
import { SAVE_VERSION } from "./tycoon-balance.mjs";
import { createCleanState, TOWN_CHARACTERS, DEFAULT_AVATAR, FURNITURE_CATALOG, furnitureOverlapsLockedZone, ensureStaffRoster, ZONES, STAFF_TYPES, activeZoneSeats, furniturePlacementIssue } from "./tycoon-engine.mjs";
import { freshLedger, freshEcon, recordOutsideCash } from "./tycoon-economy.mjs";
import { ensureMeta, evaluateAchievements, ensureShopRank } from "./tycoon-achievements.mjs";
import { ensureSnackPricing } from "./tycoon-snackbar.mjs";
import { ensureMarketing } from "./tycoon-pricing.mjs";
import { staffRecord } from "./tycoon-staffmgmt.mjs";
import { rollQuests, questDef, questFeatures, questAvailable } from "./tycoon-quests.mjs";
import { ensureFloors } from "./tycoon-floors.mjs";
import { ensureEsports } from "./tycoon-esports.mjs";
import { ensureOccasions } from "./tycoon-occasions.mjs";
import { ensureStories } from "./tycoon-stories.mjs";
import { ensureNewYear } from "./tycoon-newyear.mjs";
import { ensureKdays } from "./tycoon-kdays.mjs";
import { ensureTax } from "./tycoon-tax.mjs";
import { ensureMarket, migrateGameId } from "./tycoon-market.mjs";
import { freshRival, ensureRival } from "./tycoon-rival.mjs";
import { normalizeInterior } from "./tycoon-interior.mjs";
import { normalizeGuide } from "./tycoon-guide.mjs";
import { normalizeUnlockSeen } from "./tycoon-unlock-guide.mjs";
import { furnitureRotation, furnitureFootprint } from "./tycoon-pathfind.mjs";
import { ensureAdState } from "./tycoon-ads.mjs";
import { grandfatherUnlocks } from "./tycoon-unlocks.mjs";
import { ensureAwards } from "./tycoon-awards.mjs";
import { normalizeBranches } from "./tycoon-branches.mjs";

/** 이보다 커지면 추이 기록부터 줄인다. 서버 한도(450,000자)보다 여유를 둔다 */
export const SAVE_SOFT_LIMIT = 60_000;
/** 가게가 여럿이면 가게마다 그만큼 더 (3, 4호점, 12-18). 비워 둔 가게 수입은 최근 7일 기록으로 매겨서 기록을 일찍 지우면 안 된다 */
export const saveSoftLimit = (state) => SAVE_SOFT_LIMIT * (1 + (Array.isArray(state?.branches) ? Math.min(3, state.branches.length) : 0));

const STORE_FIELDS = [
  "shopName", "ownerName", "avatar", "bossSkin", "gold", "hearts", "level", "exp", "day", "seasonIndex",
  "minutes", "unlockedZones", "zonePcTier", "recipes", "placedFurniture", "staffHired", "staffEntities",
  "seatStates", "customers", "boss", "friendships", "nextUid", "combo", "comboUntil", "spawnCooldown",
];

const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);

function normalizeFurniture(entries, fallback) {
  if (!Array.isArray(entries)) return fallback;
  return entries.filter(isObj).map((f) => {
    const entry = { ...f, rot: furnitureRotation(f.rot) };
    if (!Number.isSafeInteger(entry.paidGold) || entry.paidGold < 0) delete entry.paidGold;
    return entry;
  });
}

function recoverLockedFurniture(state) {
  state.placedFurniture = state.placedFurniture.filter((entry) => {
    const def = FURNITURE_CATALOG.find((item) => item.id === entry.itemId);
    if (!def || !furnitureOverlapsLockedZone(state, def, entry.tx, entry.ty, entry.rot)) return true;
    const starterGift = entry.uid === "init-1" || entry.uid === "init-2";
    const refund = entry.paidGold ?? (starterGift ? 0 : def.cost);
    state.gold += refund;
    if (refund) recordOutsideCash(state, "가구 회수", refund);
    return false;
  });
}

/** 12-06 이전 구역 배치 (layoutV 1). 통로 2칸 통일 전 좌표 — 옛 세이브의 가구·손님 위치를 옮길 때만 쓴다. */
export const LEGACY_ZONE_RECTS = Object.freeze({
  starter: { x: 424, y: 216, w: 168, h: 204 },
  guild: { x: 218, y: 216, w: 160, h: 160 },
  couple: { x: 612, y: 58, w: 164, h: 248 },
  solo: { x: 24, y: 58, w: 176, h: 248 },
  island: { x: 218, y: 58, w: 368, h: 140 },
  vip: { x: 24, y: 322, w: 184, h: 208 },
});
const inRect = (r, x, y) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
/** 옛 배치 좌표(px)가 속한 구역의 이동량 (구역 밖이면 0) */
function legacyShift(x, y) {
  for (const z of ZONES) {
    const old = LEGACY_ZONE_RECTS[z.id];
    if (old && inRect(old, x, y)) return { dx: z.rect.x - old.x, dy: z.rect.y - old.y };
  }
  return { dx: 0, dy: 0 };
}
// 가구를 못 놓게 된 이유 중 「사람이 서 있음」은 무시한다 (불러오는 순간 잠깐 겹칠 뿐)
const MIGRATE_BLOCKERS = new Set(["bounds", "counter", "fixture", "seat", "furniture", "locked-zone"]);

/**
 * 구역 배치 판 1 → 2 (12-06 통로 2칸 통일 + 매점 먹자리).
 * 구역 안 가구는 구역이 움직인 만큼(칸 단위 반올림) 같이 옮기고, 새 고정 소품·좌석과 겹치면 가까운 빈칸(4칸 안)으로,
 * 그래도 자리가 없으면 산 값을 돌려주고 회수한다. 손님·직원·사장님 위치도 옮기고 경로는 다시 계산하게 비운다.
 * @returns {{ moved: number, refunded: number }}
 */
export function migrateZoneLayout(state) {
  let moved = 0, refunded = 0;
  const list = state.placedFurniture || [];
  for (const f of list) {
    const def = FURNITURE_CATALOG.find((d) => d.id === f.itemId);
    if (!def) continue;
    const { w, h } = furnitureFootprint(def, f.rot);
    const { dx, dy } = legacyShift(f.tx * 16 + w * 8, f.ty * 16 + h * 8);
    const stx = Math.round(dx / 16), sty = Math.round(dy / 16);
    if (stx || sty) { f.tx += stx; f.ty += sty; moved += 1; }
  }
  const keep = [];
  for (const f of list) {
    const def = FURNITURE_CATALOG.find((d) => d.id === f.itemId);
    if (!def) { keep.push(f); continue; }
    const others = { ...state, placedFurniture: keep };
    const ok = (tx, ty) => !MIGRATE_BLOCKERS.has(furniturePlacementIssue(others, f.itemId, tx, ty, { rot: f.rot }));
    let spot = ok(f.tx, f.ty) ? { tx: f.tx, ty: f.ty } : null;
    for (let r = 1; !spot && r <= 4; r++) {
      for (let oy = -r; oy <= r && !spot; oy++) for (let ox = -r; ox <= r && !spot; ox++) {
        if (Math.max(Math.abs(ox), Math.abs(oy)) === r && ok(f.tx + ox, f.ty + oy)) spot = { tx: f.tx + ox, ty: f.ty + oy };
      }
    }
    if (spot) {
      if (spot.tx !== f.tx || spot.ty !== f.ty) moved += 1;
      f.tx = spot.tx; f.ty = spot.ty;
      keep.push(f);
    } else {
      const starterGift = f.uid === "init-1" || f.uid === "init-2";
      const refund = f.paidGold ?? (starterGift ? 0 : def.cost);
      state.gold += refund;
      if (refund) recordOutsideCash(state, "가구 회수", refund);
      refunded += 1;
    }
  }
  state.placedFurniture = keep;
  // 사람: 앉은 손님은 새 좌석 위치로, 나머지는 구역 이동량만큼
  const seatById = new Map();
  for (const z of ZONES) for (const st of [...z.seats, ...(z.extraSeats || [])]) seatById.set(st.id, st);
  const shiftActor = (a) => {
    if (!a || typeof a.x !== "number") return;
    const { dx, dy } = legacyShift(a.x, a.y);
    a.x += dx; a.y += dy;
    if (typeof a.targetX === "number") { const t = legacyShift(a.targetX, a.targetY); a.targetX += t.dx; a.targetY += t.dy; }
    a.path = [];
  };
  for (const c of state.customers || []) {
    const seat = c.seatId && seatById.get(c.seatId);
    if (seat && c.state === "sitting") { c.x = seat.x; c.y = seat.y; c.path = []; }
    else shiftActor(c);
  }
  for (const st of state.staffEntities || []) shiftActor(st);
  shiftActor(state.boss);
  state.layoutV = 2;
  return { moved, refunded };
}

/** v3 세이브의 누락 필드를 기본값으로 채움 (향후 필드 추가에도 사용) */
/**
 * 12-15 사용자: 크리스마스 케이크가 복각으로 이벤트 전에 팔린 기록을 한 번 지운다.
 * 메뉴 숙련(menuMastery.xmas_cake)을 공동 목표 기간에 판 수(meta.coop["2026-xmas"])로 맞춰 이벤트 판매만 남긴다.
 * 레시피 강화 단계(state.recipes)는 골드를 낸 것이라 그대로 둔다.
 */
export function resetPreEventCake(s) {
  const meta = s.meta;
  if (!meta || meta.cakeReset2026) return;
  const eventQty = Math.max(0, Math.floor(Number(meta.coop?.["2026-xmas"]) || 0));
  const m = meta.menuMastery;
  if (m && typeof m === "object" && !Array.isArray(m) && m.xmas_cake != null) {
    if (eventQty > 0) m.xmas_cake = Math.min(Math.floor(Number(m.xmas_cake) || 0), eventQty);
    else delete m.xmas_cake;
  }
  meta.cakeReset2026 = 1;
}

export function normalizeV3(raw) {
  const base = createCleanState({
    shopName: raw.shopName, ownerName: raw.ownerName, avatar: raw.avatar || DEFAULT_AVATAR, bossSkin: raw.bossSkin,
  });
  const s = { ...base, ...raw, version: SAVE_VERSION, events: [] };
  // 숫자·배열 칸이 깨진 세이브(NaN 이 null 로 저장됨, 잘못된 타입)는 예외나 NaN 번짐 대신 기본값으로 되살린다
  const num = (v, fallback, min = -Infinity) => (typeof v === "number" && Number.isFinite(v) ? Math.max(min, v) : fallback);
  s.gold = num(raw.gold, base.gold);
  s.hearts = num(raw.hearts, base.hearts, 0);
  s.level = Math.floor(num(raw.level, base.level, 1));
  s.exp = num(raw.exp, 0, 0);
  s.day = Math.floor(num(raw.day, base.day, 1));
  s.minutes = num(raw.minutes, base.minutes, 0);
  s.totalEarned = num(raw.totalEarned, 0, 0);
  s.seasonIndex = Math.floor(num(raw.seasonIndex, base.seasonIndex, 0));
  if (Array.isArray(raw.unlockedZones)) {
    s.unlockedZones = ZONES.map((z) => z.id).filter((id) => raw.unlockedZones.includes(id) || base.unlockedZones.includes(id));
    // 저장된 순서를 지킨다 (모르는 id 만 버림)
    s.unlockedZones.sort((a, b) => raw.unlockedZones.indexOf(a) - raw.unlockedZones.indexOf(b));
  } else s.unlockedZones = [...base.unlockedZones];
  s.zonePcTier = { ...base.zonePcTier, ...(isObj(raw.zonePcTier) ? raw.zonePcTier : {}) };
  s.customers = Array.isArray(raw.customers) ? raw.customers.filter(isObj) : [];
  if (!isObj(raw.friendships)) s.friendships = base.friendships;
  if (!isObj(s.floors)) s.floors = base.floors;
  else if (s.floors[2] != null && !isObj(s.floors[2])) s.floors = { ...s.floors, 2: undefined };
  if (typeof s.storeId !== "string" || !/^[\da-f-]{36}$/i.test(s.storeId)) s.storeId = base.storeId;
  s.placedFurniture = normalizeFurniture(raw.placedFurniture, base.placedFurniture);
  s.ledger = { ...freshLedger(), ...(raw.ledger || {}) };
  s.ledger.inc = { ...freshLedger().inc, ...(raw.ledger?.inc || {}) };
  s.ledger.exp = { ...freshLedger().exp, ...(raw.ledger?.exp || {}) };
  s.ledger.lostBy = { ...freshLedger().lostBy, ...(raw.ledger?.lostBy || {}) };
  if (!Array.isArray(s.ledger.outsideLog)) s.ledger.outsideLog = [];
  s.econ = { ...freshEcon(), ...(raw.econ || {}) };
  if (!Array.isArray(s.econ.history)) s.econ.history = [];
  s.stats = { ...base.stats, ...(raw.stats || {}) };
  // Phase 2 필드 (Phase 1 세이브에는 없음)
  s.pricing = { ...base.pricing, ...(raw.pricing || {}), mult: { ...base.pricing.mult, ...(raw.pricing?.mult || {}) } };
  s.licenses = { ...base.licenses, ...(raw.licenses || {}) };
  s.staffMgmt = { ...base.staffMgmt, ...(raw.staffMgmt || {}) };
  s.snack = { ...base.snack, ...(raw.snack || {}), stock: { ...base.snack.stock, ...(raw.snack?.stock || {}) } };
  if (!Array.isArray(s.snack.sets)) s.snack.sets = [];
  s.eventsMeta = { ...base.eventsMeta, ...(raw.eventsMeta || {}) };
  s.dayPhase = raw.dayPhase === "prep" || raw.dayPhase === "closing" ? raw.dayPhase : "open";
  s.upgrades = { ...base.upgrades, ...(raw.upgrades || {}) };
  s.counterQueue = Array.isArray(raw.counterQueue) ? raw.counterQueue : [];
  s.blackout = Boolean(raw.blackout);
  // v4 필드 (이전 세이브에는 없음): 상권·유행·전용석, 경쟁점, 느긋 모드
  s.market = isObj(raw.market) ? raw.market : base.market;
  ensureMarket(s);
  s.rival = isObj(raw.rival) ? raw.rival : freshRival(s.day || 1);
  ensureRival(s);
  s.relaxed = Boolean(raw.relaxed);
  // e스포츠 팀 (12-07, 이전 세이브에는 없음)
  s.esports = isObj(raw.esports) ? raw.esports : undefined;
  ensureEsports(s);
  ensureAwards(s); // 시상식 (tycoon-awards.mjs)
  // 장기 이벤트 (가게 기념일·예고형 방문, 이전 세이브에는 없음 → 지난 기념일은 지난 것으로 두고 오늘부터 기록)
  s.occasions = isObj(raw.occasions) ? raw.occasions : undefined;
  ensureOccasions(s, { guests: s.meta?.stats?.guests || 0, regulars: s.meta?.unlocks?.regulars || [], rankTier: ["alley", "town", "hotspot", "landmark", "national"].indexOf(s.meta?.shopRank?.id) });
  // 단골 연재 스토리 (이전 세이브에는 없음)
  s.stories = isObj(raw.stories) ? raw.stories : undefined;
  ensureStories(s);
  // 제야의 종 · 신년 한정 (실제 달력 연동, 이전 세이브에는 없음)
  s.newYear = isObj(raw.newYear) ? raw.newYear : undefined;
  ensureNewYear(s);
  s.kdays = isObj(raw.kdays) ? raw.kdays : undefined;
  ensureKdays(s);
  // 세금 신고 (이전 세이브에는 없음 → 이번 시즌부터 기록)
  s.tax = isObj(raw.tax) ? raw.tax : undefined;
  ensureTax(s);
  // 숨은 레시피 실험실 하루 횟수 (이전 세이브에는 없음 → tycoon-lab.mjs 가 처음 쓸 때 채움)
  s.lab = isObj(raw.lab) ? { day: raw.lab.day | 0, tries: raw.lab.tries | 0 } : undefined;
  // 바닥·벽지 (이전 세이브에는 없음 → 지금까지 보던 원목·파스텔·라벤더 벽 그대로)
  s.interior = normalizeInterior(raw.interior);
  // 좌석 증설 (이전 세이브에는 없음): 구역별 0 이상의 정수만
  s.seatExpansions = {};
  if (isObj(raw.seatExpansions)) {
    for (const [k, v] of Object.entries(raw.seatExpansions)) {
      const n = Math.floor(Number(v));
      if (n > 0 && n < 20) s.seatExpansions[k] = n;
    }
  }
  // 장비 노후도 (이전 세이브에는 없음 → 새 장비): 구역별 0 이상 숫자만
  s.pcWear = {};
  if (isObj(raw.pcWear)) {
    for (const [k, v] of Object.entries(raw.pcWear)) {
      const n = Number(v);
      if (Number.isFinite(n) && n > 0) s.pcWear[k] = Math.min(1000, Math.round(n * 100) / 100);
    }
  }
  // 첫날 안내: 개업 카드로 연 새 매장에만 있다. 없으면 없는 그대로 (기존 세이브엔 안내가 안 뜬다)
  const guide = normalizeGuide(raw.guide);
  if (guide) s.guide = guide;
  else delete s.guide;
  if (!isObj(s.ledger.satWhy)) s.ledger.satWhy = {};
  // Phase 2 필드 (이전 세이브에는 없음): 메뉴 판매·목표·미션 활동, 메뉴 가격, 마케팅, 숙련도, 소음 단계, 가게 등급
  if (!isObj(s.ledger.menuSales)) s.ledger.menuSales = {};
  if (!isObj(s.ledger.questActivity)) delete s.ledger.questActivity;
  if (!isObj(s.ledger.targets)) s.ledger.targets = null;
  ensureSnackPricing(s);
  s.marketing = isObj(raw.marketing) ? raw.marketing : { active: null, cooldownUntil: {} };
  if (s.marketing.active && !isObj(s.marketing.active)) s.marketing.active = null;
  if (!isObj(s.marketing.cooldownUntil)) s.marketing.cooldownUntil = {};
  ensureMarketing(s);
  if (!isObj(s.staffMgmt)) s.staffMgmt = { ...base.staffMgmt };
  for (const key of Object.keys(s.staffMgmt)) {
    if (!isObj(s.staffMgmt[key])) delete s.staffMgmt[key];
    else staffRecord(s, key); // xp/lv 보정
  }
  if (!isObj(raw.noiseEscalation)) delete s.noiseEscalation;
  ensureFloors(s);
  ensureStaffRoster(s);
  // 로스터에 없는 알바의 관리 기록은 버린다 (해고해도 남던 기록이 세이브에 쌓여 있다). 종류 id 기본 칸은 둔다
  const liveKeys = new Set([...STAFF_TYPES.map((t) => t.id), ...(s.staffRoster || []).map((r) => r.mgmtKey || r.type)]);
  for (const key of Object.keys(s.staffMgmt)) if (!liveKeys.has(key)) delete s.staffMgmt[key];
  ensureAdState(s);
  s.boss = { ...base.boss, ...(raw.boss || {}), path: [], task: raw.boss?.task || null };
  delete s.boss.cookingSeatId; // 조리 미니게임 잠금은 저장하지 않는다
  ensureMeta(s);
  resetPreEventCake(s);
  ensureShopRank(s);
  // 해금 안내 본 기록 (tycoon-unlock-guide.mjs). 없거나 망가졌으면 비워 두고, 게임 화면이 처음 볼 때 준비한다
  const unlockSeen = normalizeUnlockSeen(s.meta.unlockSeen);
  if (unlockSeen) s.meta.unlockSeen = unlockSeen;
  else delete s.meta.unlockSeen;
  grandfatherUnlocks(s); // 해금 날짜 규칙(12-14) 전 저장: 레벨로 이미 열려 있던 기능은 계속 열어 둔다
  if (typeof raw.equippedTitle !== "string") s.equippedTitle = "초보 사장님";
  else if (raw.equippedTitle && !s.meta.unlocks.titles.includes(raw.equippedTitle)) s.equippedTitle = "초보 사장님";
  else s.equippedTitle = raw.equippedTitle;
  recoverLockedFurniture(s);
  if (raw.layoutV !== 2) {
    const r = migrateZoneLayout(s);
    if (r.moved || r.refunded) ensureMeta(s).layoutNotice = r;
  }
  s.quests = keepTodayQuests(s);
  hydrateCustomers(s);
  if (!isObj(s.seatStates)) s.seatStates = {};
  for (const z of ZONES) {
    if (!(s.unlockedZones || []).includes(z.id)) continue;
    for (const st of activeZoneSeats(s, z)) {
      if (!s.seatStates[st.id]) {
        s.seatStates[st.id] = { occupantId: null, need: null, recipeId: null, vip: false, dirty: false, progress: 0 };
      }
    }
  }
  normalizeBranches(s); // 2호점 (tycoon-branches)
  return s;
}

/**
 * 오늘 미션은 하루 동안 고정한다 (뮤즈 QA5 중4: 같은 날 미션이 통째로 바뀌며 진행 중 미션이 사라짐).
 * 업데이트로 없어진 미션만 새로 채우고, 남은 미션·완료 표시는 그대로 둔다. 바뀐 개수는 안내용으로 남긴다.
 */
export function keepTodayQuests(s) {
  const features = questFeatures(s);
  if (!Array.isArray(s.quests) || !s.quests.length) return rollQuests(s.level, s.day, null, features);
  // 없어진 미션과, 아직 잠긴 기능이 필요한 미션(완료 수령 전)만 바꾼다
  const keep = s.quests.filter((q) => questDef(q?.id) && (q.claimed || questAvailable(questDef(q.id), features)));
  if (keep.length === s.quests.length) return s.quests;
  const used = new Set(keep.map((q) => q.id));
  const fill = rollQuests(s.level, s.day, null, features).filter((q) => !used.has(q.id)).slice(0, Math.max(0, s.quests.length - keep.length));
  if (fill.length) ensureMeta(s).questSwapNotice = fill.length;
  return [...keep, ...fill];
}

/** 저장 시 잘라낸 손님 대사를 주민 정의에서 복원 */
export function hydrateCustomers(s) {
  for (const c of s.customers || []) {
    if (!Array.isArray(c.lines)) c.lines = TOWN_CHARACTERS.find((t) => t.id === c.townId)?.lines || [];
    if (typeof c.sat !== "number") c.sat = 70;
    if (c.game) c.game = migrateGameId(c.game); // 축 12 이전 게임 id
  }
}

/**
 * v2 → v3. 진행(구역·직원·레시피·가구·골드)은 그대로 두고,
 * 누적 매출은 레거시 기록으로 옮겨 v3 랭킹을 0부터 시작한다.
 */
export function migrateV2(raw) {
  const s = createCleanState({
    shopName: raw.shopName, ownerName: raw.ownerName, avatar: raw.avatar || DEFAULT_AVATAR, bossSkin: raw.bossSkin,
  });
  s.placedFurniture = normalizeFurniture(raw.placedFurniture, s.placedFurniture);
  for (const k of STORE_FIELDS) if (k !== "placedFurniture" && raw[k] !== undefined) s[k] = raw[k];
  s.gold = Math.max(0, Math.round(Number(raw.gold) || 0));
  recoverLockedFurniture(s);
  migrateZoneLayout(s);
  s.stats = { ...s.stats, ...(isObj(raw.stats) ? raw.stats : {}) };

  // 진행 중이던 하루의 수입을 새 장부로 이관
  const L = isObj(raw.dayLedger) ? raw.dayLedger : {};
  s.ledger = freshLedger();
  s.ledger.inc.pc = L.seats || 0;
  s.ledger.inc.snack = L.orders || 0;
  s.ledger.inc.other = L.repairClean || 0;
  s.ledger.inc.quest = L.bonus || 0;
  s.ledger.served = L.served || 0;
  s.ledger.cleaned = L.cleaned || 0;
  s.ledger.repaired = L.repaired || 0;

  // 고정비 점진 적용 (50% → 75% → 100%), 개업 유예는 해당 없음
  s.econ = freshEcon(null);
  s.econ.openDay = null;
  s.econ.migrationCloses = 0;

  // 레거시 기록 + v3 랭킹 점수 초기화
  const m = ensureMeta(s);
  m.legacy = {
    totalEarned: Math.max(0, Math.round(Number(raw.totalEarned) || 0)),
    day: raw.day || 1, level: raw.level || 1, migratedAt: Date.now(),
  };
  s.totalEarned = 0;
  m.stats.earned = m.legacy.totalEarned;
  m.stats.served = s.stats.served || 0;
  m.stats.cleaned = s.stats.cleaned || 0;
  m.stats.repaired = s.stats.repaired || 0;
  m.migrationNotice = true;

  s.quests = rollQuests(s.level, s.day, null, questFeatures(s));
  hydrateCustomers(s);
  for (const id of Object.keys(s.seatStates || {})) {
    const ss = s.seatStates[id];
    if (ss && typeof ss.dirty !== "boolean") ss.dirty = false;
  }

  s.interior = normalizeInterior(raw.interior); // v2 매장 = 예전 모습 그대로

  // 판정 가능한 마일스톤만 소급 (특성 포인트는 최대 2)
  evaluateAchievements(s, { trigger: "retro" });
  s.events = [];
  return s;
}

/**
 * 어떤 버전이든 받아 v3 상태로. 알 수 없는 형식이면 null.
 * @returns {{ state, migratedFrom: number|null } | null}
 */
export function migrateSave(raw) {
  if (!isObj(raw)) return null;
  if (raw.version === SAVE_VERSION) return { state: normalizeV3(raw), migratedFrom: null };
  if (raw.version === 2) return { state: migrateV2(raw), migratedFrom: 2 };
  return null;
}

/** 소수점이 긴 원인 합계를 정수로 줄여 저장 크기를 아낀다 */
function roundMap(m) {
  const out = {};
  for (const [k, v] of Object.entries(m || {})) { const r = Math.round(v); if (r) out[k] = r; }
  return out;
}

function compactSeatStates(seatStates) {
  if (!isObj(seatStates)) return seatStates;
  const out = {};
  for (const [id, ss] of Object.entries(seatStates)) {
    if (!ss || (!ss.occupantId && !ss.dirty && !ss.need)) continue;
    out[id] = ss;
  }
  return out;
}

/** 저장용 직렬화: 이벤트·손님 대사·빈 좌석 상태 제거, 한도 초과 시 추이 기록 축소 */
export function serializeSave(state) {
  const cleanSeats = compactSeatStates(state.seatStates);
  const pack = (histLen) => JSON.stringify({
    ...state,
    events: [],
    seatStates: cleanSeats,
    boss: state.boss ? { x: state.boss.x, y: state.boss.y, dir: state.boss.dir, targetX: state.boss.targetX, targetY: state.boss.targetY, task: state.boss.task || null } : state.boss,
    customers: (state.customers || []).map(({ lines, path, why, ...c }) => ({ ...c, why: roundMap(why) })),
    ledger: state.ledger ? { ...state.ledger, satWhy: roundMap(state.ledger.satWhy) } : state.ledger,
    staffEntities: (state.staffEntities || []).map(({ path, ...st }) => st),
    floors: state.floors ? { 2: { ...state.floors[2], guests: [] }, ...(state.floors[3] ? { 3: state.floors[3] } : {}) } : state.floors,
    econ: state.econ ? { ...state.econ, history: histLen > 0 ? (state.econ.history || []).slice(-histLen) : [] } : state.econ, // slice(-0)은 전부를 돌려준다 (12-18 점검)
  });
  let out = pack(14);
  const soft = saveSoftLimit(state);
  if (out.length > soft) out = pack(7);
  if (out.length > soft) out = pack(0);
  return out;
}
