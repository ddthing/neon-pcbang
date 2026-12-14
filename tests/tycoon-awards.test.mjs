// 올해의 동네 PC방 시상식 (12-14 개선 계획 ②): 28일마다, 내 기록으로 부문별 메달, 골드 없음, 금상이면 다음 해 손님 조금 더.
import test from "node:test";
import assert from "node:assert/strict";
import { createCleanState, completeDay } from "../public/tycoon-engine.mjs";
import { AWARDS, AWARD_CATS, awardsDayClose, awardsSpawnMult, ensureAwards, medalFor, awardDayOfYear } from "../public/tycoon-awards.mjs";
import { migrateSave, serializeSave } from "../public/tycoon-save.mjs";

const day = (patch = {}) => ({ avgSat: 70, net: 100, guests: 20, lost: 1, inc: { pc: 300, snack: 100, floor2: 0 }, ...patch });

test("시상식은 28일째 마감 때 한 번, 그 전에는 기록만 쌓는다", () => {
  const s = createCleanState();
  for (let d = 1; d <= AWARDS.yearDays; d += 1) {
    s.day = d;
    const r = awardsDayClose(s, day(), { rivalShare: 0.6 });
    if (d < AWARDS.yearDays) assert.equal(r, null, `${d}일째는 아직`);
    else {
      assert.equal(r.year, 1);
      for (const cat of AWARD_CATS) assert.ok(cat in r.medals, cat);
      assert.equal(s.awards.year, 2, "다음 해로 넘어감");
      assert.equal(s.awards.cur.days, 0, "새 해 기록은 비움");
      assert.equal(s.awards.pending, r, "화면이 보여 줄 결과");
      assert.equal(s.awards.history.length, 1);
    }
  }
});

test("쉬는 날은 기록에 안 넣지만, 28일째가 쉬는 날이어도 시상식은 연다", () => {
  const s = createCleanState();
  for (let d = 1; d <= AWARDS.yearDays; d += 1) {
    s.day = d;
    const holiday = d % 7 === 0;
    const r = awardsDayClose(s, day(), { holiday });
    if (d === AWARDS.yearDays) {
      assert.ok(r, "28일째(일요일) 쉬어도 시상식");
      assert.equal(s.awards.history[0].values.sat, 70);
    }
  }
  assert.equal(s.awards.history.length, 1);
});

test("메달 문턱, 값이 없으면 부문 없음(null), 시나리오는 시상식 없음", () => {
  for (const cat of AWARD_CATS) {
    const [b, sv, g] = AWARDS.tiers[cat];
    assert.equal(medalFor(cat, g), 3); assert.equal(medalFor(cat, sv), 2); assert.equal(medalFor(cat, b), 1);
    assert.equal(medalFor(cat, b - (cat === "regulars" ? 1 : 0.001)), 0);
    assert.equal(medalFor(cat, null), null);
  }
  const s = createCleanState(); s.scenario = { id: "solo_week" }; s.day = 28;
  assert.equal(awardsDayClose(s, day()), null);
});

test("금상이 있으면 다음 해에만 손님 배율, 그다음 해에 금상이 없으면 꺼진다. 골드는 주지 않는다", () => {
  const s = createCleanState();
  const g0 = s.gold;
  const runYear = (sat) => { for (let i = 0; i < AWARDS.yearDays; i += 1) { s.day = (s.awards.year - 1) * AWARDS.yearDays + i + 1; awardsDayClose(s, day({ avgSat: sat })); } };
  assert.equal(awardsSpawnMult(s), 1);
  runYear(90);
  assert.equal(s.awards.history[0].medals.sat, 3);
  assert.equal(awardsSpawnMult(s), AWARDS.bonusSpawn, "2년차에 보너스");
  runYear(10);
  assert.equal(s.awards.history[1].golds, 0);
  assert.equal(awardsSpawnMult(s), 1, "금상 없는 해 다음엔 꺼짐");
  assert.equal(s.gold, g0, "골드 보상 없음");
});

