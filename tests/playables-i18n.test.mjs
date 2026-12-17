// 유튜브 플레이어블 영어판: 묶음 만들 때 복사본만 번역 (scripts/playables-i18n.mjs)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { translateJs, applyPatches, EN_PATCHES, EN_AT, parseCsv, loadEnglish, domTerms } from "../scripts/playables-i18n.mjs";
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

test("뮤즈 영어 검수(12-16): 요일, 칭호 이름, 버튼 이름, 자리별 번역", () => {
  const rows = new Map(parseCsv(read("i18n/ko-strings-en.csv")).slice(1).map((r) => [r[0], r]));
  // 요일 약자: 목(Neck) 오역과 월 빈칸
  const days = [...rows.values()].filter((r) => r[0].startsWith("weekly.short.")).map((r) => r[6]);
  assert.deepEqual(days, ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
  // 칭호는 이름이 곧 저장 id: 코드는 한국어 그대로, 화면용 영어는 꼭 있어야 한다 (DOM 글자 바꾸기)
  const english = loadEnglish();
  const terms = new Map(domTerms(english, new Set([...english.values()].map((e) => e.ko))));
  for (const r of rows.values()) if (r[0].startsWith("achievements.id.") || r[0].startsWith("engine.reputationFactors.")) assert.ok(terms.get(r[1]), r[0]);
  // 버튼은 「Open」, 탭은 Build 와 Customize: 옛 이름과 「」 묶음표가 영어 칸에 남지 않는다
  for (const r of rows.values()) {
    if (!r[6]) continue;
    assert.ok(!/「|」|Start Business|Open for Business|\bDecorate\b/.test(r[6]), r[0] + ": " + r[6]);
  }
  // 같은 「{0}일」도 달력 칸에서는 날짜(Day 4)로
  assert.equal(EN_AT["tycoon-v2.js"]["`${d.day}일`"], "Day {0}");
  for (const snip of Object.keys(EN_AT["tycoon-v2.js"])) assert.ok(read("public/tycoon-v2.js").includes(snip), snip);
  const out = translateJs("public/x.js", "const a = `${d.day}일`; const b = `${n}일`;", new Map([["x.top.088c16", { ko: "{0}일", en: "{0} Days" }]]), new Set());
  assert.ok(out.code.includes("`${n} Days`"));
});
