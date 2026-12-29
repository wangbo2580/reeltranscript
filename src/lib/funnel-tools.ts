// Free utility tools — the SEO acquisition funnel that feeds the Pro transcription product.
// Model: cheap/deterministic free tools rank for high-volume utility keywords, then a
// contextual "conversion bridge" walks the user toward paid transcription (mp3-to-text → Pro).
// See 2026-06-30 ship plan. Order = ICP fit (subtitle/transcription first, generic audio last).

export type ToolType =
  | "srt-to-txt"
  | "srt-to-vtt"
  | "vtt-to-txt"
  | "vtt-to-srt"
  | "srt-to-word"
  | "vtt-to-word"
  | "srt-to-pdf"
  | "vtt-to-pdf"
  | "subtitle-converter"
  | "srt-editor"
  | "remove-timestamps-from-transcript"
  | "merge-srt-files"
  | "srt-time-shifter"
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
  relatedSlugs?: string[];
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
    slug: "srt-to-vtt",
    type: "srt-to-vtt",
    label: "SRT to VTT",
    cardDesc: "Convert SRT captions to WebVTT without changing timing",
    meta: {
      title: "SRT to VTT Converter — Free, No Upload",
      description:
        "Convert SRT subtitles to WebVTT (.vtt) in your browser. Preserve cue timing and text, add the WEBVTT header, and download free with no upload or signup.",
    },
    hero: {
      h1: "SRT to VTT",
      h1Accent: "Converter",
      subhead:
        "Turn an .srt subtitle file into standards-based WebVTT while preserving cue order, text, and timing. Free, private, and processed in your browser.",
    },
    steps: [
      { n: "1", t: "Add your SRT", d: "Choose a file or paste the subtitle text" },
      { n: "2", t: "Convert locally", d: "Commas become VTT dots and the header is added" },
      { n: "3", t: "Download .vtt", d: "Use the result in a web video player" },
    ],
    bridge: BRIDGE_TO_TRANSCRIBE,
    relatedSlugs: ["srt-time-shifter", "merge-srt-files", "srt-editor", "vtt-to-srt"],
    sections: [
      {
        heading: "Convert SRT captions for the web",
        body:
          "SRT and WebVTT describe the same timed-caption job, but browsers expect WebVTT syntax. This converter adds the WEBVTT header, changes millisecond separators from commas to dots, removes SRT cue numbers, and leaves the actual cue timing and subtitle text intact.",
      },
      {
        heading: "What stays unchanged",
        items: [
          "Every cue keeps its original start and end time",
          "Multiline subtitle text stays attached to the same cue",
          "Cue order is preserved",
          "The generated file uses UTF-8 text and the .vtt extension",
        ],
      },
      {
        heading: "Private browser-side conversion",
        body:
          "The SRT file is parsed and converted on your device. ReelTranscript does not upload or store it, so the tool is suitable for client captions and unpublished material as long as your own device is trusted.",
      },
    ],
    faqs: [
      { q: "Does converting SRT to VTT change the timing?", a: "No. The tool changes subtitle syntax, not cue times. Review the result if the source file already contained malformed or overlapping cues." },
      { q: "Can I paste SRT text instead of choosing a file?", a: "Yes. Paste the complete SRT content, convert it, then copy the WebVTT output or download the .vtt file." },
      {
        q: "Does the converter keep the cue numbers?",
        a: "No. SRT cue numbers are removed because WebVTT identifies cues by their timing instead. Cue order and subtitle text stay exactly the same.",
      },
      {
        q: "Will accented characters and non-Latin scripts survive?",
        a: "Yes. The output is UTF-8 text with a .vtt extension, so accents and non-Latin scripts carry over. If your source file uses another encoding, save it as UTF-8 before converting.",
      },
      {
        q: "Can I use the result in an HTML5 video player?",
        a: "Yes. WebVTT is the track format browsers expect. Reference the .vtt file in a track element with kind captions or subtitles and the browser renders the cues.",
      },
      {
        q: "Is there a file size limit?",
        a: "No server limit, because the file is converted on your device. Very large files are limited only by your browser's available memory.",
      },
    ],
  },
  {
    slug: "vtt-to-txt",
    type: "vtt-to-txt",
    label: "VTT to TXT",
    cardDesc: "Remove WebVTT timecodes and keep the spoken text",
    meta: {
      title: "VTT to TXT Converter — Free WebVTT to Text",
      description:
        "Convert a WebVTT file to clean TXT online. Remove the WEBVTT header, timestamps, cue settings, and numbers locally in your browser — no upload or signup.",
    },
    hero: {
      h1: "VTT to TXT",
      h1Accent: "Converter",
      subhead:
        "Strip WebVTT formatting and keep the readable transcript as a plain .txt file. Nothing is uploaded, and you can edit the result before download.",
    },
    steps: [
      { n: "1", t: "Add your VTT", d: "Choose a .vtt file or paste its contents" },
      { n: "2", t: "Remove timecodes", d: "Headers and cue timing are stripped locally" },
      { n: "3", t: "Copy or download", d: "Save the remaining words as UTF-8 text" },
    ],
    bridge: BRIDGE_TO_TRANSCRIBE,
    relatedSlugs: ["remove-timestamps-from-transcript", "subtitle-converter", "srt-to-txt", "srt-to-word"],
    sections: [
      {
        heading: "Turn WebVTT captions into readable text",
        body:
          "WebVTT contains headers, timestamps, optional cue settings, and caption text. Those controls are useful to a video player but distracting in notes or a document. This tool parses the cues and outputs only their text in the original order.",
      },
      {
        heading: "Useful when the words matter more than timing",
        items: [
          "Create a clean transcript from exported web captions",
          "Move subtitle text into a document or research note",
          "Proofread spoken content without cue syntax",
          "Prepare caption text for a translation or summarization workflow",
        ],
      },
      {
        heading: "No server upload",
        body:
          "Parsing happens in your browser. The original VTT and converted text stay on your device unless you copy or save them somewhere yourself.",
      },
    ],
    faqs: [
      { q: "Is VTT to TXT the same as VTT to text?", a: "Yes. TXT is the plain-text file extension. Both phrases mean keeping the caption words while removing WebVTT timing and control lines." },
      { q: "Will it keep speaker labels?", a: "Speaker labels that are part of the cue text remain. Timing lines and WebVTT structure are removed." },
    ],
  },
  {
    slug: "srt-to-word",
    type: "srt-to-word",
    label: "SRT to Word",
    cardDesc: "Turn SRT captions into an editable Word document",
    meta: {
      title: "SRT to Word Converter — Free DOCX Download",
      description:
        "Convert SRT subtitles to an editable Word DOCX document in your browser. Remove cue numbers and timestamps, review the text, and download with no upload.",
    },
    hero: {
      h1: "SRT to Word",
      h1Accent: "Converter",
      subhead:
        "Remove SRT timecodes and cue numbers, review the transcript, and download a real editable .docx document — all in your browser.",
    },
    steps: [
      { n: "1", t: "Add the SRT", d: "Choose a subtitle file or paste its contents" },
      { n: "2", t: "Review the text", d: "Edit the clean transcript before export" },
      { n: "3", t: "Download DOCX", d: "Open the document in Word or a compatible editor" },
    ],
    bridge: BRIDGE_TO_TRANSCRIBE,
    sections: [
      {
        heading: "Create an editable document from subtitles",
        body:
          "An SRT file mixes readable dialogue with cue numbers and timing syntax. The converter extracts the caption text in order and packages it as a DOCX document for editing, comments, review, or handoff.",
      },
      {
        heading: "What the Word document contains",
        items: [
          "A simple document title and clean transcript paragraphs",
          "No SRT cue numbers or timestamp lines",
          "Editable Unicode text rather than a screenshot",
          "No invented speaker names or formatting not present in the source",
        ],
      },
      {
        heading: "Local processing with an explicit export",
        body:
          "Your subtitle text is parsed in the browser. The DOCX file is created only when you click download; ReelTranscript does not receive or store the source file.",
      },
    ],
    faqs: [
      { q: "Is the output a real DOCX file?", a: "Yes. The download is a standard .docx document that can be opened in Microsoft Word, Google Docs, LibreOffice, and other compatible editors." },
      { q: "Are timestamps included in the Word file?", a: "No. This page produces a clean reading document. Use an SRT or VTT conversion page when you need to preserve subtitle timing." },
    ],
  },
  {
    slug: "vtt-to-word",
    type: "vtt-to-word",
    label: "VTT to Word",
    cardDesc: "Convert WebVTT captions into an editable DOCX",
    meta: {
      title: "VTT to Word Converter — Free WebVTT to DOCX",
      description:
        "Convert WebVTT captions to an editable Word DOCX file. Remove VTT headers and timestamps locally in your browser, then review and download the text.",
    },
    hero: {
      h1: "VTT to Word",
      h1Accent: "Converter",
      subhead:
        "Turn a WebVTT caption file into a clean, editable Word document without uploading the source to a server.",
    },
    steps: [
      { n: "1", t: "Add the VTT", d: "Choose the caption file or paste its contents" },
      { n: "2", t: "Clean and review", d: "Headers and timecodes are removed" },
      { n: "3", t: "Download DOCX", d: "Continue editing in Word or Google Docs" },
    ],
    bridge: BRIDGE_TO_TRANSCRIBE,
    sections: [
      { heading: "Move WebVTT text into a document", body: "WebVTT is designed for timed web captions, not collaborative editing. This converter extracts the cue text, preserves its reading order, and creates a lightweight DOCX for notes, revision, or client review." },
      { heading: "A clean export, without invented structure", items: ["Removes the WEBVTT header and timecodes", "Keeps caption text in cue order", "Creates editable DOCX paragraphs", "Leaves uncertain wording exactly as supplied for human review"] },
      { heading: "Your source stays in the browser", body: "Both parsing and document creation run on your device. The VTT file is not sent to ReelTranscript or retained by the service." },
    ],
    faqs: [
      { q: "Can Word open the downloaded file directly?", a: "Yes. It is a standard DOCX file. Other DOCX-compatible editors can open it too." },
      { q: "Does it convert WebVTT styles and positioning?", a: "No. This workflow is for readable transcript text. Styling, positioning, and cue timing are intentionally removed." },
    ],
  },
  {
    slug: "srt-to-pdf",
    type: "srt-to-pdf",
    label: "SRT to PDF",
    cardDesc: "Format subtitle text for printing or saving as PDF",
    meta: {
      title: "SRT to PDF Converter — Free, No Upload",
      description:
        "Convert SRT subtitles to a clean printable document and save it as PDF. Remove cue numbers and timestamps locally in your browser with no upload or signup.",
    },
    hero: {
      h1: "SRT to PDF",
      h1Accent: "Converter",
      subhead:
        "Turn SRT captions into a clean document, then print or save it as PDF with your browser's native PDF workflow. Unicode text stays on your device.",
    },
    steps: [
      { n: "1", t: "Add the SRT", d: "Choose a file or paste subtitle text" },
      { n: "2", t: "Review the document", d: "Timecodes and cue numbers are removed" },
      { n: "3", t: "Save as PDF", d: "Use the browser print dialog to create the PDF" },
    ],
    bridge: BRIDGE_TO_TRANSCRIBE,
    sections: [
      { heading: "Create a readable PDF from SRT captions", body: "The converter extracts the subtitle text and lays it out in a print-ready document. Your browser then creates the PDF, which avoids uploading the source and preserves the fonts available on your device." },
      { heading: "Why the browser print dialog is used", body: "Browser-native PDF output handles a wider range of scripts and local fonts than a small embedded PDF font. Choose Save as PDF in the print destination, review page size and margins, then save the file." },
      { heading: "What is removed", items: ["SRT cue numbers", "Start and end timestamp lines", "Blank control blocks", "Malformed blocks that contain no valid timed cue"] },
    ],
    faqs: [
      { q: "Does the file upload before PDF creation?", a: "No. Subtitle parsing happens locally, and your browser creates the PDF through its print dialog." },
      { q: "Why does a print window open?", a: "Selecting Save as PDF in the native print dialog creates a real PDF while preserving the text and fonts supported by your device." },
    ],
  },
  {
    slug: "vtt-to-pdf",
    type: "vtt-to-pdf",
    label: "VTT to PDF",
    cardDesc: "Turn WebVTT caption text into a printable PDF",
    meta: {
      title: "VTT to PDF Converter — Free WebVTT to PDF",
      description:
        "Convert WebVTT captions to a clean printable document and save as PDF. Remove headers and timestamps in your browser — private, free, and no signup.",
    },
    hero: {
      h1: "VTT to PDF",
      h1Accent: "Converter",
      subhead:
        "Remove WebVTT control lines, review the readable transcript, and save a clean PDF through your browser without uploading the caption file.",
    },
    steps: [
      { n: "1", t: "Add the VTT", d: "Choose a WebVTT file or paste it" },
      { n: "2", t: "Prepare the text", d: "Headers, cue settings, and timestamps are removed" },
      { n: "3", t: "Save as PDF", d: "Print the clean document to PDF" },
    ],
    bridge: BRIDGE_TO_TRANSCRIBE,
    sections: [
      { heading: "Make WebVTT captions easier to read and share", body: "A PDF is useful when a reviewer needs the spoken text without player-specific syntax. The converter keeps cue text in order and sends a clean document to the browser's print-to-PDF flow." },
      { heading: "Designed for language coverage", body: "The printable document uses fonts from your device instead of forcing every language through one embedded font. Always inspect names, symbols, right-to-left text, and line breaks in the print preview before saving." },
      { heading: "Local and editable before export", items: ["No VTT upload", "Editable transcript preview", "Native page-size and margin controls", "Copy and TXT fallback remain available"] },
    ],
    faqs: [
      { q: "Can I edit the text before saving the PDF?", a: "Yes. Edit the cleaned transcript in the result box, then open the print-to-PDF view." },
      { q: "Are VTT timestamps printed?", a: "No. This page creates a reading document. Use VTT to SRT when timing must remain in the output." },
    ],
  },
  {
    slug: "subtitle-converter",
    type: "subtitle-converter",
    label: "Subtitle Converter",
    cardDesc: "Convert SRT or VTT into TXT, SRT, VTT, Word, or PDF",
    meta: {
      title: "SRT/VTT/TXT Subtitle Converter — Word & PDF",
      description:
        "Convert SRT or VTT subtitle files to TXT, SRT, VTT, Word DOCX, or PDF in your browser. Free, private, no upload, and no signup.",
    },
    hero: {
      h1: "Online Subtitle",
      h1Accent: "Converter",
      subhead:
        "Add an SRT or WebVTT file once, choose the output you need, and convert it locally to TXT, SRT, VTT, Word, or a printable PDF.",
    },
    steps: [
      { n: "1", t: "Add subtitles", d: "Choose SRT or VTT, or paste the source" },
      { n: "2", t: "Choose a format", d: "TXT, SRT, VTT, DOCX, or printable PDF" },
      { n: "3", t: "Review and save", d: "Edit the output before downloading" },
    ],
    bridge: BRIDGE_TO_TRANSCRIBE,
    relatedSlugs: ["vtt-to-txt", "srt-to-txt", "remove-timestamps-from-transcript", "merge-srt-files", "srt-time-shifter", "srt-editor"],
    sections: [
      { heading: "One converter for the common subtitle handoffs", body: "Use timed SRT or VTT when a video player needs cue timing. Use TXT, Word, or PDF when a person needs readable dialogue. The converter parses the source once and lets you choose the appropriate output without sending the file to a server." },
      { heading: "Available outputs", items: ["SRT with numbered cues and comma-separated milliseconds", "WebVTT with its required header and dot-separated milliseconds", "Plain UTF-8 TXT without timing", "Editable Word DOCX", "Browser-native print or Save as PDF"] },
      { heading: "Conversion does not repair the source audio", body: "The tool preserves parsed cue timing and text. It cannot recover missing words, identify speakers, or correct an inaccurate transcript automatically; review the result against the media when accuracy matters." },
    ],
    faqs: [
      { q: "Which subtitle formats can I upload?", a: "The converter accepts SRT and WebVTT text. It does not currently parse ASS, SSA, TTML, SCC, or proprietary editor formats." },
      { q: "Which format should I choose?", a: "Choose SRT for broad editor compatibility, VTT for web players, TXT for plain text, DOCX for editing, or PDF for a fixed reading copy." },
      { q: "Can I edit the output before downloading?", a: "Yes. The converted text opens in an editor on the page so you can fix typos or rewrap lines, then save the result." },
      { q: "Does the converter change the timing?", a: "No. It preserves parsed cue timing and text. It cannot recover missing words, identify speakers, or correct an inaccurate transcript." },
      { q: "Is the PDF generated on a server?", a: "No. The PDF is produced by your browser's print or Save as PDF step, so the subtitle file never leaves your device." },
    ],
  },
  {
    slug: "srt-to-txt",
    type: "srt-to-txt",
    label: "SRT to TXT",
    cardDesc: "Strip timecodes from subtitles into clean plain text",
    meta: {
      title: "SRT to TXT Converter — Free, No Upload",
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
    relatedSlugs: ["remove-timestamps-from-transcript", "merge-srt-files", "srt-time-shifter", "subtitle-converter"],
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
        a: "Use the MP3 to Text tool to transcribe the audio first, then export. ReelTranscript can also transcribe TikTok and Instagram videos from a public link.",
      },
      {
        q: "Does it keep line breaks between captions?",
        a: "Yes. Each caption cue stays on its own line, so the paragraphs follow the subtitle timing rather than sentence structure. Rejoin lines in your editor if you prefer flowing paragraphs.",
      },
      {
        q: "Is the downloaded .txt file UTF-8?",
        a: "Yes. The download is UTF-8 text, so it opens correctly in Notepad, TextEdit, Google Docs, and Word.",
      },
      {
        q: "Can I paste the subtitle text instead of choosing a file?",
        a: "Yes. Paste the SRT or WebVTT content into the box, convert it, then copy the clean text or download the .txt file.",
      },
    ],
  },
  {
    slug: "vtt-to-srt",
    type: "vtt-to-srt",
    label: "VTT to SRT",
    cardDesc: "Convert WebVTT captions to SRT subtitle format",
    meta: {
      title: "VTT to SRT Converter — Free Online",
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
    relatedSlugs: ["merge-srt-files", "srt-time-shifter", "srt-editor", "subtitle-converter"],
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
        a: "Yes. Use the SRT to VTT converter to change comma-separated SRT timestamps into WebVTT timestamps and add the required WEBVTT header.",
      },
      {
        q: "Does it remove WebVTT styling and positioning?",
        a: "Yes. Cue settings such as position, line, and align have no SRT equivalent, so they are dropped together with the WEBVTT header. Only the timed caption text is kept.",
      },
      {
        q: "Will the .srt work in video editors and social uploaders?",
        a: "Yes. SRT is the subtitle format most editors, players, and social platforms accept. If a platform rejects the file, check that it is saved as UTF-8 and uses comma-separated milliseconds.",
      },
      {
        q: "Can I convert several files at once?",
        a: "Not on this page. Each conversion handles one file; run it again for each additional subtitle file.",
      },
    ],
  },
  {
    slug: "srt-editor",
    type: "srt-editor",
    label: "SRT Editor",
    cardDesc: "Edit subtitle text and shift timing online",
    meta: {
      title: "SRT Editor — Edit & Time-Shift Subtitles",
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
    relatedSlugs: ["srt-time-shifter", "merge-srt-files", "remove-timestamps-from-transcript", "subtitle-converter"],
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

  {
    slug: "remove-timestamps-from-transcript",
    type: "remove-timestamps-from-transcript",
    label: "Remove Transcript Timestamps",
    cardDesc: "Strip timecodes and cue numbers while keeping readable text",
    meta: {
      title: "Remove Timestamps from a Transcript — Free",
      description:
        "Remove timestamps from a transcript, SRT, or WebVTT file in your browser. Keep the spoken text, edit the result, and download TXT privately.",
    },
    hero: {
      h1: "Remove Timestamps from",
      h1Accent: "Transcript",
      subhead:
        "Paste timestamped text or open an SRT/VTT file. The cleaner removes timecodes and cue numbers while preserving the spoken words for notes, prompts, and documents.",
    },
    steps: [
      { n: "1", t: "Add the transcript", d: "Paste text or choose TXT, SRT, or VTT" },
      { n: "2", t: "Remove timecodes", d: "Common timestamp styles and subtitle controls are stripped locally" },
      { n: "3", t: "Review and export", d: "Edit, copy, or download the clean TXT result" },
    ],
    bridge: {
      line: "Need a fresh transcript from a TikTok URL instead of cleaning an existing file?",
      ctaLabel: "Create a TikTok Transcript",
      ctaHref: "/",
    },
    relatedSlugs: ["srt-to-txt", "vtt-to-txt", "srt-to-word", "subtitle-converter"],
    sections: [
      {
        heading: "Clean timestamps without flattening the transcript",
        body:
          "The cleaner recognizes common bracketed timestamps, line-leading minute and second markers, SRT cue numbers, SRT time ranges, and WebVTT time ranges. It removes those controls while keeping the text in its original order so the result remains easy to review.",
      },
      {
        heading: "Use the clean text for reading and analysis",
        items: [
          "Paste a shorter transcript into an AI assistant without spending tokens on timecodes",
          "Move subtitle text into a document, brief, or research note",
          "Keep one caption cue per line so uncertain wording remains easy to find",
          "Edit the cleaned output before copying or downloading it",
        ],
      },
      {
        heading: "Your file stays in the browser",
        body:
          "Cleaning is deterministic and runs on your device. The transcript is not uploaded to ReelTranscript. That makes the tool useful for client drafts and unpublished material, although you should still use a trusted device and follow your own data-handling rules.",
      },
    ],
    faqs: [
      { q: "Which timestamp styles can it remove?", a: "It handles SRT and WebVTT cue ranges plus common line prefixes such as [00:12], 00:12, and 00:12:03.500. Review unusual speaker labels or custom time formats after cleaning." },
      { q: "Does it rewrite or summarize the transcript?", a: "No. It removes recognizable timing controls and leaves the spoken text for you to edit. It does not paraphrase, summarize, or send the text to an AI model." },
      { q: "Can I keep the timestamps instead?", a: "Yes. Use the SRT Editor or TikTok transcript with timestamps page when timing is part of the task." },
    ],
  },
  {
    slug: "merge-srt-files",
    type: "merge-srt-files",
    label: "Merge SRT Files",
    cardDesc: "Combine subtitle parts or parallel tracks with rebuilt numbering",
    meta: {
      title: "Merge SRT Files — Combine Subtitles Online",
      description:
        "Merge two or more SRT files in your browser. Append parts with a chosen gap or keep a shared timeline, rebuild cue numbers, and download.",
    },
    hero: {
      h1: "Merge SRT",
      h1Accent: "Files",
      subhead:
        "Combine two or more subtitle files without broken numbering. Append consecutive parts or preserve a shared timeline for parallel tracks, then preview and download one valid SRT.",
    },
    steps: [
      { n: "1", t: "Choose SRT files", d: "Add files in the order they should be processed" },
      { n: "2", t: "Choose the timeline", d: "Append consecutive parts or keep existing timecodes" },
      { n: "3", t: "Preview and download", d: "Cue numbers are rebuilt in one valid SRT file" },
    ],
    bridge: {
      line: "Need to create timed captions before merging? Start from a public TikTok URL.",
      ctaLabel: "Create TikTok Subtitles",
      ctaHref: "/tiktok-subtitle-downloader",
    },
    relatedSlugs: ["srt-time-shifter", "srt-editor", "subtitle-converter", "srt-to-vtt"],
    sections: [
      {
        heading: "Two merge modes for two different subtitle jobs",
        body:
          "Append mode is for consecutive video parts whose subtitle clocks restart at zero. It moves each next file after the previous file ends and can insert a fixed gap. Shared-timeline mode keeps the original timecodes, sorts all cues, and is better for parallel tracks that already refer to the same video.",
      },
      {
        heading: "What the merger fixes automatically",
        items: [
          "Duplicate cue numbers are rebuilt from one to the final cue",
          "Consecutive parts receive a consistent time offset",
          "A configurable gap can separate stitched video sections",
          "Invalid files stop the merge instead of silently disappearing",
        ],
      },
      {
        heading: "Review overlaps before publishing",
        body:
          "Shared-timeline tracks may contain overlapping cues by design, especially with bilingual subtitles. The tool sorts those cues but does not decide which wording should win or stack two languages into one cue. Preview the result in your player before delivery.",
      },
    ],
    faqs: [
      { q: "Should I append or keep the shared timeline?", a: "Append files when each part starts near 00:00 and the videos will play one after another. Keep the shared timeline when both subtitle tracks already match the same full video." },
      { q: "Does merging change my subtitle text?", a: "No. The tool changes cue ordering, numbering, and—in append mode—timing offsets. It does not translate or rewrite subtitle text." },
      { q: "Are the SRT files uploaded?", a: "No. Parsing and merging happen locally in your browser, and the generated file is downloaded directly to your device." },
    ],
  },
  {
    slug: "srt-time-shifter",
    type: "srt-time-shifter",
    label: "SRT Time Shifter",
    cardDesc: "Move every subtitle cue earlier or later by one offset",
    meta: {
      title: "SRT Time Shifter — Fix Subtitle Sync Online",
      description:
        "Shift every SRT or VTT subtitle cue earlier or later by a precise offset. Preview the corrected timecodes and download locally with no upload or signup.",
    },
    hero: {
      h1: "SRT Time",
      h1Accent: "Shifter",
      subhead:
        "Fix a subtitle track that is uniformly early or late. Enter a positive or negative offset, preserve every cue duration, and download the corrected SRT or VTT file.",
    },
    steps: [
      { n: "1", t: "Open subtitles", d: "Choose an SRT/VTT file or paste its text" },
      { n: "2", t: "Set one offset", d: "Negative moves earlier; positive moves later" },
      { n: "3", t: "Download the fix", d: "The original format and cue durations are preserved" },
    ],
    bridge: {
      line: "If subtitle drift grows over time, a fresh transcription may be more reliable than one fixed shift.",
      ctaLabel: "Create New Subtitles",
      ctaHref: "/tiktok-subtitle-downloader",
    },
    relatedSlugs: ["srt-editor", "merge-srt-files", "srt-to-vtt", "vtt-to-srt"],
    sections: [
      {
        heading: "Use a fixed shift for a fixed delay",
        body:
          "A constant offset works when every caption appears the same amount too early or too late, often after trimming an intro or changing where a clip begins. Enter -1.5 seconds to move all cues earlier, or +1.5 seconds to move them later.",
      },
      {
        heading: "Timing safeguards",
        items: [
          "Cue duration stays unchanged when the track moves",
          "The earliest cue never becomes a negative timecode",
          "SRT comma and WebVTT dot syntax are preserved",
          "Malformed or zero-length cues are excluded from export",
        ],
      },
      {
        heading: "A fixed shift cannot repair progressive drift",
        body:
          "If captions begin in sync but become increasingly late or early, the problem is usually frame rate, playback speed, or a different edit. One offset cannot correct that slope. Re-time against the source or generate a new subtitle track instead of repeatedly nudging the whole file.",
      },
    ],
    faqs: [
      { q: "Do negative values move subtitles earlier?", a: "Yes. A negative offset subtracts time from every cue. If that would create a negative first cue, the whole track is limited at zero so durations stay intact." },
      { q: "Can I shift WebVTT as well as SRT?", a: "Yes. The tool detects a WEBVTT header or .vtt filename and exports WebVTT; otherwise it exports SRT." },
      { q: "Will this fix captions that drift more over time?", a: "No. A constant shift fixes a constant delay. Progressive drift requires proportional retiming or a new transcription aligned to the final video." },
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
      // strat-2026-12-20-9b131606: one short hint directly after the H1. Shorter
      // than the previous subhead so the upload input stays visible at 320×568.
      subhead:
        "Upload audio to get editable text and a free TXT download. No login needed for the free allowance.",
    },
    steps: [
      { n: "1", t: "Upload audio", d: "MP3, M4A, WAV, AAC or OGG — up to 5 min free" },
      { n: "2", t: "AI transcribes", d: "Auto-detects language and converts speech to text" },
      { n: "3", t: "Copy or download", d: "TXT for everyone, SRT with timing and export access" },
    ],
    bridge: {
      line: "Need long files, subtitle exports, a saved Library, or batch research? Compare Pro plans →",
      ctaLabel: "See Pro",
      ctaHref: "/#pricing",
    },
    sections: [
      {
        heading: "Turn any recording into text",
        body:
          "Upload a podcast clip, interview, voice memo, lecture, or meeting recording and ReelTranscript converts the speech to clean, editable text. It auto-detects the language and handles 30+ languages. Download TXT after processing. Timed results can also support subtitle export with eligible access.",
      },
      {
        heading: "An MP3 transcription example",
        body:
          "Use this practice memo to check how a spoken episode number might appear in a draft. Compare the deadline with the release day before assigning work. The following pair illustrates a possible transcription.",
      },
      {
        heading: "From MP3 audio to editable text",
        items: [
          "Spoken: \"Okay, quick note to self — episode forty-three drops Thursday, so the show notes and the quote graphics need to be done by Wednesday night.\"",
          "Transcribed: \"Okay, quick note to self — episode 43 drops Thursday, so the show notes and the quote graphics need to be done by Wednesday night.\"",
          "The draft kept the sentence rhythm and rendered \"forty-three\" as \"43\" — close enough to skim, and easy to correct in the editor before downloading",
        ],
      },
      {
        heading: "When to proofread the transcript by hand",
        body:
          "AI transcription is fast, but a few situations reliably produce errors. Skim the output before you publish or quote it, and expect to correct:",
        items: [
          "Names of people, brands, and places, especially uncommon spellings",
          "Numbers, dates, and currencies spoken quickly or as digits",
          "Overlapping speakers or crosstalk, where words can be dropped",
          "Technical jargon and industry terms the model may guess at",
          "Sections buried under background music or heavy accent variation",
        ],
      },
      {
        heading: "Is MP3 to text free? Free vs Pro",
        body:
          "Free gives you 3 transcripts per day for files up to 5 minutes, with no account needed. Pro includes 300 transcripts and 900 transcription minutes per month, handles files up to 60 minutes, and adds .srt/.vtt export, Library access, and a batch workspace for recurring research. Current plan prices are published in one place — the pricing section on the homepage — so this page never quotes a number that could drift out of date.",
      },
      {
        heading: "Next step: turn the transcript into subtitles",
        body:
          "A plain-text transcript is only the first output. If the goal is captions, sign in on this page and use the Pro .srt download, which keeps timestamps aligned to your audio. If you already have a subtitle file, paste it into the TikTok Subtitle Downloader to edit cue timing and export TXT, SRT, VTT, Word, or PDF — or strip timecodes back out with the SRT to TXT tool when you only need the words again.",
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
      { heading: "How to transcribe an MP3 on your phone",
        body: "Open the voice recorder and play the file once before selecting it here. Check the length and listen past the opening sound. A recording can have a title and a waveform even when the microphone picked up only room noise. Find the last sentence you want to keep. It gives you a quick way to check completeness when the transcript comes back." },
      { heading: "Find the original on your device",
        body: "If the recording lives inside another app, export a copy to a folder that your browser can reach. Give the copy a distinctive name with the date and subject. Keep the master where it is. A link to a cloud player, a picture of a waveform and a shortcut to a recording are different from the audio file itself. Wait for a cloud download to finish before you open the picker." },
      { heading: "Keep a copy before changing files",
        body: "Choose Upload audio file above. Selecting a valid recording starts processing. Check the file name before selecting it and leave this tab open through upload and transcription. When the text arrives, look for the last sentence you identified earlier. Save a plain copy before starting another recording. A new selection can replace the current result." },
      { heading: "How the MP3 to text converter checks size and duration",
        body: "The free upload limit is eight MiB per file and the free duration limit is five minutes. Both apply. Pro accepts up to eighty MiB per upload and up to sixty minutes of audio per recording, subject to remaining usage. The byte check happens separately from the duration check. A short uncompressed WAV can exceed the upload limit even when there is plenty of time left in your allowance." },
      { heading: "Estimate the size before exporting",
        body: "For example, a four minute mono WAV recorded at forty four thousand one hundred samples per second with two bytes per sample contains about twenty million bytes of audio before the header. That exceeds eight MiB. A four minute MP3 encoded at a constant one hundred twenty eight kilobits per second contains about four million bytes before tags. Check the actual size in file details because cover art and variable encoding can change it." },
      { heading: "Keep the time offset of an excerpt",
        body: "For a large recording, export the relevant passage from your original editor. Include the question and a few seconds after the answer so you can hear the change of speaker. Write down the starting time of the excerpt in the full session. If the excerpt begins twelve minutes into the session, a cue at eight seconds in that excerpt belongs at twelve minutes and eight seconds on the original timeline." },
      { heading: "When a recording is rejected",
        body: "An empty file often means the recording was never finalized or the copy did not finish. Play it outside the browser and check that the progress bar advances. If the file opens only inside the recorder, use its export command. A new extension alone leaves the audio data unchanged. Exporting a genuine supported format gives the uploader a file it can recognize." },
      { heading: "If playback breaks halfway through",
        body: "A file can pass the initial format check and still contain damaged frames. Scrub to the middle and near the end in a player. If playback stops at the same point each time, return to the source and export again. Preserve the original file for recovery. Repeated compression can blur quiet consonants, especially when someone speaks over another voice." },
      { heading: "If the connection drops",
        body: "A connection error after upload is a different problem. Read the status before sending the recording again. If you select the same unchanged file in the same open tool after an interrupted request, the tool can check its previous receipt. A processing receipt blocks a second upload. If the outcome is uncertain, check your downloads and allowance before agreeing to another job. A renamed copy or a different tab may not share that check." },
      { heading: "From MP3 to captions",
        body: "Think about the player that will receive the file. An editor looking for a quote can search a TXT document. A player needs a start, an end and the words for every caption. Choose SRT or VTT only when the result contains times and the export is available for your account. Keep the text if the recording returns without segment times. Changing the extension on a text file cannot recover the pauses." },
      { heading: "A two sentence SRT example",
        body: "Try this timing exercise with a short recording of your own. Say “Doors open at six.” Pause, then say “The talk starts at seven.” Suppose the first sentence runs from one second to three seconds and the second runs from five to eight. The first SRT range would read 00:00:01,000 --> 00:00:03,000. The second would read 00:00:05,000 --> 00:00:08,000. Leave the gap empty so the first caption clears during the pause. These are example times for practice." },
      { heading: "Check the file against the final cut",
        body: "Import the exported captions alongside the exact audio you uploaded. Check the first word, a point after the longest silence and the last spoken word. A replacement introduction shifts everything after it. A cut in the middle affects only later captions. Identify where alignment changes before moving every cue. Keep an untouched timed file alongside the version you edit." },
      { heading: "How to proofread an interview or podcast",
        body: "Start a small spelling list from the episode notes. Put the guest name, organization, product names and any shorthand on separate lines. Search for each in the transcript and listen to the surrounding phrase. A missing match may be a spelling variation. Searching for the words immediately before the name can locate the passage faster than trying different spellings." },
      { heading: "Identify the speaker by ear",
        body: "For two people talking over each other, listen for the question ending and the reply beginning. A paragraph break in the generated text does not establish who said what. Assign a speaker only after listening. If two voices remain indistinguishable, mark the uncertainty in your working notes and choose another quote for publication. Keep editorial comments outside quotation marks." },
      { heading: "Verify amounts and corrections",
        body: "Treat dates and amounts as pairs of values and units. In a budget discussion, “fifteen per seat” and “fifty per team” can sound similar through a phone microphone. Check the noun following the number and whether the speaker later corrects it. Preserve a correction in the interview record even if the short version for show notes uses only the final amount." },
      { heading: "Save a searchable copy you can reopen",
        body: "Use Copy for a quick transfer into notes. If the browser denies clipboard access, select the text in the manual copy field or download the TXT file. Open the saved file immediately. Search for a distinctive phrase near the end and compare the punctuation around a name you corrected. This catches an old download with a similar name before you send it to an editor." },
      { heading: "Hand off the right revision",
        body: "For a recurring show, keep separate files for the raw draft, the approved quotation and the timed captions. Include the episode identifier in each name. A later change to the written introduction should leave the approved transcript intact. When you hand the project to another editor, include the exact audio revision used for the captions and the time offset of any excerpt." },
      { heading: "What happens with music or little speech?",
        body: "This tool is designed for spoken words. A song, a crowd or a long instrumental passage may return little usable text. If the recording is a narrated demonstration, listen for places where the backing track covers a direction. Use the isolated narration track from your project when you have it. If the only instructions are printed on the screen, read and record them separately. Audio alone cannot recover those words." },
    ],
    faqs: [
      {
        q: "What file types can I upload?",
        a: "MP3, M4A, WAV, AAC, and OGG. Free files are limited to 5 minutes; Pro handles up to 60 minutes.",
      },
      {
        q: "Is my audio stored?",
        a: "Audio is stored temporarily for processing and scheduled for cleanup. The transcript is only stored in your cloud Library if you sign in and explicitly choose Save.",
      },
      {
        q: "Can I get subtitles (.srt) with timestamps?",
        a: "When times are available, eligible minute credits or Pro can unlock timed export. Free TXT has no cue timing.",
      },
      {
        q: "Do I need an account?",
        a: "Not for free use. Pro requires Google sign-in so your subscription is tied to your account.",
      },
      {
        q: "How long can the file be?",
        a: "Free files are limited to 5 minutes each, with 3 transcripts per day. Pro handles files up to 60 minutes and 900 transcription minutes per month.",
      },
      {
        q: "Which languages are supported?",
        a: "Spoken language is detected automatically across 30+ languages, and the transcript comes back in the language that was spoken.",
      },
      {
        q: "Can I transcribe a video file instead of audio?",
        a: "Extract the audio first with the Audio Extractor or Video to MP3 tool, then upload the MP3 here.",
      },
      {
        q: "What if there is background music?",
        a: "Accuracy drops when speech is buried under music. Clean recordings with a single speaker transcribe best; review names, numbers, and quotes before publishing.",
      },
      {
        q: "How accurate is MP3 to text transcription?",
        a: "For clear, single-speaker recordings the draft is usually close enough to publish after a quick proofread. Crosstalk, heavy music, and strong regional accents lower accuracy, so names, numbers, and direct quotes deserve a manual check in every case.",
      },
      {
        q: "Is MP3 to text really free — and what does Pro cost?",
        a: "Yes, free covers 3 files per day up to 5 minutes each, with no account needed. Pro adds 60-minute files, .srt/.vtt export, a saved Library, and batch research. Plan prices are listed in the pricing section on the homepage, which is the single source of truth for pricing.",
      },
      {
        q: "Can I get subtitles instead of plain text?",
        a: "Yes. Pro adds a timestamped .srt/.vtt download on this page. If you already have a subtitle file, edit its timing in the TikTok Subtitle Downloader, or remove timecodes with the SRT to TXT tool when you only need the words.",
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
      title: "Audio Extractor — WAV or MP3 from Video",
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
      title: "Extract Audio from Video — Free, No Upload",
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
      title: "Video to MP3 Converter — Free, In-Browser",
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
      {
        q: "Which video formats are supported?",
        a: "MP4, MOV, WebM, MKV, AVI, and other formats the in-browser converter can decode. If a file is not recognized, try a standard MP4 export.",
      },
      {
        q: "Does it work on a phone?",
        a: "It runs in modern mobile browsers, but long videos are limited by the device's memory. A desktop browser is more reliable for large files.",
      },
      {
        q: "Is the MP3 quality the same as the source?",
        a: "MP3 is lossy compression. 128 kbps is usually enough for speech; choose 192 or 256 kbps when music quality matters more than file size.",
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
