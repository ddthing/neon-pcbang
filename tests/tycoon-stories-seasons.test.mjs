import test from "node:test";
import assert from "node:assert/strict";
import {
  createCleanState, completeDay, advanceStory, spawnCustomerAt, ZONES, FURNITURE_CATALOG, RECIPES, calendarNow,
} from "../public/tycoon-engine.mjs";
import {
  STORY, STORIES, storiesRollover, storyPending, storyGuestDue, storyScene, chooseStory, specialRegular, storyPickWeight, storyForecast, storyShelf, ensureStories,
} from "../public/tycoon-stories.mjs";
import { CALENDAR_EVENTS, calendarEventsForDay, calendarEffects, calendarAhead } from "../public/tycoon-events.mjs";
import { limitedActive } from "../public/tycoon-menu.mjs";
import { normalizeV3 } from "../public/tycoon-save.mjs";

const fresh = () => createCleanState({ dayPhase: "prep" });
const ctx = (o = {}) => ({ rankTier: 1, regulars: ["town:minji"], ...o });

test("스토리 대본: 편마다 5장면·선택지 2개·결말 2갈래·선물 가구가 있다", () => {
  assert.equal(STORIES.length, 3);
  for (const s of STORIES) {
    assert.equal(s.scenes.length, 5, s.id);
    for (const sc of s.scenes) {
      assert.equal(sc.choices.length, 2);
      assert.deepEqual(sc.choices.map((c) => c.lean).sort(), ["leave", "stay"]);
      assert.ok(sc.text.length <= 90, `${s.id}: 장면은 짧게`);
    }
    assert.ok(s.endings.stay.text && s.endings.leave.text);
    const gift = FURNITURE_CATALOG.find((f) => f.id === s.gift.id);
    assert.equal(gift.cost, 0);
    assert.equal(gift.limit, 1);
  }
});

test("스토리 시작: 동네 가게 + 단골 1명부터, 하루 전 예고 후 시작", () => {
  const s = fresh();
  s.day = 5;
  assert.equal(storiesRollover(s, ctx({ rankTier: 0 })).announced.length, 0);
  assert.equal(storiesRollover(s, ctx({ regulars: [] })).announced.length, 0);
  const out = storiesRollover(s, ctx());
  assert.equal(out.announced[0].id, "coco_job");
  assert.equal(storyForecast(s)[0].dday, 1);
  assert.equal(storyPending(s), false, "예고한 날에는 장면이 없다");
  assert.equal(storiesRollover(s, ctx()).announced.length, 0, "동시에 1편만");
  s.day = 6; s.minutes = 10 * 60;
  assert.equal(storyPending(s), true);
  assert.equal(storyGuestDue(s), null);
  s.minutes = 11 * 60;
  assert.equal(storyGuestDue(s), "town:coco");
});

test("스토리 진행: 하루 1장면, 못 본 날은 그대로 이어지고, 결말은 고른 쪽으로 갈린다", () => {
  for (const [pick, kind] of [[0, "stay"], [1, "leave"]]) {
    const s = fresh();
    s.day = 5; storiesRollover(s, ctx());
    s.day = 6;
    assert.equal(storyScene(s, "town:minji"), null);
    assert.equal(storyScene(s, "town:coco").index, 0);
    assert.equal(chooseStory(s, pick).ok, true);
    assert.equal(storyScene(s, "town:coco"), null, "하루에 한 장면");
    assert.equal(chooseStory(s, pick).ok, false);
    s.day = 9; // 이틀 못 봄 → 2번째 장면 그대로
    assert.equal(storyScene(s, "town:coco").index, 1);
    let res = null;
    for (let d = 9; d <= 12; d++) { s.day = d; res = chooseStory(s, pick); }
    assert.equal(res.ending.kind, kind);
    assert.equal(res.ending.hearts, 300);
    assert.equal(res.ending.gift, kind === "leave" ? "story_coco_plant" : null);
    assert.equal(specialRegular(s, "town:coco").ending, kind);
    assert.equal(storyPickWeight(s, "town:coco"), kind === "stay" ? STORY.stayPickWeight : 1);
    assert.equal(s.stories.nextDay, 19);
    s.day = 18; assert.equal(storiesRollover(s, ctx()).announced.length, 0);
    s.day = 19; assert.equal(storiesRollover(s, ctx()).announced[0].id, "jihoon_game");
    assert.deepEqual(storyShelf(s).map((x) => x.status), ["done", "active", "locked"]);
  }
});

test("엔진 연결: 주인공이 손님으로 오고, 결말에서 인기도·특별 단골·선물·연표가 처리된다", () => {
  const s = createCleanState({});
  s.day = 5; storiesRollover(s, ctx());
  s.day = 6; s.minutes = 12 * 60;
  const seat = { ...ZONES[0].seats[0], zoneId: ZONES[0].id, mult: ZONES[0].mult };
  spawnCustomerAt(s, seat);
  const c = s.customers.at(-1);
  assert.equal(c.townId, "town:coco");
  assert.equal(c.story, true);
  assert.equal(storyGuestDue(s), null, "하루에 한 번만 불러온다");
  const h0 = s.hearts;
  let res = null;
  for (let d = 6; d <= 10; d++) { s.day = d; res = advanceStory(s, 1); }
  assert.equal(res.ending.kind, "leave");
  assert.equal(s.hearts, h0 + 300);
  assert.ok(s.meta.unlocks.regulars.includes("town:coco"));
  assert.ok(s.meta.unlocks.furniture.includes("story_coco_plant"));
  assert.match(s.occasions.timeline.at(-1).t, /코코의 면접 준비/);
});

