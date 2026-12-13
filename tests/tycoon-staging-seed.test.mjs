import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCleanState } from "../public/tycoon-engine.mjs";
import { isSeedHost, seedFromSearch, applyStagingSeed } from "../public/tycoon-staging-seed.mjs";
import { isEsportsOpen, canFoundTeam, ESPORTS } from "../public/tycoon-esports.mjs";
import { SHOP_RANKS } from "../public/tycoon-achievements.mjs";

test("검수 시드는 테스트 서버·로컬 호스트에서만 열린다", () => {
  assert.equal(isSeedHost("neon-pcbang-staging.abc.workers.dev"), true);
  assert.equal(isSeedHost("localhost"), true);
  assert.equal(isSeedHost("127.0.0.1"), true);
  for (const h of ["neon-pcbang.abc.workers.dev", "neonpcbang.com", "www.neon-pcbang-staging.evil.com", ""]) assert.equal(isSeedHost(h), false, h);
  assert.equal(seedFromSearch("?seed=landmark"), "landmark");
  assert.equal(seedFromSearch("?x=1"), null);
});

test("지역 대표 시드: 평소 판정으로 승급하고 e스포츠가 열린다 (조건 수치는 그대로)", () => {
  const goal = SHOP_RANKS.find((r) => r.id === "landmark").reqs.map((r) => [r.id, r.goal]);
  assert.deepEqual(goal, [["earned", 50000], ["sat", 72], ["regulars", 3], ["zones", 5], ["rivals", 1]]);
  assert.equal(ESPORTS.foundCost, 1500);
  const s = createCleanState({ dayPhase: "prep" });
  assert.equal(isEsportsOpen(s), false);
  const r = applyStagingSeed(s, "landmark");
  assert.equal(r.ok, true);
  assert.deepEqual(r.promoted, ["town", "hotspot", "landmark"]);
  assert.equal(isEsportsOpen(s), true);
  assert.equal(canFoundTeam(s).ok, true);
  assert.equal(applyStagingSeed(s, "landmark").already, true);
  assert.equal(applyStagingSeed(s, "nope").ok, false);
});

test("게임은 시드 호스트일 때만 ?seed= 를 읽는다", () => {
  const src = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.match(src, /isStagingSeedHost\(location\.hostname\) && \/\[\?&\]seed=\//);
  // 정적 import 금지: 운영에서 파일을 받지도 않게 동적 import 만
  assert.doesNotMatch(src, /^import .*tycoon-staging-seed/m);
  assert.match(src, /import\("\.\/tycoon-staging-seed\.mjs"\)/);
  // 게임 쪽 호스트 판정 = 모듈 판정
  const fn = new Function("return " + src.match(/function isStagingSeedHost\(h\) \{[\s\S]*?\n\}/)[0])();
  for (const h of ["neon-pcbang-staging.x.workers.dev", "localhost", "127.0.0.1", "neon-pcbang.x.workers.dev", "neonpcbang.com"]) assert.equal(fn(h), isSeedHost(h), h);
  // 워커: 운영 호스트에선 파일 404
  const worker = readFileSync(new URL("../worker/index.ts", import.meta.url), "utf8");
  assert.match(worker, /pathname === "\/tycoon-staging-seed\.mjs" && !isOutfitLabHost\(reqUrl\.hostname\)/);
});
