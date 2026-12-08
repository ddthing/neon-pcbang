// 이용약관·개인정보처리방침 본문을 원문 초안(docs/legal/*.md)에서 그대로 잘라 lib/legal-docs.mjs 로 만든다.
// 문구는 손대지 않는다: 원문을 고친 뒤 `node scripts/build-legal-docs.mjs` 로 다시 만든다.
import { readFileSync, writeFileSync } from "node:fs";

export const LEGAL_SOURCE = "docs/legal/terms-privacy-draft-2026-12-08.md";
const root = new URL("../", import.meta.url);

/** 원문에서 「# 제1부」~「---」 앞까지(약관), 「# 제2부」~끝(처리방침) 을 그대로 꺼낸다 */
export function splitLegalSource(src) {
  const lines = src.replace(/\r\n/g, "\n").split("\n");
  const t0 = lines.findIndex((l) => l.startsWith("# 제1부."));
  const p0 = lines.findIndex((l) => l.startsWith("# 제2부."));
  if (t0 < 0 || p0 < 0) throw new Error("원문에서 제1부·제2부 제목을 찾지 못했어요");
  const trim = (arr) => {
    const out = [...arr];
    while (out.length && (out[out.length - 1].trim() === "" || out[out.length - 1].trim() === "---")) out.pop();
    return out.join("\n");
  };
  return { terms: trim(lines.slice(t0, p0)), privacy: trim(lines.slice(p0)) };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { terms, privacy } = splitLegalSource(readFileSync(new URL(LEGAL_SOURCE, root), "utf8"));
  const out = `// 자동 생성 파일 — 고치지 말 것. 원문: ${LEGAL_SOURCE} → node scripts/build-legal-docs.mjs
// 본문은 원문 그대로다(요약·수정 금지). 시행일 자리표시 [시행일: 2026년 ○월 ○일]도 원문대로 둔다.
/** 동의 기록에 남기는 문서 판 (원문 초안 날짜). 본문이 바뀌면 함께 올린다 */
export const LEGAL_VERSION = "2026-12-08";
export const TERMS_MD = ${JSON.stringify(terms)};
export const PRIVACY_MD = ${JSON.stringify(privacy)};
`;
  writeFileSync(new URL("lib/legal-docs.mjs", root), out);
  console.log("lib/legal-docs.mjs 생성", terms.length, privacy.length);
}
