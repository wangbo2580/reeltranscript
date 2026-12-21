import Link from "next/link";
import { CookiePrefsButton } from "@/components/CookiePrefsButton";
import { FOOTER_GROWTH_LINKS, SITE, FOOTER_LEGAL, TRADEMARK_NOTICE } from "@/lib/site";

export function Footer() {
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
            {FOOTER_GROWTH_LINKS.map((link) => (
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

        <nav aria-label="Explore ReelTranscript" className="mb-7 border-t border-linesub pt-6">
          <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.08em] text-muted">
            Explore ReelTranscript
          </p>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/" className="text-[13px] text-muted transition-colors hover:text-body">
              TikTok transcript generator
            </Link>
            <Link href="/tools" className="text-[13px] text-muted transition-colors hover:text-body">
              Free subtitle &amp; audio tools
            </Link>
            <Link href="/use-cases" className="text-[13px] text-muted transition-colors hover:text-body">
              Workflows &amp; use cases
            </Link>
            <Link href="/blog" className="text-[13px] text-muted transition-colors hover:text-body">
              Guides &amp; blog
            </Link>
          </div>
        </nav>

        <p className="text-[11px] leading-[1.7] text-muted">{TRADEMARK_NOTICE}</p>
        <p className="mt-2 text-[11px] text-muted">
          © 2026 {SITE.name}. Operated by an individual based in China. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
