// SEO landing pages — used for cross-links (internal linking) and sitemap.

export type SeoCard = { href: string; title: string; desc: string };

export const SEO_CARDS: SeoCard[] = [
  { href: "/", title: "All Platforms", desc: "TikTok, Instagram & Facebook in one tool" },
  { href: "/tiktok-to-text", title: "TikTok to Text", desc: "Transcribe TikTok videos instantly" },
  { href: "/instagram", title: "Instagram Reels to Text", desc: "Transcribe Reels and Stories free" },
  {
    href: "/transcribe-instagram-video",
    title: "Transcribe Instagram Videos",
    desc: "Reels, feed videos & Stories to text",
  },
  { href: "/facebook", title: "Facebook to Text", desc: "Transcribe Facebook & Watch videos" },
  { href: "/reel-transcript", title: "Reel Transcript", desc: "Any short-form reel to clean text" },
];

// Blog posts (informational). Single source for the blog index + sitemap.
export type BlogMeta = { slug: string; title: string; description: string; date: string };

export const BLOG_POSTS: BlogMeta[] = [
  {
    slug: "how-to-get-tiktok-transcript",
    title: "How to Get a TikTok Transcript (3 Ways)",
    description:
      "Three ways to turn a TikTok video into text in 2026 — a free transcript tool, TikTok's own captions, and manual transcription — with the pros and cons of each.",
    date: "2026-06-16",
  },
  {
    slug: "instagram-reel-to-text",
    title: "How to Convert an Instagram Reel to Text",
    description:
      "A step-by-step guide to turning any Instagram Reel into a clean, copy-ready text transcript — no app, no login, in about ten seconds.",
    date: "2026-06-16",
  },
  {
    slug: "tiktok-script-extractor",
    title: "TikTok Script Extractor: Pull the Script From Any Video",
    description:
      "How creators extract the script, hook, and structure from a TikTok video — for swipe files, research, and repurposing — using a free transcript tool.",
    date: "2026-06-16",
  },
  {
    slug: "transcribe-tiktok-video",
    title: "How to Transcribe a TikTok Video Fast",
    description:
      "The fastest way to transcribe a TikTok video into text — paste the link, get the transcript, copy or download as .srt. No software, no signup.",
    date: "2026-06-16",
  },
];

// Routes that exist as static pages (drives sitemap.ts).
export const STATIC_ROUTES = [
  "/",
  "/instagram",
  "/tiktok-to-text",
  "/transcribe-instagram-video",
  "/facebook",
  "/reel-transcript",
  "/compare/reeltranscript-vs-tokscript",
  "/blog",
  ...BLOG_POSTS.map((p) => `/blog/${p.slug}`),
  "/privacy",
  "/terms",
  "/refund",
  "/cookie-policy",
  "/disclaimer",
  "/dmca",
] as const;