test("엔진 하루 마감과 저장: 28일째 completeDay 가 결과를 돌려주고, 저장을 오가도 기록이 남는다", () => {
  const s = createCleanState();
  let last = null;
  for (let d = 1; d <= AWARDS.yearDays; d += 1) { s.gold = 100000; last = completeDay(s); } // 빈 가게라 돈을 채워 폐업을 막는다
  assert.ok(last.awards, "28일째 결과");
  assert.equal(awardDayOfYear(s), 1, "29일째 = 새 해 첫날");
  const back = migrateSave(JSON.parse(serializeSave(s))).state;
  assert.equal(back.awards.history.length, 1);
  assert.equal(back.awards.year, 2);
  // 망가진 값은 정리, 옛 저장(필드 없음)은 새로
  const raw = JSON.parse(serializeSave(s));
  delete raw.awards;
  assert.equal(migrateSave(raw).state.awards.year, 1);
  const broken = { awards: { year: "x", cur: null, history: "nope" } };
  ensureAwards(broken);
  assert.equal(broken.awards.year, 1);
  assert.deepEqual(broken.awards.history, []);
  assert.equal(broken.awards.cur.days, 0);
});

test("테스트 서버 검수 시드 ?seed=awards 는 바로 시상식 결과를 만든다", async () => {
  const { applyStagingSeed } = await import("../public/tycoon-staging-seed.mjs");
  const s = createCleanState();
  const r = applyStagingSeed(s, "awards");
  assert.ok(r.ok);
  assert.equal(s.awards.pending.medals.sat, 3);
  assert.equal(s.awards.year, 2);
  assert.ok(applyStagingSeed(s, "awards").already, "두 번 불러도 한 번만");
});

