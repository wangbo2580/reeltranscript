import type { AppEnv } from "./env";
import type { CheckoutPlan, PaidPlan } from "./billing";

function apiBase(env: AppEnv): string {
  return env.CREEM_MODE === "prod" ? "https://api.creem.io" : "https://test-api.creem.io";
}

function apiKey(env: AppEnv): string {
  const value = env.CREEM_API_KEY;
  // Fail closed before constructing Headers: runtimes may echo an invalid header value.
  if (!value || !/^[\x21-\x7e]+$/.test(value)) {
    throw new Error("CREEM_API_KEY is not configured correctly");
  }
  return value;
}

function externalHttpsUrl(value: string, label: string): string {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") throw new Error();
    return url.toString();
  } catch {
    throw new Error(`Creem returned an invalid ${label} URL`);
  }
}

async function creemRequest<T>(
  env: AppEnv,
  path: string,
  body: Record<string, unknown>,
): Promise<T> {
  const key = apiKey(env);
  const response = await fetch(`${apiBase(env)}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": key },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(12_000),
  });
  const payload = (await response.json().catch(() => null)) as
    | (T & { message?: string; error?: string; trace_id?: string })
    | null;
  if (!response.ok || !payload) {
    const detail = payload?.message || payload?.error || `HTTP ${response.status}`;
    throw new Error(`Creem request failed: ${detail}`);
  }
  return payload;
}

export type CreemCheckout = {
  id?: string;
  mode?: string;
  status?: string;
  checkout_url?: string;
  request_id?: string;
  metadata?: Record<string, unknown> | null;
  order?: unknown;
  subscription?: unknown;
  customer?: unknown;
  product?: unknown;
};

export async function getCreemCheckout(
  env: AppEnv,
  checkoutId: string,
): Promise<CreemCheckout> {
  const key = apiKey(env);
  const response = await fetch(
    `${apiBase(env)}/v1/checkouts?checkout_id=${encodeURIComponent(checkoutId)}`,
    {
      method: "GET",
      headers: { "x-api-key": key },
      signal: AbortSignal.timeout(12_000),
    },
  );
  const payload = (await response.json().catch(() => null)) as
    | (CreemCheckout & { message?: string; error?: string })
    | null;
  if (!response.ok || !payload) {
    const detail = payload?.message || payload?.error || `HTTP ${response.status}`;
    throw new Error(`Creem checkout lookup failed: ${detail}`);
  }
  if (payload.id !== checkoutId) throw new Error("Creem returned a different checkout");
  if (payload.checkout_url) {
    payload.checkout_url = externalHttpsUrl(payload.checkout_url, "checkout");
  }
  return payload;
}

export async function createCreemCheckout(
  env: AppEnv,
  input: {
    productId: string;
    requestId: string;
    userId: string;
    email: string | null;
    plan: CheckoutPlan;
  },
): Promise<{ checkoutId: string; checkoutUrl: string }> {
  const payload = await creemRequest<{ id: string; checkout_url: string }>(
    env,
    "/v1/checkouts",
    {
      product_id: input.productId,
      request_id: input.requestId,
      success_url: `${env.APP_ORIGIN}/pro/success?purchase=${encodeURIComponent(input.plan)}&checkout_id={checkout_id}`,
      ...(input.email ? { customer: { email: input.email } } : {}),
      metadata: { userId: input.userId, plan: input.plan },
    },
  );
  if (!payload.id || !payload.checkout_url) throw new Error("Creem returned no checkout URL");
  return {
    checkoutId: payload.id,
    checkoutUrl: externalHttpsUrl(payload.checkout_url, "checkout"),
  };
}

export async function createCustomerPortal(
  env: AppEnv,
  customerId: string,
): Promise<string> {
  const payload = await creemRequest<{ customer_portal_link: string }>(
    env,
    "/v1/customers/billing",
    { customer_id: customerId },
  );
  if (!payload.customer_portal_link) throw new Error("Creem returned no portal link");
  return externalHttpsUrl(payload.customer_portal_link, "customer portal");
}

function constantTimeHexEqual(left: string, right: string): boolean {
  if (!/^[a-f0-9]{64}$/i.test(left) || !/^[a-f0-9]{64}$/i.test(right)) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index++) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
}

export async function verifyCreemWebhook(
  rawBody: string,
  signature: string | null,
  secret: string,
): Promise<boolean> {
  if (!signature || !secret) return false;
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const digest = await crypto.subtle.sign("HMAC", key, encoder.encode(rawBody));
  const expected = [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
  return constantTimeHexEqual(expected, signature.trim());
}

export function planFromProduct(env: AppEnv, productId: string | null): PaidPlan | null {
  if (productId && productId === env.CREEM_PRODUCT_MONTHLY) return "monthly";
  if (productId && productId === env.CREEM_PRODUCT_ANNUAL) return "annual";
  return null;
}

export function checkoutPlanFromProduct(env: AppEnv, productId: string | null): CheckoutPlan | null {
  const subscriptionPlan = planFromProduct(env, productId);
  if (subscriptionPlan) return subscriptionPlan;
  if (productId && productId === env.CREEM_PRODUCT_CREDITS) return "credits_200";
  return null;
}

export function isProductionDashboardTestEvent(env: AppEnv, value: unknown): boolean {
  if (env.CREEM_MODE !== "prod" || !value || typeof value !== "object") return false;
  return (value as Record<string, unknown>).mode === "test";
}

export function fallbackPeriodEnd(plan: PaidPlan, now = new Date()): string {
  const end = new Date(now);
  const originalDay = end.getUTCDate();
  const months = plan === "annual" ? 12 : 1;
  end.setUTCDate(1);
  end.setUTCMonth(end.getUTCMonth() + months);
  const lastDay = new Date(
    Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + 1, 0),
  ).getUTCDate();
  end.setUTCDate(Math.min(originalDay, lastDay));
  return end.toISOString();
}
