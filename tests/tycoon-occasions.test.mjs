import test from "node:test";
import assert from "node:assert/strict";
import {
  createCleanState, completeDay, startBusinessDay, placeFurniture, occasionCtx, FURNITURE_CATALOG, townCharacter, spawnCustomerAt, ZONES,
} from "../public/tycoon-engine.mjs";
import {
  OCCASIONS, ANNIVERSARIES, VISITORS, ensureOccasions, occasionsRollover, occasionEffects, occasionForecast, chooseAnnivSale,
  visitChecklist, occasionTimeline, visitorDue,
} from "../public/tycoon-occasions.mjs";
import { normalizeV3 as sanitizeState } from "../public/tycoon-save.mjs";

const fresh = () => createCleanState({ dayPhase: "prep" });
const roll = (s, ctx = {}) => occasionsRollover(s, { rankTier: 0, decor: 0, regulars: [], guests: 0, ...ctx });

test("새 가게: 연표에 개업이 적히고 진행 중인 이벤트는 없다", () => {
  const s = fresh();
  assert.equal(s.occasions.anniv, null);
  assert.equal(s.occasions.visit, null);
  assert.equal(occasionTimeline(s)[0].key, "opening");
  assert.deepEqual(occasionForecast(s), []);
  assert.deepEqual(occasionEffects(s), { spawnMult: 1, feeMult: 1, regularMult: 1 });
});

test("개업 30일: 3일 전부터 예고, 당일 인기도 100 + 기념 액자 해금 + 단골 2배", () => {
  const s = fresh();
  s.day = 26; assert.equal(roll(s).started.length, 0);
  assert.equal(occasionForecast(s).length, 0);
  s.day = 27; roll(s);
  assert.deepEqual(occasionForecast(s).map((f) => [f.key, f.dday]), [["open:30", 3]]);
  s.day = 30;
  const out = roll(s);
  assert.equal(out.started[0].key, "open:30");
  assert.deepEqual(out.awards.map((a) => a.hearts), [100]);
  assert.ok(s.meta.unlocks.furniture.includes("anniv_open30"));
  assert.equal(occasionEffects(s).regularMult, OCCASIONS.regularMult);
  assert.equal(occasionForecast(s)[0].dday, 0);
  // 다시 굴려도 두 번 주지 않는다
  assert.equal(roll(s).awards.length, 0);
});

test("기념 세일: 당일 한 번만 고르고, 고르면 요금 −20%·손님 +25%, 안 고르면 평소", () => {
  const s = fresh();
  assert.equal(chooseAnnivSale(s, true).ok, false);
  s.day = 30; roll(s);
  assert.equal(occasionEffects(s).feeMult, 1);
  assert.equal(chooseAnnivSale(s, true).ok, true);
  assert.equal(chooseAnnivSale(s, false).reason, "chosen");
  const fx = occasionEffects(s);
  assert.equal(fx.feeMult, 0.8);
  assert.equal(fx.spawnMult, 1.25);
  s.day = 31;
  const out = roll(s, { regulars: ["town:minji"] });
  assert.equal(out.ended[0].kind, "anniv");
  assert.deepEqual(occasionEffects(s), { spawnMult: 1, feeMult: 1, regularMult: 1 });
});

test("누적 손님 1,000명: 달성한 다음 날이 기념일이고 방명록이 연표에 남는다", () => {
  const s = fresh();
  s.day = 12;
  const out = roll(s, { guests: 1003 });
  assert.equal(out.started[0].key, "guests:1000");
  assert.equal(out.awards[0].hearts, 200);
  s.day = 13;
  const end = occasionsRollover(s, { rankTier: 0, decor: 0, regulars: ["town:minji"], guests: 1050 }, { regularName: () => "민지" });
  assert.equal(end.ended[0].notes.length, 1);
  assert.match(occasionTimeline(s)[0].notes[0], /^민지: /);
  assert.equal(end.started.length, 0);
});

test("기념일이 겹치면 하루에 하나씩 치른다 (동시 진행 제한)", () => {
  const s = fresh();
  s.day = 30;
  const out = roll(s, { guests: 1200 });
  assert.equal(out.started.length, 1);
  assert.equal(out.started[0].key, "open:30");
  assert.equal(occasionForecast(s).find((f) => f.key === "guests:1000").dday, 1);
  s.day = 31;
  assert.equal(roll(s, { guests: 1300 }).started[0].key, "guests:1000");
});

