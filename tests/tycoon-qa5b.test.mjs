// 뮤즈 QA5 후속·사용자 피드백·제안(2026-12-05): 판매 토스트, 장부 라벨, 주문 경고, 표정, 여우, 마감재, 건설 칩, 패치노트.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FLOOR_STYLES, WALL_STYLES } from "../public/tycoon-interior.mjs";
import { RELEASE_NOTES } from "../scripts/write-version.mjs";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");

test("새 모던 마감재 6종이 상점·렌더러·견본에 모두 있다", () => {
  const ui = read("public/tycoon-v2.js");
  const renderer = read("public/tycoon-renderer.js");
  for (const id of ["concrete", "oak_wide", "greige_tile"]) {
    assert.ok(FLOOR_STYLES.some((f) => f.id === id), id);
    assert.match(ui, new RegExp(`\\b${id}: "`), `${id} 견본`);
    assert.match(renderer, new RegExp(`\\b${id}:`), `${id} 렌더`);
  }
  for (const id of ["greige", "white_wood", "microcement"]) {
    assert.ok(WALL_STYLES.some((w) => w.id === id), id);
    assert.match(ui, new RegExp(`\\b${id}: "`), `${id} 견본`);
    assert.match(renderer, new RegExp(`\\b${id}:`), `${id} 렌더`);
  }
});

test("건설 탭 카테고리 칩은 5종이고 선택을 기억하며 시트·트레이 둘 다 거른다", () => {
  const ui = read("public/tycoon-v2.js");
  assert.match(ui, /\["all", "전체"\], \["furniture", "가구"\], \["facility", "설비"\], \["decor", "데코"\], \["finish", "인테리어"\]/);
  assert.match(ui, /localStorage\.setItem\(BUILD_CAT_KEY, id\)/);
  assert.match(ui, /const trayChips = buildCategoryChips\(renderBuildBar\);\s*bar\.append\(trayChips\)/, "하단 목록에도 마감재 칩");
  assert.match(ui, /shopCategoryTabs\(catCounts, renderSheet\)/);
  assert.match(ui, /if \(shopCategory === "finish"\) renderInteriorShop\(buildOther\)/);
});

test("패치노트: 자동 팝업은 최신 1개(최대 5줄)+자세히, 전체는 최신만 펼친 아코디언과 NEW 배지", () => {
  const ui = read("public/tycoon-v2.js");
  assert.match(ui, /lines\(n, 5\)/);
  assert.match(ui, /mkBtn\("자세히", "", showAll\)/);
  assert.match(ui, /item\.open = i === 0/);
  assert.match(ui, /"tv2-patch-new", "NEW"/);
  assert.match(ui, /NOTES_SEEN_KEY/);
  const latest = RELEASE_NOTES[0];
  assert.ok(latest.items.length >= 3 && latest.items.length <= 5, "최신 노트는 3~5줄");
  for (const line of latest.items) assert.match(line, /^\[(신규|개선|수정|안내|선물|소식|인사)\] .{4,48}$/, line);
});

test("호랑이 스킨은 여우로 보이고 드레스룸 귀 이름이 동물 이름이다", () => {
  const ui = read("public/tycoon-v2.js");
  assert.doesNotMatch(ui, /label: "[^"]*귀"/);
  assert.match(read("public/tycoon-wardrobe.mjs"), /"여우"/);
});

test("주문 놓치기 직전 경고와 놓친 순간 표시", () => {
  assert.match(read("public/tycoon-renderer.js"), /곧 떠나요/);
  assert.match(read("public/tycoon-engine.mjs"), /주문 놓침/);
  assert.match(read("public/tycoon-v2.css"), /\.tv3-bubble\.is-urgent/);
});
