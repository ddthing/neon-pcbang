// 사람 헤어·머리색 목록과 헤어 모델이 서로 맞는지 (23차 헤어 추가, 2026-12-10)
import test from "node:test";
import assert from "node:assert/strict";
import { AVATAR_WARDROBE as W, encodeAvatarCode, normalizeAvatarCode } from "../public/tycoon-wardrobe.mjs";
import { CHARACTER_MODELS } from "../public/tycoon-character-models.mjs";

function partsOf(id, hasHat, extra = {}) {
  const parts = [];
  const b = { add: (geo, mat, hex, x, y, z, sx, sy, sz) => parts.push({ geo, mat, hex, x, y, z, sx, sy, sz }) };
  const y = (v) => v + 100; // 높이를 c.y() 로 감쌌는지 보려고 크게 민다
  CHARACTER_MODELS[id](b, { look: {}, hc: "#HC", acc: "#AC", y, hasHat, headPart: false, hood: false, t: 0, ...extra }, { PALETTE: { cream: "#CREAM" } });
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
    for (const [hasHat, extra] of [[false, {}], [true, {}], [false, { headPart: true }], [true, { hood: true }], [false, { headPart: true, hood: true }]]) {
      const parts = partsOf(`hair_${i}`, hasHat, extra);
      // 양갈래 땋기만 10개: 끝 공을 머리 색으로 바꾸고 작은 머리끈 고리를 따로 달았다 (12-15 사용자)
      const maxParts = i === 10 ? 10 : 8;
      assert.ok(parts.length >= 2 && parts.length <= maxParts, `hair_${i} 부품 ${parts.length}`);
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

test("뽀글 아프로: 후드면 이마·볼 곱슬만, 모자·꾸미기 캡이면 정수리 구름 없이 낮게 (12-10 뮤즈 검수)", () => {
  const top = (parts) => Math.max(...parts.map((p) => p.y - 100 + p.sy / 2));
  const wide = (parts) => Math.max(...parts.map((p) => Math.abs(p.x) + p.sx / 2));
  const free = partsOf("hair_11", false);
  const cap = partsOf("hair_11", false, { headPart: true });
  const hat = partsOf("hair_11", true);
  const hood = partsOf("hair_11", true, { hood: true });
  assert.ok(top(cap) < top(free) - 0.2 && top(hat) === top(cap), "모자 아래에선 정수리 구름을 뺀다");
  assert.ok(wide(hood) <= 0.5, `후드 안 곱슬 폭 ${wide(hood)}`);
  assert.ok(wide(cap) < wide(free));
  assert.ok(hood.length <= 4);
});

test("렌더러가 꾸미기 머리 파츠·후드를 헤어 모델에 알려 준다", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../public/tycoon-renderer.js", import.meta.url), "utf8");
  assert.match(src, /headPart: Boolean\(cover\?\.headPart\), hood: Boolean\(cover\?\.hood\)/);
  assert.match(src, /hood: look\.hat\?\.kind === "rainhood" \|\| partsHideEars\(cosmeticParts, "human"\)/);
});
