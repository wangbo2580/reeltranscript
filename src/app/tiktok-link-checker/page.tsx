import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { LinkCheck } from "@/components/CheckTools";

const path = "/tiktok-link-checker";
const title = "TikTok Link Checker – Clean Share URLs";
const description =
  "TikTok link not working? Paste a share message, remove tracking parameters and choose a clean video link. Check the format without opening TikTok.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: path },
  openGraph: { title, description, url: path },
};

export default function TikTokLinkChecker() {
  return (
    <>
      <Header />
      <main id="top">
        <section className="relative overflow-hidden px-4 pb-10 pt-14">
          <div className="glow-hero" />
          <div className="relative z-10 mx-auto max-w-3xl">
            <div className="mb-4 flex justify-center">
              <SectionLabel>Free browser tool</SectionLabel>
            </div>
            <h1 className="h-display text-center text-3xl font-extrabold text-ink sm:text-[2.6rem]">
              TikTok Link <span className="text-irislight">Checker</span>
            </h1>
            <p className="mx-auto mb-7 mt-4 max-w-xl text-center leading-7 text-body">
              Paste a whole share message. Pick one clean TikTok URL to copy or review for transcription.
              Checking the format never opens the video.
            </p>
            <LinkCheck />
          </div>
        </section>
        <article className="legal-prose mx-auto max-w-3xl px-5 pb-20">
          <h2>TikTok link not working?</h2>
          <p>
            If you copied a message with a title, hashtags or several links, paste it as it is. The checker
            keeps video addresses like <code>/@creator/video/…</code>, short links on vm.tiktok.com or
            vt.tiktok.com and TikTok /t/ links. It drops everything after a question mark or hash and lists
            identical cleaned links once.
          </p>
          <h2>What if the clean link still fails?</h2>
          <p>
            A short link can expire. Open a public video in your browser and copy its full address. A profile,
            photo or search page cannot supply the video. If the post is private, deleted or restricted, the
            checker cannot restore access.
          </p>
          <p>
            Only submit videos you have permission to use. For a ready link, go to the{" "}
            <Link href="/">TikTok transcript generator</Link> or{" "}
            <Link href="/tiktok-transcript-extractor">extract a transcript for review</Link>. If you own the
            recording, you can also <Link href="/#upload">upload the audio</Link>.
          </p>
        </article>
      </main>
      <Footer />
    </>
  );
}
