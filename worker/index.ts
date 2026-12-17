import handler from "vinext/server/fetch-handler";
import { gate, renewUserCookie } from "../lib/invite-gate";
import { applySecurityHeaders, MAIN_HTML_CSP } from "../lib/security-headers.mjs";
import { VERSIONED_PATH, versionGameHtml } from "../lib/versioned-assets.mjs";
import { runWithConnectorBinding } from "../lib/connector-context";
import type { ConnectorBinding } from "../lib/connector-contract.mjs";
// 배포 직전 write-version.mjs 가 쓴 빌드 정보를 워커 코드에 직접 묶는다. 정적 파일로 읽던 version.json 이
// 12-08 내용 그대로 나와서(서버 쪽 캐시) 버전 주소가 6일 동안 안 바뀌었고, 옛 파일과 새 파일이 섞여 흰 화면이 났다(12-14).
import BUILD_INFO from "../public/version.json";

export { applySecurityHeaders, MAIN_HTML_CSP };

const worker = {
  // 처리 중 예외가 나도 보안 헤더가 붙은 응답을 돌려준다 (플랫폼 기본 오류 화면에는 헤더가 없다)
  async fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext<{ CONNECTORS?: ConnectorBinding }>) {
    try {
      return await serve(request, env, ctx);
    } catch (err) {
      console.error("Worker error", err instanceof Error ? err.message : "err");
      return applySecurityHeaders(new Response("Server error", { status: 500, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } }));
    }
  },
};

