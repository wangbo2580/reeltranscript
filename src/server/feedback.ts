import {
  FEEDBACK_CATEGORIES,
  FEEDBACK_REASONS,
  FEEDBACK_FREQUENCIES,
  FEEDBACK_VALUE_SIGNALS,
  type FeedbackCategory,
  type FeedbackFrequency,
  type FeedbackPayload,
  type FeedbackPlatform,
  type FeedbackReason,
  type FeedbackValueSignal,
  type FeedbackSentiment,
  type FeedbackWorkflowMode,
} from "@/lib/feedback";

const categories = new Set<string>(FEEDBACK_CATEGORIES);
const reasons = new Set<string>(FEEDBACK_REASONS);
const frequencies = new Set<string>(FEEDBACK_FREQUENCIES);
const valueSignals = new Set<string>(FEEDBACK_VALUE_SIGNALS);
const sources = new Set(["global_button", "transcript_result", "translation_result", "account"]);
const workflows = new Set(["single", "batch", "account", "site"]);
const platforms = new Set(["tiktok", "instagram", "facebook", "upload", "unknown"]);

export type ParsedFeedback = {
  category: FeedbackCategory;
  sentiment: FeedbackSentiment | null;
  reason: FeedbackReason | null;
  message: string | null;
  email: string | null;
  followUpConsent: boolean;
  useAccountEmail: boolean;
  usageFrequency: FeedbackFrequency | null;
  valueSignal: FeedbackValueSignal | null;
  website: string;
  context: {
    source: FeedbackPayload["context"]["source"];
    pagePath: string;
    workflowMode: FeedbackWorkflowMode;
    platform: FeedbackPlatform;
    locale: string | null;
    viewport: string | null;
  };
};

export type FeedbackParseResult =
  | { ok: true; value: ParsedFeedback }
  | { ok: false; error: string };

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function cleanToken(value: unknown, allowed: Set<string>, fallback: string): string {
  return typeof value === "string" && allowed.has(value) ? value : fallback;
}

function cleanPagePath(value: unknown): string {
  if (typeof value !== "string") return "/";
  const path = value.trim().split(/[?#]/, 1)[0];
  return path.startsWith("/") && !path.startsWith("//") ? path.slice(0, 180) || "/" : "/";
}

function cleanOptional(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const cleaned = value.trim().slice(0, max);
  return cleaned || null;
}

export function parseFeedbackInput(input: unknown): FeedbackParseResult {
  const body = record(input);
  const context = record(body?.context);
  if (!body || !context) return { ok: false, error: "Invalid feedback payload." };

  const category = cleanToken(body.category, categories, "");
  if (!category) return { ok: false, error: "Choose what your feedback is about." };

  const sentiment = body.sentiment === 1 || body.sentiment === -1
    ? (body.sentiment as FeedbackSentiment)
    : null;
  const reason = cleanToken(body.reason, reasons, "") || null;
  const message = cleanOptional(body.message, 2_000);
  const email = cleanOptional(body.email, 320);
  const followUpConsent = body.followUpConsent === true;
  const useAccountEmail = body.useAccountEmail === true;
  const website = typeof body.website === "string" ? body.website.trim().slice(0, 200) : "";

  if (!sentiment && !message) {
    return { ok: false, error: "Add a short note before sending." };
  }
  if (typeof body.message === "string" && body.message.trim().length > 2_000) {
    return { ok: false, error: "Keep feedback under 2,000 characters." };
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "Enter a valid email address or leave it blank." };
  }
  if (useAccountEmail && !followUpConsent) {
    return { ok: false, error: "Account email requires follow-up consent." };
  }
  if (followUpConsent && !email && !useAccountEmail) {
    return { ok: false, error: "Add an email so we can follow up." };
  }

  return {
    ok: true,
    value: {
      category: category as FeedbackCategory,
      sentiment,
      reason: reason as FeedbackReason | null,
      message,
      email: followUpConsent ? email : null,
      followUpConsent,
      useAccountEmail,
      usageFrequency: cleanToken(body.usageFrequency, frequencies, "") as FeedbackFrequency || null,
      valueSignal: cleanToken(body.valueSignal, valueSignals, "") as FeedbackValueSignal || null,
      website,
      context: {
        source: cleanToken(context.source, sources, "global_button") as ParsedFeedback["context"]["source"],
        pagePath: cleanPagePath(context.pagePath),
        workflowMode: cleanToken(context.workflowMode, workflows, "site") as FeedbackWorkflowMode,
        platform: cleanToken(context.platform, platforms, "unknown") as FeedbackPlatform,
        locale: cleanOptional(context.locale, 20),
        viewport: cleanOptional(context.viewport, 30),
      },
    },
  };
}
