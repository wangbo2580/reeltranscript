import { getEnv, intVar } from "@/server/env";
import { clientIp, errorJson, json } from "@/server/http";
import { reserveFreeSlot, refundDaily } from "@/server/ratelimit";
import { resolveMediaUrl, MediaResolveError } from "@/server/media";
import { transcribe, TranscribeError } from "@/server/funasr";
import { currentUser, isPro } from "@/server/auth";
import {
  freeDailyLimitOutcome,
  freeDurationOutcome,
  freeTierLimits,
} from "@/server/quota";
import {
  billableDurationSeconds,
  PRO_MONTHLY_MINUTE_LIMIT,
  refundProMonthly,
  releaseProDuration,
  reserveProDuration,
  reserveProMonthly,
  type ProReservation,
} from "@/server/usage";
import { isOwnedLiveUpload, removeUpload, uploadOwnerHash } from "@/server/uploads";
import { classifyDuration } from "@/lib/duration";
import { parseSocialUrl } from "@/lib/media-url";
import { parseFunnelAttribution } from "@/lib/funnel-attribution";
import {
  recordFunnelEvent,
  recordMetricSafely,
  recordTranscriptionAttempt,
  recordTranscriptionSuccess,
  type MetricPlatform,
  type MetricProvider,
} from "@/server/metrics";
import {
  billableCreditMinutes,
  consumeCreditReservation,
  getCreditSummary,
  releaseCreditReservation,
  reserveCreditMinutes,
  type CreditReservation,
} from "@/server/credits";

export const dynamic = "force-dynamic";

// Uploaded-file keys written by /api/upload (UUID.ext). Must match /files/[key].
const FILE_KEY_RE = /^[0-9a-f-]{36}\.(mp3|m4a|aac|wav|ogg)$/i;

