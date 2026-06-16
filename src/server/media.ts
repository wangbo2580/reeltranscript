import type { AppEnv } from "./env";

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

function detectPlatform(url: string): ResolvedMedia["platform"] | null {
  const u = url.toLowerCase();
  if (u.includes("tiktok.com")) return "tiktok";
  if (u.includes("instagram.com")) return "instagram";
  if (u.includes("facebook.com") || u.includes("fb.watch") || u.includes("fb.com"))
    return "facebook";
  return null;
}

async function resolveTikTok(url: string): Promise<ResolvedMedia> {
  // tikwm returns the no-watermark mp4 URL + duration in seconds.
  const api = `https://www.tikwm.com/api/?hd=1&url=${encodeURIComponent(url)}`;
  let res: Response;
  try {
    res = await fetch(api, { headers: { "user-agent": "Mozilla/5.0" } });
  } catch {
    throw new MediaResolveError("Could not reach the TikTok resolver. Try again.", 503);
  }
  if (!res.ok) throw new MediaResolveError("TikTok resolver error. Try again.", 503);

  const data = (await res.json().catch(() => null)) as {
    code?: number;
    msg?: string;
    data?: { play?: string; hdplay?: string; wmplay?: string; duration?: number };
  } | null;

  if (!data || data.code !== 0 || !data.data) {
    throw new MediaResolveError(
      "Couldn't fetch this TikTok. It may be private, deleted, or region-locked.",
      400,
    );
  }
  const mediaUrl = data.data.hdplay || data.data.play || data.data.wmplay;
  if (!mediaUrl) {
    throw new MediaResolveError("No downloadable video found for this TikTok link.", 400);
  }
  return { mediaUrl, platform: "tiktok", durationSec: data.data.duration };
}

async function resolveViaRapidApi(
  env: AppEnv,
  url: string,
  platform: "instagram" | "facebook",
): Promise<ResolvedMedia> {
  if (!env.RAPIDAPI_KEY) {
    const name = platform === "instagram" ? "Instagram" : "Facebook";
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

  return { mediaUrl: pick.url, platform, durationSec };
}

export async function resolveMediaUrl(env: AppEnv, url: string): Promise<ResolvedMedia> {
  const platform = detectPlatform(url);
  if (!platform) {
    throw new MediaResolveError(
      "Unsupported link. Paste a TikTok, Instagram, or Facebook video URL.",
      400,
    );
  }
  if (platform === "tiktok") return resolveTikTok(url);
  return resolveViaRapidApi(env, url, platform);
}
