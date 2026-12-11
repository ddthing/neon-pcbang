import test from "node:test";
import assert from "node:assert/strict";
import {
  NEWYEAR, SHEEP_GUEST, newYearPhase, syncNewYear, bellDue, ringBell, claimFirstGuest, sheepDue, drainNewYear, newYearBanner, zodiacOf, ensureNewYear,
} from "../public/tycoon-newyear.mjs";
import {
  createCleanState, startBusinessDay, stepSimulation, completeDay, spawnCustomerAt, newYearBell, makeNewYearWish, townCharacter, RECIPES, ZONES,
} from "../public/tycoon-engine.mjs";
import { limitedActive, limitedLabel } from "../public/tycoon-menu.mjs";
import { normalizeV3 } from "../public/tycoon-save.mjs";
import { partsForSpecies, ownsPart, buyCosmeticPart } from "../public/tycoon-cosmetic-shop.mjs";

// 날짜 이벤트는 한국 시각 기준이다 (기기 시간대와 무관하게 같은 결과)
const at = (y, mo, d, h = 12, mi = 0, s = 0) => Date.UTC(y, mo - 1, d, h - 9, mi, s);
const EVE = at(2026, 12, 31, 22);
const JAN1 = at(2027, 1, 1, 10);
const seat = () => ZONES[0].seats[0];

test("phase: eve is 12/31 18:00 to 1/1 06:00, week is 1/1 to 1/7 (real calendar)", () => {
  assert.equal(newYearPhase(at(2026, 12, 31, 17, 59)).eve, false);
  const eve = newYearPhase(at(2026, 12, 31, 23, 59, 30));
  assert.deepEqual([eve.eve, eve.week, eve.year, eve.toMidnightSec], [true, false, 2027, 30]);
  const dawn = newYearPhase(at(2027, 1, 1, 3));
  assert.deepEqual([dawn.eve, dawn.week, dawn.year], [true, true, 2027]);
  assert.deepEqual([newYearPhase(JAN1).eve, newYearPhase(JAN1).week], [false, true]);
  assert.equal(newYearPhase(at(2027, 1, 7, 23)).week, true);
  assert.equal(newYearPhase(at(2027, 1, 8, 0)).week, false);
  assert.equal(newYearPhase(at(2026, 12, 7)).year, null);
  assert.equal(zodiacOf(2027), "양");
});

test("nothing happens on an ordinary day: no banner, no bell, no menu, no sheep", () => {
  const s = createCleanState();
  syncNewYear(s, at(2026, 12, 7));
  assert.equal(bellDue(s), false);
  assert.equal(newYearBanner(s, at(2026, 12, 7)), null);
  assert.equal(newYearBell(s, at(2026, 12, 7)), null);
  assert.equal(limitedActive(s, RECIPES.find((r) => r.id === "newyear_tteokguk")), false);
  s.minutes = 15 * 60;
  assert.equal(sheepDue(s), false);
  assert.equal(makeNewYearWish(s, "대박").ok, false);
});

test("bell rings when the game clock passes midnight on new year's eve, once, with the confirmed reward", () => {
  const s = createCleanState();
  s.licenses.night = true;
  s.pricing.night = true;
  startBusinessDay(s);
  s.minutes = 23 * 60 + 59.9;
  s.speed = 1;
  const hearts = s.hearts;
  for (let i = 0; i < 40 && !s.newYear?.bell; i++) stepSimulation(s, 0.25, EVE);
  assert.equal(s.newYear.bell, true);
  assert.equal(s.hearts, hearts + NEWYEAR.bellHearts);
  assert.ok(s.newYear.cheerUntil > EVE);
  const evs = drainNewYear(s);
  assert.deepEqual(evs.filter((e) => e.kind === "bell").map((e) => [e.year, e.first, e.short, e.count]), [[2027, true, false, 33]]);
  assert.ok(s.occasions.timeline.some((e) => e.key === "newyear:2027:bell"));
  assert.equal(newYearBell(s, EVE), null); // 두 번 울리지 않는다
  assert.equal(s.hearts, hearts + NEWYEAR.bellHearts);
});

test("shops without night hours get a short bell at closing; real midnight replays the show without a second reward", () => {
  const s = createCleanState();
  startBusinessDay(s);
  syncNewYear(s, EVE);
  const RealNow = Date.now;
  Date.now = () => EVE;
  let res;
  try { res = completeDay(s, { nextPhase: "prep" }); } finally { Date.now = RealNow; }
  assert.equal(res.newYear.short, true);
  assert.equal(s.newYear.bell, true);
  const hearts = s.hearts;
  const replay = newYearBell(s, at(2027, 1, 1, 0, 0, 1), { real: true });
  assert.deepEqual([replay.real, replay.first, replay.hearts], [true, false, 0]);
  assert.equal(s.hearts, hearts);
  assert.equal(newYearBell(s, at(2027, 1, 1, 0, 0, 5), { real: true }), null);
});