test("하루 넘김이 스토리 예고를 돌려준다 (등급·단골 조건)", () => {
  const s = createCleanState({});
  s.meta.shopRank = { ...(s.meta.shopRank || {}), id: "town" };
  s.meta.unlocks.regulars.push("town:minji");
  const res = completeDay(s, { nextPhase: "prep" });
  assert.equal(res.occasions.stories[0].id, "coco_job");
});

test("스토리 저장: 이상한 값은 정리된다", () => {
  const s = fresh();
  s.day = 5; storiesRollover(s, ctx()); s.day = 6; chooseStory(s, 0);
  const back = normalizeV3(JSON.parse(JSON.stringify(s)));
  assert.equal(back.stories.active.scene, 1);
  const bad = JSON.parse(JSON.stringify(s));
  bad.stories = { active: { id: "nope", scene: 99 }, done: { nope: { ending: "x" }, coco_job: { ending: "win" } }, nextDay: "a" };
  const clean = normalizeV3(bad);
  assert.equal(clean.stories.active, null);
  assert.deepEqual(clean.stories.done, {});
  assert.equal(ensureStories({ stories: [] }).active, null);
});

const at = (seasonIndex, dayInSeason, rank = "hotspot") => ({ day: seasonIndex * 7 + dayInSeason + 1, seasonIndex, meta: { shopRank: { id: rank } } });
const themes = (st) => calendarEventsForDay(st).active.filter((id) => CALENDAR_EVENTS[id].theme);

test("계절 시즌: 계절 안 구간과 등급 조건", () => {
  assert.deepEqual(themes(at(0, 0)), ["exam_week"]);
  assert.deepEqual(themes(at(0, 2)), ["exam_week"]);
  assert.deepEqual(themes(at(0, 3)), []);
  assert.deepEqual(themes(at(1, 1)), ["monsoon_week"]);
  assert.deepEqual(themes(at(1, 3)), ["heat_week"]);
  assert.deepEqual(themes(at(1, 6)), ["heat_week"]);
  assert.deepEqual(themes(at(2, 1)), ["exam_week"]);
  assert.deepEqual(themes(at(3, 2)), []);
  assert.deepEqual(themes(at(3, 3)), ["yearend_week"]);
  assert.deepEqual(themes(at(0, 0, "town")), [], "동네 명소 전에는 안 열린다");
  assert.deepEqual(themes({ day: 1, seasonIndex: 0 }), [], "등급 정보가 없으면 안 열린다 (장기 평균 계산용)");
});

test("계절 시즌 효과: 전부 보너스이고 확정 수치와 같다", () => {
  for (const id of ["exam_week", "monsoon_week", "heat_week", "yearend_week"]) {
    const fx = CALENDAR_EVENTS[id].fx;
    for (const [k, v] of Object.entries(fx)) {
      if (typeof v === "number") assert.ok(v >= 1, `${id}.${k}`);
      else for (const m of Object.values(v)) assert.ok(m >= 1, `${id}.${k}`);
    }
  }
  assert.deepEqual(CALENDAR_EVENTS.exam_week.fx, { crowdMult: { univ: 1.25 }, zoneFee: { solo: 1.1 } });
  assert.deepEqual(CALENDAR_EVENTS.monsoon_week.fx, { stayMult: 1.15, noodleMult: 1.3 });
  assert.deepEqual(CALENDAR_EVENTS.heat_week.fx, { spawnMult: 1.05, drinkMult: 1.3 });
  assert.deepEqual(CALENDAR_EVENTS.yearend_week.fx, { spawnMult: 1.1, crowdMult: { worker: 1.25 }, zoneFee: { couple: 1.1, guild: 1.1 } });
  // 같은 날, 등급만 다르게: 시즌이 열린 쪽이 손님·구역 요금이 더 높다 (평소 영업을 깎지 않는다)
  const on = calendarEffects(at(3, 4)), off = calendarEffects(at(3, 4, "town"));
  assert.ok(Math.abs(on.spawnMult / off.spawnMult - 1.1) < 0.002);
  assert.equal(on.zoneFee.couple, 1.1);
  assert.equal(off.zoneFee.couple, undefined);
  const s = createCleanState({});
  s.day = 25; s.seasonIndex = 3; s.meta.shopRank = { ...(s.meta.shopRank || {}), id: "hotspot" };
  assert.equal(calendarNow(s).zoneFee.guild, 1.1);
});

test("계절 시즌: 하루 전 예고가 달력에 잡히고 한정 메뉴가 그 기간에만 열린다", () => {
  const st = at(0, 6); // 봄 마지막 날 → 내일 여름 장마 시작
  const ahead = calendarAhead(st, 2);
  assert.ok(ahead[1].starts.includes("monsoon_week"));
  const menu = (ev) => RECIPES.find((r) => r.limited?.event === ev);
  for (const ev of ["exam_week", "monsoon_week", "heat_week", "yearend_week"]) assert.ok(menu(ev), ev);
  assert.equal(limitedActive(at(1, 1), menu("monsoon_week")), true);
  assert.equal(limitedActive(at(1, 4), menu("monsoon_week")), false);
  assert.equal(limitedActive(at(1, 4), menu("heat_week")), true);
  assert.equal(limitedActive(at(1, 4, "town"), menu("heat_week")), false);
});

test("서아 이야기: 남는 결말에도 방송석 선물이 있고 가구 목록에 들어간다", async () => {
  const { STORY_FURNITURE } = await import("../public/tycoon-stories.mjs");
  const seoa = STORIES.find((s) => s.gift.id === "story_seoa_sign");
  assert.equal(seoa.stayGift.id, "story_seoa_booth");
  const ids = STORY_FURNITURE.map((f) => f.id);
  assert.ok(ids.includes("story_seoa_booth") && ids.includes("story_seoa_sign"));
  assert.equal(new Set(ids).size, ids.length);
});
