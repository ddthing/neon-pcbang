export const MAIN_HTML_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com https://cdn.jsdelivr.net",
  "img-src 'self' data: blob:",
  "connect-src 'self'",
  // 서로 게임 홍보 영상 (public/tycoon-promo.mjs): 쿠키를 덜 쓰는 유튜브 플레이어만
  "frame-src https://www.youtube-nocookie.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

export function applySecurityHeaders(response, { isHtml = false, cacheControl } = {}) {
  const headers = new Headers(response.headers);
  if (!headers.has("X-Content-Type-Options")) headers.set("X-Content-Type-Options", "nosniff");
  if (!headers.has("Referrer-Policy")) headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  if (!headers.has("Permissions-Policy")) headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  // https 에서만 의미가 있다 (http 로 받은 응답의 HSTS 는 브라우저가 무시한다)
  if (!headers.has("Strict-Transport-Security")) headers.set("Strict-Transport-Security", "max-age=31536000");
  if (isHtml) {
    if (!headers.has("X-Frame-Options")) headers.set("X-Frame-Options", "DENY");
    if (!headers.has("Content-Security-Policy")) headers.set("Content-Security-Policy", MAIN_HTML_CSP);
  }
  if (cacheControl) headers.set("Cache-Control", cacheControl);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

/**
 * 횟수 제한에 쓰는 접속 주소 키. IPv6 는 한 사람이 /64 대역(주소 1,800경 개)을 통째로 쓰므로 앞 64비트로 묶는다
 * (주소를 바꿔 가며 제한을 피하지 못하게). IPv4 와 그 밖의 값은 그대로.
 */
export function clientIpKey(request) {
  const raw = (request.headers.get("CF-Connecting-IP") || "unknown").trim().toLowerCase();
  if (!raw.includes(":")) return raw;
  const addr = raw.split("%")[0];
  if (addr.includes(".")) return addr; // IPv4 가 섞인 표기(::ffff:1.2.3.4)는 그대로
  const [head, tail = ""] = addr.split("::");
  const h = head ? head.split(":") : [];
  const t = addr.includes("::") && tail ? tail.split(":") : [];
  const full = addr.includes("::") ? [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill("0"), ...t] : h;
  if (full.length !== 8) return addr;
  return full.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, "")).join(":") + "::/64";
}

/** 본문을 읽기 전에 Content-Length 로 먼저 거른다. 넘으면 null (호출한 쪽이 413 으로 답한다) */
export async function readTextCapped(request, maxChars) {
  const declared = Number(request.headers.get("Content-Length"));
  if (Number.isFinite(declared) && declared > maxChars * 4) return null;
  const raw = await request.text();
  return raw.length > maxChars ? null : raw;
}