test("기존 가게: 이미 지난 기념일은 소급하지 않고, 첫 단골·전국구는 기록 시작일 기준", () => {
  const s = fresh();
  delete s.occasions;
  s.day = 150;
  ensureOccasions(s, { guests: 6000, regulars: ["town:minji"], rankTier: 4 });
  assert.equal(s.occasions.done["open:30"], 0);
  assert.equal(s.occasions.done["open:100"], 0);
  assert.equal(s.occasions.done["guests:5000"], 0);
  assert.equal(s.occasions.done["open:200"], undefined);
  assert.equal(s.occasions.firstRegularDay, 150);
  assert.equal(s.occasions.nationalDay, 150);
  s.day = 250;
  const out = roll(s, { guests: 9000, regulars: ["town:minji"], rankTier: 4 });
  assert.equal(out.started[0].key, "national:100");
});

test("예고형 방문: 동네 명소부터 14일마다, 3일 전 예고, 준비도에 따라 보상", () => {
  const s = fresh();
  s.day = 10;
  assert.equal(roll(s, { rankTier: 1 }).announced.length, 0);
  assert.equal(s.occasions.nextVisitDay, null);
  roll(s, { rankTier: 2 });
  assert.equal(s.occasions.nextVisitDay, 24);
  s.day = 21;
  const ann = roll(s, { rankTier: 2 });
  assert.equal(ann.announced[0].id, "visitor:youtuber");
  assert.equal(occasionForecast(s)[0].dday, 3);
  // 준비: 만족도 기록 3일 + 재고 + 꾸미기
  s.econ.history.push({ d: 21, sat: 80 }, { d: 22, sat: 78 }, { d: 23, sat: 76 });
  s.snack.stock = { noodle: 5, drink: 9, dessert: 6 };
  s.day = 24;
  roll(s, { rankTier: 2, decor: 150 });
  assert.deepEqual(visitChecklist(s, { decor: 150 }).map((c) => c.ok), [true, true, true]);
  s.minutes = 12 * 60; assert.equal(visitorDue(s), null);
  s.minutes = 13 * 60; assert.equal(visitorDue(s).id, "visitor:youtuber");
  s.day = 25;
  const out = roll(s, { rankTier: 2, decor: 150 });
  const res = out.ended.find((e) => e.kind === "visit");
  assert.equal(res.score, 3);
  assert.equal(res.hearts, 300); // 600 × 유튜버 절반
  assert.equal(res.buffPct, 15);
  assert.equal(res.joined, true);
  assert.ok(s.meta.unlocks.regulars.includes("visitor:youtuber"));
  assert.equal(occasionEffects(s).spawnMult, 1.15);
  s.day = 27; roll(s, { rankTier: 2 }); assert.equal(occasionEffects(s).spawnMult, 1.15);
  s.day = 28; roll(s, { rankTier: 2 }); assert.equal(occasionEffects(s).spawnMult, 1);
  assert.equal(s.occasions.nextVisitDay, 38);
});

test("예고형 방문: 준비가 하나도 안 돼도 벌칙 없이 최소 보상", () => {
  const s = fresh();
  s.snack.mode = "bulk"; // 대량 선구매인데 재고 0 = 재고 준비 안 됨 (자동 발주는 재고 조건 자동 충족)
  s.day = 10; roll(s, { rankTier: 4 });
  s.day = 21; assert.equal(roll(s, { rankTier: 4 }).announced[0].id, "visitor:star");
  s.day = 25;
  const hearts0 = s.hearts;
  const res = roll(s, { rankTier: 4 }).ended[0];
  assert.equal(res.score, 0);
  assert.equal(res.hearts, 200); // 100 × 대형 2배
  assert.equal(res.buffPct, 5);
  assert.equal(res.joined, false);
  assert.equal(s.hearts, hearts0); // 모듈은 인기도를 직접 건드리지 않는다 (엔진이 지급)
});

test("엔진 연결: 하루 넘김이 기념일을 시작하고 인기도를 지급한다", () => {
  const s = createCleanState({});
  s.day = 29;
  const h0 = s.hearts;
  const res = completeDay(s, { nextPhase: "prep" });
  assert.equal(s.day, 30);
  assert.equal(res.occasions.started[0].key, "open:30");
  assert.ok(s.hearts >= h0 + 100);
  assert.equal(startBusinessDay(s).ok, true);
});

