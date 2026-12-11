import { env, waitUntil } from "cloudflare:workers";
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
  // 외부 알림(ntfy·텔레그램, 각 최대 8초)은 응답 뒤에 마저 보낸다 (12-11 검수 1-14). 런타임에 맡기지 못하면 예전처럼 기다렸다가 답한다
  let pending: Promise<unknown> | null = null;
  const res = await submitFeedbackApi(request, cfEnv, {
    session,
    waitUntil: (work: Promise<unknown>) => {
      try {
        waitUntil(work);
      } catch {
        pending = work;
      }
    },
  });
  if (pending) await pending;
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
