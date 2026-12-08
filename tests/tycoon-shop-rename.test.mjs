import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCleanState, closeStoreVoluntarily } from "../public/tycoon-engine.mjs";
import { serializeSave, migrateSave } from "../public/tycoon-save.mjs";
import { SHOP_RENAME, checkShopName, renameShop, shopRenameCost } from "../public/tycoon-shop-rename.mjs";

test("가게 이름 바꾸기: 첫 변경은 무료, 두 번째 500G, 세 번째 1,000G (계단식)", () => {
  const s = createCleanState();
  s.shopName = "모퉁이 PC방";
  s.gold = 600;
  assert.equal(shopRenameCost(s), 0);
  const first = renameShop(s, "  새   간판 ");
  assert.deepEqual(first, { ok: true, name: "새 간판", cost: 0 });
  assert.equal(s.shopName, "새 간판");
  assert.equal(s.gold, 600);
  assert.equal(shopRenameCost(s), 500);
  assert.deepEqual([...SHOP_RENAME.steps], [0, 500, 1000, 2000]);
  const second = renameShop(s, "두 번째 간판");
  assert.equal(second.ok, true);
  assert.equal(second.cost, 500);
  assert.equal(s.gold, 100);
  assert.ok(s.ledger.outsideLog.some((x) => x.label === "가게 이름 변경" && x.amt === -500), "장부 밖 지출로 남는다");
  // 다음은 1,000G — 골드가 모자라면 이름도 골드도 그대로
  const poor = renameShop(s, "세 번째");
  assert.deepEqual(poor, { ok: false, reason: "gold", cost: 1000 });
  assert.equal(s.shopName, "두 번째 간판");
  assert.equal(s.gold, 100);
});

test("가게 이름 바꾸기: 개업 카드와 같은 글자 규칙, 같은 이름·빈 이름은 돈을 받지 않는다", () => {
  assert.equal(checkShopName("", "a").reason, "empty");
  assert.equal(checkShopName("   ", "a").reason, "empty");
  assert.equal(checkShopName("<b>가게</b>", "a").reason, "chars");
  assert.equal(checkShopName("@피씨방", "a").reason, "chars");
  assert.equal(checkShopName("가".repeat(15), "a").reason, "long");
  assert.equal(checkShopName("가".repeat(14), "a").ok, true);
  assert.equal(checkShopName("모퉁이 PC방", "모퉁이 PC방").reason, "same");
  assert.equal(checkShopName("PC·방-24 GO!", "a").ok, true);
  const s = createCleanState();
  s.shopName = "그대로";
  s.gold = 1000;
  renameShop(s, "한 번"); // 무료 1회 사용
  for (const bad of ["", "한 번 ", "<x>", "가".repeat(15)]) {
    const before = s.gold;
    assert.equal(renameShop(s, bad).ok, false, bad);
    assert.equal(s.gold, before);
  }
});

test("가게 이름 바꾸기: 횟수는 저장·자발적 폐업 뒤에도 이어진다 (무료 변경 반복 불가)", () => {
  const s = createCleanState();
  s.shopName = "처음";
  renameShop(s, "다음");
  const loaded = migrateSave(JSON.parse(serializeSave(s))).state;
  assert.equal(shopRenameCost(loaded), 500, "저장했다 불러와도 유료");
  const reopened = closeStoreVoluntarily(loaded, { dayPhase: "prep" });
  assert.equal(reopened.shopName, "다음");
  assert.equal(shopRenameCost(reopened), 500, "폐업·재개업으로 무료 변경이 다시 생기지 않는다");
});

test("가게 이름 바꾸기: 사장님 정보 카드의 버튼으로만 열리고 새 탭을 만들지 않는다", () => {
  const js = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(js, /setIconLabel\(renameBtn, "store", "가게 이름 바꾸기"\)/);
  assert.match(js, /if \(shopRenameOpen\) body\.append\(shopRenameBox\(\)\)/);
  assert.ok(!/openSheet\("rename/.test(js));
});

test("가게 이름 바꾸기: 네 번째부터는 2,000G에서 멈춘다", async () => {
  const { shopRenameCostAt } = await import("../public/tycoon-shop-rename.mjs");
  assert.deepEqual([0, 1, 2, 3, 4, 10].map(shopRenameCostAt), [0, 500, 1000, 2000, 2000, 2000]);
  const s = createCleanState();
  s.shopName = "a"; s.gold = 10_000;
  for (const n of ["b", "c", "d", "e", "f"]) renameShop(s, n);
  assert.equal(s.gold, 10_000 - (500 + 1000 + 2000 + 2000));
});
