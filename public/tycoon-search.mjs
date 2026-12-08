/**
 * 아이템 검색 (12-08 사용자 확정 「아이템 늘어나기 전에 검색 기능」 — 배치 탭·꾸미기 공용, 읽기 전용 순수 함수)
 *
 * - 부분 일치(LIKE): 이름 어디든 들어 있으면 걸린다. 띄어쓰기·대소문자는 무시
 * - 초성: 「ㅅㅍ」 → 소파. 글자마다 따로 봐서 「소ㅍ」처럼 섞어 써도 된다
 * - 태그(초성 없이 글자 그대로): 이름이 기억 안 날 때 「의자」·「조명」·「데코」 같은 용도·분류 낱말로도 찾는다 (이름보다 뒤에 놓인다)
 *
 * 즐겨찾기 핀은 기기 설정(localStorage)이라 저장 데이터·엔진은 건드리지 않는다.
 */

const CHO = ["ㄱ", "ㄲ", "ㄴ", "ㄷ", "ㄸ", "ㄹ", "ㅁ", "ㅂ", "ㅃ", "ㅅ", "ㅆ", "ㅇ", "ㅈ", "ㅉ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"];
const HANGUL_START = 0xac00;
const HANGUL_END = 0xd7a3;

/** 한글 음절의 초성 (음절이 아니면 그대로) */
export function choseongOf(ch) {
  const code = ch.charCodeAt(0);
  if (code < HANGUL_START || code > HANGUL_END) return ch;
  return CHO[Math.floor((code - HANGUL_START) / 588)];
}

/** 문자열 전체를 초성으로 */
export function choseong(s) {
  let out = "";
  for (const ch of String(s ?? "")) out += choseongOf(ch);
  return out;
}

/** 검색 비교용: 소문자 + 공백·가운뎃점·괄호 같은 구분 기호 제거 */
export function normalizeQuery(s) {
  return String(s ?? "").toLowerCase().replace(/[\s·・,.\-_'"「」()[\]]+/g, "");
}

const isLoneConsonant = (ch) => CHO.includes(ch);

/** 한 글자 비교: 검색어가 자음 하나면 초성끼리, 아니면 글자 그대로 */
function charHit(q, t, cho) {
  return q === t || (cho && isLoneConsonant(q) && choseongOf(t) === q);
}

/**
 * text 안에 query 가 (초성 섞어서) 연속으로 들어 있는가. 맞으면 시작 위치, 없으면 −1.
 * 초성 비교는 이름에만 쓴다 (긴 설명 글에 초성을 대면 아무 데나 걸린다)
 */
export function findIn(query, text, { cho = true } = {}) {
  const q = [...normalizeQuery(query)];
  const t = [...normalizeQuery(text)];
  if (!q.length) return 0;
  outer: for (let i = 0; i + q.length <= t.length; i++) {
    for (let j = 0; j < q.length; j++) if (!charHit(q[j], t[i + j], cho)) continue outer;
    return i;
  }
  return -1;
}

/**
 * 점수: 0 = 안 걸림. 이름 맨 앞 일치 4 · 이름 중간 일치 3 · 태그 맨 앞 2 · 태그 중간 1.
 * 같은 점수면 부르는 쪽이 원래 순서를 지킨다.
 */
export function searchScore(query, name, tags = []) {
  if (!normalizeQuery(query)) return 1;
  const at = findIn(query, name);
  if (at === 0) return 4;
  if (at > 0) return 3;
  let best = 0;
  for (const tag of tags) {
    if (!tag) continue;
    const ti = findIn(query, tag, { cho: false });
    if (ti === 0) return 2;
    if (ti > 0) best = 1;
  }
  return best;
}

/** 목록 거르기 + 정렬: 핀 먼저, 그다음 점수 높은 순, 같으면 원래 순서 */
export function searchItems(items, query, { nameOf = (x) => x.name, tagsOf = () => [], isPinned = () => false } = {}) {
  const rows = [];
  items.forEach((item, i) => {
    const score = searchScore(query, nameOf(item), tagsOf(item));
    if (score > 0) rows.push({ item, score, pin: isPinned(item) ? 1 : 0, i });
  });
  rows.sort((a, b) => b.pin - a.pin || b.score - a.score || a.i - b.i);
  return rows.map((r) => r.item);
}

// ── 즐겨찾기 핀 (기기 설정) ─────────────────────────────────

export const PIN_KEY = "tv2.itemPins";
export const PIN_MAX = 24;

/** 저장된 핀 읽기: { furn: [], dress: [] } */
export function loadPins(storage) {
  try {
    const raw = JSON.parse(storage?.getItem(PIN_KEY) || "{}");
    const list = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, PIN_MAX) : []);
    return { furn: list(raw.furn), dress: list(raw.dress) };
  } catch {
    return { furn: [], dress: [] };
  }
}

/** 핀 켜고 끄기 (최근에 꽂은 게 앞). 돌려주는 값 = 이제 꽂혀 있는가 */
export function togglePin(pins, kind, id) {
  const list = pins[kind] || (pins[kind] = []);
  const at = list.indexOf(id);
  if (at >= 0) { list.splice(at, 1); return false; }
  list.unshift(id);
  if (list.length > PIN_MAX) list.length = PIN_MAX;
  return true;
}

export function savePins(storage, pins) {
  try { storage?.setItem(PIN_KEY, JSON.stringify(pins)); } catch { /* 저장 불가 기기 */ }
}
