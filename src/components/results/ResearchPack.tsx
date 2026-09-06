"use client";

import { useState } from "react";
import { buildResearchPack, RESEARCH_TASKS, type ResearchSource, type ResearchTask } from "@/lib/research-pack";
import { trackEvent } from "@/lib/analytics";

export function ResearchPack({ sources, surface, demo = false }: {
  sources: ResearchSource[]; surface: "single" | "batch" | "demo"; demo?: boolean;
}) {
  const [task, setTask] = useState<ResearchTask>("compare");
  const [parts, setParts] = useState<string[]>([]);
  const [part, setPart] = useState(0);
  const [message, setMessage] = useState("");
  function prepare() {
    setParts(buildResearchPack(sources, task, demo)); setPart(0); setMessage("");
    trackEvent("research_pack_prepared", { surface, task, is_demo: demo });
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(parts[part]);
      setMessage(`Copied part ${part + 1} of ${parts.length}. Paste it into your own AI chat.`);
      trackEvent("research_pack_copied", { surface, task, is_demo: demo, part: part + 1, part_count: parts.length });
    } catch {
      setMessage("Clipboard unavailable. Select the preview below and copy it manually.");
    }
  }
  return (
    <details className="mt-5 rounded-lg border border-iris/30 bg-canvas/40 p-4">
      <summary className="cursor-pointer text-sm font-semibold text-irislight">Use this evidence in your AI chat</summary>
      <p className="mt-3 text-xs leading-5 text-muted">Prepare a source-linked pack for ChatGPT, Claude, or another assistant. Built on this device, with no extra AI call or credit charge. Nothing is sent to an AI service automatically. Review the preview before sharing; your chosen service has its own privacy policy.</p>
      <label className="mt-3 block text-xs text-muted">
        What do you want to do?
        <select value={task} onChange={event => { setTask(event.target.value as ResearchTask); setParts([]); setMessage(""); }} className="mt-1 block min-h-11 w-full rounded-lg border border-line bg-canvas px-3 text-sm text-ink">
          <option value="compare">Compare hooks and evidence</option>
          <option value="brief">Build a source-backed brief</option>
          <option value="repurpose">Plan original content</option>
        </select>
      </label>
      <p className="mt-2 text-xs leading-5 text-muted">{RESEARCH_TASKS[task]}</p>
      <button type="button" onClick={prepare} className="mt-3 min-h-11 rounded-lg border border-iris/50 px-3 text-xs font-semibold text-irislight">Prepare / refresh preview</button>
      {parts.length > 0 ? <>
        <p className="mt-3 text-xs leading-5 text-muted">Snapshot of the results when prepared. After editing evidence, refresh this preview. {parts.length > 1 ? `Long pack: paste all ${parts.length} parts in order. Character limits are not token guarantees; your AI may require a smaller source selection.` : "Check your AI service’s input limits."}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" disabled={part === 0} onClick={() => { setPart(part - 1); setMessage(""); }} className="min-h-11 rounded border border-line px-3 text-xs text-muted disabled:opacity-40">Previous</button>
          <span className="text-xs text-muted">Part {part + 1} / {parts.length}</span>
          <button type="button" disabled={part === parts.length - 1} onClick={() => { setPart(part + 1); setMessage(""); }} className="min-h-11 rounded border border-line px-3 text-xs text-muted disabled:opacity-40">Next</button>
          <button type="button" onClick={() => void copy()} className="min-h-11 rounded-lg bg-iris px-3 text-xs font-semibold text-white">Copy this part</button>
        </div>
        <textarea aria-label="Research pack preview" readOnly value={parts[part]} rows={10} onFocus={event => event.currentTarget.select()} className="mt-3 w-full rounded-lg border border-line bg-canvas p-3 font-mono text-xs text-body" />
      </> : null}
      <p role="status" aria-live="polite" className="mt-2 text-xs text-muted">{message}</p>
    </details>
  );
}
