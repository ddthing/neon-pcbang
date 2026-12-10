// 의상 미리보기(테스트 서버 /outfit-lab.html) 통로: 붙여 넣은 파츠를 임시로 등록하고, 지우면 원래대로 돌아간다
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  setOutfitLab, labSleeve, partsHideTail, partsHideEars, COSMETIC_PART_BY_ID,
  drawCosmeticPartsHead, drawCosmeticPartsBody,
} from "../public/tycoon-cosmetic-parts.mjs";

const fakeBatch = () => { const calls = []; return { calls, add: (...a) => calls.push(a) }; };

test("미리보기 파츠를 등록하면 전 종족에 그려지고, 비우면 사라진다", () => {
  const seen = [];
  setOutfitLab({
    parts: [{ id: "cp_lab_hood", anchor: "head", hideEars: true }, { id: "cp_lab_coat", anchor: "body", sleeve: "#A87A52", hideTail: true }],
    head: (b, C, y, faceZ, look, id) => { seen.push(id); b.add("dome", "plush", "#B5855A", 0, y(1.13), 0.15, 1, 1, 1); },
    body: (b, C, bodyY, sb, fz, bz, look, id) => { seen.push(id); b.add("outfitShell", "plush", "#B5855A", 0, bodyY, 0, sb.sx, sb.sy, sb.sz); },
  });
  for (const species of ["bunny", "bear", "penguin", "human"]) {
    const b = fakeBatch();
    assert.equal(drawCosmeticPartsHead(b, ["cp_lab_hood"], { species }, 0, 0), 1);
    assert.equal(drawCosmeticPartsBody(b, ["cp_lab_coat"], { species }, 0.42, { sx: 1, sy: 1, sz: 1 }, 0), 1);
    assert.equal(b.calls.length, 2);
    assert.equal(partsHideEars(["cp_lab_hood"], species), true);
  }
  assert.deepEqual([...new Set(seen)], ["cp_lab_hood", "cp_lab_coat"]);
  assert.equal(labSleeve("cp_lab_coat"), "#A87A52");
  assert.equal(partsHideTail(["cp_lab_coat"]), true);

  setOutfitLab();
  assert.equal(COSMETIC_PART_BY_ID.has("cp_lab_hood"), false);
  assert.equal(labSleeve("cp_lab_coat"), null);
  assert.equal(partsHideTail(["cp_lab_coat"]), false);
  assert.equal(partsHideEars(["cp_lab_hood"], "bunny"), false);
});

test("기존 파츠를 미리보기로 덮어써도 비우면 원래 파츠로 돌아간다", () => {
  const original = COSMETIC_PART_BY_ID.get("cp_cat_fish_hat");
  assert.equal(original.species, "cat");
  setOutfitLab({ parts: [{ id: "cp_cat_fish_hat", anchor: "head" }], head: () => {} });
  assert.equal(COSMETIC_PART_BY_ID.get("cp_cat_fish_hat").species, null);
  setOutfitLab();
  assert.equal(COSMETIC_PART_BY_ID.get("cp_cat_fish_hat"), original);
});

test("게임 화면은 미리보기 통로를 쓰지 않고, 미리보기 페이지는 운영 도메인에서 막힌다", () => {
  const renderer = readFileSync(new URL("../public/tycoon-renderer.js", import.meta.url), "utf8");
  const v2 = readFileSync(new URL("../public/tycoon-v2.js", import.meta.url), "utf8");
  assert.equal(/setOutfitLab/.test(renderer) || /setOutfitLab/.test(v2), false);
  const worker = readFileSync(new URL("../worker/index.ts", import.meta.url), "utf8");
  assert.match(worker, /pathname\.startsWith\("\/outfit-lab"\) && !isOutfitLabHost/);
  assert.match(worker, /hostname\.startsWith\("neon-pcbang-staging\."\)/);
});

