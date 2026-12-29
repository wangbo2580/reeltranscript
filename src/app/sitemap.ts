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

// /batch is a public research tool. Private library and payment returns stay out.
// /admin/feedback is a protected management path, never a sitemap entry.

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

// Date the Russian-to-English guide actually shipped. The earlier branch that
// planned 2026-12-13 was withdrawn before release, so that date was never
// used. Keep this on the real release date — never guess ahead.
const GUIDE_LAUNCH_DATE = "2026-12-15";

// Date the real-transcript guide shipped (2026-12-10 growth batch: a new
// guide page covering the "real transcript" query, mounted explicitly below).
const REAL_TRANSCRIPT_GUIDE_LAUNCH_DATE = "2026-12-10";

// Date the /tiktok-video-to-text-converter tool page ships: the 2026-12-11
// growth batch added the page to cover the "tiktok video to text converter"
// query, which previously had no landing page on the site or in the sitemap.
const VIDEO_TO_TEXT_LAUNCH_DATE = "2026-12-11";

// Date the /tiktok-transcript-generator tool page was approved for launch.
// An earlier branch carrying the same route was withdrawn for merge conflicts,
// so the page ships fresh from the current trunk; this entry carries that
// release's approval day. Move it only to the day the page actually goes
// live — never earlier than this change's merge, never the build time.
// First published 2026-12-22. Subsequent updates use the actual edit date.

// Date the /real-transcript guide page ships: the 2026-12-21 growth batch
// targets the "real transcript" query observed in the search backend (19
// impressions over a 28-day window, average position 4.6), and the page
// keeps its transcribe tool in the first screen. The entry carries this
// batch's release day rather than the fallback date.
const REAL_TRANSCRIPT_LAUNCH_DATE = "2026-12-21";

// Typed as string so the STATIC_ROUTES dedupe filter below stays valid even
// though the route is not part of that literal union yet.
const GENERATOR_ROUTE: string = "/tiktok-transcript-generator";

// Same treatment for the two pages this task mounts explicitly: typed as
// string so the STATIC_ROUTES dedupe filter below stays valid even if
// seo-pages.ts gains either route later.
const TRANSCRIPT_ROUTE: string = "/tiktok-transcript";
const REVIEW_ROUTE: string = "/reeltranscript-review";

// The /real-transcript guide page gets the same treatment: typed as string
// so the STATIC_ROUTES dedupe filter below stays valid even if seo-pages.ts
// gains the route later.
const REAL_TRANSCRIPT_ROUTE: string = "/real-transcript";

// Fallback for any URL whose own release date is not traceable: the latest
// date recorded in this repository. Never the build or request time — that
// would make every crawl look like an update — and never a future guess.
const TRACEABLE_FALLBACK_DATE = GUIDE_LAUNCH_DATE;

// Legal pages have been public since the site's first published content (the
// earliest BLOG_POSTS date) and their text has not been re-dated since. Move
// a legal entry forward only when its text actually changes.
const LEGAL_LAUNCH_DATE = "2026-06-16";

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
  "srt-editor": "2026-12-23",
  "mp3-to-text": "2026-12-29",
  "audio-extractor": "2026-12-26",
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
  "/": "2026-12-29",
  "/tiktok-quote-finder": "2026-12-29",
  "/guides/copy-tiktok-transcript-on-phone": "2026-12-29",
  "/bilingual-subtitle-maker": "2026-12-28",
  "/guides/transcription-vs-translation-for-subtitles": "2026-12-28",
  "/subtitle-line-breaker": "2026-12-27",
  "/subtitle-reading-speed": "2026-12-27",
  "/tiktok-link-checker": "2026-12-23",
  "/subtitle-validator": "2026-12-23",
  "/video-to-srt": "2026-12-26",
  "/guides/instagram-reels-no-audio": "2026-12-26",
  "/instagram-reel-translator": "2026-12-22",
  "/tiktok-caption-extractor": "2026-12-22",
  "/instagram-transcript-not-working": "2026-12-21",
  "/instagram-subtitle-downloader": "2026-12-21",
  "/instagram-transcript-generator": "2026-12-29",
  "/tiktok-subtitle-downloader": "2026-12-21",
  "/tiktok-translator": "2026-12-28",
  "/tiktok-script-extractor": "2026-12-22",
  "/tiktok-transcript-api": ONPAGE_BATCH_DATE,
  "/translate-tiktok-video-to-english": "2026-12-28",
  "/translate-tiktok-from-russian": ONPAGE_BATCH_DATE,
  "/tiktok-transcript-with-timestamps": "2026-12-29",
  "/tiktok-transcript-generator-alternatives": ONPAGE_BATCH_DATE,
  "/blog": "2026-12-29",
  "/blog/how-to-get-tiktok-transcript": ONPAGE_BATCH_DATE,
  "/blog/instagram-reel-to-text": "2026-12-29",
  "/blog/transcribe-tiktok-video": "2026-10-20",
  "/use-cases": "2026-12-29",
  ...Object.fromEntries(
    STATIC_ROUTES.filter((route) => route.startsWith("/use-cases/")).map((route) => [route, ONPAGE_BATCH_DATE]),
  ),
  // No per-page legal metadata exists; see LEGAL_LAUNCH_DATE above.
  "/privacy": "2026-12-23",
  "/terms": LEGAL_LAUNCH_DATE,
  "/refund": LEGAL_LAUNCH_DATE,
  "/cookie-policy": "2026-12-23",
  "/disclaimer": LEGAL_LAUNCH_DATE,
  "/dmca": LEGAL_LAUNCH_DATE,
};

