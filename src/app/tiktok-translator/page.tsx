import type { Metadata } from "next";
import Link from "next/link";
import { SeoLanding } from "@/components/sections/SeoLanding";
import { safeJsonLd } from "@/lib/json-ld";
import { PUBLIC_FEATURES } from "@/lib/site";

export const metadata: Metadata = {
  title: "TikTok Translator — Bilingual Subtitles",
  description:
    "Paste a public TikTok URL, translate its spoken audio into editable bilingual segments, and download translated or bilingual SRT subtitles.",
  alternates: { canonical: "/tiktok-translator" },
  robots: PUBLIC_FEATURES.translator
    ? { index: true, follow: true }
    : { index: false, follow: false },
  openGraph: {
    title: "TikTok Translator — Bilingual Subtitles",
    description: "Translate a public TikTok into editable, timestamp-aligned bilingual subtitles.",
    url: "/tiktok-translator",
  },
};

// Three-step core workflow, mirrored in the HowTo JSON-LD below.
const STEPS = [
  {
    name: "Paste the public TikTok link",
    text: "Copy the link from the TikTok share menu and paste it into the translator above. Only public videos can be fetched — private, deleted, or region-restricted posts return no audio to translate.",
  },
  {
    name: "Run the transcription and translation",
    text: "The spoken audio is transcribed first. Check the returned timestamps. Each timed segment is then translated and placed beside its source line, keeping the same cue times for review.",
  },
  {
    name: "Copy the text or export subtitles",
    text: "Review and edit any line, copy the transcript as plain text, or download a translated-only SRT or a bilingual SRT that keeps the source line in every cue.",
  },
];

// Real transcript example. Dialogue from Sintel (Blender Foundation / Durian
// team), used under CC BY 3.0; timing and breaks adapted for this example.
const TRANSCRIPT_BEFORE = `1
00:00:01,000 --> 00:00:03,500
This blade has a dark past.

2
00:00:04,000 --> 00:00:07,000
It has shed much innocent blood.`;

const TRANSCRIPT_AFTER = `1
00:00:01,000 --> 00:00:03,500
This blade has a dark past.
Esta espada tiene un pasado oscuro.

2
00:00:04,000 --> 00:00:07,000
It has shed much innocent blood.
Ha derramado mucha sangre inocente.`;

const FAQ = [
  {
    q: "How does this TikTok translator work?",
    a: "Paste a public TikTok URL and the tool transcribes the spoken audio first, with timestamps when available, then translates each timed segment and places it beside the source line. You can edit every translated line before you copy or export it.",
  },
  {
    q: "Is the TikTok translator free?",
    a: "Yes. You can run one short-video translation per day free, with no account required.",
  },
  {
    q: "Does the video need TikTok captions?",
    a: "No. As a TikTok audio translator it works from the soundtrack, not TikTok's caption field, so videos published without captions translate fine. The video does need audible speech — silent or music-only posts have nothing to translate.",
  },
  {
    q: "Does it translate text burned into the video?",
    a: "No. It translates spoken audio after transcription. It does not read stickers, burned-in captions, product labels, or other text visible in the video frames, and it does not replace the soundtrack or animate lips.",
  },
  {
    q: "Which languages can I translate into?",
    a: "The app detects the source language and offers 12 target languages. Check the selected target before you run the link.",
  },
  {
    q: "What can I export?",
    a: "Copy the transcript as plain text, download a translated-only SRT for a clean target-language track, or download a bilingual SRT that keeps the source line and its translation in every timestamped cue. A bilingual WebVTT is available for web players.",
  },
];

const blockClass =
  "overflow-x-auto whitespace-pre rounded-lg border border-linesub bg-canvas p-3 text-sm";

