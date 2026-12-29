"use client";

import { useState } from "react";
import Link from "next/link";
import type { Segment } from "@/server/srt";
import { formatTimestamp } from "@/lib/time";
import { trackEvent, type EventProps } from "@/lib/analytics";
import type { Cue } from "@/lib/subtitles";
import { TrackedLink } from "@/components/TrackedLink";

export type TranscriptViewMode = "plain" | "timestamped";

type Props = {
  reviewCopy?: boolean;
  transcript: string;
  segments?: Segment[];
  onRevision?: (text: string, segments: Segment[]) => void;
  creditJobId?: string | null;
  freeSubtitles?: boolean;
  originalTranscript?: string;
  originalSegments?: Segment[];
  /** Unique per result instance so segment anchor ids don't collide on a page. */
  idPrefix?: string;
  mode: TranscriptViewMode;
  onModeChange: (mode: TranscriptViewMode) => void;
  /** Segment index to visually highlight (e.g. after a script-structure jump). */
  highlightIndex?: number | null;
  analyticsProps?: EventProps;
};

type TimedCue = { startMs: number; endMs: number; text: string };

type DisplaySegment = Pick<Segment, "start" | "text">;

/** Content types for server-generated subtitle downloads (SRT/VTT are paid exports). */
const SUBTITLE_MIME = {
  srt: "application/x-subrip;charset=utf-8",
  vtt: "text/vtt;charset=utf-8",
} as const;

/** Escape a search phrase for literal use inside a RegExp. */
function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** String.prototype.replace treats `$` sequences in the replacement as patterns. */
function literalReplacement(value: string): string {
  return value.replace(/\$/g, "$$");
}

function countMatches(text: string, query: string): number {
  if (!query) return 0;
  return text.match(new RegExp(escapeRegExp(query), "gi"))?.length ?? 0;
}
/** Preserve actual cue boundaries. A change in line count invalidates timing. */
function segmentCueTimes(segments: Segment[]) {
  return segments.map((s) => ({ startMs: Math.round(s.start * 1000), endMs: Math.round(s.end * 1000) }));
}
function alignTextToCues(text: string, segments: Segment[]): TimedCue[] {
  const lines = text.split("\n").map((s) => s.trim());
  if (lines.length !== segments.length || lines.some((s) => !s)) return [];
  return segmentCueTimes(segments).map((time, i) => ({ ...time, text: lines[i] }));
}

function downloadText(text: string, filename: string, type: string) {
  const href = URL.createObjectURL(new Blob([text], { type }));
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(href);
}

