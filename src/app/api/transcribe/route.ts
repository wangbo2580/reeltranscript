import { getEnv, intVar } from "@/server/env";
import { clientIp, errorJson, json } from "@/server/http";
import { reserveFreeSlot, refundDaily } from "@/server/ratelimit";
import { resolveMediaUrl, MediaResolveError } from "@/server/media";
import { transcribe, TranscribeError } from "@/server/funasr";
import { verifyLicense, reserveProMonthly, refundProMonthly } from "@/server/license";

export const dynamic = "force-dynamic";

export async function POST(req: Request): Promise<Response> {
  const env = getEnv();

  // 1. Parse + validate input
  const body = (await req.json().catch(() => null)) as { url?: string } | null;
  const url = body?.url?.trim();
  if (!url) return errorJson("Please provide a video URL.", 400);

  // 2. Pro? (license key unlocks no-length-limit + monthly quota instead of daily)
  const licenseKey = req.headers.get("x-license-key")?.trim() || "";
  const license = licenseKey ? await verifyLicense(env, licenseKey) : null;
  const isPro = license !== null;
  const ip = clientIp(req);

  // 3. Reserve a slot (free: per-IP daily; pro: per-license monthly)
  if (isPro) {
    const ok = await reserveProMonthly(env, license!.licenseKey);
    if (!ok) {
      return errorJson("You've used all 300 Pro transcripts this month.", 429);
    }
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
    if (isPro) await refundProMonthly(env, license!.licenseKey);
    else await refundDaily(env, ip);
  };

  try {
    // 4. Resolve the social URL → direct media URL (yt-dlp replacement)
    const media = await resolveMediaUrl(env, url);

    // 5. Length gate (cheap reject before paying for ASR, when duration is known)
    const freeMax = intVar(env.FREE_MAX_DURATION_SEC, 300);
    const hardMax = intVar(env.HARD_MAX_DURATION_SEC, 3600);
    if (typeof media.durationSec === "number" && media.durationSec > 0) {
      if (media.durationSec > hardMax) {
        await refund();
        return errorJson("This video is too long (max 60 minutes).", 400);
      }
      if (!isPro && media.durationSec > freeMax) {
        await refund();
        return errorJson("Video over 5 min — Pro required for longer videos.", 400);
      }
    }

    // 6. Transcribe (Aliyun Fun-ASR, async submit + poll)
    const result = await transcribe(env, media.mediaUrl);

    // 7. Safety: hard-cap enforcement when duration wasn't known up front
    if (result.durationSec > hardMax) {
      await refund();
      return errorJson("This video is too long (max 60 minutes).", 400);
    }

    // 8. Return — matches TranscribeTool.tsx contract. We store nothing.
    return json({
      transcript: result.transcript,
      language: result.language,
      timestamps: result.segments,
    });
  } catch (err) {
    await refund(); // failed jobs must not burn the user's quota
    if (err instanceof MediaResolveError || err instanceof TranscribeError) {
      return errorJson(err.message, err.status);
    }
    console.error("transcribe error", err);
    return errorJson("Transcription failed. Please try another link.", 500);
  }
}
