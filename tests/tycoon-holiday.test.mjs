// 12-13 사용자 「주변 상가로 PC방 휴일을 만들어 힐링하는 날」 · 7일마다 · 앨범(사장님 옷차림 그대로) · 목욕탕·빵집·카페
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCleanState, completeDay, startBusinessDay } from "../public/tycoon-engine.mjs";
import { HOLIDAY, HOLIDAY_PLACES, canTakeHoliday, startHoliday, onHoliday, placesLeft, visitPlace, finishHoliday, holidayAlbum, BATH_TOWEL, BATH_ROBE } from "../public/tycoon-holiday.mjs";

function sunday() {
  const s = createCleanState({ dayPhase: "prep" });
  s.day = 7; // 1일차 = 월요일
  return s;
}

test("일요일 오픈 준비 중에만 쉬기를 고를 수 있다", () => {
  const s = sunday();
  assert.equal(canTakeHoliday(s), true);
  const mon = createCleanState({ dayPhase: "prep" });
  assert.equal(canTakeHoliday(mon), false);
  const open = sunday(); open.dayPhase = "open";
  assert.equal(canTakeHoliday(open), false);
});

test("쉬는 날: 문을 못 열고, 2곳까지 들르며 옷차림 그대로 앨범에 남는다", () => {
  const s = sunday();
  assert.equal(startHoliday(s).ok, true);
  assert.equal(onHoliday(s), true);
  assert.equal(startBusinessDay(s).ok, false);
  assert.equal(placesLeft(s).length, HOLIDAY_PLACES.length);
  const look = { avatar: "abc", catBoss: false, parts: ["hat_x"] };
  assert.equal(visitPlace(s, "bathhouse", look).ok, true);
  assert.equal(visitPlace(s, "bathhouse", look).ok, false);
  assert.equal(visitPlace(s, "cafe", look).ok, true);
  assert.equal(placesLeft(s).length, 0);
  assert.equal(visitPlace(s, "bakery", look).ok, false);
  const album = holidayAlbum(s);
  assert.equal(album.length, HOLIDAY.visits);
  // 목욕탕 사진은 양머리 수건을 쓴 모습 (모르는 파츠 hat_x 는 머리 칸이 아니라 그대로 남는다), 카페는 옷차림 그대로
  assert.deepEqual(album[0], { day: 7, place: "bathhouse", avatar: "abc", catBoss: false, parts: ["hat_x", BATH_TOWEL, BATH_ROBE] });
  assert.deepEqual(album[1].parts, ["hat_x"]);
});

test("쉬는 날 목욕탕: 양머리 수건과 목욕 가운은 처음 한 번만 받고, 머리와 몸에 입은 것 대신 사진에 남는다", () => {
  const s = sunday();
  s.meta.unlocks = { ...(s.meta.unlocks || {}), cosmetics: ["cp_newyear_wool_hat"] };
  startHoliday(s);
  const r = visitPlace(s, "bathhouse", { avatar: "abc", parts: ["cp_newyear_wool_hat", "cp_newyear_lucky_pouch"] });
  assert.equal(r.gotTowel, true);
  assert.ok(s.meta.unlocks.cosmetics.includes(BATH_TOWEL) && s.meta.unlocks.cosmetics.includes(BATH_ROBE));
  assert.deepEqual(r.photo.parts, ["cp_newyear_lucky_pouch", BATH_TOWEL, BATH_ROBE]);
  const s2 = sunday();
  s2.meta.unlocks = { ...(s2.meta.unlocks || {}), cosmetics: [BATH_TOWEL, BATH_ROBE] };
  startHoliday(s2);
  assert.equal(visitPlace(s2, "bathhouse", {}).gotTowel, false, "이미 있으면 다시 안 준다");
});

test("쉬는 날 마감: 운영비 0, 골드·연속 흑자·장부 기록 그대로, 다음 날(월) 준비", () => {
  const s = sunday();
  s.econ.profitStreak = 4;
  const gold = s.gold, hist = s.econ.history.length, days = s.meta.stats.days;
  startHoliday(s);
  finishHoliday(s);
  const res = completeDay(s, { nextPhase: "prep", holiday: true });
  assert.equal(res.closure, false);
  assert.equal(res.summary.holiday, true);
  assert.equal(s.gold, gold);
  assert.equal(s.econ.profitStreak, 4);
  assert.equal(s.econ.history.length, hist);
  assert.equal(s.meta.stats.days, days);
  assert.equal(s.day, 8);
  assert.equal(s.dayPhase, "prep");
  assert.equal(onHoliday(s), false);
  assert.equal(holidayAlbum(s).length, 0);
});

test("UI: 일요일 준비 중 「오늘은 쉬기」 칩, 쉬는 날엔 큰 그림 카드 선택 창·「집에 가기」, 앨범은 옷차림 그대로 나눠 그리기", () => {
  const ui = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(ui, /\{ id: "holiday", cls: "is-mint", ico: "moon", prep: true, label: \(\) => "오늘은 쉬기"/);
  assert.match(ui, /function renderHolidayPanel\(\)/);
  assert.match(ui, /mk\("button", "tv2-hol-pick"/);
  assert.match(ui, /mk\("button", "tv2-btn tv2-hol-home"/);
  assert.match(ui, /completeDay\(state, \{ nextPhase: "prep", holiday: true \}\)/);
  assert.match(ui, /fillChibiThumb\(slot, photo\.avatar \|\| DEFAULT_AVATAR, \{ role: "boss", catBoss: photo\.catBoss, framing: "full", w, h, cosmeticParts: photo\.parts \|\| \[\] \}\)/);
  assert.match(ui, /renderer\.centerOn\(w\.x, w\.y, \{ free: true \}\)/);
  assert.match(ui, /openBtn\.hidden = Boolean\(state\.closure\) \|\| onHoliday\(state\)/);
  const css = readFileSync(new URL("../public/tycoon-v2.css", import.meta.url), "utf8");
  assert.match(css, /html\.tv2-reduce-fx \.tv2-hol-card \{ animation: none; \}/);
});
