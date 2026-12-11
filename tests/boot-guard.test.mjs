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

test("지킴이: 파일 하나 실패로 바로 판정하지 않고 load 뒤에만 판정, 카드에 원인 한 줄 (12-08 「자꾸 접속이 안 된대」)", () => {
  assert.doesNotMatch(guard, /setTimeout\(fail, 1500\)/);
  assert.match(guard, /"원인: " \+ reason/);
  assert.match(guard, /addEventListener\("load"/);
});

test("게임 파일 입장 확인: 10분 기억, D1 이 안 되면 입장 쿠키가 있는 사람에겐 파일을 그대로 준다", () => {
  assert.match(gate, /STATIC_SESSION_TTL_MS = 10 \* 60_000/);
  assert.match(gate, /if \(wellFormed\) \{[\s\S]*?return null;/);
});

test("첫 로딩 화면: 인라인 CSS·SVG로 body 맨 앞, 로고+여우+막대, 8초 안내, 게임이 켜지면 사라진다 (12-11)", () => {
  const body = html.slice(html.indexOf("<body"));
  assert.ok(body.indexOf('id="tv2-loading"') < body.indexOf('id="tycoon-v2-root"'), "로딩 화면은 게임 루트보다 먼저");
  const head = html.slice(0, html.indexOf("</head>"));
  assert.match(head, /<style>[\s\S]*#tv2-loading\{[\s\S]*<\/style>/, "외부 CSS를 기다리지 않게 인라인 스타일");
  assert.ok(head.indexOf("#tv2-loading{") < head.indexOf("tycoon-v2.css"));
  assert.match(body, /class="ld-logo" src="\.\/logo\.webp"/);
  assert.match(body, /class="ld-fox"[\s\S]*?<svg/);
  assert.match(head, /prefers-reduced-motion:reduce\)\{#tv2-loading/);
  assert.match(guard, /조금만 기다려 주세요/);
  assert.match(guard, /if \(ready\(\)\) \{ finish\(\); return; \}/);
  assert.match(guard, /tv2-boot-fail/);
  assert.doesNotMatch(guard.slice(guard.indexOf("첫 로딩 화면")), /innerHTML/);
});
