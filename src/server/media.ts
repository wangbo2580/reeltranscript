import type { AppEnv } from "./env";
import { parseSocialUrl } from "@/lib/media-url";
import { rapidApiBudget } from "./quota";
import {
  recordMetricSafely,
  recordResolverAttempt,
  recordResolverSuccess,
  type MetricProvider,
} from "./metrics";

// Resolve a social video page URL → a direct, publicly-fetchable media URL that
// DashScope Fun-ASR can download. CF Workers cannot run yt-dlp (no subprocess),
// so we use HTTP resolver services instead.
//
//   TikTok      → tikwm.com (free, no key, also returns duration)
//   Instagram   → RapidAPI provider (needs RAPIDAPI_KEY); off by default
//   Facebook    → RapidAPI provider (needs RAPIDAPI_KEY); off by default
//
// This is the one piece with a real provider/cost/reliability trade-off — see
// ship-backend/deploy_checklist.md "媒体解析" for the decision the user must make.

export type ResolvedMedia = {
  mediaUrl: string;
  platform: "tiktok" | "instagram" | "facebook";
  provider: "tikwm" | "rapidapi";
  durationSec?: number; // known up-front for TikTok; lets us reject long videos pre-ASR
};

export class MediaResolveError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

type TikwmPayload = {
  code?: number;
  msg?: string;
  data?: { play?: string; hdplay?: string; wmplay?: string; duration?: number };
};

type TikwmDependencies = {
  fetcher?: typeof fetch;
  sleep?: (milliseconds: number) => Promise<void>;
};

const TIKWM_MAX_ATTEMPTS = 3;
const TIKWM_RETRY_DELAY_MS = 1_100;

function sleep(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

export function tikwmFailureKind(
  payload: TikwmPayload | null,
): "busy" | "unavailable" | null {
  if (payload?.code === 0 && payload.data) return null;
  const message = payload?.msg ?? "";
  return /limit|too many|busy|frequent|rate/i.test(message) ? "busy" : "unavailable";
}

function retryableStatus(status: number): boolean {
  return status === 408 || status === 425 || status === 429 || status >= 500;
}

export async function resolveTikTok(
  url: string,
  dependencies: TikwmDependencies = {},
): Promise<ResolvedMedia> {
  // tikwm returns the no-watermark mp4 URL + duration in seconds.
  const api = `https://www.tikwm.com/api/?hd=1&url=${encodeURIComponent(url)}`;
  const fetcher = dependencies.fetcher ?? fetch;
  const wait = dependencies.sleep ?? sleep;
  let lastFailure: "busy" | "network" = "network";

  for (let attempt = 1; attempt <= TIKWM_MAX_ATTEMPTS; attempt += 1) {
    let response: Response;
    try {
      response = await fetcher(api, {
        headers: {
          accept: "application/json",
          "user-agent": "Mozilla/5.0",
        },
        signal: AbortSignal.timeout(10_000),
      });
    } catch {
      lastFailure = "network";
      if (attempt < TIKWM_MAX_ATTEMPTS) {
        await wait(TIKWM_RETRY_DELAY_MS * attempt);
        continue;
      }
      break;
    }

    if (!response.ok) {
      if (retryableStatus(response.status) && attempt < TIKWM_MAX_ATTEMPTS) {
        lastFailure = response.status === 429 ? "busy" : "network";
        await wait(TIKWM_RETRY_DELAY_MS * attempt);
        continue;
      }
      throw new MediaResolveError(
        retryableStatus(response.status)
          ? "The TikTok resolver is temporarily unavailable. Please retry in a few seconds."
          : "The TikTok resolver rejected this request. Please try another public link.",
        retryableStatus(response.status) ? 503 : 422,
      );
    }

    const payload = (await response.json().catch(() => null)) as TikwmPayload | null;
    const failure = tikwmFailureKind(payload);
    if (failure === "busy") {
      lastFailure = "busy";
      if (attempt < TIKWM_MAX_ATTEMPTS) {
        await wait(TIKWM_RETRY_DELAY_MS * attempt);
        continue;
      }
      break;
    }
    if (failure === "unavailable" || !payload?.data) {
      throw new MediaResolveError(
        "This TikTok could not be retrieved. Confirm the link opens publicly, then try again.",
        422,
      );
    }

    const mediaUrl = payload.data.hdplay || payload.data.play || payload.data.wmplay;
    if (!mediaUrl || !/^https?:\/\//i.test(mediaUrl)) {
      throw new MediaResolveError("No downloadable video was returned for this TikTok link.", 422);
    }
    return {
      mediaUrl,
      platform: "tiktok",
      provider: "tikwm",
      durationSec: payload.data.duration,
    };
  }

  throw new MediaResolveError(
    lastFailure === "busy"
      ? "The TikTok resolver is busy. Please retry in a few seconds."
      : "Could not reach the TikTok resolver. Please retry in a few seconds.",
    503,
  );
}

async function resolveViaRapidApi(
  env: AppEnv,
  url: string,
  platform: "tiktok" | "instagram" | "facebook",
): Promise<ResolvedMedia> {
  if (!env.RAPIDAPI_KEY) {
    const name =
      platform === "instagram" ? "Instagram" : platform === "facebook" ? "Facebook" : "TikTok";
    throw new MediaResolveError(
      `${name} support is being configured. TikTok works right now — try a TikTok link.`,
      503,
    );
  }
  // Generic "all-in-one social downloader" RapidAPI shape. ⚠️ Confirm the exact
  // host/path/response of the provider you sign up for and adjust here.
  const host = "social-download-all-in-one.p.rapidapi.com";
  let res: Response;
  try {
    res = await fetch(`https://${host}/v1/social/autolink`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-rapidapi-key": env.RAPIDAPI_KEY,
        "x-rapidapi-host": host,
      },
      body: JSON.stringify({ url }),
    });
  } catch {
    throw new MediaResolveError("Could not reach the media resolver. Try again.", 503);
  }
  if (!res.ok) {
    throw new MediaResolveError("Couldn't fetch this video. It may be private.", 400);
  }

  // Social Download All In One response shape (verified 2026-06-16):
  // { error, source, duration(ms), medias: [{ url, type, quality, extension }] }
  const data = (await res.json().catch(() => null)) as {
    error?: boolean;
    duration?: number; // milliseconds
    medias?: Array<{ url?: string; type?: string; quality?: string; extension?: string }>;
  } | null;

  if (!data || data.error || !Array.isArray(data.medias) || data.medias.length === 0) {
    throw new MediaResolveError(
      "Couldn't fetch this video. It may be private, deleted, or unsupported.",
      400,
    );
  }

  // Prefer a no-watermark video; fall back to any video, then audio, then anything.
  const videos = data.medias.filter((m) => m.type === "video" && m.url);
  const pick =
    videos.find((m) => m.quality === "hd_no_watermark") ??
    videos.find((m) => m.quality === "no_watermark") ??
    videos.find((m) => (m.quality ?? "").includes("no_watermark")) ??
    videos[0] ??
    data.medias.find((m) => m.type === "audio" && m.url) ??
    data.medias.find((m) => m.url);

  if (!pick?.url) {
    throw new MediaResolveError("No downloadable media found for this link.", 400);
  }

  const durationSec =
    typeof data.duration === "number" && data.duration > 0
      ? Math.round(data.duration / 1000)
      : undefined;

  return { mediaUrl: pick.url, platform, provider: "rapidapi", durationSec };
}

