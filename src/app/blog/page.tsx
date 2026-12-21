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
      </main>
      <Footer />
    </>
  );
}
