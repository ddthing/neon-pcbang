import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AVATAR_WARDROBE } from "../public/tycoon-wardrobe.mjs";
import { lookForAvatar, drawCuteFace, STREET } from "../public/tycoon-renderer.js";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const src = read("public/tycoon-renderer.js");
const ui = read("public/tycoon-v2.js");
const css = read("public/tycoon-v2.css");

/** 함수 하나의 본문 (다음 같은 들여쓰기 function 선언 전까지) */
function fnBody(name) {
  const start = src.indexOf(`function ${name}(`);
  assert.ok(start >= 0, `${name} exists`);
  const next = src.indexOf("\n  function ", start + 10);
  const nextTop = src.indexOf("\nfunction ", start + 10);
  const ends = [next, nextTop].filter((i) => i > start);
  return src.slice(start, ends.length ? Math.min(...ends) : undefined);
}

test("Item 1: cluttered street/plaza props are gone and lounge props are gated", () => {
  const ext = fnBody("exterior");
  assert.ok(!ext.includes("sofa(b, -6.5, 21.6"), "no sidewalk sofa");
  assert.ok(!ext.includes("12.4, y0 + 0.52, 22.2"), "no pink sidewalk drum");

  const lobby = fnBody("lobbyProps");
  assert.ok(!lobby.includes("SX(258)") && !lobby.includes("SX(312)"), "no fence-front sofa set");
  assert.match(lobby, /if \(state\.upgrades\?\.autoKiosk && !placedKiosk\) modelAt\(b, "self_kiosk"/, "로비 키오스크는 무인 결제 키오스크 구매 때만, 셀프 키오스크와 중복 없음");
  assert.match(lobby, /snackLounge\(b, FIXED_PROP\)/, "커플존 아래는 매점 먹자리 (12-06 배치 정리, 옛 아일랜드 소파 대체)");

  const seats = fnBody("seatsAndZones");
  assert.match(seats, /constructionZone\(b, zone, pick\)/);
  assert.ok(!seats.includes("afford ? PALETTE.butter : PALETTE.cream"), "no duplicate 3D easel board");

  const cz = fnBody("constructionZone");
  assert.ok(!cz.includes("#E8A86C"), "no corner drums");
  assert.ok(!cz.includes("PALETTE.white, px, 0.25, pz"), "no stray paint cans");

  assert.match(src, /\|\$\{hasAutoCheckout\(state\) \? 1 : 0\}\|/, "static rebuild tracks kiosk gate");
});

test("Item 2: distinct expressions (first seven; 12-11 grew to 16) in wardrobe, textures and face drawing", () => {
  assert.deepEqual(AVATAR_WARDROBE.expressions.slice(0, 7).map((e) => e.style), ["cute", "happy", "cool", "sleepy", "wink", "starry", "surprised"]);
  assert.equal(new Set(AVATAR_WARDROBE.expressions.map((e) => e.name)).size, AVATAR_WARDROBE.expressions.length);
  assert.match(src, /const EXPR_MATS = \[null, "face_happy", "face_cool", "face_sleepy", "face_wink", "face_starry", "face_surprised",/);
  for (const k of ["face_wink:", "face_starry:", "face_surprised:", "faceWink:", "faceStarry:", "faceSurprised:"]) assert.ok(src.includes(k), k);
  const face = fnBody("drawCuteFace");
  for (const e of ["wink", "starry", "surprised"]) assert.ok(face.includes(`expr === "${e}"`), `drawCuteFace draws ${e}`);
  assert.equal(typeof drawCuteFace, "function");
  for (const n of [4, 5, 6]) assert.equal(lookForAvatar(`3024103${n}`, "boss", false).expression, n);
});

test("Item 3: seven human hairstyles and 3D dressroom previews", () => {
  const hair = fnBody("hairAndHatParts");
  for (let i = 0; i <= 5; i++) assert.ok(hair.includes(`hs === ${i}`), `hairstyle ${i} branch`);
  assert.match(hair, /\/\/ 6: /);
  assert.equal(AVATAR_WARDROBE.hairs.length, 14);
  assert.match(ui, /dressroomCat === "head" \|\| dressroomCat === "outfit"( \|\| dressroomCat === "[a-z]+")* \? " is-previews"/);
  assert.ok((ui.match(/fillChibiThumb\(thumb, previewHex/g) || []).length >= 2, "head + outfit previews (나눠 그리기)");
  for (const sel of [".tv2-dr-grid.is-previews", ".tv2-dr-thumb.is-3d", ".tv2-dr-preview-img"]) assert.ok(css.includes(sel), sel);
});

test("Item 4: garment shell, street silhouettes, signs, locked zones, props and wall decor", () => {
  const shellGeo = src.slice(src.indexOf("function createOutfitShellGeometry"), src.indexOf("function createOutfitShellGeometry") + 600);
  assert.match(shellGeo, /geo\.rotateY\(Math\.PI\)/);
  assert.match(src, /outfitShell: createOutfitShellGeometry\(12\)/);
  assert.match(fnBody("addCharacter"), /b\.add\(sh\.hem \? "outfitDress" : "outfitShell", `shell_p\$\{pat\}`, hex/);
  assert.match(fnBody("outfitDetailParts"), /const fz = 0\.33 \* sb\.sz;/);

  const shop = fnBody("streetShop");
  for (const roof of ["gable", "stepped", "terrace"]) assert.ok(shop.includes(`roof === "${roof}"`), roof);
  assert.ok(src.includes(`roof: "rooftop"`) && shop.includes(`: "rooftop"`), "rooftop silhouette");
  for (const label of ["봄날 꽃집", "모퉁이 마트", "골목 분식", "뽀송 세탁소", "크림 카페", "별빛 학원"]) assert.ok(src.includes(`label: "${label}"`), label);
  assert.ok(STREET.lots.length >= 6);

  assert.match(src, /badge\("sign", "tv3-sign", [^\n]*, 0, 2\.55, zb \+ 0\.18/);
  // 이웃 가게 이름표는 사용자 요청(12-06)으로 뺐다
  assert.doesNotMatch(src, /badge\(`nb:/);
  assert.match(css, /\.tv3-sign[\s\S]{0,400}letter-spacing: 0\.08em/);

  for (const z of ["guild", "couple", "solo", "island", "vip"]) assert.match(src, new RegExp(`ZONE_CONST_THEME[\\s\\S]{0,600}${z}: \\{ tarp:`));

  assert.ok(fnBody("plant").includes("#7C5D4A"), "plant soil");
  const sofaSrc = fnBody("loungeSofaModel");
  assert.match(sofaSrc, /for \(const sx of \[-1, 1\]\) \{\s*boxAt\(b, PALETTE\.cream/, "separate seat cushions");
  assert.match(sofaSrc, /for \(const \[lx, lz\] of/);
  const vend = fnBody("vending");
  assert.match(vend, /const rows = \[/);
  assert.match(vend, /for \(let r = 0; r < rows\.length; r\+\+\)/);

  const walls = fnBody("shellWalls");
  assert.ok(walls.includes("트로피"), "trophy shelf");
  assert.ok(walls.includes("진열장"), "glass showcase");
  // 13차: 벽 장식은 고정 설비 모델(wall_*)로 떼어 shellWalls 가 drawFixture 로 그린다
  assert.match(walls, /drawFixture\(b, "wall_signboard"/);
  assert.match(fnBody("wallSignboardModel"), /9\.0, 1\.08, 0\.16/, "wider store signboard");
});
