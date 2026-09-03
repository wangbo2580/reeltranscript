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

export default function sitemap(): MetadataRoute.Sitemap {
  const staticEntries = STATIC_ROUTES.filter((route) => !SITEMAP_EXCLUDE.has(route)).map(
    (route) => ({
      url: `${SITE.url}${route === "/" ? "" : route}`,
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
