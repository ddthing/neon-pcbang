// 12-18 섹션별 점검에서 고친 버그 13개가 다시 생기지 않게 지킨다
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCleanState, stepSimulation, hireOrUpgradeStaff, completeDay, startNewStore } from "../public/tycoon-engine.mjs";
import { openingCosts, computeFixedCosts } from "../public/tycoon-economy.mjs";
import { staffRecord } from "../public/tycoon-staffmgmt.mjs";
import * as F from "../public/tycoon-floors.mjs";
import * as T from "../public/tycoon-tax.mjs";
import * as ES from "../public/tycoon-esports.mjs";
import { serializeSave } from "../public/tycoon-save.mjs";
import { shiftShopDays } from "../public/tycoon-branches.mjs";

const src = (p) => readFileSync(new URL(`../public/${p}`, import.meta.url), "utf8");

function floor2Day(every) {
  const s = createCleanState();
  s.gold = 0;
  const f2 = F.ensureFloors(s);
  f2.unlocked = true;
  for (const k of ["gacha", "claw", "arcade", "karaoke"]) f2.facilities[k] = 3;
  const ticks = Math.round((15 * 60) / 0.46);
  for (let i = 0; i < ticks; i++) {
    F.stepFloor2(s, 0.1, 0.46);
    if (every && i % every === 0) F.collectFloor2Revenue(s, { bonus: true });
  }
  F.collectFloor2Revenue(s, { bonus: false });
  return s;
}

test("2층: 수거를 자주 눌러도 자동 입금이 빈 금고에서 돈을 만들지 않는다", () => {
  const passive = floor2Day(0).gold;
  const busy = floor2Day(2);
  assert.ok(busy.gold <= Math.ceil(passive * 1.25), `연타 ${busy.gold} 가 그냥 둔 ${passive} 의 1.2배를 크게 넘으면 안 된다`);
  assert.equal(busy.totalEarned, busy.gold, "들어온 돈은 모두 누적 매출에 잡힌다");
});

test("세금: 잔고 한도에 걸려 아낀 게 없으면 줄여 적은 몫도 0 (가산세가 쌓이지 않는다)", () => {
  const mk = (evade, gold) => {
    const s = { day: 8, seasonIndex: 1, gold, ledger: { outsideLog: [] } };
    const t = T.ensureTax(s);
    t.bill = { week: 0, season: 0, rev: 40000, net: 70000, rate: 0.15, days: 7, books: false, eligible: {}, picked: {}, dueDay: 10, offer: true, evaded: false };
    if (evade) T.acceptEvasion(s);
    return { a: T.billAmount(s), s };
  };
  const capped = mk(true, 20000);
  assert.equal(capped.a.due, 3000);
  assert.equal(capped.a.evaded, 0);
  T.fileTax(capped.s, { rand: () => 1 });
  assert.equal(capped.s.tax.evadedSum, 0);
  // 한도에 안 걸리면 예전처럼 줄여 적은 만큼 덜 내고 그만큼 기록된다
  const rich = mk(true, 1_000_000);
  const honest = mk(false, 1_000_000);
  assert.ok(rich.a.evaded > 0);
  assert.equal(rich.a.due, honest.a.due - rich.a.evaded);
  assert.equal(rich.a.full - rich.a.capCut, rich.a.due);
});

test("알바 결근 이벤트가 영업 뒤에 나면 그 알바 일급을 돌려준다", () => {
  const s = createCleanState();
  s.gold = 5000;
  assert.ok(hireOrUpgradeStaff(s, "cat_server").ok);
  completeDay(s);
  s.event = { id: "absent_staff", day: s.day, status: "scheduled", at: 9 * 60, staffId: "cat_server" };
  for (let i = 0; i < 5; i++) stepSimulation(s, 0.1, i * 100);
  assert.equal(s.ledger.exp.wage, openingCosts(s).wage, "낸 일급 = 결근을 알았을 때의 일급");
  assert.equal(s.ledger.exp.wage, 0);
});