async function serve(request: Request, env: Cloudflare.Env, ctx: ExecutionContext<{ CONNECTORS?: ConnectorBinding }>) {
  {
    const reqUrl = new URL(request.url);
    // 의상 미리보기는 테스트 서버에선 초대 로그인 없이 연다(12-10 사용자: 테스트 서버 로그인이 없어 초대 페이지로 넘어감).
    // 저장·API 없이 그 브라우저에서만 도는 도구라, 페이지와 그 페이지가 부르는 게임 코드 파일(js·css·글꼴)만 통과시킨다
    const labOpen = isOutfitLabHost(reqUrl.hostname)
      && (reqUrl.pathname.startsWith("/outfit-lab") || (!reqUrl.pathname.startsWith("/api/") && reqUrl.pathname !== "/world.js" && /\.(?:m?js|css|woff2?)$/i.test(reqUrl.pathname))
        // 유튜브 플레이어블 묶음 확인용(/yt-test/, 테스트 서버에만 올림): 서버를 부르지 않고 그 브라우저에만 저장한다
        || reqUrl.pathname === "/yt-test" || reqUrl.pathname.startsWith("/yt-test/"));
    const access = labOpen ? null : await gate(request, env);
    if (access) return applySecurityHeaders(access);
    // When Worker-first static asset routing is enabled, explicitly forward assets.
    const pathname = reqUrl.pathname;
    // 의상 미리보기(붙여 넣은 제미나이 코드를 그 브라우저에서 돌려 보는 도구)는 테스트 서버·로컬에서만 연다
    // 검수 시드(?seed=landmark)는 테스트 서버·로컬 전용: 운영 호스트에선 파일 자체를 내주지 않는다
    if (pathname === "/tycoon-staging-seed.mjs" && !isOutfitLabHost(reqUrl.hostname)) {
      return applySecurityHeaders(new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } }));
    }
    if (pathname.startsWith("/outfit-lab") && !isOutfitLabHost(reqUrl.hostname)) {
      return applySecurityHeaders(new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } }));
    }
    if ((pathname === "/yt-test" || pathname.startsWith("/yt-test/")) && !isOutfitLabHost(reqUrl.hostname)) {
      return applySecurityHeaders(new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } }));
    }
    if (pathname === "/yt-test") {
      return applySecurityHeaders(new Response(null, { status: 308, headers: { Location: "/yt-test/" + reqUrl.search } }));
    }
    if ((pathname === "/yt-test/" || pathname === "/yt-test/index.html") && env.ASSETS) {
      // 묶음 첫 화면은 스크립트 목록을 인라인으로 넣는다. 유튜브 SDK 는 이 CSP 가 막아서 유튜브 밖 모드(이 브라우저 저장)로 돈다
      const resp = await env.ASSETS.fetch(new Request(new URL("/yt-test/", request.url), { method: "GET", headers: request.headers, redirect: "manual" }));
      const headers = new Headers(resp.headers);
      headers.delete("location");
      headers.set("Content-Security-Policy", MAIN_HTML_CSP.replace("script-src 'self'", "script-src 'self' 'unsafe-inline'"));
      headers.set("Cache-Control", "private, no-cache");
      return applySecurityHeaders(new Response(resp.body, { status: resp.status, headers }), { isHtml: true });
    }
    if ((pathname === "/outfit-lab" || pathname === "/outfit-lab.html") && env.ASSETS) {
      // 정적 자산이 .html 을 확장자 없는 주소로 돌려보내서(307) 파일을 직접 받아 준다. 붙여 넣은 코드를 new Function 으로
      // 돌리므로 이 페이지만 script-src 에 'unsafe-eval' 을 더한다(그 밖의 보안 헤더는 게임 첫 화면과 같다)
      const resp = await env.ASSETS.fetch(new Request(new URL("/outfit-lab.html", request.url), { method: "GET", headers: request.headers, redirect: "manual" }));
      const body = resp.status === 200 ? resp : await env.ASSETS.fetch(new Request(new URL("/outfit-lab", request.url), { method: "GET", headers: request.headers, redirect: "manual" }));
      const headers = new Headers(body.headers);
      headers.delete("location");
      headers.set("Content-Security-Policy", MAIN_HTML_CSP.replace("script-src 'self'", "script-src 'self' 'unsafe-eval'"));
      headers.set("Cache-Control", "private, no-cache");
      return applySecurityHeaders(new Response(body.body, { status: body.status === 200 ? 200 : body.status, headers }), { isHtml: true });
    }
    if (pathname !== "/" && pathname !== "/world.js" && !pathname.startsWith("/api/") && /\.[a-z0-9]+$/i.test(pathname) && env.ASSETS) {
      // 버전 주소(/_v/<빌드>/파일): 첫 화면 HTML 이 게임 코드를 이 주소로 부른다. 파일 안의 상대 import 도
      // 같은 접두어를 따라가므로, 배포마다 주소가 바뀌고 그 사이엔 한 번도 다시 확인하지 않는다(immutable).
      // 예전엔 게임 코드 60여 개를 새로고침마다 no-cache 로 다시 확인했다(12-09 성능 점검).
      const versioned = VERSIONED_PATH.exec(pathname);
      if (versioned) {
        const assetUrl = new URL(request.url);
        assetUrl.pathname = "/" + versioned[2];
        const assetResponse = await env.ASSETS.fetch(new Request(assetUrl, request));
        if (assetResponse.status !== 200 && assetResponse.status !== 304) return applySecurityHeaders(assetResponse);
        // 옛 화면이 옛 버전 주소로 부르면 지금 파일을 주되 오래 기억시키지 않는다
        const current = versioned[1] === await buildVersion(env);
        return applySecurityHeaders(assetResponse, { cacheControl: current ? "private, max-age=31536000, immutable" : "private, no-cache" });
      }
      if (pathname === "/version.json" && (request.method === "GET" || request.method === "HEAD")) {
        const cacheControl = "no-cache, no-store, must-revalidate";
        const body = request.method === "HEAD" ? null : JSON.stringify(BUILD_INFO, null, 2) + "\n";
        return applySecurityHeaders(new Response(body, { status: 200, headers: { "Content-Type": "application/json; charset=utf-8" } }), { cacheControl });
      }
      const assetResponse = await env.ASSETS.fetch(request);
      // 304 에도 같은 캐시 규칙을 붙인다 (안 붙이면 다시 확인한 뒤 플랫폼 기본값 max-age=0 으로 바뀌어 7일 캐시가 풀렸다)
      if (assetResponse.status === 200 || assetResponse.status === 304) {
        const longLived = pathname.startsWith("/vendor/three/") || pathname.startsWith("/fonts/");
        // 게임 코드(js·mjs·css)는 주소에 버전이 없어, 배포 직후 옛 파일이 최대 하루까지 쓰일 수 있었다
        // (뮤즈 검수 12-07: 고친 클릭 안내가 테스트 서버에서 안 보임). 매번 확인하고 안 바뀌었으면 304로 가볍게 받는다.
        const gameCode = !longLived && /\.(?:m?js|css)$/i.test(pathname);
        const cacheControl = longLived
          ? "private, max-age=604800, stale-while-revalidate=2592000"
          : gameCode ? "private, no-cache" : "private, max-age=600, stale-while-revalidate=86400";
        return applySecurityHeaders(assetResponse, { cacheControl });
      }
      return applySecurityHeaders(assetResponse);
    }
    let binding = ctx.props?.CONNECTORS;
    // Local preview emulates the same request-scoped capability. This branch and
    // the auxiliary service binding are absent from production builds.
    if (import.meta.env.DEV && !binding && env.CONNECTORS) {
      const preview = env.CONNECTORS;
      const expiresAt = Date.now() + 60_000;
      binding = {
        async getContext() {
          if (Date.now() >= expiresAt) return { status: "request_context_expired" };
          return preview.getContext?.() ?? { status: "binding_unavailable" };
        },
        async invoke(connectorId, actionName, args) {
          if (Date.now() >= expiresAt) {
            return { status: "request_context_expired", message: "This request has expired. Please try again." };
          }
          return preview.invoke(connectorId, actionName, args);
        },
      };
    }
    const response = await runWithConnectorBinding(binding, () => handler.fetch(request, env, ctx));
    // Refresh the long-lived admission cookie when the member actually visits the PC bang.
    // Always disable HTML caching on GET / so deployed bundle updates take effect immediately.
    if (request.method === "GET" && pathname === "/" && response.status === 200) {
      const secResp = applySecurityHeaders(await versionGamePage(response, env), { isHtml: true, cacheControl: "private, no-cache, no-store, must-revalidate" });
      const renewed = renewUserCookie(request);
      if (renewed) secResp.headers.append("Set-Cookie", renewed);
      return secResp;
    }
    const isHtml = (response.headers.get("Content-Type") || "").toLowerCase().includes("text/html");
    return applySecurityHeaders(response, { isHtml });
  }
}

