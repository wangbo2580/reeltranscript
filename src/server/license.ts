import type { AppEnv } from "./env";

// Pro entitlement without a login system: a license key issued on PayPal payment.
// The user pastes it into the app; it travels as the `x-license-key` header and
// unlocks no-length-limit + .srt export + the 300/month Pro quota.

export const PRO_MONTHLY_LIMIT = 300;

export type License = {
  licenseKey: string;
  plan: "monthly" | "annual" | "lifetime";
  email: string | null;
  status: string;
  expiresAt: string | null;
};

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no ambiguous chars

export function generateLicenseKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  const chars = [...bytes].map((b) => ALPHABET[b % ALPHABET.length]);
  const group = (i: number) => chars.slice(i, i + 4).join("");
  return `RT-${group(0)}-${group(4)}-${group(8)}`;
}

export async function verifyLicense(env: AppEnv, key: string): Promise<License | null> {
  if (!key) return null;
  const row = await env.DB.prepare(
    `SELECT license_key, plan, email, status, expires_at
       FROM orders
      WHERE license_key = ?1 AND status = 'active'
        AND (expires_at IS NULL OR expires_at > CURRENT_TIMESTAMP)`,
  )
    .bind(key.trim())
    .first<{
      license_key: string;
      plan: License["plan"];
      email: string | null;
      status: string;
      expires_at: string | null;
    }>();
  if (!row) return null;
  return {
    licenseKey: row.license_key,
    plan: row.plan,
    email: row.email,
    status: row.status,
    expiresAt: row.expires_at,
  };
}

/** Reserve one Pro transcript against the monthly quota. Returns false if exhausted. */
export async function reserveProMonthly(env: AppEnv, key: string): Promise<boolean> {
  const month = new Date().toISOString().slice(0, 7); // YYYY-MM
  const row = await env.DB.prepare(
    `INSERT INTO license_usage (license_key, month, count) VALUES (?1, ?2, 1)
     ON CONFLICT(license_key, month) DO UPDATE SET count = count + 1
     RETURNING count`,
  )
    .bind(key, month)
    .first<{ count: number }>();
  if ((row?.count ?? 1) > PRO_MONTHLY_LIMIT) {
    await env.DB.prepare(
      `UPDATE license_usage SET count = MAX(count - 1, 0) WHERE license_key = ?1 AND month = ?2`,
    )
      .bind(key, month)
      .run();
    return false;
  }
  return true;
}

export async function refundProMonthly(env: AppEnv, key: string): Promise<void> {
  const month = new Date().toISOString().slice(0, 7);
  await env.DB.prepare(
    `UPDATE license_usage SET count = MAX(count - 1, 0) WHERE license_key = ?1 AND month = ?2`,
  )
    .bind(key, month)
    .run();
}
