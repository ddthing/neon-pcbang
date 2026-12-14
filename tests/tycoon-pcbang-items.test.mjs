// 가구 21차 「PC방다운 물건 6종」: 카탈로그 값(사용자 확정 2026-12-14), 제미나이 모델, 효과 연결
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  createCleanState, FURNITURE_CATALOG, placeFurniture, getSeatDef, stepSimulation, spawnCustomerAt, furnitureNearSeat,
} from "../public/tycoon-engine.mjs";
import { FURNITURE_MODELS } from "../public/tycoon-furniture-models.mjs";
import { crowdWeights } from "../public/tycoon-market.mjs";
import { furnitureUpkeepTotal } from "../public/tycoon-economy.mjs";
import { BALANCE } from "../public/tycoon-balance.mjs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const ITEMS = [
  ["call_bell", 90, 3], ["print_station", 150, 4], ["gaming_chair", 260, 8],
  ["headset_stand", 160, 6], ["night_pass_board", 180, 10], ["blanket_box", 140, 5],
];

function withRandom(value, fn) {
  const orig = Math.random;
  Math.random = () => value;
  try { return fn(); } finally { Math.random = orig; }
}

test("21차 6종: 확정 값과 장식 점수, 처음부터 열림, 1×1, 모델과 높이표가 있다", () => {
  const renderer = read("public/tycoon-renderer.js");
  for (const [id, cost, decor] of ITEMS) {
    const def = FURNITURE_CATALOG.find((f) => f.id === id);
    assert.ok(def, `${id} in catalog`);
    assert.equal(def.cost, cost, `${id} cost`);
    assert.equal(def.decor, decor, `${id} decor`);
    assert.equal(def.w, 1); assert.equal(def.h, 1);
    assert.ok(!def.reward && def.reqRankTier == null, `${id} 처음부터 살 수 있다`);
    assert.equal(typeof FURNITURE_MODELS[id], "function", `${id} model`);
    assert.match(renderer, new RegExp(`\\b${id}: [0-9.]+`), `${id} 높이표`);
    assert.doesNotMatch(def.desc + def.stats.join(""), /·/, `${id} 문구에 가운데 점 없음`);
  }
  assert.equal(FURNITURE_CATALOG.find((f) => f.id === "call_bell").radiusTiles, 3);
  assert.equal(FURNITURE_CATALOG.find((f) => f.id === "gaming_chair").radiusTiles, 2);
  assert.equal(FURNITURE_CATALOG.find((f) => f.id === "headset_stand").radiusTiles, 3);
});

