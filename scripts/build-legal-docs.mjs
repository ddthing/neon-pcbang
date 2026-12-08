// 이용약관·개인정보처리방침 원문(docs/legal/terms.md·privacy.md)을 그대로 lib/legal-docs.mjs 로 옮긴다.
// 문구는 원문에서만 고친다: 원문을 고친 뒤 `node scripts/build-legal-docs.mjs` 로 다시 만든다.
import { readFileSync, writeFileSync } from "node:fs";

export const LEGAL_SOURCES = { terms: "docs/legal/terms.md", privacy: "docs/legal/privacy.md" };
const root = new URL("../", import.meta.url);

/** 원문 파일 내용 → 게시 본문 (끝 공백 줄만 정리, 글자는 그대로) */
export function normalizeLegalSource(src) {
  return src.replace(/\r\n/g, "\n").replace(/\s+$/, "");
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const read = (p) => normalizeLegalSource(readFileSync(new URL(p, root), "utf8"));
  const terms = read(LEGAL_SOURCES.terms);
  const privacy = read(LEGAL_SOURCES.privacy);
  const out = `// 자동 생성 파일 — 고치지 말 것. 원문: ${LEGAL_SOURCES.terms}, ${LEGAL_SOURCES.privacy} → node scripts/build-legal-docs.mjs
/** 동의 기록에 남기는 문서 버전(시행일). 본문을 개정하면 함께 바꾼다 */
export const LEGAL_VERSION = "2026-12-08";
export const TERMS_MD = ${JSON.stringify(terms)};
export const PRIVACY_MD = ${JSON.stringify(privacy)};
`;
  writeFileSync(new URL("lib/legal-docs.mjs", root), out);
  console.log("lib/legal-docs.mjs 생성", terms.length, privacy.length);
}
