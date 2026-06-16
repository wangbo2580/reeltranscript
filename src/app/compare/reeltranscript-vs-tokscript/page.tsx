import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Markdown } from "@/lib/markdown";

export const metadata: Metadata = {
  title: "tokscript Alternative — ReelTranscript vs tokscript",
  description:
    "Looking for a tokscript alternative? An honest, factual comparison of ReelTranscript and tokscript — platforms, free tier, pricing, and monthly vs annual billing.",
  alternates: { canonical: "/compare/reeltranscript-vs-tokscript" },
  openGraph: {
    title: "ReelTranscript vs tokscript — an honest comparison",
    description:
      "Platforms, free tier, and pricing compared. Which social video transcript tool fits you?",
    url: "/compare/reeltranscript-vs-tokscript",
  },
};

const BODY = `
If you're weighing a **tokscript alternative**, here's a factual side-by-side so you can decide which social video transcript tool fits how you actually work. The biggest differences come down to **how many platforms** each one covers and **how you pay**.

## At a glance

| | ReelTranscript | tokscript |
|---|---|---|
| Platforms | TikTok, Instagram, Facebook | TikTok |
| Free tier | 3 per day, no signup | Yes |
| Monthly plan | $7/month | Annual only |
| Annual plan | $49/year | $39/year |
| One-time / lifetime | $149 lifetime | — |
| .srt subtitle export | Yes (Pro) | — |

*Details about other tools are based on their public pages at the time of writing and may change — check the latest before you decide.*

## Where ReelTranscript fits

ReelTranscript is built for creators who post across more than one platform. If you publish Reels **and** TikToks — or pull from Facebook video too — one tool covers all of them, so you're not bouncing between services. The **monthly** plan also means you can pay for a busy month and stop, instead of committing to a year up front.

The Pro plan adds **.srt subtitle export**, which is the difference between "I have the words" and "I can drop captions straight into my editor."

## Where a single-platform tool fits

If you only ever transcribe TikToks and you're happy paying annually, a TikTok-only tool is a perfectly reasonable choice — and an annual-only price can be cheaper if you'll use it all year. Pick the tool that matches your platforms and your billing preference, not just the headline price.

## Try ReelTranscript free

You don't have to decide blind — the free tier needs no account. Paste a link and see the transcript quality for yourself.
`;

export default function ComparePage() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-3xl px-6 py-16 sm:py-24">
        <div className="mb-6 text-[13px] text-muted">
          <Link href="/" className="text-irislight">
            ReelTranscript
          </Link>
          <span className="mx-1.5">›</span>
          <span>tokscript alternative</span>
        </div>

        <h1 className="h-display mb-8 text-[2rem] font-extrabold tracking-[-0.03em] text-ink sm:text-[2.4rem]">
          ReelTranscript vs tokscript
        </h1>

        <article className="legal-prose">
          <Markdown source={BODY} />
        </article>

        <div className="mt-12 rounded-xl border border-iris/30 bg-overlay p-6 text-center">
          <div className="mb-1 text-base font-bold text-ink">See the quality yourself</div>
          <p className="mb-4 text-sm text-muted">3 free transcripts per day · No signup</p>
          <Link
            href="/"
            className="inline-flex min-h-10 items-center justify-center rounded-lg border border-irislight/35 bg-iris px-5 text-sm font-semibold text-white transition-colors hover:bg-irisdeep"
          >
            Try the free transcriber
          </Link>
        </div>

        <p className="mt-8 text-[11px] leading-[1.6] text-faint">
          ReelTranscript is not affiliated with, endorsed by, or sponsored by tokscript. All
          product names and trademarks are the property of their respective owners. Comparison
          details reflect publicly available information at the time of writing.
        </p>
      </main>
      <Footer />
    </>
  );
}
