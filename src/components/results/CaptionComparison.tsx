"use client";

import { useState } from "react";
import { pairLines } from "@/lib/paired-lines";
import { trackEvent } from "@/lib/analytics";
import { TRANSLATION_LANGUAGES } from "@/lib/translation";

const button = "min-h-11 rounded-lg border border-iris/40 px-3 text-sm font-semibold text-irislight hover:bg-iris/10 disabled:opacity-50";

export function CaptionComparison({ bilingual, speech }: { bilingual: boolean; speech?: string }) {
  const [left, setLeft] = useState("");
  const [right, setRight] = useState("");
  const [message, setMessage] = useState("");
  const [imported, setImported] = useState(false);
  const labels = bilingual ? ["Original speech", "Your translation"] : ["Post description", "Spoken words"];
  const pairs = bilingual && (left || right) ? pairLines(left, right) : [];
  const incomplete = pairs.findIndex(row => !row.source || !row.translation);

  async function copy(value: string, kind: string) {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      setMessage("Clipboard unavailable. Select the text in the fields and copy manually.");
      return;
    }
    setMessage("Copied to clipboard.");
    trackEvent(kind === "transcript" ? "result_copy" : "comparison_copy", {
      surface: bilingual ? "instagram-reel-translator" : "tiktok-caption-extractor",
      platform: bilingual ? "instagram" : "tiktok", result_type: kind, outcome: "succeeded",
    });
  }

  function loadSpeech() {
    if (!speech) return;
    if ((bilingual ? left : right) && !window.confirm("Replace the speech field with this transcript?")) return;
    if (bilingual) setLeft(speech);
    else setRight(speech);
    setImported(true);
    setMessage("Transcript loaded. Check each line against the clip before copying.");
  }

  return (
    <section className="mt-4 rounded-2xl border border-linesub bg-surface p-4 text-left" aria-label="Compare text">
      <h2 className="font-semibold text-ink">{bilingual ? "Check an existing translation" : "Compare caption and speech"}</h2>
      <p className="my-2 text-sm leading-6 text-muted">
        {bilingual ? "Paste one sentence per line in both fields. Matching line numbers form a pair. " : "Paste either text or load the speech after transcription. "}
        These fields stay in this tab and use no quota.
      </p>
      {bilingual && <details className="mb-3 text-sm text-muted">
        <summary className="min-h-11 cursor-pointer py-2 text-irislight">Supported automatic translations</summary>
        {TRANSLATION_LANGUAGES.join(", ")}. Other targets are unavailable. You can still compare pasted text.
      </details>}
      {speech && <button type="button" className={button + " mb-3"} onClick={loadSpeech}>Load current transcript</button>}
      <div className="grid gap-3 sm:grid-cols-2">
        {labels.map((label, i) => {
          const value = i ? right : left;
          return <div key={label} className="min-w-0">
            <label className="text-sm font-medium text-body">{label}
              <textarea dir="auto" rows={4} className="my-2 block w-full rounded-lg border border-line bg-canvas p-3 text-base text-ink focus:border-iris"
                value={value} onChange={event => {
                  (i ? setRight : setLeft)(event.target.value);
                  if (!bilingual && i) setImported(false);
                  setMessage("");
                }} />
            </label>
            <button type="button" className={button} disabled={!value.trim()}
              onClick={() => void copy(value, !bilingual && i && imported ? "transcript" : "pasted_text")}>
              Copy {label.toLowerCase()}
            </button>
          </div>;
        })}
      </div>
      {pairs.length > 0 && <div className="mt-3">
        {incomplete >= 0 && <p className="text-sm text-amber-300">Check line {incomplete + 1}. Both sides need text.</p>}
        <ol className="max-h-64 overflow-y-auto">
          {pairs.map((row, i) => <li key={i} className="border-b border-linesub py-2 text-sm [overflow-wrap:anywhere]">
            <p dir="auto">{row.source}</p><p dir="auto" className="text-muted">{row.translation}</p>
            <button type="button" className={button} disabled={!row.source || !row.translation}
              onClick={() => void copy(row.source + "\n" + row.translation, "manual_pair")}>Copy pair {i + 1}</button>
          </li>)}
        </ol>
      </div>}
      <p role="status" className="mt-2 text-sm text-muted">{message}</p>
    </section>
  );
}
