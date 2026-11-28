import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";
import { STATIC_ROUTES } from "@/lib/seo-pages";

const LAUNCH_TOOLS = [
  "srt-to-txt",
  "srt-to-vtt",
  "vtt-to-txt",
  "vtt-to-srt",
  "srt-to-word",
  "vtt-to-word",
  "srt-to-pdf",
  "vtt-to-pdf",
  "subtitle-converter",
  "srt-editor",
  "mp3-to-text",
  "audio-extractor",
  "video-to-mp3",
  "remove-timestamps-from-transcript",
  "merge-srt-files",
  "srt-time-shifter",
] as const;

// Instagram remains noindex and outside the sitemap until the real-URL
// resolver success-rate gate is met. The same policy keeps workspace,
// account, and admin routes (/library, /batch, /account, /pro/success,
// /admin/feedback) out: their route files carry noindex metadata, and a
// noindex URL inside a sitemap makes Search Console report
// "Submitted URL marked 'noindex'". When a gate clears, flip the route
// metadata, add the route to STATIC_ROUTES, and drop it from this set together.
const SITEMAP_EXCLUDE = new Set<string>(["/instagram-transcript-generator"]);

const HIGH_PRIORITY_ROUTES = new Set<string>([
  "/tiktok-script-extractor",
  "/tiktok-transcript-api",
  "/tiktok-subtitle-downloader",
  "/tiktok-translator",
  "/translate-tiktok-video-to-english",
  "/tiktok-transcript-with-timestamps",
  "/tiktok-transcript-generator-alternatives",
]);

const TOOL_LAST_MODIFIED: Partial<Record<(typeof LAUNCH_TOOLS)[number], string>> = {
  "srt-to-vtt": "2026-09-28",
  "vtt-to-txt": "2026-09-28",
  "srt-to-word": "2026-09-14",
  "vtt-to-word": "2026-09-14",
  "srt-to-pdf": "2026-09-14",
  "vtt-to-pdf": "2026-09-14",
  "subtitle-converter": "2026-10-11",
  "srt-to-txt": "2026-09-28",
  "vtt-to-srt": "2026-09-28",
  "srt-editor": "2026-09-28",
  "remove-timestamps-from-transcript": "2026-09-18",
  "merge-srt-files": "2026-09-18",
  "srt-time-shifter": "2026-09-18",
};

// Release date of this sitemap revision (2026-11-28 audit round). Routes with a
// tracked content change keep that date; every other route falls back to this
// deploy date so each sitemap URL carries a lastmod. Bump this constant when the
// inventory changes; never derive it from the request time.
const SITEMAP_RELEASE_DATE = "2026-11-28";

function getRoutePriority(route: string): number {
  if (route === "/") return 1;
  if (HIGH_PRIORITY_ROUTES.has(route)) return 0.9;
  if (route === "/use-cases") return 0.8;
  if (route.startsWith("/use-cases/")) return 0.75;
  if (route === "/blog") return 0.7;
  return 0.5;
}

// Only publish dates for changes we can tie to a real content or product release.
// Do not use the current request time: that would make every crawl look like an update.
// Routes missing from this map fall back to SITEMAP_RELEASE_DATE instead of
// omitting lastmod entirely.
const LAST_MODIFIED: Partial<Record<(typeof STATIC_ROUTES)[number], string>> = {
  "/": "2026-10-20",
  "/tiktok-subtitle-downloader": "2026-10-11",
  "/tiktok-translator": "2026-09-03",
  "/tiktok-script-extractor": "2026-09-15",
  "/tiktok-transcript-api": "2026-09-28",
  "/translate-tiktok-video-to-english": "2026-09-18",
  "/translate-tiktok-from-russian": "2026-09-18",
  "/tiktok-transcript-with-timestamps": "2026-09-18",
  "/tiktok-transcript-generator-alternatives": "2026-09-18",
  "/blog": "2026-10-11",
  "/blog/how-to-get-tiktok-transcript": "2026-10-20",
  "/blog/transcribe-tiktok-video": "2026-10-20",
  // Rewritten and opened to indexing on 2026-07-29 (see seo-pages.ts).
  "/blog/instagram-reel-to-text": "2026-07-29",
  "/use-cases": "2026-10-11",
  ...Object.fromEntries(
    STATIC_ROUTES.filter((route) => route.startsWith("/use-cases/")).map((route) => [route, "2026-09-14"]),
  ),
  "/use-cases/tiktok-transcript-for-ugc-agencies": "2026-09-18",
};

export default function sitemap(): MetadataRoute.Sitemap {
  const staticEntries = STATIC_ROUTES.filter((route) => !SITEMAP_EXCLUDE.has(route)).map(
    (route) => ({
      url: `${SITE.url}${route === "/" ? "" : route}`,
      lastModified: LAST_MODIFIED[route] ?? SITEMAP_RELEASE_DATE,
      changeFrequency: (route === "/" ? "weekly" : "monthly") as "weekly" | "monthly",
      priority: getRoutePriority(route),
    }),
  );

  const toolEntries = [
    {
      url: `${SITE.url}/tools`,
      lastModified: "2026-10-11",
      changeFrequency: "monthly" as const,
      priority: 0.7,
    },
    ...LAUNCH_TOOLS.map((slug) => ({
      url: `${SITE.url}/tools/${slug}`,
      lastModified: TOOL_LAST_MODIFIED[slug] ?? SITEMAP_RELEASE_DATE,
      changeFrequency: "monthly" as const,
      priority: 0.65,
    })),
  ];

  return [...staticEntries, ...toolEntries];
}
