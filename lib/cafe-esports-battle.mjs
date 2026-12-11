// e스포츠 유저 배틀 (e스포츠 4단계, 12-07 사용자 「③도」).
// 비동기 기록 대결: 상대가 접속해 있을 필요 없이, 서버에 저장된 상대 가게의 팀(state_json.esports)과 붙는다.
// - 판정은 서버가 한다 (저장된 내 팀 vs 상대 팀, 3판 2선승, 서버 난수). 클라이언트는 결과만 받는다.
// - 하루(KST) 3번 도전. 같은 상대는 하루 한 번. 제한 검사와 기록은 INSERT … SELECT … WHERE 한 문장이라
//   동시에 여러 번 보내도 넘지 못한다(12-07 검수: 10번 동시 요청이 다 통과하던 문제) + (attacker, day, defender) 유일 색인.
// - 주간(월요일 0시 KST) 순위 = 공격 승 + 방어 승. 방어 승은 「서로 다른 공격자」만 센다(부계정으로 방어 승 쌓기 방지).
// - 진행도 검사: 저장은 클라이언트가 올리므로, 리그 단계는 가게 일차로, 실력은 잠재력·리그 단계 상한으로 자른다.
// - 기기 ID·member_id·사장 이름은 내보내지 않는다. 상대는 (상대 id + 내 id + 날짜) 해시 앞 24자리 ref 로만 가리키고,
//   목록을 줄 때 ref → 상대를 오늘 표(cafe_esports_offers)에 적어 둔다(도전할 때 다시 훑지 않는다).
// 전력 계산은 public/tycoon-esports.mjs teamPower 와 같은 규칙에서 홈경기·호흡 캠프를 뺀 중립 경기다
// (선수 평균 실력 + 장비 단계 합). 엔진 모듈은 import 하지 않고 여기서 다시 계산한다(이름 검사 tycoon-names.mjs 만 공유).
import { checkName } from "../public/tycoon-names.mjs";

export const BATTLE = Object.freeze({
  perDay: 3,
  scan: 200,        // 상대 후보: 최근 저장 200곳만 읽는다 (updated_at 색인, JSON 은 그 안에서만 본다)
  candidates: 60,
  offer: 3,         // 보여 줄 상대 수
  winScale: 6,      // public ESPORTS.winScale 과 같음
  roster: 5,
  reward: [120, 200, 320], // 이기면 리그 단계별 골드 (아마추어·세미프로·프로)
  rankTop: 10,
  minDay: 14,       // 이 일차 전 가게는 배틀에 안 나온다 (새로 만든 부계정 차단)
  // 서버에 처음 저장한 지 3일(실제 시간)이 지난 가게만 도전·상대 후보에 나온다 (12-07 점검: 첫 저장은 30일차까지 허용돼
  // 새 부계정이 곧바로 14일 조건을 넘고, 부계정 여러 개로 본 계정 방어 승을 쌓을 수 있었다). 기존 가게(0)는 통과
  minAgeMs: 3 * 86_400_000,
  tierDay: [0, 42, 70], // 리그 단계를 인정하는 최소 일차 (창단 지역 대표 ~14일 + 한 시즌 28일씩)
  tierSkillCap: [65, 82, 99], // 리그 단계별 평균 실력 상한 (상대 40/57/74 + 25)
});

const KST_MS = 9 * 3600_000;
const TIER_NAMES = ["아마추어", "세미프로", "프로"];
const COLORS = new Set(["lavender", "mint", "coral", "sky", "butter", "charcoal"]);

export function battleDayKey(now = Date.now()) {
  return new Date(now + KST_MS).toISOString().slice(0, 10);
}

/** 이번 주 월요일(KST) 날짜 */
export function battleWeekKey(now = Date.now()) {
  const d = new Date(now + KST_MS);
  const back = (d.getUTCDay() + 6) % 7;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - back)).toISOString().slice(0, 10);
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// 플레이어가 바꾼 팀 이름도 다른 가게 화면에 보이므로 금칙어까지 다시 거른다 (public/tycoon-names.mjs, 12-08)
const cleanName = (s, fb) => {
  const c = checkName(s, 16);
  return c.ok ? c.name : fb;
};

