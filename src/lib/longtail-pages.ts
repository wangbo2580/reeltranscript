// Programmatic long-tail page definitions.
// Each entry generates a static page at /{slug} via src/app/[slug]/page.tsx.
// Phase 0: 4 TikTok-focused quality pages. Add more in small batches — never flood.

export type LongtailSection = {
  heading: string;
  body?: string;
  items?: string[];
};

export type LongtailPage = {
  slug: string;
  platform: string;
  meta: {
    title: string;
    description: string;
  };
  hero: {
    h1: string;
    h1Accent: string;
    subhead: string;
    placeholder: string;
  };
  sections: LongtailSection[];
};

export const LONGTAIL_PAGES: LongtailPage[] = [
  {
    slug: "tiktok-transcript-for-creators",
    platform: "TikTok",
    meta: {
      title: "TikTok Transcript for Creators — Repurpose Any Script",
      description:
        "Extract the full spoken script from any TikTok video. Turn hooks into captions, threads, and blog posts. Free — 3 per day, no signup.",
    },
    hero: {
      h1: "TikTok Transcripts",
      h1Accent: "for Creators",
      subhead:
        "Paste a TikTok URL. Get the spoken script as clean text — ready to repurpose as a caption, thread, or blog post. 3 free per day.",
      placeholder: "https://www.tiktok.com/@creator/video/...",
    },
    sections: [
      {
        heading: "One video, a dozen content pieces",
        body: "Your best TikTok already has the words — they're just locked inside the video. Transcribing it takes seconds and unlocks the hook for a tweet, the steps for a carousel, and the story for a newsletter. Paste the link and ReelTranscript writes it all out.",
      },
      {
        heading: "What creators use TikTok transcripts for",
        items: [
          "Pulling the opening hook to use as an Instagram caption",
          "Turning a tutorial TikTok into a step-by-step blog post",
          "Building a swipe file of high-performing hooks across accounts",
          "Repurposing a 60-second video into a Twitter/X thread",
          "Studying competitor scripts to understand what structure works",
        ],
      },
      {
        heading: "Free for 3 per day, Pro for serious repurposing",
        body: "3 TikTok transcripts per day at no cost, no account needed. Pro raises that to 300 per month, covers videos up to 60 minutes, and adds .srt export for captions in your editor. Transcripts are AI-generated — skim before publishing.",
      },
    ],
  },
  {
    slug: "tiktok-to-srt",
    platform: "TikTok",
    meta: {
      title: "TikTok to SRT — Download Timestamped Subtitle File",
      description:
        "Convert any TikTok video into a .srt subtitle file with timestamps. Drop it into Premiere, DaVinci, or CapCut. Pro feature — free transcript preview.",
    },
    hero: {
      h1: "TikTok to",
      h1Accent: "SRT Subtitle File",
      subhead:
        "Paste a TikTok link. Get a timestamped .srt file ready for your video editor. Free text preview — Pro to download .srt.",
      placeholder: "https://www.tiktok.com/@creator/video/...",
    },
    sections: [
      {
        heading: "What a .srt file gives you",
        body: "An .srt file is a subtitle track: every line of speech, precisely timestamped. Drop it into Premiere Pro, DaVinci Resolve, CapCut, or any major NLE and you get burned-in captions automatically — no manual timing, no retyping. ReelTranscript generates the .srt directly from the TikTok audio.",
      },
      {
        heading: "Who downloads TikTok .srt files",
        items: [
          "Video editors adding open captions to cross-posted content",
          "Creators uploading TikToks to YouTube and needing subtitle tracks",
          "Accessibility advocates ensuring hard-of-hearing viewers can follow along",
          "Agencies captioning influencer TikToks for client campaign reports",
          "Educators captioning student presentations",
        ],
      },
      {
        heading: ".srt is a Pro feature",
        body: "Free users get the full plain-text transcript — good for reading and copy-pasting, but without timestamps. Pro ($8/month) unlocks .srt and .vtt downloads, 300 transcripts per month, and videos up to 60 minutes. This page remains out of the search index until timestamp quality passes real-source testing.",
      },
    ],
  },
  {
    slug: "tiktok-transcript-for-research",
    platform: "TikTok",
    meta: {
      title: "TikTok Transcript for Research — Quote & Analyze Content",
      description:
        "Transcribe TikTok videos to text for academic research, media analysis, and journalism. Word-for-word transcripts. 3 free per day, no signup.",
    },
    hero: {
      h1: "TikTok Transcripts",
      h1Accent: "for Research",
      subhead:
        "Paste a TikTok URL. Get a word-for-word transcript you can quote, search, and cite. No more rewatching the same clip repeatedly.",
      placeholder: "https://www.tiktok.com/@creator/video/...",
    },
    sections: [
      {
        heading: "Analyze TikTok content without watching it on loop",
        body: "Research on social media video typically means watching every clip multiple times and typing quotes by hand. ReelTranscript cuts that to a single paste — the transcript is ready to search, annotate, and cite. Works for individual videos and batch workflows.",
      },
      {
        heading: "Research and journalism use cases",
        items: [
          "Media studies: discourse and framing analysis of trending TikTok narratives",
          "Marketing research: extracting language patterns from top-performing accounts",
          "Journalism: quoting creators accurately without misattribution",
          "Brand monitoring: converting video mentions into searchable text records",
          "Sociology: studying subculture language and communication patterns at scale",
        ],
      },
      {
        heading: "Verify quotes against the original before publishing",
        body: "Transcripts are AI-generated and accurate for clear audio, but may misrender technical terms, proper nouns, or crosstalk. Always cross-check against the source video before citing in a published work.",
      },
    ],
  },
  {
    slug: "tiktok-audio-to-text",
    platform: "TikTok",
    meta: {
      title: "TikTok Audio to Text — Free Converter",
      description:
        "Convert TikTok audio to text automatically. Paste the URL, get the transcript — no download, no audio extraction step needed. 3 free per day.",
    },
    hero: {
      h1: "TikTok Audio",
      h1Accent: "to Text",
      subhead:
        "Paste a TikTok link. The audio is extracted and transcribed automatically — no downloads, no extra steps. 3 free per day, no account.",
      placeholder: "https://www.tiktok.com/@creator/video/...",
    },
    sections: [
      {
        heading: "Audio extraction is automatic",
        body: "You don't need to download the video, strip the audio, or upload anything. Paste the TikTok URL and ReelTranscript fetches the video, isolates the audio track, and runs speech recognition. The result is clean, readable text — usually in under a minute.",
      },
      {
        heading: "Why people want TikTok audio as text",
        items: [
          "Getting the spoken words from a voiceover-only TikTok with no on-screen text",
          "Extracting a verbal tutorial's steps without watching the whole video",
          "Converting a podcast-style TikTok into a readable format",
          "Checking what was said in a trending audio clip",
          "Archiving spoken content from accounts before videos are deleted",
        ],
      },
      {
        heading: "Language detection is built in",
        body: "Spoken audio is identified and transcribed in its original language — English, Spanish, Portuguese, Korean, Japanese, and 30+ others. No dropdown to set. The output matches the spoken language. Pro users get .srt files with timestamps alongside the text.",
      },
    ],
  },
];
