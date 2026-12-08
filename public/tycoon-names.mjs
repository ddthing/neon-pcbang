// 플레이어가 직접 짓는 이름(e스포츠 팀·선수) 검사 — 클라이언트와 서버(lib/cafe-esports-battle.mjs)가 같이 쓴다.
// 다른 가게 화면(유저 배틀 목록·순위)에도 보이므로 서버도 같은 규칙으로 다시 거른다.

export const NAME_MAX = 12;

// 채팅 금칙어(lib/cafe-chat.mjs)와 같은 목록 + 이름에서 자주 쓰는 변형
const PROFANITY = [
  "시발", "씨발", "씨팔", "씹새끼", "씹할", "병신", "개새끼", "개쌔끼", "새끼야", "새끼들",
  "지랄", "좆", "존나", "ㅅㅂ", "ㅂㅅ", "ㅆㅂ", "미친놈", "미친년", "fuck", "shit", "bitch", "asshole",
].map((w) => w.normalize("NFKC").toLocaleLowerCase("ko"));

const ALLOWED = /^[\p{L}\p{N} _·\-!]+$/u;

const fold = (s) => s.normalize("NFKC").toLocaleLowerCase("ko").replace(/[\p{White_Space}\p{Punctuation}\p{Cf}]+/gu, "");

/**
 * 이름 정리·검사. 통과하면 { ok: true, name }, 아니면 { ok: false, reason }
 * reason: empty(빈 이름) · long(글자 수) · chars(쓸 수 없는 글자) · bad(금칙어)
 */
export function checkName(value, max = NAME_MAX) {
  if (typeof value !== "string") return { ok: false, reason: "empty" };
  const name = value.normalize("NFC").replace(/[\p{Cc}\p{Cf}]/gu, "").replace(/\s+/gu, " ").trim();
  if (!name) return { ok: false, reason: "empty" };
  if (Array.from(name).length > max) return { ok: false, reason: "long" };
  if (!ALLOWED.test(name)) return { ok: false, reason: "chars" };
  const f = fold(name);
  if (PROFANITY.some((w) => f.includes(w))) return { ok: false, reason: "bad" };
  return { ok: true, name };
}

export const NAME_ERROR_TEXT = {
  empty: "이름을 입력해 주세요",
  long: `이름은 ${NAME_MAX}글자까지예요`,
  chars: "글자·숫자·띄어쓰기와 _ · - ! 만 쓸 수 있어요",
  bad: "쓸 수 없는 말이 들어 있어요",
};
