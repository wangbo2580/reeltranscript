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
  targetLanguage: string;
  analyticsProps: EventProps;
};

function downloadText(text: string, filename: string, type: string) {
  const href = URL.createObjectURL(new Blob([text], { type }));
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(href);
}

export function TranslationPanel({ initialSegments, targetLanguage, analyticsProps }: Props) {
  const [segments, setSegments] = useState(initialSegments);
  const [copied, setCopied] = useState(false);
  const dirtySegments = useRef(new Set<number>());
  const dirtySourceSegments = useRef(new Set<number>());

  function updateSourceSegment(index: number, sourceText: string) {
    setSegments((current) => current.map((segment, segmentIndex) =>
      segmentIndex === index ? { ...segment, sourceText, text: sourceText } : segment,
    ));
    dirtySourceSegments.current.add(index);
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
    dirtySegments.current.add(index);
  }

  function recordCorrection(index: number) {
    if (!dirtySegments.current.delete(index)) return;
    trackEvent("translation_corrected", {
      ...analyticsProps,
      target_language: targetLanguage,
      outcome: "edited",
    });
  }

  async function copyTranslation() {
    await navigator.clipboard.writeText(translatedPlainText(segments));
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
    const stem = bilingual ? "tiktok-bilingual-subtitles" : "tiktok-translated-subtitles";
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
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void copyTranslation()}
            className="rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-muted hover:border-iris hover:text-body"
          >
            {copied ? "Copied ✓" : "Copy translation"}
          </button>
          <button
            type="button"
            onClick={() => exportSubtitle("srt", false)}
            className="rounded-lg border border-iris/50 px-3 py-1.5 text-xs font-medium text-irislight hover:bg-iris/[0.08]"
          >
            Translated .srt
          </button>
          <button
            type="button"
            onClick={() => exportSubtitle("srt", true)}
            className="rounded-lg border border-iris/50 px-3 py-1.5 text-xs font-medium text-irislight hover:bg-iris/[0.08]"
          >
            Bilingual .srt
          </button>
          <button
            type="button"
            onClick={() => exportSubtitle("vtt", true)}
            className="rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-muted hover:border-iris hover:text-body"
          >
            Bilingual .vtt
          </button>
        </div>
      </div>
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
              rows={Math.max(2, Math.ceil(segment.translatedText.length / 70))}
              className="w-full resize-y rounded-md border border-line bg-canvas/80 px-3 py-2 text-sm leading-6 text-body outline-none focus:border-iris"
            />
          </li>
        ))}
      </ol>
      <p className="mt-3 text-[11px] leading-5 text-muted">
        Editing the source does not automatically retranslate it. Check the matching translation too;
        bilingual exports use your edited text. Download an export to keep these edits; Library
        currently saves the original transcript, not this edited bilingual draft. AI can miss slang,
        names, claims, and local context.
      </p>
    </section>
  );
}
