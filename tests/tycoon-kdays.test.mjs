import test from "node:test";
import assert from "node:assert/strict";
import { KDAYS, kdayActive, syncKdays, recordDongjiBowl, dongjiWard, kdayBluescreenMult, kdayBanner, dongjiBowls } from "../public/tycoon-kdays.mjs";
import { createCleanState, RECIPES } from "../public/tycoon-engine.mjs";
import { limitedActive, limitedLabel } from "../public/tycoon-menu.mjs";
import { normalizeV3 } from "../public/tycoon-save.mjs";

// 날짜 이벤트는 한국 시각 기준이다 (기기 시간대와 무관하게 같은 결과)
const at = (y, mo, d, h = 12) => Date.UTC(y, mo - 1, d, h - 9);
const patjuk = RECIPES.find((r) => r.id === "dongji_patjuk");

test("dongji opens on 12/21-12/23 of every year (real calendar) and nowhere else", () => {
  assert.equal(kdayActive(at(2026, 12, 20, 23)), "");
  for (const d of [21, 22, 23]) assert.equal(kdayActive(at(2026, 12, d)), "dongji");
  assert.equal(kdayActive(at(2026, 12, 24, 0)), "");
  assert.equal(kdayActive(at(2027, 12, 22)), "dongji"); // 다음 해 자동 복각
  assert.equal(kdayActive(at(2026, 6, 22)), "");
});

test("patjuk: confirmed price, free to sell, open only during dongji", () => {
  assert.deepEqual([patjuk.basePrice, patjuk.unlockCost, limitedLabel(patjuk)], [56, 0, "동지 한정"]);
  const s = createCleanState();
  syncKdays(s, at(2026, 12, 7));
  assert.equal(limitedActive(s, patjuk), false);
  assert.equal(kdayBanner(s), null);
  syncKdays(s, at(2026, 12, 22));
  assert.equal(limitedActive(s, patjuk), true);
  assert.equal(limitedActive(s, RECIPES.find((r) => r.id === "newyear_tteokguk")), false);
  assert.equal(kdayBanner(s).text, "팥죽 한정 판매");
});

test("ward: -2% PC trouble per bowl, capped at -20%, resets each game day, bonus only", () => {
  const s = createCleanState();
  syncKdays(s, at(2026, 12, 7));
  assert.equal(recordDongjiBowl(s, "dongji_patjuk"), 0); // 기간 밖에는 세지 않는다
  assert.equal(kdayBluescreenMult(s), 1);
  syncKdays(s, at(2026, 12, 22));
  assert.equal(kdayBluescreenMult(s), 1); // 안 팔아도 손해 없음
  assert.equal(recordDongjiBowl(s, "cup_ramen"), 0);
  for (let i = 0; i < 3; i++) recordDongjiBowl(s, "dongji_patjuk");
  assert.equal(Math.round(dongjiWard(s) * 100), 6);
  assert.equal(kdayBanner(s).text, "팥죽, PC 고장 -6%");
  for (let i = 0; i < 20; i++) recordDongjiBowl(s, "dongji_patjuk");
  assert.equal(dongjiWard(s), KDAYS.dongji.wardMax);
  assert.ok(Math.abs(kdayBluescreenMult(s) - 0.8) < 1e-9);
  s.day += 1;
  assert.equal(dongjiBowls(s), 0);
  assert.equal(kdayBluescreenMult(s), 1);
  recordDongjiBowl(s, "dongji_patjuk");
  assert.equal(dongjiBowls(s), 1);
  syncKdays(s, at(2026, 12, 24));
  assert.equal(kdayBluescreenMult(s), 1); // 기간이 끝나면 효과도 끝
});

test("save round trip and broken saves", () => {
  const s = createCleanState();
  syncKdays(s, at(2026, 12, 22));
  recordDongjiBowl(s, "dongji_patjuk");
  const back = normalizeV3(JSON.parse(JSON.stringify(s)));
  assert.equal(back.kdays.bowls, 1);
  const bad = normalizeV3({ ...JSON.parse(JSON.stringify(createCleanState())), kdays: { bowls: "x", wardDay: null, active: 3 } });
  assert.deepEqual([bad.kdays.bowls, bad.kdays.wardDay, bad.kdays.active], [0, 0, ""]);
});

