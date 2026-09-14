"use client";

import { useRef, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import {
  parseSubtitles,
  cuesToPlainText,
  cuesToSrt,
  cuesToVtt,
  shiftCues,
  type Cue,
} from "@/lib/subtitles";
import { ToolBridge } from "@/components/tools/ToolBridge";

type Mode =
  | "srt-to-txt"
  | "srt-to-vtt"
  | "vtt-to-txt"
  | "vtt-to-srt"
  | "srt-to-word"
  | "vtt-to-word"
  | "srt-to-pdf"
  | "vtt-to-pdf"
  | "subtitle-converter"
  | "srt-editor";

type OutputFormat = "txt" | "srt" | "vtt" | "docx" | "pdf";

const CONFIG: Record<
  Mode,
  { accept: string; output: OutputFormat; cta: string }
> = {
  "srt-to-txt": {
    accept: ".srt,application/x-subrip,text/plain",
    output: "txt",
    cta: "Convert to Text",
  },
  "srt-to-vtt": {
    accept: ".srt,application/x-subrip,text/plain",
    output: "vtt",
    cta: "Convert to VTT",
  },
  "vtt-to-txt": {
    accept: ".vtt,text/vtt,text/plain",
    output: "txt",
    cta: "Convert to Text",
  },
  "vtt-to-srt": {
    accept: ".vtt,text/vtt,text/plain",
    output: "srt",
    cta: "Convert to SRT",
  },
  "srt-to-word": {
    accept: ".srt,application/x-subrip,text/plain",
    output: "docx",
    cta: "Prepare Word Document",
  },
  "vtt-to-word": {
    accept: ".vtt,text/vtt,text/plain",
    output: "docx",
    cta: "Prepare Word Document",
  },
  "srt-to-pdf": {
    accept: ".srt,application/x-subrip,text/plain",
    output: "pdf",
    cta: "Prepare PDF",
  },
  "vtt-to-pdf": {
    accept: ".vtt,text/vtt,text/plain",
    output: "pdf",
    cta: "Prepare PDF",
  },
  "subtitle-converter": {
    accept: ".srt,.vtt,application/x-subrip,text/vtt,text/plain",
    output: "txt",
    cta: "Convert Subtitles",
  },
  "srt-editor": {
    accept: ".srt,.vtt,text/plain",
    output: "srt",
    cta: "Load Subtitles",
  },
};

const OUTPUT_LABELS: Record<OutputFormat, string> = {
  txt: "Plain text (.txt)",
  srt: "SubRip subtitles (.srt)",
  vtt: "WebVTT captions (.vtt)",
  docx: "Word document (.docx)",
  pdf: "Printable PDF",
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
  const [outputFormat, setOutputFormat] = useState<OutputFormat>(cfg.output);
  const [downloading, setDownloading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function render(parsed: Cue[], format = outputFormat): string {
    if (format === "srt") return cuesToSrt(parsed);
    if (format === "vtt") return cuesToVtt(parsed);
    return cuesToPlainText(parsed);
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

  function changeOutputFormat(format: OutputFormat) {
    setOutputFormat(format);
    if (cues) setOutput(render(cues, format));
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

  function downloadBlob(blob: Blob, filename: string) {
    const href = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = href;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(href);
  }

  function printToPdf(text: string) {
    const printWindow = window.open("", "_blank", "popup");
    if (!printWindow) throw new Error("Allow pop-ups to open the printable PDF view.");
    const printDocument = printWindow.document;
    printDocument.title = "Subtitle transcript";
    const style = printDocument.createElement("style");
    style.textContent =
      "body{max-width:760px;margin:48px auto;padding:0 24px;font:16px/1.65 system-ui,sans-serif;color:#111}h1{font-size:24px;margin:0 0 24px}p{white-space:pre-wrap;margin:0 0 12px}@media print{body{margin:0 auto}}";
    printDocument.head.appendChild(style);
    const heading = printDocument.createElement("h1");
    heading.textContent = "Subtitle transcript";
    printDocument.body.appendChild(heading);
    for (const paragraph of text.split(/\n+/).filter(Boolean)) {
      const element = printDocument.createElement("p");
      element.textContent = paragraph;
      printDocument.body.appendChild(element);
    }
    printWindow.requestAnimationFrame(() => {
      printWindow.focus();
      printWindow.print();
    });
  }

  async function handleDownload() {
    if (!output) return;
    setError("");
    setDownloading(true);
    try {
      if (outputFormat === "docx") {
        const { Document, HeadingLevel, Packer, Paragraph } = await import("docx");
        const document = new Document({
          sections: [
            {
              children: [
                new Paragraph({ text: "Subtitle transcript", heading: HeadingLevel.TITLE }),
                ...output
                  .split(/\n+/)
                  .filter(Boolean)
                  .map((paragraph) => new Paragraph({ text: paragraph })),
              ],
            },
          ],
        });
        downloadBlob(await Packer.toBlob(document), "subtitle-transcript.docx");
      } else if (outputFormat === "pdf") {
        printToPdf(output);
      } else {
        const mime = outputFormat === "vtt" ? "text/vtt;charset=utf-8" : "text/plain;charset=utf-8";
        downloadBlob(new Blob([output], { type: mime }), `subtitles.${outputFormat}`);
      }
      trackEvent("result_download", {
        platform: "upload",
        surface: mode,
        workflow_mode: "single",
        format: outputFormat,
        outcome: "succeeded",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the requested file.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="relative z-10 w-full text-left">
      <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
        {mode === "subtitle-converter" && (
          <fieldset className="mb-4">
            <legend className="mb-2 text-xs font-semibold uppercase tracking-[0.07em] text-muted">
              Output format
            </legend>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(OUTPUT_LABELS) as OutputFormat[]).map((format) => (
                <label
                  key={format}
                  className={`cursor-pointer rounded-lg border px-3 py-2 text-sm transition-colors ${
                    outputFormat === format
                      ? "border-irislight bg-iris/15 text-ink"
                      : "border-line text-muted hover:border-iris"
                  }`}
                >
                  <input
                    type="radio"
                    name="subtitle-output-format"
                    value={format}
                    checked={outputFormat === format}
                    onChange={() => changeOutputFormat(format)}
                    className="sr-only"
                  />
                  {format.toUpperCase()}
                </label>
              ))}
            </div>
          </fieldset>
        )}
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
              {cues.length} cues · {OUTPUT_LABELS[outputFormat]}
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
                disabled={downloading}
                className="rounded-lg border border-iris/50 px-3 py-1.5 text-xs font-medium text-irislight transition-colors hover:bg-iris/[0.08]"
              >
                {downloading
                  ? "Preparing…"
                  : outputFormat === "pdf"
                    ? "Print / Save PDF"
                    : `Download .${outputFormat}`}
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
