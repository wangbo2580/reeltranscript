import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { TrackedLink } from "@/components/TrackedLink";
import { Markdown } from "@/lib/markdown";
import { BLOG_POSTS } from "@/lib/seo-pages";
import { BLOG_BODIES } from "@/content/blog";

type Params = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return BLOG_POSTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const post = BLOG_POSTS.find((p) => p.slug === slug);
  if (!post) return {};
  return {
    title: post.title,
    description: post.description,
    alternates: { canonical: `/blog/${post.slug}` },
    robots: post.index ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: {
      type: "article",
      title: `${post.title} | ReelTranscript`,
      description: post.description,
      url: `/blog/${post.slug}`,
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.description,
    },
  };
}

export default async function BlogPostPage({ params }: Params) {
  const { slug } = await params;
  const post = BLOG_POSTS.find((p) => p.slug === slug);
  const body = BLOG_BODIES[slug];
  if (!post || !body) notFound();
  const isTikTokWorkflowGuide = slug === "transcribe-tiktok-video";
  const isTikTokTranscriptGuide = isTikTokWorkflowGuide || slug === "how-to-get-tiktok-transcript";

  return (
    <>
      <Header />
      <main className="mx-auto max-w-3xl px-6 py-16 sm:py-24">
        <div className="mb-6 text-[13px] text-muted">
          <Link href="/blog" className="text-irislight">
            Blog
          </Link>
          <span className="mx-1.5">›</span>
          <span>{post.title}</span>
        </div>

        <h1 className="h-display mb-3 text-[2rem] font-extrabold tracking-[-0.03em] text-ink sm:text-[2.4rem]">
          {post.title}
        </h1>
        <p className="mb-10 text-[13px] text-faint">Updated {post.date}</p>

        {isTikTokTranscriptGuide ? (
          <aside className="mb-8 rounded-xl border border-iris/30 bg-overlay p-5">
            <h2 className="text-base font-bold text-ink">Need the spoken words now?</h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              This guide explains the options and common failures. For a reachable public video,
              the TikTok transcript generator is the direct route to editable text; review the
              result against the source before reuse.
            </p>
            <TrackedLink
              href="/"
              eventName="workflow_path_click"
              eventProps={{ source_page: `/blog/${slug}`, destination: "/", intent: "url_transcription", placement: "guide_above_article" }}
              className="mt-3 inline-block text-sm font-semibold text-irislight underline decoration-iris/35 underline-offset-4"
            >
              Open the TikTok transcript generator
            </TrackedLink>
          </aside>
        ) : null}

        {slug === "instagram-reel-to-text" && (
          <>
        <aside className="mx-auto my-5 max-w-3xl rounded-xl border border-line bg-surface p-4 text-sm leading-6 text-body">
          <p>For speech, use the public Reel link. For the written description, copy the caption from the post. For a recording you have permission to use, choose the file option.</p>
          <div className="mt-2 flex flex-wrap gap-x-5 font-semibold text-irislight underline underline-offset-4">
            <Link className="inline-flex min-h-11 items-center" href="/instagram-transcript-generator">Turn a Reel into text</Link>
            <Link className="inline-flex min-h-11 items-center" href="/tiktok-transcript-generator">Transcribe a TikTok instead</Link>
            <Link className="inline-flex min-h-11 items-center" href="/tools/mp3-to-text">Use your own audio</Link>
          </div>
        </aside>
          <p className="mb-6 rounded-xl border border-line bg-surface p-4 text-body">
            Copied a share message on your phone?{" "}
            <Link className="text-irislight underline" href="/instagram-transcript-not-working">
              Check the Reel link before retrying
            </Link>.
          </p>
          </>
        )}
        <article className="legal-prose">
          <Markdown source={body} />
        </article>

        {isTikTokWorkflowGuide ? (
          <section className="mt-12 rounded-xl border border-iris/30 bg-overlay p-6">
            <h2 className="mb-1 text-center text-base font-bold text-ink">
              Choose the path that matches your source
            </h2>
            <p className="mb-5 text-center text-sm text-muted">
              Use a public TikTok URL, upload audio you already have, or move from a transcript
              into a reviewable script-structure draft.
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                {
                  href: "/",
                  label: "Open the TikTok transcript generator",
                  intent: "url_transcription",
                },
                {
                  href: "/tools/mp3-to-text",
                  label: "Upload an audio file",
                  intent: "file_upload",
                },
                {
                  href: "/tiktok-script-extractor",
                  label: "Use the TikTok script extractor",
                  intent: "script_analysis",
                },
              ].map((path) => (
                <TrackedLink
                  key={path.href}
                  href={path.href}
                  eventName="workflow_path_click"
                  eventProps={{
                    source_page: "/blog/transcribe-tiktok-video",
                    destination: path.href,
                    intent: path.intent,
                    placement: "guide_workflow_paths",
                  }}
                  className="inline-flex min-h-12 items-center justify-center rounded-lg border border-irislight/35 bg-iris px-4 text-center text-sm font-semibold text-white transition-colors hover:bg-irisdeep"
                >
                  {path.label}
                </TrackedLink>
              ))}
            </div>
          </section>
        ) : (
          <div className="mt-12 rounded-xl border border-iris/30 bg-overlay p-6 text-center">
            <div className="mb-1 text-base font-bold text-ink">Try it on a real video</div>
            <p className="mb-4 text-sm text-muted">
              Paste a public link and turn the spoken audio into text. 3 free per day, no signup.
            </p>
            <TrackedLink
              href="/"
              eventName="workflow_path_click"
              eventProps={{
                source_page: `/blog/${slug}`,
                destination: "/",
                intent: "url_transcription",
                placement: "blog_footer_cta",
              }}
              className="inline-flex min-h-10 items-center justify-center rounded-lg border border-irislight/35 bg-iris px-5 text-sm font-semibold text-white transition-colors hover:bg-irisdeep"
            >
              Open the TikTok transcript generator
            </TrackedLink>
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}
