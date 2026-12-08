// 인테리어 축 13 1단계 (12-08 사용자 확정: 1차 3종 = RGB 게이밍·인더스트리얼·한옥 모던, 가격 B, 구역 조명)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCleanState } from "../public/tycoon-engine.mjs";
import {
  FLOOR_STYLES, WALL_STYLES, LIGHT_STYLES, PREMIUM_SETS, SET_BONUS, floorPrice, wallPrice, lightPrice, lightOf,
  buyFloor, buyWallpaper, buyLight, interiorDecor, completedSet, styleUnlocked, normalizeInterior,
} from "../public/tycoon-interior.mjs";
import { migrateSave, serializeSave } from "../public/tycoon-save.mjs";

const rankAt = (s, id) => { s.meta.shopRank = { id, reached: { [id]: 1 } }; };
const rich = (rank = "hotspot") => { const s = createCleanState(); s.gold = 100_000; rankAt(s, rank); return s; };

test("기존 무료(기본 흰 타일·흰 벽)는 계속 무료, 기존 유료 마감 가격은 그대로", () => {
  assert.equal(FLOOR_STYLES.find((f) => f.id === "plain").price, 0);
  assert.equal(WALL_STYLES.find((w) => w.id === "plain").price, 0);
  assert.equal(FLOOR_STYLES.find((f) => f.id === "marble").price, 4000);
  assert.equal(WALL_STYLES.find((w) => w.id === "stars").price, 3200);
  assert.ok(FLOOR_STYLES.filter((f) => !f.premium).every((f) => !f.premium));
});

test("프리미엄 3라인: 바닥 2,500G(150칸 기준) · 벽 3,000G · 조명 300~800G, 모던 미니멀은 없다", () => {
  assert.deepEqual(PREMIUM_SETS.map((x) => x.id), ["rgb", "industrial", "hanok"]);
  for (const st of PREMIUM_SETS) {
    assert.equal(FLOOR_STYLES.find((f) => f.id === st.floor).price, 2500);
    assert.equal(wallPrice(st.wall), 3000);
    assert.ok(lightPrice(st.light) >= 300 && lightPrice(st.light) <= 800);
  }
  for (const l of LIGHT_STYLES) assert.ok(l.price === 0 || (l.price >= 300 && l.price <= 800), l.id);
  assert.ok(![...FLOOR_STYLES, ...WALL_STYLES].some((x) => /미니멀/.test(x.name)));
  assert.equal(SET_BONUS, 5);
});

test("해금: 인더스트리얼·한옥 = 동네 가게, RGB 게이밍 = 동네 명소", () => {
  const s = rich("alley");
  const def = (id) => [...FLOOR_STYLES, ...WALL_STYLES, ...LIGHT_STYLES].find((x) => x.id === id);
  assert.equal(styleUnlocked(s, def("brick")), false);
  assert.equal(buyWallpaper(s, "brick").reason, "rank");
  assert.equal(buyLight(s, "starter", "warm").ok, true); // 일반 조명은 처음부터
  rankAt(s, "town");
  assert.equal(styleUnlocked(s, def("hanok_lattice")), true);
  assert.equal(buyFloor(s, "starter", "rgb_tile").reason, "rank");
  rankAt(s, "hotspot");
  assert.equal(buyFloor(s, "starter", "rgb_tile").ok, true);
});

test("조명: 연 구역에만, 기본으로 되돌리기 무료, 점수는 연 구역 평균", () => {
  const s = rich();
  const before = interiorDecor(s);
  assert.equal(buyLight(s, "lobby", "warm").reason, "invalid");
  assert.equal(buyLight(s, "vip", "warm").reason, "locked");
  const g = s.gold;
  assert.equal(buyLight(s, "starter", "rgb").ok, true);
  assert.equal(s.gold, g - 800);
  assert.equal(lightOf(s, "starter"), "rgb");
  assert.ok(interiorDecor(s) > before);
  assert.equal(buyLight(s, "starter", "rgb").reason, "same");
  const g2 = s.gold;
  assert.equal(buyLight(s, "starter", "none").ok, true);
  assert.equal(s.gold, g2);
  assert.equal(lightOf(s, "starter"), "none");
});

test("세트 완성: 벽 + 한 구역의 바닥·조명이 같은 라인이면 +5, 저장해도 남는다", () => {
  const s = rich();
  buyWallpaper(s, "rgb_panel");
  buyFloor(s, "starter", "rgb_tile");
  assert.equal(completedSet(s), null);
  const without = interiorDecor(s);
  buyLight(s, "starter", "rgb");
  assert.equal(completedSet(s)?.id, "rgb");
  assert.equal(interiorDecor(s), without + 8 + SET_BONUS); // 조명 8(구역 하나 연 매장) + 세트
  const back = migrateSave(JSON.parse(serializeSave(s))).state;
  assert.equal(lightOf(back, "starter"), "rgb");
  assert.equal(completedSet(back)?.id, "rgb");
  // 모르는 조명·로비 조명은 버린다
  assert.deepEqual(normalizeInterior({ floors: {}, wall: "plain", lights: { starter: "disco", lobby: "warm", solo: "hanji" } }).lights, { solo: "hanji" });
});

test("렌더러·화면: 프리미엄 마감·조명이 그려지고 배치 탭 인테리어 카테고리에서 판다 (새 탭 없음)", () => {
  const r = readFileSync(new URL("../public/tycoon-renderer.js", import.meta.url), "utf8");
  for (const id of ["rgb_tile", "checker_plate", "daecheong"]) assert.ok(r.includes(`case "${id}"`), id);
  for (const id of ["rgb_panel", "brick", "hanok_lattice"]) assert.ok(new RegExp(`\\b${id}: \\{`).test(r), id);
  for (const l of LIGHT_STYLES.filter((x) => x.id !== "none")) assert.ok(new RegExp(`\\b${l.id}: \\{ shade`).test(r), l.id);
  assert.match(r, /zoneLights\(b, z\.rect/);
  assert.match(r, /state\.interior\?\.lights\?\.\[ZONES\[i\]\.id\]/, "조명이 바뀌면 정적 장면을 다시 그린다");
  const ui = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(ui, /\["finish", "인테리어"\]/);
  assert.match(ui, /buyLight\(state, areaId, styleId\)/);
  assert.match(ui, /previewFinish\(interiorArea, l\.id, "light"\)/);
});
