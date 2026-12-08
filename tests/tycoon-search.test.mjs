import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  choseong, findIn, searchScore, searchItems, loadPins, togglePin, savePins, PIN_MAX, normalizeQuery,
} from "../public/tycoon-search.mjs";
import { FURNITURE_CATALOG } from "../public/tycoon-engine.mjs";

test("초성 변환", () => {
  assert.equal(choseong("몬스테라 화분"), "ㅁㅅㅌㄹ ㅎㅂ");
  assert.equal(choseong("RGB 네온"), "RGB ㄴㅇ");
});

test("부분 일치(LIKE) — 띄어쓰기·대소문자 무시", () => {
  assert.ok(findIn("러그", "곰돌이 러그") > 0);
  assert.equal(findIn("곰돌", "곰돌이 러그"), 0);
  assert.ok(findIn("돌이러", "곰돌이 러그") > 0, "띄어쓰기 무시");
  assert.equal(findIn("rgb", "RGB 네온 간판"), 0);
  assert.equal(findIn("소파x", "소파"), -1);
});

test("초성 검색 + 초성·글자 섞어 쓰기", () => {
  assert.ok(findIn("ㅅㅍ", "폭신 소파") > 0);
  assert.equal(findIn("소ㅍ", "소파"), 0);
  assert.equal(findIn("ㅎㅂ", "몬스테라 화분") > 0, true);
  assert.equal(findIn("ㅎㅂ", "몬스테라"), -1);
});

test("점수: 이름 앞 > 이름 중간 > 태그", () => {
  assert.equal(searchScore("곰", "곰돌이 러그"), 4);
  assert.equal(searchScore("러그", "곰돌이 러그"), 3);
  assert.equal(searchScore("조명", "달빛 플로어 램프", ["데코", "은은한 조명"]), 1);
  assert.equal(searchScore("데코", "달빛 플로어 램프", ["데코"]), 2);
  assert.equal(searchScore("없는말", "달빛 플로어 램프", ["데코"]), 0);
  assert.equal(searchScore("ㄹㄱ", "달빛 램프", ["포근한 러그 같은"]), 0, "초성은 이름에만");
  assert.equal(searchScore("", "아무거나"), 1, "빈 검색어 = 전부");
  assert.equal(normalizeQuery(" 「소 파」 "), "소파");
});

test("정렬: 핀 먼저, 점수, 원래 순서", () => {
  const items = [{ name: "하트 러그" }, { name: "러그 세트" }, { name: "의자", tags: ["러그 옆"] }, { name: "곰 러그" }];
  const out = searchItems(items, "러그", { tagsOf: (x) => x.tags || [], isPinned: (x) => x.name === "곰 러그" });
  assert.deepEqual(out.map((x) => x.name), ["곰 러그", "러그 세트", "하트 러그", "의자"]);
  assert.equal(searchItems(items, "").length, 4);
});

test("실제 가구 목록: 초성·용도로 찾힌다", () => {
  const names = (q) => searchItems(FURNITURE_CATALOG, q, { tagsOf: (d) => [d.desc, ...(d.stats || [])] }).map((d) => d.name);
  const sofa = FURNITURE_CATALOG.find((d) => /소파/.test(d.name));
  if (sofa) assert.ok(names("ㅅㅍ").includes(sofa.name));
  const rug = FURNITURE_CATALOG.filter((d) => /러그/.test(d.name));
  assert.ok(rug.length > 0 && rug.every((d) => names("러그").includes(d.name)));
});

test("핀: 켜고 끄기, 최근 것 앞, 상한, 깨진 저장값", () => {
  const mem = new Map();
  const storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  const pins = loadPins(storage);
  assert.deepEqual(pins, { furn: [], dress: [] });
  assert.equal(togglePin(pins, "furn", "a"), true);
  togglePin(pins, "furn", "b");
  assert.deepEqual(pins.furn, ["b", "a"]);
  assert.equal(togglePin(pins, "furn", "a"), false);
  savePins(storage, pins);
  assert.deepEqual(loadPins(storage).furn, ["b"]);
  for (let i = 0; i < PIN_MAX + 5; i++) togglePin(pins, "furn", `x${i}`);
  assert.equal(pins.furn.length, PIN_MAX);
  mem.set("tv2.itemPins", "{깨짐");
  assert.deepEqual(loadPins(storage), { furn: [], dress: [] });
  assert.deepEqual(loadPins(null), { furn: [], dress: [] });
});

test("화면 연결: 배치 탭·꾸미기 모드 하단·꾸미기에 검색, 글자 칠 때 다시 그리지 않음", () => {
  const src = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.equal((src.match(/itemSearchBox\("furn"/g) || []).length, 2, "배치 탭 시트 + 꾸미기 모드 하단 줄");
  assert.match(src, /itemSearchBox\("dress"/);
  // 입력 이벤트는 제자리 거르기만 (renderSheet 로 다시 그리면 한글 조합이 끊긴다)
  const box = src.slice(src.indexOf("function itemSearchBox"), src.indexOf("function keepSearchFocus"));
  assert.doesNotMatch(box, /renderSheet|renderBuildBar/);
  const css = readFileSync(new URL("../public/tycoon-v2.css", import.meta.url), "utf8");
  // 검색칸은 새 줄이 아니라 같은 줄 자리에 열린다 (12-08 사용자 「공간 많이 쓰지 말고 버튼 하나로」)
  assert.match(css, /\.is-searching > :not\(\.tv2-search-row, \.tv2-search-toggle\) \{ display: none !important; \}/);
  assert.doesNotMatch(src, /tabs\.after\([^)]*\.row/, "검색 줄을 따로 끼워 넣지 않음");
});