test("화면: 시상식 카드와 경영 탭 칸은 승인 문구를 쓰고, 보여 준 뒤 pending 을 비운다", async () => {
  const { readFile } = await import("node:fs/promises");
  const src = await readFile(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  for (const t of ["올해의 동네 PC방 시상식이 열렸어요", "손님 만족상", "빈틈없는 가게상", "동네 인기상", "단골 사랑상",
    "올해는 상을 받지 못했어요. 내년에 다시 도전해 봐요", "금상을 받아서 내년 한 해 동안 손님이 조금 더 찾아와요", "일마다 열려요"]) assert.ok(src.includes(t), t);
  assert.match(src, /state\.awards\.pending = null;/);
  assert.match(src, /renderShopRankCard\(body\);\s*renderAwardsCard\(body\);/);
});

test("시상식 트로피: 그해 가장 좋은 메달 하나, 같은 등급은 받은 개수만큼 놓고, 메달이 없으면 없다", async () => {
  const { FURNITURE_CATALOG, isFurnitureUnlocked, furnitureLimit, placeFurniture } = await import("../public/tycoon-engine.mjs");
  const { AWARD_FURNITURE, awardTrophyCount } = await import("../public/tycoon-awards.mjs");
  for (const t of AWARD_FURNITURE) {
    const def = FURNITURE_CATALOG.find((f) => f.id === t.id);
    assert.ok(def && def.cost === 0 && def.reward && def.award, t.id);
  }
  const s = createCleanState();
  const gold = FURNITURE_CATALOG.find((f) => f.id === "award_gold");
  assert.equal(isFurnitureUnlocked(s, gold), false, "받기 전엔 잠김");
  const runYear = (sat, lost = 1) => { for (let i = 0; i < AWARDS.yearDays; i += 1) { s.day = (s.awards.year - 1) * AWARDS.yearDays + i + 1; awardsDayClose(s, day({ avgSat: sat, lost })); } };
  runYear(90);
  assert.equal(s.awards.history[0].trophy, "award_gold");
  assert.equal(isFurnitureUnlocked(s, gold), true);
  assert.equal(furnitureLimit(s, gold), 1);
  runYear(90);
  assert.equal(awardTrophyCount(s, "award_gold"), 2, "두 해 금상이면 둘");
  assert.equal(furnitureLimit(s, gold), 2);
  runYear(10, 20); // 만족도 낮고 손님도 많이 놓침, 경쟁점 없음, 단골 없음 → 메달 없음
  assert.equal(s.awards.history[2].trophy, null);
  assert.equal(awardTrophyCount(s, "award_silver") + awardTrophyCount(s, "award_bronze"), 0);
  // 놓기 제한: 받은 개수까지만 (하나 덜 놓았을 땐 제한에 안 걸린다)
  s.placedFurniture = [{ itemId: "award_gold" }];
  assert.notEqual(placeFurniture(s, "award_gold", 5, 5).reason, "limit");
  s.placedFurniture = [{ itemId: "award_gold" }, { itemId: "award_gold" }];
  assert.equal(placeFurniture(s, "award_gold", 5, 5).reason, "limit");
  // 저장 왕복과 망가진 값 정리
  const back = migrateSave(JSON.parse(serializeSave(s))).state;
  assert.equal(awardTrophyCount(back, "award_gold"), 2);
  const broken = { meta: { awardTrophies: { award_gold: "x", award_silver: -3, bogus: 5 } }, awards: { trophies: { award_bronze: 2 } } };
  ensureAwards(broken);
  assert.deepEqual(broken.meta.awardTrophies, { award_bronze: 2 }, "망가진 값은 버리고 예전 테스트 서버 저장의 awards.trophies 는 meta 로 옮긴다");
  assert.equal(broken.awards.trophies, undefined);
});

test("트로피 화면: 받은 것만 가구 목록에 보이고, 시상식 카드에 받은 트로피 줄이 있다", async () => {
  const { readFile } = await import("node:fs/promises");
  const src = await readFile(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(src, /\(item\.anniv \|\| item\.award\) && !isFurnitureUnlocked\(state, item\)/);
  assert.ok(src.includes("받았어요. 꾸미기에서 가게에 놓아 보세요"));
  assert.doesNotMatch(src, /item\.limit && /, "놓기 제한은 furnitureLimit 한 곳");
});

test("교차 리뷰 12-14: 새 가게를 차려도 트로피 개수가 남고, 개수가 0이면 잠겨서 무한히 놓을 수 없다", async () => {
  const e = await import("../public/tycoon-engine.mjs");
  const { applyStagingSeed } = await import("../public/tycoon-staging-seed.mjs");
  const s = createCleanState();
  applyStagingSeed(s, "awards");
  const gold = e.FURNITURE_CATALOG.find((f) => f.id === "award_gold");
  assert.equal(e.furnitureLimit(s, gold), 1);
  const n = e.startNewStore(s);
  const st = n.state || n;
  assert.equal(e.isFurnitureUnlocked(st, gold), true, "기념 액자처럼 새 가게에도 남는다");
  assert.equal(e.furnitureLimit(st, gold), 1, "개수도 그대로");
  // 해금 목록엔 있는데 개수가 0이면 잠김 (망가진 저장)
  st.meta.awardTrophies = {};
  assert.equal(e.isFurnitureUnlocked(st, gold), false);
  assert.equal(e.placeFurniture(st, "award_gold", 5, 5).reason, "locked");
  // 검수 시드는 다시 불러도 트로피를 또 주지 않는다 (카드를 본 뒤에도)
  const t = createCleanState();
  applyStagingSeed(t, "awards");
  t.awards.pending = null;
  applyStagingSeed(t, "awards");
  assert.equal(t.meta.awardTrophies.award_gold, 1);
});

test("교차 리뷰 12-14: 기록이 반년도 안 되는 해(시상식 전 저장)는 시상하지 않고 넘긴다", () => {
  const s = createCleanState();
  s.day = 100; // 시상식이 생기기 전 저장: 올해 기록이 100일째부터 시작
  for (let d = 100; d <= 112; d += 1) { s.day = d; awardsDayClose(s, day()); }
  assert.equal(s.awards.history.length, 0, "13일 기록으로는 시상하지 않음");
  assert.equal(s.awards.pending, null);
  assert.equal(s.awards.year, 2, "다음 해로 넘어감");
  for (let d = 113; d <= 140; d += 1) { s.day = d; awardsDayClose(s, day()); }
  assert.equal(s.awards.history.length, 1, "다음 해는 정상 시상");
});

test("만족도 수치 조사: 72예요, 77이에요", async () => {
  const { readFile } = await import("node:fs/promises");
  const src = await readFile(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(src, /josa\(String\(Math\.round\(v\)\), "이에요\/예요"\)/);
  assert.match(src, /else if \(state\.awards\?\.pending\) setTimeout\(\(\) => showAwards\(\)/, "다음 접속 때 다시 보여 준다");
});