let buildVersionPromise: Promise<string> | null = null;
/** 의상 미리보기를 여는 주소: 테스트 서버 워커(neon-pcbang-staging.*.workers.dev)와 로컬만. 운영 도메인은 404 */
function isOutfitLabHost(hostname: string): boolean {
  return hostname.startsWith("neon-pcbang-staging.") || hostname === "localhost" || hostname === "127.0.0.1";
}

/** 이 배포의 빌드 이름. 워커에 묶인 version.json 이 먼저, 없으면 정적 파일. 못 읽으면 "" (그럼 주소를 바꾸지 않는다) */
function buildVersion(env: Cloudflare.Env): Promise<string> {
  const bundled = String((BUILD_INFO as { version?: unknown }).version || "");
  if (/^[a-z0-9]{1,40}$/i.test(bundled)) return Promise.resolve(bundled.toLowerCase());
  if (!env.ASSETS) return Promise.resolve("");
  buildVersionPromise ??= env.ASSETS.fetch(new Request("https://assets.local/version.json"))
    .then(async (res) => {
      const v = res.ok ? String(((await res.json()) as { version?: unknown }).version || "") : "";
      return /^[a-z0-9]{1,40}$/i.test(v) ? v.toLowerCase() : "";
    })
    .catch(() => "")
    .then((v) => { if (!v) buildVersionPromise = null; return v; });
  return buildVersionPromise;
}
async function versionGamePage(response: Response, env: Cloudflare.Env) {
  const version = await buildVersion(env);
  if (!version) return response;
  const html = versionGameHtml(await response.text(), version);
  const headers = new Headers(response.headers);
  headers.delete("Content-Length");
  headers.delete("ETag");
  return new Response(html, { status: response.status, statusText: response.statusText, headers });
}

export default worker;
