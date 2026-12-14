// 뮤즈 재검수(2026-12-06, 배포 c74cee0) 부분 8건 후속
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCleanState, resolveSeatAction, furniturePlacementIssue } from "../public/tycoon-engine.mjs";

const js = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
const renderer = readFileSync(new URL("../public/tycoon-renderer.js", import.meta.url), "utf8");

test("붓기 판매가: PERFECT ×1.4 · 보통 ×1 · 실패 ×0.6 (복숭아 아이스티 22G)", () => {
  const sale = (q) => {
    const s = createCleanState();
    s.seatStates["st-0"] = { occupantId: "x", need: "order", recipeId: "iced_tea", dirty: false };
    return resolveSeatAction(s, "st-0", { cookQuality: q, now: 1 });
  };
  assert.equal(sale("perfect").gold, 31);
  assert.equal(sale("good").gold, 22);
  assert.equal(sale("miss").gold, 13);
  assert.ok(sale("perfect").tip > 0);
});

test("매점 먹자리 설비 위에서는 헤더가 '놓을 수 있어요'가 아니라 겹침 이유를 보여 준다", () => {
  const s = createCleanState();
  s.unlockedZones = ["starter", "guild", "couple", "solo", "island", "vip"];
  assert.equal(furniturePlacementIssue(s, "paw_trail", 44, 21), "fixture");
  assert.match(js, /fixture: "매점·주방 설비와 겹침"/);
  assert.match(js, /draft\.issue \? FURNITURE_ISSUES\[draft\.issue\] \|\| "놓을 수 없는 자리" : "놓을 수 있어요"/);
});

test("가구 칩은 10초 뒤 프레임 루프에서도 닫힌다", () => {
  assert.match(js, /furnChip && \(!furnChip\.isConnected \|\| now - furnChipAt > 10000\)\) furnChipClose\?\.\(\)/);
});

test("셀프 코너 소품·주방 칸막이가 형태로 구분된다", () => {
  assert.match(renderer, /전자레인지[\s\S]{0,200}유리문/);
  assert.match(renderer, /정수기[\s\S]{0,200}물통/);
  assert.match(renderer, /반납대[\s\S]{0,200}쟁반/);
  assert.match(renderer, /스윙 도어: 문틀 기둥/);
  // 설명용 이름표는 두지 않는다 (사용자 12-06: 이름표가 정신없음)
  for (const id of ["snackSelf", "snackA", "snack"]) assert.doesNotMatch(renderer, new RegExp(`badge\\("${id}"`));
});