export default function TikTokTranslatorPage() {
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: "ReelTranscript TikTok Translator",
        applicationCategory: "MultimediaApplication",
        operatingSystem: "Web",
        url: "https://reeltranscript.com/tiktok-translator",
      },
      {
        "@type": "HowTo",
        name: "Translate a TikTok in three steps",
        step: STEPS.map((step, index) => ({
          "@type": "HowToStep",
          position: index + 1,
          name: step.name,
          text: step.text,
        })),
      },
      {
        "@type": "FAQPage",
        mainEntity: FAQ.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: { "@type": "Answer", text: item.a },
        })),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(structuredData) }}
      />
      <SeoLanding
        h1="TikTok"
        h1Accent="Translator"
        subhead="Turn a public TikTok into an editable, timestamp-aligned bilingual transcript and download translated subtitles."
        placeholder="https://www.tiktok.com/@creator/video/..."
        platform="TikTok"
        currentSlug="/tiktok-translator"
        toolMode="translator"
      >
        <p>
          Quick answer: paste a public TikTok link, the TikTok translator transcribes the spoken
          audio with timestamps, then sets the translation beside every source line — copy the text
          or download a bilingual SRT. The three steps are below.
        </p>

        <p>Working with a Reel? <Link href="/instagram-reel-translator">Check the original and translated lines together</Link>.</p>
        <h2>Translate a TikTok in three steps</h2>
        <ol>
          {STEPS.map((step, index) => (
            <li key={step.name}>
              <strong>
                Step {index + 1} — {step.name}.
              </strong>{" "}
              {step.text}
            </li>
          ))}
        </ol>

        <h2>What gets translated: spoken audio vs burned-in text</h2>
        <p>
          This tool works on the soundtrack. It transcribes what is
          said out loud, then translates that speech line by line — it is built for subtitles, not
          for dubbing, voice cloning, or lip-sync. Editors can use the bilingual export to review each line against
          the source before publishing.
        </p>
        <p>
          What it does not read: stickers, burned-in captions, product labels, or any other text
          visible in the video frames. If the words you need only exist as pixels, they will not
          appear in the output — the transcript always comes from the audio.
        </p>

        <h2>Example dialogue before and after translation</h2>
        <p>
          Dialogue from <a href="https://durian.blender.org/">Sintel</a> by the Blender Foundation
          and the Durian team. The film&apos;s{" "}
          <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0 license</a> permits
          reuse with attribution; this example includes a Spanish translation with adapted timing and line breaks.
        </p>
        <h3>Source transcript</h3>
        <pre className={blockClass}>{TRANSCRIPT_BEFORE}</pre>
        <h3>Bilingual SRT after translation</h3>
        <pre className={blockClass}>{TRANSCRIPT_AFTER}</pre>
        <p>
          Every cue keeps its original timecode and its source line, so the translation can be
          checked against the audio moment by moment instead of trusting a detached paragraph.
        </p>

        <h2>Languages and exports</h2>
        <p>
          The source language is detected from the audio, so you do not set it manually. Translate
          TikTok audio into any of 12 target languages, then take the result in the shape you
          need:
        </p>
        <ul>
          <li>Plain text — copy the transcript or download it as a TXT file</li>
          <li>Translated-only SRT for a clean target-language subtitle track</li>
          <li>Bilingual SRT with the source and translation in every cue</li>
          <li>Bilingual WebVTT for web video players</li>
        </ul>

        <h2>Limits: when a TikTok can&apos;t be translated</h2>
        <ul>
          <li>Private, deleted, or region-restricted posts return no audio to translate</li>
          <li>Silent or music-only videos have no speech, so there is nothing to transcribe</li>
          <li>Videos with burned-in text but no speech produce no translation of that text</li>
          <li>
            Treat the result as a strong draft: slang, overlapping speakers, and music-heavy clips
            deserve a replay against the timestamp before the output is relied on
          </li>
        </ul>

        <h2>Check both languages before exporting</h2>
        <p>Work through the first exchange twice. Listen once with your attention on the original words. Find where the first complete sentence ends, who is speaking and whether the line is a question. Then read the proposed target text without looking at the original. If the translated line sounds like an instruction while the speaker is asking for help, the viewer will take a different meaning from the clip. Correct the wording before moving on.</p>
        <p>The two editable fields have different jobs. Correct the original when the recognized words differ from the voice. Edit the translation when a faithful transcript has been rendered awkwardly or inaccurately. Check the other field after either correction. Changing the spelling of a brand in the original leaves you responsible for updating each affected translation. Reopen the finished subtitle file to make sure your corrected wording appears in the intended cue.</p>
        <h2>Handle a creator who switches languages</h2>
        <p>Imagine a creator speaking Spanish, quoting a short English slogan and immediately explaining it in Spanish. An English viewer may need the explanation translated but the slogan preserved exactly. Locate the slogan in the original recording. Check its spelling against an approved reference and read the translation as one continuous passage. An automatic draft can repeat the slogan, translate a proper name or miss the point where the speaker returns to the first language.</p>
        <p>For a dialogue with several speakers, write down who owns each statement. A product reviewer may quote a seller and then disagree with the quote in the next breath. Keep those voices distinct when you edit the target lines. If the quoted claim is shown on screen while a different sentence is audible, review each source separately. Do not insert a printed claim into the transcript as though the reviewer had said it.</p>
        <p>Names and usernames often need different treatment. A person may pronounce a name naturally while the public handle uses a shortened spelling with numbers. Use the spelling appropriate to the sentence. If a viewer is being told where to find a profile, check that the account identifier remains searchable. If the speaker is addressing a friend, a natural name may be clearer than a long handle that was never spoken.</p>
        <h2>Recover the translation without repeating the audio job</h2>
        <p>When a usable transcript appears but the translation fails, copy the original before leaving the page. Look for the option to retry translation without transcribing again. It reuses the available segments. If the error describes a usage limit, read that message first. Repeated retries cannot restore a depleted allowance. If you never received the original, check that the individual post still plays and contains a clear voice before trying a fresh transcription.</p>
        <p>When timing is missing, keep a text copy for review and check your source. You need reliable boundaries for an aligned file. A paragraph can help a reviewer understand the clip, but assigning each sentence the same duration can put the punchline on the wrong shot. For original speech only, the <Link className="text-irislight" href="/tiktok-subtitle-downloader">single TikTok subtitle downloader</Link> offers original SRT and VTT for a supported result with usable times. Other original export surfaces can have different access requirements.</p>
        <h2>Pick one track for the intended player</h2>
        <p>Choose Translated .srt for viewers who want to read the target language alone. Look at the opening block in a text editor. You should see a sequence number, a clock line and the reviewed translation. Check one phrase where you made a visible correction. If the original language also appears below every sentence, you probably opened the paired version. Rename the files as soon as you have checked them.</p>
        <p>Choose Bilingual .srt to hand an editor both lines under a shared clock. The source appears first, which helps someone listening to the original follow the review. If the producer has two independently revised SRT files and needs the translation first, use the <Link className="text-irislight" href="/bilingual-subtitle-maker">bilingual subtitle maker</Link>. It takes both completed tracks and lets you check their times before changing the order. Keep the two individual files if your player offers a language menu.</p>
        <p>Choose Bilingual .vtt when your web player requires WebVTT and viewers should see both lines at once. Test it in the actual page layout with the controls visible. A line that fits in a desktop player can wrap under the play bar on a phone. Reduce unnecessary words in the translation and check that the shorter sentence still carries the original degree of confidence. “May help” and “will help” promise different outcomes.</p>
        <h2>Decide whether the clip is ready to share</h2>
        <p>Ask a second reader to describe the main point from the target text alone. Compare their description with the original statement. Look for a missing exception, an altered deadline or a change in who is supposed to act. If the creator says an offer applies to returning customers, the qualifying words need to survive even when a shorter caption would fit more easily. Note unresolved terms with their timestamps for a native speaker to check.</p>
        <p>Keep the source link, target language, edit date and exported filename together. Record whether the review covered the full recording or only the passages selected for a brief. A corrected excerpt does not establish that the rest of the clip is accurate. When the requested output changes from a translation to an accessible caption track, consult the <Link className="text-irislight" href="/guides/transcription-vs-translation-for-subtitles">subtitle workflow guide</Link> for speaker cues, meaningful sounds and timing checks.</p>

        <h2>Frequently asked questions</h2>
        {FAQ.map((item) => (
          <div key={item.q}>
            <h3>{item.q}</h3>
            <p>{item.a}</p>
          </div>
        ))}

        <p>
          Ready to try it? Paste a public TikTok link into the translator at the top of this page —
          the same engine transcribes the audio, translates each timestamped line, and hands you
          the text or the bilingual SRT in one run.
        </p>

        <p>
          If Russian is your source language, the dedicated page for
          {" "}
          <Link href="/translate-tiktok-from-russian" className="text-irislight">translate tiktok from russian audio</Link>{" "}
          walks through the same workflow with Russian-specific review tips for names, slang, and numbers.
        </p>
      </SeoLanding>
    </>
  );
}
