"use client";

import { useRef, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import {
  parseSubtitles,
  cuesToPlainText,
  cuesToSrt,
  shiftCues,
  type Cue,
} from "@/lib/subtitles";
import { ToolBridge } from "@/components/tools/ToolBridge";

type Mode = "srt-to-txt" | "vtt-to-srt" | "srt-editor";

const CONFIG: Record<
  Mode,
  { accept: string; outName: string; outMime: string; cta: string; downloadLabel: string }
> = {
  "srt-to-txt": {
    accept: ".srt,.vtt,text/plain",
    outName: "subtitles.txt",
    outMime: "text/plain;charset=utf-8",
    cta: "Convert to Text",
    downloadLabel: "Download .txt",
  },
  "vtt-to-srt": {
    accept: ".vtt,.srt,text/vtt,text/plain",
    outName: "subtitles.srt",
    outMime: "text/plain;charset=utf-8",
    cta: "Convert to SRT",
    downloadLabel: "Download .srt",
  },
  "srt-editor": {
    accept: ".srt,.vtt,text/plain",
    outName: "subtitles.srt",
    outMime: "text/plain;charset=utf-8",
    cta: "Load Subtitles",
    downloadLabel: "Download .srt",
  },
};

type Props = {
  mode: Mode;
  bridge: { line: string; ctaLabel: string; ctaHref: string };
};

export function SubtitleConvertTool({ mode, bridge }: Props) {
  const cfg = CONFIG[mode];
  const [input, setInput] = useState("");
  const [cues, setCues] = useState<Cue[] | null>(null);
  const [output, setOutput] = useState("");
  const [shiftSec, setShiftSec] = useState(0);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function render(parsed: Cue[]): string {
    if (mode === "srt-to-txt") return cuesToPlainText(parsed);
    return cuesToSrt(parsed); // vtt-to-srt and srt-editor both output SRT
  }

  function process(text: string) {
    setError("");
    const parsed = parseSubtitles(text);
    if (parsed.length === 0) {
      setCues(null);
      setOutput("");
      setError("No subtitle cues found. Make sure it's a valid .srt or .vtt file.");
      return;
    }
    setCues(parsed);
    setShiftSec(0);
    setOutput(render(parsed));
    trackEvent("tool_result_view", { location: "tool", tool: mode });
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setInput(text);
    process(text);
  }

  function applyShift(nextSec: number) {
    if (!cues) return;
    setShiftSec(nextSec);
    setOutput(cuesToSrt(shiftCues(cues, Math.round(nextSec * 1000))));
  }

  function handleCopy() {
    if (!output) return;
    navigator.clipboard.writeText(output).then(() => {
      setCopied(true);
      trackEvent("result_copy", {
        platform: "upload",
        surface: mode,
        workflow_mode: "single",
        result_type: "converted_subtitle",
        outcome: "succeeded",
      });
      setTimeout(() => setCopied(false), 2000);
    });
  }

  function handleDownload() {
    if (!output) return;
    const blob = new Blob([output], { type: cfg.outMime });
    const href = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = href;
    a.download = cfg.outName;
    a.click();
    URL.revokeObjectURL(href);
    trackEvent("result_download", {
      platform: "upload",
      surface: mode,
      workflow_mode: "single",
      format: mode,
      outcome: "succeeded",
    });
  }

  return (
    <div className="relative z-10 w-full text-left">
      <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-irislight/35 bg-iris px-5 text-[15px] font-semibold text-white transition-colors hover:bg-irisdeep"
          >
            Choose subtitle file
          </button>
          <span className="text-[13px] text-muted">or paste below</span>
          <input
            ref={fileRef}
            type="file"
            accept={cfg.accept}
            onChange={onFile}
            className="hidden"
          />
        </div>

        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onBlur={() => input.trim() && process(input)}
          placeholder={"1\n00:00:01,000 --> 00:00:04,000\nPaste your subtitles here…"}
          rows={5}
          className="mt-3 w-full resize-y rounded-lg border-[1.5px] border-line bg-canvas px-3 py-2.5 font-mono text-[13px] leading-[1.6] text-body outline-none transition focus:border-iris focus:shadow-[0_0_0_3px_rgba(99,102,241,0.15)]"
        />

        <button
          type="button"
          onClick={() => input.trim() && process(input)}
          className="mt-3 inline-flex min-h-10 items-center justify-center rounded-lg border border-line px-5 text-sm font-semibold text-body transition-colors hover:border-iris"
        >
          {cfg.cta}
        </button>
      </div>

      {error && (
        <p className="mt-3 text-sm text-red-400" role="alert">
          {error}
        </p>
      )}

      {cues && (
        <div className="mt-4 rounded-xl border border-line bg-surface p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold uppercase tracking-[0.07em] text-irislight">
              {cues.length} cues · {mode === "srt-to-txt" ? "plain text" : "SRT"}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:border-iris hover:text-body"
              >
                {copied ? "Copied ✓" : "Copy"}
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="rounded-lg border border-iris/50 px-3 py-1.5 text-xs font-medium text-irislight transition-colors hover:bg-iris/[0.08]"
              >
                {cfg.downloadLabel}
              </button>
            </div>
          </div>

          {mode === "srt-editor" && (
            <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-linesub bg-canvas/40 px-3 py-2.5">
              <span className="text-[13px] font-medium text-body">Shift timing</span>
              <button
                type="button"
                onClick={() => applyShift(Number((shiftSec - 0.5).toFixed(1)))}
                className="h-7 w-7 rounded-md border border-line text-sm text-muted hover:border-iris hover:text-body"
                aria-label="Shift back 0.5s"
              >
                −
              </button>
              <span className="min-w-16 text-center font-mono text-[13px] text-body">
                {shiftSec > 0 ? "+" : ""}
                {shiftSec.toFixed(1)}s
              </span>
              <button
                type="button"
                onClick={() => applyShift(Number((shiftSec + 0.5).toFixed(1)))}
                className="h-7 w-7 rounded-md border border-line text-sm text-muted hover:border-iris hover:text-body"
                aria-label="Shift forward 0.5s"
              >
                +
              </button>
              <span className="text-[12px] text-faint">Nudge every cue to re-sync</span>
            </div>
          )}

          <textarea
            value={output}
            onChange={(e) => setOutput(e.target.value)}
            rows={10}
            className="max-h-80 w-full resize-y overflow-y-auto rounded-lg border border-linesub bg-canvas px-3 py-2.5 font-mono text-[13px] leading-[1.6] text-body outline-none focus:border-iris"
          />

          <ToolBridge {...bridge} from={mode} />
        </div>
      )}
    </div>
  );
}
