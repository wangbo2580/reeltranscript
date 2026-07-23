import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * Typed view of the Cloudflare bindings + vars + secrets this app uses.
 * Vars come from wrangler.jsonc; secrets are set via `wrangler secret put`
 * (and mirrored into `.dev.vars` for local dev). Keep in sync with wrangler.jsonc.
 */
export interface AppEnv {
  DB: D1Database;
  UPLOADS: R2Bucket; // temporary audio uploads for /tools/mp3-to-text (deleted right after ASR)

  // vars (wrangler.jsonc)
  APP_ORIGIN: string;
  FREE_DAILY_LIMIT: string;
  FREE_MAX_DURATION_SEC: string;
  HARD_MAX_DURATION_SEC: string;
  ABUSE_HOURLY_LIMIT: string;
  UPLOAD_HOURLY_LIMIT: string;
  FUNASR_BASE_URL: string;
  FUNASR_MODEL: string;
  // Creem (Merchant of Record). test|prod picks the API base; product ids and
  // the API base must never be taken from client input.
  CREEM_MODE: string; // 'test' | 'prod'
  CREEM_PRODUCT_MONTHLY: string; // Creem product id (monthly)
  CREEM_PRODUCT_ANNUAL: string; // Creem product id (annual)
  // secrets (wrangler secret put)
  ALIYUN_ASR_API_KEY: string;
  RATE_LIMIT_SECRET: string; // HMAC key for pseudonymous IP identifiers (openssl rand -hex 32)
  CREEM_API_KEY: string; // Creem secret API key (test/prod distinct)
  CREEM_WEBHOOK_SECRET: string; // HMAC key to verify creem-signature
  RAPIDAPI_KEY?: string; // optional: Instagram/Facebook media resolution

  // auth (Google OAuth + session)
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  GOOGLE_REDIRECT_URI: string; // https://reeltranscript.com/api/auth/callback/google
  SESSION_SECRET: string; // HMAC key for session cookie (openssl rand -hex 32)
}

export function getEnv(): AppEnv {
  // OpenNext exposes the Worker env here. Typed loosely by the adapter, so cast.
  return getCloudflareContext().env as unknown as AppEnv;
}

export function intVar(value: string | undefined, fallback: number): number {
  const n = Number.parseInt(value ?? "", 10);
  return Number.isFinite(n) ? n : fallback;
}