/** 저장(state_json)에서 대결용 팀 요약. 선수가 정확히 5명이 아니거나 일차가 모자라면 null */
export function teamSnapshot(stateJson, day = Infinity) {
  let s;
  try { s = typeof stateJson === "string" ? JSON.parse(stateJson) : stateJson; } catch { return null; }
  const e = s?.esports;
  if (!e || e.founded !== true || !Array.isArray(e.players) || e.players.length !== BATTLE.roster) return null;
  const d = Number.isFinite(Number(day)) ? Number(day) : Number(s.day) || 0;
  if (d < BATTLE.minDay) return null;
  // 리그 단계는 가게 일차가 허락하는 만큼만
  let tier = clamp(Math.floor(Number(e.tier) || 0), 0, 2);
  while (tier > 0 && d < BATTLE.tierDay[tier]) tier--;
  const players = e.players.map((p) => {
    const pot = clamp(Number(p?.potential) || 99, 1, 99);
    return clamp(Number(p?.skill) || 1, 1, pot); // 실력은 잠재력까지만
  });
  const avg = Math.min(BATTLE.tierSkillCap[tier], players.reduce((a, b) => a + b, 0) / players.length);
  const gear = e.gear && typeof e.gear === "object" ? e.gear : {};
  const gearSum = ["keyboard", "headset", "chair"].reduce((a, k) => a + clamp(Math.floor(Number(gear[k]) || 0), 0, 3), 0);
  return {
    team: cleanName(e.name, "e스포츠 팀"),
    color: COLORS.has(e.color) ? e.color : "lavender",
    tier,
    banners: clamp(Math.floor(Number(e.banners) || 0), 0, 99),
    power: Math.round((avg + gearSum) * 10) / 10,
  };
}

export function battleWinChance(a, b) {
  return 1 / (1 + Math.exp(-(a - b) / BATTLE.winScale));
}

/** 3판 2선승 */
export function playBattle(myPower, oppPower, rng) {
  const p = battleWinChance(myPower, oppPower);
  let w = 0, l = 0;
  while (w < 2 && l < 2) { if (rng() < p) w++; else l++; }
  return { w, l, win: w > l };
}

function serverRng() {
  const buf = new Uint32Array(1);
  return () => { crypto.getRandomValues(buf); return buf[0] / 2 ** 32; };
}

async function sha(text) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}

const refOf = (oppId, me, dayKey) => sha(`battle-ref:${oppId}:${me}:${dayKey}`).then((h) => h.slice(0, 24));

