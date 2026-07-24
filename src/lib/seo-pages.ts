// SEO landing pages — used for cross-links (internal linking) and sitemap.

export type SeoCard = { href: string; title: string; desc: string };

export const SEO_CARDS: SeoCard[] = [
  { href: "/", title: "TikTok Transcript Generator", desc: "Turn a public TikTok into text and script structure" },
  { href: "/tiktok-script-extractor", title: "TikTok Script Extractor", desc: "Review the Hook, Problem, Solution, Proof, and CTA" },
  { href: "/instagram-transcript-generator", title: "Instagram Reel Transcript", desc: "Public Reel transcription in beta" },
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
      "Three ways to turn a TikTok video into text in 2026 — a free transcript tool, TikTok's own captions, and manual transcription — with the pros and cons of each.",
    date: "2026-06-16",
    index: true,
  },
  {
    slug: "instagram-reel-to-text",
    title: "How to Convert an Instagram Reel to Text",
    description:
      "A step-by-step guide to turning a public Instagram Reel into a clean, copy-ready text transcript with no app or login required.",
    date: "2026-06-16",
    index: false,
  },
  {
    slug: "transcribe-tiktok-video",
    title: "How to Transcribe a TikTok Video Fast",
    description:
      "A link-based way to transcribe a public TikTok video into text, then copy it or download subtitles. No software or signup.",
    date: "2026-06-16",
    index: false,
  },
];

// Routes that exist as static pages (drives sitemap.ts).
export const STATIC_ROUTES = [
  "/",
  "/tiktok-script-extractor",
  "/blog",
  ...BLOG_POSTS.filter((post) => post.index).map((post) => `/blog/${post.slug}`),
  "/privacy",
  "/terms",
  "/refund",
  "/cookie-policy",
  "/disclaimer",
  "/dmca",
] as const;