test("기념 액자: 무료, 해금 전에는 못 놓고, 종류별 1개만", () => {
  const def = FURNITURE_CATALOG.find((f) => f.id === "anniv_open30");
  assert.equal(def.cost, 0);
  assert.equal(FURNITURE_CATALOG.filter((f) => f.anniv).length, ANNIVERSARIES.length);
  const s = fresh();
  assert.equal(placeFurniture(s, "anniv_open30", 30, 20).reason, "locked");
  s.meta.unlocks.furniture.push("anniv_open30");
  s.meta.coupons = 1;
  const g0 = s.gold;
  let placed = null;
  for (let tx = 20; tx < 45 && !placed; tx++) for (let ty = 14; ty < 34 && !placed; ty++) {
    const r = placeFurniture(s, "anniv_open30", tx, ty);
    if (r.ok) placed = [tx, ty];
  }
  assert.ok(placed, "놓을 자리가 있어야 한다");
  assert.equal(s.gold, g0);
  assert.equal(s.meta.coupons, 1, "무료 기념품에 쿠폰을 쓰지 않는다");
  assert.equal(placeFurniture(s, "anniv_open30", placed[0] + 2, placed[1]).reason, "limit");
});

test("방문자: 평소 손님 풀에는 없고, 당일 오후 첫 손님으로 앉는다", () => {
  for (const v of VISITORS) assert.equal(townCharacter(v.id).name, v.name);
  const s = createCleanState({});
  s.occasions.visit = { id: "visitor:streamer", day: s.day, came: false, ready: null };
  s.minutes = 14 * 60;
  const seat = { ...ZONES[0].seats[0], zoneId: ZONES[0].id, mult: ZONES[0].mult };
  spawnCustomerAt(s, seat);
  const c = s.customers.at(-1);
  assert.equal(c.townId, "visitor:streamer");
  assert.equal(c.visitor, true);
  assert.equal(s.occasions.visit.came, true);
  assert.equal(occasionCtx(s).rankTier, 0);
});

test("저장: 이상한 값은 정리되고 정상 값은 그대로 돌아온다", () => {
  const s = fresh();
  s.day = 30; roll(s);
  chooseAnnivSale(s, true);
  const back = sanitizeState(JSON.parse(JSON.stringify(s)));
  assert.equal(back.occasions.anniv.key, "open:30");
  assert.equal(back.occasions.anniv.sale, "on");
  const bad = JSON.parse(JSON.stringify(s));
  bad.occasions = { anniv: { key: "hack", day: 1 }, buff: { until: 9999, mult: 50 }, visit: { id: "x", day: 3 }, timeline: "no", queue: ["zzz"], done: { zzz: 1 } };
  const clean = sanitizeState(bad);
  assert.equal(clean.occasions.anniv, null);
  assert.equal(clean.occasions.visit, null);
  assert.ok(clean.occasions.buff.mult <= 0.15);
  assert.deepEqual(clean.occasions.queue, []);
  assert.deepEqual(clean.occasions.done, {});
});

test("예고형 방문 재고 조건: 자동 발주 가게는 재고 0이어도 충족, 대량 선구매는 종류별 기준", () => {
  const s = fresh();
  s.day = 10; roll(s, { rankTier: 4 });
  s.day = 21; assert.equal(roll(s, { rankTier: 4 }).announced[0].id, "visitor:star");
  s.econ.history.push({ d: 21, sat: 80 }, { d: 22, sat: 78 }, { d: 23, sat: 76 });
  s.day = 24;
  s.snack.mode = "auto";
  s.snack.stock = { noodle: 0, drink: 0, dessert: 0 };
  const auto = visitChecklist(s, { decor: 9999 });
  assert.deepEqual(auto.map((c) => c.ok), [true, true, true]);
  assert.match(auto.find((c) => c.id === "stock").value, /자동 발주/);
  s.snack.mode = "bulk";
  assert.equal(visitChecklist(s, { decor: 9999 }).find((c) => c.id === "stock").ok, false);
  s.snack.stock = { noodle: 5, drink: 5, dessert: 5 };
  assert.equal(visitChecklist(s, { decor: 9999 }).find((c) => c.id === "stock").ok, true);
});
