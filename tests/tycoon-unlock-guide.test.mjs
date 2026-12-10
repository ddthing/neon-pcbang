// 해금 안내 (노션 「[PC방] 해금 안내 시스템」 12-10): 열리는 순간 한 장씩, 본 것은 저장, 기존 가게는 지금 열린 것을 본 것으로.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCleanState } from "../public/tycoon-engine.mjs";
import {
  UNLOCK_GUIDES, ensureUnlockSeen, pendingUnlockGuides, markUnlockSeen, seenUnlockGuides, normalizeUnlockSeen, guideFor,
} from "../public/tycoon-unlock-guide.mjs";
import { migrateSave, serializeSave } from "../public/tycoon-save.mjs";
import { BALANCE } from "../public/tycoon-balance.mjs";

// 한국 시각 기준 날짜 (행사 없는 날 / 크리스마스 / 공동 목표 / 제야)
const KST = (iso) => Date.parse(`${iso}+09:00`);
const PLAIN = KST("2026-11-10T12:00:00");
const keys = (list) => list.map((x) => x.key);

const freshShop = () => createCleanState({ dayPhase: "prep" });
const veteran = (patch = {}) => {
  const s = freshShop();
  s.day = 30;
  s.meta.stats.days = 29;
  Object.assign(s, patch);
  return s;
};

test("새 가게: 빈 기록에서 시작해 레벨이 오르면 그 기능만 차례로 안내한다", () => {
  const s = freshShop();
  assert.deepEqual(pendingUnlockGuides(s, PLAIN), [], "Lv.1 새 가게는 안내할 게 없다");
  assert.deepEqual(s.meta.unlockSeen, {});
  s.level = BALANCE.unlockLevel.pricing;
  assert.deepEqual(keys(pendingUnlockGuides(s, PLAIN)), ["lv-pricing"]);
  s.level = 6; // 한 번에 여러 개가 열리면 표 순서대로 줄 선다
  assert.deepEqual(keys(pendingUnlockGuides(s, PLAIN)), ["lv-pricing", "lv-snackops", "lv-staffmgmt", "lv-floor2", "lv-missions", "lv-night"]);
  markUnlockSeen(s, "lv-pricing", 4);
  assert.equal(s.meta.unlockSeen["lv-pricing"], 4, "본 날(게임 일차)을 남긴다");
  assert.equal(pendingUnlockGuides(s, PLAIN)[0].key, "lv-snackops");
  markUnlockSeen(s, keys(pendingUnlockGuides(s, PLAIN))); // 모두 건너뛰기
  assert.deepEqual(pendingUnlockGuides(s, PLAIN), []);
  markUnlockSeen(s, "lv-pricing", 9);
  assert.equal(s.meta.unlockSeen["lv-pricing"], 4, "이미 본 날은 덮어쓰지 않는다");
});

test("기존 가게(사용자 승인): 처음 볼 때 이미 열린 것은 본 것(0)으로 채우고 새로 열리는 것만 안내", () => {
  const s = veteran({ level: 7 });
  s.meta.shopRank = { id: "hotspot", reached: { alley: 1, town: 5, hotspot: 20 } };
  s.tax = { ...(s.tax || {}), filings: 2 };
  assert.deepEqual(pendingUnlockGuides(s, PLAIN), []);
  for (const k of ["lv-pricing", "lv-night", "rank-town", "rank-hotspot", "tax"]) assert.equal(s.meta.unlockSeen[k], 0, k);
  assert.equal("lv-missions-gold" in s.meta.unlockSeen, false);
  s.level = 10;
  assert.deepEqual(keys(pendingUnlockGuides(s, PLAIN)), ["lv-missions-gold"]);
  s.meta.shopRank.id = "landmark";
  assert.deepEqual(keys(pendingUnlockGuides(s, PLAIN)), ["lv-missions-gold", "rank-landmark", "esports"], "지역 대표 → 3층·e스포츠 팀");
  // 모아보기: 자동으로 채운 것도 표 순서로
  const log = seenUnlockGuides(s).map((x) => x.key);
  assert.deepEqual(log, ["lv-pricing", "lv-snackops", "lv-staffmgmt", "lv-floor2", "lv-missions", "lv-night", "rank-town", "rank-hotspot", "tax"]);
});

