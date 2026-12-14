// PC 일괄 업그레이드 (12-11 노션 「반복 작업 일괄 처리」 — 사용자 결정: PC 만, 좌석 일괄·자동 정비는 안 함)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCleanState, ZONES, upgradeAllPlan, upgradeAllZonePcs, upgradeZonePcs, pcUpgradeCost } from "../public/tycoon-engine.mjs";
import { openingCosts, previewBooks } from "../public/tycoon-economy.mjs";

function shop(gold, zones = ["starter", "guild", "couple"]) {
  const s = createCleanState({});
  s.unlockedZones = zones;
  s.gold = gold;
  return s;
}

test("단건 버튼과 같은 가격·같은 결과 (구역마다 한 단계)", () => {
  const a = shop(20000), b = shop(20000);
  const plan = upgradeAllPlan(a);
  assert.equal(plan.zones.length, 3);
  assert.equal(plan.total, ZONES.filter((z) => a.unlockedZones.includes(z.id)).reduce((t, z) => t + pcUpgradeCost(z, 1), 0));
  assert.equal(upgradeAllZonePcs(a).ok, true);
  for (const id of b.unlockedZones) upgradeZonePcs(b, id);
  assert.deepEqual(a.zonePcTier, b.zonePcTier);
  assert.equal(a.gold, b.gold);
  assert.equal(a.gold, 20000 - plan.total);
});

test("잔고 바닥 방지: 산 뒤 「올린 뒤 하루 운영비」가 안 남으면 하나도 안 산다", () => {
  const probe = shop(0);
  const plan0 = upgradeAllPlan(probe);
  const s = shop(plan0.total + plan0.reserve - 1);
  const plan = upgradeAllPlan(s);
  assert.equal(plan.ok, false);
  assert.equal(plan.reason, "reserve");
  const before = JSON.stringify(s.zonePcTier);
  assert.equal(upgradeAllZonePcs(s).ok, false);
  assert.equal(JSON.stringify(s.zonePcTier), before, "부분 구매 없음");
  assert.equal(s.gold, plan0.total + plan0.reserve - 1, "돈도 그대로");
  s.gold += 1;
  assert.equal(upgradeAllZonePcs(s).ok, true);
  assert.ok(s.gold >= openingCosts(s).total, "산 뒤에도 내일 운영비는 남는다");
});

test("미리보기의 하루 운영비 증가 = 올린 뒤 실제 운영비 − 지금 운영비", () => {
  const s = shop(50000);
  const plan = upgradeAllPlan(s);
  const now = openingCosts(s).total;
  upgradeAllZonePcs(s);
  assert.equal(openingCosts(s).total, plan.reserve);
  assert.equal(plan.dailyUp, plan.reserve - now);
  assert.ok(plan.dailyUp > 0, "PC 를 올리면 전기·유지비가 는다");
});

test("올릴 구역이 1개 이하면 일괄 버튼은 안 보인다 (단건 버튼으로 충분)", () => {
  assert.equal(upgradeAllPlan(shop(50000, ["starter"])).reason, "single");
  const s = shop(50000);
  for (const id of s.unlockedZones) s.zonePcTier[id] = 3;
  assert.equal(upgradeAllPlan(s).reason, "max");
  s.zonePcTier.starter = 2;
  assert.equal(upgradeAllPlan(s).reason, "single");
});

test("장부: 일괄 구매도 단건처럼 「산 것 · PC 업그레이드」 한 줄에 합쳐 기록되고, 정산식이 맞는다", () => {
  const s = shop(30000);
  s.ledger.openingGold = s.gold;
  const plan = upgradeAllPlan(s);
  upgradeAllZonePcs(s);
  const m = previewBooks(s);
  const pcLine = m.outsideItems.filter((x) => x.label === "PC 업그레이드");
  assert.equal(pcLine.length, 1);
  assert.equal(pcLine[0].amt, -plan.total);
  assert.equal(m.outsideItems.some((x) => x.label === "기타 현금 변동"), false);
  assert.equal(m.outsideSpent, plan.total);
  assert.equal(m.openingGold + m.incTotal - m.expTotal - m.outsideSpent + m.outsideGot + (m.debtAdjustment || 0), m.projectedGold);
});

test("화면: 가게 꾸리기 탭에 일괄 버튼 + 확인 창(구역별·합계·산 뒤 잔고·운영비 증가)", () => {
  const src = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(src, /\.\.\.upgradeAllRow\(\), \.\.\.serviceAllRow\(\)/);
  assert.match(src, /PC 한꺼번에 업그레이드 \(\$\{plan\.zones\.length\}개 구역/);
  assert.match(src, /합계 \$\{fmtG\(plan\.total\)\}, 사고 나면 \$\{fmtG\(plan\.left\)\} 남아요/);
  assert.match(src, /내일부터 하루 운영비 \$\{fmtG\(plan\.reserve\)\} \(전기·유지비 \+\$\{fmtG\(plan\.dailyUp\)\}\)/);
  assert.match(src, /사고 나서 하루 운영비 \$\{fmtG\(plan\.reserve\)\}는 남아야 해요/);
});
