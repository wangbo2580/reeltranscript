import { getEnv } from "@/server/env";
import { errorJson, json } from "@/server/http";
import { parseSiteEventInput, recordSiteEvent } from "@/server/site-events";

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 4_000;

export async function POST(req: Request): Promise<Response> {
  const env = getEnv();
  const expectedOrigin = new URL(env.APP_ORIGIN).origin;
  const origin = req.headers.get("origin");
  if (origin && origin !== expectedOrigin) {
    return new Response(null, { status: 403 });
  }

  const declaredLength = Number(req.headers.get("content-length") || "0");
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    return errorJson("Site event is too large.", 413);
  }

  let input: unknown;
  try {
    input = await req.json();
  } catch {
    return errorJson("Invalid site event payload.", 400);
  }

  // Everything is validated before any insert, so invalid payloads never add rows.
  const parsed = parseSiteEventInput(input);
  if (!parsed.ok) return errorJson(parsed.error, 400);

  try {
    const id = await recordSiteEvent(env, parsed.value);
    return json({ success: true, id }, 201, { "cache-control": "no-store" });
  } catch (error) {
    console.error("site event insert failed", error);
    return errorJson("Could not record the site event.", 500);
  }
}
