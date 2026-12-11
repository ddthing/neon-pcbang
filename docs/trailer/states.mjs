// 트레일러 장면별 가게 상태 (실제 엔진 함수만 사용, 저장소 코드 수정 없음)
const R = new URL('../../public', import.meta.url).pathname;
const E = await import(`${R}/tycoon-engine.mjs`);
const FL = await import(`${R}/tycoon-floors.mjs`);
const RF = await import(`${R}/tycoon-rank-floor.mjs`);
const ES = await import(`${R}/tycoon-esports.mjs`);
const SV = await import(`${R}/tycoon-save.mjs`);
const S = await import(new URL('../../scripts/sim-balance.mjs', import.meta.url).pathname);
const T0 = Date.parse('2026-12-11T10:00:00+09:00');

function runSim(s, secs, seed, nowStart = T0) {
  Math.random = S.mulberry32(seed);
  let now = nowStart;
  for (let t = 0; t < secs * 10; t++) {
    now += 100; E.stepSimulation(s, 0.1, now);
    for (const [id, ss] of Object.entries(s.seatStates)) if (ss.need && Math.random() < 0.03) E.resolveSeatAction(s, id, { byStaff: false, now, cookQuality: 'perfect' });
    if (s.counterQueue?.length) E.resolveCounterCheckout(s, { byStaff: false });
    if (s.event?.status === 'prompt') s.event = null;
    s.events.length = 0;
  }
  return now;
}
function base(phase = 'open') {
  const s = E.createCleanState({ shopName: '길모퉁이 PC방', ownerName: '사장님', dayPhase: phase });
  s.meta.hints = { ...(s.meta.hints || {}) };
  return s;
}
export function emptyShop() {
  Math.random = S.mulberry32(7);
  const s = base('prep'); s.minutes = 9 * 60 + 30;
  return s;
}
// opts.zones: 열 구역 id 목록 또는 'all'
export function grownShop({ zones = 'all', floor2 = true, rank = true, staff = true, simSecs = 60, minutes = 14 * 60 + 30, day = 41, xmas = false, seed = 3, start = 10 * 60, fill = 0, season = null } = {}) {
  const opts_start = start;
  Math.random = S.mulberry32(11);
  const s = base('open');
  s.level = 40; s.gold = 9999999; s.day = day; s.hearts = 800;
  for (const z of E.ZONES) if ((zones === 'all' || zones.includes(z.id)) && !s.unlockedZones.includes(z.id)) E.unlockZone(s, z.id);
  for (const z of E.ZONES) if (s.unlockedZones.includes(z.id)) s.zonePcTier[z.id] = 3;
  if (staff) for (let k = 0; k < 3; k++) for (const st of E.STAFF_TYPES) E.hireOrUpgradeStaff(s, st.id);
  for (const z of E.ZONES) if (s.unlockedZones.includes(z.id)) for (let k = 0; k < 6; k++) E.expandZoneSeats(s, z.id);
  if (rank) s.meta.shopRank = { ...(s.meta.shopRank || {}), id: 'national' };
  if (floor2) { FL.unlockFloor2(s); for (const f of ['gacha', 'claw', 'arcade', 'karaoke']) { for (let i = 0; i < 3; i++) FL.upgradeFloor2Facility(s, f); } }
  if (rank) {
    s.meta.shopRank = { ...(s.meta.shopRank || {}), id: 'national' };
    for (const z of RF.RANK_FLOOR_ZONES) RF.buildRankZone(s, z.id);
    try { ES.foundTeam(s, Math.random); } catch {}
  }
  if (xmas) {
    s.meta.unlocks = s.meta.unlocks || {}; s.meta.unlocks.furniture = [...new Set([...(s.meta.unlocks.furniture || []), 'xmas_tree', 'xmas_snowman', 'xmas_gift_pile', 'xmas_wreath_stand', 'xmas_garland_arch'])];
  }
  s.minutes = opts_start; s.dayPhase = 'open';
  const t1 = runSim(s, simSecs, seed);
  if (fill) {
    Math.random = S.mulberry32(seed + 100);
    const free = E.getUnlockedSeats(s).filter((st) => !s.seatStates[st.id]?.occupantId && !s.seatStates[st.id]?.dirty);
    const want = Math.floor(free.length * fill);
    for (let i = free.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [free[i], free[j]] = [free[j], free[i]]; }
    for (const st of free.slice(0, want)) E.spawnCustomerAt(s, st);
    runSim(s, 9, seed + 1, t1);
  }
  s.minutes = minutes; s.day = day;
  s.gold = 48210; s.closure = null;
  if (season != null) s.seasonIndex = season;
  return s;
}
export const ser = (s) => SV.serializeSave(s);
export { E };
if (process.argv[2]) {
  const fs = await import('node:fs');
  const out = {
    empty: ser(emptyShop()),
    full: ser(grownShop({ start: 17 * 60, simSecs: 30, minutes: 18 * 60 + 30, fill: 0.55 })),
    starterBusy: ser(grownShop({ zones: ['starter'], floor2: false, rank: false, simSecs: 30, start: 17 * 60, minutes: 18 * 60 + 30, seed: 5, fill: 0.9 })),
    mid: ser(grownShop({ zones: ['starter', 'solo'], floor2: true, rank: true, simSecs: 30, start: 13 * 60, minutes: 14 * 60, seed: 8, fill: 0.5 })),
    arena: ser(grownShop({ day: 42, start: 17 * 60, minutes: 19 * 60 + 10, simSecs: 30, seed: 9, fill: 0.4 })),
    xmas: ser(grownShop({ xmas: true, start: 16 * 60, minutes: 17 * 60 + 40, simSecs: 30, seed: 4, fill: 0.5, season: 3 })),
  };
  fs.writeFileSync(process.argv[2], JSON.stringify(out));
  for (const [k, v] of Object.entries(out)) { const f = JSON.parse(v); console.log(k, 'cust', f.customers?.length, 'zones', f.unlockedZones.length, 'min', f.minutes, 'phase', f.dayPhase, 'f3', JSON.stringify(f.floors?.[3]?.built), 'team', !!f.esports?.team, 'len', v.length); }
}
