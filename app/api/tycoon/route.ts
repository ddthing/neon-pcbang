import { env } from "cloudflare:workers";
import { tycoonApi } from "../../../lib/cafe-tycoon.mjs";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return tycoonApi(request, env.DB, Date.now(), { linkSecret: (env as { NEON_INVITE_VAULT_KEY?: string }).NEON_INVITE_VAULT_KEY || "" });
}

export function POST(request: Request) {
  return tycoonApi(request, env.DB, Date.now(), { linkSecret: (env as { NEON_INVITE_VAULT_KEY?: string }).NEON_INVITE_VAULT_KEY || "" });
}
