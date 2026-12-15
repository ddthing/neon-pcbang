import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import {
  ICONS, ICON_PALETTE, LARGE_ICONS, iconSize, iconSVG, iconScale, hasIcon, iconFacets,
} from "../public/ui-icons.mjs";
import * as shimIcons from "../public/pixel-icons.mjs";
import { AVATAR_WARDROBE, normalizeAvatarCode, encodeAvatarCode } from "../public/tycoon-wardrobe.mjs";
import { PALETTE } from "../public/tycoon-renderer.js";
import {
  SEASONS, RECIPES, ZONES, createCleanState, resolveSeatAction, stepSimulation, spawnCustomerAt, getSeatDef, completeDay,
} from "../public/tycoon-engine.mjs";
import { chooseEvent, triggerCrisisEvent } from "../public/tycoon-events.mjs";
import { evaluateAchievements, ensureMeta, TITLES } from "../public/tycoon-achievements.mjs";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");

// ── 아이콘 정의 (로우폴리 파스텔 벡터 세트) ──────────────────────
test("low-poly UI icons: full icon set renders valid facets with soft plum ink and no pure black", () => {
  assert.ok(Object.keys(ICONS).length >= 50);
  assert.ok(LARGE_ICONS.size >= 7);
  for (const id of Object.keys(ICONS)) {
    const facets = iconFacets(id);
    assert.ok(facets.length > 0, `${id} has facets`);
    assert.equal(iconSize(id), LARGE_ICONS.has(id) ? 18 : 14);
    assert.equal(shimIcons.hasIcon(id), true, `pixel-icons.mjs shim exposes ${id}`);
  }
  for (const hex of Object.values(ICON_PALETTE)) {
    assert.ok(!/^#000(?:000)?$/i.test(hex), `no pure black in ICON_PALETTE (${hex})`);
  }
});

test("low-poly UI icons: scales clamp cleanly and produce crisp 24×24 SVG markup", () => {
  assert.equal(iconScale(1.5), 1.5);
  assert.equal(iconScale(0.2), 0.5);
  assert.equal(iconScale(9), 4);
  assert.match(iconSVG("gold", 2), /width="28" height="28" viewBox="-1 -1 26 26"/);
  assert.match(iconSVG("build", 2), /width="36" height="36" viewBox="-1 -1 26 26"/);
  assert.ok(!iconSVG("gold", 2).includes("crispEdges"), "low-poly icons are smooth vector SVGs");
});

test("every icon key referenced by data, markup and code exists", () => {
  const keys = new Set();
  for (const s of SEASONS) keys.add(s.icon);
  for (const r of RECIPES) {
    keys.add(r.cookIcon);
    for (const [ico] of r.cookSteps || []) keys.add(ico);
  }
  const sources = ["public/tycoon-v2.js", "public/tycoon-renderer.js", "public/tycoon-engine.mjs", "public/tycoon-achievements.mjs", "app/cafe.html"].map(read).join("\n");
  const patterns = [
    /data-icon="([a-z_0-9]+)"/g,
    /iconEl\(\s*"([a-z_0-9]+)"/g,
    /iconSVG\(\s*"([a-z_0-9]+)"/g,
    /\bico\(\s*"([a-z_0-9]+)"/g,
    /setIconLabel\([^,]+,\s*"([a-z_0-9]+)"/g,
    /spawnToast\([^,]+,\s*"([a-z_0-9]+)"\)/g,
    /\bicon:\s*"([a-z_0-9]+)"/g,
  ];
  for (const re of patterns) for (const m of sources.matchAll(re)) keys.add(m[1]);
  for (const k of ["wrench", "crown", "bowl", "broom", "arrow_l", "arrow_r", "sparkle", "check", "poof", "achv"]) keys.add(k);
  const unknown = [...keys].filter((k) => !hasIcon(k));
  assert.deepEqual(unknown, []);
});

// ── 이모지 금지 (회귀 방지) ──────────────────────────────
test("no system emoji in the tycoon UI, engine, renderer, styles or the tycoon markup", () => {
  const pictographic = /\p{Extended_Pictographic}/u;
  const files = [
    "public/tycoon-v2.js", "public/tycoon-engine.mjs", "public/tycoon-renderer.js", "public/tycoon-v2.css",
    "public/tycoon-balance.mjs", "public/tycoon-economy.mjs", "public/tycoon-achievements.mjs", "public/tycoon-quests.mjs",
    "public/tycoon-save.mjs", "public/tycoon-save-sig.mjs", "public/tycoon-noise.mjs", "public/tycoon-pricing.mjs", "public/tycoon-staffmgmt.mjs", "public/tycoon-menu.mjs", "public/tycoon-weekly.mjs",
    "public/tycoon-snackbar.mjs", "public/tycoon-branches.mjs", "public/tycoon-events.mjs", "public/tycoon-occasions.mjs", "public/tycoon-collection.mjs", "public/tycoon-collection-data.mjs", "public/tycoon-chatter.mjs", "public/tycoon-search.mjs", "public/tycoon-furniture-models.mjs", "public/tycoon-character-models.mjs", "public/tycoon-scenarios.mjs", "public/tycoon-stories.mjs", "public/tycoon-newyear.mjs", "public/tycoon-kdays.mjs", "public/tycoon-coop.mjs", "public/tycoon-xmas.mjs", "public/tycoon-lab.mjs", "public/tycoon-tax.mjs", "public/tycoon-unlocks.mjs", "public/tycoon-awards.mjs", "public/tycoon-ko.mjs", "public/tycoon-pathfind.mjs", "public/tycoon-floors.mjs", "public/tycoon-rank-floor.mjs", "public/tycoon-esports.mjs", "public/tycoon-names.mjs", "public/tycoon-audio.mjs", "public/tycoon-synth.mjs", "public/tycoon-interior.mjs", "public/tycoon-minigame-art.mjs", "public/tycoon-pcdesk.mjs", "public/tycoon-holiday.mjs", "public/tycoon-sorry-gift.mjs", "public/tycoon-holiday-art.mjs", "public/tycoon-staging-seed.mjs",
    "public/tycoon-wardrobe.mjs", "public/ui-icons.mjs", "public/pixel-icons.mjs", "public/tycoon-market.mjs", "public/tycoon-rival.mjs", "public/tycoon-rival-art.mjs", "public/tycoon-ads.mjs", "public/tycoon-promo.mjs",
    "public/tycoon-guide.mjs", "public/tycoon-recommend.mjs", "public/tycoon-unlock-guide.mjs", "public/tycoon-cloud.mjs", "public/tycoon-rank-art.mjs", "public/tycoon-cosmetic-parts.mjs", "public/tycoon-fabric.mjs", "public/tycoon-cosmetic-shop.mjs", "public/tycoon-shop-rename.mjs", "public/tycoon-scaling.mjs", "public/tycoon-feedback.mjs",
  ];
  for (const f of files) {
    const lines = read(f).split("\n");
    const bad = lines.map((l, i) => [i + 1, l]).filter(([, l]) => pictographic.test(l));
    assert.deepEqual(bad.map(([n, l]) => `${f}:${n}: ${l.trim().slice(0, 60)}`), []);
  }
  const html = read("app/cafe.html").split("\n");
  const start = html.findIndex((l) => l.includes('id="tycoon-v2-root"'));
  const end = html.findIndex((l, i) => i > start && /^  <\/div>\s*$/.test(l));
  assert.ok(start > 0 && end > start);
  const bad = html.slice(start, end + 1).map((l, i) => [start + i + 1, l]).filter(([, l]) => pictographic.test(l));
  assert.deepEqual(bad.map(([n, l]) => `cafe.html:${n}: ${l.trim().slice(0, 60)}`), []);
});

test("STYLE_GUIDE.md §6 modern minimal floating HUD + MabinogiClassic accent & Noto Sans KR body typography", () => {
  const css = read("public/tycoon-v2.css");
  const entryCss = read("public/invite-entry.css");
  assert.match(css, /--bg-canvas:\s*#f5f3ef/);
  assert.match(css, /--ink-primary:\s*#23211f/);
  assert.match(css, /--ink-muted:\s*#57534e/);
  assert.match(css, /--font-body:[^;]*Noto Sans KR/);
  assert.match(css, /--font-accent:[^;]*MabinogiClassic/);
  assert.match(css, /font-family:\s*"MabinogiClassic"[\s\S]*font-display:\s*swap/);
  assert.match(entryCss, /font-family:\s*"MabinogiClassic"[\s\S]*font-display:\s*swap/);
  assert.match(css, /backdrop-filter:\s*blur\(18px\)/);
  assert.ok(!css.includes("TtukttakGamja") && !entryCss.includes("TtukttakGamja"), "TtukttakGamja must not be used");
  assert.ok(!css.includes("Galmuri"), "legacy pixel font Galmuri must not be used");
  assert.match(css, /\.tv3-badge\s*\{[\s\S]*?font-family:\s*var\(--tv2-font-body\)/);
  assert.match(css, /\.tv3-float\s*\{[\s\S]*?font-family:\s*var\(--tv2-font-display\)/);
  assert.match(read("README.md"), /Noto Sans KR.*SIL OFL 1\.1/);
  assert.match(read("public/tycoon-v2.js"), /Noto Sans KR.*SIL OFL 1\.1/);
  assert.match(read("public/tycoon-v2.js"), /MabinogiClassic/);
  assert.ok(!read("app/cafe.html").includes("길모퉁이PC방"), "unified spacing: 길모퉁이 PC방 in cafe.html");
  assert.ok(!read("lib/invite-gate.ts").includes("길모퉁이PC방"), "unified spacing: 길모퉁이 PC방 in invite-gate.ts");
});

test("ink tokens stay non-black across 3D palette, UI icons, and STYLE_GUIDE.md §6 HUD", () => {
  assert.equal(PALETTE.ink, "#4A3A48");
  assert.equal(ICON_PALETTE.ink, "#4A3A48");
  assert.match(read("public/tycoon-v2.css"), /--ink-primary:\s*#23211f/);
});

test("legacy pixel avatar module removed and portraits use 3D createChibiPreview", () => {
  assert.equal(existsSync(new URL("public/avatar-sprites.js", root)), false);
  assert.equal(existsSync(new URL("public/tycoon-wardrobe.mjs", root)), true);
  const ui = read("public/tycoon-v2.js");
  assert.match(ui, /createChibiPreview/);
  assert.match(ui, /lookForStaff/);
});

// ── 맵 피드백 분리 ──────────────────────────────────────
test("staff work and guest checkouts are flagged auto (HUD ticker); the player's own actions are not", () => {
  const s = createCleanState();
  s.seatStates["st-0"] = { occupantId: "x", need: "order", recipeId: "cup_ramen", dirty: false };
  s.events = [];
  resolveSeatAction(s, "st-0", { byStaff: true, now: 1 });
  assert.equal(s.events.find((e) => /G/.test(e.text || "")).auto, true);

  s.seatStates["st-1"] = { occupantId: "y", need: "order", recipeId: "cup_ramen", dirty: false };
  s.events = [];
  resolveSeatAction(s, "st-1", { byStaff: false, cookQuality: "perfect", now: 2 });
  const manual = s.events.find((e) => /G/.test(e.text || ""));
  assert.equal(manual.auto, undefined);
  assert.equal(manual.icon, "sparkle");

  const t = createCleanState();
  t.upgrades.autoKiosk = true;
  t.seatStates["st-2"] = { occupantId: null, need: null, dirty: false };
  const c = spawnCustomerAt(t, getSeatDef("st-2"));
  c.state = "sitting"; c.elapsed = c.stayDuration; c.needChecked = true; t.spawnCooldown = 99;
  t.events = [];
  stepSimulation(t, 0.05, 1);
  assert.ok(t.events.some((e) => e.auto && /\+\d+G/.test(e.text)));
});

test("P0 WebGL crash isolation, pregame HUD guard, and P1 5-part onboarding customizer wiring", () => {
  const html = read("app/cafe.html");
  const ui = read("public/tycoon-v2.js");
  assert.match(html, /id="tycoon-v2-root" class="is-pregame"/);
  assert.match(html, /id="tv2-webgl-fallback"/);
  assert.match(html, /id="tv2-ob-signboard"/);
  assert.match(html, /id="tv2-ob-nametag"/);
  assert.match(html, /id="tv2-ob-parts"/);
  assert.match(html, /id="tv2-ob-rand"/);
  assert.match(ui, /function createFallbackRenderer\(/);
  assert.match(ui, /force_webgl_fail=1/);
  assert.match(ui, /setPregame\(needsOnboarding\)/);
  // 몸 무늬는 「없음」을 포함해 화살표로만 고른다 (ON/OFF 토글 제거) · 옵션 칸은 이름 글자 대신 견본 + n/N
  assert.ok(!ui.includes("tv2-ob-pattern-toggle"), "no separate pattern ON/OFF toggle");
  assert.doesNotMatch(ui, /makeRow\("pattern"/, "몸 무늬 줄은 12-11에 뺐다");
  assert.match(ui, /makeRow\("expression", "얼굴"/);
  assert.match(ui, /function optionVisual\(titleText, labelText, index, total, visual/);
  assert.match(ui, /visual\?\.kind === "expression"/);
  assert.match(ui, /visual\?\.kind === "icon"/);
  for (const k of ["none_slot", "acc_glasses", "acc_bow", "hat_headset", "hat_santa"]) {
    assert.equal(hasIcon(k), true, `swatch icon ${k} exists`);
  }
  assert.match(ui, /Digit1: "build"/);
  assert.match(ui, /e\.code === "KeyB"/);
});

test("wardrobe supports 6-hex legacy compatibility and 8-hex pattern + expression codes", () => {
  assert.equal(AVATAR_WARDROBE.patterns.length, 6);
  assert.equal(AVATAR_WARDROBE.expressions.length, 16); // 12-11 얼굴 9종 추가
  assert.equal(encodeAvatarCode(normalizeAvatarCode("302410")), "302410");
  assert.equal(encodeAvatarCode(normalizeAvatarCode("30241024")), "30241024");
  assert.equal(encodeAvatarCode(normalizeAvatarCode("30241026")), "30241026");
  const s = createCleanState({ avatar: "30241024", dayPhase: "prep" });
  assert.equal(s.avatar, "30241024");
  assert.equal(s.bossSkin, "custom");
});

test("situational achievements C-06, C-09, C-10, C-11, C-12 trigger under expected gameplay conditions", () => {
  // C-09: 라면 마스터 (피크타임 13:00, 30초 내 라면 5건)
  const rState = createCleanState();
  rState.minutes = 13 * 60;
  for (let i = 0; i < 5; i++) {
    const sid = `st-${i}`;
    rState.seatStates[sid] = { occupantId: `c${i}`, need: "order", recipeId: "cup_ramen", dirty: false };
    resolveSeatAction(rState, sid, { byStaff: false, now: 1000 + i * 2000 });
  }
  assert.equal(Boolean(rState.meta.achv.done["C-09"]), true);

  // C-10: 단호한 사장님 (진상 손님 강제종료·퇴장 처리)
  const eState = createCleanState();
  const seat = getSeatDef("st-0");
  const guest = spawnCustomerAt(eState, seat);
  guest.state = "sitting";
  triggerCrisisEvent(eState, "rude", { at: eState.minutes });
  eState.event.zoneId = "starter";
  const evictRes = chooseEvent(eState, "evict");
  assert.equal(evictRes.result, "evicted");
  assert.equal(guest.state, "leaving");
  assert.equal(eState.seatStates["st-0"].occupantId, null);
  assert.equal(Boolean(eState.meta.achv.done["C-10"]), true);

  // C-06 + C-11: 잔고 10G 이하 위기 후 흑자 전환 + 전 좌석 Lv.3 무고장·무컴플레인
  const dState = createCleanState();
  dState.gold = 5;
  stepSimulation(dState, 0.05, 10);
  assert.equal(dState.ledger.minGold, 5);
  dState.gold = 1000;
  dState.ledger.inc.pc = 1200;
  dState.unlockedZones = ZONES.map((z) => z.id);
  for (const z of ZONES) dState.zonePcTier[z.id] = 3;
  completeDay(dState, { nextPhase: "prep" });
  assert.equal(Boolean(dState.meta.achv.done["C-06"]), true);
  assert.equal(Boolean(dState.meta.achv.done["C-11"]), true);

  // C-12 골목 단골손님은 놀러가기와 함께 없앴다 (12-10)
  evaluateAchievements(dState);
  assert.equal(dState.meta.achv.done["C-12"], undefined);
  // 칭호도 없다: 예전에 받은 저장에서도 빠지고, 달고 있었으면 기본 칭호로 돌아간다
  assert.ok(!TITLES.some((t) => t.id === "골목 단골손님"));
  dState.meta.unlocks.titles.push("골목 단골손님");
  dState.equippedTitle = "골목 단골손님";
  ensureMeta(dState);
  assert.ok(!dState.meta.unlocks.titles.includes("골목 단골손님"));
  assert.equal(dState.equippedTitle, "초보 사장님");
});
