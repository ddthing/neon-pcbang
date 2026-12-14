import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// 드레스룸 헤어 칸은 「사람 (헤어)」에서 헤어 이름만 보여 준다. 프리셋 이름 모양을 바꾸면 떼는 규칙도 같이 바꿔야 한다
test("사람 헤어 프리셋 이름은 드레스룸에서 헤어 이름만 남는다", () => {
  const js = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  const labels = [...js.matchAll(/label: "(사람[^"]*)", skin: 0/g)].map((m) => m[1]);
  assert.ok(labels.length >= 10);
  const rule = js.match(/p\.label\.replace\(\/(.+?)\/, "\$1"\)/);
  assert.ok(rule, "떼는 규칙을 찾을 수 있어야 해요");
  const re = new RegExp(rule[1]);
  for (const l of labels) assert.doesNotMatch(l.replace(re, "$1"), /사람/, l);
});
