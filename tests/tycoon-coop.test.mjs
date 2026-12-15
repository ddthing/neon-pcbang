// 서버 공동 목표 (축 14-8): 기간·기여 기록·구간 보상(무임승차)·서버 상한·도달 구간 고정
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import {
  COOP_GOALS, coopGoalAt, coopMenuOpen, recordCoopSale, claimCoopStages, normalizeCoopView, kstDayStart, coopDaysLeft,
} from "../public/tycoon-coop.mjs";
import { clampContribution, coopPayload, recordCoopContribution, COOP_LIMITS } from "../lib/cafe-coop.mjs";
import { tycoonApi, ensureTycoonTable } from "../lib/cafe-tycoon.mjs";
import { createCleanState, RECIPES } from "../public/tycoon-engine.mjs";
import { ensureMeta, TITLES, titleCondition } from "../public/tycoon-achievements.mjs";
import { TITLE_IDS } from "../lib/tycoon-title-ids.mjs";
import { DEX_TITLE_EXCLUDE } from "../public/tycoon-collection-data.mjs";
import { RECIPE_CATEGORY } from "../public/tycoon-snackbar.mjs";

const XMAS = COOP_GOALS.find((g) => g.id === "2026-xmas");
const at = (date, hh = 12) => kstDayStart(date) + hh * 3_600_000;

function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  const db = {
    prepare(sql) {
      const st = sqlite.prepare(sql);
      const isSelect = /^\s*(?:SELECT|WITH)\b/i.test(sql);
      const bound = (...v) => ({
        _isSelect: isSelect,
        async first() { return st.get(...v) ?? null; },
        async all() { return { results: st.all(...v) }; },
        async run() { const i = st.run(...v); return { success: true, meta: { changes: Number(i.changes) } }; },
      });
      return { ...bound(), bind: (...v) => bound(...v) };
    },
    async batch(list) {
      const out = [];
      for (const s of list) out.push(s._isSelect ? await s.all() : await s.run());
      return out;
    },
  };
  // 실제 D1 처럼 마이그레이션을 먼저 깐다 (0023 공동 목표 표 포함)
  for (const f of readdirSync(new URL("../drizzle/", import.meta.url)).filter((x) => /^\d{4}_.*\.sql$/.test(x)).sort()) {
    sqlite.exec(readFileSync(new URL(`../drizzle/${f}`, import.meta.url), "utf8"));
  }
  sqlite.exec("DELETE FROM cafe_tycoon_meta WHERE key = 'play_reset_at'");
  return { sqlite, db };
}

test("공동 목표: 기간은 한국 날짜 12/18~12/31, 보상은 1/7까지", () => {
  assert.equal(coopGoalAt(at("2026-12-17", 23)), null);
  assert.equal(coopGoalAt(kstDayStart("2026-12-18")).phase, "active", "12/18 0시(KST)부터");
  assert.equal(coopGoalAt(at("2026-12-31", 23)).phase, "active");
  assert.equal(coopGoalAt(at("2027-01-01", 0)).phase, "claim");
  assert.equal(coopGoalAt(at("2027-01-07", 23)).phase, "claim");
  assert.equal(coopGoalAt(at("2027-01-08", 0)), null);
  assert.ok(coopMenuOpen("xmas_cake", at("2026-12-24")));
  assert.ok(!coopMenuOpen("xmas_cake", at("2027-01-02")), "끝나면 케이크는 닫힌다");
  assert.equal(coopDaysLeft(XMAS, at("2026-12-31")), 1);
  assert.equal(coopDaysLeft(XMAS, at("2026-12-18")), 14);
});

test("공동 목표: 크리스마스 케이크는 한정 디저트이고 목표 메뉴와 같다", () => {
  const cake = RECIPES.find((r) => r.id === "xmas_cake");
  assert.ok(cake && cake.unlockCost === 0 && cake.limited?.real === "coop");
  assert.equal(XMAS.recipeId, cake.id);
  assert.equal(RECIPE_CATEGORY.xmas_cake, "dessert");
});

test("공동 목표: 기간에 목표 메뉴를 팔 때만 기여 +1 (새 매장을 열어도 남는 meta)", () => {
  const s = createCleanState();
  ensureMeta(s);
  assert.equal(recordCoopSale(s, "xmas_cake", at("2026-12-10")), 0, "기간 전");
  assert.equal(recordCoopSale(s, "cup_ramen", at("2026-12-20")), 0, "다른 메뉴");
  assert.equal(recordCoopSale(s, "xmas_cake", at("2026-12-20")), 1);
  assert.equal(recordCoopSale(s, "xmas_cake", at("2026-12-20")), 2);
  assert.equal(s.meta.coop["2026-xmas"], 2);
  assert.equal(recordCoopSale(s, "xmas_cake", at("2027-01-02")), 0, "보상 기간엔 안 센다");
});

