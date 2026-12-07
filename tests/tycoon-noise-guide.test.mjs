import test from "node:test";
import assert from "node:assert/strict";
import { createCleanState } from "../public/tycoon-engine.mjs";
import { noisePathSegments, partitionPaths, zoneNoiseProfile } from "../public/tycoon-noise.mjs";
import { BALANCE } from "../public/tycoon-balance.mjs";

test("1인 부스는 해금 전에도 허용 소음 수치를 읽을 수 있다", () => {
  assert.deepEqual(zoneNoiseProfile("solo"), { emit: BALANCE.noise.emit.solo || 0, tol: BALANCE.noise.tol.solo });
  assert.ok(zoneNoiseProfile("solo").tol < zoneNoiseProfile("guild").tol);
});

test("소음 길목 선분과 파티션 길목 판정이 같은 기준을 쓴다", () => {
  const s = createCleanState();
  s.unlockedZones = ["starter"];
  assert.equal(noisePathSegments(s).length, 0, "구역 하나면 길목이 없다");
  s.unlockedZones = ["starter", "guild", "couple", "solo"];
  const segs = noisePathSegments(s);
  assert.ok(segs.length >= 3);
  // 선분 중간 칸에 놓으면 그 길목으로 판정
  const seg = segs[0];
  const mx = (seg.a.x + seg.b.x) / 2, my = (seg.a.y + seg.b.y) / 2;
  const hit = partitionPaths(s, "partition", Math.floor(mx / 16), Math.floor(my / 16) - 1, 0);
  assert.ok(hit.some((p) => p.label === seg.label), seg.label);
});
