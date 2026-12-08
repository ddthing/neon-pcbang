import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../public/tycoon-renderer.js", import.meta.url), "utf8");
const fsrc = readFileSync(new URL("../public/tycoon-fabric.mjs", import.meta.url), "utf8");

test("옷감은 원단(여러 번 반복)과 앞 장식(앞 가운데 한 번) 두 층이라 가로로 늘어나지 않는다 (12-08 「오밀조밀하게」)", async () => {
  const fab = await import("../public/tycoon-fabric.mjs");
  assert.equal(fab.FABRIC_CLOTH_REPEAT, 6, "몸통 둘레 ≈ 높이 × 6 → 원단 칸이 정사각형");
  assert.ok(fab.FABRIC_MOTIF_SPAN >= 4 && fab.FABRIC_MOTIF_SPAN <= 6);
  assert.match(fsrc, /export function drawOutfitFabric\(ctx, outfitId, size = 256, layer = "all"\)/);
  assert.match(fsrc, /export function drawOutfitFabricAtlas\(ctx, cell = 256, layer = "cloth"\)/);
  // 16벌 모두 두 층으로 나뉘어 있다
  for (let i = 0; i < 16; i++) {
    const body = fsrc.slice(fsrc.indexOf(`case ${i}: {`), fsrc.indexOf(i < 15 ? `case ${i + 1}: {` : "default: break;"));
    assert.match(body, /if \(C\) \{/, `옷 ${i} 원단`);
    assert.match(body, /if \(M\) \{/, `옷 ${i} 앞 장식`);
  }
  // 셰이더: 원단은 fract(u × 반복), 앞 장식은 앞 가운데만 알파로 겹친다
  assert.match(src, /fract\(vUv\.x \* \$\{FABRIC_CLOTH_REPEAT\.toFixed\(1\)\}\)/);
  assert.match(src, /float mx = \(vUv\.x - 0\.5\) \* \$\{FABRIC_MOTIF_SPAN\.toFixed\(1\)\} \+ 0\.5;/);
  assert.match(src, /fab = mix\(fab, motif\.rgb, motif\.a\);/);
  assert.match(src, /uFabric: \{ value: fabricMap\.cloth \}, uFabricMotif: \{ value: fabricMap\.motif \}/);
});
