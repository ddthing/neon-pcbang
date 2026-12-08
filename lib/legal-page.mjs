// /terms · /privacy 페이지. 본문(lib/legal-docs.mjs)은 원문 그대로 두고 레이아웃만 입힌다.
// 줄 하나 = 블록 하나: "# " 큰 제목, "## " 조 제목, "①" 항(내어쓰기), "1. " 호(번호는 원문 글자 그대로), "- " 점 항목, "---" 구분선, 나머지는 문단.
import { LEGAL_VERSION, PRIVACY_MD, TERMS_MD } from "./legal-docs.mjs";

export { LEGAL_VERSION };

const escHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (s) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[s]);

export const LEGAL_DOCS = {
  terms: { path: "/terms", title: "이용약관", md: TERMS_MD },
  privacy: { path: "/privacy", title: "개인정보처리방침", md: PRIVACY_MD },
};

/** 원문 마크다운 → HTML. 글자는 바꾸지 않고 태그만 씌운다 */
export function renderLegalMarkdown(md) {
  const out = [];
  let list = null; // { tag, items }
  let sec = 0;
  const flush = () => {
    if (!list) return;
    out.push(`<${list.tag} class="legal-list">${list.items.join("")}</${list.tag}>`);
    list = null;
  };
  const push = (tag, item) => {
    if (list && list.tag !== tag) flush();
    if (!list) list = { tag, items: [] };
    list.items.push(item);
  };
  for (const raw of String(md).split("\n")) {
    const line = raw.trimEnd();
    if (!line.trim()) { flush(); continue; }
    let m;
    if (line === "---") { flush(); out.push('<hr class="legal-rule">'); }
    else if ((m = /^# (.*)$/.exec(line))) { flush(); out.push(`<h1 class="legal-title">${escHtml(m[1])}</h1>`); }
    else if ((m = /^## (.*)$/.exec(line))) { flush(); sec += 1; out.push(`<h2 class="legal-h" id="s${sec}">${escHtml(m[1])}</h2>`); }
    else if ((m = /^(\d+\.) (.*)$/.exec(line))) push("ol", `<li><span class="legal-num">${escHtml(m[1])}</span><span>${escHtml(m[2])}</span></li>`);
    else if ((m = /^- (.*)$/.exec(line))) push("ul", `<li>${escHtml(m[1])}</li>`);
    else {
      flush();
      const cls = /^[\u2460-\u2473]/.test(line) ? "legal-p legal-clause" : line.startsWith("※") ? "legal-note" : "legal-p";
      out.push(`<p class="${cls}">${escHtml(line)}</p>`);
    }
  }
  flush();
  return out.join("\n");
}

/** 페이지 본문 (entry 스타일 문서 안에 들어간다) */
export function legalPageBody(kind) {
  const doc = LEGAL_DOCS[kind];
  const tabs = Object.entries(LEGAL_DOCS).map(([k, d]) =>
    `<a class="legal-tab" href="${d.path}"${k === kind ? ' aria-current="page"' : ""}>${escHtml(d.title)}</a>`).join("");
  return `<nav class="legal-tabs" aria-label="약관 문서">${tabs}</nav>
    <article class="legal-card" aria-label="${escHtml(doc.title)}">
      ${renderLegalMarkdown(doc.md)}
    </article>
    <p class="legal-back"><a href="/">← 길모퉁이 PC방으로 돌아가기</a></p>`;
}
