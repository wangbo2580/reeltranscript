"use client";

import { useRef, useState } from "react";
import { ToolBridge } from "@/components/tools/ToolBridge";
import { trackEvent } from "@/lib/analytics";
import { cuesToSrt, cuesToVtt, parseSubtitles, shiftCues, type Cue } from "@/lib/subtitles";

type Props = {
  bridge: { line: string; ctaLabel: string; ctaHref: string };
};

const MAX_FILE_BYTES = 5 * 1024 * 1024;

export function SubtitleShiftTool({ bridge }: Props) {
  const [input, setInput] = useState("");
  const [cues, setCues] = useState<Cue[]>([]);
  const [offsetSeconds, setOffsetSeconds] = useState(0);
  const [format, setFormat] = useState<"srt" | "vtt">("srt");
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  function load(value: string, filename = "") {
    const parsed = parseSubtitles(value);
    if (parsed.length === 0) {
      setCues([]);
      setOutput("");
      setError("No valid timed subtitle cues were found.");
      return;
    }
    const nextFormat = filename.toLowerCase().endsWith(".vtt") || /^\s*WEBVTT/i.test(value) ? "vtt" : "srt";
    setInput(value);
    setCues(parsed);
    setFormat(nextFormat);
    setOffsetSeconds(0);
    setOutput(nextFormat === "vtt" ? cuesToVtt(parsed) : cuesToSrt(parsed));
    setError("");
  }

  async function onFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      setOutput("");
      setError(`${file.name} is larger than the 5 MB local-processing limit.`);
      return;
    }
    load(await file.text(), file.name);
  }

  function changeOffset(nextOffset: number) {
    setOffsetSeconds(nextOffset);
    setOutput("");
    setError("");
  }

  function shift() {
    const parsed = cues.length > 0 ? cues : parseSubtitles(input);
    if (parsed.length === 0) {
      setError("Add a valid SRT or VTT file before shifting the timing.");
      return;
    }
    const nextFormat = /^\s*WEBVTT/i.test(input) ? "vtt" : format;
    const shifted = shiftCues(parsed, Math.round(offsetSeconds * 1000));
    setCues(parsed);
    setFormat(nextFormat);
    setOutput(nextFormat === "vtt" ? cuesToVtt(shifted) : cuesToSrt(shifted));
    setError("");
    trackEvent("tool_result_view", {
      location: "tool",
      tool: "srt-time-shifter",
      offset_ms: Math.round(offsetSeconds * 1000),
      format: nextFormat,
      outcome: "succeeded",
    });
  }

  function download() {
    if (!output) return;
    const mime = format === "vtt" ? "text/vtt;charset=utf-8" : "text/plain;charset=utf-8";
    const href = URL.createObjectURL(new Blob([output], { type: mime }));
    const anchor = document.createElement("a");
    anchor.href = href;
    anchor.download = `shifted-subtitles.${format}`;
    anchor.click();
    URL.revokeObjectURL(href);
    trackEvent("result_download", {
      platform: "upload",
      surface: "srt-time-shifter",
      workflow_mode: "single",
      format,
      outcome: "succeeded",
    });
  }

  return (
    <div className="relative z-10 w-full text-left">
      <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex min-h-11 items-center justify-center rounded-lg border border-irislight/35 bg-iris px-5 text-[15px] font-semibold text-white hover:bg-irisdeep">
            Choose SRT or VTT
          </button>
          <span className="text-[13px] text-muted">or paste subtitle text below</span>
          <input ref={fileRef} type="file" accept=".srt,.vtt,text/plain,text/vtt,application/x-subrip" onChange={onFile} className="hidden" />
        </div>
        <textarea value={input} onChange={(event) => { const value = event.target.value; setInput(value); setCues([]); setFormat(/^\s*WEBVTT/i.test(value) ? "vtt" : "srt"); setOutput(""); setError(""); }} placeholder={"1\n00:00:01,000 --> 00:00:04,000\nPaste subtitles here…"} rows={6} className="mt-3 w-full resize-y rounded-lg border-[1.5px] border-line bg-canvas px-3 py-2.5 font-mono text-[13px] leading-[1.6] text-body outline-none focus:border-iris" />
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <label className="text-sm text-body">
            Shift by seconds
            <input type="number" step="0.1" value={offsetSeconds} onChange={(event) => changeOffset(Number(event.target.value) || 0)} className="mt-2 block min-h-10 w-40 rounded-lg border border-line bg-canvas px-3 text-body outline-none focus:border-iris" />
          </label>
          <div className="flex gap-2">
            {([-1, -0.5, 0.5, 1] as const).map((amount) => (
              <button key={amount} type="button" onClick={() => changeOffset(Number((offsetSeconds + amount).toFixed(3)))} className="min-h-10 rounded-lg border border-line px-3 text-sm text-muted hover:border-iris hover:text-body">
                {amount > 0 ? "+" : ""}{amount}s
              </button>
            ))}
          </div>
          <button type="button" onClick={shift} className="min-h-10 rounded-lg border border-irislight/35 bg-iris px-5 text-sm font-semibold text-white hover:bg-irisdeep">Shift All Cues</button>
        </div>
        <p className="mt-3 text-xs leading-5 text-muted">Negative values move subtitles earlier. If the requested shift would create a negative timecode, the track stops at 00:00:00 while preserving cue duration.</p>
      </div>

      {error ? <p className="mt-3 text-sm text-red-400" role="alert">{error}</p> : null}
      {output ? (
        <div className="mt-4 rounded-xl border border-line bg-surface p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <span className="text-xs font-semibold uppercase tracking-[0.07em] text-irislight">{format.toUpperCase()} · {cues.length} cues</span>
            <button type="button" onClick={download} className="rounded-lg border border-iris/50 px-3 py-1.5 text-xs font-medium text-irislight hover:bg-iris/[0.08]">Download .{format}</button>
          </div>
          <textarea value={output} onChange={(event) => setOutput(event.target.value)} rows={11} className="max-h-80 w-full resize-y rounded-lg border border-linesub bg-canvas px-3 py-2.5 font-mono text-[13px] leading-[1.6] text-body outline-none focus:border-iris" />
          <ToolBridge {...bridge} from="srt-time-shifter" />
        </div>
      ) : null}
    </div>
  );
}
