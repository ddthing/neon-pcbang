// 축 14-5 도감 완성 보상 — 단골 / 메뉴 / 칭호 도감의 완성률과 단계 보상.
// 모두 state.meta·friendships(폐업 뒤에도 남는 기록)만 읽으므로 가게를 새로 열어도 도감은 이어진다.
// 엔진·업적과 서로 import 하지만 최상위에서는 상대 모듈 값을 쓰지 않는다 (함수 안에서만).
import { RECIPES, TOWN_CHARACTERS } from "./tycoon-engine.mjs";
import { TITLES, regularIds, titleCondition } from "./tycoon-achievements.mjs";
import { menuMastery, limitedLabel, realRerunSeason } from "./tycoon-menu.mjs";
import { DEX_BOOKS, DEX_STAGES, DEX_TITLES, DEX_TITLE_EXCLUDE } from "./tycoon-collection-data.mjs";
import { pickJosa } from "./tycoon-ko.mjs";

export { DEX_BOOKS, DEX_STAGES, DEX_TITLES, DEX_TITLE_EXCLUDE, DEX_FURNITURE } from "./tycoon-collection-data.mjs";

const DEX_TITLE_IDS = new Set(DEX_TITLES.map((t) => t.id));

/** 칭호 도감에 세는 칭호 (도감 보상 칭호·다시 얻을 수 없는 칭호 제외) */
export function dexTitlePool() {
  return TITLES.filter((t) => !DEX_TITLE_IDS.has(t.id) && !DEX_TITLE_EXCLUDE.includes(t.id));
}

/** 메뉴 한 칸이 언제 다시 열리는지 (못 채운 칸 안내용) */
function menuHint(def) {
  if (def.hidden) return "숨은 레시피 · 조합실에서 찾기";
  if (!def.limited) return "";
  const rerun = realRerunSeason(def);
  return rerun ? `${limitedLabel(def)} · 아직 못 팔았으면 ${rerun}에도 다시 나와요` : `${limitedLabel(def)} · 그 시기가 오면 다시 나와요`;
}

/** 도감 한 권의 항목: [{ id, name, got, hint, secret }] — secret 은 얻기 전에 이름을 가린다 */
export function dexEntries(state, bookId) {
  if (bookId === "regular") {
    const have = regularIds(state);
    return TOWN_CHARACTERS.map((c) => ({ id: c.id, name: c.name, got: have.has(c.id), hint: c.role || "" }));
  }
  if (bookId === "menu") {
    // 12-15: 공동 목표 메뉴(크리스마스 케이크)는 복각하지 않아 놓치면 못 채우니 도감에서 뺀다 (칭호 「산타의 일손」처럼)
    return RECIPES.filter((r) => r.limited?.real !== "coop").map((r) => ({ id: r.id, name: r.name.replace(/\s*\(숨은 레시피\)$/, ""), got: menuMastery(state, r.id).qty > 0, hint: menuHint(r), secret: Boolean(r.hidden) }));
  }
  if (bookId === "title") {
    const owned = new Set(state?.meta?.unlocks?.titles || []);
    return dexTitlePool().map((t) => ({ id: t.id, name: t.name, got: owned.has(t.id), hint: titleCondition(t.id, { owned: owned.has(t.id) }), secret: Boolean(t.hidden) }));
  }
  return [];
}

/** 도감 한 권의 진행: { id, name, got, total, pct, next } — next = 다음 단계 { pct, need, title } 또는 null */
export function dexProgress(state, bookId) {
  const book = DEX_BOOKS.find((b) => b.id === bookId);
  const list = dexEntries(state, bookId);
  const total = list.length;
  const got = list.filter((e) => e.got).length;
  const pct = total ? Math.floor((got / total) * 100) : 0;
  const nextStage = DEX_STAGES.find((p) => got < stageNeed(total, p));
  const next = nextStage == null ? null : { pct: nextStage, need: stageNeed(total, nextStage) - got, title: book.titles[nextStage].id };
  return { id: book.id, name: book.name, unit: book.unit, icon: book.icon, got, total, pct, next };
}

/** 단계 p% 에 필요한 칸 수 (올림: 14명의 50% = 7명) */
export function stageNeed(total, p) {
  return Math.ceil((total * p) / 100);
}

export function dexSummary(state) {
  return DEX_BOOKS.map((b) => dexProgress(state, b.id));
}

function dexStore(state) {
  const m = state.meta ??= {};
  if (!m.dex || typeof m.dex !== "object" || Array.isArray(m.dex)) m.dex = {};
  for (const b of DEX_BOOKS) if (!Array.isArray(m.dex[b.id])) m.dex[b.id] = [];
  return m.dex;
}

/**
 * 단계 보상 지급. 받은 단계는 meta.dex[book] 에 남아서 다시 주지 않는다 (나중에 분모가 늘어도 받은 보상은 그대로).
 * 새로 받은 보상 목록을 돌려주고 events 에 토스트를 쌓는다.
 */
export function evaluateCollections(state, { quiet = false } = {}) {
  if (!state?.meta?.unlocks) return [];
  const store = dexStore(state);
  const u = state.meta.unlocks;
  if (!Array.isArray(u.titles)) u.titles = [];
  if (!Array.isArray(u.furniture)) u.furniture = [];
  const granted = [];
  for (const book of DEX_BOOKS) {
    const pr = dexProgress(state, book.id);
    for (const p of DEX_STAGES) {
      if (store[book.id].includes(p) || pr.got < stageNeed(pr.total, p) || !pr.total) continue;
      store[book.id].push(p);
      const title = book.titles[p].id;
      if (!u.titles.includes(title)) u.titles.push(title);
      const frame = p === 100 ? book.frame : null;
      if (frame && !u.furniture.includes(frame.id)) u.furniture.push(frame.id);
      granted.push({ book: book.id, pct: p, title, frame: frame?.id || null });
      if (!quiet) {
        (state.events ??= []).push({
          id: `ev-dex-${book.id}-${p}`, kind: "achv", icon: "achv", x: 400, y: 150, sound: "level",
          text: p === 100 ? `${book.name} 완성! 칭호 '${title}'${pickJosa(title, "와/과")} ${frame.name}을 받았어요` : `${book.name} ${p}% 달성! 칭호 '${title}'${pickJosa(title, "을/를")} 받았어요`,
        });
      }
    }
  }
  return granted;
}
