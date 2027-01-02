"use client";

import { useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { compareLines, initialLines, propose, reviewExport, reviewSource, type ReviewLine } from "@/lib/script-review";
import type { Segment } from "@/server/srt";

type Props = { url: string; text: string; cues?: Segment[]; batch?: boolean };
const button = "min-h-11 rounded-lg border border-line px-3 text-sm text-irislight disabled:opacity-50";
const field = "w-full min-w-0 rounded-lg border border-line bg-canvas p-2 text-base text-ink";

export function ScriptReview(props: Props) {
  const [opened, open] = useState(false);
  return (
    <details className="my-3 min-w-0 rounded-xl border border-line p-3 text-left text-sm text-body"
      onToggle={event => { if (event.currentTarget.open) open(true); }}>
      <summary className="cursor-pointer py-2 font-semibold text-irislight">Review script &amp; export lines</summary>
      {opened && <ReviewEditor {...props} />}
    </details>
  );
}

function ReviewEditor({ url, text, cues, batch }: Props) {
  const [rows, setRows] = useState(() => initialLines(text, cues));
  const [draft, setDraft] = useState("");
  const [notice, setNotice] = useState("");
  const [onlyChanges, showChanges] = useState(false);
  const source = reviewSource(url);
  const pending = rows.filter(r => r.choice === "pending").length;
  const changed = rows.filter(r => r.choice !== "unchanged").length;
  const patch = (i: number, update: Partial<ReviewLine>) => {
    setRows(old => old.map((r, j) => i === j ? { ...r, ...update } : r));
    setNotice("");
  };
  function compare() {
    const next = compareLines(rows, draft);
    if (!next) {
      setNotice("Use exactly " + rows.length + " nonempty lines in the original order. Your review is unchanged.");
      return;
    }
    setRows(next);
    setNotice("Compared by line number. Check that each line still refers to the same moment.");
  }
  function save(format: "txt" | "csv") {
    const content = reviewExport(source, rows, format);
    if (!content) return;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([content], { type: (format === "csv" ? "text/csv" : "text/plain")+";charset=utf-8" }));
    link.download = "script-review." + format;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    trackEvent("result_download", { surface: batch ? "batch_workspace" : "instagram_transcript",
      workflow_mode: batch ? "batch" : "single", result_type: "script_review", format, item_count: rows.length });
    setNotice("Download requested. Check the file before leaving this result.");
  }
  return (
    <div className="mt-2 space-y-3">
      <p>Original means the text when you opened this review. Labels follow line order. Edit them after listening. This separate review stays in this tab.
        Download it before editing the main transcript, switching sources or closing the result.</p>
      {source ? <a href={source} target="_blank" rel="noreferrer" className="block break-all text-irislight underline">{source}</a>
        : <p>Source URL omitted. Keep your own reference.</p>}
      {rows[0]?.start === undefined && <p>Timing unavailable. The review uses text lines only.</p>}
      <details>
        <summary className="cursor-pointer py-2 font-semibold text-irislight">Compare another draft</summary>
        <p>Paste one line per row in the same order. Comparing replaces the proposals, keeping your labels and notes.</p>
        <textarea className={field} aria-label="Second draft" value={draft} rows={4}
          onChange={e => setDraft(e.target.value)} />
        <button type="button" className={button} onClick={compare}>Compare lines</button>
      </details>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p aria-live="polite">{rows.length} lines · {changed} changed · {pending} to decide</p>
        <label className="py-2"><input type="checkbox" checked={onlyChanges}
          onChange={e => showChanges(e.target.checked)} /> Changes only</label>
      </div>
      <ol className="max-h-[28rem] space-y-3 overflow-y-auto">
        {onlyChanges && !changed && <li>No differences. Turn off Changes only to see the full script.</li>}
        {rows.map((r, i) => onlyChanges && r.choice === "unchanged" ? null : (
          <li key={i} className="min-w-0 space-y-2 rounded-lg border border-line bg-overlay p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>#{i+1} {r.start !== undefined && " · " + r.start + "–" + r.end + "s"}</span>
              <select className="min-h-11 rounded-lg border border-line bg-canvas px-2" aria-label={"Section "+(i+1)}
                value={r.label} onChange={e => patch(i, { label: e.target.value })}>
                {["Opening","Body","Closing","Quote","Context"].map(label => <option key={label}>{label}</option>)}
              </select>
            </div>
            <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">Original · {r.text}</p>
            <label className="block">Proposed line {i+1}
              <textarea className={field} rows={2} value={r.draft} onChange={e => patch(i, propose(r, e.target.value))} />
            </label>
            {r.choice !== "unchanged" && (
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" className={button} disabled={!r.draft.trim()}
                  onClick={() => patch(i, { choice: "revision" })}>Accept line {i+1}</button>
                <button type="button" className={button} onClick={() => patch(i, r.draft.trim()
                  ? { choice: "original" } : propose(r, r.text))}>Keep original {i+1}</button>
                <span>{r.choice === "pending" ? "Review needed" : r.choice === "revision" ? "Revision accepted" : "Original kept"}</span>
              </div>
            )}
            <label className="block">Reviewer note {i+1}
              <input className={field} value={r.note} onChange={e => patch(i, { note: e.target.value })} />
            </label>
          </li>
        ))}
      </ol>
      <p>{pending ? "Decide every changed line to export." : "TXT keeps the transcript and approved edits. CSV includes rejected proposals and your notes too."}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={!!pending || !rows.length} className={button} onClick={() => save("txt")}>Download script TXT</button>
        <button type="button" disabled={!!pending || !rows.length} className={button} onClick={() => save("csv")}>Download line CSV</button>
      </div>
      <p role="status">{notice}</p>
    </div>
  );
}
