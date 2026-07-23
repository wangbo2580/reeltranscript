import type { Segment } from "@/server/srt";

// Duration enforcement, pure and unit-tested (src/lib/duration.test.ts).
//
// The free tier is 5 minutes; the hard cap is 60 minutes. Pre-ASR we may not
// know the length (uploads report it client-side; some resolvers omit it), so
// the AUTHORITATIVE gate runs post-ASR using the provider's reported duration
// and, failing that, the last segment's end time. A free request whose length
// we genuinely cannot measure is rejected rather than silently let through —
// otherwise a long clip could bypass the 5-minute free limit.

/** Best-effort duration in seconds, or null when it can't be determined. */
export function effectiveDurationSec(
  reportedSec: number | undefined,
  segments: Segment[] | undefined,
): number | null {
  if (typeof reportedSec === "number" && reportedSec > 0) return Math.round(reportedSec);
  if (segments && segments.length > 0) {
    const last = segments[segments.length - 1];
    if (typeof last.end === "number" && last.end > 0) return Math.round(last.end);
  }
  return null;
}

export type DurationVerdict =
  | { ok: true; durationSec: number | null }
  | { ok: false; reason: "hard_max" | "free_max" | "unknown"; message: string; status: number };

export function classifyDuration(input: {
  pro: boolean;
  reportedSec: number | undefined;
  segments: Segment[] | undefined;
  freeMax: number;
  hardMax: number;
}): DurationVerdict {
  const { pro, reportedSec, segments, freeMax, hardMax } = input;
  const dur = effectiveDurationSec(reportedSec, segments);

  if (dur !== null) {
    if (dur > hardMax) {
      return { ok: false, reason: "hard_max", message: "This file is too long (max 60 minutes).", status: 400 };
    }
    if (!pro && dur > freeMax) {
      return { ok: false, reason: "free_max", message: "Over 5 min — Pro required for longer files.", status: 400 };
    }
    return { ok: true, durationSec: dur };
  }

  // Unknown length. Pro is byte-size capped upstream, so allow it; free must not
  // be let through blind — that path is exactly how the 5-minute gate gets bypassed.
  if (!pro) {
    return {
      ok: false,
      reason: "unknown",
      message: "We couldn't measure this file's length. Please try a shorter clip or upgrade to Pro.",
      status: 422,
    };
  }
  return { ok: true, durationSec: null };
}
