// SEO landing pages — used for cross-links (internal linking) and sitemap.

export type SeoCard = { href: string; title: string; desc: string };

export const SEO_CARDS: SeoCard[] = [
  { href: "/", title: "All Platforms", desc: "TikTok, Instagram & Facebook in one tool" },
  { href: "/tiktok-to-text", title: "TikTok to Text", desc: "Transcribe TikTok videos instantly" },
  {
    href: "/instagram",
    title: "Instagram Reels to Text",
    desc: "Transcribe Reels and Stories free",
  },
];

// Routes that exist as static pages (drives sitemap.ts).
export const STATIC_ROUTES = [
  "/",
  "/instagram",
  "/tiktok-to-text",
  "/privacy",
  "/terms",
  "/refund",
  "/cookie-policy",
  "/disclaimer",
  "/dmca",
] as const;
