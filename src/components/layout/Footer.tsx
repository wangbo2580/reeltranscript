import Link from "next/link";
import { CookiePrefsButton } from "@/components/CookiePrefsButton";
import { SITE, FOOTER_LEGAL, TRADEMARK_NOTICE } from "@/lib/site";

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

        <p className="text-[11px] leading-[1.7] text-muted">{TRADEMARK_NOTICE}</p>
        <p className="mt-2 text-[11px] text-muted">
          © 2026 {SITE.name}. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
