import test from "node:test";
import assert from "node:assert/strict";
import { KDAYS, kdayActive, syncKdays, recordDongjiBowl, dongjiWard, kdayBluescreenMult, kdayBanner, dongjiBowls } from "../public/tycoon-kdays.mjs";
import { createCleanState, RECIPES } from "../public/tycoon-engine.mjs";
import { limitedActive, limitedLabel } from "../public/tycoon-menu.mjs";
import { normalizeV3 } from "../public/tycoon-save.mjs";

const at = (y, mo, d, h = 12) => new Date(y, mo - 1, d, h).getTime();
const patjuk = RECIPES.find((r) => r.id === "dongji_patjuk");

test("dongji opens on 12/21-12/23 of every year (real calendar) and nowhere else", () => {
  assert.equal(kdayActive(at(2026, 12, 20, 23)), "");
  for (const d of [21, 22, 23]) assert.equal(kdayActive(at(2026, 12, d)), "dongji");
  assert.equal(kdayActive(at(2026, 12, 24, 0)), "");
  assert.equal(kdayActive(at(2027, 12, 22)), "dongji"); // 다음 해 자동 복각
  assert.equal(kdayActive(at(2026, 6, 22)), "");
});

test("patjuk: confirmed price, free to sell, open only during dongji", () => {
  assert.deepEqual([patjuk.basePrice, patjuk.unlockCost, limitedLabel(patjuk)], [56, 0, "동지 한정"]);
  const s = createCleanState();
  syncKdays(s, at(2026, 12, 7));
  assert.equal(limitedActive(s, patjuk), false);
  assert.equal(kdayBanner(s), null);
  syncKdays(s, at(2026, 12, 22));
  assert.equal(limitedActive(s, patjuk), true);
  assert.equal(limitedActive(s, RECIPES.find((r) => r.id === "newyear_tteokguk")), false);
  assert.equal(kdayBanner(s).text, "팥죽 한정 판매");
});

test("ward: -2% PC trouble per bowl, capped at -20%, resets each game day, bonus only", () => {
  const s = createCleanState();
  syncKdays(s, at(2026, 12, 7));
  assert.equal(recordDongjiBowl(s, "dongji_patjuk"), 0); // 기간 밖에는 세지 않는다
  assert.equal(kdayBluescreenMult(s), 1);
  syncKdays(s, at(2026, 12, 22));
  assert.equal(kdayBluescreenMult(s), 1); // 안 팔아도 손해 없음
  assert.equal(recordDongjiBowl(s, "cup_ramen"), 0);
  for (let i = 0; i < 3; i++) recordDongjiBowl(s, "dongji_patjuk");
  assert.equal(Math.round(dongjiWard(s) * 100), 6);
  assert.equal(kdayBanner(s).text, "팥죽 · PC 고장 -6%");
  for (let i = 0; i < 20; i++) recordDongjiBowl(s, "dongji_patjuk");
  assert.equal(dongjiWard(s), KDAYS.dongji.wardMax);
  assert.ok(Math.abs(kdayBluescreenMult(s) - 0.8) < 1e-9);
  s.day += 1;
  assert.equal(dongjiBowls(s), 0);
  assert.equal(kdayBluescreenMult(s), 1);
  recordDongjiBowl(s, "dongji_patjuk");
  assert.equal(dongjiBowls(s), 1);
  syncKdays(s, at(2026, 12, 24));
  assert.equal(kdayBluescreenMult(s), 1); // 기간이 끝나면 효과도 끝
});

test("save round trip and broken saves", () => {
  const s = createCleanState();
  syncKdays(s, at(2026, 12, 22));
  recordDongjiBowl(s, "dongji_patjuk");
  const back = normalizeV3(JSON.parse(JSON.stringify(s)));
  assert.equal(back.kdays.bowls, 1);
  const bad = normalizeV3({ ...JSON.parse(JSON.stringify(createCleanState())), kdays: { bowls: "x", wardDay: null, active: 3 } });
  assert.deepEqual([bad.kdays.bowls, bad.kdays.wardDay, bad.kdays.active], [0, 0, ""]);
});
