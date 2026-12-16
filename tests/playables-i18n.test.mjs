// 유튜브 플레이어블 영어판: 묶음 만들 때 복사본만 번역 (scripts/playables-i18n.mjs)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { translateJs, applyPatches, EN_PATCHES, parseCsv, loadEnglish, domTerms } from "../scripts/playables-i18n.mjs";
import { extractJs } from "../scripts/i18n-extract.mjs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

/** 테스트용: 소스의 문구 키로 영어 표를 만든다 */
function englishFor(path, src, pairs) {
  const map = new Map();
  for (const r of extractJs(path, src)) if (pairs[r.ko] !== undefined) map.set(r.key, { ko: r.ko, en: pairs[r.ko] });
  return map;
}

test("문자열과 템플릿을 바꾸고, {0} 자리에 원래 식을 넣는다 (순서가 바뀌어도)", () => {
  const src = "const a = '안녕';\nconst b = `${n}명 중 ${k}명이 왔어요`;\nconst c = `손님 ${ok ? `완료 ${x}` : \"대기\"}`;";
  const en = englishFor("public/x.mjs", src, { "안녕": "Hi 'there'", "{0}명 중 {1}명이 왔어요": "{1} of {0} came", "완료 {0}": "Done {0}", "대기": "Waiting" });
  const { code } = translateJs("public/x.mjs", src, en, new Set());
  const fn = new Function("n", "k", "ok", "x", code + "\nreturn [a, b, c];");
  assert.deepEqual(fn(5, 2, true, 7), ["Hi 'there'", "2 of 5 came", "손님 Done 7"]);
  assert.deepEqual(fn(5, 2, false, 7)[2], "손님 Waiting");
});

test("데이터로 쓰인 글자(id, 비교, includes)는 코드에서 바꾸지 않는다", () => {
  const src = "const T = [{ id: \"초보 사장님\", name: \"초보 사장님\" }];\nif (t === \"초보 사장님\") go();\nconst y = list.includes(\"채용\");\nconst z = \"초보 사장님\";";
  const en = englishFor("public/tycoon-achievements.mjs", src, { "초보 사장님": "Rookie Owner", "채용": "Hire" });
  const protect = new Set(["초보 사장님", "채용"]);
  const { code, done } = translateJs("public/tycoon-achievements.mjs", src, en, protect);
  assert.equal(done, 0);
  assert.equal(code, src);
  // 화면에서만 바꾸는 표에 들어간다
  assert.deepEqual(domTerms(en, protect).find(([ko]) => ko === "초보 사장님"), ["초보 사장님", "Rookie Owner"]);
});

test("영어판에서만 고치는 곳이 실제 파일에 있다 (조사, 효과음, 금칙어)", () => {
  for (const name of Object.keys(EN_PATCHES)) assert.doesNotThrow(() => applyPatches(name, read(`public/${name}`)), name);
  const ko = applyPatches("tycoon-ko.mjs", read("public/tycoon-ko.mjs"));
  const mod = new Function("exports", ko.replace(/export function/g, "function") + "\nexports.josa = josa;");
  const ex = {};
  mod(ex);
  assert.equal(ex.josa("Mochi", "을/를"), "Mochi");
});

test("번역 표: 키 5천 줄, 자리표시자가 원문과 같고, 사이다는 Cider 가 아니다", () => {
  const rows = parseCsv(read("i18n/ko-strings-en.csv")).slice(1).filter((r) => r[0]);
  assert.ok(rows.length > 5000);
  for (const r of rows) {
    if (!r[6] || r[6].includes("EN-BLOCKLIST")) continue;
    const ph = (s) => (s.match(/\{\d+\}/g) || []).sort().join();
    assert.equal(ph(r[6]), ph(r[1]), r[0]);
    if (r[1].includes("사이다")) assert.ok(!r[6].includes("Cider"), r[0]);
    if (/초성/.test(r[1])) assert.ok(!/initial|ㅅㅍ|ㅂㄴ/i.test(r[6]), r[0]);
    assert.ok(!/\bramen\b/i.test(r[6]), r[0]);
  }
  assert.ok(loadEnglish().size > 4800);
});

test("playables.js: 언어는 getLanguage 로만 고른다, 사과 선물은 유튜브판에서 안 준다", () => {
  const pl = read("public/playables.js");
  assert.match(pl, /getLanguage/);
  assert.ok(!/navigator\.languages?/.test(pl));
  assert.match(pl, /\.\/en\/i18n-dom\.js/);
  assert.match(read("public/tycoon-v2.js"), /if \(PLAYABLES \|\| sorryGiftReadyAt < 0/);
});
