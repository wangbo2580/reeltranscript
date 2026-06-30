// Central site constants — single source of truth for nav, pricing, FAQ, legal.
// Keeping copy here avoids cross-file drift (ship-copy / ship-pricing consistency).

export const SITE = {
  name: "ReelTranscript",
  domain: "reeltranscript.com",
  url: "https://reeltranscript.com",
  supportEmail: "support@reeltranscript.com",
  description:
    "Paste a TikTok, Instagram Reel, or Facebook link and turn its spoken audio into text. 3 free per day, no signup.",
} as const;

export type NavItem = { label: string; href: string };

export const NAV: NavItem[] = [
  { label: "TikTok to Text", href: "/tiktok-to-text" },
  { label: "Instagram", href: "/instagram" },
  { label: "Tools", href: "/tools" },
  { label: "Blog", href: "/blog" },
  { label: "Pricing", href: "/#pricing" },
  { label: "FAQ", href: "/#faq" },
];

// Hero platform pills
export const PLATFORMS = [
  "TikTok",
  "Instagram Reels (Beta)",
  "Facebook Videos (Beta)",
  "30+ Languages",
] as const;

export type PlanCta = { label: string; note: string };

export type Plan = {
  id: "free" | "pro";
  name: string;
  badge?: string;
  price: string;
  priceSuffix?: string;
  priceNote: string;
  featured?: boolean;
  cta: PlanCta;
  features: string[];
  smallPrint?: string;
};

// Mirrors ship-pricing final table + ship-copy Section 6 (do not edit numbers in isolation).
export const PRICING: Plan[] = [
  {
    id: "free",
    name: "Free",
    price: "$0",
    priceNote: "Forever free",
    cta: { label: "Start Free — No Signup", note: "No account · No credit card" },
    features: [
      "3 transcripts per day",
      "Videos up to 5 minutes",
      ".txt download (copy-paste ready)",
      "No account required",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    badge: "Popular",
    price: "$7",
    priceSuffix: "/mo",
    priceNote: "or $49/year — save $35",
    featured: true,
    cta: { label: "Get Pro — $7/month", note: "Cancel anytime · Auto-renews monthly" },
    features: [
      "300 transcripts per month",
      "Videos up to 60 minutes",
      ".txt + .srt subtitle export",
      "Google sign-in and account-based access",
    ],
    smallPrint: "Renews automatically at $7/month. Cancel anytime from your account.",
  },
];

export type Faq = { q: string; a: string };

// ship-copy Section 7 — kept the 7 highest-intent questions for launch.
export const FAQS: Faq[] = [
  {
    q: "Is ReelTranscript free to use?",
    a: "Yes. 3 free transcripts per day, no account required, no credit card. Pro unlocks 300 per month, videos up to 60 minutes, and .srt subtitle export.",
  },
  {
    q: "Which platforms are supported?",
    a: "TikTok is supported, with Instagram Reels and Facebook videos currently in beta. Public links work best; private, deleted, restricted, or region-locked videos may not be accessible.",
  },
  {
    q: "How accurate is the transcription?",
    a: "Accuracy depends on audio quality, language, accents, overlapping speakers, and background music. Transcripts are AI-generated, so always review names, numbers, and quotations before publishing.",
  },
  {
    q: "Can I use the transcripts commercially?",
    a: "Yes. You own the transcript output. We don't store, use, or retain your transcripts after delivery. You're responsible for ensuring you have the right to transcribe the videos you submit.",
  },
  {
    q: "Do I need to create an account?",
    a: "Not for free use — just paste the link and go. Pro requires Google sign-in so paid access can be linked to your account.",
  },
  {
    q: "Is my video or transcript stored anywhere?",
    a: "No. Audio is processed in real time and not retained on any server. We don't store video files, audio, or transcript content. The only data we keep: IP-based rate-limiting counters (90 days) and billing records for Pro subscribers.",
  },
  {
    q: "What's the difference between Free and Pro?",
    a: "Free: 3 transcripts per day, 5-minute limit, .txt output, no account needed. Pro: 300 transcripts per month, videos up to 60 minutes, and .txt plus .srt download — $7/month or $49/year.",
  },
];

export type FooterLink = { label: string; href: string };

export const FOOTER_LEGAL: FooterLink[] = [
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
  { label: "Refund", href: "/refund" },
  { label: "Cookie Policy", href: "/cookie-policy" },
  { label: "AI Disclaimer", href: "/disclaimer" },
  { label: "DMCA", href: "/dmca" },
];

// Required on every page (ship-compliance Step 6.3 + ship-copy Section 9).
export const TRADEMARK_NOTICE =
  "Transcripts are AI-generated and may contain errors. ReelTranscript is not affiliated with, endorsed by, or sponsored by TikTok, Instagram, or Meta. TikTok is a trademark of ByteDance Ltd. Instagram and Facebook are trademarks of Meta Platforms, Inc. All other trademarks are the property of their respective owners.";

// Inline disclaimer shown under every transcript result.
export const RESULT_DISCLAIMER =
  "AI-generated transcript — accuracy may vary. Review before use.";
