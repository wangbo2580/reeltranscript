import type { Metadata } from "next";
import Link from "next/link";
import { SeoLanding } from "@/components/sections/SeoLanding";
import { safeJsonLd } from "@/lib/json-ld";
import { PUBLIC_FEATURES, SITE } from "@/lib/site";

const PATH = "/translate-tiktok-video-to-english";
const FAQ = [
  { q: "Can I translate spoken TikTok audio to English?", a: "Yes. Paste a reachable public TikTok URL. ReelTranscript transcribes the spoken audio, detects its language, and translates each timed segment into English." },
  { q: "Does the result include the original language?", a: "Yes. The bilingual view keeps the source transcript beside the English translation and preserves the timestamp for each segment." },
  { q: "Can I download English TikTok subtitles?", a: "Yes. After translation, download English SRT, bilingual SRT or bilingual WebVTT files. Review names, slang, numbers, and claims before publishing." },
  { q: "Will this dub the TikTok or change the speaker's voice?", a: "No. This page creates editable English text and subtitle files. It does not replace audio, clone a voice, or generate lip-synced video." },
  { q: "What if I reach the free translation limit?", a: "Free translation covers one short video per day. A one-time 200-minute pack includes one translation per credit-funded transcript; Pro is for recurring work. A video first transcribed under the free allowance must be transcribed again using paid minutes before its included translation is available." },
];

export const metadata: Metadata = {
  title: "Translate TikTok Video to English — Free",
  description: "Paste a public TikTok URL and translate its spoken audio to English. Review source and English text with timestamps, then export bilingual subtitles.",
  alternates: { canonical: PATH },
  robots: PUBLIC_FEATURES.translator ? { index: true, follow: true } : { index: false, follow: false },
  openGraph: { title: "Translate TikTok Video to English", description: "Create a timestamped English transcript and bilingual subtitles from a public TikTok.", url: PATH },
  twitter: { card: "summary_large_image", title: "Translate TikTok Video to English", description: "Create a timestamped English transcript and bilingual subtitles from a public TikTok." },
};

export default function TranslateTikTokToEnglishPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "SoftwareApplication", name: "ReelTranscript TikTok to English Translator", applicationCategory: "MultimediaApplication", operatingSystem: "Web", url: `${SITE.url}${PATH}`, offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } },
      { "@type": "FAQPage", mainEntity: FAQ.map((item) => ({ "@type": "Question", name: item.q, acceptedAnswer: { "@type": "Answer", text: item.a } })) },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <SeoLanding
        h1="Translate TikTok Video"
        h1Accent="To English"
        subhead="Paste a public TikTok link, turn the spoken audio into an English transcript, and keep the original text and timestamps beside the translation."
        placeholder="https://www.tiktok.com/@creator/video/..."
        platform="TikTok"
        currentSlug={PATH}
        toolMode="translator"
        defaultTargetLanguage="English"
        relatedHrefs={["/tiktok-translator", "/translate-tiktok-from-russian", "/tiktok-transcript-with-timestamps", "/tiktok-subtitle-downloader", "/"]}
      >
        <h2>Translate the speech, not only the caption</h2>
        <p>
          TikTok&apos;s visible caption, description, and spoken audio are different sources. This workflow starts with the public video audio, creates a timed transcript, and then translates each segment into English. That makes it useful when the post caption is short, the creator did not publish subtitles, or you need the complete spoken message for review.
        </p>

        <h2>What the English result contains</h2>
        <ul>
          <li>The detected source-language transcript for each spoken segment</li>
          <li>An editable English translation aligned to the same timestamp</li>
          <li>English SRT and bilingual SRT or WebVTT subtitle exports</li>
          <li>The original public URL so reviewers can return to uncertain moments</li>
        </ul>

        <h2>A practical review workflow</h2>
        <ol>
          <li>Paste the individual public TikTok video URL and leave English selected.</li>
          <li>Compare names, numbers, product terms, and slang against the source audio.</li>
          <li>Edit any line whose literal translation misses the surrounding context.</li>
          <li>Copy the English text or export bilingual subtitles for an editor or reviewer.</li>
        </ol>
        <p>
          If you only need the source-language words, use the <Link href="/" className="text-irislight">TikTok transcript generator</Link>. For another target language, use the broader <Link href="/tiktok-translator" className="text-irislight">TikTok Translator</Link>. For a separate original track, the <Link href="/tiktok-subtitle-downloader" className="text-irislight">tiktok subtitle download</Link> provides SRT or VTT when the original has usable timing. If the source video is specifically Russian speech, the page on how to <Link href="/translate-tiktok-from-russian" className="text-irislight">translate tiktok from russian audio</Link> covers that language pair in detail.
        </p>

        <h2>Choosing between a one-time translation and ongoing work</h2>
        <p>
          The free workflow translates one short video per day. If you need occasional longer or additional videos, the <Link href="/#pricing" className="text-irislight">one-time minute pack</Link> pays for transcription minutes and includes one translation for each transcript made with those credits. Pro is the recurring option for larger allowances and batch research. Both paid paths start with a fresh transcription of the source video; an earlier free transcript is not charged retroactively or converted into a paid job.
        </p>

        <h2>English subtitles are a draft, not certified translation</h2>
        <p>
          Automatic transcription and machine translation can both introduce errors. Fast speech, dialect, music, overlapping voices, creator slang, and names are common failure points. Verify important quotations and regulated, financial, medical, or legal claims with a qualified reviewer before publishing or making a decision.
        </p>

        <h2>Make the English draft understandable without the picture</h2>
        <p>Start by reading the first English sentence while the video is paused. Can a viewer tell who is acting and what they are doing? Some languages leave the subject unstated when the surrounding conversation makes it obvious. A short English draft can fill that gap with the wrong person. Listen to the question immediately before the answer, then watch the gesture or camera change. If the speaker is still unclear, rephrase conservatively or flag the line for review.</p>
        <p>Consider an illustrative cooking clip in which a creator says “Lo dejamos cinco minutos.” A useful English rendering might be “We leave it for five minutes.” The object could be dough, a covered pan or a sauce. The previous shot might justify “Let the dough rest for five minutes” in an instructional version. For a quotation, keep the original point of view and record your interpretation separately. The difference matters when the reader is documenting the exact words.</p>
        <p>Read the next two lines as a paragraph. A sentence can look natural in isolation while referring to the wrong object in the following instruction. If the creator pours a sauce over vegetables and then moves the pan, a repeated “it” can become confusing. Replace a pronoun with the correct noun when the reference is established. Keep the subtitle short enough to follow the action.</p>
        <h2>Preserve numbers the way an English viewer will read them</h2>
        <p>Write down each number beside its unit before editing. Listen for a price, a range, a date, a count or a duration. A phrase meaning “up to fifteen minutes” has a different implication from “at least fifteen minutes.” Preserve the qualifying words. Check whether a spoken discount is the amount saved or the final price. If the creator gives a starting price, keep the word “from” or an equally clear English equivalent.</p>
        <p>A comma can mark a decimal in the source language. If the speaker says one and a half liters, an English caption can use “1.5 liters.” Confirm the quantity against the audio before changing punctuation. Keep the original measurement unless your brief explicitly asks for conversions. Where a presenter rounds a measurement, retain their uncertainty. A precise looking figure can overstate what the speaker actually knew.</p>
        <p>Calendar dates deserve a separate pass. A date written with two numbers can be read in opposite orders by English speakers in different regions. When the audio establishes the month, spell it out. If the speaker says “next Friday,” check when the clip was recorded before turning that into a calendar date. A repost several months later can make a current sounding instruction outdated. Leave relative wording intact when the original context cannot be established.</p>
        <h2>Translate the purpose of a joke or a request</h2>
        <p>Short videos often open with an exaggerated warning or a playful challenge. Read the English hook and compare it with the delivery. Does the speaker believe the warning literally, or are they setting up a reveal? A translation that explains the joke in the opening line may spoil the timing. Keep the setup brief and let the audience encounter the answer when the original speaker gives it.</p>
        <p>For a call to action, identify the exact action the speaker wants. Saving a post for later, following an account and sending a message are different requests. Check the final verb, the destination and any condition attached to the request. If the speaker asks people to leave a specific word in the comments, retain that word in its original spelling when it is needed to participate. Add a short explanation in the review notes if the English reader needs it.</p>
        <p>When slang has several plausible meanings, make two candidate translations and read each against the surrounding exchange. Prefer the one that preserves the relationship between the speakers. A friendly tease can become a harsh accusation when rendered literally. Ask a fluent reviewer about unresolved references, especially when quoting a creator publicly. Keep the uncertain phrase and time in the handoff so another reader can find it quickly.</p>
        <h2>Prepare an English file for a video editor</h2>
        <p>Edit the English field for the chosen segment, then check the original field for any recognition error that explains the problem. If a source correction changes the meaning, revise the English independently. Use Copy translation for a reading draft. Open the copied text in a plain document and check the opening and closing lines. Keep a separate timed version when the editor will need to place individual sentences against a picture.</p>
        <p>Download the translated SRT for English alone. Use the bilingual SRT for a reviewer who needs to compare both languages at each timestamp. The bilingual WebVTT option supports a paired delivery for a compatible web player. If a colleague supplies a revised English SRT separately, compare it with the approved original in the <Link className="text-irislight" href="/bilingual-subtitle-maker">two track subtitle maker</Link>. Confirm the time ranges still match before replacing the working copy.</p>
        <p>Preview the file on a phone with the video controls visible. English may take more horizontal space than the original. Watch for a short word stranded under a long first line or a unit separated from its number. Use the <Link className="text-irislight" href="/subtitle-line-breaker">SRT line breaker</Link> on a copy of the English track to explore different breaks. If a complete thought still flashes by, shorten the wording carefully or retime it in the editor against the final picture.</p>
        <h2>Resolve an incomplete English result</h2>
        <p>If a public video opens but you hear only music, check whether its apparent dialogue consists of text cards. A spoken language translator cannot recover those cards. If a voice is audible only in the middle, compare that section with the returned words before concluding that the beginning is missing. A silent title sequence may legitimately have no spoken caption. Add any necessary visual description separately and mark its origin.</p>
        <p>If recognition succeeds and the English step fails, use the translation retry on the existing segments when offered. Preserve a copy of the source first. Starting over from the link may use another transcription allowance. If the original already gives you the answer you need, the <Link className="text-irislight" href="/tiktok-subtitle-downloader">original subtitle downloader</Link> is designed for a single supported clip with reliable timing. An untimed text result still needs synchronization before it can become subtitles.</p>
        <p>Finish with one simple check. Give the English copy to someone unfamiliar with the source. Ask them to identify the main claim, the most important condition and the requested next action. Compare those three answers with the original recording. Where the answers differ, locate the first line that creates the misunderstanding and revise it. The <Link className="text-irislight" href="/guides/transcription-vs-translation-for-subtitles">transcription versus translation guide</Link> can help isolate whether the problem began with hearing, meaning or timing.</p>

        <h2>Frequently asked questions</h2>
        {FAQ.map((item) => <div key={item.q}><h3>{item.q}</h3><p>{item.a}</p></div>)}
      </SeoLanding>
    </>
  );
}
