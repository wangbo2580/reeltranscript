// Blog post bodies (markdown), keyed by slug. Metadata lives in seo-pages.ts BLOG_POSTS.
// Rendered with the dependency-free Markdown component into .legal-prose.

export const BLOG_BODIES: Record<string, string> = {
  "how-to-get-tiktok-transcript": `
There are three realistic ways to turn a TikTok into text in 2026. Here is what each one is good for, and where it falls short.

## 1. A free transcript tool (fastest)

Paste the video link into [ReelTranscript](/), let it process the audio, and you get text you can copy plus a downloadable file.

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

If you just need the words once, the auto-caption route is free and built in. If you need a clean, exportable transcript — especially a **.srt subtitle file** for editing — a dedicated tool is faster and far less frustrating. Start with the [TikTok transcript tool](/) and only fall back to manual typing for tiny quotes.

> Transcripts are AI-generated and may contain errors. Review before quoting or publishing.
`,

  "instagram-reel-to-text": `
Turning a public Instagram Reel into text only takes a few steps. Here is the whole process.

## The quick version

1. Open the Reel and tap **Share → Copy link**.
2. Paste the link into the [Instagram transcript tool](/instagram-transcript-generator).
3. Press Transcribe, wait for processing, and copy the text — or download it.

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

Accuracy varies with audio quality, language, accents, background music, and overlapping speakers. Always read the transcript before you publish — and remember you're responsible for having the right to use any video you transcribe.

Ready to try it? Head to the [Instagram transcript tool](/instagram-transcript-generator) and paste a public Reel link.
`,

  "transcribe-tiktok-video": `
One convenient way to transcribe a TikTok video is to let a tool process the public link. Here's the workflow and how to get a cleaner result.

## The link-based method

1. Tap **Share → Copy link** on the TikTok.
2. Paste it into the [TikTok transcript tool](/).
3. Press Transcribe and wait for the audio to process.
4. Copy it, or download as **.txt**. Pro users can export **.srt** with timestamps.

No screen recording, no re-uploading the file, no signup for the free tier.

## Getting a cleaner transcript

A few things make the result noticeably better:

- **Clear audio wins.** Videos where one person speaks to camera usually transcribe more reliably. Heavy music and overlapping speakers reduce accuracy.
- **Public videos only.** Private or removed videos can't be reached.
- **Check names and jargon.** Proper nouns and slang are where AI transcription slips — skim those.

## Where people use it

- Creators repurposing a video into a caption, blog, or newsletter
- Editors generating subtitle files for accessibility and reach
- Marketers logging what competitors actually say, in text
- Students and researchers quoting short-form content accurately

## Free vs Pro

Free covers 3 transcripts a day with a 5-minute length cap — enough to try it on real videos. Pro raises that to 300 transcripts and 900 transcription minutes a month, supports videos up to 60 minutes, and unlocks .srt export. See [pricing](/#pricing).

> Transcripts are AI-generated and may contain errors. Review before publishing, and only transcribe videos you have the right to use.
`,
};
