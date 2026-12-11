import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { validateSpec, renderHtml } from "../scripts/cardnews/build.mjs";

const url = new URL("../docs/cardnews/2026-wardrobe/spec.json", import.meta.url);
const spec = JSON.parse(readFileSync(url, "utf8"));

test("드레스룸 카드뉴스 spec은 규칙을 지키고 그림이 다 있다", () => {
  assert.deepEqual(validateSpec(spec), []);
  const imgs = spec.slides.flatMap((s) => [...(s.images || []), ...(s.items || []).map((x) => x.img)]);
  for (const f of imgs) assert.ok(existsSync(new URL(`../docs/cardnews/2026-wardrobe/${spec.imgDir}/${f}`, import.meta.url)), f);
});

test("드레스룸 카드뉴스: 마무리 합 = 표지 숫자, 업적 보상(악세사리 12~15)은 빼고", () => {
  const sum = spec.slides.at(-1).rows.reduce((s, [, v]) => s + Number(v), 0);
  assert.match(spec.slides[0].title, new RegExp(`${sum}`));
  const names = spec.slides.flatMap((s) => (s.items || []).map((x) => x.name));
  for (const n of ["하트 선글라스", "PC방 알바 앞치마", "고양이귀 게이밍 바이저", "VIP 사장님 제복"]) assert.ok(!names.includes(n), n);
});

test("카드뉴스 HTML은 카드마다 색·글꼴을 따로 넣지 않는다", () => {
  const html = renderHtml(spec, { imgBase: "/a", htmlDir: "/a" });
  assert.ok(html.includes('href="cardnews.css"'));
  assert.ok(!/style="[^"]*(color|font|background)/.test(html));
});
