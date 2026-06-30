"use client";

import Link from "next/link";
import { trackEvent } from "@/lib/analytics";

// Contextual conversion bridge — shown after a free tool succeeds, to walk the
// user toward the paid transcription product (the core of the funnel model).
export function ToolBridge({
  line,
  ctaLabel,
  ctaHref,
  from,
}: {
  line: string;
  ctaLabel: string;
  ctaHref: string;
  from: string;
}) {
  return (
    <div className="mt-4 flex flex-col gap-3 rounded-xl border border-iris/30 bg-overlay p-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-[13px] leading-[1.6] text-body">{line}</p>
      <Link
        href={ctaHref}
        onClick={() => trackEvent("bridge_click", { from, to: ctaHref })}
        className="inline-flex min-h-10 flex-shrink-0 items-center justify-center rounded-lg border border-irislight/35 bg-iris px-4 text-[13px] font-semibold text-white transition-colors hover:bg-irisdeep"
      >
        {ctaLabel} →
      </Link>
    </div>
  );
}
