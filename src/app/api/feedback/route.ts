import { currentUser, isPro } from "@/server/auth";
import { getEnv } from "@/server/env";
import { parseFeedbackInput } from "@/server/feedback";
import { clientIp, errorJson, hmacSha256Hex, json } from "@/server/http";
import { recordFunnelEvent, recordMetricSafely } from "@/server/metrics";

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 12_000;
const MAX_PER_HOUR = 8;
const CANCELLATION_REASONS = new Set([
  "not_using_enough",
  "temporary_project_finished",
  "missing_feature",
  "quality_or_reliability",
  "price_or_value",
  "other",
]);

function slackSafe(value: string): string {
  return value.replaceAll("&", "＆").replaceAll("<", "‹").replaceAll(">", "›").replaceAll("@", "＠");
}

async function notifySlack(webhookUrl: string | undefined, value: ReturnType<typeof parseFeedbackInput>): Promise<void> {
  if (!webhookUrl || !value.ok) return;
  const feedback = value.value;
  const text = [
    "New ReelTranscript feedback",
    `Category: ${feedback.category}`,
    feedback.message ? `Request: ${slackSafe(feedback.message)}` : null,
    feedback.usageFrequency ? `Frequency: ${feedback.usageFrequency}` : null,
    feedback.valueSignal ? `Value: ${feedback.valueSignal}` : null,
    feedback.followUpConsent ? `Follow-up: yes (${slackSafe(feedback.email || "")})` : "Follow-up: no",
    `Page: ${feedback.context.pagePath}`,
  ].filter(Boolean).join("\n");
  try {
    await fetch(webhookUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text }),
    });
  } catch (error) {
    console.error("feedback notification failed", error);
  }
}

function hourWindow(date = new Date()): string {
  return date.toISOString().slice(0, 13);
}

async function withinRateLimit(req: Request, env: ReturnType<typeof getEnv>): Promise<boolean> {
  const windowKey = `feedback:${hourWindow()}`;
  const ipHash = await hmacSha256Hex(env.RATE_LIMIT_SECRET, `${clientIp(req)}:${windowKey}`);

  await env.DB.prepare(
    `INSERT INTO feedback_rate_limit (ip_hash, window_key, count, updated_at)
     VALUES (?1, ?2, 1, CURRENT_TIMESTAMP)
     ON CONFLICT(ip_hash, window_key) DO UPDATE SET
       count = count + 1,
       updated_at = CURRENT_TIMESTAMP`,
  )
    .bind(ipHash, windowKey)
    .run();

  const row = await env.DB.prepare(
    `SELECT count FROM feedback_rate_limit WHERE ip_hash = ?1 AND window_key = ?2`,
  )
    .bind(ipHash, windowKey)
    .first<{ count: number }>();

  // Cleanup is best effort and never contains a raw IP address.
  void env.DB.prepare(
    `DELETE FROM feedback_rate_limit WHERE updated_at < datetime('now', '-2 days')`,
  ).run().catch((error) => console.error("feedback rate-limit cleanup failed", error));

  return (row?.count ?? MAX_PER_HOUR + 1) <= MAX_PER_HOUR;
}

export async function POST(req: Request): Promise<Response> {
  const contentLength = Number(req.headers.get("content-length") || "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return errorJson("Feedback is too large.", 413);
  }

  let input: unknown;
  try {
    input = await req.json();
  } catch {
    return errorJson("Invalid feedback payload.", 400);
  }

  const parsed = parseFeedbackInput(input);
  if (!parsed.ok) return errorJson(parsed.error, 400);

  // Quietly accept honeypot submissions so simple bots do not learn the rule.
  if (parsed.value.website) return json({ success: true, accepted: true });

  const env = getEnv();
  if (!(await withinRateLimit(req, env))) {
    return errorJson("Too many feedback submissions. Please try again later.", 429);
  }

  const user = await currentUser(req, env);
  const id = crypto.randomUUID();
  const plan = user ? (isPro(user) ? "pro" : "free") : "anonymous";
  const value = parsed.value;
  const replyEmail = value.followUpConsent
    ? (value.useAccountEmail ? user?.email ?? null : value.email)
    : null;
  if (value.followUpConsent && !replyEmail) {
    return errorJson("Sign in again or add a reply email so we can follow up.", 400);
  }
  const resolvedFeedback = { ...value, email: replyEmail };

  await env.DB.prepare(
    `INSERT INTO feedback_submissions
       (id, user_id, category, sentiment, reason, message, reply_email,
        follow_up_consent, follow_up_status, usage_frequency, value_signal, source,
        page_path, workflow_mode, platform, plan, locale, viewport, status)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, 'new')`,
  )
    .bind(
      id,
      user?.id ?? null,
      value.category,
      value.sentiment,
      value.reason,
      value.message,
      resolvedFeedback.email,
      value.followUpConsent ? 1 : 0,
      value.followUpConsent ? "consented" : "not_requested",
      value.usageFrequency,
      value.valueSignal,
      value.context.source,
      value.context.pagePath,
      value.context.workflowMode,
      value.context.platform,
      plan,
      value.context.locale,
      value.context.viewport,
    )
    .run();

  const isCancellationReason = Boolean(
    user
      && value.category === "account_or_billing"
      && value.context.source === "account"
      && value.reason
      && CANCELLATION_REASONS.has(value.reason),
  );
  if (isCancellationReason) {
    await recordMetricSafely(
      recordFunnelEvent(env, {
        platform: "not_applicable",
        provider: "creem",
        loginState: "signed_in",
        workflowMode: "billing",
        event: "cancellation_reason_submitted",
        outcome: "succeeded",
        reason: value.reason ?? "other",
      }),
      "cancellation_reason_submitted",
    );
  }

  await notifySlack(env.FEEDBACK_SLACK_WEBHOOK_URL, { ok: true, value: resolvedFeedback });

  return json({ success: true, id }, 201, { "cache-control": "no-store" });
}
