// 정산 「오늘 순이익」 라벨이 실제 식과 같아야 한다 (12-11 뮤즈: 라벨 260−78=182인데 값은 매점 원가까지 뺀 172)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");

test("순이익 라벨: 매점 원가·이벤트 비용이 있는 날은 라벨에도 적고, 값은 번 돈 − 지출 합계", () => {
  assert.match(src, /const netVarPart = sum\.expTotal - OPENING_COST_KEYS\.reduce/);
  assert.match(src, /netVarPart \? "오늘 순이익 \(번 돈 − 운영비 − 매점 원가·이벤트 비용\)" : "오늘 순이익 \(번 돈 − 운영비\)"/);
  assert.match(src, /el\("small", null, netLabel\), document\.createElement\("br"\), el\("strong", null, signedG\(sum\.net\)\)/);
  // 계산표의 두 줄과 같은 나눔 (영업 시작 때 낸 운영비 / 매점 원가·이벤트 비용)
  assert.match(src, /calcRow\("−", "매점 원가·이벤트 비용", sum\.expTotal - openPart\)/);
  const eco = readFileSync(new URL("../public/tycoon-economy.mjs", import.meta.url), "utf8");
  assert.match(eco, /const net = incTotal - expTotal;/);
});
