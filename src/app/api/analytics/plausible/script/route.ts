const SHIPSOLO_SCRIPT_URL =
  "https://plausible.shipsolo.io/js/pa-3zBa3eGhRdw_gGMfKauDB.js";

export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  try {
    const upstream = await fetch(SHIPSOLO_SCRIPT_URL, {
      headers: { accept: "application/javascript" },
    });
    if (!upstream.ok || !upstream.body) {
      return new Response("Analytics script unavailable", { status: 502 });
    }
    return new Response(upstream.body, {
      status: 200,
      headers: {
        "content-type": "application/javascript; charset=utf-8",
        "cache-control": "public, max-age=3600, s-maxage=14400, stale-while-revalidate=86400",
        "cross-origin-resource-policy": "same-origin",
        "x-content-type-options": "nosniff",
      },
    });
  } catch {
    return new Response("Analytics script unavailable", { status: 502 });
  }
}
