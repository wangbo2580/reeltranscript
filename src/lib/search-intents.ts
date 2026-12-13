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
    title: "Free TikTok Transcript Generator — No Login",
    description:
      "Paste a public TikTok URL and get clean, editable transcript text with timestamps when available. Free to start, with no account or credit card required.",
    queries: ["reeltranscript transcription tool", "tiktok transcript without signup"],
  },
  tiktokTranscript: {
    owner: "/tiktok-transcript",
    label: "TikTok Transcript",
    title: "TikTok Transcript — Read, Copy or Download",
    description:
      "Paste a public TikTok link to read its spoken words in one place. Copy a passage or download the transcript as TXT. Free to start, no signup.",
    queries: ["tiktok transcript", "tiktok video transcript"],
  },
  generatorWorkflow: {
    owner: "/tiktok-transcript-generator",
    label: "TikTok Transcript Generator",
    title: "TikTok Transcript Generator — Free Online",
    description:
      "Generate a transcript from public TikTok audio, check names and numbers against the source, and export TXT. Up to three short videos per day free, no signup.",
    queries: ["tiktok transcript generator", "tiktok transcript maker"],
  },
  videoTranscriptGenerator: {
    owner: "/tiktok-video-transcript-generator",
    label: "TikTok Video Transcript Generator",
    title: "Free TikTok Video Transcript Generator",
    description:
      "Transcribe a public TikTok video and explore timed, translated, or bilingual subtitle outputs. TXT is included; timed exports depend on timing and eligibility.",
    queries: ["tiktok video transcript generator", "free tiktok video transcript generator"],
  },
  videoToText: {
    owner: "/tiktok-video-to-text-converter",
    label: "TikTok Video to Text Converter",
    title: "Free TikTok Video to Text Converter",
    description:
      "Convert speech from a public TikTok video to editable text. Copy it into a document or download TXT for notes, briefs, or drafts. Free to start, no signup.",
    queries: ["tiktok video to text", "tiktok video to text converter", "tiktok audio to text converter"],
  },
  subtitleDownloader: {
    owner: "/tiktok-subtitle-downloader",
    label: "TikTok Subtitle Downloader",
    title: "Free TikTok Subtitle Downloader: SRT, VTT",
    description:
      "Create AI subtitles from a public TikTok for free, up to 3 short videos a day. Download TXT or export SRT or VTT when timestamps are available.",
    queries: ["tiktok subtitle downloader", "download tiktok subtitles"],
  },
  reelTranscriptReview: {
    owner: "/reeltranscript-review",
    label: "ReelTranscript Review",
    title: "ReelTranscript Review: Features & Limits",
    description:
      "A first-party ReelTranscript review: what the tool does, who it suits, where it falls short, and what to test on the free plan before paying.",
    queries: ["reeltranscript review", "is reeltranscript worth it"],
  },
  scriptExtractor: {
    owner: "/tiktok-script-extractor",
    label: "TikTok Script Extractor",
    title: "TikTok Script Extractor — Free, No Sign-Up",
    description:
      "Paste a public TikTok URL to extract its spoken script as editable text, then review the Hook, Problem, Solution, Proof, and CTA against it.",
    queries: [
      "tiktok script extractor",
      "tiktok transcript extractor",
      "tiktok script downloader",
    ],
  },
  translateToEnglish: {
    owner: "/translate-tiktok-video-to-english",
    label: "Translate TikTok Video to English",
    title: "Translate TikTok Video to English — Free",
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
    title: "Translate Russian TikTok to English",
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
    title: "TikTok Transcript with Timestamps — Free",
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
    title: "TikTok Transcript Generator Alternatives",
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
    title: "TikTok Transcript API — Early Access",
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
