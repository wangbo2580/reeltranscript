// Central site constants — single source of truth for nav, pricing, FAQ, legal.
// Keeping copy here avoids cross-file drift (ship-copy / ship-pricing consistency).

import { SEARCH_INTENTS } from "@/lib/search-intents";

export const SITE = {
  name: "ReelTranscript",
  domain: "reeltranscript.com",
  url: "https://reeltranscript.com",
  supportEmail: "contact@reeltranscript.com",
  description:
    "Turn public TikTok videos into transcripts, editable subtitles, and source-linked research evidence.",
} as const;

// Public acquisition promises are intentionally separate from code availability.
// Provider-backed features stay hidden until their production canary passes.
export const PUBLIC_FEATURES = {
  subtitleDownloader: true,
  translator: true,
} as const;

// Single source of truth for price strings shown in prose/CTAs (the PRICING
// table below is the structured version). Keep both in sync — never hardcode a
// price string in a component.
export const PRICE = {
  creditPack: "$4.99",
  proMonthly: "$8",
  proMonthlyPerMo: "$8/mo",
  proAnnual: "$59",
} as const;

// Creem live onboarding, KYC/KYB, payout setup, products, and webhook are
// approved and configured. The full test-mode purchase flow was verified.
export const SUBSCRIPTIONS_AVAILABLE = true;

export type NavItem = { label: string; href: string };

export const NAV: NavItem[] = [
  { label: "Subtitles", href: "/tiktok-subtitle-downloader" },
  ...(PUBLIC_FEATURES.translator
    ? [{ label: "Translator", href: "/tiktok-translator" }]
    : []),
  {
    label: "Script Extractor",
    href: SEARCH_INTENTS.scriptExtractor.owner,
  },
  { label: "Evidence Matrix", href: "/batch" },
  { label: "Workflows", href: "/use-cases" },
  { label: "Library", href: "/library" },
  { label: "Blog", href: "/blog" },
  { label: "Pricing", href: "/#pricing" },
];

export const FOOTER_GROWTH_LINKS: NavItem[] = [
  {
    label: SEARCH_INTENTS.transcriptGenerator.label,
    href: SEARCH_INTENTS.transcriptGenerator.owner,
  },
  { label: "TikTok Subtitle Downloader", href: "/tiktok-subtitle-downloader" },
  ...(PUBLIC_FEATURES.translator
    ? [{ label: "TikTok Translator", href: "/tiktok-translator" }]
    : []),
  {
    label: SEARCH_INTENTS.scriptExtractor.label,
    href: SEARCH_INTENTS.scriptExtractor.owner,
  },
  { label: SEARCH_INTENTS.transcriptApi.label, href: SEARCH_INTENTS.transcriptApi.owner },
  { label: "Transcript with Timestamps", href: "/tiktok-transcript-with-timestamps" },
  ...(PUBLIC_FEATURES.translator
    ? [{ label: "Translate TikTok to English", href: "/translate-tiktok-video-to-english" }]
    : []),
  { label: "For UGC Agencies", href: "/use-cases/tiktok-transcript-for-ugc-agencies" },
  { label: "Transcript Tool Comparison", href: "/tiktok-transcript-generator-alternatives" },
  { label: "How to Get a TikTok Transcript", href: "/blog/how-to-get-tiktok-transcript" },
  { label: "TikTok Transcript Workflows", href: "/use-cases" },
  { label: "Instagram Transcript", href: "/instagram-transcript-generator" },
  { label: "TikTok Video to Text", href: "/use-cases/tiktok-video-to-text" },
  { label: "Transcript for ChatGPT", href: "/use-cases/tiktok-transcript-for-chatgpt" },
  { label: "Hook Analysis", href: "/use-cases/tiktok-hook-analysis" },
  { label: "Content Repurposing", href: "/use-cases/tiktok-content-repurposing" },
  { label: "Transcript for Research", href: "/use-cases/tiktok-transcript-for-research" },
  { label: "Translate from Russian", href: "/translate-tiktok-from-russian" },
  { label: "Reel to Text Guide", href: "/blog/instagram-reel-to-text" },
  { label: "Transcribe a TikTok Video", href: "/blog/transcribe-tiktok-video" },
  { label: "SRT to TXT", href: "/tools/srt-to-txt" },
  { label: "SRT to VTT", href: "/tools/srt-to-vtt" },
  { label: "VTT to TXT", href: "/tools/vtt-to-txt" },
  { label: "Subtitle Converter", href: "/tools/subtitle-converter" },
  { label: "VTT to SRT", href: "/tools/vtt-to-srt" },
  { label: "Audio Extractor", href: "/tools/audio-extractor" },
  { label: "Video to MP3", href: "/tools/video-to-mp3" },
  { label: "SRT to Word", href: "/tools/srt-to-word" },
  { label: "VTT to Word", href: "/tools/vtt-to-word" },
  { label: "SRT to PDF", href: "/tools/srt-to-pdf" },
  { label: "VTT to PDF", href: "/tools/vtt-to-pdf" },
  { label: "SRT Editor", href: "/tools/srt-editor" },
  { label: "Remove Timestamps", href: "/tools/remove-timestamps-from-transcript" },
  { label: "Merge SRT Files", href: "/tools/merge-srt-files" },
  { label: "SRT Time Shifter", href: "/tools/srt-time-shifter" },
  { label: "Subtitle Tools", href: "/tools" },
];

