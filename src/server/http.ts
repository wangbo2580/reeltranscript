// Small helpers for JSON responses with consistent error shape.
// The frontend (TranscribeTool.tsx) reads { error } on non-2xx and the
// success shape { transcript, language?, timestamps? }.

export function json(data: unknown, status = 200, headers?: HeadersInit): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...headers },
  });
}

export function errorJson(
  message: string,
  status: number,
  details?: Record<string, string | number | boolean | null | undefined>,
): Response {
  return json({ error: message, ...details }, status);
}

/** Cloudflare passes the real client IP in this header. */
export function clientIp(req: Request): string {
  return (
    req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    "0.0.0.0"
  );
}

export async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Keyed HMAC-SHA256 hex. Used to derive pseudonymous identifiers (e.g. from an
 * IP) that can't be dictionary-reversed the way a plain SHA-256 of an IPv4 can.
 */
export async function hmacHex(secret: string, input: string): Promise<string> {
  if (!secret) throw new Error("HMAC secret is not configured");
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(input));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Descriptive alias used by ownership and rate-limit code. */
export const hmacSha256Hex = hmacHex;
