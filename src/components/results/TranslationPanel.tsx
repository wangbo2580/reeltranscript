"use client";

import { useRef, useState } from "react";
import { formatTimestamp } from "@/lib/time";
import { trackEvent, type EventProps } from "@/lib/analytics";
import {
  translatedPlainText,
  translatedSubtitle,
  type TranslatedSegment,
} from "@/lib/translation";

type Props = {
  initialSegments: TranslatedSegment[];
  allowPairCopy?: boolean;
  referenceTimes?: Array<{start:number;end:number}>;
  targetLanguage: string;
  analyticsProps: EventProps;
  onSave?: (segments: TranslatedSegment[]) => Promise<void>;
  onSignInSave?: (segments: TranslatedSegment[]) => void;
  signInHref?: string;
  initiallySaved?: boolean;
};

function downloadText(text: string, filename: string, type: string) {
  const href = URL.createObjectURL(new Blob([text], { type }));
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(href);
}

export function TranslationPanel({
  initialSegments, referenceTimes, allowPairCopy, targetLanguage, analyticsProps, onSave, onSignInSave, signInHref, initiallySaved = false,
}: Props) {
  const [segments, setSegments] = useState(initialSegments);
  const [pairMessage, setPairMessage] = useState("");
  const [copied, setCopied] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [dirty, setDirty] = useState(false);
  const [saveError, setSaveError] = useState("");
  const dirtySegments = useRef(new Set<number>());
  const dirtySourceSegments = useRef(new Set<number>());
  const wrongTiming = referenceTimes && (!referenceTimes.length || referenceTimes.length !== segments.length ||
    referenceTimes.some(({start,end},i)=> !Number.isFinite(start) || !Number.isFinite(end) ||
      start < 0 || Math.round(end*1000) <= Math.round(start*1000) ||
      (i>0 && Math.round(start*1000) < Math.round(referenceTimes[i-1].end*1000)) ||
      Math.round(start*1000) !== Math.round(segments[i].start*1000) ||
      Math.round(end*1000) !== Math.round(segments[i].end*1000)));
  const incomplete = referenceTimes ? segments.findIndex(s=>[s.sourceText,s.translatedText].some(
    value=>!value.trim() || /\n\s*\n|-->/.test(value.trim()))) : -1;
  const blocked = !!wrongTiming || incomplete >= 0;
  const isSaved = saveStatus === "saved" || (initiallySaved && !dirty);

  function updateSourceSegment(index: number, sourceText: string) {
    setSegments((current) => current.map((segment, segmentIndex) =>
      segmentIndex === index ? { ...segment, sourceText, text: sourceText } : segment,
    ));
    if (allowPairCopy) setPairMessage("");
    dirtySourceSegments.current.add(index);
    setDirty(true);
    setSaveStatus("idle");
    setSaveError("");
  }

  function recordSourceCorrection(index: number) {
    if (!dirtySourceSegments.current.delete(index)) return;
    trackEvent("source_transcript_corrected", {
      ...analyticsProps,
      target_language: targetLanguage,
      outcome: "edited",
    });
  }

  function updateSegment(index: number, translatedText: string) {
    setSegments((current) =>
      current.map((segment, segmentIndex) =>
        segmentIndex === index ? { ...segment, translatedText } : segment,
      ),
    );
    if (allowPairCopy) { setPairMessage(""); setCopied(false); }
    dirtySegments.current.add(index);
    setDirty(true);
    setSaveStatus("idle");
    setSaveError("");
  }

  async function saveDraft() {
    if (!onSave || saveStatus === "saving") return;
    setSaveStatus("saving");
    setSaveError("");
    try {
      await onSave(segments);
      setSaveStatus("saved");
      setDirty(false);
      trackEvent("library_translation_save", {
        ...analyticsProps,
        target_language: targetLanguage,
        outcome: "succeeded",
      });
    } catch (cause) {
      setSaveStatus("idle");
      setSaveError(cause instanceof Error ? cause.message : "Could not save your bilingual draft.");
      trackEvent("library_translation_save", {
        ...analyticsProps,
        target_language: targetLanguage,
        outcome: "failed",
        failure_reason: "save_failed",
      });
    }
  }

  function recordCorrection(index: number) {
    if (!dirtySegments.current.delete(index)) return;
    trackEvent("translation_corrected", {
      ...analyticsProps,
      target_language: targetLanguage,
      outcome: "edited",
    });
  }

  async function copyPair(segment: TranslatedSegment, index: number) {
    try {
      await navigator.clipboard.writeText(segment.sourceText.trim() + "\n" + segment.translatedText.trim());
    } catch {
      setPairMessage("Select the two lines and copy manually. Clipboard access is unavailable.");
      return;
    }
    setPairMessage("Copied pair " + (index + 1));
    trackEvent("result_copy", {
      ...analyticsProps, target_language: targetLanguage, result_type: "bilingual_pair", outcome: "succeeded",
    });
  }

  async function copyTranslation() {
    const text = translatedPlainText(segments);
    if (allowPairCopy) {
      try {
        await navigator.clipboard.writeText(text);
        setPairMessage("");
      } catch {
        setCopied(false);
        setPairMessage("Clipboard unavailable. Select the translation in each text field and copy manually.");
        return;
      }
    } else {
      await navigator.clipboard.writeText(text);
    }
    setCopied(true);
    trackEvent("result_copy", {
      ...analyticsProps,
      result_type: "translated_transcript",
      target_language: targetLanguage,
      outcome: "succeeded",
    });
    window.setTimeout(() => setCopied(false), 1500);
  }

  function exportSubtitle(format: "srt" | "vtt", bilingual: boolean) {
    const text = translatedSubtitle(segments, format, bilingual);
    const platform = analyticsProps.platform === "instagram" ? "instagram" : "tiktok";
    const stem = platform + (bilingual ? "-bilingual-subtitles" : "-translated-subtitles");
    downloadText(
      text,
      `${stem}.${format}`,
      format === "srt" ? "application/x-subrip;charset=utf-8" : "text/vtt;charset=utf-8",
    );
    trackEvent("result_download", {
      ...analyticsProps,
      format: bilingual ? `bilingual_${format}` : `translated_${format}`,
      result_type: "translated_subtitle",
      target_language: targetLanguage,
      outcome: "succeeded",
    });
  }

  return (
    <section className="rounded-xl border border-iris/30 bg-canvas/40 p-4" aria-label="Bilingual subtitles">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-ink">Bilingual segments · {targetLanguage}</h2>
          <p className="mt-1 text-xs text-muted">Correct the source and translation before downloading or publishing.</p>
          {referenceTimes && <p className="mt-2 text-xs text-irislight">
            {dirty ? "Current edits" : "Current draft"} · {targetLanguage} only in Translated SRT · original first in bilingual files
          </p>}
          {blocked && <p role="alert" className="mt-2 text-sm text-red-400">
            {wrongTiming ? "Check source timing before export. Copy the text for review." :
              "Check both lines in segment " + (incomplete + 1) + ". Fill both fields and remove blank paragraphs or timing arrows."}
          </p>}
        </div>
        <div className="flex flex-wrap gap-2">
          {onSave ? (
            <button
              type="button"
              disabled={saveStatus === "saving" || isSaved}
              onClick={() => void saveDraft()}
              className="rounded-lg bg-iris px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
            >
              {saveStatus === "saving" ? "Saving…" : isSaved ? "Saved to Library ✓" : "Save bilingual draft"}
            </button>
          ) : signInHref && onSignInSave ? (
            <a
              href={signInHref}
              onClick={() => onSignInSave(segments)}
              className="rounded-lg bg-iris px-3 py-1.5 text-xs font-semibold text-white"
            >
              Sign in & save bilingual draft
            </a>
          ) : null}
          <button
            type="button"
            onClick={() => void copyTranslation()}
            className="rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-muted hover:border-iris hover:text-body"
          >
            {copied ? "Copied ✓" : "Copy translation"}
          </button>
          <button
            type="button"
            disabled={blocked}
            onClick={() => exportSubtitle("srt", false)}
            className="rounded-lg border border-iris/50 px-3 py-1.5 text-xs font-medium text-irislight hover:bg-iris/[0.08]"
          >
            Translated .srt
          </button>
          <button
            type="button"
            disabled={blocked}
            onClick={() => exportSubtitle("srt", true)}
            className="rounded-lg border border-iris/50 px-3 py-1.5 text-xs font-medium text-irislight hover:bg-iris/[0.08]"
          >
            Bilingual .srt
          </button>
          <button
            type="button"
            disabled={blocked}
            onClick={() => exportSubtitle("vtt", true)}
            className="rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-muted hover:border-iris hover:text-body"
          >
            Bilingual .vtt
          </button>
        </div>
      </div>
      {saveError ? <p className="mb-3 text-xs text-red-400" role="alert">{saveError}</p> : null}
      {pairMessage && <p role="status" className="text-sm text-irislight">{pairMessage}</p>}
      <ol className="max-h-[34rem] space-y-3 overflow-y-auto pr-1">
        {segments.map((segment, index) => (
          <li key={`${segment.start}-${index}`} className="rounded-lg border border-linesub bg-surface/70 p-3">
            <div className="mb-2 font-mono text-[11px] text-irislight">
              {formatTimestamp(segment.start)}
            </div>
            <label className="sr-only" htmlFor={`source-segment-${index}`}>
              Correct source segment at {formatTimestamp(segment.start)}
            </label>
            <textarea
              id={`source-segment-${index}`}
              value={segment.sourceText}
              onChange={(event) => updateSourceSegment(index, event.target.value)}
              onBlur={() => recordSourceCorrection(index)}
              disabled={saveStatus === "saving"}
              rows={Math.max(2, Math.ceil(segment.sourceText.length / 70))}
              className="mb-2 w-full resize-y rounded-md border border-line bg-canvas/60 px-3 py-2 text-sm leading-6 text-muted outline-none focus:border-iris"
            />
            <label className="sr-only" htmlFor={`translation-segment-${index}`}>
              Edit translated segment at {formatTimestamp(segment.start)}
            </label>
            <textarea
              id={`translation-segment-${index}`}
              value={segment.translatedText}
              onChange={(event) => updateSegment(index, event.target.value)}
              onBlur={() => recordCorrection(index)}
              disabled={saveStatus === "saving"}
              rows={Math.max(2, Math.ceil(segment.translatedText.length / 70))}
              className="w-full resize-y rounded-md border border-line bg-canvas/80 px-3 py-2 text-sm leading-6 text-body outline-none focus:border-iris"
            />
            {(allowPairCopy || analyticsProps.platform === "instagram") && (
              <button type="button" className="min-h-11 text-sm text-irislight disabled:opacity-50"
                disabled={!segment.sourceText.trim() || !segment.translatedText.trim()}
                onClick={() => void copyPair(segment, index)}>Copy bilingual pair {index + 1}</button>
            )}
          </li>
        ))}
      </ol>
      <p className="mt-3 text-[11px] leading-5 text-muted">
        Editing the source does not automatically retranslate it. Check the matching translation too;
        bilingual exports use your edited text. Cloud saving is explicit; the source transcript and
        each language draft are separate saved records within the same Library item. Download an
        export if you want a local copy. AI can miss slang,
        names, claims, and local context.
      </p>
    </section>
  );
}
