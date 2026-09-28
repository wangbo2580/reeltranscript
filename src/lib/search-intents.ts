export type SearchIntent = {
  owner: string;
  label: string;
  title: string;
  description: string;
  queries: readonly string[];
};

// Search ownership contract for the core acquisition pages. Each query belongs
// to one canonical URL; supporting pages should link to that owner rather than
// present themselves as another destination for the same task.
export const SEARCH_INTENTS = {
  transcriptGenerator: {
    owner: "/",
    label: "TikTok Transcript Generator",
    title: "Free TikTok Transcript Generator — No Sign-Up",
    description:
      "Paste a public TikTok URL and get clean, editable transcript text with timestamps when available. Free to start, with no account or credit card required.",
    queries: [
      "tiktok transcript generator",
      "tiktok transcript",
      "tiktok video transcript",
      "tiktok transcript without signup",
    ],
  },
  scriptExtractor: {
    owner: "/tiktok-script-extractor",
    label: "TikTok Script Extractor",
    title: "TikTok Script Extractor — Free, No Sign-Up",
    description:
      "Paste a public TikTok URL to extract its spoken script as editable text, then review the Hook, Problem, Solution, Proof, and CTA against transcript evidence.",
    queries: [
      "tiktok script extractor",
      "tiktok transcript extractor",
      "tiktok script downloader",
    ],
  },
  translateToEnglish: {
    owner: "/translate-tiktok-video-to-english",
    label: "Translate TikTok Video to English",
    title: "Translate TikTok Video to English — Bilingual Transcript",
    description:
      "Translate a public TikTok's spoken audio into English with aligned source text, timestamps, and bilingual subtitle exports.",
    queries: [
      "translate tiktok video to english",
      "tiktok video translator to english",
      "translate tiktok audio to english",
    ],
  },
  translateFromRussian: {
    owner: "/translate-tiktok-from-russian",
    label: "Translate Russian TikTok to English",
    title: "Translate Russian TikTok to English — Timed Transcript",
    description:
      "Turn spoken Russian from a public TikTok into an editable English transcript with the source text and timestamps retained.",
    queries: [
      "translate russian tiktok to english",
      "russian tiktok translator",
      "translate tiktok from russian",
    ],
  },
  timestampedTranscript: {
    owner: "/tiktok-transcript-with-timestamps",
    label: "TikTok Transcript with Timestamps",
    title: "TikTok Transcript With Timestamps — Free Generator",
    description:
      "Create an editable TikTok transcript with source timestamps, then copy the text or export timed subtitle files.",
    queries: [
      "tiktok transcript with timestamps",
      "timestamped tiktok transcript",
      "tiktok transcript timecodes",
    ],
  },
  transcriptAlternatives: {
    owner: "/tiktok-transcript-generator-alternatives",
    label: "TikTok Transcript Generator Alternatives",
    title: "TikTok Transcript Generator Alternatives — 5 Tools Compared",
    description:
      "Compare TikTok transcript tools by free limits, pricing model, timestamps, translation, batch workflow, and best-fit use case.",
    queries: [
      "tiktok transcript generator alternatives",
      "best tiktok transcript generator",
      "tiktok transcription tools comparison",
    ],
  },
  transcriptApi: {
    owner: "/tiktok-transcript-api",
    label: "TikTok Transcript API",
    title: "TikTok Transcript API — Request Early Access",
    description:
      "Request early access to a planned TikTok transcript API for agents, RAG, automation, timestamps, structured errors, and usage-based workflows.",
    queries: [
      "tiktok transcript api",
      "tiktok transcription api",
      "tiktok video transcript api",
    ],
  },
} as const satisfies Record<string, SearchIntent>;

export type SearchIntentKey = keyof typeof SEARCH_INTENTS;
