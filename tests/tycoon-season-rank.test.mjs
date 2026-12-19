// 시즌제 랭킹 (컨텐츠 확장 계획 축 2): 매월 1일 0시(KST) 교체, 지난 시즌 순위 보관, 상위 10위 시즌 칭호
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

import { tycoonApi, seasonKeyAt, seasonEndsAt, seasonTitleFor } from "../lib/cafe-tycoon.mjs";
import { createCleanState } from "../public/tycoon-engine.mjs";
import { grantSeasonAwards, titleDef } from "../public/tycoon-achievements.mjs";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");

function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const db = {
    prepare(sql) {
      const statement = sqlite.prepare(sql);
      const bound = (...values) => ({
        async first() { return statement.get(...values) ?? null; },
        async all() { return { results: statement.all(...values) }; },
        async run() { const info = statement.run(...values); return { success: true, meta: { changes: Number(info.changes) } }; },
      });
      return { ...bound(), bind: (...values) => bound(...values) };
    },
    async batch(statements) {
      sqlite.exec("BEGIN");
      try {
        const out = [];
        for (const s of statements) out.push(await s.run());
        sqlite.exec("COMMIT");
        return out;
      } catch (e) { sqlite.exec("ROLLBACK"); throw e; }
    },
  };
  for (const f of readdirSync(new URL("../drizzle/", import.meta.url)).filter((f) => /^\d{4}_.*\.sql$/.test(f)).sort()) {
    sqlite.exec(read(`drizzle/${f}`));
  }
  return { sqlite, db };
}

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
const DEC = Date.UTC(2026, 11, 10, 3); // 2026-12-10 12:00 KST
const JAN = Date.UTC(2027, 0, 2, 3);

async function post(db, body, now) {
  const req = new Request("https://motoongpc.com/api/tycoon", { method: "POST", body: JSON.stringify(body) });
  return (await tycoonApi(req, db, now)).json();
}
const save = (db, member, earned, now, title = "", day = 3) => post(db, {
  member, action: "save", seenResetAt: 9e15, shopName: member === A ? "에이가게" : "비가게", ownerName: "사장님", avatar: "000000",
  level: 5, day, totalEarned: earned,
  stateJson: JSON.stringify({ version: 3, totalEarned: earned, level: 5, day, equippedTitle: title }),
}, now);

test("season key and end follow KST months", () => {
  assert.equal(seasonKeyAt(Date.UTC(2026, 10, 30, 14, 59)), "2026-11"); // 11-30 23:59 KST
  assert.equal(seasonKeyAt(Date.UTC(2026, 10, 30, 15, 0)), "2026-12"); // 12-01 00:00 KST
  assert.equal(seasonEndsAt(DEC), Date.UTC(2026, 11, 31, 15, 0));
  assert.equal(seasonTitleFor("2026-12", 1), "2026년 12월 시즌 1위");
  assert.equal(seasonTitleFor("2026-12", 3), "2026년 12월 시즌 TOP 3");
  assert.equal(seasonTitleFor("2026-12", 10), "2026년 12월 시즌 TOP 10");
  assert.equal(seasonTitleFor("2026-12", 11), null);
});

