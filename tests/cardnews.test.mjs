import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { validateSpec, renderHtml, cleanName, paneWidth, MAX_SLIDES } from "../scripts/cardnews/build.mjs";

const spec = JSON.parse(readFileSync(new URL("../docs/cardnews/2026-12-furniture.json", import.meta.url), "utf8"));

test("카드뉴스 예시 spec은 규칙을 지킨다 (20장 이하·표지로 시작·마무리로 끝)", () => {
  assert.deepEqual(validateSpec(spec), []);
  assert.ok(spec.slides.length <= MAX_SLIDES);
});

test("카드뉴스 마무리 숫자 합 = 표지 숫자", () => {
  const sum = spec.slides.at(-1).rows.reduce((s, [, v]) => s + Number(v), 0);
  assert.match(spec.slides[0].title, new RegExp(`${sum}종`));
});

test("카드뉴스 검사: 21장·표지 없음·항목 초과를 잡는다", () => {
  const many = { ...spec, slides: [spec.slides[0], ...Array(19).fill(spec.slides[1]), spec.slides.at(-1)] };
  assert.ok(validateSpec(many).some((e) => e.includes("장 수")));
  assert.ok(validateSpec({ ...spec, slides: spec.slides.slice(1) }).some((e) => e.includes("첫 장")));
  const big = structuredClone(spec); big.slides[1].items = Array(13).fill(big.slides[1].items[0]);
  assert.ok(validateSpec(big).some((e) => e.includes("항목")));
});

test("카드뉴스: 괄호 설명은 지우고, 칸이 많을수록 전/후 그림을 줄인다", () => {
  assert.equal(cleanName("매점 조리 라인 (스토브 3구·도마)"), "매점 조리 라인");
  assert.equal(paneWidth(0), 450);
  assert.ok(paneWidth(12) < paneWidth(4));
});

test("카드뉴스 HTML은 글자를 이스케이프하고 고정 스타일만 쓴다", () => {
  const s = structuredClone(spec); s.slides[1].title = "<b>x</b>";
  const html = renderHtml(s, { imgBase: "/a", htmlDir: "/a" });
  assert.ok(html.includes("&lt;b&gt;x&lt;/b&gt;"));
  assert.ok(html.includes('href="cardnews.css"'));
  assert.ok(!/style="[^"]*(color|font|background)/.test(html), "카드마다 색·글꼴을 따로 넣지 않는다");
});
