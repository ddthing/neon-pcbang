// e스포츠 유저 배틀: 서버 판정 비동기 대결 · 하루 3번 · 같은 상대 하루 한 번 · 주간 순위(공격 승 + 방어 승)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import { tycoonApi, memberHash, ensureTycoonTable } from "../lib/cafe-tycoon.mjs";
import { BATTLE, BATTLE_SCHEMA, teamSnapshot, playBattle, battleWeekKey, battleDayKey } from "../lib/cafe-esports-battle.mjs";

const tick = () => new Promise((r) => setTimeout(r, 0));
function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const db = {
    sqlite,
    prepare(sql) {
      return {
        bind(...values) {
          const st = () => sqlite.prepare(sql);
          return {
            // 한 틱씩 쉬어서 실제 D1처럼 요청이 서로 끼어들게 한다 (동시 요청 검사)
            async first() { await tick(); return st().get(...values) ?? null; },
            async all() { await tick(); return { results: st().all(...values) }; },
            async run() { await tick(); const i = st().run(...values); return { success: true, meta: { changes: Number(i.changes) } }; },
          };
        },
      };
    },
    async batch(stmts) { const out = []; for (const s of stmts) out.push(await s.run()); return out; },
  };
  return db;
}

const NOW = Date.UTC(2026, 11, 9, 3, 0); // 2026-12-09 (수) 12:00 KST
const req = (body) => new Request("https://x.test/api/tycoon", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
const call = async (db, member, body, now = NOW) => { const r = await tycoonApi(req({ member, ...body }), db, now); return { status: r.status, data: await r.json() }; };

const team = (skill, extra = {}) => ({ esports: { founded: true, name: "길모퉁이 펭귄즈", color: "mint", tier: 1, gear: { keyboard: 2, headset: 1 }, players: Array.from({ length: 5 }, () => ({ skill })), ...extra } });

async function addShop(db, shop, state, day = 80) {
  await ensureTycoonTable(db);
  const member = randomUUID();
  const id = await memberHash(member);
  await db.prepare(`INSERT INTO cafe_tycoon_saves (member_id, shop_name, owner_name, avatar, level, gold, hearts, day, season, reputation, total_earned, state_json, updated_at, save_version, equipped_title)
    VALUES (?, ?, '비밀사장', '000000', 10, 0, 30, ?, 'spring', 3, 1000, ?, ?, 3, '')`).bind(id, shop, day, JSON.stringify(state), NOW).run();
  return member;
}

test("배틀 계산: 팀 전력 = 선수 평균 + 장비 단계 합, 5명 미만이면 대결 불가, 주·날짜 키는 KST", () => {
  assert.equal(teamSnapshot(team(60), 80).power, 63);
  assert.equal(teamSnapshot({ esports: { founded: true, players: [{ skill: 99 }] } }, 80), null);
  assert.equal(teamSnapshot("{broken"), null);
  assert.equal(teamSnapshot(team(150, { tier: 2 }), 80).power, 102, "실력은 99까지만");
  assert.equal(battleWeekKey(NOW), "2026-12-07", "월요일");
  assert.equal(battleWeekKey(Date.UTC(2026, 11, 6, 16, 0)), "2026-12-07", "일요일 밤 0시(KST) 지나면 새 주");
  assert.equal(battleDayKey(Date.UTC(2026, 11, 8, 15, 30)), "2026-12-09");
  const r = playBattle(70, 60, () => 0.1);
  assert.deepEqual(r, { w: 2, l: 0, win: true });
});

test("유저 배틀 API: 상대 목록(내 가게·5명 미만 제외, 기기 ID 안 보임) → 대결 → 하루 3번·같은 상대 한 번", async () => {
  const db = makeDb();
  const mine = await addShop(db, "내 가게", { esports: { founded: false } });
  assert.equal((await call(db, mine, { action: "battle-list" })).data.error, "no_team", "팀이 없으면");
  db.sqlite.prepare("UPDATE cafe_tycoon_saves SET state_json = ? WHERE shop_name = '내 가게'").run(JSON.stringify(team(70)));
  const opps = [];
  for (let i = 0; i < 5; i++) opps.push(await addShop(db, `상대${i}`, team(50 + i * 5)));
  await addShop(db, "반쪽 팀", { esports: { founded: true, players: [{ skill: 90 }] } });
  const list = await call(db, mine, { action: "battle-list" });
  assert.equal(list.status, 200);
  assert.equal(list.data.left, BATTLE.perDay);
  assert.equal(list.data.opponents.length, BATTLE.offer);
  assert.ok(list.data.opponents.every((o) => /^[0-9a-f]{24}$/.test(o.ref) && o.shop.startsWith("상대")));
  assert.equal(list.data.opponents[0].shop, "상대4", "전력이 가까운 순");
  const raw = JSON.stringify(list.data);
  assert.ok(!raw.includes("비밀사장"), "사장 이름은 내보내지 않는다");
  for (const m of [mine, ...opps]) { assert.ok(!raw.includes(m)); assert.ok(!raw.includes(await memberHash(m))); }
  // 대결
  const ref = list.data.opponents[0].ref;
  const f1 = await call(db, mine, { action: "battle-fight", ref });
  assert.equal(f1.status, 200);
  assert.ok(f1.data.w === 2 || f1.data.l === 2);
  assert.equal(f1.data.left, 2);
  assert.equal(f1.data.reward, f1.data.win ? BATTLE.reward[1] : 0);
  assert.equal((await call(db, mine, { action: "battle-fight", ref })).data.error, "again");
  const list2 = await call(db, mine, { action: "battle-list" });
  assert.ok(!list2.data.opponents.some((o) => o.shop === f1.data.opp.shop), "오늘 싸운 상대는 목록에서 빠진다");
  await call(db, mine, { action: "battle-fight", ref: list2.data.opponents[0].ref });
  await call(db, mine, { action: "battle-fight", ref: list2.data.opponents[1].ref });
  const over = await call(db, mine, { action: "battle-fight", ref: list2.data.opponents[2].ref });
  assert.equal(over.status, 429);
  assert.equal(over.data.error, "limit");
  // 다음 날이면 다시 3번
  assert.equal((await call(db, mine, { action: "battle-list" }, NOW + 86_400_000)).data.left, 3);
  assert.equal((await call(db, mine, { action: "battle-fight", ref: "zz" })).status, 400);
  assert.equal((await call(db, mine, { action: "battle-fight", ref: "a".repeat(24) })).data.error, "gone", "보여 준 적 없는 ref");
});

test("주간 순위: 공격 승 + 방어 승, 다른 주는 따로", async () => {
  const db = makeDb();
  const strong = await addShop(db, "강팀", team(95));
  const weak = await addShop(db, "약팀", team(5));
  const mid = await addShop(db, "중간", team(50));
  // 약팀이 강팀에 도전해서 짐 → 강팀 방어 1승
  const l = await call(db, weak, { action: "battle-list" });
  const toStrong = l.data.opponents.find((o) => o.shop === "강팀");
  const f = await call(db, weak, { action: "battle-fight", ref: toStrong.ref });
  assert.equal(f.data.win, false, "전력 차 90이면 사실상 못 이김");
  const s = await call(db, strong, { action: "battle-list" });
  const toMid = s.data.opponents.find((o) => o.shop === "중간");
  await call(db, strong, { action: "battle-fight", ref: toMid.ref });
  const r = (await call(db, strong, { action: "battle-list" })).data.rank;
  assert.equal(r.top[0].shop, "강팀");
  assert.equal(r.top[0].wins, 2, "공격 1승 + 방어 1승");
  assert.equal(r.mine.rank, 1);
  assert.equal(r.top[0].team, "길모퉁이 펭귄즈");
  const nextWeek = (await call(db, strong, { action: "battle-list" }, NOW + 7 * 86_400_000)).data.rank;
  assert.equal(nextWeek.top.length, 0);
  void mid;
});

test("배틀 테이블 마이그레이션은 코드 스키마와 같다", () => {
  const sql = readFileSync(new URL("../drizzle/0019_esports_battle.sql", import.meta.url), "utf8");
  const code = readFileSync(new URL("../lib/cafe-esports-battle.mjs", import.meta.url), "utf8");
  for (const col of ["day_key", "week_key", "attacker", "defender", "win", "att_power", "def_power", "score", "created_at"]) {
    assert.match(sql, new RegExp(`\\b${col}\\b`));
    assert.match(code, new RegExp(`\\b${col}\\b`));
  }
  const db = new DatabaseSync(":memory:");
  db.exec(sql);
});

test("유저 배틀 화면·상금: e스포츠 팀 카드에 배틀 칸, 상금은 장부 밖 수입으로 (최대 1,000G)", async () => {
  const { createCleanState } = await import("../public/tycoon-engine.mjs");
  const { applyBattleReward } = await import("../public/tycoon-esports.mjs");
  const s = createCleanState();
  const g0 = s.gold;
  assert.equal(applyBattleReward(s, 200), 200);
  assert.equal(s.gold, g0 + 200);
  assert.ok(s.ledger.outsideLog.some((x) => x.label === "e스포츠 유저 배틀 상금" && x.amt === 200));
  assert.equal(applyBattleReward(s, 999999), 1000);
  assert.equal(applyBattleReward(s, -5), 0);
  const ui = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(ui, /card\.append\(battleSection\(e\)\);/);
  assert.match(ui, /await syncCloud\("save"\); \/\/ 서버는 마지막 저장 기준으로 판정한다/);
  assert.match(ui, /tycoonPost\(\{ action: "battle-fight", ref \}\)|battleCall\(\{ action: "battle-fight", ref \}\)/);
});

test("유저 배틀 보안: 동시에 10번 보내도 하루 3번·같은 상대 한 번만 기록된다", async () => {
  const db = makeDb();
  const mine = await addShop(db, "내 가게", team(70));
  for (let i = 0; i < 5; i++) await addShop(db, `상대${i}`, team(60 + i));
  const list = await call(db, mine, { action: "battle-list" });
  const ref = list.data.opponents[0].ref;
  const same = await Promise.all(Array.from({ length: 10 }, () => call(db, mine, { action: "battle-fight", ref })));
  assert.equal(same.filter((r) => r.data.ok).length, 1, "같은 상대는 한 번");
  const refs = list.data.opponents.map((o) => o.ref);
  const l2 = await call(db, mine, { action: "battle-list" });
  const many = await Promise.all([...l2.data.opponents, ...l2.data.opponents].map((o) => call(db, mine, { action: "battle-fight", ref: o.ref })));
  assert.equal(many.filter((r) => r.data.ok).length, 2, "남은 2번만");
  assert.equal(db.sqlite.prepare("SELECT COUNT(*) c FROM cafe_esports_battles").get().c, 3);
  void refs;
});

test("유저 배틀 보안: 조작한 저장은 진행도만큼만 (실력 ≤ 잠재력, 리그 단계는 일차, 14일 전 가게는 제외)", () => {
  const forged = team(99, { tier: 2, players: Array.from({ length: 5 }, () => ({ skill: 99, potential: 99 })) });
  assert.equal(teamSnapshot(forged, 5), null, "14일 전 가게는 배틀에 안 나온다");
  const d20 = teamSnapshot(forged, 20);
  assert.equal(d20.tier, 0, "20일차에 프로 리그일 수 없다");
  assert.equal(d20.power, BATTLE.tierSkillCap[0] + 3, "아마추어 상한 65 + 장비 3");
  assert.equal(teamSnapshot(forged, 50).tier, 1);
  assert.equal(teamSnapshot(forged, 80).power, 102);
  const overPot = team(0, { players: Array.from({ length: 5 }, () => ({ skill: 90, potential: 40 })) });
  assert.equal(teamSnapshot(overPot, 80).power, 43, "실력은 잠재력까지만");
  const six = team(50, { players: Array.from({ length: 6 }, () => ({ skill: 50 })) });
  assert.equal(teamSnapshot(six, 80), null, "선수 6명 저장은 무시");
});

test("주간 순위: 같은 공격자에게 여러 번 이긴 방어는 1승만 (부계정 방어 승 쌓기 방지)", async () => {
  const db = makeDb();
  const main = await addShop(db, "본계정", team(99, { tier: 2 }));
  const alt = await addShop(db, "부계정", team(5));
  for (let day = 0; day < 3; day++) {
    const now = NOW + day * 86_400_000;
    const l = await call(db, alt, { action: "battle-list" }, now);
    await call(db, alt, { action: "battle-fight", ref: l.data.opponents.find((o) => o.shop === "본계정").ref }, now);
  }
  const r = (await call(db, main, { action: "battle-list" }, NOW + 2 * 86_400_000)).data.rank;
  assert.equal(r.top.find((x) => x.shop === "본계정").wins, 1);
});

test("배틀 표 스키마: 0019 + 0020 마이그레이션 = 코드 스키마 (유일 색인·오늘 상대 표·저장 시각 색인)", () => {
  const db = new DatabaseSync(":memory:");
  db.exec("CREATE TABLE cafe_tycoon_saves (member_id TEXT PRIMARY KEY, updated_at INTEGER)");
  db.exec(readFileSync(new URL("../drizzle/0019_esports_battle.sql", import.meta.url), "utf8"));
  db.exec("INSERT INTO cafe_esports_battles (day_key, week_key, attacker, defender, win, att_power, def_power, score, created_at) VALUES ('d','w','a','b',1,1,1,'2:0',1),('d','w','a','b',1,1,1,'2:0',2)");
  db.exec(readFileSync(new URL("../drizzle/0020_esports_battle_guard.sql", import.meta.url), "utf8"));
  assert.equal(db.prepare("SELECT COUNT(*) c FROM cafe_esports_battles").get().c, 1, "중복은 하나만 남기고 유일 색인");
  const names = (t) => db.prepare(`SELECT name FROM sqlite_master WHERE type = ?`).all(t).map((r) => r.name).sort();
  const migrated = [...names("table"), ...names("index")].filter((n) => !n.startsWith("sqlite_") && n !== "cafe_esports_battles_att");
  const code = new DatabaseSync(":memory:");
  code.exec("CREATE TABLE cafe_tycoon_saves (member_id TEXT PRIMARY KEY, updated_at INTEGER)");
  for (const sql of BATTLE_SCHEMA) code.exec(sql);
  const n2 = (t) => code.prepare(`SELECT name FROM sqlite_master WHERE type = ?`).all(t).map((r) => r.name).sort();
  assert.deepEqual([...n2("table"), ...n2("index")].filter((n) => !n.startsWith("sqlite_")), migrated);
});

test("유저 배틀 성능: 상대 후보는 최근 저장 200곳만 읽는다 (저장 시각 색인)", () => {
  const db = new DatabaseSync(":memory:");
  db.exec(`CREATE TABLE cafe_tycoon_saves (member_id TEXT PRIMARY KEY, shop_name TEXT, day INTEGER, state_json TEXT, updated_at INTEGER, save_version INTEGER, first_saved_at INTEGER NOT NULL DEFAULT 0)`);
  for (const sql of BATTLE_SCHEMA) db.exec(sql);
  const code = readFileSync(new URL("../lib/cafe-esports-battle.mjs", import.meta.url), "utf8");
  const sql = code.match(/SELECT member_id, shop_name, day, state_json FROM \(([\s\S]*?)LIMIT \?`/)[0].replace(/`$/, "");
  const plan = db.prepare("EXPLAIN QUERY PLAN " + sql).all(14, 0, 200, "x", 5, 60).map((r) => r.detail).join(" | ");
  assert.match(plan, /cafe_tycoon_saves_updated/);
  assert.doesNotMatch(plan, /TEMP B-TREE/);
});

test("유저 배틀 부계정 차단: 서버 첫 저장 3일 미만 가게는 도전 못 하고 상대 후보에도 안 나온다 (기존 가게는 통과)", async () => {
  const db = makeDb();
  const old = await addShop(db, "오래된 가게", team(60));
  const fresh = await addShop(db, "새 부계정", team(60));
  const idFresh = await memberHash(fresh);
  await db.prepare(`UPDATE cafe_tycoon_saves SET first_saved_at = ? WHERE member_id = ?`).bind(NOW - 86_400_000, idFresh).run();
  const blocked = await call(db, fresh, { action: "battle-list" });
  assert.equal(blocked.status, 409);
  assert.equal(blocked.data.error, "new_shop");
  const list = await call(db, old, { action: "battle-list" });
  assert.equal(list.status, 200);
  assert.ok(!list.data.opponents.some((o) => o.shop === "새 부계정"), "새 가게는 상대 후보에서 빠진다");
  // 3일이 지나면 둘 다 풀린다
  const later = NOW + 2 * 86_400_000 + 1000;
  assert.equal((await call(db, fresh, { action: "battle-list" }, later)).status, 200);
  assert.ok((await call(db, old, { action: "battle-list" }, later + 1)).data.opponents.some((o) => o.shop === "새 부계정"));
});

test("유저 배틀 부계정 차단: 첫 저장 시각은 처음 저장할 때만 적히고 이후 저장에선 그대로", async () => {
  const code = readFileSync(new URL("../lib/cafe-tycoon.mjs", import.meta.url), "utf8");
  const upsert = code.slice(code.indexOf("INSERT INTO cafe_tycoon_saves ("), code.indexOf(".run();", code.indexOf("INSERT INTO cafe_tycoon_saves (")));
  assert.match(upsert, /season_key, season_base, first_saved_at/);
  const onConflict = upsert.slice(upsert.indexOf("ON CONFLICT"));
  assert.doesNotMatch(onConflict, /first_saved_at\s*=/, "덮어쓰지 않는다");
  const mig = readFileSync(new URL("../drizzle/0021_battle_first_saved.sql", import.meta.url), "utf8");
  assert.match(mig, /ADD COLUMN first_saved_at INTEGER NOT NULL DEFAULT 0/);
  const ui = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(ui, /new_shop:/);
  assert.match(ui, /if \(cloudNewer\) \{[\s\S]{0,200}cloud_newer/, "다른 기기 저장이 더 최신이면 배틀을 막는다");
});
