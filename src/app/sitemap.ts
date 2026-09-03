import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";
import { STATIC_ROUTES } from "@/lib/seo-pages";

const LAUNCH_TOOLS = [
  "srt-to-txt",
  "vtt-to-srt",
  "srt-editor",
  "mp3-to-text",
  "audio-extractor",
  "video-to-mp3",
] as const;

// Instagram remains noindex and outside the sitemap until the real-URL
// resolver success-rate gate is met.
const SITEMAP_EXCLUDE = new Set<string>(["/instagram-transcript-generator"]);

// Only publish dates for changes we can tie to a real content or product release.
// Do not use the current request time: that would make every crawl look like an update.
const LAST_MODIFIED: Partial<Record<(typeof STATIC_ROUTES)[number], string>> = {
  "/": "2026-09-03",
  "/tiktok-subtitle-downloader": "2026-09-03",
  "/tiktok-translator": "2026-09-03",
  "/tiktok-script-extractor": "2026-09-02",
  "/blog": "2026-09-03",
  "/blog/how-to-get-tiktok-transcript": "2026-09-03",
};

export default function sitemap(): MetadataRoute.Sitemap {
  const staticEntries = STATIC_ROUTES.filter((route) => !SITEMAP_EXCLUDE.has(route)).map(
    (route) => ({
      url: `${SITE.url}${route === "/" ? "" : route}`,
      ...(LAST_MODIFIED[route] ? { lastModified: LAST_MODIFIED[route] } : {}),
      changeFrequency: (route === "/" ? "weekly" : "monthly") as "weekly" | "monthly",
      priority:
        route === "/"
          ? 1
          : route === "/tiktok-script-extractor" ||
              route === "/tiktok-subtitle-downloader" ||
              route === "/tiktok-translator"
            ? 0.9
            : route === "/blog"
              ? 0.7
              : 0.5,
    }),
  );

  const toolEntries = [
    { url: `${SITE.url}/tools`, changeFrequency: "monthly" as const, priority: 0.7 },
    ...LAUNCH_TOOLS.map((slug) => ({
      url: `${SITE.url}/tools/${slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.65,
    })),
  ];

  return [...staticEntries, ...toolEntries];
}
