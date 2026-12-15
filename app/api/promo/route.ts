import { env } from "cloudflare:workers";
import { promoApi } from "../../../lib/cafe-promo.mjs";

export const dynamic = "force-dynamic";

type EnvWithDB = { DB?: D1Database };

export async function GET() {
  return Response.json({ error: "method_not_allowed" }, { status: 405, headers: { "Cache-Control": "no-store" } });
}

/** 홍보 영상 재생·끝까지·게임 보러 가기 횟수 (누가 봤는지는 남기지 않는다) */
export async function POST(request: Request) {
  const db = (env as unknown as EnvWithDB).DB;
  try {
    const res = await promoApi(request, db);
    return Response.json(res.body, { status: res.status, headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("promo api failed", err instanceof Error ? err.message : "err");
    return Response.json({ error: "server" }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