export default function sitemap(): MetadataRoute.Sitemap {
  // The generator URL is mounted exactly once by its own entry below. Skipping
  // it here as well keeps the sitemap duplicate-free even if STATIC_ROUTES in
  // seo-pages.ts gains the same route later.
  const staticEntries = STATIC_ROUTES.filter(
    (route) =>
      !SITEMAP_EXCLUDE.has(route) &&
      route !== GENERATOR_ROUTE &&
      route !== TRANSCRIPT_ROUTE &&
      route !== REVIEW_ROUTE &&
      route !== REAL_TRANSCRIPT_ROUTE,
  ).map(
    (route) => ({
      url: `${SITE.url}${route === "/" ? "" : route}`,
      // Every published URL carries a lastmod: its own date when traceable,
      // otherwise TRACEABLE_FALLBACK_DATE, so a future route can never ship
      // without one.
      lastModified: LAST_MODIFIED[route] ?? TRACEABLE_FALLBACK_DATE,
      changeFrequency: (route === "/" ? "weekly" : "monthly") as "weekly" | "monthly",
      priority: getRoutePriority(route),
    }),
  );

  // Guides share the gate of the tool they teach: when the gate is off the
  // page is noindex and must never get a sitemap entry.
  const guideEntries = [
    {
      // Updated the share input on December 29. Original release on 2026-12-09
      // (docs/shipsite/changes/strat-2026-12-09-dda18c2d/qa.md). The earlier
      // 2026-12-01 value predated the actual release.
      url: `${SITE.url}/reeltranscript`,
      lastModified: "2026-12-29",
      changeFrequency: "monthly" as const,
      priority: 0.6,
    },
    {
      url: `${SITE.url}/guides/real-tiktok-transcript`,
      lastModified: REAL_TRANSCRIPT_GUIDE_LAUNCH_DATE,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    },
    // The reel-transcript guide teaches the home-page tool, which has no
    // feature gate, so unlike the Russian guide below this entry is
    // unconditional. The page ships with the current change and has no
    // logged launch day yet, so it carries the latest traceable repository
    // date per the fallback rule above.
    {
      url: `${SITE.url}/guides/reel-transcript`,
      lastModified: TRACEABLE_FALLBACK_DATE,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    },
    ...(PUBLIC_FEATURES.translator
      ? [
          {
            url: `${SITE.url}/guides/translate-tiktok-from-russian`,
            lastModified: "2026-12-22",
            changeFrequency: "monthly" as const,
            priority: 0.6,
          },
        ]
      : []),
  ];

  const toolEntries = [
    {
      url: `${SITE.url}/tools`,
      lastModified: "2026-12-29",
      changeFrequency: "monthly" as const,
      priority: 0.7,
    },
    ...LAUNCH_TOOLS.map((slug) => ({
      url: `${SITE.url}/tools/${slug}`,
      lastModified: TOOL_LAST_MODIFIED[slug] ?? TRACEABLE_FALLBACK_DATE,
      changeFrequency: "monthly" as const,
      priority: 0.65,
    })),
  ];

  // One explicit mount for the new generator tool page: same 0.9 priority and
  // monthly cadence as the other TikTok tool landing pages, and its own
  // approved launch date as lastModified.
  const generatorEntry = {
    url: `${SITE.url}${GENERATOR_ROUTE}`,
    lastModified: "2026-12-27",
    changeFrequency: "monthly" as const,
    priority: 0.9,
  };

  // One explicit mount for the /tiktok-script-generator tool page: same 0.9
  // priority and monthly cadence as the other TikTok tool landing pages. Its
  // own release date is not traceable yet, so it carries the latest traceable
  // repository date until the page's launch is logged.
  const scriptGeneratorEntry = {
    url: `${SITE.url}/tiktok-script-generator`,
    lastModified: TRACEABLE_FALLBACK_DATE,
    changeFrequency: "monthly" as const,
    priority: 0.9,
  };

  // One explicit mount for the /tiktok-video-transcript-generator tool page:
  // same 0.9 priority and monthly cadence as the other TikTok tool landing
  // pages. Its own release date is not traceable yet, so it carries the
  // latest traceable repository date until the page's launch is logged.
  const videoGeneratorEntry = {
    url: `${SITE.url}/tiktok-video-transcript-generator`,
    lastModified: TRACEABLE_FALLBACK_DATE,
    changeFrequency: "monthly" as const,
    priority: 0.9,
  };

  // Added a share-link recovery path to the extractor.
  const extractorEntry = {
    url: `${SITE.url}/tiktok-transcript-extractor`,
    lastModified: "2026-12-23",
    changeFrequency: "monthly" as const,
    priority: 0.9,
  };

  // One explicit mount for the /tiktok-video-to-text-converter tool page: same
  // 0.9 priority and monthly cadence as the other TikTok tool landing pages.
  // It ships with the 2026-12-11 growth batch, so it carries that change's
  // release day rather than the fallback date.
  const videoToTextConverterEntry = {
    url: `${SITE.url}/tiktok-video-to-text-converter`,
    lastModified: VIDEO_TO_TEXT_LAUNCH_DATE,
    changeFrequency: "monthly" as const,
    priority: 0.9,
  };

  // One explicit mount for the /tiktok-transcript page: same 0.9 priority and
  // monthly cadence as the other TikTok tool landing pages it shares the
  // TranscribeTool hero with. The page ships with the current change and has
  // no separately logged launch day yet, so it carries the latest traceable
  // repository date per the fallback rule above. Move it to the real release
  // date once that day is logged — never the build time, never a future guess.
  const transcriptEntry = {
    url: `${SITE.url}${TRANSCRIPT_ROUTE}`,
    lastModified: TRACEABLE_FALLBACK_DATE,
    changeFrequency: "monthly" as const,
    priority: 0.9,
  };

  // One explicit mount for the /reeltranscript-review page: a first-party
  // evaluation that supports the tool pages, so it follows the guide-style
  // 0.6 priority and monthly cadence rather than a tool landing page's 0.9.
  // It ships with the current change and has no logged launch day yet, so it
  // carries the fallback date until the real release day is logged.
  const reviewEntry = {
    url: `${SITE.url}${REVIEW_ROUTE}`,
    lastModified: TRACEABLE_FALLBACK_DATE,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  };

  // One explicit mount for the /real-transcript guide page: a guide-style
  // page answering the "real transcript" query with the transcribe tool in
  // the first screen, so it follows the guide-style 0.6 priority and monthly
  // cadence rather than a tool landing page's 0.9. It ships with the
  // 2026-12-21 growth batch, so it carries that change's release day rather
  // than the fallback date.
  const realTranscriptEntry = {
    url: `${SITE.url}${REAL_TRANSCRIPT_ROUTE}`,
    lastModified: REAL_TRANSCRIPT_LAUNCH_DATE,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  };

  const batchEntry = {
    url: SITE.url + "/batch",
    lastModified: "2026-12-29",
    changeFrequency: "monthly" as const,
    priority: 0.5,
  };

  return [...staticEntries, batchEntry, generatorEntry, videoGeneratorEntry, scriptGeneratorEntry, extractorEntry, videoToTextConverterEntry, transcriptEntry, reviewEntry, realTranscriptEntry, ...guideEntries, ...toolEntries];
}
