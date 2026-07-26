import { getEnv } from "@/server/env";

const SHIPSOLO_EVENT_URL = "https://plausible.shipsolo.io/api/event";
const MAX_EVENT_BYTES = 64 * 1024;

export const dynamic = "force-dynamic";

export async function POST(req: Request): Promise<Response> {
  const env = getEnv();
  const expectedOrigin = new URL(env.APP_ORIGIN).origin;
  const origin = req.headers.get("origin");
  if (origin && origin !== expectedOrigin) {
    return new Response(null, { status: 403 });
  }

  const declaredLength = Number(req.headers.get("content-length") || 0);
  if (declaredLength > MAX_EVENT_BYTES) {
    return new Response(null, { status: 413 });
  }

  const body = await req.text();
  if (!body || new TextEncoder().encode(body).byteLength > MAX_EVENT_BYTES) {
    return new Response(null, { status: 413 });
  }

  let payload: { d?: unknown; n?: unknown };
  try {
    payload = JSON.parse(body) as { d?: unknown; n?: unknown };
  } catch {
    return new Response(null, { status: 400 });
  }
  if (payload.d !== "reeltranscript.com" || typeof payload.n !== "string") {
    return new Response(null, { status: 400 });
  }

  const headers = new Headers({ "content-type": "text/plain" });
  const userAgent = req.headers.get("user-agent");
  const clientIp = req.headers.get("cf-connecting-ip");
  const referer = req.headers.get("referer");
  if (userAgent) headers.set("user-agent", userAgent);
  if (clientIp) headers.set("x-forwarded-for", clientIp);
  if (referer) headers.set("referer", referer);

  try {
    const upstream = await fetch(SHIPSOLO_EVENT_URL, {
      method: "POST",
      headers,
      body,
    });
    return new Response(null, {
      status: upstream.status,
      headers: { "cache-control": "no-store" },
    });
  } catch {
    return new Response(null, {
      status: 502,
      headers: { "cache-control": "no-store" },
    });
  }
}
