// 12-11 검수 「저장·동기화」 고침: 같은 브라우저 두 창 덮어쓰기 방지, 연결 코드 남은 시간, 서버 저장 한 줄 세우기
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  shouldYieldTab, tabOwner, isTabStale, linkRemainMs, LINK_CODE_LIFE_MS, mergeSaveOpts,
} from "../public/tycoon-cloud.mjs";

const SAVE = "gilmotungi-tycoon-v2-save";
const SCN = "gilmotungi-tycoon-v2-scenario";
const OWNER = "gilmotungi-tycoon-v2-tab";
const base = { saveKeys: [SAVE, SCN], ownerKey: OWNER, tabId: "me" };
const ui = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
const css = readFileSync(new URL("../public/tycoon-v2.css", import.meta.url), "utf8");

test("다른 창이 저장을 쓰면 이 창은 물러난다", () => {
  assert.equal(shouldYieldTab({ ...base, key: SAVE, newValue: "{}" }), true);
  assert.equal(shouldYieldTab({ ...base, key: SCN, newValue: "{}" }), true);
  assert.equal(shouldYieldTab({ ...base, key: SAVE, newValue: null }), true, "다른 창이 저장을 지웠을 때도");
  assert.equal(shouldYieldTab({ ...base, key: null }), true, "localStorage.clear()");
});

test("주인 표시가 남의 것이면 물러나고, 내 것·상관없는 키면 그대로", () => {
  assert.equal(shouldYieldTab({ ...base, key: OWNER, newValue: JSON.stringify({ id: "other", at: 1 }) }), true);
  assert.equal(shouldYieldTab({ ...base, key: OWNER, newValue: JSON.stringify({ id: "me", at: 1 }) }), false);
  assert.equal(shouldYieldTab({ ...base, key: OWNER, newValue: null }), true, "주인 표시가 지워짐 = 다른 창이 초기화");
  assert.equal(shouldYieldTab({ ...base, key: "gilmotungi-tycoon-v2-sfx", newValue: "0" }), false);
  assert.equal(shouldYieldTab({ ...base, key: "gilmotungi-tycoon-v2-cloud-at", newValue: "5" }), false);
});

test("주인 표시 읽기는 깨진 값에 안전하다", () => {
  assert.equal(tabOwner(JSON.stringify({ id: "a" })), "a");
  for (const bad of [null, undefined, "", "{", "5", "null", JSON.stringify({ id: 3 })]) assert.equal(tabOwner(bad), "");
});

test("뒤로·앞으로 캐시에서 되살아난 창: 주인이 바뀌었거나 저장이 달라졌으면 낡은 창", () => {
  const mine = JSON.stringify({ id: "me", at: 1 });
  const other = JSON.stringify({ id: "other", at: 2 });
  assert.equal(isTabStale({ ownerRaw: other, tabId: "me", storedRaw: "A", knownRaw: "A" }), true);
  assert.equal(isTabStale({ ownerRaw: mine, tabId: "me", storedRaw: "B", knownRaw: "A" }), true);
  assert.equal(isTabStale({ ownerRaw: mine, tabId: "me", storedRaw: "A", knownRaw: "A" }), false);
  assert.equal(isTabStale({ ownerRaw: null, tabId: "me", storedRaw: null, knownRaw: null }), false, "가게가 아직 없는 창");
  assert.equal(isTabStale({ ownerRaw: null, tabId: "me", storedRaw: "A", knownRaw: null }), false, "주인 표시가 없으면 내용만으로는 단정하지 않는다");
});

test("연결 코드 남은 시간은 받은 뒤 흐른 시간으로만 센다 (기기 시계와 무관)", () => {
  assert.equal(LINK_CODE_LIFE_MS, 10 * 60_000);
  assert.equal(linkRemainMs(1000, 1000), LINK_CODE_LIFE_MS);
  assert.equal(linkRemainMs(1000, 61_000), LINK_CODE_LIFE_MS - 60_000);
  assert.equal(linkRemainMs(1000, 1000 + LINK_CODE_LIFE_MS), 0);
  assert.equal(linkRemainMs(1000, 1000 + LINK_CODE_LIFE_MS * 3), 0);
  assert.equal(linkRemainMs(5000, 1000), LINK_CODE_LIFE_MS, "시계가 거꾸로 가도 수명을 넘지 않는다");
  assert.equal(linkRemainMs(NaN, 1000), 0);
  // 화면 코드가 기기 시계(Date.now)로 만료를 판단하지 않는다
  assert.doesNotMatch(ui, /linkUi\.expiresAt/);
  assert.match(ui, /linkRemainMs\(linkUi\.gotAt, performance\.now\(\)\)/);
});

