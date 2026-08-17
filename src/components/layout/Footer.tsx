import Link from "next/link";
import { CookiePrefsButton } from "@/components/CookiePrefsButton";
import { SITE, FOOTER_LEGAL, TRADEMARK_NOTICE } from "@/lib/site";

export function Footer() {
  const growthLinks = [
    { label: "TikTok Transcript Generator", href: "/" },
    { label: "TikTok Script Extractor", href: "/tiktok-script-extractor" },
    { label: "How to Get a TikTok Transcript", href: "/blog/how-to-get-tiktok-transcript" },
    { label: "SRT to TXT", href: "/tools/srt-to-txt" },
    { label: "VTT to SRT", href: "/tools/vtt-to-srt" },
    { label: "Audio Extractor", href: "/tools/audio-extractor" },
    { label: "Video to MP3", href: "/tools/video-to-mp3" },
    { label: "Subtitle Tools", href: "/tools" },
  ];

  return (
    <footer className="footer-accent relative border-t border-linesub px-6 py-10">
      <div className="mx-auto max-w-[1100px]">
        <div className="mb-7 flex flex-wrap items-center justify-between gap-5">
          <Link href="/" className="text-base font-extrabold tracking-[-0.03em] text-ink">
            Reel<span className="text-irislight">Transcript</span>
          </Link>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {FOOTER_LEGAL.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-[13px] text-muted transition-colors hover:text-body"
              >
                {link.label}
              </Link>
            ))}
            <a
              href={`mailto:${SITE.supportEmail}`}
              className="text-[13px] text-muted transition-colors hover:text-body"
            >
              {SITE.supportEmail}
            </a>
            <CookiePrefsButton />
          </div>
        </div>

        <nav aria-label="Transcript tools and guides" className="mb-7 border-t border-linesub pt-6">
          <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.08em] text-muted">
            Transcript tools and guides
          </p>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {growthLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-[13px] text-muted transition-colors hover:text-body"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </nav>

        <p className="text-[11px] leading-[1.7] text-muted">{TRADEMARK_NOTICE}</p>
        <p className="mt-2 text-[11px] text-muted">
          © 2026 {SITE.name}. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
