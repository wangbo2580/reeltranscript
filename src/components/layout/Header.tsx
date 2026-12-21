"use client";

import { useState } from "react";
import Link from "next/link";
import { NAV } from "@/lib/site";
import { trackEvent } from "@/lib/analytics";
import { useAuth, signOut } from "@/lib/useAuth";

export function Header() {
  const [open, setOpen] = useState(false);
  const auth = useAuth();
  const isPro = auth.plan === "pro";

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

          {auth.authenticated ? (
            <div className="ml-2 flex items-center gap-3">
              {isPro && (
                <span className="rounded bg-iris/[0.12] px-2 py-[3px] text-[10px] font-bold uppercase tracking-[0.07em] text-irislight">
                  Pro
                </span>
              )}
              <span className="max-w-[160px] truncate text-sm text-muted">{auth.email}</span>
              <Link
                href="/account"
                className="text-sm font-medium text-muted transition-colors hover:text-body"
              >
                Account
              </Link>
              <button
                type="button"
                onClick={signOut}
                className="text-sm font-medium text-muted transition-colors hover:text-body"
              >
                Sign out
              </button>
            </div>
          ) : (
            <>
              <Link
                href="/api/auth/login"
                prefetch={false}
                onClick={() => trackEvent("auth_login_click", { location: "header" })}
                className="ml-1 rounded-lg px-3 py-2 text-sm font-medium text-muted transition-colors hover:text-body"
              >
                Sign in
              </Link>
              <Link
                href="/#pricing"
                onClick={() => {
                  trackEvent("cta_click", { location: "header", destination: "pricing" });
                  trackEvent("upgrade_cta_click", { location: "header" });
                }}
                className="ml-1 inline-flex min-h-9 items-center rounded-lg border border-irislight/35 bg-iris px-[18px] text-sm font-semibold text-white transition-colors hover:bg-irisdeep"
              >
                Get Pro
              </Link>
            </>
          )}
        </div>

        {/* Mobile toggle */}
        <button
          type="button"
          aria-label="Toggle menu"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="flex h-11 w-11 items-center justify-center rounded-lg border border-line text-body md:hidden"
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
                className="flex min-h-11 items-center rounded-lg px-3 py-2.5 text-sm font-medium text-muted hover:bg-surface hover:text-body"
              >
                {item.label}
              </Link>
            ))}

            {auth.authenticated ? (
              <div className="mt-2 flex flex-col gap-2 rounded-lg border border-line px-3 py-2.5">
                <span className="max-w-full truncate text-sm text-muted">
                  {isPro ? "Pro · " : ""}
                  {auth.email}
                </span>
                <div className="flex items-center justify-between">
                  <Link
                    href="/account"
                    onClick={() => setOpen(false)}
                    className="text-sm font-medium text-muted hover:text-body"
                  >
                    Account
                  </Link>
                  <button
                    type="button"
                    onClick={signOut}
                    className="text-sm font-medium text-muted hover:text-body"
                  >
                    Sign out
                  </button>
                </div>
              </div>
            ) : (
              <>
                <Link
                  href="/api/auth/login"
                  prefetch={false}
                  onClick={() => trackEvent("auth_login_click", { location: "header_mobile" })}
                  className="mt-1 flex min-h-11 items-center rounded-lg px-3 py-2.5 text-sm font-medium text-muted hover:bg-surface hover:text-body"
                >
                  Sign in
                </Link>
                <Link
                  href="/#pricing"
                  onClick={() => {
                    trackEvent("cta_click", { location: "header_mobile", destination: "pricing" });
                    trackEvent("upgrade_cta_click", { location: "header_mobile" });
                    setOpen(false);
                  }}
                  className="mt-1 inline-flex min-h-11 items-center justify-center rounded-lg border border-irislight/35 bg-iris px-5 text-sm font-semibold text-white"
                >
                  Get Pro
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
