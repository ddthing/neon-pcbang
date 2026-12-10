// Round 2 수정 검증: C-5 패치노트 부팅 표시, C-4 고정집기 안내, 사장님 프로필 분리 + 전용 드레스룸, 가구 3D 미리보기 + 즉시 고스트, 카드형 방명록 스냅샷 + 캐시 + 랭킹 아바타
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCleanState, furniturePlacementIssue, findPlacedFurnitureAt, TILE } from "../public/tycoon-engine.mjs";
import { serializeSave, SAVE_SOFT_LIMIT } from "../public/tycoon-save.mjs";
import { TITLES, ensureMeta } from "../public/tycoon-achievements.mjs";
import { RANKING_SQL } from "../lib/cafe-tycoon.mjs";
import { createFurniturePreview, renderFurnitureDataUrl } from "../public/tycoon-renderer.js";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");

test("Round 2 C-5 & C-4: boot patch notes auto-open and decorate fixed-prop warning vs starter movable items", () => {
  const version = JSON.parse(read("public/version.json"));
  assert.ok(Array.isArray(version.notes) && version.notes.length >= 2);
  const round2 = version.notes.find((n) => n.version === "round2");
  assert.ok(round2 && round2.items.some((s) => s.includes("드레스룸") || s.includes("프로필")));

  const ui = read("public/tycoon-v2.js");
  assert.match(ui, /let pendingPatchNotes = false;/);
  assert.match(ui, /!needsOnboarding && data\.version && seen !== data\.version/);
  assert.match(ui, /openPatchNotesModal\(\{\s*force:\s*false\s*\}\)/);
  assert.match(ui, /lastFixedWarnAt/);
  assert.match(ui, /hit\?\.kind === "fixed_prop"/);
  assert.match(ui, /findPlacedFurnitureAt\(state,\s*wx,\s*wy,\s*0\.45\)/);

  const renderer = read("public/tycoon-renderer.js");
  assert.match(renderer, /const FIXED_PROP = Object\.freeze\(\{ kind: "fixed_prop" \}\)/);
  assert.match(renderer, /return furnitureOnly \? fixedFallback : null;/);

  const s = createCleanState();
  assert.equal(findPlacedFurnitureAt(s, 24.5 * TILE, 26.5 * TILE, 0.45)?.uid, "init-1");
  assert.equal(findPlacedFurnitureAt(s, 28.5 * TILE, 28.5 * TILE, 0.45)?.uid, "init-2");
});

test("Round 2 Section 2: owner profile HUD split, dedicated dressroom without bunny reset button, and title slot", () => {
  const html = read("app/cafe.html");
  assert.match(html, /id="tv2-profile-btn"/);
  assert.match(html, /id="tv2-profile-dot"/);
  assert.match(html, /data-tab="wardrobe"[\s\S]{0,120}<span>꾸미기<\/span>/);

  const ui = read("public/tycoon-v2.js");
  assert.match(ui, /function renderProfileTab\(title, body\)/);
  assert.match(ui, /function renderDressroomTab\(title, body\)/);
  assert.ok(!ui.includes("기본 토끼 사장님 사용 중"), "remove bunny reset toggle text");
  assert.ok(!ui.includes("기본 토끼 사장님으로 되돌리기"), "remove bunny reset toggle text");
  assert.match(ui, /tv2-achv-perk-banner/);
  assert.match(ui, /프로필 열기/);
  assert.match(ui, /드레스룸에서 착용/);
  assert.match(ui, /openSheet\("profile"\)/);

  const css = read("public/tycoon-v2.css");
  assert.match(css, /\.tv2-profile-dot/);
  assert.match(css, /\.tv2-sheet\.is-dressroom/);
  assert.match(css, /\.tv2-dr-stage/);
  assert.match(css, /\.tv2-dr-grid/);
});