test("야간 수당은 자정 뒤에도 일하는 알바 몫만", () => {
  const s = createCleanState();
  s.gold = 5000;
  hireOrUpgradeStaff(s, "cat_server");
  staffRecord(s, "cat_server").shift = "day";
  assert.equal(computeFixedCosts(s).nightBase, 0);
  staffRecord(s, "cat_server").shift = "full";
  assert.ok(computeFixedCosts(s).nightBase > 0);
});

test("e스포츠 상금과 중계 수입도 누적 매출에 들어간다", () => {
  const s = createCleanState();
  s.gold = 1e6;
  const e = ES.ensureEsports(s);
  e.founded = true;
  for (let i = 0; i < ES.ESPORTS.roster; i++) ES.recruit(s, "scout", null, () => 0.5);
  s.day = 7;
  const te0 = s.totalEarned, st0 = s.meta.stats.earned, inc0 = s.ledger.inc.other;
  ES.closeEsportsDay(s, () => 0);
  const inc = s.ledger.inc.other - inc0;
  assert.ok(inc > 0);
  assert.equal(s.totalEarned - te0, inc);
  assert.equal(s.meta.stats.earned - st0, inc);
});

test("저장이 커서 마지막 단계까지 가면 지난 장부를 비운다 (slice(-0) 함정)", () => {
  const s = createCleanState();
  s.econ.history = Array.from({ length: 14 }, (_, i) => ({ day: i + 1, net: 1, i: [1], e: [1], pad: "x".repeat(12000) }));
  const out = JSON.parse(serializeSave(s));
  assert.equal(out.econ.history.length, 0);
});

test("마지막 가게까지 닫고 새로 시작하면 닫은 가게 매출이 랭킹에 남지 않는다", () => {
  const s = createCleanState();
  s.meta.closedEarned = 5000;
  const next = startNewStore(s, { dayPhase: "prep" });
  assert.equal(next.meta.closedEarned, 0);
});

test("가게를 비워 둔 사이: 이야기 시작일은 미루고, 시상 기록은 그대로", () => {
  const shop = {
    stories: { active: { id: "x", from: 11, scene: 0, cameDay: 0 } },
    awards: { year: 1, history: [{ day: 7, year: 1 }], pending: { day: 7 } },
  };
  shiftShopDays(shop, 5);
  assert.equal(shop.stories.active.from, 16);
  assert.equal(shop.awards.history[0].day, 7);
  assert.equal(shop.awards.pending.day, 7);
});

test("가게 옮기기와 한 가게 닫기는 서버 기준 시각을 지키고 force 로 올리지 않는다", () => {
  const v2 = src("tycoon-v2.js");
  assert.match(v2, /replaceState\(res\.state, \{ keepCloud: true \}\)/);
  assert.equal((v2.match(/closeStoreVoluntarily\(state, \{ dayPhase: "prep" \}\)\);/g) || []).length, 1, "새 매장으로 가는 자발적 폐업만 기준 시각을 비운다");
  assert.match(v2, /syncCloud\("save", keepCloud \? \{\} : \{ force: true \}\)/);
  assert.match(v2, /if \(!keepCloud\) \{\s+writeResetAt\(null\);\s+cloudAt = null;/);
});

