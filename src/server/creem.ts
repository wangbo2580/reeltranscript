import type { AppEnv } from "./env";
import { hmacHex } from "./http";

// Creem REST client via fetch (no SDK — Cloudflare Workers compatible).
// The API base is fixed by CREEM_MODE and must never come from client input.
//
// Verified against Creem docs 2026-07-23:
//   POST /v1/checkouts                → { id, checkout_url }
//   GET  /v1/checkouts?checkout_id=   → { status, order, subscription, customer, metadata, request_id }
//   POST /v1/customers/billing        → { customer_portal_link }
//   webhook header: creem-signature = HMAC-SHA256(rawBody, CREEM_WEBHOOK_SECRET) hex
// Field names still to reconfirm against a REAL test-mode call before go-live.

export class CreemError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

function apiBase(env: AppEnv): string {
  return env.CREEM_MODE === "prod" ? "https://api.creem.io" : "https://test-api.creem.io";
}

async function creemFetch<T>(env: AppEnv, path: string, init: RequestInit): Promise<T> {
  if (!env.CREEM_API_KEY) throw new CreemError("Creem is not configured on the server.", 503);
  const res = await fetch(`${apiBase(env)}${path}`, {
    ...init,
    headers: {
      "x-api-key": env.CREEM_API_KEY,
      "Content-Type": "application/json",
      ...init.headers,
    },
  });
  const body = (await res.json().catch(() => null)) as T | null;
  if (!res.ok || body === null) {
    throw new CreemError(`Creem request failed (${path}, HTTP ${res.status}).`, res.status || 502);
  }
  return body;
}

export type CheckoutObject = {
  id?: string;
  status?: string;
  request_id?: string;
  order?: unknown;
  subscription?: unknown;
  customer?: unknown;
  metadata?: Record<string, unknown> | null;
};

export async function createCheckout(
  env: AppEnv,
  opts: {
    productId: string;
    requestId: string;
    successUrl: string;
    email?: string | null;
    metadata: Record<string, string>;
  },
): Promise<{ id: string; checkoutUrl: string }> {
  const body = await creemFetch<{ id?: string; checkout_url?: string }>(env, "/v1/checkouts", {
    method: "POST",
    body: JSON.stringify({
      product_id: opts.productId,
      request_id: opts.requestId,
      success_url: opts.successUrl,
      ...(opts.email ? { customer: { email: opts.email } } : {}),
      metadata: opts.metadata,
    }),
  });
  if (!body.id || !body.checkout_url) {
    throw new CreemError("Creem checkout response missing id/url.", 502);
  }
  return { id: body.id, checkoutUrl: body.checkout_url };
}

export async function getCheckout(env: AppEnv, checkoutId: string): Promise<CheckoutObject> {
  return creemFetch<CheckoutObject>(
    env,
    `/v1/checkouts?checkout_id=${encodeURIComponent(checkoutId)}`,
    { method: "GET" },
  );
}

export async function createBillingPortalLink(env: AppEnv, customerId: string): Promise<string> {
  const body = await creemFetch<{ customer_portal_link?: string }>(env, "/v1/customers/billing", {
    method: "POST",
    body: JSON.stringify({ customer_id: customerId }),
  });
  if (!body.customer_portal_link) throw new CreemError("Creem portal response missing link.", 502);
  return body.customer_portal_link;
}

/** Constant-time hex compare (avoid leaking via early-exit timing). */
function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Verify the creem-signature header: HMAC-SHA256(rawBody, secret) as hex. */
export async function verifyWebhookSignature(
  secret: string,
  rawBody: string,
  signature: string | null,
): Promise<boolean> {
  if (!secret || !signature) return false;
  const expected = await hmacHex(secret, rawBody);
  return timingSafeEqualHex(expected, signature.trim().toLowerCase());
}
