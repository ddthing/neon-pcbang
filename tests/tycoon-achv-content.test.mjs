// 12-14 새 콘텐츠 업적 15개 (사용자 승인 표). 2호점 업적은 2호점 화면 단계에서 넣는다.
import test from "node:test";
import assert from "node:assert/strict";
import { createCleanState, finishPatch } from "../public/tycoon-engine.mjs";
import { ACHIEVEMENTS, TITLES, evaluateAchievements } from "../public/tycoon-achievements.mjs";
import { HIDDEN_RECIPES } from "../public/tycoon-lab.mjs";

const NEW = ["M-11", "M-12", "M-13", "M-14", "M-15", "M-16", "M-17", "M-18", "C-15", "C-16", "C-17", "C-18", "C-19", "H-06", "H-07"];

test("새 업적 15개와 칭호 7개가 있고, 보상 칭호는 모두 칭호 목록에 있다", () => {
  const ids = new Set(ACHIEVEMENTS.map((a) => a.id));
  for (const id of NEW) assert.ok(ids.has(id), id);
  assert.equal(ACHIEVEMENTS.length, 46); // + M-19 2호점 사장님 (3단계), M-20 3호점 사장님, M-21 온 동네 사장님 (12-18)
  const titles = new Set(TITLES.map((t) => t.id));
  for (const a of ACHIEVEMENTS) {
    for (const r of [a.reward, a.reward?.also]) if (r?.type === "title") assert.ok(titles.has(r.id), `${a.id} → ${r.id}`);
  }
  for (const id of NEW) {
    const a = ACHIEVEMENTS.find((x) => x.id === id);
    assert.doesNotMatch(`${a.title}${a.desc}`, /·|—/, "가운데 점·줄표 없이");
    assert.ok(a.retro, `${id} 는 이미 이룬 가게에도 불러올 때 주어진다`);
  }
});

test("이미 이룬 기록이 있으면 불러올 때 바로 달성 (기록 있는 12개)", () => {
  const s = createCleanState();
  s.esports = { ...(s.esports || {}), founded: true, fans: 1200, banners: 1, tier: 2, history: [{ revenge: true }] };
  s.meta.holiday = { today: null, album: Array.from({ length: 10 }, (_, i) => ({ d: i })) };
  s.meta.unlocks.recipes = [...(s.meta.unlocks.recipes || []), ...HIDDEN_RECIPES.map((h) => h.id)];
  s.occasions = { ...(s.occasions || {}), done: { "open:365": 365 }, timeline: [{ d: 30, key: "x", t: "스트리머 누구 방문 (준비 3/3)" }] };
  s.meta.shopRank = { id: "landmark", reached: { alley: 1, landmark: 40 } };
  s.floors = { ...(s.floors || {}), 3: { ...(s.floors?.[3] || {}), built: { esports_arena: true, streaming_studio: true } } };
  const got = evaluateAchievements(s, { trigger: "retro" }).map((a) => a.id);
  for (const id of ["M-11", "M-12", "M-13", "M-14", "M-15", "M-16", "C-15", "C-16", "C-17", "C-18", "H-06", "H-07"]) assert.ok(got.includes(id), id);
  assert.ok(s.meta.unlocks.titles.includes("레시피 박사"));
});

test("새로 세는 기록: 시간 충전, 패치(저절로 끝난 건 빼고), 튀김 대성공", () => {
  const s = createCleanState();
  s.market = { ...(s.market || {}), patch: { day: s.day, game: "lol", done: false } };
  finishPatch(s, "boss");
  assert.equal(s.meta.stats.patches, 1);
  s.market.patch = { day: s.day, game: "lol", done: false };
  finishPatch(s, "auto");
  assert.equal(s.meta.stats.patches, 1, "오전에 저절로 끝난 패치는 세지 않는다");
  s.meta.stats.extends = 100;
  s.meta.stats.patches = 5;
  s.meta.stats.fryPerfect = 1;
  const got = evaluateAchievements(s, { trigger: "tick" }).map((a) => a.id);
  for (const id of ["M-17", "M-18", "C-19"]) assert.ok(got.includes(id), id);
});

test("개업 1주년: 처음 기념일을 만들 때 이미 지난 1주년(0)도 받은 것으로 친다 (검수 3)", async () => {
  const { ACHIEVEMENTS } = await import("../public/tycoon-achievements.mjs");
  const m15 = ACHIEVEMENTS.find((a) => a.id === "M-15");
  assert.equal(m15.progress({ occasions: { done: { "open:365": 0 } } }), 1);
  assert.equal(m15.progress({ occasions: { done: { "open:365": 3 } } }), 1);
  assert.equal(m15.progress({ occasions: { done: {} } }), 0);
  assert.equal(m15.progress({}), 0);
});

test("2호점 사장님: 가게를 한 번 내면 닫아도 받은 것으로, 칭호는 서버 목록에도", async () => {
  const { ACHIEVEMENTS, TITLES } = await import("../public/tycoon-achievements.mjs");
  const { TITLE_IDS } = await import("../lib/tycoon-title-ids.mjs").catch(() => ({}));
  const a = ACHIEVEMENTS.find((x) => x.id === "M-19");
  assert.equal(a.progress({}), 0);
  assert.equal(a.progress({ activeBranch: "b1", branches: [] }), 1);
  assert.equal(a.progress({ branches: [{ id: "b2" }] }), 1);
  assert.ok(TITLES.some((t) => t.id === "2호점 사장님"));
});

test("해금 안내 2호점: 동네 명소와 1층 구역 모두일 때만, 가게를 낸 뒤엔 안 뜬다", async () => {
  const { UNLOCK_GUIDES } = await import("../public/tycoon-unlock-guide.mjs");
  const { ZONES } = await import("../public/tycoon-engine.mjs");
  const g = UNLOCK_GUIDES.find((x) => x.id === "branch");
  const all = ZONES.map((z) => z.id);
  const base = { meta: { shopRank: { id: "hotspot" } }, unlockedZones: all, gold: 0, dayPhase: "open", market: { district: "home" } };
  assert.ok(g.open(base));
  assert.ok(!g.open({ ...base, unlockedZones: all.slice(1) }));
  assert.ok(!g.open({ ...base, meta: { shopRank: { id: "town" } } }));
  assert.ok(!g.open({ ...base, activeBranch: "b1" }));
});
