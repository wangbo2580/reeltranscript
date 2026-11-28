"use client";

import { useState } from "react";
import type { Segment } from "@/server/srt";
import { formatTimestamp } from "@/lib/time";
import { trackEvent, trackResultCopyOrDownload, type EventProps } from "@/lib/analytics";

export type TranscriptViewMode = "plain" | "timestamped";

type Props = {
  transcript: string;
  segments?: Segment[];
  /** Unique per result instance so segment anchor ids don't collide on a page. */
  idPrefix?: string;
  mode: TranscriptViewMode;
  onModeChange: (mode: TranscriptViewMode) => void;
  /** Segment index to visually highlight (e.g. after a script-structure jump). */
  highlightIndex?: number | null;
  analyticsProps?: EventProps;
};

export function TranscriptBody({
  transcript,
  segments,
  idPrefix = "t",
  mode,
  onModeChange,
  highlightIndex = null,
  analyticsProps,
}: Props) {
  const hasSegments = !!segments?.length;
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const view: TranscriptViewMode = hasSegments ? mode : "plain";

  function copySegment(index: number, text: string) {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedIndex(index);
      trackEvent("result_copy", {
        ...analyticsProps,
        result_type: "segment",
        outcome: "succeeded",
      });
      trackResultCopyOrDownload("copy", {
        ...analyticsProps,
        result_type: "segment",
      });
      setTimeout(() => setCopiedIndex((current) => (current === index ? null : current)), 1500);
    });
  }

  return (
    <div>
      {hasSegments ? (
        <div className="mb-3 inline-flex rounded-lg border border-line p-0.5 text-[11px] font-medium">
          {(["plain", "timestamped"] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => onModeChange(option)}
              className={`rounded-md px-2.5 py-1 transition-colors ${
                view === option ? "bg-iris/[0.14] text-irislight" : "text-muted hover:text-body"
              }`}
            >
              {option === "plain" ? "Plain text" : "Timestamped"}
            </button>
          ))}
        </div>
      ) : (
        <p className="mb-3 text-[11px] text-faint">
          Timestamp view unavailable for this transcript.
        </p>
      )}

      {view === "timestamped" && hasSegments ? (
        <ol className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
          {segments!.map((segment, index) => (
            <li
              key={`${idPrefix}-seg-${index}`}
              id={`${idPrefix}-seg-${index}`}
              className={`group flex gap-3 rounded-md px-2 py-1.5 transition-colors ${
                index === highlightIndex ? "bg-iris/[0.12]" : "hover:bg-canvas/60"
              }`}
            >
              <span className="mt-0.5 shrink-0 select-none font-mono text-[11px] tabular-nums text-irislight">
                {formatTimestamp(segment.start)}
              </span>
              <span className="min-w-0 flex-1 whitespace-pre-wrap break-words text-sm leading-6 text-body">
                {segment.text}
              </span>
              <button
                type="button"
                onClick={() => copySegment(index, segment.text)}
                className="shrink-0 self-start text-[10px] text-faint opacity-0 transition-opacity hover:text-muted group-hover:opacity-100"
                aria-label={`Copy segment at ${formatTimestamp(segment.start)}`}
              >
                {copiedIndex === index ? "Copied" : "Copy"}
              </button>
            </li>
          ))}
        </ol>
      ) : (
        <p className="max-h-72 overflow-y-auto whitespace-pre-wrap break-words text-sm leading-[1.7] text-body">
          {transcript}
        </p>
      )}
    </div>
  );
}
