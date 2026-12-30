"use client";

import { useState } from "react";

function seconds(input: string) {
  if (!/^(?:\d+:[0-5]\d|\d+)(?:\.\d{1,3})?$/.test(input.trim())) return NaN;
  return input.trim().split(":").reduce((sum, part) => sum * 60 + Number(part), 0);
}

function save(text: string, name: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const field = "block mt-1 min-h-11 w-full rounded-lg border border-line bg-canvas p-2 text-ink";
const button = "rounded-lg border border-iris/50 min-h-11 px-3 text-irislight disabled:opacity-50";

export function TimingCheck({ original = "" }: { original?: string }) {
  const [text, setText] = useState(original);
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [checked, setChecked] = useState(false);

  function check() {
    if (!text.trim()) return "No text to keep yet. Check for audible speech and retrieve the transcript first.";
    const a = first.trim(), b = last.trim();
    if (!a || !b || !text.includes(a) || !text.includes(b)) return "Copy two exact phrases from the text, including capitalization.";
    if (text.indexOf(a) !== text.lastIndexOf(a) || text.indexOf(b) !== text.lastIndexOf(b))
      return "A phrase repeats. Include more surrounding words to identify one occurrence.";
    if (text.indexOf(a) + a.length > text.indexOf(b)) return "Choose separate phrases in reading order.";
    const from = seconds(start), to = seconds(end);
    if (!Number.isFinite(from) || !Number.isFinite(to) || from >= to)
      return "Enter two increasing times in seconds or m:ss, for example 0:04 and 0:18.";
    return "";
  }

  const issue = checked ? check() : "";
  const note = ["Manual listening notes", start.trim() + " — " + first.trim(), end.trim() + " — " + last.trim()].join("\n");
  return (
    <details className="my-5 rounded-xl border border-line bg-surface p-4 text-left text-sm text-body">
      <summary className="cursor-pointer py-3 font-semibold text-ink">Missing timestamps? Keep the text and check two phrases</summary>
      <p className="mb-3">Save the wording first. Play the same recording and enter the start of an early phrase and a later one. This local check compares order only. It cannot hear the recording or generate subtitle cues.</p>
      <div onChange={() => setChecked(false)}>
        <label className="block">Transcript for review
          <textarea className={field} value={text} rows={4} onChange={e => setText(e.target.value)} />
        </label>
        <div className="my-3 grid gap-3 sm:grid-cols-[1fr_9rem]">
          <label>Early phrase<input className={field} value={first} onChange={e => setFirst(e.target.value)} /></label>
          <label>First time (m:ss)<input className={field} value={start} onChange={e => setStart(e.target.value)} /></label>
          <label>Later phrase<input className={field} value={last} onChange={e => setLast(e.target.value)} /></label>
          <label>Later time (m:ss)<input className={field} value={end} onChange={e => setEnd(e.target.value)} /></label>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={button} disabled={!text.trim()} onClick={() => save(text, "review.txt")}>Save text only</button>
        <button type="button" className={button} onClick={() => setChecked(true)}>Check phrase order</button>
      </div>
      {checked && <p role="status" className="my-3">{issue || "Both phrases are unique and in time order. Listen at each point to confirm the match."}</p>}
      {checked && !issue && <button type="button" className={button} onClick={() => save(note, "listening-notes.txt")}>Save listening notes</button>}
    </details>
  );
}
