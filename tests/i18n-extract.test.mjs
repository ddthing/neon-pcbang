// 영어 번역 1단계: 게임 문구 표 뽑기 (scripts/i18n-extract.mjs)
import test from "node:test";
import assert from "node:assert/strict";
import { scanJs, extractJs, extractHtml, mergeRows, toCsv, extractAll } from "../scripts/i18n-extract.mjs";

test("주석은 빼고 문자열, 템플릿, 안쪽 템플릿까지 뽑는다", () => {
  const src = [
    "// 주석 '무시'",
    "/* 블록 \"무시\" */",
    "const a = '안녕', b = \"하세요\";",
    "const re = /'가'/g; const half = x / 2 / 3;",
    "const t = `손님 ${n}명 ${ok ? `완료 ${k}` : '대기'}`;",
  ].join("\n");
  const texts = scanJs(src).map((s) => s.text);
  assert.deepEqual(texts.sort(), ["대기", "손님 {0}명 {1}", "안녕", "완료 {0}", "하세요"].sort());
});

test("변수 칸, 키 모양, 데이터 키 표시", () => {
  const src = "const T = [{ id: \"초보 사장님\", name: \"초보 사장님\" }];\nconst m = { \"구역\": 1 };\nfunction toast(){ show(`골드 ${g}G`); }";
  const rows = extractJs("public/tycoon-achievements.mjs", src);
  const by = (ko, cat) => rows.find((r) => r.ko === ko && (!cat || r.cat === cat));
  assert.equal(by("초보 사장님", "데이터 키(번역 금지)").key.startsWith("achievements.id."), true);
  assert.ok(by("초보 사장님", "칭호, 업적 이름"));
  assert.equal(by("구역").cat, "데이터 키(번역 금지)");
  const g = by("골드 {0}G");
  assert.equal(g.vars, "{0}=g");
  assert.match(g.key, /^achievements\.toast\.[0-9a-f]{6}$/);
});

test("cafe.html: 글자와 보이는 속성만, 주석과 스타일은 뺀다", () => {
  const html = '<!-- 주석 문구 --><style>.a{content:"스타일"}</style><button id="go" aria-label="시작 버튼">시작하기</button><input placeholder="이름">';
  const ko = extractHtml("app/cafe.html", html).map((r) => r.ko).sort();
  assert.deepEqual(ko, ["시작 버튼", "시작하기", "이름"].sort());
});

test("같은 키는 합치고, 다른 문구가 같은 키면 멈춘다", () => {
  const r = { key: "a.b.c", ko: "가", loc: "x:1", ctx: "", vars: "", cat: "UI" };
  assert.equal(mergeRows([r, { ...r, loc: "x:2" }])[0].locs.length, 2);
  assert.throws(() => mergeRows([r, { ...r, ko: "나" }]));
  assert.ok(toCsv(mergeRows([{ ...r, ko: '쉼표, "따옴표"' }])).includes('"쉼표, ""따옴표"""'));
});

test("실제 게임: 키가 겹치지 않고 수천 줄이 나온다", () => {
  const rows = extractAll();
  assert.ok(rows.length > 3000, `문구 ${rows.length}줄`);
  assert.equal(new Set(rows.map((r) => r.key)).size, rows.length);
  for (const r of rows) assert.match(r.key, /^[\w$.-]+$/);
});
