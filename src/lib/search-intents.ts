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
} as const satisfies Record<string, SearchIntent>;

export type SearchIntentKey = keyof typeof SEARCH_INTENTS;
