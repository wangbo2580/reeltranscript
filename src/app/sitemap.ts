import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";
import { STATIC_ROUTES } from "@/lib/seo-pages";
const LAUNCH_TOOLS = ["srt-to-txt", "vtt-to-srt", "srt-editor", "mp3-to-text"] as const;

// Routes intentionally kept out of the sitemap (noindex beta pages). The
// Instagram tool stays out until its resolver passes the real-URL success gate.
const SITEMAP_EXCLUDE = new Set<string>(["/instagram-transcript-generator"]);

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const staticEntries = STATIC_ROUTES.filter((route) => !SITEMAP_EXCLUDE.has(route)).map((route) => ({
    url: `${SITE.url}${route === "/" ? "" : route}`,
    lastModified: now,
    changeFrequency: (route === "/" ? "weekly" : "monthly") as "weekly" | "monthly",
    priority:
      route === "/"
        ? 1
        : route.startsWith("/tiktok")
          ? 0.85
          : route.startsWith("/instagram") || route.startsWith("/facebook") || route.startsWith("/reel")
            ? 0.75
            : 0.5,
  }));

  const toolEntries = [
    { url: `${SITE.url}/tools`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.7 },
    ...LAUNCH_TOOLS.map((slug) => ({
      url: `${SITE.url}/tools/${slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.65,
    })),
  ];

  // Timestamp-dependent long-tail pages stay out of the launch sitemap until
  // real URL tests confirm stable timestamp output across supported sources.
  return [...staticEntries, ...toolEntries];
}
