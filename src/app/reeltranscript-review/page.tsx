import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { safeJsonLd } from "@/lib/json-ld";
import { SEARCH_INTENTS } from "@/lib/search-intents";
import { PRICE, SITE } from "@/lib/site";

const { owner: PATH, label, title, description } = SEARCH_INTENTS.reelTranscriptReview;
const canonical = `${SITE.url}${PATH}`;
const disclosure = "Written by ReelTranscript, the maker of the tool. This is a first-party product assessment, not an independent review or an accuracy benchmark.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical },
  openGraph: { type: "website", title, description, url: canonical },
  twitter: { card: "summary_large_image", title, description },
};

// Describe the page, not a customer review or a rating of the application.
const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  url: canonical,
  name: label,
  description,
  inLanguage: "en",
  about: { "@id": `${SITE.url}/#software`, name: SITE.name },
};

export default function ReelTranscriptReviewPage() {
  return (
    <>
      <Header />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <main>
        <article className="relative overflow-hidden px-6 pb-20 pt-16 sm:pt-[88px]">
          <div className="glow-hero" aria-hidden="true" />
          <div className="relative mx-auto max-w-[760px]">
            <SectionLabel>First-party product assessment</SectionLabel>
            <h1 className="h-display mt-4 text-4xl font-extrabold text-ink sm:text-5xl">{label}</h1>
            <p className="mt-5 text-base leading-7 text-muted">{description}</p>
            <p className="mt-5 rounded-xl border border-iris/25 bg-overlay p-4 text-sm leading-6 text-body">
              <strong>Disclosure:</strong> {disclosure}
            </p>

            <div className="legal-prose">
              <h2>Is ReelTranscript worth using?</h2>
              <p>
                Yes, if you want an editable first draft of what someone said in a public short video
                and can check it against the audio. Start free if you only need notes, a passage to
                quote, or text to adapt into a draft. It is not a good fit if you need guaranteed
                verbatim wording without human review, access to restricted posts, or text that
                appears only on screen.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link href="/#transcript-tool" className="inline-flex min-h-11 items-center rounded-lg bg-iris px-5 text-sm font-semibold text-white hover:bg-irisdeep">
                Try the homepage transcription tool
              </Link>
              <Link href={SEARCH_INTENTS.tiktokTranscript.owner} className="inline-flex min-h-11 items-center rounded-lg border border-line px-5 text-sm font-semibold text-irislight hover:border-iris">
                Open the TikTok transcript tool
              </Link>
            </div>

            <div className="legal-prose">
              <h2>What the tool does well</h2>
              <ul>
                <li><strong>Editable text from a link.</strong> Submit a public TikTok or Instagram Reel link without having to download the source video yourself. Copy the draft or download a TXT file.</li>
                <li><strong>Timing for spot checks.</strong> When the speech recognizer returns timed segments, the timestamped view helps you find the line in the original. Timing is not a guarantee that the wording is correct.</li>
                <li><strong>Optional Library.</strong> Sign in and explicitly save a result to keep its source link with the transcript for later reference. Local browser history is separate; see the <Link href="/privacy">Privacy Policy</Link> for how sources and results are handled.</li>
              </ul>

              <h2>Where it falls short</h2>
              <p>
                A public link can still fail if the service cannot fetch the media. Private, deleted,
                or restricted posts are not supported by the link workflow. Paying raises usage
                limits; it does not make a blocked source accessible. If you have a recording you are
                authorized to process, try the <Link href="/#upload">homepage audio upload</Link> instead.
              </p>
              <p>
                The transcript comes from speech recognition, not from reading on-screen text.
                Overlapping voices, background music, accents, and unfamiliar names can lead to errors
                or missing words. Some results have no timestamps. Do not treat a draft as a certified
                transcript or use an unchecked quotation in published work.
              </p>

              <h2>How to tell if it fits your work</h2>
              <ol>
                <li>Choose a representative public clip you have the right to transcribe. Paste its individual video link into the homepage tool and select <strong>Transcribe Now — Free</strong>.</li>
                <li>Replay the parts you would actually use. Check names, numbers, and quotes; if the clip opens but the tool cannot fetch it, count that as a source access failure, not a speech recognition error.</li>
                <li>Download a TXT copy or test the output format you need. Judge the tool by the time it takes you to reach a usable result, including corrections, rather than by whether it merely returned text.</li>
              </ol>

              <h2>Free allowance and paid options</h2>
              <ul>
                <li><strong>Free:</strong> Up to 3 transcriptions per UTC day, with videos up to 5 minutes each. Copy and TXT download are included. No account or credit card is required to start.</li>
                <li><strong>Minute Pack:</strong> {PRICE.creditPack} one time for 200 transcription minutes. For single videos up to 60 minutes, credits are charged per started minute and expire 12 months after purchase. The pack does not add Pro batch access.</li>
                <li><strong>Pro:</strong> {PRICE.proMonthly}/month or {PRICE.proAnnual}/year, automatically renewing unless canceled. It includes up to 300 transcripts and 900 transcription minutes per month, videos up to 60 minutes, and batch audits for up to 10 URLs.</li>
              </ul>
              <p>
                Subtitle availability depends on both the workflow and the result. The dedicated{" "}
                <Link href={SEARCH_INTENTS.subtitleDownloader.owner}>TikTok Subtitle Downloader</Link>{" "}
                offers free single-video SRT and VTT downloads when timed captions are available.
                The general transcript SRT/VTT export API requires Pro or an eligible credit-funded
                transcript. Neither option can export timed captions from a result with no timing.
              </p>
              <p>
                <strong>Our advice:</strong> Stay free if short clips and TXT meet your needs. Consider
                the non-renewing pack for occasional longer clips and Pro for recurring or batch work.
                Check <Link href="/#pricing">current plans and pricing</Link> and the <Link href="/terms">Terms of Service</Link>{" "}
                before buying. Paid options require sign-in, and tax may be added at checkout.
              </p>
            </div>
          </div>
        </article>
      </main>
      <Footer />
    </>
  );
}