export const BATTLE_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS cafe_esports_battles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    day_key TEXT NOT NULL,
    week_key TEXT NOT NULL,
    attacker TEXT NOT NULL,
    defender TEXT NOT NULL,
    win INTEGER NOT NULL,
    att_power REAL NOT NULL,
    def_power REAL NOT NULL,
    score TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS cafe_esports_battles_pair ON cafe_esports_battles (attacker, day_key, defender)`,
  `CREATE INDEX IF NOT EXISTS cafe_esports_battles_week ON cafe_esports_battles (week_key)`,
  `CREATE TABLE IF NOT EXISTS cafe_esports_offers (
    attacker TEXT NOT NULL,
    day_key TEXT NOT NULL,
    ref TEXT NOT NULL,
    defender TEXT NOT NULL,
    PRIMARY KEY (attacker, day_key, ref)
  )`,
  `CREATE INDEX IF NOT EXISTS cafe_esports_offers_day ON cafe_esports_offers (day_key)`,
  `CREATE INDEX IF NOT EXISTS cafe_tycoon_saves_updated ON cafe_tycoon_saves (updated_at)`,
];

const initialized = new WeakSet();
export async function ensureBattleTable(db) {
  if (initialized.has(db)) return;
  await db.batch(BATTLE_SCHEMA.map((sql) => db.prepare(sql).bind()));
  initialized.add(db);
}

async function mySnapshot(db, me) {
  const row = await db.prepare(`SELECT shop_name, day, state_json, first_saved_at FROM cafe_tycoon_saves WHERE member_id = ?`).bind(me).first();
  if (!row) return null;
  const snap = teamSnapshot(row.state_json, row.day);
  return snap ? { ...snap, shop: row.shop_name, firstSavedAt: Number(row.first_saved_at) || 0 } : null;
}

async function todayBattles(db, me, dayKey) {
  const res = await db.prepare(`SELECT defender FROM cafe_esports_battles WHERE attacker = ? AND day_key = ?`).bind(me, dayKey).all();
  return (res?.results || []).map((r) => r.defender);
}

// 상대 후보·주간 순위는 저장 원문(JSON) 수십~수백 개를 읽는 일이라 워커 인스턴스마다 잠깐 기억한다 (12-11 검수 1-8).
// 기억하는 것은 누가 물어도 같은 목록뿐이고, 나 빼기·전력순 고르기·내 순위는 요청마다 한다. 대결 때는 상대 저장을 다시 읽으니 판정은 늘 최신이다.
export const BATTLE_CACHE_MS = 30_000;
const candidateCache = new WeakMap(); // db → { list, expiresAt }
const rankCache = new WeakMap(); //      db → { weekKey, rows, expiresAt }

/** 가게가 지워지거나 옮겨졌을 때 (lib/cafe-tycoon.mjs) */
export function invalidateBattleCache(db) {
  candidateCache.delete(db);
  rankCache.delete(db);
}

/** 상대 후보: 최근 저장 200곳 중 선수 5명인 팀 (나 제외). JSON 은 그 200곳 안에서만 읽는다 */
async function candidates(db, me, now) {
  const hit = candidateCache.get(db);
  let list = hit && hit.expiresAt > now ? hit.list : null;
  if (!list) {
    // 새 가게(첫 저장 3일 미만)는 200곳 자리부터 차지하지 못하게 안쪽에서 거른다.
    // 나를 빼는 일은 아래에서 하므로 한 곳 더 읽는다 (내가 그 안에 있어도 60곳이 남게)
    const res = await db.prepare(`SELECT member_id, shop_name, day, state_json FROM (
        SELECT member_id, shop_name, day, state_json, updated_at FROM cafe_tycoon_saves
        WHERE save_version >= 3 AND day >= ? AND first_saved_at <= ? ORDER BY updated_at DESC LIMIT ?
      ) WHERE json_valid(state_json) AND json_extract(state_json, '$.esports.founded') = 1
        AND json_array_length(state_json, '$.esports.players') = ?
      LIMIT ?`).bind(BATTLE.minDay, now - BATTLE.minAgeMs, BATTLE.scan, BATTLE.roster, BATTLE.candidates + 1).all();
    list = [];
    for (const r of res?.results || []) {
      const snap = teamSnapshot(r.state_json, r.day);
      // 팀 요약이 안 되는 줄도 자리는 차지한다 (기억하기 전과 같은 60곳이 되게)
      list.push(snap ? { id: r.member_id, shop: r.shop_name, ...snap } : { id: r.member_id, skip: true });
    }
    candidateCache.set(db, { list, expiresAt: now + BATTLE_CACHE_MS });
  }
  return list.filter((c) => c.id !== me).slice(0, BATTLE.candidates).filter((c) => !c.skip);
}

/** 주간 순위 원본 (누가 물어도 같다): 승수 순 50곳 + 가게·팀 이름 */
async function weeklyRows(db, weekKey) {
  const res = await db.prepare(`SELECT m AS member_id, SUM(w) AS wins, SUM(g) AS games FROM (
      SELECT attacker AS m, win AS w, 1 AS g FROM cafe_esports_battles WHERE week_key = ?
      UNION ALL
      SELECT defender AS m, MAX(1 - win) AS w, 1 AS g FROM cafe_esports_battles WHERE week_key = ? GROUP BY defender, attacker
    ) GROUP BY m ORDER BY wins DESC, games ASC LIMIT ?`).bind(weekKey, weekKey, 50).all();
  const rows = res?.results || [];
  const names = new Map();
  if (rows.length) {
    const ids = rows.map((r) => r.member_id);
    // 이름만 쓰므로 저장 전체(state_json) 대신 팀 이름만 꺼낸다 (12-07 점검: 요청마다 최대 50곳 저장 전체를 읽던 문제)
    const q = await db.prepare(`SELECT member_id, shop_name,
        CASE WHEN json_valid(state_json) THEN json_extract(state_json, '$.esports.name') END AS team
      FROM cafe_tycoon_saves WHERE member_id IN (${ids.map(() => "?").join(",")})`).bind(...ids).all();
    for (const r of q?.results || []) names.set(r.member_id, { shop: r.shop_name, team: cleanName(r.team, "e스포츠 팀") });
  }
  return rows.filter((r) => names.has(r.member_id)).map((r) => ({
    id: r.member_id, shop: names.get(r.member_id).shop, team: names.get(r.member_id).team,
    wins: Number(r.wins) || 0, games: Number(r.games) || 0,
  }));
}

/** 내 이번 주 전적만 (기억해 둔 목록에 끼워 넣을 최신 값). 저장 원문은 읽지 않는다 */
async function myWeekRecord(db, weekKey, me) {
  const row = await db.prepare(`SELECT COALESCE(SUM(w), 0) AS wins, COUNT(*) AS games FROM (
      SELECT win AS w FROM cafe_esports_battles WHERE week_key = ? AND attacker = ?
      UNION ALL
      SELECT MAX(1 - win) AS w FROM cafe_esports_battles WHERE week_key = ? AND defender = ? GROUP BY attacker
    )`).bind(weekKey, me, weekKey, me).first();
  return { wins: Number(row?.wins) || 0, games: Number(row?.games) || 0 };
}

/**
 * 주간 순위: 공격 승 + 방어 승(서로 다른 공격자만).
 * options.cached: 목록을 BATTLE_CACHE_MS 동안 기억한 것으로 답한다. 그때도 내 줄(me)은 새로 읽어 끼워 넣는다 —
 * options.mine = { shop, team } 을 주면 목록에 없던 내가 새로 들어올 때 그 이름을 쓴다.
 */
export async function weeklyBattleRank(db, weekKey, me = null, { cached = false, now = Date.now(), mine = null } = {}) {
  const hit = cached ? rankCache.get(db) : null;
  let rows;
  if (hit && hit.weekKey === weekKey && hit.expiresAt > now) {
    rows = hit.rows;
    if (me) {
      const rec = await myWeekRecord(db, weekKey, me);
      const old = rows.find((r) => r.id === me);
      if (old ? old.wins !== rec.wins || old.games !== rec.games : rec.games > 0 && mine) {
        const row = { ...(old || { id: me, shop: mine.shop, team: mine.team }), ...rec };
        // 자리는 SQL 과 같은 순서(승 많은 순 → 판 적은 순)로 다시 잡는다
        rows = [...rows.filter((r) => r.id !== me), row].sort((a, b) => b.wins - a.wins || a.games - b.games).slice(0, 50);
      }
    }
  } else {
    rows = await weeklyRows(db, weekKey);
    if (cached) rankCache.set(db, { weekKey, rows, expiresAt: now + BATTLE_CACHE_MS });
  }
  const list = rows.map(({ id, ...r }, i) => ({ rank: i + 1, ...r, isMine: Boolean(me && id === me) }));
  const found = list.find((r) => r.isMine) || null;
  return { top: list.slice(0, BATTLE.rankTop), mine: found };
}

async function opponentsFor(db, me, my, dayKey, used, now) {
  const fought = new Set(used);
  const pool = (await candidates(db, me, now)).filter((c) => !fought.has(c.id));
  // 내 전력과 가까운 순
  pool.sort((a, b) => Math.abs(a.power - my.power) - Math.abs(b.power - my.power));
  const pick = pool.slice(0, BATTLE.offer);
  const out = await Promise.all(pick.map(async (c) => ({
    defender: c.id,
    view: {
      ref: await refOf(c.id, me, dayKey), shop: c.shop, team: c.team, color: c.color, tier: c.tier,
      tierName: TIER_NAMES[c.tier], banners: c.banners, power: c.power,
      chance: Math.round(battleWinChance(my.power, c.power) * 100),
    },
  })));
  if (out.length) {
    await db.batch([
      db.prepare(`DELETE FROM cafe_esports_offers WHERE day_key < ?`).bind(dayKey),
      ...out.map((o) => db.prepare(`INSERT OR IGNORE INTO cafe_esports_offers (attacker, day_key, ref, defender) VALUES (?, ?, ?, ?)`).bind(me, dayKey, o.view.ref, o.defender)),
    ]);
  }
  return out.map((o) => o.view);
}

/** POST action: battle-list · battle-fight (me 는 이미 해시된 member_id) */
export async function esportsBattleApi(db, me, body, now = Date.now(), rng = serverRng()) {
  await ensureBattleTable(db);
  const dayKey = battleDayKey(now);
  const weekKey = battleWeekKey(now);
  const my = await mySnapshot(db, me);
  if (!my) return { status: 409, data: { error: "no_team" } };
  if (my.firstSavedAt > now - BATTLE.minAgeMs) return { status: 409, data: { error: "new_shop" } };
  if (body.action === "battle-list") {
    const used = await todayBattles(db, me, dayKey);
    const [opponents, rank] = await Promise.all([opponentsFor(db, me, my, dayKey, used, now), weeklyBattleRank(db, weekKey, me, { cached: true, now, mine: my })]);
    return { status: 200, data: { ok: true, me: { team: my.team, power: my.power, tier: my.tier }, left: Math.max(0, BATTLE.perDay - used.length), opponents, rank, weekKey } };
  }
  if (body.action === "battle-fight") {
    if (typeof body.ref !== "string" || !/^[0-9a-f]{24}$/.test(body.ref)) return { status: 400, data: { error: "ref" } };
    const offer = await db.prepare(`SELECT defender FROM cafe_esports_offers WHERE attacker = ? AND day_key = ? AND ref = ?`).bind(me, dayKey, body.ref).first();
    if (!offer) return { status: 404, data: { error: "gone" } };
    const row = await db.prepare(`SELECT shop_name, day, state_json FROM cafe_tycoon_saves WHERE member_id = ?`).bind(offer.defender).first();
    const target = row ? teamSnapshot(row.state_json, row.day) : null;
    if (!target) return { status: 404, data: { error: "gone" } };
    // 주사위를 먼저 굴리고, 제한 검사 + 기록을 한 문장으로 (동시에 보내도 하루 3번·같은 상대 한 번)
    const r = playBattle(my.power, target.power, rng);
    let ins;
    try {
      ins = await db.prepare(`INSERT INTO cafe_esports_battles (day_key, week_key, attacker, defender, win, att_power, def_power, score, created_at)
        SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?
        WHERE (SELECT COUNT(*) FROM cafe_esports_battles WHERE attacker = ? AND day_key = ?) < ?
          AND NOT EXISTS (SELECT 1 FROM cafe_esports_battles WHERE attacker = ? AND day_key = ? AND defender = ?)`)
        .bind(dayKey, weekKey, me, offer.defender, r.win ? 1 : 0, my.power, target.power, `${r.w}:${r.l}`, now,
          me, dayKey, BATTLE.perDay, me, dayKey, offer.defender).run();
    } catch (err) {
      // 유일 색인 충돌 = 같은 상대 동시 요청. 그 밖의 DB 오류는 숨기지 않는다 (12-07 점검)
      if (!/UNIQUE/i.test(String(err?.message || err))) throw err;
      ins = { meta: { changes: 0 } };
    }
    if (!ins?.meta?.changes) {
      const used = await todayBattles(db, me, dayKey);
      return used.length >= BATTLE.perDay
        ? { status: 429, data: { error: "limit", left: 0 } }
        : { status: 409, data: { error: "again" } };
    }
    const used = await todayBattles(db, me, dayKey);
    const reward = r.win ? BATTLE.reward[my.tier] || BATTLE.reward[0] : 0;
    // 방금 한 판이 순위에 바로 보이게: 기억해 둔 목록을 버리고 새로 읽는다
    rankCache.delete(db);
    const rank = await weeklyBattleRank(db, weekKey, me, { cached: true, now, mine: my });
    return {
      status: 200,
      data: {
        ok: true, win: r.win, w: r.w, l: r.l, reward, left: Math.max(0, BATTLE.perDay - used.length),
        me: { team: my.team, power: my.power }, opp: { shop: row.shop_name, team: target.team, color: target.color, power: target.power },
        rank,
      },
    };
  }
  return { status: 400, data: { error: "request" } };
}