// Hero platform pills
export const PLATFORMS = [
  "TikTok",
  "Instagram Reels",
  "30+ Languages",
] as const;

export type PlanCta = { label: string; note: string };

export type Plan = {
  id: "free" | "credits" | "pro";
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
      "Compare up to 3 videos in an evidence matrix",
      "Export an evidence CSV or client brief",
      ...(PUBLIC_FEATURES.translator ? ["1 translated TikTok per day"] : []),
      ".txt download (copy-paste ready)",
      "No account required",
    ],
  },
  {
    id: "credits",
    name: "Minute Pack",
    badge: "No subscription",
    price: "$4.99",
    priceNote: "One-time payment · 200 minutes",
    cta: {
      label: "Buy 200 minutes — $4.99",
      note: "Secure checkout by Creem · Tax may be added based on location",
    },
    features: [
      "200 transcription minutes, billed per started minute",
      "Videos up to 60 minutes",
      "One translation per credit-funded transcript",
      "TXT, SRT & VTT export",
      "Credits valid for 12 months",
      "No recurring charge",
    ],
    smallPrint:
      "For occasional single-video work. Batch 10 and recurring monthly allowances remain Pro features.",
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
      note: "Secure checkout by Creem · Tax may be added based on location",
    },
    features: [
      "300 transcripts and 900 transcription minutes per month",
      "Videos up to 60 minutes",
      "Campaign audits — up to 10 URLs",
      "Unlimited searchable Script Library",
      "Editable message fields with timestamp evidence",
      "Detailed CSV, client brief, TXT, SRT & VTT export",
      ...(PUBLIC_FEATURES.translator
        ? ["TikTok translation without the free daily limit"]
        : []),
    ],
    smallPrint:
      "Renews automatically at the selected monthly or annual price. Cancel anytime from your account; refunds follow the published Refund Policy.",
  },
];

export type Faq = { q: string; a: string };

// ship-copy Section 7 — kept the 7 highest-intent questions for launch.
export const FAQS: Faq[] = [
  {
    q: "Is ReelTranscript free to use?",
    a: "Yes. You can use the three daily transcripts as single results or as one three-video evidence audit without an account. Signed-in free accounts can save up to 20 items. Pro expands campaign audits to 10 links and adds higher limits and unlimited Library storage.",
  },
  {
    q: "Which platforms are supported?",
    a: "TikTok and public Instagram Reels are supported. Private, deleted, restricted, or region-locked videos cannot be accessed, and an Instagram link fails cleanly when the source cannot be fetched.",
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
    a: "Free: 3 transcripts per day, a three-video evidence matrix, 5-minute limit, 20 saved Library items after sign-in, and evidence exports. Pro: 300 transcripts and 900 transcription minutes per month, 10-link campaign audits, unlimited Library storage, videos up to 60 minutes, and subtitle exports — $8/month or $59/year.",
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
