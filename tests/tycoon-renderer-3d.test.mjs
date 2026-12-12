import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { createCleanState, bossSkin, DEFAULT_AVATAR, ZONES, WORLD_W, WORLD_H, activeZoneSeats, zoneSeatSlots } from "../public/tycoon-engine.mjs";
import { AVATAR_WARDROBE } from "../public/tycoon-wardrobe.mjs";
import {
  MAX_PIXEL_RATIO, PALETTE, SPECIES_BODY, STREET, CHAIR_GAP, GUILD_TABLE, worldToScene, sceneToWorld, seatLayout, lookForAvatar, drawCuteFace, bubbleList,
} from "../public/tycoon-renderer.js";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const src = read("public/tycoon-renderer.js");

test("3D renderer: nearby tasks stay per-seat while empty dirty seats share a badge per open zone", () => {
  const state = createCleanState();
  const [starter, solo, locked] = ZONES;
  state.unlockedZones = [starter.id, solo.id];
  state.seatExpansions[starter.id] = 1;
  const starterSeats = activeZoneSeats(state, starter);
  const soloSeats = activeZoneSeats(state, solo);
  for (const seat of [...starterSeats, ...soloSeats, locked.seats[0], starter.extraSeats[2]]) {
    state.seatStates[seat.id] = { dirty: true };
  }
  const [repair, order, vip, occupied] = starterSeats;
  state.seatStates[repair.id].need = "repair";
  state.seatStates[order.id].need = "order";
  Object.assign(state.seatStates[vip.id], { need: "order", vip: true });
  state.seatStates[occupied.id].occupantId = "busy";
  const unlocked = new Set(state.unlockedZones);
  const bubbles = bubbleList(state, unlocked);
  assert.deepEqual(bubbles.filter((b) => b.seatId).map((b) => [b.kind, b.seatId]), [
    ["repair", repair.id], ["vip", vip.id], ["order", order.id],
  ]);
  assert.deepEqual(bubbles.filter((b) => b.kind === "clean").map(({ zoneId, caption, muted }) => [zoneId, caption, muted]), [
    [starter.id, `청소 ${starterSeats.length - 4}석`, false], [solo.id, `청소 ${soloSeats.length}석`, false],
  ]);
  // 청소 곰돌이를 고용만 해서는 흐려지지 않는다 — 실제로 맡은 자리만 사장님 몫에서 빠진다 (사용자 제보 12-07)
  state.staffHired.bear_cleaner = 1;
  assert.ok(bubbleList(state, unlocked).filter((b) => b.kind === "clean").every((b) => !b.muted));
  state.staffEntities = soloSeats.map((st, i) => ({ id: `b${i}`, type: "bear_cleaner", targetSeatId: st.id }));
  const soloBubble = bubbleList(state, unlocked).find((b) => b.zoneId === solo.id);
  assert.deepEqual([soloBubble.caption, soloBubble.muted], ["곰돌이 청소 중", true]);
});

