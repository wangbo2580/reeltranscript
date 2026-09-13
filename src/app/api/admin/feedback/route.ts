import { signedInUser } from "@/server/auth";
import { getEnv } from "@/server/env";

export const dynamic = "force-dynamic";

const STATUSES = new Set(["new", "reviewed", "planned", "shipped", "declined", "resolved", "closed"]);
const TERMINAL = new Set(["shipped", "declined", "resolved", "closed"]);
const ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const previewItems = [
  { id: "11111111-1111-4111-8111-111111111111", category: "product_idea", message: "Let me turn a transcript into three short-form hooks and keep every hook linked to its source timestamp.", email: "creator@example.com", status: "new", createdAt: "2026-09-04T05:28:00.000Z", sentiment: null, reason: null, followUpConsent: true, followUpStatus: "consented", usageFrequency: "daily", valueSignal: "would_pay", source: "global_button", pagePath: "/tiktok-script-extractor", plan: "free", context: { workflowMode: "url", platform: "tiktok", viewport: "1440x900" } },
  { id: "22222222-2222-4222-8222-222222222222", category: "service_request", message: "A weekly content-research service that groups repeated claims across competitor reels would save me hours.", email: null, status: "reviewed", createdAt: "2026-09-03T12:16:00.000Z", sentiment: null, reason: null, followUpConsent: false, followUpStatus: "not_requested", usageFrequency: "weekly", valueSignal: "regular_need", source: "global_button", pagePath: "/batch", plan: "pro", context: { workflowMode: "batch", platform: "instagram", viewport: "390x844" } },
  { id: "33333333-3333-4333-8333-333333333333", category: "transcript_quality", message: "Two speakers were merged after 00:42 and the punctuation made the quote hard to reuse.", email: null, status: "planned", createdAt: "2026-09-02T09:04:00.000Z", sentiment: -1, reason: "speaker_separation", followUpConsent: false, followUpStatus: "not_requested", usageFrequency: null, valueSignal: null, source: "result_feedback", pagePath: "/", plan: "anonymous", context: { workflowMode: "url", platform: "tiktok", viewport: "1920x1080" } },
];
const previewCheckoutReasons = [
  { reason: "payment_verification", count: 2, latestAt: "2026-09-12T16:10:00.000Z" },
  { reason: "tax_or_total", count: 1, latestAt: "2026-09-11T09:30:00.000Z" },
];

function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { "cache-control": "private, no-store, max-age=0", "x-robots-tag": "noindex, nofollow, noarchive" } });
}
function emailAllowlist(value: string | undefined): Set<string> {
  return new Set((value ?? "").split(",").map((email) => email.trim().toLowerCase()).filter(Boolean));
}
async function authorize(request: Request) {
  const env = getEnv();
  const allowed = emailAllowlist(env.FEEDBACK_ADMIN_EMAILS ?? process.env.FEEDBACK_ADMIN_EMAILS);
  if (!allowed.size) return { ok: false as const, env, status: 503, error: "Admin access is not configured." };
  const user = await signedInUser(request, env);
  if (!user?.email) return { ok: false as const, env, status: 401, error: "Sign in with the approved admin account." };
  if (!allowed.has(user.email.toLowerCase())) return { ok: false as const, env, status: 403, error: "This account is not allowed to view feedback." };
  return { ok: true as const, env };
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  if (process.env.NODE_ENV === "development" && url.searchParams.get("preview") === "1") {
    return json({ items: previewItems, checkoutReasons: previewCheckoutReasons, preview: true });
  }
  const auth = await authorize(request);
  if (!auth.ok) return json({ error: auth.error }, auth.status);
  const [result, checkoutReasonResult] = await Promise.all([
    auth.env.DB.prepare(
      `SELECT id, category, sentiment, reason, message, reply_email, follow_up_consent, follow_up_status,
              usage_frequency, value_signal, source, page_path, workflow_mode, platform, plan, locale,
              viewport, status, created_at, resolved_at
         FROM feedback_submissions ORDER BY created_at DESC LIMIT 200`,
    ).all<Record<string, unknown>>(),
    auth.env.DB.prepare(
      `SELECT abandonment_reason AS reason, COUNT(*) AS count,
              MAX(abandonment_feedback_at) AS latest_at
         FROM orders
        WHERE provider = 'creem' AND abandonment_reason IS NOT NULL
        GROUP BY abandonment_reason ORDER BY count DESC, latest_at DESC`,
    ).all<{ reason: string; count: number; latest_at: string }>(),
  ]);
  const items = (result.results ?? []).map((row) => ({
    id: row.id, category: row.category, sentiment: row.sentiment, reason: row.reason, message: row.message,
    email: row.reply_email, followUpConsent: row.follow_up_consent === 1, followUpStatus: row.follow_up_status,
    usageFrequency: row.usage_frequency, valueSignal: row.value_signal, source: row.source, pagePath: row.page_path,
    plan: row.plan, status: row.status, createdAt: row.created_at, resolvedAt: row.resolved_at,
    context: { workflowMode: row.workflow_mode, platform: row.platform, locale: row.locale, viewport: row.viewport },
  }));
  const checkoutReasons = (checkoutReasonResult.results ?? []).map((row) => ({
    reason: row.reason,
    count: row.count,
    latestAt: row.latest_at,
  }));
  return json({ items, checkoutReasons });
}

export async function PATCH(request: Request): Promise<Response> {
  const url = new URL(request.url);
  let body: unknown;
  try { body = await request.json(); } catch { return json({ error: "Invalid request." }, 400); }
  const input = body && typeof body === "object" && !Array.isArray(body) ? body as Record<string, unknown> : {};
  const id = typeof input.id === "string" ? input.id : "";
  const status = typeof input.status === "string" ? input.status : "";
  if (!ID_PATTERN.test(id) || !STATUSES.has(status)) return json({ error: "Invalid feedback update." }, 400);
  if (process.env.NODE_ENV === "development" && url.searchParams.get("preview") === "1") return json({ success: true, preview: true });
  const auth = await authorize(request);
  if (!auth.ok) return json({ error: auth.error }, auth.status);
  await auth.env.DB.prepare("UPDATE feedback_submissions SET status = ?1, resolved_at = ?2 WHERE id = ?3")
    .bind(status, TERMINAL.has(status) ? new Date().toISOString() : null, id).run();
  return json({ success: true });
}