test("21차 모델: 가구당 b.add 45개 이하(호출벨 15개 이하), 1×1칸 안, 랜덤과 new 없음", () => {
  const PALETTE = { cream: "#F7EFE5", woodWarm: "#E6CCB2", woodDeep: "#C89F7B", lavender: "#C8B6E2", pink: "#F4C2D7", mint: "#B8E0D2", butter: "#F7D478", peach: "#F6C9A8", sky: "#CFE6F5", plum: "#5E5370", ink: "#4A3A48", leaf: "#A8D5B9", leafDeep: "#85BE9E", white: "#FFFDF8" };
  const K = { PALETTE, softShadow() {}, boxAt() {}, plant() {} };
  for (const [id] of ITEMS) {
    let n = 0; let maxX = 0; let maxZ = 0;
    const b = { add(shape, mat, color, x, y, z, sx, sy, sz) {
      n++;
      assert.match(color, /^#[0-9A-F]{6}$/i, `${id} color`);
      maxX = Math.max(maxX, Math.abs(x) + sx / 2);
      maxZ = Math.max(maxZ, Math.abs(z) + sz / 2);
    } };
    FURNITURE_MODELS[id](b, 0, 0, 1, 1, "M", "P", K, 0);
    assert.ok(n <= (id === "call_bell" ? 15 : 45), `${id} adds ${n}`);
    assert.ok(maxX <= 0.5 && maxZ <= 0.5, `${id} 칸 안 (${maxX.toFixed(2)}, ${maxZ.toFixed(2)})`);
    assert.doesNotMatch(String(FURNITURE_MODELS[id]), /Math\.random|new |Date|performance/);
  }
});

test("심야 정액 요금판: 22시 이후 밤샘 게이머 가중치 ×1.3, 1개만 효과, 그 전엔 그대로", () => {
  const s = createCleanState();
  s.gold = 5000;
  const owl = (st, h) => crowdWeights(st, h * 60).find(([id]) => id === "owl")[1];
  const before = { at20: owl(s, 20), at23: owl(s, 23), at25: owl(s, 25) };
  assert.ok(placeFurniture(s, "night_pass_board", 16, 29).ok);
  assert.equal(owl(s, 20), before.at20);
  assert.ok(Math.abs(owl(s, 23) - before.at23 * 1.3) < 1e-9);
  assert.ok(Math.abs(owl(s, 25) - before.at25 * 1.3) < 1e-9);
  assert.ok(placeFurniture(s, "night_pass_board", 18, 29).ok);
  assert.ok(Math.abs(owl(s, 23) - before.at23 * 1.3) < 1e-9, "2개 놓아도 ×1.3");
});

test("유지비: 프린터 잉크 4G, 담요 세탁 4G, 나머지 4종은 0G", () => {
  const s = createCleanState();
  s.gold = 5000;
  const base = furnitureUpkeepTotal(s);
  for (const [id, tx] of [["call_bell", 16], ["gaming_chair", 18], ["headset_stand", 20], ["night_pass_board", 22]]) assert.ok(placeFurniture(s, id, tx, 29).ok);
  assert.equal(furnitureUpkeepTotal(s), base);
  assert.ok(placeFurniture(s, "print_station", 24, 29).ok);
  assert.ok(placeFurniture(s, "blanket_box", 16, 26).ok);
  assert.equal(furnitureUpkeepTotal(s), base + 8);
});

test("게이밍 의자: 2칸 안 자리 손님만 8% 더 오래 머문다", () => {
  const seat = getSeatDef("st-0");
  const stayOf = (withChair) => {
    const s = createCleanState();
    s.gold = 5000;
    if (withChair) assert.ok(placeFurniture(s, "gaming_chair", Math.floor(seat.x / 16) - 2, Math.floor(seat.y / 16)).ok);
    if (withChair) assert.ok(furnitureNearSeat(s, seat, "gaming_chair") > 0, "의자가 2칸 안");
    const c = withRandom(0.5, () => spawnCustomerAt(s, seat, { profile: { crowd: "univ", game: "aos" } }));
    return (c || s.customers.at(-1)).stayDuration;
  };
  const plain = stayOf(false);
  assert.ok(Math.abs(stayOf(true) / plain - BALANCE.pcbangItems.chairStayMult) < 1e-6);
});

function orderWaitDrop(withBell, { kiosk = false } = {}) {
  const s = createCleanState();
  s.gold = 5000;
  const seat = getSeatDef("st-0");
  if (withBell) assert.ok(placeFurniture(s, "call_bell", Math.floor(seat.x / 16) - 2, Math.floor(seat.y / 16)).ok);
  if (kiosk) {
    s.meta.unlocks = { ...(s.meta.unlocks || {}), furniture: [...(s.meta.unlocks?.furniture || []), "self_kiosk"] };
    assert.ok(placeFurniture(s, "self_kiosk", 16, 26).ok);
  }
  s.spawnCooldown = 99;
  s.seatStates["st-0"] = { occupantId: "c1", need: "order", recipeId: "iced_tea", vip: false, orderWaitSec: 0 };
  s.customers = [{ id: "c1", seatId: "st-0", state: "sitting", stayDuration: 400, elapsed: 10, sat: 80, needChecked: true, patchChecked: true, game: "aos", crowd: "univ" }];
  withRandom(0.99, () => stepSimulation(s, 1, 1000));
  return 80 - s.customers[0].sat;
}

test("좌석 호출벨: 3칸 안 주문 대기 만족도 감소 ×0.85, 셀프 키오스크와 합치면 ×0.68", () => {
  const plain = orderWaitDrop(false);
  assert.ok(plain > 0, `주문 대기로 만족도가 깎인다 (${plain})`);
  assert.ok(Math.abs(orderWaitDrop(true) / plain - 0.85) < 1e-6);
  assert.ok(Math.abs(orderWaitDrop(true, { kiosk: true }) / plain - 0.68) < 1e-6);
});

function exitIncome(item, crowd) {
  const s = createCleanState();
  s.gold = 5000;
  if (item) assert.ok(placeFurniture(s, item, 16, 29).ok);
  s.upgrades = { ...(s.upgrades || {}), autoKiosk: true };
  s.spawnCooldown = 99;
  s.seatStates["st-0"] = { occupantId: "c1", need: null, recipeId: null, vip: false };
  s.customers = [{ id: "c1", seatId: "st-0", state: "sitting", stayDuration: 20, elapsed: 19.9, sat: 80, needChecked: true, patchChecked: true, game: "aos", crowd }];
  withRandom(0.2, () => stepSimulation(s, 0.5, 1000));
  return s.ledger.inc.other || 0;
}

test("프린터는 학생과 대학생만 +4G, 담요 대여함은 밤샘 게이머만 +6G", () => {
  assert.equal(exitIncome(null, "univ"), 0);
  assert.equal(exitIncome("print_station", "univ"), 4);
  assert.equal(exitIncome("print_station", "student"), 4);
  assert.equal(exitIncome("print_station", "owl"), 0);
  assert.equal(exitIncome("blanket_box", "owl"), 6);
  assert.equal(exitIncome("blanket_box", "worker"), 0);
  const P = BALANCE.pcbangItems;
  assert.deepEqual([P.printChance, P.blanketChance, P.headsetSat], [0.3, 0.4, 4]);
  assert.match(read("public/tycoon-engine.mjs"), /\(c\.crowd === "worker" \|\| c\.crowd === "owl"\) && furnitureNearSeat\(state, seat, "headset_stand"\) > 0/);
});
