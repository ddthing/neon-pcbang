import { env } from "cloudflare:workers";
import { feedbackInviteSession } from "../../../lib/invite-gate";
import { submitFeedbackApi } from "../../../lib/cafe-feedback.mjs";

export const dynamic = "force-dynamic";

type EnvWithDB = {
  DB?: D1Database;
  ASSETS?: { fetch: (input: RequestInfo | URL) => Promise<Response> };
  NEON_NTFY_TOPIC?: string;
  NEON_NTFY_BASE_URL?: string;
  NEON_NTFY_TOKEN?: string;
  NEON_FEEDBACK_TG_TOKEN?: string;
  NEON_FEEDBACK_TG_CHAT_ID?: string;
  NEON_BUILD_VERSION?: string;
};

export async function GET() {
  return Response.json(
    { error: "method_not_allowed" },
    { status: 405, headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  const cfEnv = env as unknown as EnvWithDB;
  const session = await feedbackInviteSession(cfEnv.DB, request);
  const res = await submitFeedbackApi(request, cfEnv, { session });
  const headers: Record<string, string> = { "Cache-Control": "no-store" };
  const retryAfter = Number((res.body as { retryAfterSec?: number })?.retryAfterSec || 0);
  if (res.status === 429 && retryAfter > 0) {
    headers["Retry-After"] = String(Math.ceil(retryAfter));
  }
  return Response.json(res.body, {
    status: res.status,
    headers,
  });
}