test("해마다 도는 행사는 해마다 한 번, 시나리오에서는 안내하지 않는다", () => {
  const s = veteran();
  ensureUnlockSeen(s, PLAIN);
  const xmas26 = KST("2026-12-20T15:00:00");
  assert.deepEqual(keys(pendingUnlockGuides(s, xmas26)), ["xmas-2026", "coop-2026-xmas"]);
  markUnlockSeen(s, ["xmas-2026", "coop-2026-xmas"]);
  assert.deepEqual(pendingUnlockGuides(s, xmas26), []);
  assert.deepEqual(keys(pendingUnlockGuides(s, KST("2027-12-19T10:00:00"))), ["xmas-2027"], "다음 해 크리스마스는 다시");
  // 제야의 종은 tycoon-newyear.mjs 처럼 기기 현지 시각으로 판단한다
  assert.equal(keys(pendingUnlockGuides(s, new Date(2026, 11, 31, 20).getTime())).includes("bell-2027"), true, "12-31 저녁 제야의 종");
  assert.equal(keys(pendingUnlockGuides(s, new Date(2026, 11, 31, 10).getTime())).includes("bell-2027"), false, "낮에는 아직");
  assert.equal(guideFor("xmas-2026").id, "xmas");
  assert.equal(guideFor("bell-2027").id, "bell");
  assert.equal(guideFor("nope"), null);
  s.scenario = { id: "shark" };
  assert.deepEqual(pendingUnlockGuides(s, xmas26.valueOf() + 365 * 86400_000), []);
});

test("저장: 본 기록이 저장·불러오기·기기 이동에 그대로 남고, 망가진 값은 정리된다", () => {
  const s = freshShop();
  s.level = 3;
  markUnlockSeen(s, ["lv-pricing"], 5);
  const back = migrateSave(JSON.parse(serializeSave(s))).state;
  assert.deepEqual(back.meta.unlockSeen, { "lv-pricing": 5 });
  assert.deepEqual(normalizeUnlockSeen({ a: "3", b: -2, c: "x", [`${"k".repeat(41)}`]: 1 }), { a: 3, b: 0, c: 0 });
  assert.equal(normalizeUnlockSeen([1, 2]), undefined);
  const old = freshShop();
  delete old.meta.unlockSeen;
  assert.equal(migrateSave(JSON.parse(serializeSave(old))).state.meta.unlockSeen, undefined, "옛 저장은 없는 그대로 (화면이 처음 볼 때 준비)");
});

test("문구 원칙: 모든 안내에 제목·한 줄 설명이 있고 과장·홍보 문구가 없다", () => {
  const ids = new Set();
  for (const g of UNLOCK_GUIDES) {
    assert.ok(!ids.has(g.id), `id 중복 ${g.id}`);
    ids.add(g.id);
    assert.ok(g.title && g.line, g.id);
    assert.ok(g.line.length <= 70, `${g.id} 한 줄 설명이 길다 (${g.line.length}자)`);
    assert.ok(Array.isArray(g.detail) && g.detail.length <= 3, `${g.id} 자세히는 2~3줄`);
    assert.doesNotMatch([g.line, ...g.detail].join(" "), /!|최고의|놀라운|대박|지금 바로/, g.id);
  }
});

test("화면: 영업 준비 중에만, 다른 창·축하 카드 뒤로 한 장씩 · 확인을 눌러야 본 것 · 설정에 모아보기", () => {
  const ui = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  const fn = ui.slice(ui.indexOf("function checkUnlockGuides()"), ui.indexOf("function showUnlockCard("));
  assert.match(fn, /state\.dayPhase !== "prep"/, "영업 중에는 띄우지 않는다");
  assert.match(fn, /activeTab \|\| activeNpc \|\| cookSession \|\| noticeOpen \|\| ledgerOpen/);
  assert.match(fn, /tv2-levelup/, "레벨업 카드가 먼저");
  const card = ui.slice(ui.indexOf("function showUnlockCard("), ui.indexOf("function showUnlockCard(") + 2600);
  assert.match(card, /"건너뛰기"/, "건너뛰기는 늘 있다");
  assert.match(card, /자세히/);
  assert.doesNotMatch(card, /setTimeout/, "저절로 사라지지 않는다 (확인을 눌러야 본 것)");
  assert.match(ui, /checkUnlockGuides\(\);\n\s*checkCoachHints\(\);/);
  assert.match(ui, /if \(unlockEl\) return; \/\/ 해금 안내 카드가 떠 있으면/);
  assert.match(ui, /해금 안내 모아보기/);
  assert.match(ui, /activeTab === "unlocks"/);
});
