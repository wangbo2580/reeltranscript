import type { AppEnv } from "./env";

export type MetricPlatform = "tiktok" | "instagram" | "facebook" | "upload";
export type MetricProvider = "tikwm" | "rapidapi" | "upload";

type MetricDimension = {
  platform: MetricPlatform;
  provider: MetricProvider;
};

function day(): string {
  return new Date().toISOString().slice(0, 10);
}

async function increment(
  env: AppEnv,
  dimension: MetricDimension,
  column:
    | "resolver_attempts"
    | "resolver_successes"
    | "transcription_attempts"
    | "transcription_successes",
  durationSeconds = 0,
): Promise<void> {
  const duration = Math.max(0, Math.ceil(durationSeconds));
  await env.DB.prepare(
    `INSERT INTO operational_metrics
       (day, platform, provider, ${column}, duration_seconds, updated_at)
     VALUES (?1, ?2, ?3, 1, ?4, CURRENT_TIMESTAMP)
     ON CONFLICT(day, platform, provider) DO UPDATE SET
       ${column} = ${column} + 1,
       duration_seconds = duration_seconds + excluded.duration_seconds,
       updated_at = CURRENT_TIMESTAMP`,
  )
    .bind(day(), dimension.platform, dimension.provider, duration)
    .run();
}

export function recordResolverAttempt(
  env: AppEnv,
  dimension: MetricDimension,
): Promise<void> {
  return increment(env, dimension, "resolver_attempts");
}

export function recordResolverSuccess(
  env: AppEnv,
  dimension: MetricDimension,
): Promise<void> {
  return increment(env, dimension, "resolver_successes");
}

export function recordTranscriptionAttempt(
  env: AppEnv,
  dimension: MetricDimension,
): Promise<void> {
  return increment(env, dimension, "transcription_attempts");
}

export function recordTranscriptionSuccess(
  env: AppEnv,
  dimension: MetricDimension,
  durationSeconds: number,
): Promise<void> {
  return increment(env, dimension, "transcription_successes", durationSeconds);
}

export async function recordMetricSafely(
  operation: Promise<void>,
  label: string,
): Promise<void> {
  try {
    await operation;
  } catch (error) {
    // Metrics must never make a customer request fail.
    console.error("operational metric write failed", { label, error });
  }
}
