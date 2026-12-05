// 뮤즈 QA5 잔여(중4·중5·하)·오후 제보·4차 잔여 일부 (2026-12-05)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCleanState } from "../public/tycoon-engine.mjs";
import { keepTodayQuests } from "../public/tycoon-save.mjs";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");

test("중4: 저장을 다시 읽어도 오늘 미션은 그대로, 없어진 미션만 채우고 알린다", () => {
  const s = createCleanState();
  const before = s.quests.map((q) => ({ ...q }));
  s.quests[0].claimed = true;
  assert.deepEqual(keepTodayQuests(s).map((q) => q.id), before.map((q) => q.id));
  assert.equal(keepTodayQuests(s)[0].claimed, true, "완료 표시 유지");
  s.quests[1] = { id: "removed_quest", claimed: false };
  const fixed = keepTodayQuests(s);
  assert.equal(fixed.length, before.length);
  assert.equal(fixed[0].id, before[0].id);
  assert.equal(fixed[0].claimed, true);
  assert.ok(!fixed.some((q) => q.id === "removed_quest"));
  assert.equal(s.meta.questSwapNotice, 1);
  assert.match(read("public/tycoon-v2.js"), /questSwapNotice/);
});

test("중5: 대기 작업 칩은 다시 만들지 않고 숫자만 바꾸며, 누른 순간 대상을 고른다", () => {
  const ui = read("public/tycoon-v2.js");
  assert.match(ui, /const taskPills = \{\}/);
  assert.match(ui, /const now = taskSnapshot\(\); \/\/ 누른 순간의 대상/);
  assert.doesNotMatch(ui, /lastTaskKey/);
  assert.match(ui, /activeZoneSeats\(state, z\)\) seatIds\.push/, "말풍선과 같은 좌석만 센다");
});

test("하: 배경 음악·속도·레벨업·답글·매니저·잠긴 미리보기·골드 부족 사유", () => {
  const ui = read("public/tycoon-v2.js");
  const html = read("app/cafe.html");
  assert.match(ui, /배경 음악 켜짐/);
  assert.match(ui, /localStorage\.setItem\(BGM_KEY/);
  assert.match(html, /id="tv2-speed"/);
  assert.match(ui, /state\.speed = Math\.max\(1, userSpeed\)/);
  assert.match(ui, /function showLevelUp\(lv\)/);
  assert.match(read("public/tycoon-engine.mjs"), /levelUp: state\.level/);
  assert.match(ui, /답글 내용을 먼저 적어 주세요/);
  assert.match(ui, /GUESTBOOK_DEFAULT_NOTE/);
  assert.match(ui, /data-staff="dog_manager"/);
  assert.match(ui, /"tv2-dr-preview-tag", "미리보기"/);
  assert.ok((ui.match(/goldShort\(/g) || []).length >= 15, "골드 부족 사유를 주요 구매 버튼에 붙인다");
});

test("오후 제보: 가구 보유 수량, 일반 화면에서 가구 누르면 옮기기 칩, 진한 배치 격자", () => {
  const ui = read("public/tycoon-v2.js");
  assert.match(ui, /보유 \$\{owned\}개/);
  assert.match(ui, /function showFurnitureChip\(entry, cx, cy\)/);
  assert.match(read("public/tycoon-renderer.js"), /#5F5866/);
});

test("4차 잔여: 랭킹 시상대, 정산서 메뉴별 판매 전체", () => {
  const ui = read("public/tycoon-v2.js");
  assert.match(ui, /"tv2-podium"/);
  assert.match(ui, /메뉴별 판매 \$\{ms\.items\.length\}종/);
});

test("화면 스크립트가 문법 오류 없이 읽힌다 (글자 검사 테스트만으로는 못 잡는다)", async () => {
  const { execFileSync } = await import("node:child_process");
  for (const f of ["public/tycoon-v2.js", "public/tycoon-renderer.js", "public/tycoon-engine.mjs", "public/tycoon-save.mjs"]) {
    execFileSync(process.execPath, ["--check", new URL(f, root).pathname], { stdio: "pipe" });
  }
});