// ── 설 연휴 (수치 사용자 확정 2026-12-07) ──
test("seol: lunar date table gives 2027-02-06..09 (substitute holiday, Korean date) and reopens each listed year", async () => {
  const { lunarHoliday, seolPhase, LUNAR_DATES } = await import("../public/tycoon-kdays.mjs");
  assert.equal(kdayActive(at(2027, 2, 5, 23)), "");
  for (const d of [6, 7, 8, 9]) assert.equal(kdayActive(at(2027, 2, d)), "seol");
  assert.equal(kdayActive(at(2027, 2, 10, 0)), "");
  assert.equal(seolPhase(at(2027, 2, 7)).main, true); // 한국 설날은 2/7(일) — 중국 달력의 2/6 이 아니다
  assert.equal(seolPhase(at(2027, 2, 6)).main, false);
  assert.equal(seolPhase(at(2027, 2, 6)).until, "2월 9일까지");
  const h28 = lunarHoliday("seol", 2028); // 1/26(수)~1/28(금): 일요일 없음 → 사흘
  assert.equal((h28.to - h28.from) / 86400000, 2);
  assert.equal(kdayActive(at(2028, 1, 28)), "seol");
  assert.equal(seolPhase(at(2028, 1, 27)).main, true);
  assert.equal(kdayActive(at(2028, 1, 25)), "");
  assert.equal(lunarHoliday("seol", 2026), null); // 표에 없는 해는 열리지 않는다
  assert.ok(LUNAR_DATES.chuseok[2027]); // 추석은 날짜만
});

test("seol: inflow x1.15, main-day crowd x1.3, tteokguk reopens, hanbok gifted once and never sold", async () => {
  const { SEOL, kdayEffects, drainKdays } = await import("../public/tycoon-kdays.mjs");
  const { buyCosmeticPart, partsForSpecies } = await import("../public/tycoon-cosmetic-shop.mjs");
  const s = createCleanState();
  s.meta.unlocks.cosmetics = s.meta.unlocks.cosmetics || [];
  syncKdays(s, at(2027, 2, 1));
  assert.deepEqual([kdayEffects(s).spawnMult, Object.keys(kdayEffects(s).crowdMult).length], [1, 0]);
  const tteok = RECIPES.find((r) => r.id === "newyear_tteokguk");
  assert.equal(limitedActive(s, tteok), false);
  syncKdays(s, at(2027, 2, 6));
  assert.equal(kdayEffects(s).spawnMult, SEOL.spawnMult);
  assert.equal(SEOL.spawnMult, 1.15);
  assert.equal(kdayEffects(s).crowdMult.student, undefined);
  assert.equal(limitedActive(s, tteok), true);
  assert.equal(limitedActive(s, patjuk), false);
  assert.ok(s.meta.unlocks.cosmetics.includes("cp_seol_hanbok"));
  assert.deepEqual(drainKdays(s).map((e) => e.kind), ["seol-gift"]);
  syncKdays(s, at(2027, 2, 7));
  assert.deepEqual(kdayEffects(s).crowdMult, { student: 1.3, worker: 1.3 });
  assert.equal(drainKdays(s).length, 0);
  assert.equal(s.meta.unlocks.cosmetics.filter((x) => x === "cp_seol_hanbok").length, 1);
  assert.equal(buyCosmeticPart(createCleanState(), "cp_seol_hanbok", "bunny").ok, false);
  assert.ok(partsForSpecies("bunny", s).some((p) => p.id === "cp_seol_hanbok"));
  assert.ok(!partsForSpecies("bunny").some((p) => p.id === "cp_seol_hanbok"));
  assert.equal(kdayBanner(s).strong, "설날");
});

test("seol: sebae costs 100G per hired staff once per holiday, clears fatigue and today's absence; skipping costs nothing", async () => {
  const { giveSebae, sebaeStaff } = await import("../public/tycoon-engine.mjs");
  const { staffRecord, isAbsent } = await import("../public/tycoon-staffmgmt.mjs");
  const s = createCleanState();
  syncKdays(s, at(2027, 1, 20));
  assert.equal(giveSebae(s).reason, "closed");
  syncKdays(s, at(2027, 2, 6));
  assert.equal(giveSebae(s).reason, "no-staff");
  s.staffHired = { ...(s.staffHired || {}), cat_server: 1, bear_cleaner: 1 };
  const keys = sebaeStaff(s);
  assert.equal(keys.length, 2);
  for (const k of keys) { staffRecord(s, k).fatigue = 80; }
  staffRecord(s, keys[0]).offDay = s.day;
  s.gold = 150;
  assert.deepEqual([giveSebae(s).reason, s.gold, isAbsent(s, keys[0])], ["gold", 150, true]);
  s.gold = 500;
  const r = giveSebae(s);
  assert.deepEqual([r.ok, r.cost, r.count, s.gold], [true, 200, 2, 300]);
  assert.deepEqual(keys.map((k) => staffRecord(s, k).fatigue), [0, 0]);
  assert.equal(isAbsent(s, keys[0]), false);
  assert.equal(giveSebae(s).reason, "closed"); // 연휴 중 1번
  const back = normalizeV3(JSON.parse(JSON.stringify(s)));
  assert.equal(back.kdays.seol.sebae, true);
  syncKdays(back, at(2028, 1, 27)); // 다음 해 설에는 다시
  assert.equal(back.kdays.seol.sebae, false);
});

