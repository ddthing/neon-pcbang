// 12-09 사용자 신고: 정산 창을 닫고 업그레이드 → 정산 확정 때 고정비가 빠지며 폐업.
// 정산 대기(closing) 중 화면 잔고는 고정비 차감 전이라, 그 사이 구매는 엔진이 막는다 (reason "settling").
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as E from "../public/tycoon-engine.mjs";
import { buyFloor } from "../public/tycoon-interior.mjs";
import { buyNightLicense, launchMarketing } from "../public/tycoon-pricing.mjs";
import { buyCosmeticPart } from "../public/tycoon-cosmetic-shop.mjs";
import { unlockFloor2 } from "../public/tycoon-floors.mjs";

const closing = () => { const s = E.createCleanState({ dayPhase: "prep" }); s.gold = 99_999; s.level = 30; s.dayPhase = "closing"; return s; };

test("settling: every purchase is refused while the settlement is pending, gold untouched", () => {
  const s = closing();
  const zone = E.ZONES.find((z) => !s.unlockedZones.includes(z.id));
  const tries = {
    unlockZone: E.unlockZone(s, zone.id),
    upgradeZonePcs: E.upgradeZonePcs(s, "starter"),
    expandZoneSeats: E.expandZoneSeats(s, "starter"),
    hireAdditionalStaff: E.hireAdditionalStaff(s, "cat_server"),
    hireOrUpgradeStaff: E.hireOrUpgradeStaff(s, "cat_server"),
    placeFurniture: E.placeFurniture(s, "plant_pot", 5, 5),
    buyAutoKiosk: E.buyAutoKiosk(s),
    buyFloor: buyFloor(s, "starter", "wood"),
    buyNightLicense: buyNightLicense(s),
    launchMarketing: launchMarketing(s, "flyer"),
    buyCosmeticPart: buyCosmeticPart(s, "cp_univ_star_halo", "bunny"),
    unlockFloor2: unlockFloor2(s),
  };
  for (const [name, r] of Object.entries(tries)) assert.deepEqual([name, r?.ok, r?.reason], [name, false, "settling"]);
  assert.equal(s.gold, 99_999);
});

test("settling: the reported flow (close ledger, upgrade, confirm) no longer bankrupts the shop", () => {
  const s = E.createCleanState({ dayPhase: "prep" });
  E.startBusinessDay(s);
  let r; let now = 0;
  do { now += 100; r = E.stepSimulation(s, 0.25, now); s.events.length = 0; } while (!r.endOfDay);
  if (s.dayPhase !== "closing") E.beginDaySettlement(s);
  s.gold = 2000; // 화면엔 2,000G
  const projected = E.computeDaySummary(s).projectedGold;
  assert.equal(E.unlockZone(s, "guild").reason, "settling");
  const out = E.completeDay(s, { nextPhase: "prep" });
  assert.equal(out.closure, false);
  // 확정 때 작은 보상(업적·미션)이 붙을 수 있어 예상보다 적지만 않으면 된다
  assert.ok(Math.round(s.gold) >= Math.round(projected), `${s.gold} >= ${projected}`);
  assert.equal(E.unlockZone(s, "guild").ok, true); // 확정 뒤(준비 시간)엔 다시 살 수 있다
});

test("settling UI: sheet banner, toast on closing the ledger, map/build buy paths check first", () => {
  const v2 = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(v2, /const SETTLING_MSG = /);
  assert.match(v2, /tv2-settling-note/);
  assert.match(v2, /function dismissLedger\(\) \{\n    hideLedgerModal\(\);\n    if \(state\.dayPhase === "closing"\) spawnToast\(SETTLING_MSG/);
  assert.match(v2, /function confirmZoneBuy\(zoneId, x, y, run\) \{\n    if \(blockedBySettling\(\)\) return false;/);
  assert.match(v2, /function tryExpandSeats\(zoneId, wx = null, wy = null\) \{\n    if \(blockedBySettling\(\)\) return false;/);
});

test("gold pill shows the settlement reserve as a thin bar, no popups (12-09 「순이익인데 마이너스」)", () => {
  const v2 = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  const css = readFileSync(new URL("../public/tycoon-v2.css", import.meta.url), "utf8");
  assert.match(v2, /function settleDue\(\)/);
  assert.match(v2, /computeDaySummary\(state\)\.remainingExpenses/);
  assert.match(v2, /goldPill\.style\.setProperty\("--reserve"/);
  assert.match(v2, /classList\.toggle\("is-short"/);
  assert.match(css, /\.tv2-pill-gold\.has-reserve::after/);
  assert.doesNotMatch(css.slice(css.indexOf(".tv2-pill-gold.has-reserve")), /^[^}]*animation/);
});

test("buy guard: a buy that leaves settlement negative asks once, a buy past the closure line is refused (12-09)", async () => {
  const { buyGuard } = await import("../public/tycoon-economy.mjs");
  const s = E.createCleanState({ dayPhase: "prep" });
  s.level = 30;
  const due = E.computeDaySummary(s).remainingExpenses;
  assert.ok(due > 0);
  const zone = E.ZONES.find((z) => !s.unlockedZones.includes(z.id));
  // 넉넉하면 바로 산다
  s.gold = zone.cost + due + 100;
  assert.equal(buyGuard(s, zone.cost), null);
  // 사면 정산 후 마이너스 → 처음엔 알림(toast)만, 같은 구매를 다시 누르면 산다
  s.gold = zone.cost + Math.max(1, Math.floor(due / 2));
  s.events = [];
  const first = E.unlockZone(s, zone.id);
  assert.equal(first.reason, "negative");
  assert.equal(s.events.at(-1).kind, "toast");
  assert.match(s.events.at(-1).toast, /한 번 더 눌러/);
  assert.equal(E.unlockZone(s, zone.id).ok, true);
  // 폐업선(−500G) 아래로 떨어지는 구매는 몇 번 눌러도 막는다 (잔고는 그대로)
  const s2 = E.createCleanState({ dayPhase: "prep" });
  s2.level = 30;
  s2.gold = 400;
  s2.events = [];
  for (let i = 0; i < 2; i += 1) assert.equal(buyGuard(s2, 1000)?.reason, "bankrupt");
  assert.match(s2.events.at(-1).toast, /폐업선/);
  assert.equal(s2.gold, 400);
  // 느긋 모드는 폐업이 없어 막지 않는다 (마이너스 알림만)
  s2.relaxed = true;
  assert.equal(buyGuard(s2, 1000)?.reason, "negative");
});
