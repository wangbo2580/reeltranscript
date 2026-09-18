"use client";

import { useRef, useState } from "react";
import { ToolBridge } from "@/components/tools/ToolBridge";
import { trackEvent } from "@/lib/analytics";
import { stripTranscriptTimestamps } from "@/lib/subtitles";

type Props = {
  bridge: { line: string; ctaLabel: string; ctaHref: string };
};

const MAX_FILE_BYTES = 5 * 1024 * 1024;

export function TranscriptCleanupTool({ bridge }: Props) {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function process(value = input) {
    const cleaned = stripTranscriptTimestamps(value);
    if (!cleaned) {
      setOutput("");
      setError("Add transcript text or a valid SRT/VTT file before cleaning.");
      return;
    }
    setError("");
    setOutput(cleaned);
    trackEvent("tool_result_view", {
      location: "tool",
      tool: "remove-timestamps-from-transcript",
      outcome: "succeeded",
    });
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
    const value = await file.text();
    setInput(value);
    process(value);
  }

  function copy() {
    if (!output) return;
    void navigator.clipboard.writeText(output).then(() => {
      setCopied(true);
      trackEvent("result_copy", {
        platform: "upload",
        surface: "remove-timestamps-from-transcript",
        workflow_mode: "single",
        outcome: "succeeded",
      });
      window.setTimeout(() => setCopied(false), 1800);
    });
  }

  function download() {
    if (!output) return;
    const href = URL.createObjectURL(new Blob([output], { type: "text/plain;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = href;
    anchor.download = "transcript-without-timestamps.txt";
    anchor.click();
    URL.revokeObjectURL(href);
    trackEvent("result_download", {
      platform: "upload",
      surface: "remove-timestamps-from-transcript",
      workflow_mode: "single",
      format: "txt",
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
            Choose TXT, SRT, or VTT
          </button>
          <span className="text-[13px] text-muted">or paste a transcript below</span>
          <input
            ref={fileRef}
            type="file"
            accept=".txt,.srt,.vtt,text/plain,text/vtt,application/x-subrip"
            onChange={onFile}
            className="hidden"
          />
        </div>
        <textarea
          value={input}
          onChange={(event) => { setInput(event.target.value); setOutput(""); setError(""); setCopied(false); }}
          placeholder={"[00:03] The first spoken line\n[00:07] The next spoken line"}
          rows={7}
          className="mt-3 w-full resize-y rounded-lg border-[1.5px] border-line bg-canvas px-3 py-2.5 font-mono text-[13px] leading-[1.6] text-body outline-none transition focus:border-iris focus:shadow-[0_0_0_3px_rgba(99,102,241,0.15)]"
        />
        <button
          type="button"
          onClick={() => process()}
          className="mt-3 inline-flex min-h-10 items-center justify-center rounded-lg border border-line px-5 text-sm font-semibold text-body transition-colors hover:border-iris"
        >
          Remove Timestamps
        </button>
      </div>

      {error ? <p className="mt-3 text-sm text-red-400" role="alert">{error}</p> : null}

      {output ? (
        <div className="mt-4 rounded-xl border border-line bg-surface p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold uppercase tracking-[0.07em] text-irislight">
              Clean transcript · {output.split(/\s+/).filter(Boolean).length} words
            </span>
            <div className="flex gap-2">
              <button type="button" onClick={copy} className="rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-muted hover:border-iris hover:text-body">
                {copied ? "Copied ✓" : "Copy"}
              </button>
              <button type="button" onClick={download} className="rounded-lg border border-iris/50 px-3 py-1.5 text-xs font-medium text-irislight hover:bg-iris/[0.08]">
                Download .txt
              </button>
            </div>
          </div>
          <textarea
            value={output}
            onChange={(event) => setOutput(event.target.value)}
            rows={10}
            className="max-h-80 w-full resize-y rounded-lg border border-linesub bg-canvas px-3 py-2.5 text-[13px] leading-[1.65] text-body outline-none focus:border-iris"
          />
          <ToolBridge {...bridge} from="remove-timestamps-from-transcript" />
        </div>
      ) : null}
    </div>
  );
}
