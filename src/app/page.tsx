import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Hero } from "@/components/sections/Hero";
import { SampleResult } from "@/components/sections/SampleResult";
import { HowItWorks } from "@/components/sections/HowItWorks";
import { UseCases } from "@/components/sections/UseCases";
import { Features } from "@/components/sections/Features";
import { Metrics } from "@/components/sections/Metrics";
import { Pricing } from "@/components/sections/Pricing";
import { Faq } from "@/components/sections/Faq";
import { FinalCta } from "@/components/sections/FinalCta";
import Link from "next/link";
import { Divider } from "@/components/ui/Divider";
import { FileTranscribeTool } from "@/components/tools/FileTranscribeTool";
import { SITE } from "@/lib/site";
import { safeJsonLd } from "@/lib/json-ld";

import { HOME_FAQ } from "@/lib/home-faq";

const title = "Free TikTok Transcript Generator — No Login | ReelTranscript";
const description =
  "Paste a public TikTok link to get editable text. Check the spoken words, copy a quote or download the transcript as a TXT file.";
export const metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/" },
  openGraph: { title, description, url: SITE.url, images: ["/hero-media-workspace.webp"] },
  twitter: { card: "summary_large_image", title, description, images: ["/hero-media-workspace.webp"] },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE.url}/#website`,
      name: SITE.name,
      url: SITE.url,
      description,
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE.url}/#software`,
      name: SITE.name,
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Web",
      url: SITE.url,
      description,
      isPartOf: { "@id": `${SITE.url}/#website` },
      offers: [
        {
          "@type": "Offer",
          name: "Free",
          price: "0",
          priceCurrency: "USD",
          description: "3 transcripts per day, up to 5 minutes, no account required",
        },
        {
          "@type": "Offer",
          name: "Minute Pack",
          price: "4.99",
          priceCurrency: "USD",
          description: "200 minutes, valid for 12 months, billed once",
        },
        { "@type": "Offer", name: "Pro annual", price: "59", priceCurrency: "USD" },
        {
          "@type": "Offer",
          name: "Pro monthly",
          price: "8",
          priceCurrency: "USD",
          description: "300 transcripts and 900 transcription minutes per month",
        },
      ],
      featureList: [
        "Transcribe TikTok videos to text",
        "Map Hook, audience pain, offer or solution, Proof, and CTA to transcript evidence",
        "Save transcripts to an opt-in searchable Library",
        "Compare up to 3 short videos free or 10 with Pro",
        "Export an evidence CSV or client-ready Markdown brief",
        "Transcribe public Instagram Reels",
        "Upload audio files (MP3, M4A, WAV, AAC, OGG) for transcription",
        "30+ languages auto-detected",
        ".srt and .vtt subtitle export",
      ],
    },
    {
      "@type": "FAQPage",
      "@id": `${SITE.url}/#faq`,
      isPartOf: { "@id": `${SITE.url}/#website` },
      mainEntity: HOME_FAQ.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ],
};

