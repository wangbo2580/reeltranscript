// Blog post bodies (markdown), keyed by slug. Metadata lives in seo-pages.ts BLOG_POSTS.
// Rendered with the dependency-free Markdown component into .legal-prose.
//
// Renderer limits (src/lib/markdown.tsx): # ## ### headings, paragraphs, - and 1.
// lists, | tables |, > blockquotes, **bold**, [text](url). No italics, no inline
// code, and no asterisks inside a bold span. Avoid backticks and dollar-brace
// sequences in the bodies — these are template literals.
//
// The two TikTok posts deliberately answer different questions: "how-to-get" is
// the method comparison (which route should I take), "transcribe-...-fast" is the
// workflow and troubleshooting guide (it failed / how do I get a better result).
// Keep that split — merging them back into two near-identical posts is what made
// them thin in the first place.

export const BLOG_BODIES: Record<string, string> = {
  "how-to-get-tiktok-transcript": `
There are three realistic ways to turn a TikTok into text, and they are good at genuinely different things. This is a comparison, not a sales pitch — one of the three costs nothing and is already built into the app you are using.

## Quick comparison

| Method | Best for | Real cost | Gives you a file? |
|---|---|---|---|
| Transcript tool | Public TikTok video, exportable text | Free for a few a day | TXT; the [subtitle downloader](/tiktok-subtitle-downloader) also offers single-video SRT/VTT |
| TikTok auto-captions | Your own recent uploads | Free | No |
| Typing it yourself | One short quote | Your time | Only what you type |

## Choose the output before choosing the tool

The same TikTok link can lead to four different jobs. Keeping those jobs separate avoids ending up with plain text when you actually needed an editor-ready file.

- Use the [TikTok Transcript Generator](/) when you need the spoken words and timestamps.
- Use the [TikTok Subtitle Downloader](/tiktok-subtitle-downloader) when the deliverable is an editable SRT, VTT, or TXT caption file.
- Use the [TikTok Translator](/tiktok-translator) when you need the source speech aligned with translated subtitle lines.
- Use the [TikTok Script Extractor](/tiktok-script-extractor) when you need to review the Hook, Problem, Solution, Proof, and CTA against transcript evidence.

These are not four names for the same page. Transcript, subtitle export, translation, and script review are distinct outcomes, and each link opens the matching workflow directly.

## 1. A transcript tool

Paste the video link into [ReelTranscript](/), let it process the audio, and you get text you can copy plus a downloadable file. Nothing to install, and the free tier is three videos a day with no account. If the job is purely pulling the spoken words out of one video, the [TikTok transcript extractor](/tiktok-transcript-extractor) is the same engine framed around exactly that task.

**Best for:** speed, videos that are not yours, and getting a file you can actually reuse — a caption, a brief, a subtitle file.

**Watch out for:** background music and overlapping speakers lower accuracy on every tool, including this one. Skim the result before you rely on it. Private and deleted videos cannot be reached by any link-based tool.

## 2. TikTok's own auto-captions

TikTok generates captions for many videos. If you are the creator, open the video in the caption editor and you can read and correct the text there.

**Best for:** your own recent uploads, where the captions already exist and you only need to read them.

**Watch out for:** three real limits. Older and music-only videos often have no captions at all. There is no export — you are copying text out of an editor by hand. And on someone else's video the captions are frequently burned into the frame as pixels, which means there is no text to copy in the first place.

## 3. Type it out yourself

Play the video at 0.5x speed and type what you hear.

**Best for:** a single short quote when you have nothing else available, or when the audio is so noisy that automatic transcription is going to be wrong anyway and you would be correcting it line by line regardless.

**Watch out for:** time, and only time. A two-minute video realistically takes eight to fifteen minutes to transcribe by hand, more if you are careful about punctuation.

## A fourth option worth knowing about

Both iOS and Android have built-in live captioning that reads whatever audio is playing on the device. It is free, works offline, and does not care whether the video is public. It also cannot be exported, scrolls away as it goes, and is awkward to capture — but if you only need to understand a video rather than keep the words, it is the least effort of anything here.

## So which one?

If you need the words once and it is your own video, use TikTok's captions. If you need a clean, exportable transcript — especially a .srt subtitle file, or text for more than one video — a dedicated tool will be faster and far less annoying. Keep manual typing for quotes short enough to fit in a tweet.

## What actually affects accuracy

The method matters less than the audio. Across every automatic option, the same four things degrade the result:

- **Music under speech.** A loud backing track is the single biggest cause of garbled transcripts.
- **Overlapping speakers.** Two people talking at once tends to produce one merged, wrong line.
- **Proper nouns and slang.** Brand names, usernames, and internet slang are where automatic transcription is least reliable. These are also exactly the words you are most likely to be quoting, so check them.
- **Strong accents and code-switching.** Accuracy drops, and a video that switches languages mid-sentence will often be detected as just one of them.

## Before you publish

Two things worth being clear about. Automatic transcription produces a draft, not a quotation you can publish unchecked — read it against the audio before attributing words to a person. And having a transcript is not the same as having the right to reuse the content: quoting a creator with credit is normal practice, republishing their script as your own is not.

## Common questions

**Can I get a transcript of someone else's TikTok?**
Yes, if the video is public. A link-based tool reads the same video anyone can already watch. Private and deleted videos are unreachable by any method short of asking the creator.

**Does the creator find out?**
No. Transcribing a link is not an interaction — it does not view, like, or notify anything on your behalf.

**Can I get the on-screen text instead of the speech?**
Not with automatic transcription. It reads the audio track. Words rendered onto the video frames are pixels, and would need optical character recognition, which is a different tool entirely.

**Which languages work?**
The spoken language is detected automatically and returned in that language rather than translated. Accuracy is best on clear speech in widely spoken languages, and drops on strong accents or when a video switches language mid-sentence.

**Is there a free option with no account?**
Yes — three videos a day, up to five minutes each, with no signup and no card.

> Transcripts are AI-generated and may contain errors. Review before quoting or publishing.

Next: if a link is failing or the result came back messy, [how to transcribe a TikTok video fast](/blog/transcribe-tiktok-video) covers the workflow and the common failures in more detail.
`,

  "instagram-reel-to-text": `
Start with a public Instagram Reel that has audible speech. This walks through the steps, the link formats that do and do not work, and what to do when a Reel comes back empty. The whole workflow runs through the [instagram transcript generator](/instagram-transcript-generator), which needs nothing but the public link.

## The quick version

1. Open the Reel and tap **Share**, then **Copy link**.
2. Paste the link into the [Instagram transcript tool](/instagram-transcript-generator).
3. Press Transcribe, wait for processing, then copy the text or download it.

No app to install, no Instagram login, and no account on the free tier. The spoken language is detected automatically, so a Reel in Portuguese comes back in Portuguese rather than being translated.

## Getting the link right

Check the address before troubleshooting the audio. What works:

- **A Reel link** of the form instagram.com/reel/ followed by the shortcode. This is what **Share → Copy link** gives you.
- **A post link** of the form instagram.com/p/ followed by the shortcode, when the post is a video. Instagram serves some video posts under this path rather than /reel/.
- Extra tracking parameters that Instagram appends to shared links are fine and can be left on.

What does not work:

- A **profile URL** or a link to the Reels tab. It has to point at one specific Reel.
- A **Story link**. Stories are not Reels and are not reachable.
- A screenshot of the address bar, retyped by hand — the share link is the one that resolves cleanly.

## Reels that cannot be transcribed at all

This is worth saying plainly rather than letting you discover it on a link that matters:

- **Private accounts.** If you have to be a follower to see it, the tool cannot see it either.
- **Deleted or expired** Reels.
- **Age-restricted** Reels.
- **Region-locked** Reels that are not viewable from where the request is made.

None of these are fixable from our side, and no link-based tool can reach them. We never ask for your Instagram credentials, so there is no "log in and it will work" path.

## When the transcript comes back thin or empty

Almost always one of three causes:

- **There is no speech.** A Reel that is music plus on-screen text has nothing to transcribe. Automatic transcription reads audio, not the words rendered on the video frames.
- **Music is louder than the voice.** Trending-audio Reels where someone speaks over a full-volume track transcribe poorly on every tool.
- **The speech is very short.** A four-word hook produces a four-word transcript. That is correct behaviour, not a failure.

If a link fails outright, the error message tells you whether the fetch step or the transcription step failed, so you know whether to try a different link or a different video.

## What to do with the text

The transcript is a starting point, not the finish line:

- **Captions.** Lift the strongest line out of the transcript and use it as the post caption instead of writing one from scratch.
- **Repurposing.** Expand a 30-second Reel into a short blog section, an email, or a LinkedIn post — the argument is already there, it just needs room to breathe.
- **Competitive research.** Read what a creator in your niche actually says, rather than inferring it from the visuals and the caption.
- **Accessibility.** Export a .srt file on Pro and add real subtitles in your editor, rather than relying on auto-captions that viewers cannot turn off.
- **Translation prep.** Get the source text first, then translate it with whatever tool you already trust.

## Reels and TikTok are not the same job

Check which version of the video you have. A public Reel and its TikTok repost can be edited differently. Timestamps depend on the specific result.

## Check what is actually in the Reel

Consider a cooking Reel with three pieces of information. The voice says “Leave it covered until the timer rings.” A graphic flashes “Eight minutes.” The written description lists the ingredients. An accurate audio transcript can contain the first sentence and neither of the other two. If you need a complete recipe, make three labeled notes for speech, visible instructions and the description. Record where the timing came from so another person can verify it.

Play the Reel with sound on before choosing a tool. Try listening without looking at the screen. If the instruction disappears, it may be printed on the video. If you can hear the instruction but the visible captions use different wording, keep the spoken version and flag the discrepancy. A missing word such as “until” can change how someone follows the recipe.

## Recover a Reel shared in a message

Open the original post from the conversation. Check that the video belongs to the person you expected and that the first frame matches the clip. A message can contain a link to the sender’s profile followed by a separate video address. Use the share control inside the video to get a fresh link. Keep one video address in the box and leave personal comments out.

If a teammate sent you a TikTok repost, follow the platform shown in the address. Use the [TikTok transcript generator](/tiktok-transcript-generator) for that version. Copy the address before changing pages and paste it into the destination yourself. Compare the spoken opening on both versions before carrying over any quote. The repost might have a new voiceover, different music or an extra introduction.

## Decide whether another attempt is useful

A rejected address is a reason to inspect the link. A video that plays only under your own account is a reason to ask the owner for an authorized recording. If you have that recording, open [MP3 to text](/tools/mp3-to-text) and select the audio file. A recording with a different edit needs its own timing check. Avoid sending a private link repeatedly.

When a request loses its connection, leave the page open. Use Check status without resubmitting if the button appears. A job still processing needs time. For a completed job, check your downloads, history or a copy you chose to save. A receipt can confirm completion without containing the text. An unknown status is a reason to check the original account and balance before authorizing another attempt.

If the speech service explicitly reports a failed job, listen to the original again before retrying. Find a short phrase you can make out clearly. If even the clearest part is silent, follow the [Reel audio checks](/guides/instagram-reels-no-audio). If speech is clear, retry the failed link once and look for that phrase in the new text. A plan change cannot repair a service error.

## Get the words off your phone

For a short quote, keep the sentence that explains what the speaker was responding to. Suppose a coach says “Only on recovery days” after suggesting a shorter session. Copying the suggestion alone would give a very different training instruction. Paste both sentences into a draft note and compare the final word with the recording before sharing it.

If Copy fails, use the manual selection offered with the text or download TXT. Open the downloaded document and look at the last line. A mobile preview may show only part of a long document. Search inside the saved file for a word near the end before concluding the transcript is incomplete. A clipboard failure does not require another transcription.

## When subtitles are missing

Read the result in text view first. If no timed segments are available, keep the words and create cue boundaries while listening in your editor. If segments are present, check the first cue against the first spoken sound. Some Reels begin with several seconds of action before anyone talks. Forcing the first cue to zero can show the answer before viewers see the question.

If a subtitle download fails after you receive a transcript, save the TXT immediately and keep the tab open. Check whether the export requires account access or whether a timed result is missing. Retry only the export when its conditions are satisfied. A working caption file should open in the intended editor, display accented names correctly and clear after the final spoken line.

## Accuracy and rights

Accuracy varies with audio quality, language, accents, background music, and overlapping speakers. Proper nouns and slang are the weakest spots, and they are usually the words you most want to quote — read those against the audio.

Source media is fetched to produce the transcript and is not retained. Transcripts are saved to your Library only if you are signed in and choose to save them.

You are responsible for having the right to use any video you transcribe. Quoting a creator with credit is ordinary practice; republishing their script as your own is not.

## Common questions

**Do I need an Instagram account?**
No. Only publicly viewable Reels are supported, and we never ask for your Instagram credentials.

**Can I transcribe a Reel from a private account I follow?**
No. Following it lets you see it in your own logged-in session; it does not make it publicly reachable.

**Does it work on Stories?**
No. Stories are a different object with a short lifetime and are not reachable by link.

**Will the creator know?**
The tool does not need your Instagram credentials. We cannot verify how Instagram records access to public media.

**Can I get subtitles with timestamps?**
With available segment times, eligible minute credits or Pro can unlock SRT export. Check the timing against your clip.

**How long can a Reel be?**
Five minutes on the free tier, up to 60 minutes on Pro.

> Transcripts are AI-generated and may contain errors. Review before publishing.

Ready to try it? Paste a public Reel link into the [Instagram transcript tool](/instagram-transcript-generator).
`,

  "transcribe-tiktok-video": `
This is the practical guide: the fastest workflow, what to do when it fails, and the handful of habits that produce a noticeably cleaner transcript. If you are still deciding which approach to use at all, [the three ways to get a TikTok transcript](/blog/how-to-get-tiktok-transcript) compares them side by side.

## The workflow

1. Tap **Share**, then **Copy link** on the TikTok.
2. Paste it into the [TikTok transcript tool](/).
3. Press Transcribe and wait for the audio to process.
4. Copy the text, or download it as .txt. Pro users can export .srt with timestamps.

No screen recording, no re-uploading the video file, and no signup on the free tier.

## When something goes wrong

Most failures fall into four buckets, and the error message tells you which one you are in.

### The link will not resolve

Check that it points at a single video rather than a profile. Private, deleted, and region-restricted videos cannot be reached by any link-based tool, and there is no workaround — we never ask for your TikTok credentials.

If a link that should work fails once, try it again. The upstream service that resolves TikTok links is occasionally busy, and a retry a few seconds later often succeeds.

### The transcript came back empty

Usually the video has no speech. A dance clip over trending audio has nothing to transcribe — automatic transcription reads the audio track, not text rendered onto the video frames.

### The transcript is garbled

Look at the audio, not the tool. Loud music under speech and two people talking at once are the two reliable ways to produce a bad transcript on any service.

### It says the video is too long

The free tier caps each video at five minutes. That is a plan limit rather than a failure — the video was found and read correctly, it just exceeds what the free tier processes. Pro handles clips up to 60 minutes.

## Habits that produce a cleaner result

- **Prefer talking-head videos.** One person speaking to camera transcribes far more reliably than a voiceover competing with a full-volume track.
- **Check names and jargon first.** Proper nouns, brand names, usernames, and slang are where automatic transcription slips. They are also usually the whole reason you wanted the transcript, so read those lines against the audio before anything else.
- **Do not trust punctuation for meaning.** Sentence breaks are inferred. If a line changes meaning depending on where the comma sits, listen to it.
- **Transcribe the original, not a re-upload.** Reposted videos are often re-encoded with worse audio.

## Working through more than one video

For research the bottleneck is rarely a single transcript, it is doing thirty of them. Pro accepts up to 10 links in one batch and keeps every result in a searchable Library, so you can look for a phrase across everything you have collected rather than reopening videos one at a time. Each saved transcript keeps its source URL attached, which matters when someone asks where a quote came from.

## Where people actually use this

- Creators repurposing a video into a caption, blog section, or newsletter
- Editors generating subtitle files for accessibility and for silent autoplay
- Marketers logging what competitors actually say, in text they can search
- Students and researchers quoting short-form content accurately instead of from memory
- Anyone who would simply rather read something than watch it

## Free and Pro

Free covers three transcripts a day with a five-minute cap per video and TXT export, with no account and no card — enough to test it on real videos rather than a demo. The dedicated [TikTok Subtitle Downloader](/tiktok-subtitle-downloader) also offers a single-video SRT or VTT file when the result has timestamps, and the dedicated [free TikTok video transcript generator](/tiktok-video-transcript-generator) exports the same transcript as translated SRT, bilingual SRT, or WebVTT subtitle files. Pro is $8/month or $59/year and raises usage to 300 transcripts and 900 transcription minutes a month, supports videos up to 60 minutes, allows up to 10 links per batch, and keeps an unlimited Library. See [pricing](/#pricing).

## One thing worth repeating

A transcript is a draft. It is accurate enough to search, skim, and work from, and not accurate enough to quote a named person without checking the line against the audio first. Treat it the way you would treat notes taken by someone else.

## Common questions

**How long does one video take?**
Usually well under a minute for a short clip. Most of the wait is the transcription step, so a five-minute video takes longer than a fifteen-second one.

**Why did a video that worked yesterday fail today?**
Most often the video was deleted or made private. If it is still publicly viewable, retry — the link-resolution step is occasionally busy and usually succeeds on a second attempt.

**Can I transcribe a video I downloaded instead of pasting a link?**
Yes, through [MP3 to Text](/tools/mp3-to-text) — extract the audio and upload it. We request deletion after transcription. Temporary storage cleanup can take longer.

**Do you keep my videos or transcripts?**
Source media is fetched to produce the transcript and is not retained. Transcripts are stored only if you are signed in and choose to save them to your Library.

**Is the .srt export always available on Pro?**
Only when the transcription step returns reliable segment timings for that clip. When it does not, you get the text without invented timestamps.

> Transcripts are AI-generated and may contain errors. Review before publishing, and only transcribe videos you have the right to use.
`,
};
