// Blog post bodies (markdown), keyed by slug. Metadata lives in seo-pages.ts BLOG_POSTS.
// Rendered with the dependency-free Markdown component into .legal-prose.

export const BLOG_BODIES: Record<string, string> = {
  "how-to-get-tiktok-transcript": `
There are three realistic ways to turn a TikTok into text in 2026. Here is what each one is good for, and where it falls short.

## 1. A free transcript tool (fastest)

Paste the video link into a tool like [ReelTranscript](/tiktok-to-text), and it pulls the audio and writes out every word in about ten seconds. You get clean text you can copy, plus a downloadable file.

**Best for:** speed, accuracy on clear speech, and getting a file you can actually use. The free tier covers a few videos a day with no account.

**Watch out for:** background music and overlapping speakers lower accuracy on every tool — always skim the result before you rely on it.

## 2. TikTok's own auto-captions

TikTok generates captions for many videos. If you are the creator, you can open the caption editor and copy the text from there. On someone else's video, captions may be burned into the frame rather than available as text.

**Best for:** your own recent uploads, where captions already exist.

**Watch out for:** no captions on older or music-only videos, no easy export, and no timestamps you can reuse for subtitles.

## 3. Transcribe it manually

Play the video at 0.5x speed and type. For a 30-second clip it is fine; for anything longer it is painful.

**Best for:** a single short quote when you have no tools handy.

**Watch out for:** time. A two-minute video can take ten minutes to transcribe by hand.

## Which should you use?

If you just need the words once, the auto-caption route is free and built in. If you need a clean, exportable transcript — especially a **.srt subtitle file** for editing — a dedicated tool is faster and far less frustrating. Start with the [TikTok to text tool](/tiktok-to-text) and only fall back to manual typing for tiny quotes.

> Transcripts are AI-generated and may contain errors. Review before quoting or publishing.
`,

  "instagram-reel-to-text": `
Turning an Instagram Reel into text takes about ten seconds once you know the steps. Here is the whole process.

## The quick version

1. Open the Reel and tap **Share → Copy link**.
2. Paste the link into the [Instagram transcript tool](/instagram).
3. Press Transcribe, wait a few seconds, and copy the text — or download it.

That's it. No app to install, no account to create. Language is detected automatically, so a Reel in Portuguese comes back in Portuguese.

## Getting the link right

The link has to point at a **public** Reel. If the account is private, or the Reel is only in a Story, the tool can't reach it. Use the **Copy link** option rather than a screenshot of the URL bar — Instagram's share link is the one that resolves cleanly.

## What to do with the text

The transcript is a starting point, not the finish line:

- **Captions:** lift the strongest line from the transcript as your post caption.
- **Repurposing:** expand a 30-second Reel into a short blog section or an email.
- **Accessibility:** export a **.srt** file (Pro) and add real subtitles in your editor.
- **Research:** quote a creator accurately instead of paraphrasing from memory.

## A note on accuracy

Expect about 95% accuracy on clear, single-speaker audio. Music beds, fast speech, and strong accents pull that number down. Always read the transcript before you publish — and remember you're responsible for having the right to use any video you transcribe.

Ready to try it? Head to the [Instagram video transcriber](/transcribe-instagram-video) and paste a link.
`,

  "tiktok-script-extractor": `
Creators don't just want a transcript — they want the **script**: the hook, the structure, and the exact phrasing that made a video work. Here's how to extract it from any TikTok.

## Why the script matters more than the captions

A good TikTok is engineered. The first line stops the scroll, the middle delivers, and the last line drives a comment or a follow. When you pull the full script as text, you can see that structure laid out — something you can't do while the video is playing.

## How to extract a script

1. Copy the video link.
2. Paste it into the [TikTok script extractor](/tiktok-to-text).
3. Read the transcript as a script: mark the hook (first 1–2 sentences), the body, and the call to action.

Because the transcript is plain text, you can drop it into a doc and annotate it.

## Building a swipe file

The real payoff is a **swipe file** — a searchable collection of hooks and structures that work in your niche:

- Save the first line of every high-performing video you transcribe.
- Group them by pattern: question hooks, "stop doing X" hooks, story hooks.
- When you script your own video, start from a pattern that's already proven.

## Use it on your own videos too

Run your past uploads through the extractor and you'll spot what your best-performing scripts had in common. That's faster than guessing — and it's the same loop top creators run.

> Only transcribe content you have the right to use, and treat extracted scripts as research, not something to copy word-for-word. Transcripts are AI-generated and may contain errors.

Start pulling scripts with the [free TikTok transcript tool](/tiktok-to-text).
`,

  "transcribe-tiktok-video": `
The fastest way to transcribe a TikTok video is to let a tool do it — paste, wait, done. Here's the workflow and how to get a clean result.

## The 10-second method

1. Tap **Share → Copy link** on the TikTok.
2. Paste it into the [TikTok to text tool](/tiktok-to-text).
3. Press Transcribe. In about ten seconds you get the full text.
4. Copy it, or download as **.txt**. Pro users can export **.srt** with timestamps.

No screen recording, no re-uploading the file, no signup for the free tier.

## Getting a cleaner transcript

A few things make the result noticeably better:

- **Clear audio wins.** Videos where one person speaks to camera transcribe almost perfectly. Heavy music beds are the main accuracy killer.
- **Public videos only.** Private or removed videos can't be reached.
- **Check names and jargon.** Proper nouns and slang are where AI transcription slips — skim those.

## Where people use it

- Creators repurposing a video into a caption, blog, or newsletter
- Editors generating subtitle files for accessibility and reach
- Marketers logging what competitors actually say, in text
- Students and researchers quoting short-form content accurately

## Free vs Pro

Free covers 3 transcripts a day with a 5-minute length cap — enough to try it on real videos. Pro raises that to 300 a month, removes the length limit, and unlocks .srt export. See [pricing](/#pricing).

> Transcripts are AI-generated and may contain errors. Review before publishing, and only transcribe videos you have the right to use.
`,
};
