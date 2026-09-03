import type { AppEnv } from "./env";

export type MetricPlatform = "tiktok" | "instagram" | "facebook" | "upload";
export type MetricProvider = "tikwm" | "rapidapi" | "upload";
export type FunnelProvider = MetricProvider | "qwen_mt" | "unknown";
export type FunnelEvent =
  | "transcript_submit"
  | "resolver_succeeded"
  | "resolver_failed"
  | "transcription_started"
  | "transcription_completed"
  | "transcription_failed"
  | "translation_started"
  | "translation_completed"
  | "translation_failed";

export type FunnelMetric = {
  platform: MetricPlatform;
  provider: FunnelProvider;
  loginState: "anonymous" | "signed_in";
  workflowMode: "single" | "batch";
  event: FunnelEvent;
  outcome: "started" | "succeeded" | "failed";
  reason?: string;
  durationMs?: number;
};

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

export async function recordFunnelEvent(env: AppEnv, metric: FunnelMetric): Promise<void> {
  const reason = (metric.reason ?? "none").replace(/[^a-z0-9_~-]/gi, "_").slice(0, 64);
  const durationMs = Math.max(0, Math.ceil(metric.durationMs ?? 0));
  await env.DB.prepare(
    `INSERT INTO operational_funnel
       (day, platform, provider, login_state, workflow_mode, event, outcome, reason,
        event_count, duration_ms, updated_at)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, 1, ?9, CURRENT_TIMESTAMP)
     ON CONFLICT(day, platform, provider, login_state, workflow_mode, event, outcome, reason)
     DO UPDATE SET
       event_count = event_count + 1,
       duration_ms = duration_ms + excluded.duration_ms,
       updated_at = CURRENT_TIMESTAMP`,
  )
    .bind(
      day(),
      metric.platform,
      metric.provider,
      metric.loginState,
      metric.workflowMode,
      metric.event,
      metric.outcome,
      reason,
      durationMs,
    )
    .run();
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
