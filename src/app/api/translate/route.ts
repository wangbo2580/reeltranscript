import { getEnv, intVar } from "@/server/env";
import { currentUser, isPro } from "@/server/auth";
import { clientIp, errorJson, json } from "@/server/http";
import {
  refundTranslationDaily,
  reserveTranslationSlot,
} from "@/server/ratelimit";
import { recordFunnelEvent, recordMetricSafely } from "@/server/metrics";
import { normalizeSegments } from "@/server/srt";
import { translateSegments, TranslationError } from "@/server/translate";
import { isTranslationLanguage } from "@/lib/translation";

export const dynamic = "force-dynamic";

export async function POST(req: Request): Promise<Response> {
  const env = getEnv();
  const body = (await req.json().catch(() => null)) as {
    segments?: unknown;
    targetLanguage?: unknown;
  } | null;
  const segments = normalizeSegments(body?.segments);
  if (segments.length === 0 || segments.length > 400) {
    return errorJson("Timed transcript segments are required for translation.", 400, {
      stage: "translation",
      reason: "invalid_segments",
    });
  }
  if (!isTranslationLanguage(body?.targetLanguage)) {
    return errorJson("Choose a supported target language.", 400, {
      stage: "translation",
      reason: "invalid_target_language",
    });
  }

  const user = await currentUser(req, env);
  const pro = user ? isPro(user) : false;
  const ip = clientIp(req);
  const totalChars = segments.reduce((sum, segment) => sum + segment.text.length, 0);
  const maxChars = pro ? 80_000 : 15_000;
  if (totalChars > maxChars) {
    return errorJson(
      pro
        ? "This transcript is too large to translate in one request."
        : "Free translation supports short videos. Upgrade for longer transcripts.",
      413,
      { stage: "translation", reason: "translation_size_limit" },
    );
  }

  const decision = await reserveTranslationSlot(env, ip, pro);
  if (!decision.ok) {
    return errorJson(
      decision.reason === "daily"
        ? `Free translation is limited to ${decision.dailyLimit} video per day. Pro removes the daily translation limit.`
        : "Too many translation requests. Please slow down and try again shortly.",
      429,
      { stage: "translation", reason: decision.reason === "daily" ? "daily_limit" : "rate_limit" },
    );
  }

  const loginState = user ? "signed_in" : "anonymous";
  const observe = (
    event: "translation_started" | "translation_completed" | "translation_failed",
    outcome: "started" | "succeeded" | "failed",
    reason?: string,
    durationMs?: number,
  ) =>
    recordMetricSafely(
      recordFunnelEvent(env, {
        platform: "tiktok",
        provider: "qwen_mt",
        loginState,
        workflowMode: "single",
        event,
        outcome,
        reason,
        durationMs,
      }),
      `funnel:${event}:tiktok:qwen_mt:single`,
    );

  const startedAt = Date.now();
  await observe("translation_started", "started");
  try {
    const translatedSegments = await translateSegments(env, segments, body.targetLanguage);
    await observe("translation_completed", "succeeded", undefined, Date.now() - startedAt);
    return json({
      translatedSegments,
      targetLanguage: body.targetLanguage,
      provider: "qwen_mt",
      freeDailyLimit: pro ? null : intVar(env.FREE_TRANSLATION_DAILY_LIMIT, 1),
    });
  } catch (error) {
    if (!pro) await refundTranslationDaily(env, ip);
    const status = error instanceof TranslationError ? error.status : 500;
    await observe(
      "translation_failed",
      "failed",
      status === 429 ? "provider_rate_limit" : status >= 500 ? "provider_unavailable" : "translation_rejected",
      Date.now() - startedAt,
    );
    return errorJson(
      `${
        error instanceof TranslationError
          ? error.message
          : "Translation failed. Please try again in a moment."
      } ${
        pro
          ? "This failed translation did not change your transcript or minute allowance."
          : "This failed translation was not counted against today's free translation limit."
      }`,
      status,
      { stage: "translation", reason: status >= 500 ? "provider_unavailable" : "translation_rejected" },
    );
  }
}
