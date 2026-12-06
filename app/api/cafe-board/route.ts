export const dynamic = "force-dynamic";

function gone() {
  return Response.json(
    { error: "gone" },
    { status: 410, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } },
  );
}

export const GET = gone;
export const POST = gone;