test("공동 목표: 구간 보상은 기여 0이어도 받고(무임승차), 한 번만, 100%에 칭호", () => {
  const s = createCleanState();
  ensureMeta(s);
  const h0 = s.hearts;
  let fresh = claimCoopStages(s, { id: "2026-xmas", reached: 50 });
  assert.deepEqual(fresh.map((x) => x.pct), [25, 50]);
  assert.equal(s.hearts, h0 + 30 + 50);
  assert.equal(claimCoopStages(s, { id: "2026-xmas", reached: 50 }).length, 0, "두 번 주지 않는다");
  fresh = claimCoopStages(s, { id: "2026-xmas", reached: 100 });
  assert.deepEqual(fresh.map((x) => x.pct), [75, 100]);
  assert.ok(s.meta.unlocks.titles.includes("산타의 일손"));
  assert.equal(claimCoopStages(s, { id: "없는 목표", reached: 100 }).length, 0);
});

test("공동 목표: 칭호 「산타의 일손」은 게임·서버 목록에 있고 조건이 보이며 칭호 도감 분모에서 빠진다", () => {
  assert.ok(TITLES.some((t) => t.id === "산타의 일손"));
  assert.ok(TITLE_IDS.includes("산타의 일손"));
  assert.ok(DEX_TITLE_EXCLUDE.includes("산타의 일손"));
  assert.match(titleCondition("산타의 일손"), /공동 목표/);
});

test("공동 목표: 화면용 값은 도달 구간 아래로 내려가지 않는다", () => {
  const v = normalizeCoopView({ id: "2026-xmas", phase: "active", total: 100, target: 1000, reached: 50, mine: 3 });
  assert.equal(v.pct, 50, "활성 사장님이 늘어 목표치가 커져도 도달한 구간은 그대로");
  assert.equal(normalizeCoopView({ id: "x" }), null);
});

test("공동 목표 서버: 기여는 줄지 않고 실제 흐른 시간만큼만 는다", () => {
  const t = at("2026-12-20");
  // 첫 보고: 여유(burst)까지만 (12-11: 예전엔 목표 시작부터 흐른 시간을 쳐 줘 새 기기 ID 의 첫 저장이 상한을 통째로 받았다)
  assert.equal(clampContribution(XMAS, null, 20, t), 20);
  assert.equal(clampContribution(XMAS, null, 50, t), COOP_LIMITS.burst);
  assert.equal(clampContribution(XMAS, null, 1_000_000, t), COOP_LIMITS.burst);
  // 한 매장 상한
  const cap = XMAS.perPerson * COOP_LIMITS.maxPerPersonMult;
  assert.equal(clampContribution(XMAS, { amount: cap - 1, updated_at: t - 3_600_000 }, 1_000_000, t), cap);
  // 1분 뒤에 1,000개를 올려도 여유 + 분당 상한까지만
  const prev = { amount: 50, updated_at: t };
  assert.equal(clampContribution(XMAS, prev, 1000, t + 60_000), 50 + COOP_LIMITS.burst + COOP_LIMITS.perMinute);
  // 기기를 바꿔 0이 와도 줄지 않는다
  assert.equal(clampContribution(XMAS, prev, 0, t + 60_000), 50);
});

test("공동 목표 서버: 저장하면 기여가 쌓이고, 목표치 = 1인당 × max(최소, 활성), 도달 구간은 고정", async () => {
  const { db } = makeDb();
  await ensureTycoonTable(db);
  const t = at("2026-12-20");
  const save = (id, n, when) => recordCoopContribution(db, id, JSON.stringify({ meta: { coop: { "2026-xmas": n } } }), when);
  // 서버에 가게가 있어야 기여를 받는다 (first_saved_at 0 = 예전부터 있던 가게)
  const shop = db.prepare(`INSERT INTO cafe_tycoon_saves (member_id, shop_name, owner_name, state_json, updated_at, save_version, day, first_saved_at) VALUES (?, '가게', '사장님', '{}', ?, 3, ?, ?)`);
  await shop.bind("m1", t, 5, 0).run();
  await shop.bind("m2", t, 5, 0).run();
  // 첫 보고는 여유까지만, 그 뒤로는 흐른 시간만큼 (누적 보고라 따라잡는다)
  assert.equal(await save("m1", 200, t - 3_600_000), COOP_LIMITS.burst);
  assert.equal(await save("m2", 250, t - 3_600_000), COOP_LIMITS.burst);
  assert.equal(await save("m1", 200, t), 200);
  assert.equal(await save("m2", 250, t), 250);
  let p = await coopPayload(db, t, "m1");
  assert.equal(p.phase, "active");
  assert.equal(p.total, 450);
  assert.equal(p.target, XMAS.perPerson * XMAS.minActive, "저장한 매장이 적으면 최소 인원으로 잡는다");
  assert.equal(p.mine, 200);
  assert.equal(p.reached, 75, "450/600 = 75%");
  // 활성 사장님이 늘어 목표치가 커져도 도달한 75%는 그대로
  for (let i = 0; i < 28; i++) await shop.bind(`a${i}`, t, 5, t - 2 * 86_400_000).run();
  // 방금 만든 일회용 가게(첫 저장 하루 미만)나 1일차 가게는 활성 사장님으로 세지 않는다 (12-11)
  for (let i = 0; i < 40; i++) await shop.bind(`new${i}`, t, 31, t - 60_000).run();
  for (let i = 0; i < 40; i++) await shop.bind(`day1-${i}`, t, 1, 0).run();
  p = await coopPayload(db, t + 1000, "m2");
  assert.equal(p.active, 30);
  assert.equal(p.target, XMAS.perPerson * 30);
  assert.equal(p.reached, 75);
  // 방금 생긴 가게의 기여는 아직 받지 않는다 (새 기기 ID 를 찍어 내 목표를 채우던 문제), 30분 뒤부터 받는다
  assert.equal(await save("new0", 999_999, t + 2000), null);
  assert.equal(await save("ghost", 999_999, t + 2000), null, "서버에 가게가 없는 ID");
  assert.equal(await save("new0", 999_999, t + COOP_LIMITS.contribMinAgeMs), COOP_LIMITS.burst);
  // 기간 밖 저장은 기여를 받지 않는다
  assert.equal(await save("m3", 10, at("2027-01-02")), null);
  assert.equal(await coopPayload(db, at("2027-02-01")), null, "보상 기간도 끝나면 null");
});

