import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { BLOG_POSTS, SEO_CARDS } from "@/lib/seo-pages";
import { SEARCH_INTENTS } from "@/lib/search-intents";

const BLOG_TOOL_CARDS = [
  SEO_CARDS.find((card) => card.href === SEARCH_INTENTS.transcriptGenerator.owner),
  SEO_CARDS.find((card) => card.href === SEARCH_INTENTS.scriptExtractor.owner),
  SEO_CARDS.find((card) => card.href === "/tiktok-subtitle-downloader"),
  SEO_CARDS.find((card) => card.href === SEARCH_INTENTS.translateToEnglish.owner),
].filter((card): card is (typeof SEO_CARDS)[number] => Boolean(card));
const BLOG_TITLE = "TikTok Transcription Guides & Fixes";
const BLOG_DESCRIPTION =
  "Step-by-step guides for transcribing TikTok videos, fixing failed links, creating subtitles, translating speech, and reviewing scripts.";

export const metadata: Metadata = {
  title: BLOG_TITLE,
  description: BLOG_DESCRIPTION,
  alternates: { canonical: "/blog" },
  openGraph: {
    type: "website",
    title: BLOG_TITLE,
    description: BLOG_DESCRIPTION,
    url: "/blog",
  },
  twitter: {
    card: "summary_large_image",
    title: BLOG_TITLE,
    description: BLOG_DESCRIPTION,
  },
};