test("season ranking counts only this season's earnings and rolls over with saved results", async () => {
  const { sqlite, db } = makeDb();
  // 시즌제 배포 전에 쌓인 매출은 첫 시즌에 세지 않는다
  sqlite.prepare(`INSERT INTO cafe_tycoon_saves (member_id, shop_name, owner_name, avatar, level, gold, hearts, day, season, reputation, total_earned, state_json, updated_at, save_version, equipped_title)
    VALUES ('old', '옛가게', '사장님', '000000', 9, 0, 0, 9, 'spring', 3, 40000, '{"version":3}', 1, 3, '')`).run();

  assert.equal((await save(db, A, 1000, DEC)).ok, true);
  await save(db, B, 500, DEC);
  await save(db, A, 3000, DEC + 1000);
  const dec = await post(db, { member: A, action: "rankings" }, DEC + 2000);
  assert.equal(dec.season.key, "2026-12");
  assert.deepEqual(dec.season.rankings.map((r) => [r.shop_name, r.season_earned, r.isMine]), [["에이가게", 3000, true], ["비가게", 500, false]]);
  assert.ok(dec.season.rankings.every((r) => !("member_id" in r)));
  assert.deepEqual(dec.season.awards, []);

  // 1월: 첫 요청이 12월 순위를 굳히고 기준점을 다시 잡는다
  const jan = await post(db, { member: A, action: "load" }, JAN);
  assert.equal(jan.season.key, "2027-01");
  assert.deepEqual(jan.season.rankings, []);
  assert.deepEqual(jan.season.awards, [{ season: "2026-12", rank: 1, total: 2, title: "2026년 12월 시즌 1위" }]);
  const rows = sqlite.prepare("SELECT member_id, earned, rank FROM cafe_season_results ORDER BY rank").all();
  assert.deepEqual(rows.map((r) => [r.earned, r.rank]), [[3000, 1], [500, 2]]);
  // 두 번 불러도 결과는 그대로
  await post(db, { member: B, action: "rankings" }, JAN + 1000);
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM cafe_season_results").get().n, 2);

  await save(db, A, 3500, JAN + 2000);
  const jan2 = await post(db, { member: B, action: "rankings" }, JAN + 3000);
  assert.deepEqual(jan2.season.rankings.map((r) => [r.shop_name, r.season_earned]), [["에이가게", 500]]);
  assert.deepEqual(jan2.season.awards, [{ season: "2026-12", rank: 2, total: 2, title: "2026년 12월 시즌 TOP 3" }]);
});

test("season titles reach the ranking only for the shop that earned them, and new stores restart the base", async () => {
  const { sqlite, db } = makeDb();
  await save(db, A, 3000, DEC);
  await save(db, B, 500, DEC);
  await post(db, { member: A, action: "rankings" }, JAN);
  await save(db, A, 3100, JAN + 10, "2026년 12월 시즌 1위");
  await save(db, B, 600, JAN + 10, "2026년 12월 시즌 1위"); // 남의 칭호를 달고 와도
  const titles = Object.fromEntries(sqlite.prepare("SELECT shop_name, equipped_title FROM cafe_tycoon_saves").all().map((r) => [r.shop_name, r.equipped_title]));
  assert.equal(titles["에이가게"], "2026년 12월 시즌 1위");
  assert.equal(titles["비가게"], "");

  // 새 매장(일차가 1로, 누적 매출이 기준점 아래로) → 새 매장 매출을 이번 시즌에 그대로 센다
  await save(db, A, 200, JAN + 20, "", 1);
  const r = await post(db, { member: A, action: "rankings" }, JAN + 30);
  assert.equal(r.season.rankings.find((x) => x.isMine).season_earned, 200);
});

test("client grants season titles once, with a tier by rank", () => {
  const s = createCleanState();
  const awards = [{ season: "2026-12", rank: 1, title: "2026년 12월 시즌 1위" }, { season: "2026-11", rank: 7, title: "2026년 11월 시즌 TOP 10" }];
  assert.deepEqual(grantSeasonAwards(s, awards).map((a) => a.title), ["2026년 12월 시즌 1위", "2026년 11월 시즌 TOP 10"]);
  assert.deepEqual(grantSeasonAwards(s, awards), []);
  assert.ok(s.meta.unlocks.titles.includes("2026년 12월 시즌 1위"));
  assert.equal(titleDef("2026년 12월 시즌 1위").tier, "legendary");
  assert.equal(titleDef("2026년 12월 시즌 TOP 3").tier, "rare");
  assert.equal(titleDef("2026년 11월 시즌 TOP 10").tier, "normal");
  // 이상한 값은 무시
  assert.deepEqual(grantSeasonAwards(s, [{ season: "x", rank: 1, title: "아무 칭호" }, null]), []);
});
