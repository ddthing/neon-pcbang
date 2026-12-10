// 사람 헤어·머리색 목록과 헤어 모델이 서로 맞는지 (23차 헤어 추가, 2026-12-10)
import test from "node:test";
import assert from "node:assert/strict";
import { AVATAR_WARDROBE as W, encodeAvatarCode, normalizeAvatarCode } from "../public/tycoon-wardrobe.mjs";
import { CHARACTER_MODELS } from "../public/tycoon-character-models.mjs";

function partsOf(id, hasHat) {
  const parts = [];
  const b = { add: (geo, mat, hex, x, y, z, sx, sy, sz) => parts.push({ geo, mat, hex, x, y, z, sx, sy, sz }) };
  const y = (v) => v + 100; // 높이를 c.y() 로 감쌌는지 보려고 크게 민다
  CHARACTER_MODELS[id](b, { look: {}, hc: "#HC", acc: "#AC", y, hasHat, t: 0 }, { PALETTE: { cream: "#CREAM" } });
  return parts;
}

test("모든 헤어 id 에 3D 모델이 있고, 아바타 코드 한 칸(16진수)에 들어간다", () => {
  assert.ok(W.hairs.length <= 16 && W.hairColors.length <= 16);
  W.hairs.forEach((h, i) => {
    assert.equal(h.id, i, `hairs[${i}].id`);
    assert.equal(typeof CHARACTER_MODELS[`hair_${i}`], "function", `hair_${i} 모델`);
  });
  W.hairColors.forEach((c, i) => {
    assert.equal(c.id, i);
    for (const k of ["base", "hi", "sh"]) assert.match(c[k], /^#[0-9a-f]{6}$/i, `${c.name}.${k}`);
  });
});

test("새 헤어·머리색이 저장 코드로 왕복된다", () => {
  for (let hair = 0; hair < W.hairs.length; hair++) {
    const hairColor = hair % W.hairColors.length;
    const back = normalizeAvatarCode(encodeAvatarCode({ skin: 0, hair, hairColor, outfit: 0, headset: 0, accessory: 0 }));
    assert.equal(back.hair, hair);
    assert.equal(back.hairColor, hairColor);
  }
  assert.equal(normalizeAvatarCode(encodeAvatarCode({ skin: 0, hair: 0, hairColor: 11 })).hairColor, 11);
});

test("23차 헤어(7~13): 부품 8개 이하, plush 만, 머리색·포인트 색만, 높이는 c.y() 기준", () => {
  for (let i = 7; i < W.hairs.length; i++) {
    for (const hasHat of [false, true]) {
      const parts = partsOf(`hair_${i}`, hasHat);
      assert.ok(parts.length >= 2 && parts.length <= 8, `hair_${i} 부품 ${parts.length}`);
      assert.equal(parts[0].geo, "head", `hair_${i} 첫 부품은 머리 덮개`);
      for (const p of parts) {
        assert.equal(p.mat, "plush");
        assert.ok(p.hex === "#HC" || p.hex === "#AC", `hair_${i} 고정 색 ${p.hex}`);
        assert.ok(p.y > 99, `hair_${i} 높이를 c.y() 로 감싸지 않음`);
        assert.ok(Math.max(p.sx, p.sy, p.sz) >= 0.08, `hair_${i} 너무 작은 부품`);
      }
    }
  }
});
