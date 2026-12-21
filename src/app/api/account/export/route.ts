import { currentUser } from "@/server/auth";
import { getBillingSummary } from "@/server/billing";
import { getEnv } from "@/server/env";
import { errorJson } from "@/server/http";
import { getCreditSummary } from "@/server/credits";

export const dynamic = "force-dynamic";

type ExportedTranscript = {
  id: string;
  source_url: string;
  platform: string;
  title: string | null;
  transcript: string;
  original_transcript: string | null;
  original_timestamps_json: string | null;
  language: string | null;
  timestamps_json: string | null;
  analysis_json: string | null;
  tags_json: string | null;
  created_at: string;
  updated_at: string;
};

type ExportedTranslationDraft = {
  saved_transcript_id: string;
  target_language: string;
  segments_json: string;
  created_at: string;
  updated_at: string;
};

type ExportedFeedback = {
  category: string;
  sentiment: number | null;
  reason: string | null;
  message: string | null;
  reply_email: string | null;
  follow_up_consent: number;
  follow_up_status: string;
  usage_frequency: string | null;
  value_signal: string | null;
  source: string;
  page_path: string;
  status: string;
  created_at: string;
  resolved_at: string | null;
};

function parseJson(value: string | null): unknown {
  if (!value) return null;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return null;
  }
}

export async function GET(req: Request): Promise<Response> {
  const env = getEnv();
  const user = await currentUser(req, env);
  if (!user) return errorJson("Please sign in to export your data.", 401);

  const [billing, credits, creditGrants, usage, library, translationDrafts, feedback, checkoutFeedback] = await Promise.all([
    getBillingSummary(env, user.id),
    getCreditSummary(env, user.id),
    env.DB.prepare(
      `SELECT purchased_minutes, remaining_minutes, status, expires_at, created_at
         FROM credit_grants WHERE user_id = ?1 ORDER BY created_at DESC`,
    )
      .bind(user.id)
      .all<{
        purchased_minutes: number;
        remaining_minutes: number;
        status: string;
        expires_at: string;
        created_at: string;
      }>(),
    env.DB.prepare(
      `SELECT month, count, duration_seconds
         FROM user_usage WHERE user_id = ?1 ORDER BY month DESC`,
    )
      .bind(user.id)
      .all<{ month: string; count: number; duration_seconds: number }>(),
    env.DB.prepare(
      `SELECT id, source_url, platform, title, transcript, original_transcript, original_timestamps_json, language, timestamps_json,
              analysis_json, tags_json, created_at, updated_at
         FROM saved_transcripts WHERE user_id = ?1 ORDER BY created_at DESC`,
    )
      .bind(user.id)
      .all<ExportedTranscript>(),
    env.DB.prepare(
      `SELECT draft.saved_transcript_id, draft.target_language, draft.segments_json,
              draft.created_at, draft.updated_at
         FROM saved_translation_drafts AS draft
         JOIN saved_transcripts AS transcript ON transcript.id = draft.saved_transcript_id
        WHERE transcript.user_id = ?1 ORDER BY draft.created_at DESC`,
    )
      .bind(user.id)
      .all<ExportedTranslationDraft>(),
    env.DB.prepare(
      `SELECT category, sentiment, reason, message, reply_email, follow_up_consent,
              follow_up_status, usage_frequency, value_signal, source, page_path,
              status, created_at, resolved_at
         FROM feedback_submissions WHERE user_id = ?1 ORDER BY created_at DESC`,
    )
      .bind(user.id)
      .all<ExportedFeedback>(),
    env.DB.prepare(
      `SELECT plan, abandonment_reason, abandonment_feedback_at
         FROM orders
        WHERE user_id = ?1 AND provider = 'creem' AND abandonment_reason IS NOT NULL
        ORDER BY abandonment_feedback_at DESC`,
    )
      .bind(user.id)
      .all<{
        plan: string;
        abandonment_reason: string;
        abandonment_feedback_at: string;
      }>(),
  ]);

  const draftsByTranscript = new Map<string, ExportedTranslationDraft[]>();
  for (const draft of translationDrafts.results) {
    const drafts = draftsByTranscript.get(draft.saved_transcript_id) ?? [];
    drafts.push(draft);
    draftsByTranscript.set(draft.saved_transcript_id, drafts);
  }

  const payload = {
    exportedAt: new Date().toISOString(),
    account: {
      email: user.email,
      name: user.name,
      plan: user.plan,
      planKind: user.plan_kind,
      planExpiresAt: user.plan_expires_at,
    },
    billing: {
      plan: billing.plan,
      status: billing.status,
      currentPeriodEnd: billing.currentPeriodEnd,
      cancelAtPeriodEnd: billing.cancelAtPeriodEnd,
    },
    credits: {
      availableMinutes: credits.availableMinutes,
      nextExpiryAt: credits.nextExpiryAt,
      grants: creditGrants.results.map((grant) => ({
        purchasedMinutes: grant.purchased_minutes,
        remainingMinutes: grant.remaining_minutes,
        status: grant.status,
        expiresAt: grant.expires_at,
        purchasedAt: grant.created_at,
      })),
    },
    usage: usage.results,
    library: library.results.map((item) => ({
      sourceUrl: item.source_url,
      platform: item.platform,
      title: item.title,
      transcript: item.transcript,
      originalTranscript: item.original_transcript ?? item.transcript,
      originalTimestamps: parseJson(item.original_timestamps_json ?? item.timestamps_json),
      language: item.language,
      timestamps: parseJson(item.timestamps_json),
      analysis: parseJson(item.analysis_json),
      tags: parseJson(item.tags_json),
      createdAt: item.created_at,
      updatedAt: item.updated_at,
      translationDrafts: (draftsByTranscript.get(item.id) ?? [])
        .map((draft) => ({
          targetLanguage: draft.target_language,
          segments: parseJson(draft.segments_json),
          createdAt: draft.created_at,
          updatedAt: draft.updated_at,
        })),
    })),
    feedback: feedback.results.map((item) => ({
      category: item.category,
      sentiment: item.sentiment,
      reason: item.reason,
      message: item.message,
      replyEmail: item.reply_email,
      followUpConsent: item.follow_up_consent === 1,
      followUpStatus: item.follow_up_status,
      usageFrequency: item.usage_frequency,
      valueSignal: item.value_signal,
      source: item.source,
      pagePath: item.page_path,
      status: item.status,
      createdAt: item.created_at,
      resolvedAt: item.resolved_at,
    })),
    checkoutFeedback: checkoutFeedback.results.map((item) => ({
      plan: item.plan,
      reason: item.abandonment_reason,
      submittedAt: item.abandonment_feedback_at,
    })),
  };

  const date = new Date().toISOString().slice(0, 10);
  return new Response(JSON.stringify(payload, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="reeltranscript-data-${date}.json"`,
      "cache-control": "private, no-store",
    },
  });
}
