// Central site constants — single source of truth for nav, pricing, FAQ, legal.
// Keeping copy here avoids cross-file drift (ship-copy / ship-pricing consistency).

export const SITE = {
  name: "ReelTranscript",
  domain: "reeltranscript.com",
  url: "https://reeltranscript.com",
  supportEmail: "contact@reeltranscript.com",
  description:
    "Paste a public TikTok link to get the transcript, timestamps, and an evidence-first Hook, Problem, Solution, Proof, and CTA draft.",
} as const;

// Single source of truth for price strings shown in prose/CTAs (the PRICING
// table below is the structured version). Keep both in sync — never hardcode a
// price string in a component.
export const PRICE = {
  proMonthly: "$8",
  proMonthlyPerMo: "$8/mo",
  proAnnual: "$59",
} as const;

// Creem live onboarding, KYC/KYB, payout setup, products, and webhook are
// approved and configured. The full test-mode purchase flow was verified.
export const SUBSCRIPTIONS_AVAILABLE = true;

export type NavItem = { label: string; href: string };

export const NAV: NavItem[] = [
  { label: "Script Extractor", href: "/tiktok-script-extractor" },
  { label: "Instagram Beta", href: "/instagram-transcript-generator" },
  { label: "Library", href: "/library" },
  { label: "Batch", href: "/batch" },
  { label: "Blog", href: "/blog" },
  { label: "Pricing", href: "/#pricing" },
  { label: "FAQ", href: "/#faq" },
];

// Hero platform pills
export const PLATFORMS = [
  "TikTok",
  "Instagram Reels (Beta)",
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
    price: "$8",
    priceSuffix: "/mo",
    priceNote: "or $59/year — save $37",
    featured: true,
    cta: {
      label: "Get Pro — $8/month",
      note: "Cancel anytime · Auto-renews monthly",
    },
    features: [
      "300 transcripts and 900 transcription minutes per month",
      "Videos up to 60 minutes",
      "Batch research — up to 10 URLs",
      "Unlimited searchable Script Library",
      "Hook, Problem, Solution, Proof & CTA extraction",
      ".txt + .srt + CSV export",
    ],
    smallPrint:
      "Renews automatically at the selected monthly or annual price. Cancel anytime from your account.",
  },
];

export type Faq = { q: string; a: string };

// ship-copy Section 7 — kept the 7 highest-intent questions for launch.
export const FAQS: Faq[] = [
  {
    q: "Is ReelTranscript free to use?",
    a: "Yes. You can try a public TikTok transcript without an account. Free accounts get 3 per day and can save up to 20 items. Pro adds batch research, unlimited Library storage, and export tools.",
  },
  {
    q: "Which platforms are supported?",
    a: "TikTok is the stable launch focus. Public Instagram Reels are available in beta. Private, deleted, restricted, or region-locked videos cannot be accessed.",
  },
  {
    q: "How accurate is the transcription?",
    a: "Accuracy depends on audio quality, language, accents, overlapping speakers, and background music. Transcripts are AI-generated, so always review names, numbers, and quotations before publishing.",
  },
  {
    q: "Can I use the transcripts commercially?",
    a: "You may use the output when you have the rights to do so. Source media is not retained. Transcript content is stored only when a signed-in user explicitly chooses Save to Library.",
  },
  {
    q: "Do I need to create an account?",
    a: "Not for the first transcript. Sign-in is required only to save to Library, use account-based limits, or upgrade.",
  },
  {
    q: "Is my video or transcript stored anywhere?",
    a: "Source video and audio are processed temporarily and not retained. Transcript content is stored only when you explicitly click Save to Library, and you can delete saved items at any time.",
  },
  {
    q: "What's the difference between Free and Pro?",
    a: "Free: 3 transcripts per day, 5-minute limit, 20 saved Library items, and TXT output. Pro: 300 transcripts and 900 transcription minutes per month, batch research, unlimited Library storage, videos up to 60 minutes, and SRT/VTT/CSV export — $8/month or $59/year.",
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
  "AI-generated transcript and rule-based structure draft — accuracy may vary. Review both against the source before use.";
