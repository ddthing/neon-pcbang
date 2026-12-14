// 경쟁 PC방 변칙(성격·약점 노리기·유행 게임 대회·사고) + 1인 부스 소음 완화(허용 2·파티션 길목 안내)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCleanState } from "../public/tycoon-engine.mjs";
import {
  RIVAL, RIVAL_STYLES, rivalOvernight, rivalMoveWeights, rivalInfo, rivalNewsText, marketShare, ensureRival,
} from "../public/tycoon-rival.mjs";
import { partitionPaths, computeNoise } from "../public/tycoon-noise.mjs";
import { BALANCE } from "../public/tycoon-balance.mjs";

const seq = (...vals) => { let i = 0; return () => vals[Math.min(i++, vals.length - 1)]; };
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const openRival = (styleRoll = 0) => {
  const s = createCleanState();
  s.day = 8; rivalOvernight(s, seq(styleRoll));
  s.day = 10; rivalOvernight(s, seq(0));
  return s;
};

test("경쟁점은 입점 예고 때 성격이 정해지고, 다음 경쟁점은 다른 성격으로 온다", () => {
  const seen = new Set();
  for (const roll of [0, 0.4, 0.8]) {
    const s = createCleanState();
    s.day = 8;
    const ev = rivalOvernight(s, seq(roll));
    assert.ok(RIVAL_STYLES[s.rival.style], s.rival.style);
    assert.equal(ev.style, s.rival.style);
    assert.match(rivalNewsText(ev), new RegExp(RIVAL_STYLES[s.rival.style].name));
    seen.add(s.rival.style);
  }
  assert.equal(seen.size, 3, "세 성격 모두 나온다");
  // 같은 굴림이 나와도 직전 성격은 피한다
  const s = openRival(0);
  const first = s.rival.style;
  s.rival.status = "closed"; s.rival.defeated = 1; s.day = s.rival.announceDay = 30;
  rivalOvernight(s, seq(0));
  assert.notEqual(s.rival.style, first);
  // 고사양형은 PC 한 등급 위에서 시작하고 저가형은 더 싸다
  assert.ok(RIVAL_STYLES.tech.tier > 0 && RIVAL_STYLES.budget.price < 0);
});

test("다음 수는 성격 비중을 따르고, 내 약점(비싼 요금·좋은 PC)을 노린다", () => {
  const s = openRival(0); // 저가형
  assert.equal(s.rival.style, "budget");
  s.rival.tier = 2; // 경쟁점 PC가 나보다 좋을 때를 기준으로
  const base = rivalMoveWeights(s);
  assert.ok(Math.abs(Object.values(base).reduce((a, b) => a + b, 0) - 1) < 1e-9);
  assert.ok(base.pricewar > base.upgrade);
  s.pricing.mult.starter = 1.3;
  assert.ok(rivalMoveWeights(s).pricewar > base.pricewar, "비싼 요금 → 가격 전쟁 비중 증가");
  s.pricing.mult.starter = 1;
  s.zonePcTier.starter = 3;
  assert.ok(rivalMoveWeights(s).upgrade > base.upgrade, "내 PC가 좋으면 PC 교체 비중 증가");
  s.rival.tier = 3;
  assert.equal(rivalMoveWeights(s).upgrade, 0, "최고 등급이면 교체 없음");
  // 이벤트형은 대회를 자주 연다
  const sh = openRival(0.8);
  assert.equal(sh.rival.style, "showman");
  assert.ok(rivalMoveWeights(sh).tourney > base.tourney);
});

test("유행 게임 대회는 손님을 끌어가고, 같은 날 내 대회 이벤트로 맞불을 놓으면 상쇄된다", () => {
  const s = openRival(0.8);
  s.rival.promo = null;
  const calm = marketShare(s);
  s.day = 14; s.rival.nextMoveDay = 14;
  const roll = 0.99; // 이벤트형 누적 비중의 끝 = tourney
  const ev = rivalOvernight(s, seq(0, roll));
  assert.equal(ev.kind, "tourney");
  assert.match(rivalNewsText(ev), /대회/);
  assert.ok(marketShare(s) < calm - 0.03, "대회 중 점유율 하락");
  s.pricing.promo = { kind: "tournament", day: s.day };
  assert.ok(Math.abs(marketShare(s) - calm) < 0.01, `맞불이면 원래대로 ${marketShare(s)} vs ${calm}`);
  assert.match(rivalInfo(s).promo, /맞불/);
});

test("수를 두지 않은 날 가끔 경쟁점에 사고가 나 내 점유율이 오른다 (역전 기회)", () => {
  const s = openRival(0);
  s.rival.promo = null;
  s.rival.nextMoveDay = 999;
  const before = marketShare(s);
  s.day = 13;
  const ev = rivalOvernight(s, seq(0.01, 0));
  assert.equal(ev.kind, "mishap");
  assert.ok(ev.note);
  assert.ok(marketShare(s) > before + 0.05);
  assert.match(rivalInfo(s).promo, /기회/);
  // 굴림이 높으면 사고 없음
  const q = openRival(0);
  q.rival.promo = null; q.rival.nextMoveDay = 999; q.day = 13;
  assert.equal(rivalOvernight(q, seq(0.99)), null);
  assert.ok(RIVAL.mishap.chance > 0 && RIVAL.mishap.chance < 0.15);
});

test("성격이 없던 예전 저장의 경쟁점은 레벨 순서로 성격을 받는다", () => {
  const s = createCleanState();
  s.rival = { status: "open", level: 2, name: "제로핑 PC방", tier: 2, price: 0.9, rep: 3.3 };
  ensureRival(s);
  assert.equal(s.rival.style, "tech");
  assert.equal(rivalInfo(s).styleName, "고사양형");
});

test("1인 부스: 허용 소음 2, 파티션은 놓을 칸이 어느 구역 사이 길목인지 알려 준다", () => {
  assert.equal(BALANCE.noise.tol.solo, 2);
  const s = createCleanState();
  s.unlockedZones = ["starter", "guild", "couple", "solo", "island", "vip"];
  assert.equal(computeNoise(s).solo.tol, 2);
  assert.deepEqual(partitionPaths(s, "partition", 12, 9).map((p) => p.label), ["1인 부스와 아일랜드 사이"]);
  assert.deepEqual(partitionPaths(s, "partition", 12, 14).map((p) => p.label), ["1인 부스와 길드 사이"]);
  assert.deepEqual(partitionPaths(s, "partition", 6, 19, 1).map((p) => p.label), ["1인 부스와 VIP 사이"]);
  assert.deepEqual(partitionPaths(s, "partition", 30, 30), []);
  assert.deepEqual(partitionPaths(s, "plant", 12, 9), [], "흡수 가구가 아니면 안내 없음");
  const ui = read("public/tycoon-v2.js");
  assert.match(ui, /소리가 지나는 길이 아니에요/);
  assert.match(ui, /partitionPaths\(state, d\.id, t\.tx, t\.ty, rot\)/);
});
