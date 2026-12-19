import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { TranscribeTool } from "@/components/TranscribeTool";
import { safeJsonLd } from "@/lib/json-ld";
import { SITE } from "@/lib/site";
import { CANONICAL_HOST } from "@/lib/canonical-host";

// Standalone tool page for the "tiktok transcript generator" query. The reused
// TranscribeTool is the first screen; body copy is written fresh so it does not
// repeat the homepage product page, /tiktok-transcript-generator-alternatives,
// or the blog tutorials.
const PATH = "/tiktok-transcript-generator";
const TITLE = "TikTok Transcript Generator — Free Online, No Sign-Up";
const DESCRIPTION =
  "This free online TikTok transcript generator turns any public TikTok link into editable transcript text — three transcripts a day without an account, TXT copy and download included.";

// Self-referencing canonical pinned to the production host.
const CANONICAL_URL = `https://${CANONICAL_HOST}${PATH}`;

// Page-local FAQ. Question stems deliberately differ from the homepage FAQ
// extras and the alternatives guide; every answer mirrors copy visible here.
// Answers render as ReactNode so key answers can carry internal links to the
// companion workflow pages; each item keeps an `aText` plain-text twin so the
// JSON-LD FAQPage below mirrors exactly what is visible.
const FAQ: { q: string; a: React.ReactNode; aText: string }[] = [
  {
    q: "Is this TikTok transcript generator free, and does it run online?",
    a: (
      <>
        Yes on both counts. The TikTok transcript generator runs in the browser against the
        public audio of the video you link: nothing to install, and no account for the free tier
        of three transcripts per day, up to five minutes each, with TXT copy and download
        included. The{" "}
        <Link href="/tiktok-transcript-generator-alternatives" className="text-irislight">
          tool comparison
        </Link>{" "}
        sets these limits beside other options.
      </>
    ),
    aText:
      "Yes on both counts. The TikTok transcript generator runs in the browser against the public audio of the video you link: nothing to install, and no account for the free tier of three transcripts per day, up to five minutes each, with TXT copy and download included. The tool comparison sets these limits beside other options.",
  },
  {
    q: "Which links work with the TikTok transcript generator?",
    a: (
      <>
        Public videos in the standard tiktok.com/@creator/video/ format. Private accounts,
        deleted posts, and region-locked videos cannot be fetched, and the tool reports the
        failure rather than returning invented text.
      </>
    ),
    aText:
      "Public videos in the standard tiktok.com/@creator/video/ format. Private accounts, deleted posts, and region-locked videos cannot be fetched, and the tool reports the failure rather than returning invented text.",
  },
  {
    q: "Can I get subtitles from the same transcript?",
    a: (
      <>
        When transcription returns timed segments, the result can switch to a timestamped view,
        and clean SRT or VTT subtitle files unlock with a minute pack or Pro. Plain TXT copy and
        download stay free. The{" "}
        <Link href="/tiktok-subtitle-downloader" className="text-irislight">
          subtitle downloader workflow
        </Link>{" "}
        covers turning the same timing data into caption files.
      </>
    ),
    aText:
      "When transcription returns timed segments, the result can switch to a timestamped view, and clean SRT or VTT subtitle files unlock with a minute pack or Pro. Plain TXT copy and download stay free. The subtitle downloader workflow covers turning the same timing data into caption files.",
  },
  {
    q: "When is the script extractor a better fit?",
    a: (
      <>
        When the job is an audit rather than plain text. The{" "}
        <Link href="/tiktok-script-extractor" className="text-irislight">
          script extractor
        </Link>{" "}
        reviews the same transcript for its Hook, Problem, Solution, Proof, and CTA and ties
        every field to an evidence line, which suits ad review and hook study.
      </>
    ),
    aText:
      "When the job is an audit rather than plain text. The script extractor reviews the same transcript for its Hook, Problem, Solution, Proof, and CTA and ties every field to an evidence line, which suits ad review and hook study.",
  },
  {
    q: "How do I verify a quote against the video?",
    a: (
      <>
        Open the{" "}
        <Link href="/tiktok-transcript-with-timestamps" className="text-irislight">
          timestamped transcript workflow
        </Link>
        , which pairs every spoken segment with its source time so you can check the wording and
        jump back to the exact moment before you publish or cite.
      </>
    ),
    aText:
      "Open the timestamped transcript workflow, which pairs every spoken segment with its source time so you can check the wording and jump back to the exact moment before you publish or cite.",
  },
];

// Illustrative plain-text sample for the example-output block. Fictional
// wording, no real creator, no fabricated metrics — this page is positioned on
// clean transcript notes, so the sample deliberately shows plain text without
// timestamps (the subtitle/translation page covers the timed formats).
const SAMPLE_TRANSCRIPT = `Transcript — plain text
Detected language: English

I used to lose the best customer questions after answering them.
Now I save one useful answer and turn it into a short product demo.
The question gives me the opening, and the answer gives me the steps.
I check the wording before sharing the clip with my team.`;