export default function HomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <Header />
      <main id="top">
        <Hero />
        <p className="px-5 pb-8 text-center text-sm text-muted">
          <Link href="/tiktok-link-checker" className="text-irislight">Check a messy TikTok share link</Link>
          <span className="mx-3" aria-hidden="true">·</span>
          Comparing the post with the audio?{" "}
          <Link href="/tiktok-caption-extractor" className="text-irislight">Separate TikTok captions and spoken words</Link>
        </p>
        <Divider />
        <SampleResult />
        <Divider />
        <section id="upload" className="mx-auto w-full max-w-3xl px-4 py-14 sm:py-16">
          <h2 className="text-center text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Or transcribe an uploaded file
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-[15px] leading-[1.7] text-body">
            No link? Use <Link href="/tools/mp3-to-text" className="font-semibold text-irislight underline">MP3 to text</Link> for file limits and caption options, or upload an MP3, M4A, WAV, AAC, or OGG recording and get the same transcript with TXT
            export — SRT/VTT subtitles unlock with minute credits or Pro. Free: 3 transcripts a day, up to 5
            minutes each. Have a video file?{" "}
            <Link href="/tools/audio-extractor" className="font-semibold text-irislight hover:underline">
              Extract the audio in your browser first
            </Link>
            .
          </p>
          <div className="mt-8">
            <FileTranscribeTool />
          </div>
        </section>
        <Divider />
        <article className="legal-prose mx-auto max-w-3xl px-5 py-12">
        <h2>What makes a real transcript?</h2>
        <p>A real transcript follows the words you can hear in a particular recording. In the drawer example above, replay the second sentence at four seconds and compare the measurement with the first draft. The last line gives a different instruction. If your copy ends at the measurement, you have lost the step that tells you where to put the tape.</p>
        <p>For your own clip, compare the opening, a number in the middle and the final spoken phrase with the original. The <Link href="/tiktok-video-to-text-converter">TikTok video to text converter</Link> is useful for a plain copy. For captions, check the segment times in the <Link href="/tiktok-video-transcript-generator">TikTok video transcript generator</Link>. A result can contain all the words without any times. Keep that TXT even when a timed export is unavailable.</p>
        <h2>Get the right words from a shared video</h2>
        <p>Start by deciding what you want to keep. If a friend sent a clip with a useful instruction, the important part may be a ten second explanation near the end. If you are studying an interview, the question immediately before an answer may be just as important as the answer itself. A complete transcript lets you find that moment without dragging a playhead back and forth on a small phone screen.</p>
        <p>Copy the share message into the first box. For a recognized TikTok video link, check the address shown below the controls. The message may include a recommendation from the sender, spaces and tracking parameters. The preview lets you see the address that will go to transcription. You can change your mind and clear the field before submitting. If you have two different clips in the same message, choose one first. The <Link href="/tiktok-link-checker">TikTok link checker</Link> can help you separate them.</p>
        <p>A short address can look quite different from the full link under a creator’s name. The local check recognizes the shape of that address. It does not follow the redirect or verify what the speaker says. When you are collecting a quote for someone else, open the video yourself and make a note of the creator, the topic and a distinctive phrase before requesting the text. This also catches a link that opens a profile or a collection instead of the clip you meant to use.</p>
        <h2>Three ways to bring in a source</h2>
        <p>For one public TikTok, use the link field above. If you already have a clear video link and want to focus on proofreading individual claims, the <Link href="/tiktok-transcript-generator">TikTok transcript generator</Link> includes a worked review method. A public Instagram Reel can also be recognized here. For Instagram share redirects, post links, missing audio or a Reel that only plays inside the app, follow the <Link href="/instagram-transcript-generator">Instagram transcription steps</Link> before trying another request.</p>
        <p>When the material is yours and the public link has expired, use a recording you are allowed to process. Check that your saved copy actually contains the speech. Open it in a player, turn the volume up to a comfortable level and listen near the beginning and end. A screen recording may show subtitles while capturing no microphone sound. Submitting the same silent file again cannot recover a voice that was never recorded.</p>
        <p>If you already have a subtitle track, skip speech recognition altogether. The <Link href="/tools/srt-to-txt">SRT to text converter</Link> removes timing information from an existing track. For a corrected transcript that already has times, keep the timed file too. A plain text copy is easy to read in a document, but you will want the original cue boundaries if you later decide to make a subtitled edit.</p>
        <h2>Follow a clip from submission to a usable note</h2>
        <p>Imagine a home repair video that shows a small adjustment to a door hinge. The speaker names a tool, explains which screw to turn and adds a warning just before the clip ends. This is an illustrative exercise you can repeat with a recording you own. Write down those three things as questions. Once the text appears, locate each answer and compare it with the picture. The word “this” might refer to a screw the speaker points at without ever naming it.</p>
        <p>Keep a copy of the exact spoken line. In your notes, add a separate description of what was visible. That distinction prevents an observation from being quoted as speech. When the speaker says “turn it back a little,” an editor might need a close shot of the hinge to understand the instruction. Flag that moment for a visual check. A text search alone cannot tell you which direction the hand moved.</p>
        <p>Check the final sentence against the last few seconds of audio. Some recordings end halfway through a word, while others cut back to the opening and seem to repeat a phrase. If the warning is missing, find out whether it was audible in the source. Preserve the uncertainty in your note instead of completing the sentence from memory. Save the verified passage and the source link together so you can return to the same version.</p>
        <h2>When the result takes longer than expected</h2>
        <p>After you submit a clip, keep the page open and read the status near the field. A timer indicates how long you have waited. It cannot predict the finish time. A processing message can mean the service is still working on the clip even if the picture on your screen looks unchanged. Avoid opening several tabs and submitting the same address in all of them. That makes it harder to identify which request produced the result.</p>
        <p>If your connection drops while a request is running, use the status check when it is offered. An interrupted response can leave the state of the original job uncertain. Check for an existing result before starting over. A confirmed link error calls for a different response. Open the public address outside the social app, check access and copy the direct video address again. An allowance message needs a separate decision about when to continue or how much work remains.</p>
        <h2>Take a copy away on your phone</h2>
        <p>Once the ready message appears, use Copy transcript and paste into an empty note. Check the first and last words there before leaving the browser. If a webview blocks clipboard access, open the result area, select the text manually or save the TXT file. Open the saved file from your device and search for one distinctive phrase. This quick check helps distinguish a successful save from a tap that only opened a download prompt.</p>
        <p>Use a filename that reflects the source and your stage of review. For example, keep a raw version of a recipe separate from a second file with normalized measurements. A colleague checking the original wording can open the raw version while the cook follows the reviewed instructions. Avoid putting private names or unpublished campaign details into a filename that may appear in a shared downloads list.</p>
        <p>If your next step is captioning, check for timed segments before choosing an export. A text result remains useful when timing is missing. If you already have an SRT file, <Link href="/subtitle-line-breaker">adjust line breaks for a narrow frame</Link> and <Link href="/subtitle-reading-speed">check how long each subtitle stays visible</Link>. These are separate checks. A neatly formatted caption may disappear too quickly, while a slow sentence can still cover something important in the picture.</p>
        </article>
        <HowItWorks />
        <Divider />
        <UseCases />
        <Divider />
        <Features />
        <Divider />
        <Metrics />
        <Divider />
        <Pricing />
        <Divider />
        <Faq items={HOME_FAQ} />
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}