test("Round 2 Section 3: 3D furniture previews, scale comparison modal, and immediate ghost placement tile", () => {
  assert.equal(typeof createFurniturePreview, "function");
  assert.equal(typeof renderFurnitureDataUrl, "function");
  assert.equal(renderFurnitureDataUrl("plant_pot"), "");

  const renderer = read("public/tycoon-renderer.js");
  assert.match(renderer, /export function createFurniturePreview\(canvas\)/);
  assert.match(renderer, /export function renderFurnitureDataUrl\(itemId/);
  assert.match(renderer, /withBoss/);

  const ui = read("public/tycoon-v2.js");
  assert.match(ui, /function findInitialFurnitureTile\(/);
  assert.match(ui, /tile:\s*itemId \? findInitialFurnitureTile\(itemId,\s*0\) : null/);
  assert.match(ui, /function openFurniturePreviewModal\(item\)/);
  assert.match(ui, /사장님 크기 비교/);
  assert.match(ui, /tv2-tray-thumb/);
  assert.match(ui, /tv2-furn-thumb/);

  // Engine placement check verifies starter map has free valid tiles near boss
  const s = createCleanState();
  const bx = Math.round(s.boss.x / TILE);
  const by = Math.round(s.boss.y / TILE);
  let validFound = false;
  for (let dy = -6; dy <= 6 && !validFound; dy++) {
    for (let dx = -6; dx <= 6 && !validFound; dx++) {
      if (!furniturePlacementIssue(s, "plant_pot", bx + dx, by + dy, { rot: 0 })) validFound = true;
    }
  }
  assert.ok(validFound, "valid tile exists near boss for immediate ghost preview");
});

test("Round 2 Section 4: card-style guestbook snapshots, avatar cache, ranking columns, and save size headroom", async () => {
  const ui = read("public/tycoon-v2.js");
  assert.match(ui, /function getCachedChibiDataUrl\(/);
  assert.match(ui, /CHIBI_URL_CACHE/);
  // 놀러가기·방명록 화면과 가상 이웃 가게는 없앴다 (12-10). 옛 저장에 남은 방문 기록은 저장할 때 버린다
  assert.doesNotMatch(ui, /NEIGHBOR_SHOPS|이 모습으로 방명록에 남아요|visitedShops/);
  assert.doesNotMatch(read("public/tycoon-v2.css"), /tv2-gb-|tv2-visit|is-visit\b/);
  const s = createCleanState();
  s.meta.visitedShops = { "nb-star": { stars: 5, note: "조명 좋고 쾌적해요!", bought: true } };
  ensureMeta(s); // 불러올 때 지운다
  const serialized = serializeSave(s);
  assert.doesNotMatch(serialized, /visitedShops|nb-star/);
  assert.ok(serialized.length < SAVE_SOFT_LIMIT);

  let DatabaseSync;
  try { ({ DatabaseSync } = await import("node:sqlite")); } catch { return; }
  const db = new DatabaseSync(":memory:");
  db.exec(`CREATE TABLE cafe_tycoon_saves (member_id TEXT PRIMARY KEY, shop_name TEXT, owner_name TEXT, avatar TEXT,
    level INTEGER, gold INTEGER, hearts INTEGER, day INTEGER, season TEXT, reputation REAL, total_earned INTEGER,
    state_json TEXT, updated_at INTEGER, save_version INTEGER NOT NULL DEFAULT 3, equipped_title TEXT NOT NULL DEFAULT '')`);
  const ins = db.prepare("INSERT INTO cafe_tycoon_saves VALUES (?, ?, ?, ?, 4, 500, 10, 5, 'spring', 4.8, ?, ?, 10, ?, ?)");
  ins.run("u1", "별빛 PC방", "루나", "10043101", 4200, '{"version":3,"avatar":"10043101","equippedTitle":"골목 단골손님"}', 3, "골목 단골손님");
  ins.run("u2", "깨진 JSON", "에러", "000000", 99999, "{bad", 0, "");
  const rows = db.prepare(RANKING_SQL).all();
  assert.equal(rows.length, 1);
  assert.equal(rows[0].avatar, "10043101");
  assert.equal(rows[0].equipped_title, "골목 단골손님");
});
