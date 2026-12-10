// 12-10 사용자 「비례형 A·D」: 폐업선 = 하루 운영비 1일치(최소 500G), 경쟁점 공사 소식에 큰 구매 미루기 안내
import test from "node:test";
import assert from "node:assert/strict";
import { createCleanState, completeDay } from "../public/tycoon-engine.mjs";
import { debtLimitFor, computeFixedCosts, previewBooks, payOpeningCosts } from "../public/tycoon-economy.mjs";
import { BALANCE } from "../public/tycoon-balance.mjs";
import { rivalNewsText } from "../public/tycoon-rival.mjs";

const daily = (s) => { const f = computeFixedCosts(s); return Math.round(f.rent + f.powerBase + f.maint + f.wage); };

test("초반(하루 운영비 500G 미만)은 −500G 그대로", () => {
  const s = createCleanState();
  s.day = 10;
  assert.ok(daily(s) < 500);
  assert.equal(debtLimitFor(s), BALANCE.debtLimit);
});

test("큰 가게는 하루 운영비 1일치까지 버틴다", () => {
  const s = createCleanState();
  s.day = 50;
  s.unlockedZones = ["starter", "guild", "couple", "solo", "island", "vip"];
  const d = daily(s);
  assert.ok(d > 500, `하루 운영비 ${d}`);
  assert.equal(debtLimitFor(s), -d);
  // 정산: 운영비를 낸 뒤 −500G 아래라도 폐업선 위면 문을 닫지 않고, 폐업선 아래면 닫는다
  payOpeningCosts(s);
  s.gold = -d + 50;
  const sum = previewBooks(s);
  assert.equal(sum.debtLimit, -d);
  assert.equal(sum.closure, false);
  s.gold = -d - 1;
  assert.equal(previewBooks(s).closure, true);
});

test("시나리오 판은 설계한 −500G 를 쓰고, 느긋 모드는 −499G 아래로 안 내려간다", () => {
  const s = createCleanState();
  s.day = 50;
  s.unlockedZones = ["starter", "guild", "couple", "solo", "island", "vip"];
  s.scenario = { id: "test" };
  assert.equal(debtLimitFor(s), BALANCE.debtLimit);
  const r = createCleanState();
  r.day = 50;
  r.unlockedZones = s.unlockedZones;
  r.relaxed = true;
  r.gold = -5000;
  assert.equal(previewBooks(r).projectedGold, BALANCE.debtLimit + 1);
});

test("폐업 기록에 그날 폐업선이 남는다 (폐업 화면 문구용)", () => {
  const s = createCleanState();
  s.day = 50;
  s.unlockedZones = ["starter", "guild", "couple", "solo", "island", "vip"];
  s.gold = -100_000;
  const out = completeDay(s);
  assert.equal(out.closure, true);
  assert.ok(s.closure.debtLimit < BALANCE.debtLimit);
});

test("경쟁점 공사 소식: 문을 열면 손님이 줄어드니 큰 구매는 미루라는 안내", () => {
  assert.match(rivalNewsText({ kind: "announce", rivalName: "테스트 PC" }), /큰 구역·증설 같은 큰 구매는 그 뒤로 미루는 게 안전해요/);
});
