"use client";

import { useState } from "react";
import Link from "next/link";
import { NAV } from "@/lib/site";
import { trackEvent } from "@/lib/analytics";

export function Header() {
  const [open, setOpen] = useState(false);

  return (
    <nav className="nav-glass sticky top-0 z-50 border-b border-linesub">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-6">
        <Link
          href="/"
          className="text-lg font-extrabold tracking-[-0.03em] text-ink"
          onClick={() => setOpen(false)}
        >
          Reel<span className="text-irislight">Transcript</span>
        </Link>

        {/* Desktop nav */}
        <div className="hidden items-center gap-1 md:flex">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition-colors hover:text-body"
            >
              {item.label}
            </Link>
          ))}
          <a
            href="/#pricing"
            onClick={() => trackEvent("cta_click", { location: "header", destination: "pricing" })}
            className="ml-2 inline-flex min-h-9 items-center rounded-lg border border-irislight/35 bg-iris px-[18px] text-sm font-semibold text-white transition-colors hover:bg-irisdeep"
          >
            Get Pro
          </a>
        </div>

        {/* Mobile toggle */}
        <button
          type="button"
          aria-label="Toggle menu"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-line text-body md:hidden"
        >
          <span className="text-lg leading-none">{open ? "✕" : "☰"}</span>
        </button>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="border-t border-linesub px-6 py-4 md:hidden">
          <div className="flex flex-col gap-1">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-muted hover:bg-surface hover:text-body"
              >
                {item.label}
              </Link>
            ))}
            <a
              href="/#pricing"
              onClick={() => {
                trackEvent("cta_click", { location: "header_mobile", destination: "pricing" });
                setOpen(false);
              }}
              className="mt-2 inline-flex min-h-11 items-center justify-center rounded-lg border border-irislight/35 bg-iris px-5 text-sm font-semibold text-white"
            >
              Get Pro
            </a>
          </div>
        </div>
      )}
    </nav>
  );
}
