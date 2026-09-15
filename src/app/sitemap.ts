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
] as const;

// Instagram remains noindex and outside the sitemap until the real-URL
// resolver success-rate gate is met.
const SITEMAP_EXCLUDE = new Set<string>(["/instagram-transcript-generator"]);

const HIGH_PRIORITY_ROUTES = new Set<string>([
  "/tiktok-script-extractor",
  "/tiktok-transcript-api",
  "/tiktok-subtitle-downloader",
  "/tiktok-translator",
]);

const TOOL_LAST_MODIFIED: Partial<Record<(typeof LAUNCH_TOOLS)[number], string>> = {
  "srt-to-vtt": "2026-09-14",
  "vtt-to-txt": "2026-09-14",
  "srt-to-word": "2026-09-14",
  "vtt-to-word": "2026-09-14",
  "srt-to-pdf": "2026-09-14",
  "vtt-to-pdf": "2026-09-14",
  "subtitle-converter": "2026-09-14",
};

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
const LAST_MODIFIED: Partial<Record<(typeof STATIC_ROUTES)[number], string>> = {
  "/": "2026-09-15",
  "/tiktok-subtitle-downloader": "2026-09-03",
  "/tiktok-translator": "2026-09-03",
  "/tiktok-script-extractor": "2026-09-15",
  "/tiktok-transcript-api": "2026-09-14",
  "/blog": "2026-09-15",
  "/blog/how-to-get-tiktok-transcript": "2026-09-03",
  "/blog/transcribe-tiktok-video": "2026-09-15",
  "/use-cases": "2026-09-14",
  ...Object.fromEntries(
    STATIC_ROUTES.filter((route) => route.startsWith("/use-cases/")).map((route) => [route, "2026-09-14"]),
  ),
};

export default function sitemap(): MetadataRoute.Sitemap {
  const staticEntries = STATIC_ROUTES.filter((route) => !SITEMAP_EXCLUDE.has(route)).map(
    (route) => ({
      url: `${SITE.url}${route === "/" ? "" : route}`,
      ...(LAST_MODIFIED[route] ? { lastModified: LAST_MODIFIED[route] } : {}),
      changeFrequency: (route === "/" ? "weekly" : "monthly") as "weekly" | "monthly",
      priority: getRoutePriority(route),
    }),
  );

  const toolEntries = [
    {
      url: `${SITE.url}/tools`,
      lastModified: "2026-09-15",
      changeFrequency: "monthly" as const,
      priority: 0.7,
    },
    ...LAUNCH_TOOLS.map((slug) => ({
      url: `${SITE.url}/tools/${slug}`,
      ...(TOOL_LAST_MODIFIED[slug] ? { lastModified: TOOL_LAST_MODIFIED[slug] } : {}),
      changeFrequency: "monthly" as const,
      priority: 0.65,
    })),
  ];

  return [...staticEntries, ...toolEntries];
}
