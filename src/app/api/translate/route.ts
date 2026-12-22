import { getEnv, intVar } from "@/server/env";
import { currentUser, isPro } from "@/server/auth";
import { clientIp, errorJson, json } from "@/server/http";
import {
  refundTranslationDaily,
  reserveTranslationSlot,
} from "@/server/ratelimit";
import { recordFunnelEvent, recordMetricSafely } from "@/server/metrics";
import { checkedTrack } from "@/server/timing";
import { translateSegments, TranslationError } from "@/server/translate";
import { isTranslationLanguage } from "@/lib/translation";
import { parseFunnelAttribution } from "@/lib/funnel-attribution";
import {
  canAccessCreditJob,
  claimCreditTranslation,
  releaseCreditTranslationClaim,
} from "@/server/credits";

export const dynamic = "force-dynamic";

export async function POST(req: Request): Promise<Response> {
  const env = getEnv();
  const body = (await req.json().catch(() => null)) as {
    platform?: unknown;
    segments?: unknown;
    targetLanguage?: unknown;
    creditJobId?: unknown;
    attribution?: unknown;
  } | null;
  const user = await currentUser(req, env);
  const pro = user ? isPro(user) : false;
  const loginState = user ? "signed_in" : "anonymous";
  const attribution = parseFunnelAttribution(body?.attribution);
  // Attribution only. Entitlements are checked independently below.
  const platform = body?.platform === "instagram" ? "instagram" : "tiktok";
  const observe = (
    event: "translation_started" | "translation_completed" | "translation_failed",
    outcome: "started" | "succeeded" | "failed",
    reason?: string,
    durationMs?: number,
  ) =>
    recordMetricSafely(
      recordFunnelEvent(env, {
        platform,
        provider: "qwen_mt",
        loginState,
        workflowMode: "single",
        event,
        outcome,
        reason,
        durationMs,
        attribution,
      }),
      `funnel:${event}:${platform}:qwen_mt:single`,
    );
  const segments = checkedTrack(body?.segments);
  if (Array.isArray(body?.segments) && body.segments.length > 400) {
    return errorJson("Translate up to 400 timed segments at once.", 413, { stage: "translation", reason: "segment_limit", upgradeEligible: false });
  }
  if (!segments.length) {
    await observe("translation_failed", "failed", "invalid_segments");
    return errorJson("Timed transcript segments are required for translation.", 400, {
      stage: "translation",
      reason: "invalid_segments",
    });
  }
  if (!isTranslationLanguage(body?.targetLanguage)) {
    await observe("translation_failed", "failed", "invalid_target_language");
    return errorJson("Choose a supported target language.", 400, {
      stage: "translation",
      reason: "invalid_target_language",
    });
  }
  const creditJobId = typeof body?.creditJobId === "string" ? body.creditJobId : null;
  const creditTranslation = Boolean(
    user && !pro && (await canAccessCreditJob(env, user.id, creditJobId)),
  );
  if (!pro && creditJobId && !creditTranslation) {
    return errorJson("Sign in with the account that owns this transcript.", user ? 404 : 401,
      { reason: "credit_job_unavailable", upgradeEligible: false });
  }
  const paidTranslation = pro || creditTranslation;
  const ip = clientIp(req);
  const totalChars = segments.reduce((sum, segment) => sum + segment.text.length, 0);
  const maxChars = paidTranslation ? 80_000 : 15_000;
  if (totalChars > maxChars) {
    await observe("translation_failed", "failed", "translation_size_limit");
    return errorJson(
      paidTranslation || totalChars > 80_000
        ? "This transcript is too large to translate in one request."
        : "Free translation supports short videos. Upgrade for longer transcripts.",
      413,
      {
        stage: "translation",
        reason: "translation_size_limit",
        upgradeEligible: !paidTranslation && totalChars <= 80_000,
        creditPackEligible: false,
      },
    );
  }

  let creditClaimed = false;
  if (creditTranslation && user && creditJobId) {
    creditClaimed = await claimCreditTranslation(env, user.id, creditJobId);
    if (!creditClaimed) {
      await observe("translation_failed", "failed", "credit_translation_used");
      return errorJson("The included translation for this credit-funded transcript was already used.", 409, {
        stage: "translation",
        reason: "credit_translation_used",
      });
    }
  }
  const reservedAt = new Date();
  const decision = await reserveTranslationSlot(env, ip, paidTranslation, reservedAt);
  if (!decision.ok) {
    if (creditClaimed && user && creditJobId) {
      await releaseCreditTranslationClaim(env, user.id, creditJobId);
    }
    const reason = decision.reason === "daily" ? "daily_limit" : "rate_limit";
    await observe("translation_failed", "failed", reason);
    return errorJson(
      decision.reason === "daily"
        ? `Free translation is limited to ${decision.dailyLimit} video per day. Pro removes the daily translation limit.`
        : "Too many translation requests. Please slow down and try again shortly.",
      429,
      {
        stage: "translation",
        reason,
        upgradeEligible: reason === "daily_limit",
        creditPackEligible: false,
      },
    );
  }

  const startedAt = Date.now();
  await observe("translation_started", "started");
  try {
    const translatedSegments = await translateSegments(env, segments, body.targetLanguage);
    await observe("translation_completed", "succeeded", undefined, Date.now() - startedAt);
    return json({
      translatedSegments,
      targetLanguage: body.targetLanguage,
      provider: "qwen_mt",
      freeDailyLimit: paidTranslation ? null : intVar(env.FREE_TRANSLATION_DAILY_LIMIT, 1),
    });
  } catch (error) {
    if (!paidTranslation) await refundTranslationDaily(env, ip, reservedAt);
    if (creditClaimed && user && creditJobId) {
      await releaseCreditTranslationClaim(env, user.id, creditJobId);
    }
    const status = error instanceof TranslationError ? error.status : 500;
    const reason = status === 429
      ? "provider_rate_limit"
      : status >= 500
        ? "provider_unavailable"
        : "translation_rejected";
    await observe(
      "translation_failed",
      "failed",
      reason,
      Date.now() - startedAt,
    );
    return errorJson(
      `${
        error instanceof TranslationError
          ? error.message
          : "Translation failed. Please try again in a moment."
      } ${
        paidTranslation
          ? "This failed translation did not change your transcript or minute allowance."
          : "This failed translation was not counted against today's free translation limit."
      }`,
      status,
      { stage: "translation", reason },
    );
  }
}
