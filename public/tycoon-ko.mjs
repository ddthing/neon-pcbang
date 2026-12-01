// 한국어 받침 판별 및 조사 자동 결합 유틸 (순수 ESM)

const DIGIT_BATCHIM = new Set(["0", "1", "3", "6", "7", "8"]);
const LATIN_BATCHIM = new Set(["l", "m", "n", "r"]);

/** 끝의 공백·문장부호를 제거한 마지막 의미 글자를 반환한다. */
function lastSignificantChar(raw) {
  const s = String(raw ?? "").trim().replace(/[\s.!?~'"`·…,:;)\]}>]+$/u, "");
  if (!s) return "";
  return s[s.length - 1];
}

/**
 * 단어 끝 글자의 받침(종성) 여부를 판별한다.
 * @param {string} word
 * @returns {boolean}
 */
export function hasBatchim(word) {
  const ch = lastSignificantChar(word);
  if (!ch) return false;
  const code = ch.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) {
    return (code - 0xac00) % 28 !== 0;
  }
  if (DIGIT_BATCHIM.has(ch)) return true;
  if (ch >= "0" && ch <= "9") return false;
  return LATIN_BATCHIM.has(ch.toLowerCase());
}

/** 끝 글자가 ㄹ 받침인지 판별 (으로/로 예외 처리용) */
function hasRieulBatchim(word) {
  const ch = lastSignificantChar(word);
  if (!ch) return false;
  const code = ch.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) {
    return (code - 0xac00) % 28 === 8;
  }
  return ch === "1" || ch === "7" || ch === "8" || ch.toLowerCase() === "l" || ch.toLowerCase() === "r";
}

/**
 * 받침에 맞는 한국어 조사를 선택해 반환한다.
 * @param {string} word
 * @param {"은/는"|"이/가"|"을/를"|"와/과"|"으로/로"} pair
 */
export function pickJosa(word, pair) {
  const [withB, withoutB] = String(pair).split("/");
  if (pair === "으로/로") {
    return hasBatchim(word) && !hasRieulBatchim(word) ? withB : withoutB;
  }
  if (pair === "와/과") {
    return hasBatchim(word) ? "과" : "와";
  }
  return hasBatchim(word) ? withB : withoutB;
}

/**
 * 단어와 받침에 맞는 한국어 조사를 결합해 반환한다.
 * 예: josa("메뉴", "은/는") -> "메뉴는", josa("모찌", "와/과") -> "모찌와", josa("지훈", "와/과") -> "지훈과"
 * @param {string} word
 * @param {"은/는"|"이/가"|"을/를"|"와/과"|"으로/로"} pair
 */
export function josa(word, pair) {
  const text = String(word ?? "");
  return `${text}${pickJosa(text, pair)}`;
}
