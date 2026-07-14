import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { BLOG_POSTS } from "@/lib/seo-pages";

export const metadata: Metadata = {
  title: "Blog — Transcription Guides & Tips",
  description:
    "Practical guides for TikTok transcript research, Instagram Reel transcription, script extraction, captions, and creator workflows.",
  alternates: { canonical: "/blog" },
};

export default function BlogIndexPage() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-3xl px-6 py-16 sm:py-24">
        <SectionLabel>Blog</SectionLabel>
        <h1 className="h-display mb-3 mt-3 text-[2rem] font-extrabold tracking-[-0.03em] text-ink sm:text-[2.4rem]">
          Guides & tips
        </h1>
        <p className="mb-10 text-[15px] text-muted">
          How to get the most out of social video transcription.
        </p>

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
      </main>
      <Footer />
    </>
  );
}
