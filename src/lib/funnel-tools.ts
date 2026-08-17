// Free utility tools — the SEO acquisition funnel that feeds the Pro transcription product.
// Model: cheap/deterministic free tools rank for high-volume utility keywords, then a
// contextual "conversion bridge" walks the user toward paid transcription (mp3-to-text → Pro).
// See 2026-06-30 ship plan. Order = ICP fit (subtitle/transcription first, generic audio last).

export type ToolType =
  | "srt-to-txt"
  | "vtt-to-srt"
  | "srt-editor"
  | "mp3-to-text"
  | "audio-extractor"
  | "video-to-mp3";

export type ToolStep = { n: string; t: string; d: string };
export type ToolSection = { heading: string; body?: string; items?: string[] };
export type ToolFaq = { q: string; a: string };

export type FunnelTool = {
  slug: string; // /tools/{slug}
  type: ToolType;
  label: string; // short cross-link card title
  cardDesc: string;
  meta: { title: string; description: string };
  hero: { h1: string; h1Accent: string; subhead: string };
  steps: [ToolStep, ToolStep, ToolStep];
  // Contextual conversion bridge shown after the tool succeeds.
  bridge: { line: string; ctaLabel: string; ctaHref: string };
  sections: ToolSection[];
  faqs: ToolFaq[];
};

const BRIDGE_TO_TRANSCRIBE = {
  line: "Got your file. Want the spoken words as text? Transcribe it with AI →",
  ctaLabel: "Transcribe to Text",
  ctaHref: "/tools/mp3-to-text",
};

