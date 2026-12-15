// 축 14-5 도감 완성 보상: 단골·메뉴·칭호 도감 완성률, 단계 보상(50% 칭호 · 100% 전설 칭호 + 완성 기념 액자), 실제 날짜 한정 메뉴 복각.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCleanState, closeStoreVoluntarily, RECIPES, TOWN_CHARACTERS, FURNITURE_CATALOG, isFurnitureUnlocked } from "../public/tycoon-engine.mjs";
import { TITLES, evaluateAchievements } from "../public/tycoon-achievements.mjs";
import { serializeSave, migrateSave } from "../public/tycoon-save.mjs";
import { limitedActive } from "../public/tycoon-menu.mjs";
import {
  DEX_BOOKS, DEX_STAGES, DEX_TITLES, DEX_TITLE_EXCLUDE, DEX_FURNITURE, dexSummary, dexProgress, dexEntries, dexTitlePool, evaluateCollections, stageNeed,
} from "../public/tycoon-collection.mjs";
import { TITLE_IDS } from "../lib/tycoon-title-ids.mjs";

const befriend = (s, n) => { for (const c of TOWN_CHARACTERS.slice(0, n)) s.friendships[c.id] = { hearts: 3 }; };

test("dex: three books counted from persistent records, unreachable titles left out", () => {
  const s = createCleanState();
  s.friendships ??= {};
  const sum = dexSummary(s);
  assert.deepEqual(sum.map((d) => d.id), ["regular", "menu", "title"]);
  assert.equal(dexProgress(s, "regular").total, TOWN_CHARACTERS.length);
  assert.equal(dexProgress(s, "menu").total, RECIPES.filter((r) => r.limited?.real !== "coop").length);
  const pool = dexTitlePool().map((t) => t.id);
  for (const id of DEX_TITLE_EXCLUDE) assert.ok(!pool.includes(id), id);
  for (const t of DEX_TITLES) assert.ok(!pool.includes(t.id), t.id);
  assert.equal(pool.length, TITLES.length - DEX_TITLE_EXCLUDE.length - DEX_TITLES.length);
  assert.equal(dexProgress(s, "title").got, 1, "초보 사장님은 처음부터 있다");
  assert.deepEqual(DEX_STAGES, [50, 100]);
  assert.equal(stageNeed(14, 50), 7);
  // 도감 칭호는 랭킹 칭호 명단에도 있다 (서버가 떨어뜨리지 않게)
  for (const t of DEX_TITLES) assert.ok(TITLE_IDS.includes(t.id), t.id);
  assert.equal(DEX_TITLES.length, DEX_BOOKS.length * DEX_STAGES.length);
});

test("dex: 50% gives a title once, 100% adds a legendary title and the completion frame", () => {
  const s = createCleanState();
  s.friendships ??= {};
  befriend(s, 6);
  assert.deepEqual(evaluateCollections(s), []);
  befriend(s, 7);
  s.events = [];
  const g = evaluateCollections(s);
  assert.deepEqual(g.map((x) => [x.book, x.pct, x.title]), [["regular", 50, "동네 반장"]]);
  assert.ok(s.meta.unlocks.titles.includes("동네 반장"));
  assert.match(s.events[0].text, /단골 도감 50% 달성/);
  assert.deepEqual(evaluateCollections(s), [], "받은 단계는 다시 주지 않는다");
  assert.equal(isFurnitureUnlocked(s, "dex_regular"), false);
  befriend(s, TOWN_CHARACTERS.length);
  const g2 = evaluateCollections(s);
  assert.deepEqual(g2.map((x) => [x.pct, x.title, x.frame]), [[100, "골목 터줏대감", "dex_regular"]]);
  assert.equal(isFurnitureUnlocked(s, "dex_regular"), true);
  const frame = FURNITURE_CATALOG.find((f) => f.id === "dex_regular");
  assert.equal(frame.cost, 0);
  assert.equal(frame.limit, 1);
  assert.equal(DEX_FURNITURE.length, 3);
  // 메뉴 도감: 한 번이라도 판 메뉴
  for (const r of RECIPES.slice(0, Math.ceil(RECIPES.length / 2))) (s.meta.menuMastery ??= {})[r.id] = 1;
  evaluateAchievements(s);
  assert.ok(s.meta.unlocks.titles.includes("맛 탐험가"), "업적 판정 때 같이 돈다");
});

test("dex: records survive save/load and closing the store", () => {
  let s = createCleanState();
  s.friendships ??= {};
  befriend(s, 7);
  (s.meta.menuMastery ??= {}).cup_ramen = 3;
  evaluateCollections(s);
  s = migrateSave(JSON.parse(serializeSave(s))).state;
  assert.deepEqual(s.meta.dex.regular, [50]);
  const next = closeStoreVoluntarily(s, { shopName: "새 가게" });
  assert.equal(dexProgress(next, "regular").got, 7);
  assert.equal(dexEntries(next, "menu").find((e) => e.id === "cup_ramen").got, true);
  assert.deepEqual(evaluateCollections(next), []);
});

test("dex: every limited menu can come back, real-date ones rerun in the game winter until sold once", () => {
  const s = createCleanState();
  s.meta.shopRank = { id: "national", reached: { alley: 1, national: 1 } };
  const opens = (def) => {
    for (let si = 0; si < 4; si++) for (let d = 1; d <= 7; d++) {
      s.seasonIndex = si; s.day = si * 7 + d;
      if (limitedActive(s, def)) return true;
    }
    return false;
  };
  const real = RECIPES.filter((r) => r.limited?.real);
  assert.ok(real.length >= 3);
  assert.ok(!dexEntries(s, "menu").some((e) => e.id === "xmas_cake"), "복각 없는 공동 목표 케이크는 도감에서 뺀다");
  for (const r of RECIPES.filter((x) => x.limited && x.limited.real !== "coop")) assert.ok(opens(r), `${r.id} 는 게임 1년(4계절) 안에 다시 열려야 한다`);
  const winter = ["spring", "summer", "autumn", "winter"].indexOf("winter");
  s.seasonIndex = winter; s.day = winter * 7 + 1;
  const bowl = real.find((r) => r.id === "dongji_patjuk");
  assert.equal(limitedActive(s, bowl), true);
  s.seasonIndex = 0; s.day = 1;
  assert.equal(limitedActive(s, bowl), false);
  s.seasonIndex = winter; s.day = winter * 7 + 1;
  (s.meta.menuMastery ??= {}).dongji_patjuk = 1;
  assert.equal(limitedActive(s, bowl), false, "한 번 팔았으면 실제 동짓날에만");
  assert.match(dexEntries(s, "menu").find((e) => e.id === "boreum_ogokbap").hint, /겨울에도 다시/);
});

test("dex: one-line card in the 경영 tab, details only on press, frame drawn by the renderer", () => {
  const src = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(src, /renderShopRankCard\(body\);\n\s*(?:renderAwardsCard\(body\);\n\s*)?renderDexCard\(body\);/);
  assert.match(src, /const dexUi = \{ open: false/);
  assert.match(src, /if \(!dexUi\.open\) \{ body\.append\(card\); return; \}/);
  const r = readFileSync(new URL("../public/tycoon-renderer.js", import.meta.url), "utf8");
  assert.match(r, /itemId\.startsWith\("dex_"\)\) \{ annivFrame/);
});