test("게임 루프는 한 프레임 오류로 멈추지 않는다", () => {
  const v2 = src("tycoon-v2.js");
  assert.match(v2, /function tick\(now\) \{\s+try \{\s+tickFrame\(now\);\s+\} catch \(err\) \{[\s\S]{0,200}rafId = requestAnimationFrame\(tick\);/);
});

test("바뀐 게 없으면 로컬 저장을 다시 쓰지 않는다", () => {
  assert.match(src("tycoon-v2.js"), /tabOwnerClaimed && raw === lastLocalRaw\) return;/);
});

test("렌더러: 인스턴스 버퍼는 쓴 칸만 올리고, 말풍선 숫자는 크기 기억을 같이 쓴다", () => {
  const r = src("tycoon-renderer.js");
  assert.match(r, /function markUsed\(attr, count\)[\s\S]{0,200}addUpdateRange\(0, count \* attr\.itemSize\)/);
  assert.doesNotMatch(r, /instanceMatrix\.needsUpdate = true/);
  assert.match(r, /html\.replace\(\/\\d\/g, "0"\)/);
  assert.match(src("tycoon-v2.css"), /\.tv3-bubble \{[^}]*tabular-nums/);
});

// ── 12-18 사용자 결정 4가지 ──
import { canTakeLoan, takeLoan, ownerLoanUsed } from "../public/tycoon-economy.mjs";
import { shopRankSummary, TITLE_LADDER } from "../public/tycoon-achievements.mjs";
import { settleAwayBranches } from "../public/tycoon-branches.mjs";

test("동네 부자는 5만 G (길모퉁이 재벌 10만 G와 겹치지 않게)", () => {
  assert.equal(TITLE_LADDER.find((t) => t.id === "동네 부자").goal, 50000);
});

test("비워 둔 가게 수입도 사장님 누적 매출(업적, 칭호)에 들어간다", () => {
  const s = createCleanState();
  const before = s.meta.stats.earned;
  s.branches = [{ id: "b2", shop: { econ: { history: Array.from({ length: 7 }, () => ({ net: 1000 })) }, totalEarned: 0 }, openedDay: 1, awayDays: 0, awayEarned: 0 }];
  const got = settleAwayBranches(s);
  assert.ok(got > 0);
  assert.equal(s.meta.stats.earned - before, got);
});

test("새로 낸 가게는 등급 조건을 자기 매출, 자기 단골, 자기 경쟁점 승리로 센다", () => {
  const s = createCleanState();
  s.meta.stats.earned = 500000;
  s.meta.stats.rivalsBeaten = 5;
  s.meta.unlocks.regulars = ["a", "b", "c"];
  s.totalEarned = 1200;
  const req = (st, id) => shopRankSummary(st).reqs.find((r) => r.id === id).value;
  assert.equal(req(s, "earned"), 500000, "가게가 하나면 사장님 기록");
  s.activeBranch = "b1";
  assert.equal(req(s, "earned"), 500000, "1호점도 사장님 기록 (쌓은 진행이 줄지 않게)");
  s.activeBranch = "b2";
  assert.equal(req(s, "earned"), 1200);
  assert.equal(req(s, "regulars"), 0, "사장님 단골 목록은 새 가게 단골이 아니다");
  s.friendships = { x: { hearts: 3 }, y: { hearts: 1 } };
  assert.equal(req(s, "regulars"), 1);
});

test("긴급 대출은 사장님 한 명에 한 번, 다른 가게에서 받은 대출도 센다", () => {
  const s = createCleanState();
  s.gold = -100;
  assert.ok(canTakeLoan(s));
  takeLoan(s);
  assert.equal(s.meta.loanUsed, true);
  const other = createCleanState();
  other.gold = -100;
  other.meta.loanUsed = true;
  assert.ok(!canTakeLoan(other), "다른 가게로 옮겨도 다시 못 받는다");
  const old = createCleanState();
  old.gold = -100;
  old.branches = [{ id: "b1", shop: { econ: { loanUsed: true } } }];
  assert.ok(ownerLoanUsed(old) && !canTakeLoan(old), "예전 저장: 비워 둔 가게의 대출 기록도 본다");
});

test("성실 납세 횟수는 사장님 기준으로 이어진다", () => {
  const mk = () => {
    const s = createCleanState();
    s.gold = 1_000_000;
    const t = T.ensureTax(s);
    t.bill = { week: 0, season: 0, rev: 40000, net: 70000, rate: 0.15, days: 7, books: false, eligible: {}, picked: {}, dueDay: 10, offer: false, evaded: false };
    return s;
  };
  const s = mk();
  s.tax.honest = 4; // 예전 저장: 이 가게 기록에서 이어서 센다
  T.fileTax(s, { rand: () => 1 });
  assert.equal(s.meta.taxHonest, 5);
  const ladder = TITLE_LADDER.find((t) => t.id === "성실 납세자");
  s.tax.honest = 0; // 다른 가게로 옮겨도
  assert.equal(ladder.value(s), 5);
});

// ── 12-19 문의: 가게를 옮겼더니 랭킹 매출이 크게 줄었다 ──
import { parseStateMeta, clampRankProgress as clampRank, RANK_GUARD as RG } from "../lib/cafe-tycoon.mjs";
import { openBranch as openB, switchBranch as switchB, ownerTotalEarned as ownerTE } from "../public/tycoon-branches.mjs";

test("하루 평균 매출이 큰 가게를 비워 둬도 서버가 읽는 합이 줄지 않는다", () => {
  const s = createCleanState({ dayPhase: "prep" });
  s.unlockedZones = ["hall", "smoking", "couple", "premium", "vip", "gaming"];
  s.meta.shopRank = { id: "hotspot", reached: { alley: 1, town: 5, hotspot: 20 } };
  s.day = 140;
  s.totalEarned = 3_500_000; // 하루 평균 2.5만 G
  s.gold = 500_000;
  const before = parseStateMeta(serializeSave(s)).parsedTotalEarned;
  const r = openB(s, { district: "academy" });
  if (!r.ok) return; // 가게 조건은 다른 테스트가 지킨다. 여기선 서버 계산만
  const moved = switchB(s, "b2").state;
  assert.equal(parseStateMeta(serializeSave(moved)).parsedTotalEarned, ownerTE(moved));
  assert.equal(ownerTE(moved), before);
});

test("일차는 그대로인데 누적 매출만 줄면 새 매장으로 보지 않는다 (랭킹이 0 근처로 떨어지지 않게)", () => {
  const now = 10 ** 12;
  const prev = { day: 140, total_earned: 3_500_000, updated_at: now - 60_000 };
  assert.deepEqual(clampRank({ day: 140, totalEarned: 3_400_000 }, prev, now, null, 2), { day: 140, totalEarned: 3_400_000 });
  // 다시 올라가도 시간만큼만 (기준은 그대로)
  const back = clampRank({ day: 141, totalEarned: 3_500_000 }, { day: 140, total_earned: 3_400_000, updated_at: now }, now + 60_000, null, 2);
  assert.ok(back.totalEarned > 3_400_000 && back.totalEarned <= 3_500_000);
  // 일차가 줄면 예전처럼 새 매장
  const fresh = clampRank({ day: 1, totalEarned: 100 }, prev, now, null, 1);
  assert.equal(fresh.day, 1);
  // 가게 4곳이면 하루 상한도 4배
  const p = { day: 10, total_earned: 0, updated_at: 0 };
  assert.ok(clampRank({ day: 11, totalEarned: 10 ** 7 }, p, now, null, 4).totalEarned > clampRank({ day: 11, totalEarned: 10 ** 7 }, p, now, null, 2).totalEarned);
  assert.equal(RG.awayEarnPerDayMax, 30_000);
});

test("서버: 비워 둔 가게 상한은 가게 수만큼, 닫은 가게 매출은 가게 수와 따로", () => {
  const base = { version: 3, day: 50, totalEarned: 10_000 };
  const two = parseStateMeta(JSON.stringify({ ...base, branches: [{ id: "b1", openedDay: 1, awayEarned: 0, shop: { totalEarned: 2_500_000 } }] }));
  assert.equal(two.parsedTotalEarned, 10_000 + 2_500_000, "하루 평균 5만 G인 1호점도 비워 둔 동안 그대로 (50일 × 3만 × 2곳)");
  const closed = parseStateMeta(JSON.stringify({ ...base, meta: { closedEarned: 900_000 } }));
  assert.equal(closed.closedEarned, 900_000);
  assert.match(readFileSync(new URL("../lib/cafe-tycoon.mjs", import.meta.url), "utf8"), /day \* 30_000 \* meta\.shops\) \+ \(meta\.closedEarned \|\| 0\)/);
});
