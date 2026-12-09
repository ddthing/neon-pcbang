// 게임 코드 버전 주소 (12-09 성능 점검)
// 첫 화면 HTML 이 게임 코드(js·mjs·css)를 /_v/<빌드>/파일 로 부른다. 모듈 안의 상대 import("./x.mjs")도
// 같은 접두어를 따라가므로 배포마다 주소 전체가 바뀌고, 워커는 이 주소를 immutable 로 오래 캐시시킨다.
// 그래서 게임 모듈에서는 "/x.mjs" 같은 절대 경로 import 를 쓰지 않는다 (그러면 버전 없는 다른 사본이 생긴다).

export const VERSIONED_PATH = /^\/_v\/([a-z0-9]{1,40})\/(.+)$/;

/** 첫 화면 HTML 의 ./게임코드(js·mjs·css) 주소를 /_v/<빌드>/ 로 바꾼다. 버전이 없으면 그대로 */
export function versionGameHtml(html, version) {
  if (!/^[a-z0-9]{1,40}$/.test(version || "")) return html;
  return html.replace(/(<(?:script|link)\b[^>]*?\s(?:src|href)=")\.\/([^"?#:]+\.(?:m?js|css))"/g, `$1/_v/${version}/$2"`);
}
