// 12-11 노션 「얼굴 추가」: 9종 더해 16종 (아바타 코드 한 칸 16진수가 끝).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AVATAR_WARDROBE, normalizeAvatarCode, encodeAvatarCode } from "../public/tycoon-wardrobe.mjs";

const renderer = readFileSync(new URL("../public/tycoon-renderer.js", import.meta.url), "utf8");
const NEW = ["heart", "laugh", "tongue", "goofy", "pout", "teary", "sob", "snooze", "angry"];

test("표정은 16종, id 0~15 차례, 이름·스타일 겹치지 않음", () => {
  const ex = AVATAR_WARDROBE.expressions;
  assert.equal(ex.length, 16);
  ex.forEach((e, i) => assert.equal(e.id, i));
  assert.equal(new Set(ex.map((e) => e.name)).size, 16);
  assert.equal(new Set(ex.map((e) => e.style)).size, 16);
  assert.deepEqual(ex.slice(7).map((e) => e.style), NEW);
});

test("아바타 코드 8번째 칸 7~f 가 그대로 오간다", () => {
  for (let i = 0; i < 16; i++) {
    const code = encodeAvatarCode({ skin: 1, expression: i });
    assert.equal(normalizeAvatarCode(code).expression, i, code);
    if (i > 0) assert.equal(code[7], i.toString(16));
  }
  // 옛 저장(표정 0~6)은 그대로
  assert.equal(normalizeAvatarCode("10000006").expression, 6);
});

test("렌더러가 새 9종 얼굴 텍스처·머티리얼을 만든다", () => {
  for (const s of NEW) {
    assert.match(renderer, new RegExp(`FACE_EXPRESSIONS = new Set\\([^)]*"${s}"`), s);
    assert.ok(renderer.includes(`"face_${s}"`), `EXPR_MATS 에 face_${s}`);
  }
  const mats = renderer.match(/const EXPR_MATS = \[([\s\S]*?)\];/)[1];
  assert.equal(mats.split(",").map((x) => x.trim()).filter(Boolean).length, 16);
});

test("감은 눈 표정(졸림·빵 터짐·눈물 폭포·쿨쿨)은 깜빡이지 않는다", () => {
  assert.match(renderer, /CLOSED_EYE_EXPRESSIONS = new Set\(\[3, 8, 13, 14\]\)/);
  assert.match(renderer, /!CLOSED_EYE_EXPRESSIONS\.has\(look\.expression\)/);
  for (const id of [3, 8, 13, 14]) {
    assert.ok(["sleepy", "laugh", "sob", "snooze"].includes(AVATAR_WARDROBE.expressions[id].style));
  }
});
