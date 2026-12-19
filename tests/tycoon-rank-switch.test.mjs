// 12-19 문의 「2호점에서 1호점으로 옮겼더니 랭킹이 내려감」: 실제 서버 저장 처리(tycoonApi)로 가게를 옮겨 다녀도
// 랭킹 매출, 일차, 시즌 매출이 줄지 않는지 본다. 부풀리기는 예전처럼 시간만큼만 오른다.
import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import { tycoonApi } from "../lib/cafe-tycoon.mjs";
import { createCleanState, ZONES, startNewStore } from "../public/tycoon-engine.mjs";
import { serializeSave } from "../public/tycoon-save.mjs";
import { openBranch, switchBranch, ownerTotalEarned } from "../public/tycoon-branches.mjs";

const ROOT = new URL("../", import.meta.url);
function makeWorld() {
  const sqlite = new DatabaseSync(":memory:");
  const db = { prepare(sql) { const st = sqlite.prepare(sql); const isSel = /^\s*(?:SELECT|WITH)\b/i.test(sql);
    const b = (...v) => ({ _isSelect: isSel, async first() { return st.get(...v) ?? null; }, async all() { return { results: st.all(...v) }; },
      async run() { const i = st.run(...v); return { success: true, meta: { changes: Number(i.changes) } }; } });
    return { ...b(), bind: (...v) => b(...v) }; },
  async batch(sts) { sqlite.exec("BEGIN"); try { const r = []; for (const s of sts) r.push(s._isSelect ? await s.all() : await s.run()); sqlite.exec("COMMIT"); return r; } catch (e) { sqlite.exec("ROLLBACK"); throw e; } } };
  for (const f of readdirSync(new URL("drizzle/", ROOT)).filter((f) => /^\d{4}_.*\.sql$/.test(f)).sort()) sqlite.exec(readFileSync(new URL(`drizzle/${f}`, ROOT), "utf8"));
  sqlite.exec("DELETE FROM cafe_tycoon_meta WHERE key = 'play_reset_at'");
  const member = "11111111-2222-4333-8444-555555555555";
  const w = { now: Date.UTC(2026, 10, 1, 3), baseAt: null, ip: 0 };
  w.post = async (body) => {
    const req = new Request("https://motoongpc.com/api/tycoon", { method: "POST", headers: { "CF-Connecting-IP": `10.0.${(w.ip >> 8) & 255}.${w.ip++ & 255}`, "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const res = await tycoonApi(req, db, w.now, { linkSecret: "cd".repeat(32) });
    return { status: res.status, body: await res.json() };
  };
  w.save = async (st) => {
    w.now += 60_000;
    const r = await w.post({ member, action: "save", shopName: st.shopName, ownerName: "o", avatar: "000000", level: st.level, gold: Math.min(st.gold, 9e7), hearts: 1,
      day: st.day, season: "spring", reputation: 4, totalEarned: ownerTotalEarned(st), stateJson: serializeSave(st), caps: ["branches", "branches4"], seenResetAt: 9e15,
      ...(w.baseAt ? { baseAt: w.baseAt } : {}) });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    w.baseAt = r.body.saved.updatedAt;
  };
  w.row = () => sqlite.prepare("SELECT day, total_earned AS te, total_earned - season_base AS season FROM cafe_tycoon_saves").get();
  return w;
}
/** 1호점을 perDay G씩 120일 키운다 (100일째에 12월 시즌이 시작) */
async function veteran(w, perDay) {
  const s = createCleanState({ dayPhase: "prep" });
  s.unlockedZones = ZONES.map((z) => z.id);
  s.meta.shopRank = { id: "landmark", reached: { alley: 1, town: 3, hotspot: 10, landmark: 30 } };
  for (let d = 1; d <= 120; d++) {
    s.day = d; s.totalEarned = perDay * d; s.meta.stats.earned = s.totalEarned;
    await w.save(s);
    if (d === 100) { w.now = Date.UTC(2026, 11, 1, 3); await w.post({ member: "11111111-2222-4333-8444-555555555555", action: "rankings" }); }
  }
  return s;
}

test("2호점이 크게 번 뒤 1호점으로 돌아와도 랭킹, 일차, 시즌 매출이 그대로 (문의 재현)", async () => {
  const w = makeWorld();
  let s = await veteran(w, 15_000);
  s.gold = 1e6;
  assert.ok(openBranch(s, { district: "academy" }).ok);
  s = switchBranch(s, "b2").state; await w.save(s);
  for (let d = 0; d < 10; d++) { s.day += 1; s.totalEarned += 40_000; s.branches[0].shop.totalEarned += 9_000; await w.save(s); }
  const before = w.row();
  assert.equal(before.te, ownerTotalEarned(s));
  s = switchBranch(s, "b1").state; await w.save(s);
  const after = w.row();
  assert.equal(after.te, before.te, "예전엔 229만 G가 16만 G로 떨어졌다");
  assert.equal(after.day, before.day, "예전엔 일차도 130일에서 4일로");
  assert.equal(after.season, before.season);
});

test("가게 4곳을 40일 동안 매일 옮겨 다녀도 랭킹이 한 번도 줄지 않고, 가게를 닫아도 닫은 가게 매출이 남는다", async () => {
  const w = makeWorld();
  let s = await veteran(w, 22_000);
  s.gold = 1e7;
  for (const district of ["academy", "campus", "office"]) {
    for (const b of s.branches || []) { b.shop.unlockedZones = ZONES.map((z) => z.id); b.shop.shopMeta.shopRank = { id: "hotspot", reached: { alley: 1, hotspot: 1 } }; }
    assert.ok(openBranch(s, { district }).ok);
  }
  await w.save(s);
  let last = w.row().te;
  for (let d = 0; d < 40; d++) {
    s = switchBranch(s, s.branches[d % s.branches.length].id).state; await w.save(s);
    assert.ok(w.row().te >= last, `${d}일째 옮길 때 줄어듦`); last = w.row().te;
    s.day += 1; s.totalEarned += 30_000; for (const b of s.branches) b.shop.totalEarned += 15_000; await w.save(s);
    assert.ok(w.row().te >= last); last = w.row().te;
  }
  assert.equal(w.row().te, ownerTotalEarned(s));
  while ((s.branches || []).length) { s = startNewStore(s, { dayPhase: "prep" }); await w.save(s); }
  assert.equal(w.row().te, ownerTotalEarned(s), "가게를 닫아 하나만 남아도 닫은 가게 매출은 랭킹에 남는다");
  s = startNewStore(s, { dayPhase: "prep" }); await w.save(s);
  assert.deepEqual([w.row().te, w.row().day, w.row().season], [0, 1, 0], "마지막 가게를 닫으면 새 매장은 0부터");
});

test("가짜 가게나 가짜 닫은 가게 매출로는 예전처럼 시간만큼만 오른다", async () => {
  const w = makeWorld();
  const s = await veteran(w, 22_000);
  const start = w.row().te;
  const fake = JSON.parse(JSON.stringify(s));
  fake.activeBranch = "b1";
  fake.branches = [{ id: "b2", openedDay: 1, awayDays: 0, awayEarned: 1, shop: { totalEarned: 5e8 } }];
  fake.meta.closedEarned = 5e8;
  await w.save(fake);
  w.now += 3_600_000; await w.save(fake);
  assert.ok(w.row().te <= start + 4 * 40_000, `${w.row().te}`);
});
