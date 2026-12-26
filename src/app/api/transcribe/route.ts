import { jobStream } from "@/server/job-stream";
import { PROGRESS_FORMAT, type ReportStage } from "@/lib/job-progress";
import { readPreview } from "@/server/media-ticket";
import { saveTranscript } from "@/server/save-transcript";
import { analyzeTranscript } from "@/lib/script-analysis";
import type { ProviderTiming } from "@/server/funasr";
import { getEnv, intVar } from "@/server/env";
import { clientIp, errorJson, json } from "@/server/http";
import { reserveFreeSlot, refundDaily } from "@/server/ratelimit";
import { resolveMediaUrl, MediaResolveError } from "@/server/media";
import { routeAsr } from "@/server/asr-router";
import { resetAt } from "@/server/allowance";
import { operationKey, receiptStatus, runOnce } from "@/server/receipts";
import { TranscribeError } from "@/server/funasr";
import { currentUser, isPro } from "@/server/auth";
import {
  freeDailyLimitOutcome,
  freeDurationOutcome,
  freeTierLimits,
} from "@/server/quota";
import {
  billableDurationSeconds,
  PRO_MONTHLY_MINUTE_LIMIT,
  PRO_MONTHLY_SECOND_LIMIT,
  PRO_MONTHLY_LIMIT,
  monthlyUsed,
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
    ticket?: string;
    saveToLibrary?: boolean;
    url?: string;
    fileKey?: string;
    durationSec?: number;
    workflowMode?: "single" | "batch";
    useCredits?: boolean;
    confirmedMinutes?: number;
    batchSize?: number;
    languageHint?: string;
    complexAudio?: boolean;
    subtitles?: boolean;
    requestId?: string;
    attribution?: unknown;
  } | null;
  const url = typeof body?.url === "string" ? body.url.trim() : "";
  const fileKey = typeof body?.fileKey === "string" ? body.fileKey.trim() : "";
  if (url && fileKey) return errorJson("Choose one source.", 400);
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
  const subscriber = user ? isPro(user) : false;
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
  const creditRequested = body?.useCredits === true;
  if (creditRequested && !user) return errorJson("Sign in to use credits.", 401, { reason: "auth_required" });
  const size = body?.batchSize;
  if (workflowMode === "batch" && (!Number.isInteger(size) || size! < 2 || size! > (subscriber ? 10 : 3))) {
    return errorJson("Select a smaller group of sources.", subscriber ? 400 : 402, {
      stage: "quota", reason: "batch_limit", batchLimit: subscriber ? 10 : 3,
      upgradeEligible: !subscriber && !!size && size > 3 && size <= 10,
    });
  }
  const ceiling = body?.confirmedMinutes;
  if (creditRequested && (!Number.isSafeInteger(ceiling) || ceiling! < 1 || ceiling! > 60)) {
    return errorJson("Confirm the maximum minutes for this item.", 409, { reason: "credit_confirmation_required" });
  }
  const requestId = body?.requestId;
  if ((env.ASR_ROUTING === "v2" || creditRequested || workflowMode === "batch" || requestId !== undefined) &&
      (typeof requestId !== "string" || !REQUEST_ID.test(requestId))) {
    return errorJson("Provide a unique request ID.", 400, { reason: "request_id_required" });
  }

  const execute = async (report: ReportStage): Promise<Response> => {
    await observeFunnel("transcript_submit", "started");
    const pro = subscriber && !creditRequested;
    if (subscriber && creditRequested && workflowMode !== "single") {
      return errorJson("Pro can only use minute credits for single items.", 409, { reason: "single_only" });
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
    const reservedAt = new Date();
    let freeReserved = false;
    if (pro) {
      proReservation = await reserveProMonthly(env, user!.id);
      if (!proReservation) {
        await observeFunnel("transcription_failed", "failed", "monthly_job_limit");
        return errorJson("You've used all 300 Pro transcripts this month.", 429, {
          stage: "quota",
          reason: "monthly_job_limit", resetAt: resetAt("month"), upgradeEligible: false,
        });
      }
    } else if (creditRequested) {
      const credits = await getCreditSummary(env, user!.id);
      if (credits.availableMinutes < ceiling!) {
        await observeFunnel("transcription_failed", "failed", "credit_balance_insufficient");
        return errorJson("No minute credits are available for this transcript.", 402, {
          stage: "quota",
          reason: "credit_balance_insufficient",
          creditPackEligible: !subscriber,
        });
      }
    } else {
      const decision = await reserveFreeSlot(env, ip, reservedAt);
      if (!decision.ok) {
        if (decision.reason === "abuse") {
          await observeFunnel("transcription_failed", "failed", "rate_limit");
          return errorJson("Too many requests. Try again shortly.", 429, {
            stage: "quota", reason: "rate_limit", upgradeEligible: false,
            retryAt: new Date(Math.floor(Date.now()/3600000)*3600000 + 3600000).toISOString(),
          });
        }
        await observeFunnel("transcription_failed", "failed", "free_daily_limit");
        const outcome = freeDailyLimitOutcome(decision.dailyLimit);
        const available = user ? (await getCreditSummary(env, user.id)).availableMinutes : 0;
        return errorJson(available ? "Confirm minute credits or wait for the daily reset." : outcome.message,
          outcome.status, { ...outcome.details, resetAt: resetAt("day"), availableMinutes: available,
            upgradeEligible: !available, creditPackEligible: !available });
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
        await refundDaily(env, ip, reservedAt);
      }
      refunded = true;
    };
    const quotaProtected = (message: string) =>
      `${message} This failed attempt was not counted against your allowance.`;
    // Uploaded files are temporary — always remove them once we're done.
    const cleanup = async () => {
      if (fileKey) await removeUpload(env, fileKey).catch(() => {});
    };

    const providerTiming: ProviderTiming = {};
    const resolveStart = Date.now();
    let resolveMs: number | undefined;
    let recognitionMs: number | undefined;
    let reused = false;
    let outcome = "failed";
    try {
      report("resolving");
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
        const cached = await readPreview(env, user?.id, ip, url!, body?.ticket);
        reused = !!cached;
        const media = cached ?? await resolveMediaUrl(env, url!);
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
      resolveMs = Date.now() - resolveStart;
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
        if (!pro && !creditRequested && knownDuration > freeMax) {
          await refund();
          await observeFunnel("transcription_failed", "failed", "free_duration_limit");
          const outcome = freeDurationOutcome(freeMax);
          const available = user ? (await getCreditSummary(env, user.id)).availableMinutes : 0;
          const requiredMinutes = billableCreditMinutes(knownDuration);
          const covered = available >= requiredMinutes;
          return errorJson(quotaProtected(covered ? "Confirm the minutes for this video." : outcome.message), outcome.status, {
            ...outcome.details, requiredMinutes, availableMinutes: available,
            upgradeEligible: !covered, creditPackEligible: !covered,
          });
        }
      }

      if (creditRequested) {
        if (!knownDuration || !Number.isFinite(knownDuration)) {
          return errorJson("Verify the length before using minutes.", 422, { reason: "duration_required" });
        }
        if (subscriber) {
          const used = await monthlyUsed(env, user!.id);
          if (used.count < PRO_MONTHLY_LIMIT && used.durationSeconds + Math.ceil(knownDuration) <= PRO_MONTHLY_SECOND_LIMIT) {
            return errorJson("Use your Pro allowance first.", 409, { reason: "pro_available" });
          }
        }
        const requestedMinutes = billableCreditMinutes(knownDuration);
        if (requestedMinutes > ceiling!) {
          return errorJson("Confirm the revised estimate.", 409,
            { reason: "credit_confirmation_required", requiredMinutes: requestedMinutes });
        }
        creditReservation = await reserveCreditMinutes(env, user!.id, requestedMinutes);
        if (!creditReservation) {
          await observeFunnel("transcription_failed", "failed", "credit_balance_insufficient");
          return errorJson("Not enough minute credits.", 402, {
            stage: "quota", reason: "credit_balance_insufficient", requiredMinutes: requestedMinutes,
            creditPackEligible: !subscriber,
          });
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
            { stage: "quota", reason: "monthly_minute_limit", resetAt: resetAt("month"), upgradeEligible: false },
          );
        }
        reservedProSeconds += reserved;
      }

      // Both writes are observational. Overlap them with ASR after all
      // reservations, then join even on failure before recording the outcome.
      const attempt = recordMetricSafely(
        recordTranscriptionAttempt(env, {
          platform: metricPlatform,
          provider: metricProvider,
        }),
        `transcription_attempt:${metricPlatform}:${metricProvider}`,
      );

      // A provider fallback shares the same quota reservation.
      const started = observeFunnel("transcription_started", "started");
      report("submitting");
      const recognitionStart = Date.now();
      const result = await routeAsr(env, {
        report, providerTiming,
        mediaUrl, fileKey: fileKey || undefined, duration: fileKey ? undefined : knownDuration,
        paid: pro || creditRequested, subtitles: body?.subtitles === true,
        language: typeof body?.languageHint === "string" ? body.languageHint : undefined,
        complex: body?.complexAudio === true,
      }).finally(async () => {
        recognitionMs = Date.now() - recognitionStart;
        await Promise.all([attempt, started]);
      });
      report("preparing");

      // 8. Authoritative post-ASR gate. Use the largest provider/segment signal
      // so a short client-reported duration cannot bypass the cost caps.
      const verdict = classifyDuration({
        pro: pro || Boolean(creditReservation),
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

      if (creditReservation && billableCreditMinutes(verdict.durationSec) > ceiling!) {
        await refund();
        return errorJson("Duration changed. Confirm the new total before retrying.", 409, {
          reason: "credit_confirmation_required", requiredMinutes: billableCreditMinutes(verdict.durationSec),
        });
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
              { stage: "quota", reason: "monthly_minute_limit", resetAt: resetAt("month"), upgradeEligible: false },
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
            { stage: "quota", reason: "credit_balance_insufficient", creditPackEligible: !subscriber },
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

      // Opt-in private Library. A save failure must not re-run recognition.
      let libraryId: string | null | undefined;
      if (user && subscriber && body?.saveToLibrary === true && parsedUrl) {
        libraryId = null;
        try {
          const saved = await saveTranscript(env, user, {
            sourceUrl: parsedUrl.url, platform: parsedUrl.platform,
            transcript: result.transcript, timestamps: result.segments,
            language: result.language, creditJobId: creditJobId ?? undefined,
            analysis: analyzeTranscript(result.transcript, result.segments),
          });
          if (saved.ok) libraryId = (await saved.json() as { id: string }).id;
        } catch { /* Keep the successful response. */ }
      }
      outcome = "completed";
      return json({
        libraryId,
        transcript: result.transcript,
        language: result.language,
        timestamps: result.segments,
        durationSec: verdict.durationSec,
        creditJobId,
        chargedMinutes: creditJobId ? billableCreditMinutes(verdict.durationSec) : 0,
        timing: result.timing,
        telemetry: {
          engine: result.engine,
          fallback: result.fallback,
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
    } finally {
      console.info("transcription_timing", {
        platform: requestedPlatform, workflowMode, reused, outcome,
        traffic: attribution?.trafficClass ?? "natural", resolveMs: resolveMs ?? Date.now() - resolveStart,
        recognitionMs, ...providerTiming, totalMs: Date.now() - startedAt,
      });
    }
  };
  const run = async (report: ReportStage) => requestId
    ? runOnce(env, await operationKey(env, user?.id, ip, requestId), () => execute(report))
    : execute(report);
  return req.headers.get("accept") === PROGRESS_FORMAT && requestId
    ? jobStream(run)
    : run(() => {});
}

const REQUEST_ID = /^[A-Za-z0-9_-]{16,100}$/;
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("requestId");
  if (!id || !REQUEST_ID.test(id)) return errorJson("Invalid request ID.", 400);
  const env = getEnv();
  const user = await currentUser(req, env);
  return receiptStatus(env, await operationKey(env, user?.id, clientIp(req), id));
}
