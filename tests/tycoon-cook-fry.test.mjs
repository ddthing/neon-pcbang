// 12-13 사용자 「음식 만들기·정전 미니게임이 다 비슷비슷」: 치킨은 기름 속 조각 골라 건지기
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { RECIPES, evaluateCookingFry, getCookingSpecFor, createCleanState } from "../public/tycoon-engine.mjs";

const ui = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");

test("치킨 메뉴 두 개는 건지기, 다른 메뉴는 그대로", () => {
  const fry = RECIPES.filter((r) => r.cookMode === "fry").map((r) => r.id).sort();
  assert.deepEqual(fry, ["cheer_chicken", "chicken_mayo"]);
  for (const r of RECIPES.filter((x) => x.cookMode === "fry")) {
    assert.ok(r.perfectRange && r.goodRange, `${r.id} 구간`);
  }
});

test("판정: 전부 황금이면 대성공, 하나 놓치면 좋음, 둘 놓치면 실패", () => {
  const spec = getCookingSpecFor(createCleanState(), "chicken_mayo");
  assert.equal(evaluateCookingFry([50, 45, 55], spec), "perfect");
  assert.equal(evaluateCookingFry([50, 30, 55], spec), "good");
  assert.equal(evaluateCookingFry([50, 10, 55], spec), "good", "하나 덜 익은 건 봐 준다");
  assert.equal(evaluateCookingFry([50, 10, 100], spec), "miss");
  assert.equal(evaluateCookingFry([], spec), "miss");
});

test("UI: 조각마다 익는 때가 다르고, 안 건지면 타서 저절로 나온다 (1·2·3 키)", () => {
  assert.match(ui, /spec\.cookMode === "fry"/);
  assert.match(ui, /const starts = \[0, -26, -52\]/);
  assert.match(ui, /p\.v >= 100\);\s*if \(burnt >= 0\) cookSession\.pickFry\(burnt, true\)/);
  assert.match(ui, /cookSession\.mode === "fry" && \(e\.key === "1"/);
  assert.match(ui, /evaluateCookingFry\(outs, spec\)/);
  // 건진 결과는 아래 칸 없이 조각 자리에 바로 표시 (12-13 사용자)
  assert.doesNotMatch(ui, /tv2-fry-tray/);
  assert.match(ui, /mark\.className = "tv2-fry-mark";\s*mark\.append\(iconEl\(QUALITY_ICON\[q\], 1\)\);\s*p\.el\.append\(mark\);/);
});
