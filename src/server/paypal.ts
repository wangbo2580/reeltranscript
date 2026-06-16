import type { AppEnv } from "./env";

// PayPal REST via fetch (no SDK — Edge/workerd compatibility).
// Subscriptions (monthly/annual) use Billing Plans created in the dashboard;
// Lifetime uses a one-time Order. Webhook signatures are verified server-side.

function apiBase(env: AppEnv): string {
  return env.PAYPAL_ENV === "live"
    ? "https://api-m.paypal.com"
    : "https://api-m.sandbox.paypal.com";
}

export async function getAccessToken(env: AppEnv): Promise<string> {
  const creds = btoa(`${env.PAYPAL_CLIENT_ID}:${env.PAYPAL_CLIENT_SECRET}`);
  const res = await fetch(`${apiBase(env)}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${creds}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });
  const body = (await res.json().catch(() => null)) as { access_token?: string } | null;
  if (!res.ok || !body?.access_token) {
    throw new Error("PayPal auth failed");
  }
  return body.access_token;
}

/** Create a subscription; returns the approval URL to redirect the buyer to.
 *  customId carries our user id so the webhook can map the payment back. */
export async function createSubscription(
  env: AppEnv,
  planId: string,
  customId: string,
): Promise<{ subscriptionId: string; approveUrl: string }> {
  const token = await getAccessToken(env);
  const res = await fetch(`${apiBase(env)}/v1/billing/subscriptions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      plan_id: planId,
      custom_id: customId,
      application_context: {
        brand_name: "ReelTranscript",
        user_action: "SUBSCRIBE_NOW",
        return_url: `${env.APP_ORIGIN}/pro/success`,
        cancel_url: `${env.APP_ORIGIN}/#pricing`,
      },
    }),
  });
  const body = (await res.json().catch(() => null)) as {
    id?: string;
    links?: Array<{ rel: string; href: string }>;
  } | null;
  const approve = body?.links?.find((l) => l.rel === "approve")?.href;
  if (!res.ok || !body?.id || !approve) throw new Error("PayPal subscription create failed");
  return { subscriptionId: body.id, approveUrl: approve };
}

/** Create a one-time order (Lifetime); returns approval URL.
 *  customId carries our user id so the webhook can map the payment back. */
export async function createOrder(
  env: AppEnv,
  amount: string,
  customId: string,
): Promise<{ orderId: string; approveUrl: string }> {
  const token = await getAccessToken(env);
  const res = await fetch(`${apiBase(env)}/v2/checkout/orders`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [
        {
          amount: { currency_code: "USD", value: amount },
          description: "ReelTranscript Lifetime (Early Bird)",
          custom_id: customId,
        },
      ],
      application_context: {
        brand_name: "ReelTranscript",
        user_action: "PAY_NOW",
        return_url: `${env.APP_ORIGIN}/pro/success`,
        cancel_url: `${env.APP_ORIGIN}/#pricing`,
      },
    }),
  });
  const body = (await res.json().catch(() => null)) as {
    id?: string;
    links?: Array<{ rel: string; href: string }>;
  } | null;
  const approve = body?.links?.find((l) => l.rel === "approve")?.href;
  if (!res.ok || !body?.id || !approve) throw new Error("PayPal order create failed");
  return { orderId: body.id, approveUrl: approve };
}

/** Verify a webhook came from PayPal (anti-spoof). */
export async function verifyWebhook(
  env: AppEnv,
  headers: Headers,
  rawBody: string,
): Promise<boolean> {
  const token = await getAccessToken(env);
  const res = await fetch(`${apiBase(env)}/v1/notifications/verify-webhook-signature`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      transmission_id: headers.get("paypal-transmission-id"),
      transmission_time: headers.get("paypal-transmission-time"),
      cert_url: headers.get("paypal-cert-url"),
      auth_algo: headers.get("paypal-auth-algo"),
      transmission_sig: headers.get("paypal-transmission-sig"),
      webhook_id: env.PAYPAL_WEBHOOK_ID,
      webhook_event: JSON.parse(rawBody),
    }),
  });
  const body = (await res.json().catch(() => null)) as { verification_status?: string } | null;
  return body?.verification_status === "SUCCESS";
}
