import { getEnv, intVar } from "@/server/env";
import { clientIp, errorJson, json } from "@/server/http";
import { reserveFreeSlot, refundDaily } from "@/server/ratelimit";
import { resolveMediaUrl, MediaResolveError } from "@/server/media";
import { transcribe, TranscribeError } from "@/server/funasr";
import { currentUser, isPro } from "@/server/auth";
import { reserveProMonthly, refundProMonthly } from "@/server/usage";
import { isOwnedLiveUpload, removeUpload, uploadOwnerHash } from "@/server/uploads";
import { classifyDuration } from "@/lib/duration";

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
  } | null;
  const url = body?.url?.trim();
  const fileKey = body?.fileKey?.trim();
  if (!url && !fileKey) return errorJson("Please provide a video URL or audio file.", 400);
  if (fileKey && !FILE_KEY_RE.test(fileKey)) return errorJson("Invalid upload reference.", 400);

  // 2. Logged-in Pro user? (Pro = up to 60 min + 300/month; Free = anon IP)
  const user = await currentUser(req, env);
  const pro = user ? isPro(user) : false;
  const ip = clientIp(req);

  if (fileKey) {
    const ownerHash = await uploadOwnerHash(env, { userId: user?.id, ip });
    if (!(await isOwnedLiveUpload(env, fileKey, ownerHash))) {
      return errorJson("Upload not found or expired.", 404);
    }
  }

  // 3. Reserve a slot
  if (pro) {
    const ok = await reserveProMonthly(env, user!.id);
    if (!ok) return errorJson("You've used all 300 Pro transcripts this month.", 429);
  } else {
    const decision = await reserveFreeSlot(env, ip);
    if (!decision.ok) {
      const msg =
        decision.reason === "abuse"
          ? "Too many requests. Please slow down and try again shortly."
          : `You've hit today's free limit (${decision.dailyLimit} per day). Upgrade to Pro for 300/month.`;
      return errorJson(msg, 429);
    }
  }

  const refund = async () => {
    if (pro) await refundProMonthly(env, user!.id);
    else await refundDaily(env, ip);
  };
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
      knownDuration =
        typeof body?.durationSec === "number" && body.durationSec > 0
          ? body.durationSec
          : undefined;
    } else {
      const media = await resolveMediaUrl(env, url!);
      mediaUrl = media.mediaUrl;
      console.info("media resolved", { platform: media.platform, provider: media.provider });
      knownDuration =
        typeof media.durationSec === "number" && media.durationSec > 0
          ? media.durationSec
          : undefined;
    }

    // 5. Length gate (cheap reject before paying for ASR, when duration is known).
    //    For uploads, duration is client-reported (advisory); the post-ASR
    //    hard-cap below is the authoritative enforcement.
    const freeMax = intVar(env.FREE_MAX_DURATION_SEC, 300);
    const hardMax = intVar(env.HARD_MAX_DURATION_SEC, 3600);
    if (typeof knownDuration === "number") {
      if (knownDuration > hardMax) {
        await refund();
        await cleanup();
        return errorJson("This file is too long (max 60 minutes).", 400);
      }
      if (!pro && knownDuration > freeMax) {
        await refund();
        await cleanup();
        return errorJson("Over 5 min — Pro required for longer files.", 400);
      }
    }

    // 6. Transcribe (Aliyun Fun-ASR, async submit + poll)
    const result = await transcribe(env, mediaUrl);

    // 7. Authoritative post-ASR gate. Use the largest provider/segment signal
    // so a short client-reported duration cannot bypass the cost caps.
    const verdict = classifyDuration({
      pro,
      reportedSec: result.durationSec,
      segments: result.segments,
      freeMax,
      hardMax,
    });
    if (!verdict.ok) {
      await refund();
      await cleanup();
      return errorJson(verdict.message, verdict.status);
    }

    await cleanup();

    // 8. Return — matches TranscribeTool.tsx contract. We store nothing.
    return json({
      transcript: result.transcript,
      language: result.language,
      timestamps: result.segments,
      durationSec: verdict.durationSec,
    });
  } catch (err) {
    await refund(); // failed jobs must not burn the user's quota
    await cleanup();
    if (err instanceof MediaResolveError || err instanceof TranscribeError) {
      return errorJson(err.message, err.status);
    }
    console.error("transcribe error", err);
    return errorJson("Transcription failed. Please try another file or link.", 500);
  }
}
