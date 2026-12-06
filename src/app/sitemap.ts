import type { MetadataRoute } from "next";
import { PUBLIC_FEATURES, SITE } from "@/lib/site";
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

// Nothing is excluded right now; Instagram joined the sitemap on 2026-12-06
// after its functional review (see operations/logs/operations-log.md).
const SITEMAP_EXCLUDE = new Set<string>();

const HIGH_PRIORITY_ROUTES = new Set<string>([
  "/instagram-transcript-generator",
  "/tiktok-script-extractor",
  "/tiktok-transcript-api",
  "/tiktok-subtitle-downloader",
  "/tiktok-translator",
  "/translate-tiktok-video-to-english",
  "/tiktok-transcript-with-timestamps",
  "/tiktok-transcript-generator-alternatives",
]);

// 2026-12-06 on-page batch: every URL below had its own title, description,
// FAQ/schema, or body rewritten on this date (and the Instagram page was
// released to the index). See operations/logs/operations-log.md.
const ONPAGE_BATCH_DATE = "2026-12-06";

// Guide pages: long-form tutorials that funnel readers into the tools. The
// Russian TikTok guide supports the translator pages, so it only ships while
// the translator feature is public — the same gate seo-pages.ts applies to
// the translator routes. STATIC_ROUTES lives in seo-pages.ts, which is why
// guides keep their own list here.
const GUIDE_LAUNCH_DATE = "2026-12-13";

const GUIDES: { path: string; lastModified: string; priority: number }[] = [
  ...(PUBLIC_FEATURES.translator
    ? [{ path: "/guides/translate-tiktok-from-russian", lastModified: GUIDE_LAUNCH_DATE, priority: 0.6 }]
    : []),
];

const TOOL_LAST_MODIFIED: Partial<Record<(typeof LAUNCH_TOOLS)[number], string>> = {
  // Titles shortened to fit 60 characters with the brand suffix; six tools
  // also gained task-specific FAQs (srt-to-vtt, vtt-to-srt, srt-to-txt,
  // subtitle-converter, mp3-to-text, video-to-mp3); every tool page gained a
  // HowTo node mirroring its visible steps.
  "srt-to-vtt": ONPAGE_BATCH_DATE,
  "vtt-to-txt": ONPAGE_BATCH_DATE,
  "srt-to-word": ONPAGE_BATCH_DATE,
  "vtt-to-word": ONPAGE_BATCH_DATE,
  "srt-to-pdf": ONPAGE_BATCH_DATE,
  "vtt-to-pdf": ONPAGE_BATCH_DATE,
  "subtitle-converter": ONPAGE_BATCH_DATE,
  "srt-to-txt": ONPAGE_BATCH_DATE,
  "vtt-to-srt": ONPAGE_BATCH_DATE,
  "srt-editor": ONPAGE_BATCH_DATE,
  "mp3-to-text": ONPAGE_BATCH_DATE,
  "audio-extractor": ONPAGE_BATCH_DATE,
  "video-to-mp3": ONPAGE_BATCH_DATE,
  "remove-timestamps-from-transcript": ONPAGE_BATCH_DATE,
  "merge-srt-files": ONPAGE_BATCH_DATE,
  "srt-time-shifter": ONPAGE_BATCH_DATE,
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
  "/": ONPAGE_BATCH_DATE,
  "/instagram-transcript-generator": ONPAGE_BATCH_DATE,
  "/tiktok-subtitle-downloader": ONPAGE_BATCH_DATE,
  "/tiktok-translator": ONPAGE_BATCH_DATE,
  "/tiktok-script-extractor": ONPAGE_BATCH_DATE,
  "/tiktok-transcript-api": ONPAGE_BATCH_DATE,
  "/translate-tiktok-video-to-english": ONPAGE_BATCH_DATE,
  "/translate-tiktok-from-russian": ONPAGE_BATCH_DATE,
  "/tiktok-transcript-with-timestamps": ONPAGE_BATCH_DATE,
  "/tiktok-transcript-generator-alternatives": ONPAGE_BATCH_DATE,
  "/blog": ONPAGE_BATCH_DATE,
  "/blog/how-to-get-tiktok-transcript": ONPAGE_BATCH_DATE,
  "/blog/instagram-reel-to-text": ONPAGE_BATCH_DATE,
  "/blog/transcribe-tiktok-video": "2026-10-20",
  "/use-cases": ONPAGE_BATCH_DATE,
  ...Object.fromEntries(
    STATIC_ROUTES.filter((route) => route.startsWith("/use-cases/")).map((route) => [route, ONPAGE_BATCH_DATE]),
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
      lastModified: "2026-10-11",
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

  const guideEntries = GUIDES.map((guide) => ({
    url: `${SITE.url}${guide.path}`,
    lastModified: guide.lastModified,
    changeFrequency: "monthly" as const,
    priority: guide.priority,
  }));

  return [...staticEntries, ...guideEntries, ...toolEntries];
}