test("3D renderer: Three.js is vendored as a tree-shaken MIT build and imported by relative path", () => {
  assert.ok(existsSync(new URL("public/vendor/three/three.min.js", root)));
  assert.match(read("public/vendor/three/LICENSE"), /MIT License/);
  assert.match(src, /import \* as THREE from "\.\/vendor\/three\/three\.min\.js"/);
  assert.match(read("app/cafe.html"), /modulepreload" href="\.\/vendor\/three\/three\.min\.js"/);
  const entry = read("scripts/three-vendor-entry.mjs");
  for (const name of new Set([...src.matchAll(/THREE\.([A-Z][A-Za-z0-9]+)/g)].map((m) => m[1]))) {
    assert.ok(entry.includes(name), `THREE.${name} must be exported by scripts/three-vendor-entry.mjs`);
  }
});

test("3D renderer: world px <-> scene units round-trip (1 tile = 1 unit, origin at the world centre)", () => {
  assert.deepEqual(worldToScene(WORLD_W / 2, WORLD_H / 2), { x: 0, z: 0 });
  assert.deepEqual(worldToScene(0, 0), { x: -25, z: -17.5 });
  for (const [x, y] of [[0, 0], [400, 280], [508, 492], [799, 559]]) {
    const s = worldToScene(x, y);
    const w = sceneToWorld(s.x, s.z);
    assert.ok(Math.abs(w.x - x) < 1e-9 && Math.abs(w.y - y) < 1e-9);
  }
});

test("3D renderer: every seat gets a desk, monitor facing the chair and a chair facing the desk", () => {
  for (const zone of ZONES) {
    for (const seat of zoneSeatSlots(zone)) { // 증설 자리 포함
      const L = seatLayout(seat);
      assert.ok(Number.isFinite(L.faceSeat) && Number.isFinite(L.faceDesk), seat.id);
      assert.ok(Math.abs(Math.hypot(L.dirX, L.dirZ) - 1) < 1e-9, `${seat.id} unit direction`);
      // 의자는 책상 중심에서 좌석 방향에 있다
      const toChair = (L.chair.x - L.desk.x) * L.dirX + (L.chair.z - L.desk.z) * L.dirZ;
      assert.ok(toChair > 0, `${seat.id} chair sits on the seat side of the desk`);
      // 모니터는 책상 안쪽 (좌석 반대편으로 살짝)
      const toMonitor = (L.monitor.x - L.desk.x) * L.dirX + (L.monitor.z - L.desk.z) * L.dirZ;
      assert.ok(toMonitor < 0 && toMonitor > -L.depth / 2, `${seat.id} monitor stays on the desk`);
      // 의자는 책상 정면 축에 똑바로, 모든 좌석이 같은 간격 (가까운 자리·먼 자리·비스듬한 자리 없음)
      if (L.round) {
        // 길드 원형 테이블: 의자는 테이블 중심에서 바깥쪽으로, 모두 테이블 가장자리에서 같은 간격
        const r = Math.hypot(L.chair.x - worldToScene(GUILD_TABLE.x, GUILD_TABLE.y).x, L.chair.z - worldToScene(GUILD_TABLE.x, GUILD_TABLE.y).z);
        assert.ok(Math.abs(r - GUILD_TABLE.r - CHAIR_GAP) < 1e-9, `${seat.id} round-table chair distance`);
      } else assert.ok(L.dirX === 0 || L.dirZ === 0, `${seat.id} chair is square to the desk`);
      assert.ok(Math.abs(toChair - L.depth / 2 - CHAIR_GAP) < 1e-9, `${seat.id} chair gap`);
      const lateral = (L.chair.x - L.desk.x) * L.dirZ - (L.chair.z - L.desk.z) * L.dirX;
      assert.ok(Math.abs(lateral) < 1e-9, `${seat.id} chair centred on the desk`);
    }
  }
});

test("3D renderer: street layout — no building sits on a road, sidewalk, alley, the store or another building", () => {
  const overlap = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.z0 < b.z1 && b.z0 < a.z1;
  const ground = [...STREET.roads, ...STREET.walks, ...STREET.alleys];
  const buildings = [...STREET.lots, { id: "rival", ...STREET.rival }];
  for (const lot of buildings) {
    assert.ok(lot.x0 < lot.x1 && lot.z0 < lot.z1, `${lot.id} is a real rectangle`);
    for (const g of ground) assert.ok(!overlap(lot, g), `${lot.id} overlaps ${g.id}`);
    assert.ok(!overlap(lot, STREET.store), `${lot.id} overlaps the store`);
    for (const other of buildings) if (other !== lot) assert.ok(!overlap(lot, other), `${lot.id} overlaps ${other.id}`);
  }
  for (const r of STREET.roads) assert.ok(!overlap(r, STREET.store), `road ${r.id} runs through the store`);
  // 매장 앞·오른쪽 보도가 매장에 붙어 있고, 차도가 그 바깥에 붙어 있다 (틈·겹침 없음)
  const walk = (id) => STREET.walks.find((w) => w.id === id), road = (id) => STREET.roads.find((r) => r.id === id);
  assert.equal(walk("front").z1, road("front").z0);
  assert.equal(walk("side").x1, road("side").x0);
  // 경쟁점 자리와 렌더러 상수가 같은 곳
  const m = src.match(/const RIVAL_X = (-?[\d.]+), RIVAL_Z = (-?[\d.]+)/);
  assert.ok(m);
  assert.ok(Math.abs((STREET.rival.x0 + STREET.rival.x1) / 2 - Number(m[1])) < 1e-9);
  assert.ok(Math.abs((STREET.rival.z0 + STREET.rival.z1) / 2 - Number(m[2])) < 1e-9);
  // 이웃 건물은 STREET.lots 로만 그린다 (손으로 넣은 좌표 상자 금지)
  assert.match(src, /for \(const s of STREET\.lots\) drawTownLot\(b, s, y0, night\)/);
  assert.ok(!/const blocks = \[/.test(src));
  assert.ok(new Set(STREET.lots.map((l) => l.kind)).size >= 6, "neighbours are different kinds of shops");
});

test("3D renderer: rabbit owner by default, animal customers (bear/cat/squirrel) for human wardrobe codes", () => {
  // 엔진 규칙 (변경 없음): 기본은 사장님 스킨, 옷장을 바꾸면 커스텀 아바타
  assert.equal(bossSkin(createCleanState()), "cat");
  assert.equal(bossSkin(createCleanState({ avatar: "112000" })), "custom");
  assert.equal(bossSkin({ avatar: DEFAULT_AVATAR }), "cat");
  assert.equal(bossSkin({ avatar: "445310", bossSkin: "cat" }), "cat");

  assert.equal(lookForAvatar(DEFAULT_AVATAR, "boss", true).species, "bunny");
  assert.equal(lookForAvatar("212000", "boss", false).species, "bear"); // 옷장 종 그대로
  for (const code of ["000000", "011100", "023450", "0a0b0c"]) {
    assert.ok(["bear", "cat", "squirrel"].includes(lookForAvatar(code, "customer").species), code);
  }
  assert.equal(lookForAvatar("100000", "customer").species, "cat");
});

test("3D renderer: mobile performance rules (pixel ratio cap, shared resources, instancing, no allocs per frame, dispose)", () => {
  assert.equal(MAX_PIXEL_RATIO, 1.5);
  assert.match(src, /setPixelRatio\(Math\.min\(window\.devicePixelRatio \|\| 1, MAX_PIXEL_RATIO\)\)/);
  assert.match(src, /new THREE\.InstancedMesh\(/);
  // 지오메트리는 모듈 레벨 빌더 + shared() 영역에서만 만든다
  const geoZone = src.slice(src.indexOf("export function createSquircleHeadGeometry"), src.indexOf("function disposeShared()"));
  const allGeo = [...src.matchAll(/new THREE\.\w+Geometry\(/g)].length;
  const sharedGeo = [...geoZone.matchAll(/new THREE\.\w+Geometry\(/g)].length;
  assert.equal(allGeo, sharedGeo, "every geometry is created in shared() or its builders");
  // 프레임 루프(render)와 그 안에서 부르는 함수에서 THREE 객체를 만들지 않는다
  const frameSrc = src.slice(src.indexOf("  function render(state"), src.indexOf("  function queueBossPose"));
  assert.ok(frameSrc.length > 1000);
  assert.ok(!/new THREE\./.test(frameSrc), "no new THREE.* inside the frame loop");
  for (const fn of ["function addCharacter", "function stepParticles", "function stepCoins"]) {
    const start = src.indexOf(fn);
    assert.ok(start > 0, fn);
    const body = src.slice(start, src.indexOf("function ", start + fn.length));
    assert.ok(!/new THREE\./.test(body), `${fn} must not allocate THREE objects`);
  }
  // 언마운트 해제
  const disposeFn = src.slice(src.indexOf("  function dispose()"), src.indexOf("  resize();\n  applyCamera();"));
  for (const call of ["staticBatch.dispose()", "dynBatch.dispose()", "disposeShared()", "gl.dispose()"]) assert.ok(disposeFn.includes(call), call);
  assert.match(src, /for \(const g of Object\.values\(SHARED\.geo\)\) g\.dispose\(\)/);
  // 얼굴·몸 무늬 재질·텍스처는 처음 쓸 때 만든다(12-11 성능 점검 4-7) → 해제는 이미 만든 것만 (Object.values 로 훑으면 그 순간 전부 만들어 버린다)
  assert.match(src, /for \(const m of madeValues\(SHARED\.mat\)\) m\.dispose\(\)/);
  assert.match(src, /for \(const t of madeValues\(SHARED\.tex\)\) t\.dispose\?\.\(\)/);
  assert.doesNotMatch(src, /Object\.values\(SHARED\.(mat|tex)\)/);
  assert.match(read("public/tycoon-v2.js"), /pagehide[\s\S]{0,80}renderer\.dispose/);
});

test("3D renderer: NDS Soft Low-Poly Plushie art direction (custom matte shader, 2D face CanvasTexture, no PBR/flatShading/pure black)", () => {
  assert.match(src, /export function createNdsMatteMaterial\(/);
  assert.match(src, /export function createSquircleHeadGeometry\(/);
  assert.match(src, /export function createPlushBodyGeometry\(/);
  assert.match(src, /export function createCuteFaceTexture\(/);
  assert.match(src, /new THREE\.ShaderMaterial\(/);
  assert.match(src, /new THREE\.CanvasTexture\(/);
  assert.match(src, /gl\.shadowMap\.enabled = false/);
  assert.ok(!/MeshStandardMaterial|MeshPhongMaterial/.test(src), "no plastic PBR MeshStandardMaterial/MeshPhongMaterial");
  assert.ok(!/flatShading:\s*true/.test(src), "no flatShading: true");
  for (const hex of ["#F7EFE5", "#E6CCB2", "#C89F7B", "#C8B6E2", "#F4C2D7", "#B8E0D2", "#FFF8F0"]) {
    assert.ok(Object.values(PALETTE).includes(hex), `palette has ${hex}`);
  }
  assert.ok(!/#000000\b|#000\b|0x000000/i.test(src), "no pure black");
});

test("3D renderer: Raycaster picking carries seat / zone / customer data and keeps the 2D click contract", () => {
  assert.match(src, /new THREE\.Raycaster\(\)/);
  assert.match(src, /raycaster\.intersectObjects\(pickList, false\)/);
  assert.match(src, /Object\.freeze\(\{ kind: "seat", seatId: s\.id \}\)/);
  assert.match(src, /\{ kind: "unlock-zone", zoneId: zone\.id \}/);
  assert.match(src, /\{ kind: "npc", data: c \}/);
  // tycoon-v2.js 가 처리하는 hit.kind 를 렌더러가 그대로 돌려준다
  const ui = read("public/tycoon-v2.js");
  for (const kind of ["pan-to", "fusebox", "checkout", "stairs", "floor2-collect", "floor2-upgrade", "seat-task", "unlock-zone", "npc"]) {
    assert.ok(ui.includes(`hit?.kind === "${kind}"`), `UI handles ${kind}`);
    assert.ok(src.includes(`kind: "${kind}"`), `renderer emits ${kind}`);
  }
  // 렌더러 API 는 2D 렌더러와 동일 (+ rotateBy · dispose)
  for (const api of ["resetSmartCamera", "getCameraInfo", "panBy", "rotateBy", "stepZoom", "zoomAt", "endZoomGesture", "centerOn", "spawnFloat", "spawnKioskCoin", "screenToWorld", "worldToScreen", "hitTest", "spawnFx", "preloadFx", "queueBossPose", "drawBossPortrait", "dispose", "getLayerStats"]) {
    assert.match(src, new RegExp(`\\n    ${api}[,:]`), api);
  }
});

test("3D renderer: floating text is HTML badges pinned to 3D positions, not canvas dot text", () => {
  assert.ok(!src.includes("fillText"), "no canvas text");
  assert.match(src, /overlay\.className = "tv3-overlay"/);
  const css = read("public/tycoon-v2.css");
  for (const cls of ["tv3-unlock", "tv3-bubble", "tv3-name", "tv3-float", "tv3-sign"]) assert.match(css, new RegExp(`\\.${cls}\\b`), cls);
  assert.match(css, /#tycoon-v2-canvas\s*\{[^}]*image-rendering:\s*auto/);
});

test("3D renderer: supports body patterns, enlarged facial expressions, and 2D chibi fallback", () => {
  // 몸 무늬는 몸통 표면 텍스처(UV 에 감김) — 몸 앞에 따로 떠 있는 패치 도형이 아니다
  assert.match(src, /export function drawBodyPattern\(ctx, w, h, pat/);
  // 무늬 텍스처는 처음 쓸 때 만든다 (12-11 성능 점검 4-7: 부팅 때 68장을 한 번에 그리지 않는다)
  for (let p = 0; p < 6; p++) assert.ok(src.includes(`body${p}: () => createBodyPatternTexture(${p})`), `pattern ${p} texture`);
  assert.match(src, /cTorso\.bodyMat = BODY_MATS\[pat\]/);
  assert.match(src, /const BODY_MATS = Object\.freeze\(Array\.from\(\{ length: BODY_PATTERN_COUNT \}, \(_, i\) => `body_p\$\{i\}`\)\);/);
  assert.match(src, /b\.add\("body", c\.bodyMat/);
  assert.ok(!src.includes("function bodyPatternParts("), "no floating pattern patches");
  // 손발: 평평한 바닥 발 · 벙어리장갑 손 + 박음선 텍스처 (그냥 구 X)
  assert.match(src, /b\.add\("foot", "paw"/);
  assert.match(src, /b\.add\("hand", "paw"/);
  assert.match(src, /function drawFallbackChibi2d\(/);
  assert.match(src, /webglcontextlost/);
  assert.match(src, /webglcontextrestored/);
  const look = lookForAvatar("30241032", "boss", false);
  assert.equal(look.species, "bunny");
  assert.equal(look.pattern, 0, "몸 무늬는 12-11에 뺐다: 예전 코드의 무늬 값(3)은 그리지 않는다");
  assert.equal(look.expression, 2);
});

test("3D renderer: species body silhouettes, curved/detailed tails, outfit details, and sitting paw pads", () => {
  for (const s of AVATAR_WARDROBE.skins) {
    assert.ok(SPECIES_BODY[s.species], `SPECIES_BODY covers ${s.species}`);
  }
  assert.ok(SPECIES_BODY.bear.sx > SPECIES_BODY.cat.sx, "bear body is rounder than slender cat");
  assert.equal(typeof drawCuteFace, "function");
  for (const token of ["tailCurve", "sole", "pawPad", "paw_pad", "function outfitDetailParts(", "function tailParts("]) {
    assert.ok(src.includes(token), `renderer contains ${token}`);
  }
  assert.equal(lookForAvatar("200200", "boss", false).outfitStyle, "hoodie");
});

test("3D renderer: outfit fabric atlas (16 garments, multiply on outfit colour, fur pattern kept) + plush detail layers", async () => {
  const fab = await import("../public/tycoon-fabric.mjs");
  const { AVATAR_WARDROBE } = await import("../public/tycoon-wardrobe.mjs");
  // 옷감 칸 = 옷장 id, 옷장 16벌 style 순서 그대로
  assert.deepEqual(fab.OUTFIT_FABRIC_STYLES, AVATAR_WARDROBE.outfits.map((o) => o.style));
  assert.equal(fab.outfitFabricIndex("staff"), -1);
  const fsrc = read("public/tycoon-fabric.mjs");
  assert.ok(!/#000000\b|#000\b|0x000000/i.test(fsrc), "no pure black in fabric");
  // 셰이더: 옷 껍질만 USE_FABRIC, 인스턴스마다 instFabric, 옷 색에 곱하기
  assert.match(src, /attribute float instFabric;/);
  assert.match(src, /color \*= mix\(vec3\(1\.0\), fab, 0\.9\);/);
  assert.match(src, /shell_p\$\{i\}`, \(\) => nds\(\{[^}]*faceMap: tex\[`shell\$\{i\}`\][^}]*fabricMap: tex\.fabric/);
  assert.match(src, /b\.fabric = outfitFabricIndex\(look\.outfitStyle\);/);
  // 바느질·천 결 레이어는 기존 텍스처에 얹기만 한다 (새 텍스처 슬롯은 옷감 아틀라스 하나)
  assert.match(src, /if \(base\) drawBodyDetailLayer\(ctx, w, h\);/);
  assert.match(src, /drawPawDetailLayer\(ctx, 128, 128\);/);
  assert.match(src, /drawFaceDetailLayer\(ctx, 256, 256\);/);
  // 부품 전용 지오메트리 사본은 Batch 가 해제
  assert.match(src, /p\.geo\?\.dispose\(\);\n    \}\n    this\.parts\.clear\(\);/);
});

test("조명: 시간대 색보정 표 + 구역 빛 웅덩이 (PC 찬 빛 · 매점 주황 · 간판 네온)", async () => {
  const R = await import("../public/tycoon-renderer.js");
  // 시간대 → 색보정 이름
  assert.equal(R.gradeName({ phase: "day", hour: 8 }), "morning");
  assert.equal(R.gradeName({ phase: "day", hour: 13 }), "day");
  assert.equal(R.gradeName({ phase: "dusk", hour: 17 }), "dusk");
  assert.equal(R.gradeName({ phase: "night", hour: 21 }), "night");
  assert.equal(R.gradeName({ phase: "night", hour: 2 }), "latenight");
  assert.equal(R.gradeName({ phase: "night", hour: 21, arenaShow: true }), "arena");
  assert.equal(R.gradeName({ phase: "night", hour: 21, blackout: true, arenaShow: true }), "blackout");
  // 순흑 금지: 띄우기는 0 이상, 곱은 0.88 이상. 낮은 중립, 심야는 낮보다 차갑고(파랑 띄움) 어둡다
  for (const [id, g] of Object.entries(R.GRADES)) {
    assert.ok(g.lift.every((v) => v >= 0) && g.gain.every((v) => v >= 0.88), id);
    assert.notEqual(g.bg.toLowerCase(), "#000000", id);
  }
  assert.deepEqual([R.GRADES.day.lift, R.GRADES.day.gain, R.GRADES.day.sat], [[0, 0, 0], [1, 1, 1], 1]);
  assert.ok(R.GRADES.latenight.lift[2] > R.GRADES.latenight.lift[0] && R.GRADES.latenight.gain[0] < 1);
  assert.ok(R.GRADES.dusk.lift[0] > R.GRADES.dusk.lift[2], "노을은 따뜻하게");
  assert.ok(R.GRADES.night.zone > R.GRADES.day.zone && R.GRADES.blackout.zone === 0, "구역 빛은 밤에 진하고 정전엔 없다");
  // 1층: PC 구역 = 모니터 찬 빛, 매점 = 주황, 간판 네온은 노을·밤에만
  const s = { unlockedZones: ["starter"], interior: {} };
  const day = R.zoneLightPools(s, { phase: "day" });
  assert.deepEqual(day.map((p) => p.hex), [R.ZONE_LIGHT_COLORS.monitor, R.ZONE_LIGHT_COLORS.kitchen]);
  const night = R.zoneLightPools(s, { phase: "night" });
  assert.equal(night.at(-1).hex, R.ZONE_LIGHT_COLORS.neon);
  // 축 13 프리미엄 조명은 PC 구역 빛 색에 섞인다 (미리보기도)
  const rgb = R.zoneLightPools(s, { phase: "night", lightPreview: { kind: "light", areaId: "starter", styleId: "rgb" } });
  assert.notEqual(rgb[0].hex, R.ZONE_LIGHT_COLORS.monitor);
  assert.ok(night.length <= R.ZONE_LIGHT_MAX);
  // 셰이더: 공유 uniform 한 벌 + 추가 렌더 패스 없음(후처리 합성기 금지)
  const src = readFileSync(new URL("../public/tycoon-renderer.js", import.meta.url), "utf8");
  assert.match(src, /uniform vec4 uZoneLight\[ZL_MAX\]/);
  assert.match(src, /\.\.\.NDS_SHARED_UNIFORMS/);
  assert.ok(!/EffectComposer|WebGLRenderTarget/.test(src), "색보정은 셰이더 안에서 (모바일 추가 패스 없음)");
});

test("3D renderer: character body parts go through CHARACTER_MODELS slots (Gemini redesign hooks)", async () => {
  const { CHARACTER_MODELS } = await import("../public/tycoon-character-models.mjs");
  assert.equal(typeof CHARACTER_MODELS, "object");
  for (const id of Object.keys(CHARACTER_MODELS)) assert.match(id, /^(char_(torso|feet|arm)|ear_\w+|tail_\w+|outfit_\w+|hat_\w+|hair_\d+|acc\d+_(face|body|hand))$/, `known slot ${id}`);
  // 부위 모델에 넘기는 정보 묶음은 모듈 칸(_cTorso 등)을 돌려쓴다 — 캐릭터·부위마다 새 객체를 만들지 않는다 (12-11 성능 점검 4-6)
  assert.match(src, /\(charModel\("char_torso"\) \|\| defaultTorso\)\(b, cTorso, CHAR_KIT\)/);
  assert.match(src, /\(charModel\("char_feet"\) \|\| defaultFeet\)\(b, cFeet, CHAR_KIT\)/);
  assert.match(src, /const \{ hx, hy, hz \} = \(charModel\("char_arm"\) \|\| defaultArm\)\(b, cArm, CHAR_KIT\)/);
  {
    const body = src.slice(src.indexOf("function addCharacter("), src.indexOf("function itemZone("));
    assert.doesNotMatch(body, /\(b, \{ look/, "addCharacter builds no per-part context object literal");
  }
  assert.match(src, /charModel\(`tail_\$\{look\.species\}`\)/);
  assert.match(src, /charModel\(`ear_\$\{look\.species\}`\)/);
  assert.match(src, /charModel\(`outfit_\$\{look\.outfitStyle\}`\)/);
  assert.match(src, /charModel\(`hat_\$\{hat\.kind\}`\)/);
  assert.match(src, /charModel\(`hair_\$\{hs\}`\)/);
  for (const ph of ["face", "body", "hand"]) assert.match(src, new RegExp(`charModel\\(\`acc\\$\\{accN\\}_${ph}\`\\)`), ph);
  // 작업대 덮어쓰기는 비어 있을 때 CHARACTER_MODELS 그대로
  assert.match(src, /const charModel = \(id\) => \(CHARACTER_MODEL_OVERRIDES\.size && CHARACTER_MODEL_OVERRIDES\.get\(id\)\) \|\| CHARACTER_MODELS\[id\];/);
});
