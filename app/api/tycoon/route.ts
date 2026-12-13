import { env } from "cloudflare:workers";
import { tycoonApi, LAUNCH_AT, OPEN_RESET_AT } from "../../../lib/cafe-tycoon.mjs";
import { clearUserInviteSession, earlyTesterInvite } from "../../../lib/invite-gate";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return tycoonApi(request, env.DB, Date.now(), { linkSecret: (env as { NEON_INVITE_VAULT_KEY?: string }).NEON_INVITE_VAULT_KEY || "", launchAt: LAUNCH_AT, openAt: OPEN_RESET_AT, dormant: true });
}

export function POST(request: Request) {
  return tycoonApi(request, env.DB, Date.now(), {
    linkSecret: (env as { NEON_INVITE_VAULT_KEY?: string }).NEON_INVITE_VAULT_KEY || "",
    onReset: () => clearUserInviteSession(env.DB, request),
    earlyInvite: () => earlyTesterInvite(env.DB, request),
    launchAt: LAUNCH_AT,
    openAt: OPEN_RESET_AT,
    dormant: true,
  });
}
