import test from "node:test";
import assert from "node:assert/strict";
import { createCleanState } from "../public/tycoon-engine.mjs";
import { openingCosts } from "../public/tycoon-economy.mjs";
import { nextRecommendation, recoCandidates, dismissReco } from "../public/tycoon-recommend.mjs";

const prep = (patch = {}) => Object.assign(createCleanState(), { dayPhase: "prep", day: 5 }, patch);

test("다음 추천: 영업 시작 비용을 남기고 살 수 있는 첫 후보만", () => {
  const s = prep();
  s.upgrades.autoKiosk = true; // 키오스크가 있는 가게에서 구역 흐름을 본다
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

test("다음 추천: 키오스크가 없으면 무인 결제 키오스크를 맨 먼저 (12-17 초반 계산대 부담)", () => {
  const s = prep({ day: 2 });
  const [first] = recoCandidates(s);
  assert.equal(first.kind, "kiosk");
  assert.equal(first.cost, 450);
  assert.equal(first.focus, "kiosk");
  assert.equal(first.title, "무인 결제 키오스크 들이기");
  assert.equal(first.line, "손님이 나갈 때 계산대를 누르지 않아도 요금이 알아서 정산돼요.");
  s.gold = 450 + openingCosts(s).total;
  assert.equal(nextRecommendation(s).id, "kiosk");
  s.upgrades.autoKiosk = true;
  assert.ok(!recoCandidates(s).some((c) => c.kind === "kiosk"), "산 뒤에는 다시 안 뜬다");
  const m = prep({ day: 2 });
  m.staffHired = { ...m.staffHired, dog_manager: 1 };
  assert.ok(!recoCandidates(m).some((c) => c.kind === "kiosk"), "매니저가 있어도 자동 정산이라 안 뜬다");
});

test("다음 추천: 보러 가기는 키오스크 카드까지 내려 준다", async () => {
  const { readFileSync } = await import("node:fs");
  const ui = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(ui, /kCard\.dataset\.recoTarget = "kiosk"/);
  assert.match(ui, /\[data-reco-target="\$\{reco\.focus\}"\]/);
});