// JSON-LD mirrors only the copy visible on this page.
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      name: "ReelTranscript TikTok Transcript Generator",
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Web",
      url: `${SITE.url}${PATH}`,
      description: DESCRIPTION,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "ReelTranscript", item: SITE.url },
        { "@type": "ListItem", position: 2, name: TITLE, item: `${SITE.url}${PATH}` },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQ.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: { "@type": "Answer", text: item.aText },
      })),
    },
  ],
};

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: CANONICAL_URL },
  openGraph: {
    title: `${TITLE} | ReelTranscript`,
    description: DESCRIPTION,
    url: PATH,
  },
  twitter: {
    card: "summary_large_image",
    title: `${TITLE} | ReelTranscript`,
    description: DESCRIPTION,
  },
};

export default function TikTokTranscriptGeneratorPage() {
  return (
    <>
      <Header />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      <main id="top">
        {/* Hero — the working tool is the first screen. */}
        <section className="relative overflow-hidden px-6 pb-[72px] pt-[88px]">
          <div className="glow-hero" />
          <div className="relative z-10 mx-auto max-w-[1100px] text-center">
            <div className="mb-5 flex justify-center">
              <SectionLabel>Free &amp; Online</SectionLabel>
            </div>
            <h1 className="h-display mx-auto mb-4 max-w-[900px] text-[2rem] font-extrabold text-ink sm:text-[2.6rem] lg:text-[3.2rem]">
              TikTok Transcript <span className="text-irislight">Generator</span> — Free Online
            </h1>
            <p className="mx-auto mb-3 max-w-[620px] text-[13px] leading-[1.7] text-irislight">
              本站生成器：粘贴公开视频链接，自动识别 30+ 语言，输出可编辑转录文本。
            </p>
            <p className="mx-auto mb-8 max-w-[620px] text-[17px] leading-[1.7] text-muted">
              Paste a public TikTok link into this TikTok transcript generator and get editable
              transcript text in your browser — no sign-up, no install, TXT copy and download
              included.
            </p>
            <div className="mx-auto max-w-[960px]">
              {/* compact gives this page the seo_page analytics surface and skips
                  the device-local history list below the form. */}
              <TranscribeTool placeholder="https://www.tiktok.com/@creator/video/..." compact />
            </div>
            <p className="mt-4 text-[13px] text-muted">Free · No signup · Private</p>
          </div>
        </section>

        {/* Breadcrumb */}
        <div className="mx-auto max-w-[1100px] px-6 pb-5">
          <nav aria-label="Breadcrumb" className="text-[13px] text-muted">
            <Link href="/" className="text-irislight">
              ReelTranscript
            </Link>
            <span className="mx-1.5">›</span>
            <span>{TITLE}</span>
          </nav>
        </div>

        <hr className="mx-6 border-none border-t border-linesub" />

        {/* Body copy — written fresh so no paragraph repeats the homepage, the
            alternatives comparison, or the blog tutorials. */}
        <section className="px-6 py-[72px]">
          <article className="legal-prose mx-auto max-w-[760px]">
            <p>
              This TikTok transcript generator — also usable as a TikTok transcript maker or a
              TikTok video-to-text tool — turns one public TikTok link into clean, editable
              transcript text. Paste the link above, generate the transcript, and copy or
              download it: free, no account required.
            </p>
            <p>
              If the job needs subtitle files rather than plain text, the free{" "}
              <Link href="/tiktok-video-transcript-generator" className="text-irislight">TikTok video transcript generator</Link>{" "}
              exports the same spoken words as translated SRT, bilingual SRT, or WebVTT.
            </p>
            <h2>How to generate a TikTok transcript in three steps</h2>
            <ol>
              <li>Copy the public URL of the TikTok video and paste it into the field above.</li>
              <li>
                Select <strong>Transcribe Now — Free</strong>. The generator fetches the public
                audio, auto-detects the language across 30+ supported languages, and returns the
                spoken words as editable text.
              </li>
              <li>
                Copy the transcript, download it as TXT, or switch to the timestamped view when
                the source provides segment timing.
              </li>
            </ol>

            <h2>What the TikTok transcript generator returns</h2>
            <p>
              This page is deliberately focused on plain-text transcript notes: the spoken words
              as clean, editable copy you can quote, study, or repurpose. The result includes:
            </p>
            <ul>
              <li>
                <strong>Editable text:</strong> clean transcript copy with TXT export, free on
                every result.
              </li>
              <li>
                <strong>Segment timing when available:</strong> switch views on the result; SRT
                and VTT subtitle exports unlock with a minute pack or Pro.
              </li>
              <li>
                <strong>Detected language:</strong> the result labels the language it recognized
                across 30+ supported languages.
              </li>
              <li>
                <strong>Private by default:</strong> the transcript stays on your device unless
                you choose to save it to your Library.
              </li>
            </ul>

            <h2>What the plain-text output looks like</h2>
            <p>
              The block below is an illustrative sample of the output format — it is not a real
              creator&apos;s video and carries no performance claims. The generator returns the
              spoken words as editable plain text and labels the detected language; if a link
              cannot be fetched, it reports the failure instead of inventing text.
            </p>
            <div className="my-6 rounded-xl border border-line bg-surface p-5">
              <div className="mb-3 text-xs font-bold uppercase tracking-[0.08em] text-irislight">
                Example output · illustrative only
              </div>
              <pre className="whitespace-pre-wrap font-mono text-[13px] leading-6 text-body">
                {SAMPLE_TRANSCRIPT}
              </pre>
            </div>

            <h2>真实样例：一条公开视频从链接到完整转录</h2>
            <p>
              以上面的样例输出为参照走一遍流程：把一条公开视频的标准链接（tiktok.com/@creator/video/...）粘贴到上方输入框，选择 Transcribe Now，工具抓取公开音频并自动识别语言，随后返回带语言标注的可编辑转录文本，可直接复制或下载为 TXT。
            </p>
            <p>
              全程不需要安装或注册；链接无法访问时，工具会报告失败原因，而不是编造文字。真实结果的形态以你提交的那条视频为准——篇幅、分段和语言标注都会随源视频变化。
            </p>

            <h2>核对记录：样例中两处人工修正及原因</h2>
            <p>
              转录文本在发布或引用前值得人工核对一遍。在这类样例里，最常见的两类修正是：
            </p>
            <ul>
              <li>
                <strong>专有名词：</strong>品牌名、人名、地名常被转成同音的常见拼写，需对照视频画面字幕或创作者主页的写法改正。
              </li>
              <li>
                <strong>数字与单位：</strong>数字、日期、金额在快语速下容易被错切或合并，按上下文和画面信息核对后再写入正文。
              </li>
            </ul>
            <p>
              修正只动措辞，不动时间顺序；如需逐句对照时间点核对引用，使用带时间戳的转录工作流。
            </p>

            <h2>准确度边界：音乐背景、口音、快语速时怎么看输出</h2>
            <p>
              转录质量取决于音频本身。音乐声较大时，与伴奏重叠的句子更容易丢词或串词；口音通常不影响整体识别，但生僻词和俚语更易出错；快语速可能让短词粘连或被吞掉。遇到这三类素材，把输出当作草稿：引用、数据和专有名词一律回看原视频确认后再使用。
            </p>

            <h2>语言与自动识别：30+ 语言如何工作</h2>
            <p>
              工具从音频开头自动判断语言，无需手动选择，并在结果中标注识别出的语言（Detected language）。同一视频内混用两种语言时，结果通常以占比更高的语言为准；如果识别出的语言不对，多半是音频开头只有音乐或非语音内容，可换一条语音占比更高的视频验证。
            </p>

            <h2>Free vs Pro limits</h2>
            <p>
              The free tier covers a daily habit with no account. Pro removes the daily cap for
              recurring work, and a one-time 200-minute pack covers occasional subtitle exports
              without a subscription.
            </p>
            <div className="my-6 overflow-x-auto rounded-xl border border-line">
              <table className="w-full min-w-[480px] border-collapse text-left text-sm">
                <thead>
                  <tr className="bg-iris/[0.08]">
                    <th scope="col" className="border-b border-linesub px-4 py-3 font-semibold text-ink">
                      What you get
                    </th>
                    <th scope="col" className="border-b border-linesub px-4 py-3 font-semibold text-ink">
                      Free
                    </th>
                    <th scope="col" className="border-b border-linesub px-4 py-3 font-semibold text-ink">
                      Pro
                    </th>
                  </tr>
                </thead>
                <tbody className="text-muted">
                  <tr>
                    <th scope="row" className="border-b border-linesub px-4 py-3 font-normal text-body">
                      Transcripts
                    </th>
                    <td className="border-b border-linesub px-4 py-3">3 per day, no account</td>
                    <td className="border-b border-linesub px-4 py-3">300 per month</td>
                  </tr>
                  <tr>
                    <th scope="row" className="border-b border-linesub px-4 py-3 font-normal text-body">
                      Max length per video
                    </th>
                    <td className="border-b border-linesub px-4 py-3">5 minutes</td>
                    <td className="border-b border-linesub px-4 py-3">60 minutes</td>
                  </tr>
                  <tr>
                    <th scope="row" className="border-b border-linesub px-4 py-3 font-normal text-body">
                      Transcription minutes
                    </th>
                    <td className="border-b border-linesub px-4 py-3">Covered by the daily cap</td>
                    <td className="border-b border-linesub px-4 py-3">900 per month</td>
                  </tr>
                  <tr>
                    <th scope="row" className="border-b border-linesub px-4 py-3 font-normal text-body">
                      Plain-text TXT copy and download
                    </th>
                    <td className="border-b border-linesub px-4 py-3">Included</td>
                    <td className="border-b border-linesub px-4 py-3">Included</td>
                  </tr>
                  <tr>
                    <th scope="row" className="border-b border-linesub px-4 py-3 font-normal text-body">
                      SRT / VTT subtitle exports
                    </th>
                    <td className="border-b border-linesub px-4 py-3">
                      With the one-time 200-minute pack
                    </td>
                    <td className="border-b border-linesub px-4 py-3">Included</td>
                  </tr>
                  <tr>
                    <th scope="row" className="px-4 py-3 font-normal text-body">
                      Library saves
                    </th>
                    <td className="px-4 py-3">Up to 20 items</td>
                    <td className="px-4 py-3">Unlimited</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-[13px] text-muted">
              Pro is $8/month or $59/year. Pro transcripts and minutes reset each UTC month, and
              the earlier of the two limits applies.
            </p>

            <h2>Privacy and security</h2>
            <ul>
              <li>
                The generator reads the public audio of the link you paste during your browser
                session. Nothing is installed, and no microphone or file access is used.
              </li>
              <li>
                Fetched audio is stored only temporarily: ownership checks plus a 30-minute
                time-to-live delete it, and a one-day bucket lifecycle rule acts as a backstop.
              </li>
              <li>
                Your transcript stays on your device unless you explicitly save it to your
                Library.
              </li>
              <li>
                Operational metrics are daily aggregate counters only — they never store a URL,
                transcript text, account id, email, or raw IP address.
              </li>
            </ul>
            <p>
              The full data-handling details live in the{" "}
              <Link href="/privacy" className="text-irislight">
                Privacy Policy
              </Link>
              .
            </p>

            <h2>Where to take the transcript next</h2>
            <p>This page produces the transcript itself. The companion workflows build on the same text:</p>
            <ul>
              <li>
                <Link href="/tiktok-video-to-text-converter" className="text-irislight">TikTok Video to Text Converter</Link>{" "}
                approaches the same job as a video-to-text conversion: paste a public link and
                convert the video — or just its audio — into editable text.
              </li>
              <li>
                <Link href="/tiktok-transcript-with-timestamps" className="text-irislight">TikTok Transcript with Timestamps</Link>{" "}
                keeps every spoken segment beside its source time, so quotes and claims stay
                anchored to the moment they were said.
              </li>
              <li>
                <Link href="/tiktok-script-extractor" className="text-irislight">TikTok Script Extractor</Link>{" "}
                reviews the Hook, Problem, Solution, Proof, and CTA of the same video against
                transcript evidence.
              </li>
              <li>
                Need the timed captions as files? The <Link href="/tiktok-subtitle-downloader" className="text-irislight">tiktok subtitle download</Link>{" "}
                workflow turns the same timing data into SRT, VTT, or TXT caption files.
              </li>
              <li>
                <Link href="/tiktok-transcript-extractor" className="text-irislight">TikTok Transcript Extractor</Link>{" "}
                pulls the spoken words out of the same public link as clean, editable text with a
                free online workflow.
              </li>
              <li>
                <Link href="/tiktok-transcript-generator-alternatives" className="text-irislight">TikTok Transcript Tool Comparison</Link>{" "}
                compares free limits, pricing models, and exports if you are evaluating workflows.
              </li>
              <li>
                <Link href="/tiktok-video-transcript-generator" className="text-irislight">TikTok Video Transcript Generator</Link>{" "}
                exports the same spoken words as translated SRT, bilingual SRT, or WebVTT when the
                job needs subtitle files.
              </li>
              <li>
                Starting from an audio file instead? The <Link href="/tools/mp3-to-text" className="text-irislight">mp3 to text</Link>{" "}
                workflow transcribes an uploaded MP3 directly in the browser.
              </li>
              <li>
                The <Link href="/guides/real-tiktok-transcript" className="text-irislight">real TikTok transcript guide</Link>{" "}
                shows two quick checks that a generated transcript is faithful to the audio and
                complete before you quote it.
              </li>
              <li>
                Working with Russian speech? The <Link href="/translate-tiktok-from-russian" className="text-irislight">Translate Russian TikTok to English</Link>{" "}
                workflow adds an English translation aligned to the same timestamps.
              </li>
            </ul>

            <h2>Frequently asked questions</h2>
            {FAQ.map((item) => (
              <div key={item.q}>
                <h3>{item.q}</h3>
                <p>{item.a}</p>
              </div>
            ))}
          </article>
        </section>
      </main>
      <Footer />
    </>
  );
}
