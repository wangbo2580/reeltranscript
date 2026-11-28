// Additional homepage FAQ entries answering "tiktok transcript generator"
// searches directly. This is a plain data module (no "use client") so both the
// Faq section and the FAQPage JSON-LD in src/app/page.tsx can import the same
// strings without drift.

export type HomeFaqItem = {
  q: string;
  a: string;
};

export const HOME_FAQ_EXTRAS: HomeFaqItem[] = [
  {
    q: "Is this TikTok transcript generator free, with no signup?",
    a: "Yes. Paste a public TikTok link and the generator transcribes up to three videos per day, up to five minutes each, with no account and no credit card. You can copy the text or download TXT immediately; timed SRT and VTT subtitle exports and higher limits are available with a one-time minute pack or Pro.",
  },
  {
    q: "How accurate is the TikTok transcript generator?",
    a: "Clear talking-head audio transcribes well, and the TikTok transcript generator auto-detects the spoken language across 30+ languages instead of translating it. Accuracy drops on loud background music, overlapping speakers, strong accents, and proper nouns or slang, so review names and numbers against the video before quoting them. Timestamps appear only when the transcription provider returns reliable timing for that clip.",
  },
  {
    q: "What should I do after generating a TikTok transcript?",
    a: "Correct the draft, then copy it, download TXT, or save it to your Library. From the same transcript you can translate the spoken audio into English, export subtitles when timing is available, inspect the hook and call to action with the TikTok script extractor, or compare several videos in the Batch evidence audit. The use-case workflows and the blog guides on this site walk through each of these steps.",
  },
];
