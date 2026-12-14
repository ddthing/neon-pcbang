import test from "node:test";
import assert from "node:assert/strict";
import { createCleanState } from "../public/tycoon-engine.mjs";
import { openingCosts } from "../public/tycoon-economy.mjs";
import { nextRecommendation, recoCandidates, dismissReco } from "../public/tycoon-recommend.mjs";

const prep = (patch = {}) => Object.assign(createCleanState(), { dayPhase: "prep", day: 5 }, patch);

test("다음 추천: 영업 시작 비용을 남기고 살 수 있는 첫 후보만", () => {
  const s = prep();
  const [zone] = recoCandidates(s);
  assert.equal(zone.kind, "zone");
  assert.match(zone.line, /^좌석이 \d+석 늘어요\. 임대료는 하루 [\d,]+ G 더 나가요\.$/);
  s.gold = zone.cost + openingCosts(s).total - 1;
  assert.notEqual(nextRecommendation(s)?.kind, "zone", "빚지지 않게 운영비를 남긴다");
  s.gold = zone.cost + openingCosts(s).total;
  assert.equal(nextRecommendation(s).id, zone.id);
});

test("다음 추천: 영업 중, 첫날 안내 중, 닫은 날에는 안 뜬다 (재촉 없음)", () => {
  const s = prep({ gold: 999999 });
  assert.ok(nextRecommendation(s));
  assert.equal(nextRecommendation({ ...s, dayPhase: "open" }), null);
  assert.equal(nextRecommendation(s, { guideOn: true }), null);
  dismissReco(s);
  assert.equal(nextRecommendation(s), null);
  s.day += 1;
  assert.ok(nextRecommendation(s), "다음 날 다시");
  assert.equal(nextRecommendation(prep({ gold: 0 })), null, "살 게 없으면 카드 없음");
});

test("다음 추천: PC 올리기 요금 비율과 알바 문구", () => {
  const s = prep();
  const pc = recoCandidates(s).find((c) => c.kind === "pc");
  assert.equal(pc.line, "이 구역 PC 요금이 25% 올라요.");
  s.zonePcTier = { ...s.zonePcTier, starter: 2 };
  assert.equal(recoCandidates(s).find((c) => c.kind === "pc").line, "이 구역 PC 요금이 24% 올라요.");
  const staff = recoCandidates(prep()).find((c) => c.kind === "staff");
  assert.equal(staff?.title, "알바냥 채용");
  assert.match(staff.line, /^직접 돌아다니며 주문을 날라요\. 일당은 \d+ G예요\.$/);
});