test("서버와 수명 상수가 같다", async () => {
  const { LINK } = await import("../lib/cafe-tycoon.mjs");
  assert.equal(LINK.lifeMs, LINK_CODE_LIFE_MS);
});

test("대기 중인 저장 요청을 합칠 때 force·newShop 을 잃지 않는다", () => {
  assert.deepEqual(mergeSaveOpts({}, {}), { force: false, newShop: false });
  assert.deepEqual(mergeSaveOpts({ force: true }, {}), { force: true, newShop: false });
  assert.deepEqual(mergeSaveOpts({ force: true }, { newShop: true }), { force: true, newShop: true });
  assert.deepEqual(mergeSaveOpts(undefined, { newShop: true }), { force: false, newShop: true });
});

test("물러난 창은 저장·서버 올리기·시뮬레이션을 하지 않는다", () => {
  assert.match(ui, /function yieldTab\(\) \{[\s\S]{0,200}tabYielded = true;\s*localSaveFrozen = true;/);
  assert.match(ui, /function syncCloud\(action = "save", opts = \{\}\) \{\s*if \(tabYielded\) return Promise\.resolve\(false\);/);
  assert.match(ui, /if \(TEST_SERVER_NO_SAVE \|\| localSaveFrozen\) return;\s*let raw;/, "persistLocalSave 는 frozen 이면 쓰지 않는다");
  assert.match(ui, /if \(maintPhase === "on" \|\| tabYielded \|\| activeNpc \|\| tourEl\) return true;/);
  assert.match(ui, /다른 창에서 게임이 열려 있어요/);
  assert.match(ui, /여기서 이어하기/);
});

test("저장 요청: 시간 제한·한 번에 하나·숨길 때 keepalive", () => {
  assert.match(ui, /AbortSignal\.timeout === "function"\) return AbortSignal\.timeout\(ms\)/);
  assert.match(ui, /body: JSON\.stringify\(\{ member: memberId,[^\n]*\n\s*signal: timeoutSignal\(\),/);
  assert.match(ui, /if \(action === "save" && cloudBusy\) \{/);
  assert.match(ui, /encode\(body\)\.length < 60_000/);
  assert.match(ui, /function pushCloudOnHide\(\)/);
  assert.equal((ui.match(/pushCloudOnHide\(\);/g) || []).length, 2, "pagehide · visibilitychange(hidden) 두 곳");
});

test("깨진 로컬 저장은 원문을 따로 남기고 안내한다 · 완전 초기화는 시나리오 기록도 지운다", () => {
  assert.match(ui, /if \(!localStorage\.getItem\(CORRUPT_KEY\)\) localStorage\.setItem\(CORRUPT_KEY, raw\);/);
  assert.match(ui, /if \(localSaveCorrupt && !TEST_SERVER_NO_SAVE\) showCorruptSaveNotice\(\);/);
  assert.match(ui, /label: "서버 저장 불러오기"/);
  assert.match(ui, /function clearAllPlayRecords\(\) \{[\s\S]{0,300}SCENARIO_KEY, CORRUPT_KEY,/);
  // 이어받기: 큰 저장 → 기기 ID 순서, 초기화 시각 표시는 지운다
  assert.match(ui, /localStorage\.setItem\(SAVE_KEY, serializeSave\(next\)\);\s*wrote = true;\s*if \(member\) localStorage\.setItem\(MEMBER_KEY, member\);[\s\S]{0,120}localStorage\.removeItem\(RESET_AT_KEY\);/);
});

test("줄이기 설정: 잘못된 반복 횟수 값이 없고, 프로필 점은 한 번만 움직인다", () => {
  assert.doesNotMatch(css, /animation-iteration-count:\s*1ms/);
  assert.match(css, /animation-iteration-count: 1 !important/);
  assert.doesNotMatch(css, /tv2-profile-pulse[^;]*infinite/);
  assert.match(css, /html\.tv2-reduce-fx \.tv2-profile-dot\.is-new \{ animation: none; \}/);
  assert.match(css, /\.tv2-event\.is-covered \{ visibility: hidden; pointer-events: none; \}/);
});
