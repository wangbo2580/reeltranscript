import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * Typed view of the Cloudflare bindings + vars + secrets this app uses.
 * Vars come from wrangler.jsonc; secrets are set via `wrangler secret put`
 * (and mirrored into `.dev.vars` for local dev). Keep in sync with wrangler.jsonc.
 */
export interface AppEnv {
  ASR_ROUTING?: "v2" | "legacy";
  DEEPINFRA_API_KEY?: string;
  AI?: { run(model: string, input: { audio: string; task: string; language: string }): Promise<unknown> };
  DB: D1Database;
  UPLOADS: R2Bucket; // temporary audio uploads for /tools/mp3-to-text (deleted right after ASR)

  // vars (wrangler.jsonc)
  APP_ORIGIN: string;
  FREE_DAILY_LIMIT: string;
  FREE_MAX_DURATION_SEC: string;
  HARD_MAX_DURATION_SEC: string;
  ABUSE_HOURLY_LIMIT: string;
  UPLOAD_HOURLY_LIMIT: string;
  UPLOAD_TTL_MINUTES: string;
  PRELAUNCH_OPEN_ACCESS: string;
  FUNASR_BASE_URL: string;
  FUNASR_MODEL: string;
  TRANSLATION_MODEL: string;
  FREE_TRANSLATION_DAILY_LIMIT: string;
  TRANSLATION_HOURLY_LIMIT: string;
  CREEM_MODE: string; // 'test' | 'prod'
  CREEM_PRODUCT_MONTHLY: string;
  CREEM_PRODUCT_ANNUAL: string;
  CREEM_PRODUCT_CREDITS: string;
  RAPIDAPI_MONTHLY_QUOTA: string; // resolves/month on the current RapidAPI plan; 0 disables shedding
  RAPIDAPI_CYCLE_DAY: string; // day of month the RapidAPI quota resets (subscription anniversary, 1-28)
  // secrets (wrangler secret put)
  ALIYUN_ASR_API_KEY: string;
  CREEM_API_KEY: string;
  CREEM_WEBHOOK_SECRET: string;
  RATE_LIMIT_SECRET: string;
  FEEDBACK_SLACK_WEBHOOK_URL?: string;
  FEEDBACK_ADMIN_EMAILS?: string;
  RAPIDAPI_KEY: string; // TikTok fallback plus Instagram/Facebook resolution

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
