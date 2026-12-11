import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { validateSpec, renderHtml } from "../scripts/cardnews/build.mjs";

const url = new URL("../docs/cardnews/2026-wardrobe/spec.json", import.meta.url);
const spec = JSON.parse(readFileSync(url, "utf8"));

test("드레스룸 카드뉴스 spec은 규칙을 지키고 그림이 다 있다", () => {
  assert.deepEqual(validateSpec(spec), []);
  const imgs = spec.slides.flatMap((s) => [...(s.images || []), ...(s.model ? [s.model] : []), ...(s.items || []).map((x) => x.img)]);
  for (const f of imgs) assert.ok(existsSync(new URL(`../docs/cardnews/2026-wardrobe/${spec.imgDir}/${f}`, import.meta.url)), f);
});

test("드레스룸 카드뉴스: 마무리 숫자 = 표지 문구, 업적 보상(악세사리 12~15)은 빼고", () => {
  for (const [k, v] of spec.slides.at(-1).rows) assert.ok(spec.slides[0].lead.includes(`${k} ${v}`), `표지에 ${k} ${v}`);
  const names = spec.slides.flatMap((s) => (s.items || []).map((x) => x.name));
  for (const n of ["하트 선글라스", "PC방 알바 앞치마", "고양이귀 게이밍 바이저", "VIP 사장님 제복"]) assert.ok(!names.includes(n), n);
});

test("카드뉴스 HTML은 카드마다 색·글꼴을 따로 넣지 않는다", () => {
  const html = renderHtml(spec, { imgBase: "/a", htmlDir: "/a" });
  assert.ok(html.includes('href="cardnews.css"'));
  assert.ok(!/style="[^"]*(color|font|background)/.test(html));
});

test("드레스룸 룩북: 옷 16벌이 한 장씩, 모자 15종·소품 11종이 모두 한 번 이상 나온다", () => {
  const looks = spec.slides.filter((s) => s.type === "look");
  assert.equal(looks.length, 16);
  const kinds = (k) => new Set(looks.flatMap((s) => s.items.filter((x) => x.kind === k).map((x) => x.name)));
  assert.equal(kinds("옷").size, 16);
  assert.equal(kinds("모자").size, 15);
  assert.equal(kinds("소품").size, 11);
});
