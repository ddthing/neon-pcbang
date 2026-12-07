import { env } from "cloudflare:workers";
import { feedbackInviteSession } from "../../../lib/invite-gate";
import { submitFeedbackApi } from "../../../lib/cafe-feedback.mjs";

export const dynamic = "force-dynamic";

type EnvWithDB = {
  DB?: D1Database;
  ASSETS?: { fetch: (input: RequestInfo | URL) => Promise<Response> };
  NEON_NTFY_TOPIC?: string;
  NEON_NTFY_BASE_URL?: string;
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
  return Response.json(res.body, {
    status: res.status,
    headers: { "Cache-Control": "no-store" },
  });
}
