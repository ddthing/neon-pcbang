export const dynamic = "force-dynamic";

export function GET() {
  return Response.json(
    { error: "gone" },
    { status: 410, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } },
  );
}