test("seol: the first regular of the holiday leaves one deokdam (+30) and it never repeats that year", async () => {
  const { claimDeokdam, SEOL, drainKdays } = await import("../public/tycoon-kdays.mjs");
  const s = createCleanState();
  syncKdays(s, at(2027, 3, 1));
  assert.equal(claimDeokdam(s, "단골"), "");
  syncKdays(s, at(2027, 2, 7));
  drainKdays(s);
  const line = claimDeokdam(s, "모카", () => 0);
  assert.ok(line.length > 0);
  assert.equal(claimDeokdam(s, "라떼"), "");
  const ev = drainKdays(s)[0];
  assert.deepEqual([ev.kind, ev.hearts, SEOL.deokdamHearts], ["deokdam", 30, 30]);
  assert.ok(s.kdays.seol.deokdam.startsWith("모카: "));
});

// ── 정월대보름 (수치 사용자 확정 2026-12-07) ──
test("daeboreum: one real day 14 days after seol; ogokbap 58G; cracking once gives +30 and -10% PC trouble that day only", async () => {
  const { BOREUM, boreumYear, boreumWard, crackDue } = await import("../public/tycoon-kdays.mjs");
  const { crackBureom } = await import("../public/tycoon-engine.mjs");
  assert.equal(kdayActive(at(2027, 2, 20, 23)), "");
  assert.equal(kdayActive(at(2027, 2, 21)), "daeboreum");
  assert.equal(kdayActive(at(2027, 2, 22, 0)), "");
  assert.deepEqual([boreumYear(at(2028, 2, 10)), boreumYear(at(2029, 2, 27)), boreumYear(at(2026, 3, 3))], [2028, 2029, 0]);
  const rice = RECIPES.find((r) => r.id === "boreum_ogokbap");
  assert.deepEqual([rice.basePrice, rice.unlockCost, BOREUM.price], [58, 0, 58]);
  const s = createCleanState();
  syncKdays(s, at(2027, 2, 20));
  assert.equal(limitedActive(s, rice), false);
  assert.equal(crackBureom(s).ok, false);
  syncKdays(s, at(2027, 2, 21));
  assert.equal(limitedActive(s, rice), true);
  assert.equal(kdayBluescreenMult(s), 1); // 안 깨도 손해 없음
  assert.equal(kdayBanner(s).text, "부럼 깨기와 오곡밥 판매");
  const hearts = s.hearts || 0;
  assert.equal(crackDue(s), true);
  assert.deepEqual([crackBureom(s).ok, (s.hearts || 0) - hearts], [true, 30]);
  assert.equal(crackBureom(s).ok, false); // 그날 1번
  assert.equal(Math.round(kdayBluescreenMult(s) * 100), 90);
  const back = normalizeV3(JSON.parse(JSON.stringify(s)));
  assert.equal(back.kdays.boreum.cracked, true);
  syncKdays(back, at(2027, 2, 22));
  assert.deepEqual([boreumWard(back), kdayBluescreenMult(back)], [0, 1]); // 다음 날엔 효과 없음
  syncKdays(back, at(2028, 2, 10));
  assert.equal(crackDue(back), true); // 다음 해 다시
});

// ── 삼일절·광복절 (기념·장식만) ──
test("national days: 3/1 and 8/15 only decorate (flag part gift once), never change inflow, prices or PC trouble; no memorial days", async () => {
  const { NATIONAL, NATIONAL_PART, kdayEffects, drainKdays } = await import("../public/tycoon-kdays.mjs");
  assert.deepEqual(Object.keys(NATIONAL), ["samil", "gwangbok"]);
  assert.equal(kdayActive(at(2027, 3, 1)), "samil");
  assert.equal(kdayActive(at(2027, 8, 15)), "gwangbok");
  assert.equal(kdayActive(at(2027, 6, 6)), ""); // 현충일은 이벤트 없음
  assert.equal(kdayActive(at(2027, 3, 2, 0)), "");
  const s = createCleanState();
  s.meta.unlocks.cosmetics = s.meta.unlocks.cosmetics || [];
  syncKdays(s, at(2027, 3, 1));
  assert.deepEqual([kdayEffects(s).spawnMult, kdayBluescreenMult(s), Object.keys(kdayEffects(s).crowdMult).length], [1, 1, 0]);
  // 한정 메뉴, 매출 연결 없음. 공동 목표 메뉴(real: "coop")는 실제 오늘 날짜로 열려서 뺀다 (12월 크리스마스 케이크, 12-18)
  assert.ok(RECIPES.filter((r) => r.limited?.real && r.limited.real !== "coop").every((r) => !limitedActive(s, r)));
  assert.deepEqual(kdayBanner(s), { kind: "national", strong: "삼일절", text: "태극기를 달았어요" });
  assert.ok(s.meta.unlocks.cosmetics.includes(NATIONAL_PART));
  assert.deepEqual(drainKdays(s).map((e) => e.kind), ["national-gift"]);
  syncKdays(s, at(2027, 8, 15));
  assert.equal(kdayBanner(s).strong, "광복절");
  assert.equal(drainKdays(s).length, 0); // 이미 받은 파츠는 다시 알리지 않는다
  assert.equal(s.meta.unlocks.cosmetics.filter((x) => x === NATIONAL_PART).length, 1);
});
