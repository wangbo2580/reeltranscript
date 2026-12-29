// SEO landing pages — used for cross-links (internal linking) and sitemap.

import { PUBLIC_FEATURES } from "@/lib/site";
import { SEARCH_INTENTS } from "@/lib/search-intents";
import { USE_CASES } from "@/content/use-cases";

export type SeoCard = { href: string; title: string; desc: string };

export const SEO_CARDS: SeoCard[] = [
  {
    href: SEARCH_INTENTS.transcriptGenerator.owner,
    title: SEARCH_INTENTS.transcriptGenerator.label,
    desc: "Turn a public TikTok into clean, editable transcript text with timestamps",
  },
  { href: "/tiktok-subtitle-downloader", title: "TikTok Subtitle Downloader", desc: "Create and download editable SRT, VTT, or TXT captions" },
  ...(PUBLIC_FEATURES.translator
    ? [{ href: "/tiktok-translator", title: "TikTok Translator", desc: "Translate timed speech and export bilingual subtitles" }]
    : []),
  ...(PUBLIC_FEATURES.translator
    ? [
        { href: "/translate-tiktok-video-to-english", title: "Translate TikTok to English", desc: "Create an English transcript with aligned source text and timestamps" },
        { href: "/translate-tiktok-from-russian", title: "Translate Russian TikTok to English", desc: "Auto-detect Russian speech and review an English bilingual transcript" },
      ]
    : []),
  { href: "/tiktok-transcript-with-timestamps", title: "TikTok Transcript with Timestamps", desc: "Read every spoken segment beside its source time" },
  {
    href: SEARCH_INTENTS.scriptExtractor.owner,
    title: SEARCH_INTENTS.scriptExtractor.label,
    desc: "Extract the spoken script, then review the Hook, Problem, Solution, Proof, and CTA",
  },
  { href: SEARCH_INTENTS.transcriptApi.owner, title: SEARCH_INTENTS.transcriptApi.label, desc: "Request early access for agent, RAG, and automation workflows" },
  { href: "/use-cases", title: "TikTok Transcript Workflows", desc: "Use transcripts for AI, research, ad review, repurposing, and batch analysis" },
  { href: "/tiktok-transcript-generator-alternatives", title: "TikTok Transcript Tool Comparison", desc: "Compare free limits, pricing, batch workflows, exports, and storage" },
  { href: "/instagram-transcript-generator", title: "Instagram Transcript", desc: "Turn a public Reel link into editable text, no account" },
  { href: "/tools/mp3-to-text", title: "MP3 to Text", desc: "Upload an audio file for transcription" },
];

// Blog posts (informational). Single source for the blog index + sitemap.
export type BlogMeta = {
  slug: string;
  title: string;
  description: string;
  date: string;
  index: boolean;
};

export const BLOG_POSTS: BlogMeta[] = [
  {
    slug: "how-to-get-tiktok-transcript",
    title: "How to Get a TikTok Transcript (3 Ways)",
    description:
      "Three ways to turn a TikTok video into text in 2026 — a free transcript tool, TikTok's own captions, and manual transcription — with pros and cons.",
    date: "2026-09-03",
    index: true,
  },
  {
    slug: "instagram-reel-to-text",
    title: "How to Convert an Instagram Reel to Text",
    description:
      "Turn a public Instagram Reel into text: the exact steps, which links work, which Reels cannot be reached, and what to do when a transcript is empty.",
    date: "2026-12-29",
    // Rewritten 2026-07-29 from ~257 to ~940 words and opened to indexing. The
    // original was too thin to deserve an index slot on a new domain.
    index: true,
  },
  {
    slug: "transcribe-tiktok-video",
    title: "How to Transcribe a TikTok Video Fast",
    description:
      "The fast link-based workflow for transcribing a public TikTok, what to do when it fails, and the habits that produce a noticeably cleaner transcript.",
    date: "2026-06-16",
    // Rewritten 2026-07-29 from ~259 to ~900 words, refocused on workflow and
    // troubleshooting so it no longer duplicates the "3 ways" comparison post.
    index: true,
  },
];

// Routes that exist as static pages (drives sitemap.ts).
export const STATIC_ROUTES = [
  "/",
  "/tiktok-subtitle-downloader",
  ...(PUBLIC_FEATURES.translator ? ["/tiktok-translator"] : []),
  ...(PUBLIC_FEATURES.translator
    ? ["/translate-tiktok-video-to-english", "/translate-tiktok-from-russian"]
    : []),
  "/tiktok-transcript-with-timestamps",
  "/tiktok-transcript-generator-alternatives",
  "/instagram-transcript-generator",
  "/instagram-transcript-not-working",
  "/instagram-subtitle-downloader",
  "/tiktok-link-checker",
  "/subtitle-validator",
  "/tiktok-quote-finder",
  "/guides/copy-tiktok-transcript-on-phone",
  "/bilingual-subtitle-maker",
  "/guides/transcription-vs-translation-for-subtitles",
  "/subtitle-line-breaker",
  "/subtitle-reading-speed",
  "/video-to-srt",
  "/guides/instagram-reels-no-audio",
  "/tiktok-caption-extractor",
  ...(PUBLIC_FEATURES.translator ? ["/instagram-reel-translator"] : []),
  "/tiktok-script-extractor",
  "/tiktok-transcript-api",
  "/use-cases",
  ...USE_CASES.map((page) => `/use-cases/${page.slug}`),
  "/blog",
  ...BLOG_POSTS.filter((post) => post.index).map((post) => `/blog/${post.slug}`),
  "/privacy",
  "/terms",
  "/refund",
  "/cookie-policy",
  "/disclaimer",
  "/dmca",
] as const;

// Growth plan 2026-12-19 (strat-2026-12-19-68151016): per-tool related links
// rendered by the dynamic /tools/[tool] page. Only tools listed here render the
// related-links block, so no other tool page content changes.
export const TOOL_RELATED_LINKS: Record<string, { href: string; label: string }[]> = {
  "srt-to-txt": [
    { href: "/tiktok-subtitle-downloader", label: "tiktok subtitle download" },
    // strat-2026-12-20-9b131606: reciprocal link back to the mp3-to-text tool.
    { href: "/tools/mp3-to-text", label: "mp3 to text" },
  ],
  // strat-2026-12-20-9b131606: reciprocal link from vtt-to-txt to mp3-to-text.
  "vtt-to-txt": [{ href: "/tools/mp3-to-text", label: "mp3 to text" }],
  // strat-2026-12-20-9b131606: cross-links from the mp3-to-text page to the
  // subtitle-to-text tools.
  "mp3-to-text": [
    { href: "/tools/srt-to-txt", label: "srt to txt" },
    { href: "/tools/vtt-to-txt", label: "vtt to txt" },
  ],
  "subtitle-converter": [
    { href: "/tiktok-subtitle-downloader", label: "tiktok subtitle download" },
    // Growth step 2026-12-20: internal link to the not-yet-indexed converter page,
    // rendered only on /tools/subtitle-converter.
    { href: "/tiktok-video-to-text-converter", label: "tiktok video to text converter" },
  ],
};