export async function POST(req: Request): Promise<Response> {
  const env = getEnv();

  // 1. Parse + validate input — accepts a social URL OR an uploaded fileKey
  //    (from /tools/mp3-to-text). Exactly one is required.
  const body = (await req.json().catch(() => null)) as {
    url?: string;
    fileKey?: string;
    durationSec?: number;
    workflowMode?: "single" | "batch";
    useCredits?: boolean;
    attribution?: unknown;
  } | null;
  const url = body?.url?.trim();
  const fileKey = body?.fileKey?.trim();
  if (!url && !fileKey) return errorJson("Please provide a video URL or audio file.", 400);
  if (fileKey && !FILE_KEY_RE.test(fileKey)) return errorJson("Invalid upload reference.", 400);
  const parsedUrl = url ? parseSocialUrl(url) : null;
  if (url && !parsedUrl) {
    return errorJson("Unsupported link. Paste a TikTok, Instagram, or Facebook video URL.", 400, {
      stage: "resolver",
      reason: "invalid_source",
    });
  }

  // 2. Logged-in Pro user? (Pro = 300 jobs + 900 total minutes/month;
  //    each item can be up to 60 minutes. Free = anonymous IP.)
  const user = await currentUser(req, env);
  const pro = user ? isPro(user) : false;
  const ip = clientIp(req);
  const workflowMode = body?.workflowMode === "batch" ? "batch" : "single";
  const attribution = parseFunnelAttribution(body?.attribution);
  const loginState = user ? "signed_in" : "anonymous";
  const requestedPlatform: MetricPlatform = fileKey ? "upload" : parsedUrl!.platform;
  const startedAt = Date.now();
  let metricPlatform: MetricPlatform = requestedPlatform;
  let metricProvider: MetricProvider | "unknown" = fileKey ? "upload" : "unknown";
  let mediaKind: "video" | "audio" | "upload" | "unknown" = fileKey ? "upload" : "unknown";
  const observeFunnel = (
    event: Parameters<typeof recordFunnelEvent>[1]["event"],
    outcome: Parameters<typeof recordFunnelEvent>[1]["outcome"],
    reason?: string,
    durationMs?: number,
  ) =>
    recordMetricSafely(
      recordFunnelEvent(env, {
        platform: metricPlatform,
        provider: metricProvider,
        loginState,
        workflowMode,
        event,
        outcome,
        reason,
        durationMs,
        attribution,
      }),
      `funnel:${event}:${metricPlatform}:${metricProvider}:${workflowMode}`,
    );
  await observeFunnel("transcript_submit", "started");

  if (workflowMode === "batch" && !pro) {
    await observeFunnel("transcription_failed", "failed", "batch_pro_required");
    return errorJson("Batch processing is included with Pro, not one-time minute credits.", 402, {
      stage: "quota",
      reason: "batch_pro_required",
      upgradeEligible: true,
    });
  }

  const creditRequested = body?.useCredits === true && !pro;
  if (creditRequested && !user) {
    await observeFunnel("transcription_failed", "failed", "auth_required");
    return errorJson("Sign in to use your minute credits.", 401, {
      stage: "quota",
      reason: "auth_required",
    });
  }

  if (fileKey) {
    const ownerHash = await uploadOwnerHash(env, { userId: user?.id, ip });
    if (!(await isOwnedLiveUpload(env, fileKey, ownerHash))) {
      return errorJson("Upload not found or expired.", 404);
    }
  }

  // 3. Reserve a slot
  let proReservation: ProReservation | null = null;
  let reservedProSeconds = 0;
  let creditReservation: CreditReservation | null = null;
  let creditRequired = creditRequested;
  let freeReserved = false;
  if (pro) {
    proReservation = await reserveProMonthly(env, user!.id);
    if (!proReservation) {
      await observeFunnel("transcription_failed", "failed", "monthly_job_limit");
      return errorJson("You've used all 300 Pro transcripts this month.", 429, {
        stage: "quota",
        reason: "monthly_job_limit",
      });
    }
  } else if (creditRequired) {
    const credits = await getCreditSummary(env, user!.id);
    if (credits.availableMinutes <= 0) {
      await observeFunnel("transcription_failed", "failed", "credit_balance_insufficient");
      return errorJson("No minute credits are available for this transcript.", 402, {
        stage: "quota",
        reason: "credit_balance_insufficient",
        creditPackEligible: true,
      });
    }
  } else {
    const decision = await reserveFreeSlot(env, ip);
    if (!decision.ok) {
      if (decision.reason === "daily" && user) {
        // Signed-in free users fall back to paid minute credits (credits.ts)
        // instead of being blocked by the free daily cap.
        const credits = await getCreditSummary(env, user.id);
        if (credits.availableMinutes > 0) {
          creditRequired = true;
        } else {
          await observeFunnel("transcription_failed", "failed", "free_daily_limit");
          const outcome = freeDailyLimitOutcome(decision.dailyLimit);
          return errorJson(outcome.message, outcome.status, outcome.details);
        }
      } else if (decision.reason === "abuse") {
        await observeFunnel("transcription_failed", "failed", "rate_limit");
        return errorJson("Too many requests. Please slow down and try again shortly.", 429, {
          stage: "quota",
          reason: "rate_limit",
        });
      } else {
        // Fourth-plus free transcription of the UTC day — structured upgrade
        // response pointing at the pricing page.
        await observeFunnel("transcription_failed", "failed", "free_daily_limit");
        const outcome = freeDailyLimitOutcome(decision.dailyLimit);
        return errorJson(outcome.message, outcome.status, outcome.details);
      }
    } else {
      freeReserved = true;
    }
  }

  let refunded = false;
  const refund = async () => {
    if (refunded) return;
    if (creditReservation) {
      await releaseCreditReservation(env, creditReservation);
    } else if (pro && proReservation) {
      await refundProMonthly(env, user!.id, proReservation, reservedProSeconds);
    } else if (freeReserved) {
      await refundDaily(env, ip);
    }
    refunded = true;
  };
  const quotaProtected = (message: string) =>
    `${message} This failed attempt was not counted against your allowance.`;
  // Uploaded files are temporary — always remove them once we're done.
  const cleanup = async () => {
    if (fileKey) await removeUpload(env, fileKey).catch(() => {});
  };

  try {
    // 4. Resolve the media URL.
    //    - social URL → resolveMediaUrl (yt-dlp replacement), duration usually known
    //    - uploaded file → /files/{key} (ASR provider fetches it), duration from client
    let mediaUrl: string;
    let knownDuration: number | undefined;
    if (fileKey) {
      mediaUrl = `${env.APP_ORIGIN}/files/${fileKey}`;
      metricPlatform = "upload";
      metricProvider = "upload";
      knownDuration =
        typeof body?.durationSec === "number" && body.durationSec > 0
          ? body.durationSec
          : undefined;
    } else {
      const media = await resolveMediaUrl(env, url!);
      mediaUrl = media.mediaUrl;
      metricPlatform = media.platform;
      metricProvider = media.provider;
      mediaKind = media.mediaKind ?? "unknown";
      console.info("media resolved", { platform: media.platform, provider: media.provider });
      knownDuration =
        typeof media.durationSec === "number" && media.durationSec > 0
          ? media.durationSec
          : undefined;
    }
    await observeFunnel("resolver_succeeded", "succeeded");

    // 5. Length gate (cheap reject before paying for ASR, when duration is known).
    //    For uploads, duration is client-reported (advisory); the post-ASR
    //    hard-cap below is the authoritative enforcement.
    const { maxDurationSec: freeMax } = freeTierLimits(env);
    const hardMax = intVar(env.HARD_MAX_DURATION_SEC, 3600);
    if (typeof knownDuration === "number") {
      if (knownDuration > hardMax) {
        await refund();
        await cleanup();
        await observeFunnel("transcription_failed", "failed", "hard_duration_limit");
        return errorJson(quotaProtected("This file is too long (max 60 minutes)."), 400, {
          stage: "duration_gate",
          reason: "hard_duration_limit",
        });
      }
      if (!pro && knownDuration > freeMax) {
        if (user) {
          // Signed-in users pay with minute credits for longer files instead of
          // being blocked by the free duration cap.
          creditRequired = true;
        } else {
          await refund();
          await cleanup();
          await observeFunnel("transcription_failed", "failed", "free_duration_limit");
          const outcome = freeDurationOutcome(freeMax);
          return errorJson(quotaProtected(outcome.message), outcome.status, outcome.details);
        }
      }
    }

    if (!pro && creditRequired) {
      const requestedMinutes = billableCreditMinutes(knownDuration ?? hardMax);
      creditReservation = await reserveCreditMinutes(env, user!.id, requestedMinutes);
      if (!creditReservation) {
        await refund();
        await cleanup();
        await observeFunnel("transcription_failed", "failed", "credit_balance_insufficient");
        return errorJson(
          quotaProtected(`You need ${requestedMinutes} minute credits for this transcript.`),
          402,
          {
            stage: "quota",
            reason: "credit_balance_insufficient",
            creditPackEligible: true,
          },
        );
      }
      if (freeReserved) {
        await refundDaily(env, ip);
        freeReserved = false;
      }
    }

    // 6. Reserve the Pro minute budget before paying for ASR. If the resolver
    //    cannot report duration, reserve the 60-minute hard maximum and release
    //    the unused portion after ASR returns an authoritative duration.
    if (pro && proReservation) {
      const requestedSeconds = knownDuration ?? hardMax;
      const reserved = await reserveProDuration(
        env,
        user!.id,
        proReservation,
        requestedSeconds,
      );
      if (reserved === null) {
        await refund();
        await cleanup();
        await observeFunnel("transcription_failed", "failed", "monthly_minute_limit");
        return errorJson(
          quotaProtected(
            `You've used all ${PRO_MONTHLY_MINUTE_LIMIT} Pro transcription minutes this month.`,
          ),
          429,
          { stage: "quota", reason: "monthly_minute_limit" },
        );
      }
      reservedProSeconds += reserved;
    }

    await recordMetricSafely(
      recordTranscriptionAttempt(env, {
        platform: metricPlatform,
        provider: metricProvider,
      }),
      `transcription_attempt:${metricPlatform}:${metricProvider}`,
    );

    // 7. Transcribe (Aliyun Fun-ASR, async submit + poll)
    await observeFunnel("transcription_started", "started");
    const result = await transcribe(env, mediaUrl);

    // 8. Authoritative post-ASR gate. Use the largest provider/segment signal
    // so a short client-reported duration cannot bypass the cost caps.
    const verdict = classifyDuration({
      pro: pro || Boolean(creditReservation) || Boolean(user && workflowMode === "single"),
      reportedSec: result.durationSec,
      segments: result.segments,
      freeMax,
      hardMax,
    });
    if (!verdict.ok) {
      await refund();
      await cleanup();
      const freeDurationRejection = !pro && verdict.reason === "free_max";
      const reason = freeDurationRejection
        ? "post_asr_free_duration_limit"
        : verdict.reason === "hard_max"
          ? "post_asr_hard_duration_limit"
          : "post_asr_duration_unknown";
      await observeFunnel("transcription_failed", "failed", reason);
      const outcome = freeDurationRejection ? freeDurationOutcome(freeMax) : null;
      return errorJson(
        quotaProtected(outcome ? outcome.message : verdict.message),
        verdict.status,
        {
          stage: "duration_gate",
          reason: outcome ? outcome.details.reason : reason,
          upgradeUrl: outcome ? outcome.details.upgradeUrl : undefined,
          maxDurationSec: outcome ? outcome.details.maxDurationSec : undefined,
          upgradeEligible: freeDurationRejection,
          creditPackEligible: freeDurationRejection,
        },
      );
    }

    if (!pro && !creditReservation && verdict.durationSec > freeMax) {
      const requestedMinutes = billableCreditMinutes(verdict.durationSec);
      creditReservation = user
        ? await reserveCreditMinutes(env, user.id, requestedMinutes)
        : null;
      if (!creditReservation) {
        await refund();
        await cleanup();
        await observeFunnel("transcription_failed", "failed", "credit_balance_insufficient");
        return errorJson(
          quotaProtected(`This transcript needs ${requestedMinutes} minute credits.`),
          402,
          {
            stage: "quota",
            reason: "credit_balance_insufficient",
            creditPackEligible: true,
          },
        );
      }
      if (freeReserved) {
        await refundDaily(env, ip);
        freeReserved = false;
      }
    }

    if (pro && proReservation) {
      const actualSeconds = billableDurationSeconds(verdict.durationSec);
      if (actualSeconds > reservedProSeconds) {
        const additional = await reserveProDuration(
          env,
          user!.id,
          proReservation,
          actualSeconds - reservedProSeconds,
        );
        if (additional === null) {
          await refund();
          await cleanup();
          await observeFunnel("transcription_failed", "failed", "monthly_minute_limit");
          return errorJson(
            quotaProtected(
              `This transcript would exceed your ${PRO_MONTHLY_MINUTE_LIMIT}-minute monthly Pro allowance.`,
            ),
            429,
            { stage: "quota", reason: "monthly_minute_limit" },
          );
        }
        reservedProSeconds += additional;
      } else if (actualSeconds < reservedProSeconds) {
        await releaseProDuration(
          env,
          user!.id,
          proReservation,
          reservedProSeconds - actualSeconds,
        );
        reservedProSeconds = actualSeconds;
      }
    }


    let creditJobId: string | null = null;
    if (creditReservation) {
      const actualMinutes = billableCreditMinutes(verdict.durationSec);
      const consumed = await consumeCreditReservation(env, creditReservation, actualMinutes);
      if (!consumed) {
        await refund();
        await cleanup();
        await observeFunnel("transcription_failed", "failed", "credit_balance_insufficient");
        return errorJson(
          quotaProtected("Your minute balance changed before this transcript could be finalized."),
          409,
          { stage: "quota", reason: "credit_balance_insufficient", creditPackEligible: true },
        );
      }
      creditJobId = consumed.creditJobId;
    }

    await recordMetricSafely(
      recordTranscriptionSuccess(
        env,
        { platform: metricPlatform, provider: metricProvider },
        verdict.durationSec,
      ),
      `transcription_success:${metricPlatform}:${metricProvider}`,
    );
    await observeFunnel(
      "transcription_completed",
      "succeeded",
      undefined,
      Date.now() - startedAt,
    );

    await cleanup();

    // 9. Return — matches TranscribeTool.tsx contract. We store nothing.
    return json({
      transcript: result.transcript,
      language: result.language,
      timestamps: result.segments,
      durationSec: verdict.durationSec,
      creditJobId,
      telemetry: {
        platform: metricPlatform,
        provider: metricProvider,
        workflowMode,
      },
    });
  } catch (err) {
    await refund(); // failed jobs must not burn the user's quota
    await cleanup();
    if (err instanceof MediaResolveError) {
      await observeFunnel("resolver_failed", "failed", err.reason);
      return errorJson(quotaProtected(err.message), err.status, {
        stage: "resolver",
        reason: err.reason,
      });
    }
    if (err instanceof TranscribeError) {
      const reference = crypto.randomUUID();
      console.error("transcription_failure", {
        reference,
        reason: err.reason,
        phase: err.phase,
        upstreamStatus: err.upstreamStatus,
        providerCode: err.providerCode,
        providerHint: err.providerHint,
        mediaKind,
      });
      await observeFunnel("transcription_failed", "failed", err.reason);
      return errorJson(quotaProtected(`${err.message} Support reference: ${reference}.`), err.status, {
        stage: "transcription",
        reason: err.reason,
        reference,
      });
    }
    console.error("transcribe error", { reason: "server_error" });
    await observeFunnel("transcription_failed", "failed", "server_error");
    return errorJson(
      quotaProtected("Transcription failed. Please try another file or link."),
      500,
      {
      stage: "transcription",
      reason: "server_error",
      },
    );
  }
}
