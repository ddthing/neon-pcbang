import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../app/cafe.html", import.meta.url), "utf8");
const guard = readFileSync(new URL("../public/boot-guard.js", import.meta.url), "utf8");
const gate = readFileSync(new URL("../lib/invite-gate.ts", import.meta.url), "utf8");

test("첫 화면 지킴이는 다른 스크립트·스타일보다 먼저 동기로 읽힌다 (12-08 새로고침 빈 화면)", () => {
  const at = html.indexOf('<script src="./boot-guard.js"></script>');
  assert.ok(at > 0, "boot-guard.js 는 defer·module 없이");
  assert.ok(at < html.indexOf("tycoon-v2.css") && at < html.indexOf("./app.js"));
});

test("지킴이: 1분에 한 번만 자동 새로고침, 그 다음엔 안내 카드 (무한 새로고침 금지)", () => {
  assert.match(guard, /Date\.now\(\) - lastRetry\(\) > 60000 && markRetry\(\)/);
  assert.match(guard, /window\.tycoonV2 && window\.tycoonV2\.ready/);
  assert.match(guard, /다시 불러오기/);
  assert.doesNotMatch(guard, /innerHTML/);
});

test("게임 파일 입장 확인은 D1 읽기를 한 번 다시 해 본다", () => {
  assert.match(gate, /retryOnce\(\(\) => currentSession\(db, request, \{ token, hash: tokenHash \}\)\)/);
  assert.match(gate, /retryOnce\(\(\) => accessMode\(db\)\)/);
});