export default function BlogIndexPage() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-3xl px-6 py-16 sm:py-24">
        <SectionLabel>Blog</SectionLabel>
        <h1 className="h-display mb-3 mt-3 text-[2rem] font-extrabold tracking-[-0.03em] text-ink sm:text-[2.4rem]">
          TikTok transcription guides
        </h1>
        <p className="mb-10 text-[15px] text-muted">
          Choose a method, fix a failed link, improve accuracy, or move from spoken words to
          editable subtitles and script evidence.
        </p>

        <aside className="mx-auto my-5 max-w-3xl rounded-xl border border-line bg-surface p-4 text-sm leading-6 text-body">
          <p>Need the words now? Choose the source you can open. Written descriptions stay on the original post.</p>
          <div className="mt-2 flex flex-wrap gap-x-5 font-semibold text-irislight underline underline-offset-4">
            <Link className="inline-flex min-h-11 items-center" href="/instagram-transcript-generator">Get speech from a Reel</Link>
            <Link className="inline-flex min-h-11 items-center" href="/tiktok-transcript-generator">Turn TikTok audio to text</Link>
            <Link className="inline-flex min-h-11 items-center" href="/tools/mp3-to-text">Transcribe a recording</Link>
          </div>
        </aside>
        <section className="mb-10 rounded-xl border border-iris/30 bg-overlay p-5">
          <h2 className="mb-2 text-base font-bold text-ink">Need a tool, not a guide?</h2>
          <p className="mb-4 text-[13px] leading-[1.6] text-muted">
            Go directly to the output you need. Each page has one job, so a transcript request
            does not get mixed with subtitle, translation, or script-analysis intent.
          </p>
          <p className="mb-4 text-[13px] leading-[1.6] text-muted">
            If you need the original wording rather than a new draft, you can{" "}
            <Link href="/tiktok-script-extractor" className="text-irislight underline">extract the spoken script from an existing tiktok</Link>.
          </p>
          <nav aria-label="TikTok transcript tools" className="grid gap-2 sm:grid-cols-2">
            {BLOG_TOOL_CARDS.map((tool) => (
              <Link
                key={tool.href}
                href={tool.href}
                className="rounded-lg border border-line bg-surface px-4 py-3 text-sm font-semibold text-irislight transition-colors hover:border-iris"
              >
                {tool.title}
              </Link>
            ))}
          </nav>
        </section>

        <div className="flex flex-col gap-3">
          {BLOG_POSTS.map((post) => (
            <Link
              key={post.slug}
              href={`/blog/${post.slug}`}
              className="block rounded-xl border border-line bg-surface p-5 transition-colors hover:border-iris"
            >
              <div className="mb-1 text-base font-semibold text-ink">{post.title}</div>
              <p className="text-[13px] leading-[1.6] text-muted">{post.description}</p>
            </Link>
          ))}
        </div>
        <section aria-labelledby="more-guides" className="mt-10 border-t border-line pt-6">
          <h2 id="more-guides" className="mb-3 text-lg font-bold text-ink">More transcription guides</h2>
          <nav aria-labelledby="more-guides" className="grid gap-x-6 sm:grid-cols-2">
            {[
              ["/tiktok-transcript", "Read a verbatim TikTok transcript"],
              ["/tiktok-script-generator", "Turn a TikTok into an editable script"],
              ["/guides/reel-transcript", "Get a transcript from an Instagram Reel"],
              ["/guides/translate-tiktok-from-russian", "Translate a Russian TikTok into English"],
              ["/reeltranscript", "How ReelTranscript works"],
              ["/reeltranscript-review", "Our review of accuracy and limits"],
            ].map(([href, label]) => (
              <Link
                key={href}
                href={href}
                className="flex min-h-11 items-center text-sm text-irislight hover:underline"
              >
                {label}
              </Link>
            ))}
          </nav>
        </section>
        <article className="legal-prose mx-auto max-w-3xl px-4 pb-16 pt-8">
          <h2>Which guide gets you from a video to usable words?</h2>
          <p>Start by naming the part of the video you want to keep. A presenter reads out a price, the screen shows a discount code and the post description lists an expiry date. All three pieces are relevant to a shopper. Only the spoken price belongs in an audio transcript. If you need all three, record which source each detail came from. You can then check a change in the offer without searching through the whole clip again.</p>
          <p>For a single phrase, see whether the clip already has readable captions and replay the line. For a long explanation, choose a method that gives you searchable text. For a subtitle project, check that the result includes timing before you spend time formatting it. The <Link href="/blog/how-to-get-tiktok-transcript">comparison of three transcription methods</Link> explains what you can take away from each approach.</p>
          <h2>How to turn TikTok audio into text when all you have is a message</h2>
          <p>Look at the item you received. A friend might have forwarded a short link with a personal note, a screen recording of the post or a screenshot with the creator name. A short link can lead to the original video. A screen recording can contain the sound if audio capture was enabled. A screenshot has no audio track. Ask for the original post when the screenshot is your only source.</p>
          <p>Copy the message into the <Link href="/tiktok-link-checker">TikTok link checker</Link> if it contains extra words or more than one address. Identify the clip you meant to use. A valid looking link can still point to a deleted video or a version you cannot play. Open the post and listen for a distinctive word near the end. Keep that word for the final check.</p>
          <p>On the generator page, paste one public video address. Check the preview before submitting, especially when two messages from the same account arrived together. An account page can look plausible in a narrow text field. Verify that you have a specific post. If the clip is a Reel, switch to the <Link href="/blog/instagram-reel-to-text">Instagram walkthrough</Link> and use the address of that version.</p>
          <p>After processing, search the returned text for the word you picked. Read the sentence before and after it. If the last phrase is absent, play the closing seconds at normal volume. A short sign off under music can be difficult to recognize. Mark the gap while you still have the recording open. A clean paragraph ending on a period can hide a missing final instruction.</p>
          <h2>Should you use a link or the original file?</h2>
          <p>Use a public link when your question is about what viewers heard in the published post. An original microphone recording can include a rehearsal, a discarded introduction and several attempts at the same sentence. It may sound clearer while representing a different version of the story. Check the order of the lines before quoting from that recording.</p>
          <p>Use your own authorized audio if you need to transcribe a draft that has never been posted. Select a supported file in the audio tool. If the file contains video, start with the <Link href="/tools/audio-extractor">audio extractor</Link>. Play the extracted sound and check it against the video before uploading. A screen recording made with a muted source can contain room sounds and none of the original speech.</p>
          <p>If you receive both versions, write down which one you used. For a correction, keep a note such as “The draft says Tuesday. The published clip says Thursday.” That is more useful to the next reviewer than a paragraph silently combining both. Give the final copy a name that identifies the recording and the revision.</p>
          <h2>Find the step where a transcript failed</h2>
          <p>An unrecognized link is an input problem. Look for a missing part of the address, an extra punctuation mark or a destination that opens a profile. A recognized address that fails during retrieval calls for a different check. Open the video without the original signed in session. Public access can change, and a link that worked for the person who sent it may fail for someone else.</p>
          <p>If the source opens and the audio contains clear speech, note whether the tool reached the recognition stage. A service interruption can stop processing even when the link is fine. Keep the tab open and check the existing request when status is available. Avoid launching another job to see if the first one finished. The <Link href="/blog/transcribe-tiktok-video">failed link and messy transcript guide</Link> separates retrieval problems from problems in the returned words.</p>
          <p>An empty or extremely short result can be a clue about the content itself. Play ten seconds with your eyes closed. Is there a spoken instruction, a crowd in the background or only music? A montage with a sentence printed on each slide might contain just one spoken greeting. In that case the short transcript may accurately reflect the entire voice track.</p>
          <p>If the result is readable but the file will not download, keep the tab open and copy the words first. A browser can deny clipboard access or put a download in a folder you did not expect. Check the download list and inspect the file before starting another transcription. For a phone, the <Link href="/guides/copy-tiktok-transcript-on-phone">copying guide</Link> includes a practice exercise for selecting the complete text.</p>
          <h2>Check an instruction before you quote it</h2>
          <p>Imagine a repair video where the presenter says “Do not tighten the screws until the panel is level.” A draft missing one short word reverses the instruction. Listen for negatives, conditions and words that set an order. Read the corrected sentence aloud while watching the demonstration. If the action and the speech disagree, flag the difference instead of silently choosing one version.</p>
          <p>For a product name, look at the label in the video and compare the spelling with the spoken sound. Keep a note if you use the label to resolve a spelling. For a number, listen for a unit and check whether the presenter corrects the amount in the next sentence. The <Link href="/guides/real-tiktok-transcript">guide to a complete transcript</Link> explains how to check the boundaries of a longer recording.</p>
          <p>A quotation often needs the question that prompted it. A reply of “Only when it is cold” makes little sense without the preceding line. Copy both sentences into your notes and label the speakers only if you can tell them apart. When you later shorten the quote, keep the condition attached to the action it limits.</p>
          <h2>Choose between the original words and a translation</h2>
          <p>If you are following a demonstration in an unfamiliar language, keep the source transcript beside the translation. Identify a product name, a visible number and a change in the action. Check where each appears in both versions. A translator may move a condition to the beginning of a sentence. Compare the whole instruction before deciding that a word is missing.</p>
          <p>When the audio is Russian and you need English, use the <Link href="/guides/translate-tiktok-from-russian">Russian audio guide</Link> to decide what to do with the source. A written comment in Russian and a Russian voiceover call for different inputs. The language of the post description alone tells you little about what the speaker actually says.</p>
          <p>If the translation fails after the original speech has been transcribed, save the source text. Check timing and translation access before retrying that step. Use the <Link href="/guides/transcription-vs-translation-for-subtitles">transcription and translation guide</Link> if you need to decide whether the viewer should see one language or both. A second language can require more reading time than the original line allows.</p>
          <h2>Deliver a result that another person can check</h2>
          <p>For a writer, send an editable text copy with the source address and a phrase that locates the quotation. For an editor, send a timed file when available and identify the exact cut it belongs to. For a researcher, include the words around the claim and a separate note describing what was visible. Each reader should be able to tell which parts came from the speaker and which are your interpretation.</p>
          <p>Before closing the tab, open the saved copy in the application the recipient will use. Check the opening sentence, an unusual name in the middle and the final instruction. For subtitles, play across the longest pause to make sure an old caption clears. A file that opens successfully still needs to match the right video.</p>
          <p>If someone asks for a new script based on a successful example, preserve the reviewed transcript as a reference. Use the <Link href="/tiktok-script-extractor">script extractor</Link> to study how the original moves from a problem to a demonstration. Write a fresh opening and a different example for your audience. Keep the proposed lines separate from the evidence so nobody mistakes a new claim for a quotation.</p>
          <h2>Keep a small record of unresolved problems</h2>
          <p>When the same error appears again, a short note can save a full round of troubleshooting. Record the platform, whether the source was a file or a link, the stage that stopped and whether you received any usable text. Omit private addresses and personal material from a shared note. Indicate whether the issue affected every source or just one recording.</p>
          <p>If a later attempt succeeds, compare the two attempts before naming a cause. The source may have changed, you may have corrected the address, or the speech service may have recovered. A successful second attempt tells you that the task can finish. Identifying which change helped requires a comparison where the other conditions stayed the same.</p>
        </article>
      </main>
      <Footer />
    </>
  );
}