export const FUNNEL_TOOLS: FunnelTool[] = [
  // ---- T1 subtitle tools (pure client-side, highest ICP fit: creators captioning) ----
  {
    slug: "srt-to-txt",
    type: "srt-to-txt",
    label: "SRT to TXT",
    cardDesc: "Strip timecodes from subtitles into clean plain text",
    meta: {
      title: "SRT to TXT / Text Converter — Free, No Upload",
      description:
        "Convert an SRT file to TXT or clean plain text online. Remove timecodes and cue numbers in your browser — free, instant, private, and no upload.",
    },
    hero: {
      h1: "SRT to TXT",
      h1Accent: "Converter",
      subhead:
        "Drop an .srt file (or paste it) and get clean, timecode-free text — instantly, in your browser. Nothing is uploaded.",
    },
    steps: [
      { n: "1", t: "Add your .srt", d: "Drag in a file or paste the subtitle text" },
      { n: "2", t: "We strip the codes", d: "Indices and timestamps are removed automatically" },
      { n: "3", t: "Copy or download", d: "Get clean .txt, ready to paste anywhere" },
    ],
    bridge: {
      line: "Don't have a subtitle file yet? Turn any video or audio into text first →",
      ctaLabel: "Transcribe a Video",
      ctaHref: "/tools/mp3-to-text",
    },
    sections: [
      {
        heading: "Turn subtitles into plain text",
        body:
          "An .srt file is great for video players, but useless when you just want the words. This tool removes the cue numbers and the timestamp lines (like 00:00:01,500 --> 00:00:04,000) and leaves you with clean, readable text you can paste into a doc, blog post, or email.",
      },
      {
        heading: "SRT to TXT and SRT to text are the same conversion",
        body:
          "Whether you searched for SRT to TXT, SRT to text, SRT to text file, or convert SRT file to text, the goal is the same: keep the spoken words and remove subtitle formatting. The download uses the .txt extension, so it opens in Notepad, TextEdit, Google Docs, Word, and most writing tools.",
      },
      {
        heading: "What the converter removes — and what it keeps",
        items: [
          "Removes cue numbers such as 1, 2, and 3",
          "Removes SRT and WebVTT timestamp lines",
          "Keeps the subtitle text in its original order",
          "Keeps each caption cue on its own text line",
          "Lets you copy the result or download a UTF-8 .txt file",
        ],
      },
      {
        heading: "Everything runs in your browser",
        body:
          "Your subtitle file never leaves your device. The conversion happens locally in JavaScript — there's no upload, no account, and no waiting on a server. That makes it instant and private, even for client work.",
      },
      {
        heading: "Common uses",
        items: [
          "Repurpose a captioned video's script into a blog post or newsletter",
          "Get a clean transcript to quote or translate",
          "Feed plain text into a summarizer or AI tool",
          "Proofread a script without the timecodes in the way",
        ],
      },
    ],
    faqs: [
      {
        q: "Is my subtitle file uploaded anywhere?",
        a: "No. The whole conversion runs locally in your browser. The file is never sent to a server.",
      },
      {
        q: "Does it work with .vtt files too?",
        a: "Yes — it parses both SRT and WebVTT timestamps. If you want to keep timecodes and just change format, use the VTT to SRT tool instead.",
      },
      {
        q: "Can I convert an SRT file to a TXT file without installing software?",
        a: "Yes. Add the SRT file in this page and download the cleaned result as a .txt file. The conversion runs in your browser, so there is nothing to install and no server upload.",
      },
      {
        q: "What if I only have the video, not a subtitle file?",
        a: "Use the MP3 to Text tool to transcribe the audio first, then export. ReelTranscript can also caption TikTok, Instagram, and Facebook videos from a link.",
      },
    ],
  },
  {
    slug: "vtt-to-srt",
    type: "vtt-to-srt",
    label: "VTT to SRT",
    cardDesc: "Convert WebVTT captions to SRT subtitle format",
    meta: {
      title: "VTT to SRT Converter — Free Online Subtitle Converter",
      description:
        "Convert WebVTT (.vtt) captions to SRT (.srt) format free, in your browser. Fixes timestamp format automatically. No upload, no signup.",
    },
    hero: {
      h1: "VTT to SRT",
      h1Accent: "Converter",
      subhead:
        "Convert WebVTT captions to .srt in one step — timestamps are reformatted automatically. Runs locally, nothing uploaded.",
    },
    steps: [
      { n: "1", t: "Add your .vtt", d: "Drag in a WebVTT file or paste it" },
      { n: "2", t: "We reformat it", d: "Dot timestamps become SRT commas; headers removed" },
      { n: "3", t: "Download .srt", d: "Ready for any player or upload" },
    ],
    bridge: BRIDGE_TO_TRANSCRIBE,
    sections: [
      {
        heading: "WebVTT and SRT, made compatible",
        body:
          "WebVTT (.vtt) is the web's caption format; SRT (.srt) is what most video editors, players, and social uploaders expect. The two differ in small but breaking ways — VTT uses a WEBVTT header and dot-separated milliseconds (00:00:01.500), SRT uses numbered cues and comma-separated milliseconds (00:00:01,500). This tool fixes all of that automatically.",
      },
      {
        heading: "Private and instant",
        body:
          "Conversion happens entirely in your browser. No file is uploaded, no account is needed, and there's no size cap from a server — making it safe for client and confidential work.",
      },
      {
        heading: "Common uses",
        items: [
          "Prep captions downloaded from a web player for a video editor",
          "Convert auto-generated VTT into SRT for social uploads",
          "Standardize a mixed folder of caption files",
        ],
      },
    ],
    faqs: [
      {
        q: "Will the timestamps stay accurate?",
        a: "Yes. Only the format changes (dots to commas, header and styling removed). The actual times are preserved exactly.",
      },
      {
        q: "Can I go the other way, SRT to VTT?",
        a: "This page outputs SRT. If you need plain text instead, use SRT to TXT. Tell us if you'd like an SRT-to-VTT page added.",
      },
    ],
  },
  {
    slug: "srt-editor",
    type: "srt-editor",
    label: "SRT Editor",
    cardDesc: "Edit subtitle text and shift timing online",
    meta: {
      title: "SRT Editor — Edit & Time-Shift Subtitles Online Free",
      description:
        "Edit subtitle text and shift all timings (fix out-of-sync captions) in your browser. Free SRT editor, no upload, export back to .srt.",
    },
    hero: {
      h1: "Online SRT",
      h1Accent: "Editor",
      subhead:
        "Fix subtitle text and re-sync timing in your browser. Shift every cue by a few seconds, edit lines, and export clean .srt.",
    },
    steps: [
      { n: "1", t: "Load your .srt", d: "Drag in a file or paste subtitles" },
      { n: "2", t: "Edit & shift", d: "Fix typos and nudge all timings to re-sync" },
      { n: "3", t: "Export .srt", d: "Download the corrected subtitle file" },
    ],
    bridge: BRIDGE_TO_TRANSCRIBE,
    sections: [
      {
        heading: "Fix captions without desktop software",
        body:
          "Captions a second or two out of sync? Typo in a line? You don't need Aegisub or a video editor for small fixes. Load your .srt, edit the text inline, and shift every cue forward or back by a set number of seconds to re-sync with the video — then export a clean file.",
      },
      {
        heading: "Local and private",
        body:
          "Editing happens in your browser. The file isn't uploaded, so it's instant and safe for confidential or client subtitles.",
      },
      {
        heading: "Common uses",
        items: [
          "Re-sync captions that drift after a re-encode",
          "Quick typo and punctuation fixes before publishing",
          "Shift timing after trimming an intro off a video",
        ],
      },
    ],
    faqs: [
      {
        q: "Can I shift only some cues?",
        a: "This tool shifts all cues by the same offset, which fixes the most common 'whole track is off by N seconds' problem. For per-cue retiming, export and open in a desktop editor.",
      },
      {
        q: "Is the file uploaded?",
        a: "No. All editing is local to your browser.",
      },
    ],
  },

  // ---- T3 the conversion bridge itself: upload audio → AI transcription ----
  {
    slug: "mp3-to-text",
    type: "mp3-to-text",
    label: "MP3 to Text",
    cardDesc: "Transcribe an audio file to text with AI",
    meta: {
      title: "MP3 to Text — Free AI Audio Transcription",
      description:
        "Upload an MP3, M4A, or WAV and get an accurate AI transcript. Free — 3 per day, up to 5 minutes. Pro handles 60-minute files with .srt export.",
    },
    hero: {
      h1: "MP3 to Text",
      h1Accent: "with AI",
      subhead:
        "Upload an audio file and get a clean, accurate transcript. Free — 3 per day, files up to 5 minutes. No signup to start.",
    },
    steps: [
      { n: "1", t: "Upload audio", d: "MP3, M4A, WAV, AAC or OGG — up to 5 min free" },
      { n: "2", t: "AI transcribes", d: "Auto-detects language and converts speech to text" },
      { n: "3", t: "Copy or download", d: ".txt for everyone; .srt with timestamps on Pro" },
    ],
    bridge: {
      line: "Need long files, subtitle exports, a saved Library, or batch research? Pro is $8/month.",
      ctaLabel: "See Pro",
      ctaHref: "/#pricing",
    },
    sections: [
      {
        heading: "Turn any recording into text",
        body:
          "Upload a podcast clip, interview, voice memo, lecture, or meeting recording and ReelTranscript converts the speech to clean, editable text. It auto-detects the language and handles 30+ languages. You get a copy-ready .txt instantly — and on Pro, a timestamped .srt for subtitles.",
      },
      {
        heading: "Free vs Pro",
        body:
          "Free gives you 3 transcripts per day for files up to 5 minutes, with no account needed. Pro ($8/month or $59/year) includes 300 transcripts and 900 transcription minutes per month, handles files up to 60 minutes, and adds .srt/.vtt export, an unlimited saved Library, and a batch workspace for recurring research.",
      },
      {
        heading: "Accurate, but always review",
        body:
          "Transcripts are AI-generated. Accuracy depends on audio quality, accents, overlapping speakers, and background music — so review names, numbers, and quotes before publishing.",
      },
      {
        heading: "Common uses",
        items: [
          "Transcribe a podcast episode for show notes and a blog post",
          "Turn an interview recording into a quotable document",
          "Caption a voiceover with a downloadable .srt (Pro)",
          "Make a lecture or meeting searchable as text",
        ],
      },
    ],
    faqs: [
      {
        q: "What file types can I upload?",
        a: "MP3, M4A, WAV, AAC, and OGG. Free files are limited to 5 minutes; Pro handles up to 60 minutes.",
      },
      {
        q: "Is my audio stored?",
        a: "The uploaded audio is processed for transcription and not retained by ReelTranscript. The transcript is only stored in your cloud Library if you sign in and explicitly choose Save.",
      },
      {
        q: "Can I get subtitles (.srt) with timestamps?",
        a: "Yes, on Pro. Free output is .txt; Pro adds a timestamped .srt download for captioning.",
      },
      {
        q: "Do I need an account?",
        a: "Not for free use. Pro requires Google sign-in so your subscription is tied to your account.",
      },
    ],
  },

  // ---- T2 ffmpeg.wasm audio extraction (broad funnel, lower ICP → last) ----
  {
    slug: "audio-extractor",
    type: "audio-extractor",
    label: "Audio Extractor",
    cardDesc: "Pull the audio track out of any video file",
    meta: {
      title: "Audio Extractor — Extract WAV or MP3 from Video Free",
      description:
        "Extract the audio track from any video as WAV or MP3 in your browser. No upload, no watermark, no signup. Fast, private, and free.",
    },
    hero: {
      h1: "Audio",
      h1Accent: "Extractor",
      subhead:
        "Pull the sound out of any video and choose an editable WAV or compact MP3 — right in your browser. No upload or signup.",
    },
    steps: [
      { n: "1", t: "Choose a video", d: "MP4, MOV, WebM, MKV and more" },
      { n: "2", t: "We extract the audio", d: "Processed locally with in-browser ffmpeg" },
      { n: "3", t: "Choose WAV or MP3", d: "Keep an editing copy or a smaller listening file" },
    ],
    bridge: BRIDGE_TO_TRANSCRIBE,
    sections: [
      {
        heading: "Get just the audio from a video",
        body:
          "Want the soundtrack, a quote, or the voice from a video without the picture? This tool extracts the audio track as WAV for editing or MP3 for a smaller listening file. It runs entirely in your browser using WebAssembly — your video is never uploaded to a server.",
      },
      {
        heading: "Private, no watermarks, no limits from us",
        body:
          "Because processing is local, there's no upload wait, no watermark, and no account. Large files are limited only by your device's memory, not by a server cap.",
      },
      {
        heading: "Common uses",
        items: [
          "Save a video's audio to listen to like a podcast",
          "Pull a voiceover to transcribe or caption",
          "Extract music or sound for editing",
        ],
      },
    ],
    faqs: [
      {
        q: "Is my video uploaded?",
        a: "No. Extraction runs locally in your browser with WebAssembly ffmpeg. The video never leaves your device.",
      },
      {
        q: "The first run is slow — why?",
        a: "The in-browser converter (about 25 MB) loads once on first use, then is cached. After that, extraction is fast.",
      },
      {
        q: "Should I choose WAV or MP3?",
        a: "Choose WAV when you want an uncompressed editing or transcription file. Choose MP3 when you want a smaller file for listening and sharing.",
      },
      {
        q: "Can I get the words, not just the audio?",
        a: "Yes — after extracting, use MP3 to Text to transcribe the audio into editable text.",
      },
    ],
  },
  {
    slug: "extract-audio-from-video",
    type: "audio-extractor",
    label: "Extract Audio from Video",
    cardDesc: "Convert a video to an audio file, free and private",
    meta: {
      title: "Extract Audio from Video — Free Online, No Upload",
      description:
        "Extract audio from any video file to MP3 for free, directly in your browser. No upload, no signup, no watermark. Works with MP4, MOV, WebM and more.",
    },
    hero: {
      h1: "Extract Audio",
      h1Accent: "from Video",
      subhead:
        "Convert any video into an MP3 audio file — locally in your browser. Nothing is uploaded, and there's no watermark or signup.",
    },
    steps: [
      { n: "1", t: "Select your video", d: "MP4, MOV, WebM, MKV, AVI and more" },
      { n: "2", t: "Audio is extracted", d: "Done locally — your file stays on your device" },
      { n: "3", t: "Save as MP3", d: "Download the audio in one click" },
    ],
    bridge: BRIDGE_TO_TRANSCRIBE,
    sections: [
      {
        heading: "Video in, audio out",
        body:
          "Drop in a video and get back just the audio as an MP3. Whether it's a lecture, an interview, a meeting recording, or a clip you want to listen to on the go, this tool strips the audio track cleanly — and does it all in your browser, with no upload.",
      },
      {
        heading: "Why in-browser matters",
        body:
          "Most 'free' online converters upload your video to their servers, add watermarks, or cap file size. Here, the conversion runs locally with WebAssembly, so your file stays private, there's no watermark, and the only limit is your device.",
      },
      {
        heading: "Common uses",
        items: [
          "Turn a recorded talk into an audio file for your phone",
          "Extract a voiceover to transcribe into text",
          "Grab the audio from a screen recording or webinar",
        ],
      },
    ],
    faqs: [
      {
        q: "Does my video get uploaded?",
        a: "No. Everything happens in your browser using WebAssembly ffmpeg — the file never leaves your computer.",
      },
      {
        q: "What output format do I get?",
        a: "MP3 audio. It works well for listening, editing, and transcription.",
      },
      {
        q: "Now I want the transcript — what next?",
        a: "Use MP3 to Text to turn the extracted audio into editable text, or paste a TikTok/Instagram/Facebook link to transcribe directly.",
      },
    ],
  },
  {
    slug: "video-to-mp3",
    type: "video-to-mp3",
    label: "Video to MP3",
    cardDesc: "Convert video files to MP3 audio in your browser",
    meta: {
      title: "Video to MP3 Converter — Free, In-Browser, No Upload",
      description:
        "Convert video to MP3 free in your browser. No upload, no watermark, no signup. Fast, private conversion for MP4, MOV, WebM and more.",
    },
    hero: {
      h1: "Video to MP3",
      h1Accent: "Converter",
      subhead:
        "Convert any video to an MP3 audio file — locally, privately, and free. No upload, no watermark, no account.",
    },
    steps: [
      { n: "1", t: "Pick a video", d: "MP4, MOV, WebM, MKV, AVI and more" },
      { n: "2", t: "Choose MP3 quality", d: "128, 192, or 256 kbps" },
      { n: "3", t: "Download", d: "Save the converted MP3 to your device" },
    ],
    bridge: BRIDGE_TO_TRANSCRIBE,
    sections: [
      {
        heading: "Convert video to MP3, privately",
        body:
          "This converter turns a video file into an MP3 you can play anywhere. It runs in your browser with WebAssembly, so unlike most online converters it never uploads your file, never adds a watermark, and never asks you to sign up.",
      },
      {
        heading: "Choose the MP3 size and quality",
        body:
          "Use 128 kbps for speech and smaller files, 192 kbps for a balanced default, or 256 kbps when music quality matters more than file size.",
      },
      {
        heading: "Common uses",
        items: [
          "Listen to a talk, sermon, or lecture as audio",
          "Extract a song or soundtrack from a video",
          "Prepare audio for transcription or a podcast feed",
        ],
      },
    ],
    faqs: [
      {
        q: "Is there a file size limit?",
        a: "There's no server limit because nothing is uploaded — the practical limit is your device's available memory.",
      },
      {
        q: "Which MP3 quality should I use?",
        a: "For spoken audio, 128 kbps is usually enough. Choose 192 kbps for a balanced default or 256 kbps for music and higher-quality source files.",
      },
      {
        q: "Can I turn the audio into text afterward?",
        a: "Yes. Use MP3 to Text to transcribe the converted audio.",
      },
    ],
  },
];

export function getTool(slug: string): FunnelTool | undefined {
  return FUNNEL_TOOLS.find((t) => t.slug === slug);
}

// Cross-link cards (used in the "Also try" grid on every tool page).
export const TOOL_CARDS = FUNNEL_TOOLS.map((t) => ({
  href: `/tools/${t.slug}`,
  title: t.label,
  desc: t.cardDesc,
}));

export const TOOL_ROUTES = FUNNEL_TOOLS.map((t) => `/tools/${t.slug}`);
