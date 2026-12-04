import handler from "vinext/server/fetch-handler";
import { gate, renewUserCookie } from "../lib/invite-gate";
import { runWithConnectorBinding } from "../lib/connector-context";
import type { ConnectorBinding } from "../lib/connector-contract.mjs";

const worker = {
  async fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext<{ CONNECTORS?: ConnectorBinding }>) {
    const access = await gate(request, env);
    if (access) return access;
    // When Worker-first static asset routing is enabled, explicitly forward assets.
    const pathname = new URL(request.url).pathname;
    if ((pathname === "/renewal-slice" || pathname === "/renewal-slice.html") && env.ASSETS) {
      const first = await env.ASSETS.fetch(request);
      const loc = first.headers.get("location");
      if (first.status >= 300 && first.status < 400 && loc) {
        return env.ASSETS.fetch(new Request(new URL(loc, request.url), request));
      }
      if (pathname === "/renewal-slice" && first.status === 404) {
        return env.ASSETS.fetch(new Request(new URL("/renewal-slice.html", request.url), request));
      }
      return first;
    }
    if (pathname !== "/" && pathname !== "/world.js" && !pathname.startsWith("/api/") && /\.[a-z0-9]+$/i.test(pathname) && env.ASSETS) {
      const assetResponse = await env.ASSETS.fetch(request);
      if (pathname === "/version.json" && assetResponse.status === 200) {
        const headers = new Headers(assetResponse.headers);
        headers.set("Cache-Control", "no-cache, no-store, must-revalidate");
        return new Response(assetResponse.body, { status: assetResponse.status, statusText: assetResponse.statusText, headers });
      }
      if (pathname.startsWith("/assets/") && assetResponse.status === 200) {
        const headers = new Headers(assetResponse.headers);
        headers.set("Cache-Control", "public, max-age=3600, stale-while-revalidate=86400");
        return new Response(assetResponse.body, { status: assetResponse.status, statusText: assetResponse.statusText, headers });
      }
      return assetResponse;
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
      const headers = new Headers(response.headers);
      headers.set("Cache-Control", "private, no-cache, no-store, must-revalidate");
      const renewed = renewUserCookie(request);
      if (renewed) headers.append("Set-Cookie", renewed);
      return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
    }
    return response;
  },
};

export default worker;
