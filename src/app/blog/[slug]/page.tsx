import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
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
  };
}

export default async function BlogPostPage({ params }: Params) {
  const { slug } = await params;
  const post = BLOG_POSTS.find((p) => p.slug === slug);
  const body = BLOG_BODIES[slug];
  if (!post || !body) notFound();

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

        <article className="legal-prose">
          <Markdown source={body} />
        </article>

        <div className="mt-12 rounded-xl border border-iris/30 bg-overlay p-6 text-center">
          <div className="mb-1 text-base font-bold text-ink">Try it on a real video</div>
          <p className="mb-4 text-sm text-muted">
            Paste a public link and turn the spoken audio into text. 3 free per day, no signup.
          </p>
          <Link
            href="/"
            className="inline-flex min-h-10 items-center justify-center rounded-lg border border-irislight/35 bg-iris px-5 text-sm font-semibold text-white transition-colors hover:bg-irisdeep"
          >
            Open the free transcriber
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