test("테스트 서버 미리보기는 초대 로그인 없이 열리되, API·world.js 는 그대로 막힌다", () => {
  const worker = readFileSync(new URL("../worker/index.ts", import.meta.url), "utf8");
  assert.match(worker, /const access = labOpen \? null : await gate\(request, env\)/);
  assert.match(worker, /isOutfitLabHost\(reqUrl\.hostname\)\s*&& \(reqUrl\.pathname\.startsWith\("\/outfit-lab"\) \|\| \(!reqUrl\.pathname\.startsWith\("\/api\/"\) && reqUrl\.pathname !== "\/world\.js"/);
});

test("outfit lab reads base-outfit methods and renderer honours plainCloth", async () => {
  const fs = await import("node:fs");
  const lab = fs.readFileSync(new URL("../public/outfit-lab.js", import.meta.url), "utf8");
  assert.match(lab, /outfit_\(\[a-z_\]\+\)/, "기본 옷 메서드 모양을 읽는다");
  assert.match(lab, /setCharacterModelOverrides\(overrides\)/);
  assert.match(lab, /plainCloth: true/);
  assert.match(lab, /list: \[\.\.\.baseRead\.list, \.\.\.accRead\.list, \.\.\.list\]/, "기본 옷 + 악세사리 + 꾸미기 파츠를 같이 붙이면 다 읽는다");
  const r = fs.readFileSync(new URL("../public/tycoon-renderer.js", import.meta.url), "utf8");
  assert.match(r, /if \(outfitFn\?\.plainCloth\) b\.fabric = -1;/);
  for (const n of ["1-daily", "2-outing", "3-life", "4-festival"]) {
    const doc = fs.readFileSync(new URL(`../docs/gemini/outfit-base-round-${n}.md`, import.meta.url), "utf8");
    assert.match(doc, /껍질\(`c\.shell`\) 포함 8개/);
    assert.match(doc, /세운 고리\(`ring` 세로\)로 만들지 않는다/, `${n}: 멜빵 고리 금지 규칙`);
    assert.equal((doc.match(/^\| `outfit_[a-z_]+` \|/gm) || []).length, 4, `${n}: 4벌`);
  }
});

test("기본 옷 16벌은 다시 그린 통과본이 게임에 들어가고 옷감 무늬를 끈다", async () => {
  const { CHARACTER_MODELS, PLAIN_CLOTH_OUTFITS } = await import("../public/tycoon-character-models.mjs");
  assert.equal(PLAIN_CLOTH_OUTFITS.length, 16);
  const fs = await import("node:fs");
  const src = fs.readFileSync(new URL("../public/tycoon-character-models.mjs", import.meta.url), "utf8");
  for (const id of PLAIN_CLOTH_OUTFITS) {
    assert.equal(typeof CHARACTER_MODELS[id], "function", id);
    assert.equal(CHARACTER_MODELS[id].plainCloth, true, id);
    // 부품 수 상한: 손님 30명이 입으므로 껍질 포함 8개 이하
    let n = 0;
    const b = { add: () => n++ };
    const c = { look: { outfit: "#fff" }, sb: { sx: 1, sy: 1, sz: 1 }, bodyY: 0.5, fz: 0.4, sub: "#eee", acc: "#ddd", tie: "#ccc", shell: () => n++, hasNeckAcc: false, hasCenterPat: false, t: 0 };
    CHARACTER_MODELS[id](b, c, { PALETTE: { cream: "#fff", butter: "#ff0", leafDeep: "#0a0" } });
    assert.ok(n <= 8, `${id}: 부품 ${n}개`);
  }
  // 멜빵 끈을 세운 고리로 만들지 않는다 (겉옷 위로 튀어나옴, 12-10 사용자)
  for (const id of ["outfit_overalls", "outfit_overalls_daily", "outfit_gardener"]) {
    const fn = String(CHARACTER_MODELS[id]);
    assert.equal(/"ring"[^;]*Math\.PI \/ 2\);/.test(fn) && /"ring", "plush", sub, s \*/.test(fn), false, id);
    assert.match(fn, /"pill", "plush", sub/, `${id}: 납작한 띠 끈`);
  }
  assert.doesNotMatch(src, /19차: 옷 13벌/);
});

test("의상 미리보기는 악세사리 acc<n>_* 답도 읽고, 5차 지시서는 4종·금지 규칙을 담는다", async () => {
  const fs = await import("node:fs");
  const lab = fs.readFileSync(new URL("../public/outfit-lab.js", import.meta.url), "utf8");
  assert.match(lab, /acc\\d\+_\(\?:face\|body\|hand\)/, "acc 메서드 모양을 읽는다");
  assert.match(lab, /look = \{ \.\.\.look, accessory: acc\.accN \}/, "고른 악세사리 번호를 입혀 그린다");
  const doc = fs.readFileSync(new URL("../docs/gemini/outfit-round-5-accessories.md", import.meta.url), "utf8");
  for (const n of ["acc5_body", "acc10_body", "acc13_body", "acc14_face"]) assert.match(doc, new RegExp(n));
  assert.match(doc, /모든 함수 합쳐 5개/);
  assert.match(doc, /세운 고리\(`ring` 세로\)로 끈·띠를 만들지 않는다/);
  assert.match(doc, /`c\.t`로 색을 바꾸지 않는다/);
});
