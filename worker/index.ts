import handler from "vinext/server/fetch-handler";
import { gate, renewUserCookie } from "../lib/invite-gate";
import { applySecurityHeaders, MAIN_HTML_CSP } from "../lib/security-headers.mjs";
import { runWithConnectorBinding } from "../lib/connector-context";
import type { ConnectorBinding } from "../lib/connector-contract.mjs";

export { applySecurityHeaders, MAIN_HTML_CSP };

const worker = {
  async fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext<{ CONNECTORS?: ConnectorBinding }>) {
    const access = await gate(request, env);
    if (access) return applySecurityHeaders(access);
    // When Worker-first static asset routing is enabled, explicitly forward assets.
    const pathname = new URL(request.url).pathname;
    if ((pathname === "/renewal-slice" || pathname === "/renewal-slice.html") && env.ASSETS) {
      let resp = await env.ASSETS.fetch(request);
      const loc = resp.headers.get("location");
      if (resp.status >= 300 && resp.status < 400 && loc) {
        resp = await env.ASSETS.fetch(new Request(new URL(loc, request.url), request));
      } else if (pathname === "/renewal-slice" && resp.status === 404) {
        resp = await env.ASSETS.fetch(new Request(new URL("/renewal-slice.html", request.url), request));
      }
      return applySecurityHeaders(resp, { isHtml: true });
    }
    if (pathname !== "/" && pathname !== "/world.js" && !pathname.startsWith("/api/") && /\.[a-z0-9]+$/i.test(pathname) && env.ASSETS) {
      const assetResponse = await env.ASSETS.fetch(request);
      if (pathname === "/version.json" && assetResponse.status === 200) {
        return applySecurityHeaders(assetResponse, { cacheControl: "no-cache, no-store, must-revalidate" });
      }
      if (assetResponse.status === 200) {
        const longLived = pathname.startsWith("/vendor/three/") || pathname.startsWith("/fonts/");
        const cacheControl = longLived
          ? "private, max-age=604800, stale-while-revalidate=2592000"
          : "private, max-age=600, stale-while-revalidate=86400";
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
      const secResp = applySecurityHeaders(response, { isHtml: true, cacheControl: "private, no-cache, no-store, must-revalidate" });
      const renewed = renewUserCookie(request);
      if (renewed) secResp.headers.append("Set-Cookie", renewed);
      return secResp;
    }
    const isHtml = (response.headers.get("Content-Type") || "").toLowerCase().includes("text/html");
    return applySecurityHeaders(response, { isHtml });
  },
};

export default worker;