test("first guest after the bell is recorded, rewarded and becomes a regular", () => {
  const s = createCleanState();
  startBusinessDay(s);
  newYearBell(s, EVE);
  const hearts = s.hearts;
  const c = spawnCustomerAt(s, seat());
  assert.equal(c.firstGuest, 2027);
  assert.equal(s.newYear.firstGuest, c.name);
  assert.equal(s.hearts, hearts + NEWYEAR.firstGuestHearts);
  assert.ok(s.meta.unlocks.regulars.includes(c.townId));
  assert.ok(s.occasions.timeline.some((e) => e.key === "newyear:2027:first"));
  assert.equal(claimFirstGuest(s, "다른 손님"), false);
});

test("new year week: gift parts once, tteokguk on sale, sheep guest once per real day, wish recorded", () => {
  const s = createCleanState();
  startBusinessDay(s);
  syncNewYear(s, JAN1);
  for (const id of NEWYEAR.parts) assert.ok(ownsPart(s, id), id);
  assert.deepEqual(drainNewYear(s).filter((e) => e.kind === "gift").map((e) => e.parts.length), [2]);
  syncNewYear(s, JAN1 + 5000);
  assert.equal(drainNewYear(s).length, 0);
  assert.ok(partsForSpecies("human", s).some((p) => p.id === "cp_newyear_wool_hat"));
  assert.ok(!partsForSpecies("human").some((p) => p.limited)); // 안 받은 가게 목록에는 없다
  assert.equal(buyCosmeticPart(createCleanState(), "cp_newyear_wool_hat", "human").ok, false); // 팔지 않는다

  const tteok = RECIPES.find((r) => r.id === "newyear_tteokguk");
  assert.equal(tteok.basePrice, 60);
  assert.equal(limitedActive(s, tteok), true);
  assert.equal(limitedLabel(tteok), "새해 첫 주 한정");

  s.minutes = 11 * 60;
  assert.equal(sheepDue(s), false);
  s.minutes = 13 * 60;
  const hearts = s.hearts;
  const sheep = spawnCustomerAt(s, seat());
  assert.deepEqual([sheep.sheep, sheep.townId, sheep.name], [true, SHEEP_GUEST.id, SHEEP_GUEST.name]);
  assert.equal(s.hearts, hearts + NEWYEAR.sheepHearts);
  assert.equal(townCharacter(SHEEP_GUEST.id), SHEEP_GUEST);
  s.customers = [];
  assert.equal(sheepDue(s), false); // 같은 날은 다시 오지 않는다
  syncNewYear(s, at(2027, 1, 2, 10));
  assert.equal(sheepDue(s), true);
  syncNewYear(s, at(2027, 1, 8, 10));
  assert.equal(sheepDue(s), false);
  assert.equal(limitedActive(s, tteok), false);

  syncNewYear(s, JAN1 + 9000);
  const w = makeNewYearWish(s, "  올해는 <b>대박</b> 나게 해 주세요  ");
  assert.equal(w.ok && w.first, true);
  assert.ok(!/[<>]/.test(s.newYear.wish));
  assert.equal(makeNewYearWish(s, "고친 소원").first, false);
  assert.equal(s.occasions.timeline.filter((e) => e.key === "newyear:2027:wish").length, 1);
});

test("banner: eve notice, game-clock countdown, real-clock countdown, week greeting", () => {
  const s = createCleanState();
  startBusinessDay(s);
  syncNewYear(s, EVE);
  assert.deepEqual([newYearBanner(s, EVE).kind, newYearBanner(s, EVE).text], ["eve", "제야의 종"]);
  s.minutes = 23 * 60 + 30;
  assert.deepEqual([newYearBanner(s, EVE).kind, newYearBanner(s, EVE).strong], ["countdown", "30분"]);
  const late = at(2026, 12, 31, 23, 59, 15);
  assert.deepEqual([newYearBanner(s, late).kind, newYearBanner(s, late).strong], ["countdown", "45초"]);
  syncNewYear(s, JAN1);
  assert.equal(newYearBanner(s, JAN1).kind, "week");
});

test("save round trip keeps new year records; a later year starts fresh", () => {
  const s = createCleanState();
  startBusinessDay(s);
  newYearBell(s, EVE);
  syncNewYear(s, JAN1);
  makeNewYearWish(s, "건강");
  const back = normalizeV3(JSON.parse(JSON.stringify(s)));
  assert.deepEqual([back.newYear.year, back.newYear.bell, back.newYear.wish, back.newYear.gifted], [2027, true, "건강", true]);
  syncNewYear(back, at(2027, 12, 31, 20));
  assert.deepEqual([back.newYear.year, back.newYear.bell, back.newYear.wish], [2028, false, ""]);
  const old = normalizeV3({ ...JSON.parse(JSON.stringify(createCleanState())), newYear: "bad" });
  assert.equal(ensureNewYear(old).bell, false);
});