export function TranscriptBody({
  reviewCopy,
  transcript,
  segments,
  creditJobId,
  onRevision,
  freeSubtitles,
  originalTranscript,
  originalSegments,
  idPrefix = "t",
  mode,
  onModeChange,
  highlightIndex = null,
  analyticsProps,
}: Props) {
  const hasSegments = !!segments?.length;
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const [initial] = useState(() => ({
    text: originalTranscript ?? transcript,
    cues: originalSegments ?? segments ?? [],
  }));
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState("");
  const [search, setSearch] = useState("");
  const [replacement, setReplacement] = useState("");
  const [status, setStatus] = useState("");
  const [exportingFormat, setExportingFormat] = useState<"srt" | "vtt" | null>(null);
  const [upgradeFeature, setUpgradeFeature] = useState<"srt" | "vtt" | null>(null);
  const [upgradeMessage, setUpgradeMessage] = useState("");
  const view: TranscriptViewMode = hasSegments ? mode : "plain";

  // While editing, view and exports follow the live editor text; afterwards they
  // follow the saved draft, falling back to the original transcript.
  const currentText = editing ? editValue : (draft ?? transcript);
  const divergedFromOriginal = currentText !== transcript;
  const alignedCues = segments && divergedFromOriginal ? alignTextToCues(currentText, segments) : null;
  const displaySegments: DisplaySegment[] = alignedCues
    ? alignedCues.map((cue, index) => ({ start: segments![index].start, text: cue.text }))
    : (segments ?? []);
  const matchCount = countMatches(currentText, search);

  const [blockedLine,blocked]=useState<number | null>(null);
  async function copySegment(index: number, text: string) {
    try { await navigator.clipboard.writeText(text); }
    catch {
      blocked(index);
      setCopiedIndex(null);
      trackEvent("clipboard_write_failed",{...analyticsProps,result_type:"segment"});
      return;
    }
    blocked(null);
    {
      setCopiedIndex(index);
      trackEvent("result_copy", {
        ...analyticsProps,
        result_type: "segment",
        outcome: "succeeded",
      });
      setTimeout(() => setCopiedIndex((current) => (current === index ? null : current)), 1500);
    }
  }

  function startEditing() {
    setEditValue(draft ?? (segments?.length ? segments.map((s) => s.text).join("\n") : transcript));
    setStatus("");
    setEditing(true);
  }

  function cancelEditing() {
    setEditing(false);
    setStatus("");
  }

  function saveDraft() {
    const text = editValue.trim();
    if (!text) {
      setStatus("Enter text to save.");
      return;
    }
    const aligned = alignTextToCues(text, segments ?? []).map((c) => ({
      start: c.startMs / 1000,
      end: c.endMs / 1000,
      text: c.text,
    }));
    if (onRevision) onRevision(text, aligned);
    else setDraft(text);
    setEditing(false);
    setStatus(
      aligned.length
        ? "Changes applied to this version."
        : "Text updated. Timing is unavailable for this version.",
    );
  }

  function discardDraft() {
    setDraft(null);
    onRevision?.(initial.text, initial.cues);
    setStatus("Draft discarded — showing the original transcript.");
  }

  function replaceFirst() {
    if (!search) return;
    const pattern = new RegExp(escapeRegExp(search), "i");
    if (!pattern.test(editValue)) {
      setStatus(`No matches for “${search}”.`);
      return;
    }
    setEditValue(editValue.replace(pattern, literalReplacement(replacement)));
    setStatus("");
  }

  function replaceAllMatches() {
    if (!search) return;
    const pattern = new RegExp(escapeRegExp(search), "gi");
    const found = editValue.match(pattern);
    if (!found?.length) {
      setStatus(`No matches for “${search}”.`);
      return;
    }
    setEditValue(editValue.replace(pattern, literalReplacement(replacement)));
    setStatus(
      `Replaced ${found.length} match${found.length === 1 ? "" : "es"} — save the draft to keep them.`,
    );
  }

  function trackDownload(format: "txt" | "srt" | "vtt") {
    trackEvent("result_download", {
      ...analyticsProps,
      format,
      result_type: "transcript",
      outcome: "succeeded",
    });
  }

  function buildExportCues(): Cue[] {
    if (!segments) return [];
    const timed = divergedFromOriginal
      ? alignTextToCues(currentText, segments)
      : segmentCueTimes(segments).map((time, index) => ({
          ...time,
          text: segments[index].text,
        }));
    return timed
      .filter((cue) => cue.text.trim() !== "")
      .map((cue, index) => ({
        index: index + 1,
        startMs: cue.startMs,
        endMs: cue.endMs,
        text: cue.text,
      }));
  }

  function exportTxt() {
    downloadText(currentText, "transcript.txt", "text/plain;charset=utf-8");
    trackDownload("txt");
  }

  // SRT/VTT are paid exports: the server decides entitlements, the client
  // never generates them locally, and a rejection must never record a success.
  async function exportSubtitle(format: "srt" | "vtt") {
    const cues = buildExportCues();
    if (cues.length === 0 || exportingFormat !== null) return;
    setExportingFormat(format);
    setUpgradeFeature(null);
    setStatus("");
    try {
      if (freeSubtitles) {
        const timed = cues.map((c) => ({ start: c.startMs / 1000, end: c.endMs / 1000, text: c.text }));
        const { segmentsToSrt, segmentsToVtt } = await import("@/server/srt");
        downloadText(
          format === "srt" ? segmentsToSrt(timed) : segmentsToVtt(timed),
          "subtitles." + format,
          SUBTITLE_MIME[format],
        );
        trackDownload(format);
        return;
      }
      const response = await fetch(`/api/export/${format}`, {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          creditJobId,
          timestamps: cues.map((cue) => ({
            start: cue.startMs / 1000,
            end: cue.endMs / 1000,
            text: cue.text,
          })),
          filename: "transcript",
        }),
      });
      if (response.status === 402) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        setUpgradeFeature(format);
        setUpgradeMessage(payload?.error ?? "SRT/VTT export is locked on the free plan.");
        trackEvent("export_failed", {
          ...analyticsProps,
          format,
          result_type: "transcript",
          outcome: "upgrade_required",
          failure_reason: "upgrade_required",
        });
        return;
      }
      if (!response.ok) throw new Error(`Export failed with status ${response.status}`);
      downloadText(await response.text(), `transcript.${format}`, SUBTITLE_MIME[format]);
      trackDownload(format);
    } catch {
      setStatus("Couldn't download the file. Please try again.");
      trackEvent("export_failed", {
        ...analyticsProps,
        format,
        result_type: "transcript",
        outcome: "failed",
        failure_reason: "export_failed",
      });
    } finally {
      setExportingFormat(null);
    }
  }

  return (
    <div>
      {hasSegments && !editing ? (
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
      ) : !hasSegments ? (
        <p className="mb-3 text-[11px] text-faint">Timestamp view unavailable for this transcript.</p>
      ) : null}

      <div className="mb-3 flex flex-wrap items-center gap-2">
        {editing ? (
          <>
            <button
              type="button"
              onClick={saveDraft}
              className="rounded-lg bg-iris px-3 py-1.5 text-xs font-semibold text-white"
            >
              Save draft
            </button>
            <button
              type="button"
              onClick={cancelEditing}
              className="rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-muted hover:border-iris hover:text-body"
            >
              Cancel
            </button>
            <span className="text-[11px] text-faint">
              Keep one line per timed segment to preserve timing. Apply edits before exporting.
            </span>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={startEditing}
              className="rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-muted hover:border-iris hover:text-body"
            >
              {"Edit & search"}
            </button>
            {draft !== null || initial.text !== transcript ? (
              <button
                type="button"
                onClick={discardDraft}
                className="text-[11px] text-faint underline decoration-dotted underline-offset-2 hover:text-muted"
              >
                Restore original
              </button>
            ) : null}
          </>
        )}
        <button
          type="button"
          onClick={exportTxt}
          className="rounded-lg border border-iris/50 px-3 py-1.5 text-xs font-medium text-irislight hover:bg-iris/[0.08]"
        >
          Download .txt
        </button>
        <button
          type="button"
          onClick={() => void exportSubtitle("srt")}
          disabled={!hasSegments || exportingFormat !== null}
          className="rounded-lg border border-iris/50 px-3 py-1.5 text-xs font-medium text-irislight hover:bg-iris/[0.08] disabled:cursor-not-allowed disabled:opacity-50"
        >
          Download .srt
        </button>
        <button
          type="button"
          onClick={() => void exportSubtitle("vtt")}
          disabled={!hasSegments || exportingFormat !== null}
          className="rounded-lg border border-iris/50 px-3 py-1.5 text-xs font-medium text-irislight hover:bg-iris/[0.08] disabled:cursor-not-allowed disabled:opacity-50"
        >
          Download .vtt
        </button>
      </div>

      {status ? (
        <p className="mb-3 text-[11px] text-irislight" role="status">
          {status}
        </p>
      ) : null}

      {upgradeFeature ? (
        <p className="mb-3 text-[11px] leading-5 text-irislight" role="status">
          {upgradeMessage}{" "}
          <TrackedLink
            href="/#pricing"
            eventName="export_upgrade_click"
            eventProps={analyticsProps}
            className="font-semibold underline decoration-dotted underline-offset-2 hover:text-body"
          >
            View upgrade options
          </TrackedLink>
        </p>
      ) : null}

      {editing ? (
        <div>
          <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-linesub bg-canvas/40 p-3">
            <label className="sr-only" htmlFor={`${idPrefix}-transcript-search`}>
              Search transcript
            </label>
            <input
              id={`${idPrefix}-transcript-search`}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search transcript"
              className="min-h-9 w-52 rounded-md border border-line bg-canvas px-2.5 py-1.5 text-sm text-body outline-none focus:border-iris"
            />
            <span className="text-[11px] text-faint">
              {search ? `${matchCount} match${matchCount === 1 ? "" : "es"}` : "Case-insensitive"}
            </span>
            <label className="sr-only" htmlFor={`${idPrefix}-transcript-replace`}>
              Replace with
            </label>
            <input
              id={`${idPrefix}-transcript-replace`}
              value={replacement}
              onChange={(event) => setReplacement(event.target.value)}
              placeholder="Replace with"
              className="min-h-9 w-52 rounded-md border border-line bg-canvas px-2.5 py-1.5 text-sm text-body outline-none focus:border-iris"
            />
            <button
              type="button"
              onClick={replaceFirst}
              disabled={!search || matchCount === 0}
              className="rounded-md border border-line px-2.5 py-1.5 text-xs font-medium text-muted hover:border-iris hover:text-body disabled:opacity-40"
            >
              Replace
            </button>
            <button
              type="button"
              onClick={replaceAllMatches}
              disabled={!search || matchCount === 0}
              className="rounded-md border border-line px-2.5 py-1.5 text-xs font-medium text-muted hover:border-iris hover:text-body disabled:opacity-40"
            >
              Replace all
            </button>
          </div>
          <label className="sr-only" htmlFor={`${idPrefix}-transcript-editor`}>
            Edit transcript
          </label>
          <textarea
            id={`${idPrefix}-transcript-editor`}
            value={editValue}
            onChange={(event) => {
              setEditValue(event.target.value);
              setStatus("");
            }}
            rows={10}
            className="max-h-80 w-full resize-y overflow-y-auto whitespace-pre-wrap break-words rounded-lg border-[1.5px] border-line bg-canvas px-3 py-2.5 text-sm leading-[1.7] text-body outline-none focus:border-iris focus:shadow-[0_0_0_3px_rgba(99,102,241,0.15)]"
          />
        </div>
      ) : view === "timestamped" && displaySegments.length > 0 ? (
        <ol className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
          {displaySegments.map((segment, index) => (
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
                {reviewCopy && blockedLine===index && <span role="alert" className="block text-xs text-irislight">Clipboard blocked. Select this line manually or save TXT.</span>}
              </span>
              <button
                type="button"
                onClick={() => copySegment(index, segment.text)}
                className={reviewCopy ? "min-h-11 min-w-11 shrink-0 self-start text-xs text-irislight" : "shrink-0 self-start text-[10px] text-faint opacity-0 transition-opacity hover:text-muted group-hover:opacity-100"}
                aria-label={`Copy segment at ${formatTimestamp(segment.start)}`}
              >
                {copiedIndex === index ? "Copied" : "Copy"}
              </button>
            </li>
          ))}
        </ol>
      ) : (
        <p className="max-h-72 overflow-y-auto whitespace-pre-wrap break-words text-sm leading-[1.7] text-body">
          {currentText}
        </p>
      )}

      {hasSegments ? (
        <p className="mt-3 text-[11px] leading-5 text-faint">
          {"Need DOCX or PDF? Download the .srt or .vtt above, then convert it with the "}
          <Link
            href="/tools/srt-to-word"
            className="text-irislight underline decoration-dotted underline-offset-2 hover:text-body"
          >
            SRT to Word
          </Link>
          {" or "}
          <Link
            href="/tools/srt-to-pdf"
            className="text-irislight underline decoration-dotted underline-offset-2 hover:text-body"
          >
            SRT to PDF
          </Link>
          {" tool — both run entirely in your browser."}
        </p>
      ) : null}
    </div>
  );
}
