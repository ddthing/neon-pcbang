// e스포츠 유저 배틀 (e스포츠 4단계, 12-07 사용자 「③도」).
// 비동기 기록 대결: 상대가 접속해 있을 필요 없이, 서버에 저장된 상대 가게의 팀(state_json.esports)과 붙는다.
// - 판정은 서버가 한다 (저장된 내 팀 vs 상대 팀, 3판 2선승, 서버 난수). 클라이언트는 결과만 받는다.
// - 하루(KST) 3번 도전. 같은 상대는 하루 한 번.
// - 주간(월요일 0시 KST) 순위 = 공격 승 + 방어 승.
// - 기기 ID·member_id 는 내보내지 않는다. 상대는 (상대 id + 내 id) 해시 앞 24자리 ref 로만 가리킨다.
// 전력 계산은 public/tycoon-esports.mjs teamPower 와 같은 규칙에서 홈경기·호흡 캠프를 뺀 중립 경기다
// (선수 평균 실력 + 장비 단계 합). lib 는 public 모듈을 import 하지 않으므로 여기서 다시 계산한다.

export const BATTLE = Object.freeze({
  perDay: 3,
  candidates: 60,   // 상대 후보로 읽는 최근 저장 수
  offer: 3,         // 보여 줄 상대 수
  winScale: 6,      // public ESPORTS.winScale 과 같음
  roster: 5,
  reward: [120, 200, 320], // 이기면 리그 단계별 골드 (아마추어·세미프로·프로)
  rankTop: 10,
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
const cleanName = (s, fb) => {
  const t = typeof s === "string" ? s.trim().slice(0, 16) : "";
  return /^[\p{L}\p{N} _·\-!]{1,16}$/u.test(t) ? t : fb;
};

/** 저장(state_json)에서 대결용 팀 요약. 선수 5명이 안 되면 null */
export function teamSnapshot(stateJson) {
  let s;
  try { s = typeof stateJson === "string" ? JSON.parse(stateJson) : stateJson; } catch { return null; }
  const e = s?.esports;
  if (!e || e.founded !== true || !Array.isArray(e.players) || e.players.length < BATTLE.roster) return null;
  const players = e.players.slice(0, BATTLE.roster).map((p) => clamp(Number(p?.skill) || 1, 1, 99));
  const gear = e.gear && typeof e.gear === "object" ? e.gear : {};
  const gearSum = ["keyboard", "headset", "chair"].reduce((a, k) => a + clamp(Math.floor(Number(gear[k]) || 0), 0, 3), 0);
  const avg = players.reduce((a, b) => a + b, 0) / players.length;
  return {
    team: cleanName(e.name, "e스포츠 팀"),
    color: COLORS.has(e.color) ? e.color : "lavender",
    tier: clamp(Math.floor(Number(e.tier) || 0), 0, 2),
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

const refOf = (oppId, me) => sha(`battle-ref:${oppId}:${me}`).then((h) => h.slice(0, 24));

const initialized = new WeakSet();
export async function ensureBattleTable(db) {
  if (initialized.has(db)) return;
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS cafe_esports_battles (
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
    )`).bind(),
    db.prepare(`CREATE INDEX IF NOT EXISTS cafe_esports_battles_att ON cafe_esports_battles (attacker, day_key)`).bind(),
    db.prepare(`CREATE INDEX IF NOT EXISTS cafe_esports_battles_week ON cafe_esports_battles (week_key)`).bind(),
  ]);
  initialized.add(db);
}

async function mySnapshot(db, me) {
  const row = await db.prepare(`SELECT shop_name, state_json FROM cafe_tycoon_saves WHERE member_id = ?`).bind(me).first();
  if (!row) return null;
  const snap = teamSnapshot(row.state_json);
  return snap ? { ...snap, shop: row.shop_name } : null;
}

async function todayBattles(db, me, dayKey) {
  const res = await db.prepare(`SELECT defender FROM cafe_esports_battles WHERE attacker = ? AND day_key = ?`).bind(me, dayKey).all();
  return (res?.results || []).map((r) => r.defender);
}

/** 상대 후보: 최근 저장된 가게 중 선수 5명인 팀 (나 제외) */
async function candidates(db, me) {
  const res = await db.prepare(`SELECT member_id, shop_name, owner_name, state_json FROM cafe_tycoon_saves
    WHERE member_id != ? AND save_version >= 3
      AND json_valid(state_json) AND json_extract(state_json, '$.esports.founded') = 1
      AND json_array_length(state_json, '$.esports.players') >= ?
    ORDER BY updated_at DESC LIMIT ?`).bind(me, BATTLE.roster, BATTLE.candidates).all();
  const out = [];
  for (const r of res?.results || []) {
    const snap = teamSnapshot(r.state_json);
    if (snap) out.push({ id: r.member_id, shop: r.shop_name, owner: r.owner_name, ...snap });
  }
  return out;
}

/** 주간 순위: 공격 승 + 방어 승 */
export async function weeklyBattleRank(db, weekKey, me = null) {
  const res = await db.prepare(`SELECT m AS member_id, SUM(w) AS wins, SUM(g) AS games FROM (
      SELECT attacker AS m, win AS w, 1 AS g FROM cafe_esports_battles WHERE week_key = ?
      UNION ALL
      SELECT defender AS m, 1 - win AS w, 1 AS g FROM cafe_esports_battles WHERE week_key = ?
    ) GROUP BY m ORDER BY wins DESC, games ASC LIMIT ?`).bind(weekKey, weekKey, 50).all();
  const rows = res?.results || [];
  const names = new Map();
  if (rows.length) {
    const ids = rows.map((r) => r.member_id);
    const q = await db.prepare(`SELECT member_id, shop_name, state_json FROM cafe_tycoon_saves WHERE member_id IN (${ids.map(() => "?").join(",")})`).bind(...ids).all();
    for (const r of q?.results || []) names.set(r.member_id, { shop: r.shop_name, team: teamSnapshot(r.state_json)?.team || "" });
  }
  const list = rows.filter((r) => names.has(r.member_id)).map((r, i) => ({
    rank: i + 1, shop: names.get(r.member_id).shop, team: names.get(r.member_id).team,
    wins: Number(r.wins) || 0, games: Number(r.games) || 0, isMine: Boolean(me && r.member_id === me),
  }));
  const mine = list.find((r) => r.isMine) || null;
  return { top: list.slice(0, BATTLE.rankTop), mine };
}

async function opponentsFor(db, me, my, dayKey) {
  const fought = new Set(await todayBattles(db, me, dayKey));
  const pool = (await candidates(db, me)).filter((c) => !fought.has(c.id));
  // 내 전력과 가까운 순 (너무 쉬운 상대만 고르지 않게 위아래로 섞인다)
  pool.sort((a, b) => Math.abs(a.power - my.power) - Math.abs(b.power - my.power));
  const pick = pool.slice(0, BATTLE.offer);
  return Promise.all(pick.map(async (c) => ({
    ref: await refOf(c.id, me), shop: c.shop, owner: c.owner, team: c.team, color: c.color, tier: c.tier,
    tierName: TIER_NAMES[c.tier], banners: c.banners, power: c.power,
    chance: Math.round(battleWinChance(my.power, c.power) * 100),
  })));
}

/** POST action: battle-list · battle-fight (memberId 는 이미 해시된 값) */
export async function esportsBattleApi(db, me, body, now = Date.now(), rng = serverRng()) {
  await ensureBattleTable(db);
  const dayKey = battleDayKey(now);
  const weekKey = battleWeekKey(now);
  const my = await mySnapshot(db, me);
  if (!my) return { status: 409, data: { error: "no_team" } };
  if (body.action === "battle-list") {
    const [used, opponents, rank] = await Promise.all([todayBattles(db, me, dayKey), opponentsFor(db, me, my, dayKey), weeklyBattleRank(db, weekKey, me)]);
    return { status: 200, data: { ok: true, me: { team: my.team, power: my.power, tier: my.tier }, left: Math.max(0, BATTLE.perDay - used.length), opponents, rank, weekKey } };
  }
  if (body.action === "battle-fight") {
    if (typeof body.ref !== "string" || !/^[0-9a-f]{24}$/.test(body.ref)) return { status: 400, data: { error: "ref" } };
    const used = await todayBattles(db, me, dayKey);
    if (used.length >= BATTLE.perDay) return { status: 429, data: { error: "limit", left: 0 } };
    let target = null;
    for (const c of await candidates(db, me)) if ((await refOf(c.id, me)) === body.ref) { target = c; break; }
    if (!target) return { status: 404, data: { error: "gone" } };
    if (used.includes(target.id)) return { status: 409, data: { error: "again" } };
    const r = playBattle(my.power, target.power, rng);
    await db.prepare(`INSERT INTO cafe_esports_battles (day_key, week_key, attacker, defender, win, att_power, def_power, score, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(dayKey, weekKey, me, target.id, r.win ? 1 : 0, my.power, target.power, `${r.w}:${r.l}`, now).run();
    const reward = r.win ? BATTLE.reward[my.tier] || BATTLE.reward[0] : 0;
    const rank = await weeklyBattleRank(db, weekKey, me);
    return {
      status: 200,
      data: {
        ok: true, win: r.win, w: r.w, l: r.l, reward, left: Math.max(0, BATTLE.perDay - used.length - 1),
        me: { team: my.team, power: my.power }, opp: { shop: target.shop, team: target.team, color: target.color, power: target.power },
        rank,
      },
    };
  }
  return { status: 400, data: { error: "request" } };
}