test("공동 목표 서버: 저장 응답에 게이지가 실려 온다", async () => {
  const { db } = makeDb();
  const now = at("2026-12-22");
  const member = randomUUID();
  const req = new Request("https://motoongpc.com/api/tycoon", {
    method: "POST",
    headers: { "CF-Connecting-IP": "10.9.9.9", "Content-Type": "application/json" },
    body: JSON.stringify({ member, action: "save", shopName: "케이크", ownerName: "사장님", level: 1, day: 1, totalEarned: 0, newShop: true,
      stateJson: JSON.stringify({ version: 3, level: 1, day: 1, totalEarned: 0, meta: { coop: { "2026-xmas": 12 } } }) }),
  });
  const mk = () => new Request(req.url, { method: "POST", headers: req.headers, body: bodyText });
  const bodyText = await req.clone().text();
  const first = await (await tycoonApi(mk(), db, now, { linkSecret: "x".repeat(32) })).json();
  assert.equal(first.coop.id, "2026-xmas");
  assert.equal(first.coop.mine, 0, "방금 연 가게의 기여는 아직 받지 않는다");
  // 30분 뒤 저장부터 실린다
  const later = now + COOP_LIMITS.contribMinAgeMs;
  const res = await tycoonApi(new Request(req.url, { method: "POST", headers: req.headers,
    body: JSON.stringify({ ...JSON.parse(bodyText), newShop: undefined, baseAt: first.saved.updatedAt }) }), db, later, { linkSecret: "x".repeat(32) });
  const body = await res.json();
  assert.equal(res.status, 200);
  assert.equal(body.coop.mine, 12);
  assert.equal(body.coop.total, 12);
});

test("12-15 크리스마스 케이크는 복각하지 않고, 이벤트 전 판매 기록은 한 번 지운다", async () => {
  const { REAL_RERUN, limitedActive } = await import("../public/tycoon-menu.mjs");
  const { resetPreEventCake, normalizeV3 } = await import("../public/tycoon-save.mjs");
  assert.equal(REAL_RERUN.coop, undefined);
  assert.equal(REAL_RERUN.dongji, "winter", "다른 실제 날짜 메뉴 복각은 그대로");
  const cake = RECIPES.find((r) => r.id === "xmas_cake");
  if (!coopMenuOpen("xmas_cake")) assert.ok(!limitedActive(createCleanState(), cake), "기간 밖엔 닫힘");

  const a = createCleanState(); ensureMeta(a);
  a.meta.menuMastery = { xmas_cake: 40, ramen: 9 };
  resetPreEventCake(a);
  assert.equal(a.meta.menuMastery.xmas_cake, undefined, "이벤트 전 판매만 있으면 지운다");
  assert.equal(a.meta.menuMastery.ramen, 9);
  a.meta.menuMastery.xmas_cake = 3; // 플래그가 있으면 다시 지우지 않는다
  resetPreEventCake(a);
  assert.equal(a.meta.menuMastery.xmas_cake, 3);

  const b = createCleanState(); ensureMeta(b);
  b.meta.menuMastery = { xmas_cake: 50 }; b.meta.coop = { "2026-xmas": 7 };
  resetPreEventCake(b);
  assert.equal(b.meta.menuMastery.xmas_cake, 7, "이벤트 기간 판매 수만 남긴다");

  const raw = JSON.parse(JSON.stringify(createCleanState()));
  raw.meta = { ...(raw.meta || {}), menuMastery: { xmas_cake: 12 } };
  const s = normalizeV3(raw);
  assert.equal(s.meta.menuMastery.xmas_cake, undefined);
  assert.equal(s.meta.cakeReset2026, 1);
});