export async function resolveMediaUrl(env: AppEnv, url: string): Promise<ResolvedMedia> {
  const parsed = parseSocialUrl(url);
  if (!parsed) {
    throw new MediaResolveError(
      "Unsupported link. Paste a TikTok, Instagram, or Facebook video URL.",
      400,
    );
  }
  const { platform } = parsed;
  const observeAttempt = (provider: MetricProvider) =>
    recordMetricSafely(
      recordResolverAttempt(env, { platform, provider }),
      `resolver_attempt:${platform}:${provider}`,
    );
  const observeSuccess = (provider: MetricProvider) =>
    recordMetricSafely(
      recordResolverSuccess(env, { platform, provider }),
      `resolver_success:${platform}:${provider}`,
    );

  if (platform === "tiktok") {
    await observeAttempt("tikwm");
    try {
      const media = await resolveTikTok(parsed.url);
      await observeSuccess("tikwm");
      return media;
    } catch (error) {
      if (!env.RAPIDAPI_KEY) throw error;

      // The fallback costs RapidAPI quota that Instagram/Facebook cannot do
      // without. Past the shed ratio we let the tikwm failure stand instead of
      // spending Instagram's budget on the one platform that has a free primary.
      const budget = await rapidApiBudget(env);
      if (!budget.allowTikTokFallback || budget.exhausted) {
        console.warn("media resolver fallback shed", {
          platform,
          used: budget.used,
          quota: budget.quota,
          ratio: Number(budget.ratio.toFixed(3)),
        });
        throw error;
      }

      console.warn("media resolver fallback", {
        platform,
        primary: "tikwm",
        fallback: "rapidapi",
        reason: error instanceof Error ? error.message : "unknown",
      });
      await observeAttempt("rapidapi");
      const media = await resolveViaRapidApi(env, parsed.url, platform);
      await observeSuccess("rapidapi");
      return media;
    }
  }

  // Instagram / Facebook: RapidAPI is the only provider, so this is the last
  // thing we shed. Refuse up front rather than burning a call we know will fail.
  const budget = await rapidApiBudget(env);
  if (budget.exhausted) {
    console.error("rapidapi monthly quota exhausted", {
      platform,
      used: budget.used,
      quota: budget.quota,
    });
    throw new MediaResolveError(
      `${platform === "instagram" ? "Instagram" : "Facebook"} links are temporarily unavailable. Please try again later, or upload the audio file directly.`,
      503,
    );
  }

  await observeAttempt("rapidapi");
  const media = await resolveViaRapidApi(env, parsed.url, platform);
  await observeSuccess("rapidapi");
  return media;
}
