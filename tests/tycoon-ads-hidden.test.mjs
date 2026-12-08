// 광고 심사 승인 전에는 광고 버튼·시트·정산서 감면 버튼을 숨긴다 (사용자 결정 12-08)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ADS_ENABLED } from "../public/tycoon-ads.mjs";

test("ads stay hidden until the ad network approves the site", () => {
  assert.equal(ADS_ENABLED, false, "승인 소식을 받기 전에는 false 로 둔다");
  const ui = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(ui, /if \(tabId === "ads" && !ADS_ENABLED\) return;/);
  assert.match(ui, /if \(ADS_ENABLED\) topBuildRow\.append\(adEntryBtn\)/);
  assert.match(ui, /if \(ADS_ENABLED\) actionRow\.append\(adStatsBtn\)/);
  assert.match(ui, /if \(ADS_ENABLED && adLedgerRow\.childElementCount\)/);
  assert.ok(!/append\([^)]*\badEntryBtn\b[^)]*\);(?! \/\/ 광고)/.test(ui.replace(/if \(ADS_ENABLED\) topBuildRow\.append\(adEntryBtn\);/, "")), "광고 버튼을 다른 곳에 무조건 붙이지 않는다");
});
