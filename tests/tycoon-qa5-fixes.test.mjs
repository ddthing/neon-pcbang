// 뮤즈 QA5 버그리포트(2026-12-05) 반영: 이름 중복, 장부 합계, 붓기 피드백, 모달·토스트·가격 표기.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  createCleanState, spawnCustomerAt, stepSimulation, computeDaySummary, buyNeighborSnack, ZONES,
} from "../public/tycoon-engine.mjs";
import { ownerNameBesideTitle } from "../public/tycoon-achievements.mjs";
import { BALANCE } from "../public/tycoon-balance.mjs";
import { RANKING_SQL } from "../lib/cafe-tycoon.mjs";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");

test("QA5-1: 기본 이름 + 칭호가 「초보 사장님 사장님」으로 겹치지 않는다", () => {
  assert.equal(ownerNameBesideTitle("사장님", "초보 사장님"), "");
  assert.equal(ownerNameBesideTitle("", "초보 사장님"), "");
  assert.equal(ownerNameBesideTitle("민트", "초보 사장님"), "민트");
  assert.equal(ownerNameBesideTitle("사장님", "얼리 테스터"), "사장님");
  assert.equal(ownerNameBesideTitle("사장님", ""), "사장님");
  const renderer = read("public/tycoon-renderer.js");
  assert.match(renderer, /ownerNameBesideTitle\(state\.ownerName, state\.equippedTitle\)/);
  const ui = read("public/tycoon-v2.js");
  assert.ok((ui.match(/ownerNameBesideTitle\(/g) || []).length >= 3, "프로필·방명록·랭킹에서 같은 규칙을 쓴다");
});

test("QA5-1: 랭킹은 서버 isMine 으로 내 가게를 구분하고 store_id 를 노출하지 않으며 「내 가게」 배지를 단다", () => {
  assert.match(RANKING_SQL, /\bmember_id\b/);
  assert.doesNotMatch(RANKING_SQL, /\bstore_id\b/);
  const tycoonLib = read("lib/cafe-tycoon.mjs");
  assert.match(tycoonLib, /export async function listTycoonRankings\(/);
  assert.match(tycoonLib, /\bisMine:/);
  const ui = read("public/tycoon-v2.js");
  assert.match(ui, /function isMyRankRow\(rk\)/);
  assert.match(ui, /rk\.isMine/);
  assert.match(ui, /"tv2-rank-me", "내 가게"/);
});

test("QA5-2: 장부 변동 내역 합계가 실제 보유 골드와 일치하고 블루스크린 환불 금액이 남는다", () => {
  const s = createCleanState();
  s.dayPhase = "open";
  s.minutes = 12 * 60;
  s.spawnCooldown = 9999;
  s.ledger.openingGold = s.gold;
  const seat = { ...ZONES[0].seats[0], zoneId: ZONES[0].id };
  const c = spawnCustomerAt(s, seat, { sat: 70, profile: { crowd: "univ", game: null } });
  c.state = "sitting";
  c.x = seat.x; c.y = seat.y; c.path = [];
  c.regular = false; c.regularRequest = null;
  c.followUp = null;
  c.needChecked = true;
  c.elapsed = c.stayDuration + 1;
  s.seatStates[seat.id].need = "repair";
  stepSimulation(s, 0.05, Date.now());
  assert.equal(s.ledger.lostBy.repair, 1);
  assert.ok(s.ledger.repairRefundGold > 0, "환불한 요금이 금액으로 기록된다");
  // 영업 외 현금 변동이 섞여도 합계가 맞아야 한다
  buyNeighborSnack(s, 20);
  s.gold += 7; // 기록 안 된 변동 → 「기타 현금 변동」으로 잡힌다
  const sum = computeDaySummary(s);
  assert.equal(sum.repairRefundGold, s.ledger.repairRefundGold);
  assert.equal(Math.round(sum.ledgerTrailTotal), Math.round(sum.cashBeforeSettlement));
  const ui = read("public/tycoon-v2.js");
  // 12-09: 화면은 한 줄 식 — 시작 잔고 + 번 돈 − 운영비 − 산 것 + 그 밖에 받은 돈 = 오늘 잔고
  assert.equal(Math.round(sum.openingGold + sum.incTotal - sum.expTotal - sum.outsideSpent + sum.outsideGot), sum.projectedGold);
  assert.match(ui, /calcRow\("=", "오늘 잔고", sum\.projectedGold/);
  assert.match(ui, /calcRow\("−", "산 것", sum\.outsideSpent\)/);
});

test("QA5-3: 붓기는 누른 실제 시간으로 게이지를 채우고 결과를 토스트로 남긴다", () => {
  const ui = read("public/tycoon-v2.js");
  assert.match(ui, /function syncPourFill\(sess\)/);
  assert.match(ui, /performance\.now\(\) - sess\.holdStart/);
  assert.match(ui, /setPointerCapture/);
  assert.match(ui, /덜 부었어요|너무 많이 부었어요/);
  assert.match(ui, /손님 자리로 가져가는 중/);
});

test("QA5 중: 패치노트·이웃 간식·매점 가격·이벤트 시한·정산창 높이·계산 대기 완화", () => {
  const ui = read("public/tycoon-v2.js");
  const css = read("public/tycoon-v2.css");
  assert.match(ui, /openPatchNotesModal\(\{ force: true, returnTo: "settings" \}\)/);
  assert.match(ui, /사먹기 · \$\{NB_SNACK_COST\}G/);
  assert.doesNotMatch(ui, /note: "자리 편하고 라면 최고예요!"/, "간식 구매가 방명록을 대신 쓰지 않는다");
  assert.match(ui, /<b class="tv2-mbar-price">\$\{price\}G/);
  assert.match(ui, /function holdEventDeadlineWhileInteracting\(\)/);
  assert.ok(BALANCE.events.decideWindowMin / BALANCE.gameMinPerSec >= 8, "선택 카드는 최소 8초");
  assert.match(css, /max-height: calc\(100dvh/);
  const mc = BALANCE.manualCheckout;
  assert.ok((mc.maxWaitSec - mc.warnSec) * mc.satDropPerSec <= 20, "계산 대기 한 번 최대 감점 ≤ 20점");
});
