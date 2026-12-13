// 「public/ 에 모듈을 추가하면 두 목록에 넣는다」(docs/tycoon-v4-market.md 6장 8번)를 사람 기억에 맡기지 않고 테스트로 강제한다.
// 빠뜨리면 라이브 스모크·이모지 검사에서 조용히 제외되던 문제를 여기서 실패로 드러낸다.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const smoke = read("tests/smoke-live-game.mjs");
const emoji = read("tests/tycoon-v3-phase3.test.mjs");

test("every file the game page links (cafe.html <link>/<script>/modulepreload) is in the live smoke list", () => {
  const html = read("app/cafe.html");
  const linked = [...html.matchAll(/(?:href|src)="\.\/([^"?#]+\.(?:m?js|css))"/g)].map((m) => m[1]);
  assert.ok(linked.length > 5, "cafe.html links were found");
  const missing = [...new Set(linked)].filter((f) => !smoke.includes(`"${f}"`));
  assert.deepEqual(missing, [], "add these to tests/smoke-live-game.mjs");
});

test("every tycoon module in public/ is in the live smoke list and the no-emoji list", () => {
  const mods = readdirSync(new URL("public/", root)).filter((f) => /^(tycoon-.+\.m?js|tycoon-v2\.css|ui-icons\.mjs|pixel-icons\.mjs)$/.test(f));
  assert.ok(mods.includes("tycoon-market.mjs") && mods.includes("tycoon-rival.mjs"));
  // 테스트 서버 전용 모듈은 운영 점검 목록에 넣지 않는다(운영 워커가 404 를 준다)
  const STAGING_ONLY = ["tycoon-staging-seed.mjs"];
  for (const f of STAGING_ONLY) assert.ok(!smoke.includes(`"${f}"`), f + " must stay out of the live smoke list");
  const notSmoke = mods.filter((f) => !STAGING_ONLY.includes(f) && !smoke.includes(`"${f}"`));
  const notEmoji = mods.filter((f) => !emoji.includes(`"public/${f}"`));
  assert.deepEqual(notSmoke, [], "add these to tests/smoke-live-game.mjs");
  assert.deepEqual(notEmoji, [], "add these to the no-emoji list in tests/tycoon-v3-phase3.test.mjs");
});
