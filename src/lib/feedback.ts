import { trackEvent } from "@/lib/analytics";

export const FEEDBACK_CATEGORIES = [
  "transcript_quality",
  "translation_quality",
  "product_idea",
  "service_request",
  "account_or_billing",
  "bug",
  "other",
] as const;

export const FEEDBACK_FREQUENCIES = ["once", "monthly", "weekly", "daily"] as const;
export const FEEDBACK_VALUE_SIGNALS = ["would_try", "regular_need", "would_pay"] as const;

export const FEEDBACK_REASONS = [
  "saved_time",
  "wrong_words",
  "missing_sections",
  "timestamps_off",
  "wrong_language",
  "awkward_translation",
  "meaning_changed",
  "names_or_slang",
  "not_using_enough",
  "temporary_project_finished",
  "missing_feature",
  "quality_or_reliability",
  "price_or_value",
  "other",
] as const;

export type FeedbackCategory = (typeof FEEDBACK_CATEGORIES)[number];
export type FeedbackReason = (typeof FEEDBACK_REASONS)[number];
export type FeedbackSentiment = -1 | 1;
export type FeedbackFrequency = (typeof FEEDBACK_FREQUENCIES)[number];
export type FeedbackValueSignal = (typeof FEEDBACK_VALUE_SIGNALS)[number];
export type FeedbackPlatform = "tiktok" | "instagram" | "facebook" | "upload" | "unknown";
export type FeedbackWorkflowMode = "single" | "batch" | "account" | "site";

export type FeedbackPayload = {
  category: FeedbackCategory;
  sentiment?: FeedbackSentiment;
  reason?: FeedbackReason;
  message?: string;
  email?: string;
  followUpConsent?: boolean;
  useAccountEmail?: boolean;
  usageFrequency?: FeedbackFrequency;
  valueSignal?: FeedbackValueSignal;
  website?: string;
  context: {
    source: "global_button" | "transcript_result" | "translation_result" | "account";
    pagePath?: string;
    workflowMode?: FeedbackWorkflowMode;
    platform?: FeedbackPlatform;
    locale?: string;
    viewport?: string;
  };
};

export type FeedbackSubmitResult =
  | { ok: true; id?: string }
  | { ok: false; error: string; status?: number };

export const FEEDBACK_OPEN_EVENT = "reeltranscript:open-feedback";

export type OpenFeedbackDetail = {
  category?: FeedbackCategory;
  message?: string;
  source?: FeedbackPayload["context"]["source"];
  workflowMode?: FeedbackWorkflowMode;
  platform?: FeedbackPlatform;
};

export function currentFeedbackContext(
  context: FeedbackPayload["context"],
): FeedbackPayload["context"] {
  if (typeof window === "undefined") return context;
  return {
    ...context,
    pagePath: window.location.pathname,
    locale: window.navigator.language.slice(0, 20),
    viewport: `${window.innerWidth}x${window.innerHeight}`,
  };
}

export async function submitFeedback(payload: FeedbackPayload): Promise<FeedbackSubmitResult> {
  try {
    const response = await fetch("/api/feedback", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        ...payload,
        context: currentFeedbackContext(payload.context),
      }),
    });
    const body = (await response.json().catch(() => null)) as
      | { id?: string; error?: string }
      | null;

    trackEvent(response.ok ? "feedback_submitted" : "feedback_submit_error", {
      category: payload.category,
      sentiment: payload.sentiment,
      reason: payload.reason,
      usage_frequency: payload.usageFrequency,
      value_signal: payload.valueSignal,
      follow_up_consent: Boolean(payload.followUpConsent),
      surface: payload.context.source,
      status: response.status,
    });

    if (!response.ok) {
      return {
        ok: false,
        error: body?.error || "Feedback could not be sent. Please try again.",
        status: response.status,
      };
    }
    return { ok: true, id: body?.id };
  } catch {
    trackEvent("feedback_submit_error", {
      category: payload.category,
      surface: payload.context.source,
      status: 0,
    });
    return { ok: false, error: "Feedback could not be sent. Check your connection and try again." };
  }
}

export function openFeedback(detail: OpenFeedbackDetail = {}): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<OpenFeedbackDetail>(FEEDBACK_OPEN_EVENT, { detail }));
}
