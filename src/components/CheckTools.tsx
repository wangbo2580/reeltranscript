"use client";

import { useRef, useState } from "react";
import { checkShare } from "@/lib/tiktok-check";
import { advice, inspectSubtitles, issueCsv } from "@/lib/subtitle-check";
import { trackEvent } from "@/lib/analytics";
import { TranscribeTool } from "@/components/TranscribeTool";

const panel = "space-y-4 rounded-2xl border border-iris/30 bg-surface p-4 text-left shadow-xl sm:p-6";
const field =
  "block w-full rounded-xl border border-line bg-canvas px-4 py-3 text-ink focus:border-irislight focus:outline-none";
const primary =
  "min-h-11 rounded-xl bg-irisdeep px-5 py-3 font-bold text-white hover:bg-iris disabled:opacity-50";
const secondary =
  "min-h-11 rounded-xl border border-line px-4 py-2 text-sm font-semibold text-ink hover:border-irislight";
const example =
  "Watch this #demo https://vm.tiktok.com/EXAMPLE1/?share=demo\nOr this https://www.tiktok.com/@example/video/1234567890123456789?lang=en";

export function LinkCheck() {
  const [text, setText] = useState("");
  const [scan, setScan] = useState<ReturnType<typeof checkShare>>();
  const [choice, setChoice] = useState("");
  const [message, setMessage] = useState("");
  const [ready, setReady] = useState(false);
  function change(value: string) {
    setText(value);
    setScan(undefined);
    setChoice("");
    setMessage("");
    setReady(false);
  }
  function inspect(value: string) {
    const result = checkShare(value);
    setScan(result);
    setChoice(result.links.length === 1 ? result.links[0] : "");
    setMessage("");
    if (value !== example)
      trackEvent("link_check", {
        surface: "tiktok-link-checker",
        outcome: result.links.length ? "found" : "invalid",
      });
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(choice);
      setMessage("Clean link copied.");
      if (text !== example) trackEvent("checked_link_copy", { surface: "tiktok-link-checker" });
    } catch {
      setMessage("Clipboard blocked. Select the clean link above and copy it manually.");
    }
  }
  return (
    <div data-clarity-mask="true" className={panel}>
      {ready ? (
        <>
          <button type="button" className={secondary} onClick={() => setReady(false)}>
            ← Back to link selection
          </button>
          <p className="text-sm text-muted">
            Check the address below. Only the transcription button submits this link. The usual length and
            usage limits apply. Copy your result before leaving.
          </p>
          <TranscribeTool key={choice} checkedUrl={choice} compact trackLocation="tiktok-link-checker" />
        </>
      ) : (
        <>
          <label htmlFor="share" className="block font-semibold text-ink">
            TikTok share text or links
          </label>
          <textarea
            id="share"
            rows={4}
            value={text}
            autoComplete="off"
            spellCheck={false}
            className={field}
            placeholder="Paste the whole message from Share → Copy link"
            onChange={(e) => change(e.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <button type="button" className={primary} onClick={() => inspect(text)}>
              Check links
            </button>
            <button
              type="button"
              className={secondary}
              onClick={() => {
                change(example);
                inspect(example);
              }}
            >
              Try an example
            </button>
            {text && (
              <button type="button" className={secondary} onClick={() => change("")}>
                Clear
              </button>
            )}
          </div>
          <div role="status" className="text-sm text-slate-300">
            {!scan
              ? "Local check only. No redirects, account or credits."
              : scan.tooLong
                ? "Paste a shorter message, up to 12,000 characters."
                : !scan.links.length
                  ? "No video link found. Open the video, tap Share → Copy link and paste the full https:// address. Profiles, photos and search pages do not work."
                  : scan.links.length +
                    " unique video link" +
                    (scan.links.length === 1 ? "" : "s") +
                    " · " +
                    scan.skipped +
                    " unsupported. Select one to continue."}
          </div>
          {!!scan?.links.length && (
            <>
              <fieldset className="max-h-72 min-w-0 space-y-2 overflow-y-auto">
                <legend className="mb-2 text-xs font-bold uppercase tracking-widest text-irislight">
                  Clean links
                </legend>
                {scan.links.map((link) => (
                  <label
                    key={link}
                    className="flex min-w-0 cursor-pointer items-start gap-3 rounded-xl border border-line bg-canvas p-3 hover:border-irislight"
                  >
                    <input
                      type="radio"
                      name="candidate"
                      checked={choice === link}
                      className="mt-1 accent-indigo-500"
                      onChange={() => {
                        setChoice(link);
                        setMessage("");
                      }}
                    />
                    <span className="min-w-0 break-all text-sm text-ink">{link}</span>
                  </label>
                ))}
              </fieldset>
              <p className="text-sm text-muted">
                Tracking parameters removed. A matching address cannot prove the video is public or still
                available.
              </p>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={primary} disabled={!choice} onClick={copy}>
                  Copy clean link
                </button>
                <button
                  type="button"
                  className={secondary}
                  disabled={!choice || text === example}
                  onClick={() => {
                    setReady(true);
                    trackEvent("checked_link_selected", { surface: "tiktok-link-checker" });
                  }}
                >
                  Review for transcription →
                </button>
              </div>
              {text === example && (
                <p className="text-sm text-muted">
                  These are sample addresses. Paste your own video to transcribe it.
                </p>
              )}
            </>
          )}
          <p role="status" className="text-sm text-irislight">
            {message}
          </p>
        </>
      )}
    </div>
  );
}

const sample = "1\n00:00:00,000 --> 00:00:03,000\nWelcome.\n\n2\n00:00:02,500 --> 00:00:05,000\nLet's begin.";
const max = 1024 * 1024;
type Format = "auto" | "srt" | "vtt";
export function SubtitleCheck() {
  const [text, setText] = useState("");
  const [format, setFormat] = useState<Format>("auto");
  const [report, setReport] = useState<ReturnType<typeof inspectSubtitles>>();
  const [message, setMessage] = useState("");
  const [demo, setDemo] = useState(false);
  const [retry, setRetry] = useState(false);
  const editor = useRef<HTMLTextAreaElement>(null);
  const read = useRef(0);
  function reset(value: string, kind: Format, example = false) {
    read.current++;
    setFormat(kind);
    setText(value);
    setReport(undefined);
    setMessage("");
    setDemo(example);
    setRetry(false);
  }
  function check(value: string, kind: Format, example: boolean, recheck: boolean) {
    if (new Blob([value]).size > max || value.split("\n", 20001).length > 20000) {
      setReport(undefined);
      setMessage("Check up to 1 MiB and 20,000 lines at a time.");
      return;
    }
    const result = inspectSubtitles(value, kind);
    setReport(result);
    setMessage("");
    if (!example)
      trackEvent("subtitle_check", {
        surface: "subtitle-validator",
        format: result.format,
        outcome: result.issues.length ? "issues" : recheck ? "recheck_pass" : "pass",
      });
    setRetry(result.issues.length > 0);
  }
  async function open(file: File) {
    const id = ++read.current;
    setMessage("");
    if (!/\.(srt|vtt)$/i.test(file.name) || file.size > max) {
      setMessage("Choose an .srt or .vtt file up to 1 MiB. Your current text is unchanged.");
      return;
    }
    try {
      const value = new TextDecoder("utf-8", { fatal: true })
        .decode(await file.arrayBuffer())
        .replace(/\r\n?/g, "\n");
      if (id !== read.current) return;
      if (value.includes("\0")) throw new Error();
      const kind = /\.vtt$/i.test(file.name) ? "vtt" : "srt";
      reset(value, kind);
      check(value, kind, false, false);
    } catch {
      if (id === read.current)
        setMessage("Unable to read this file. Save it as UTF-8 or paste the captions below.");
    }
  }
  function jump(line: number) {
    const el = editor.current;
    if (!el) return;
    const lines = el.value.split("\n");
    const start = lines.slice(0, line - 1).reduce((n, s) => n + s.length + 1, 0);
    el.focus();
    el.setSelectionRange(start, start + (lines[line - 1]?.length ?? 0));
    el.scrollTop = Math.max(0, (line - 3) * 24);
  }
  function download() {
    if (!report) return;
    const url = URL.createObjectURL(
      new Blob(["\uFEFF", issueCsv(report.issues)], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "subtitle-issues.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    if (!demo)
      trackEvent("subtitle_report_requested", { surface: "subtitle-validator", format: report.format });
  }
  return (
    <div className={panel} data-clarity-mask="true">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <label className="min-w-0 text-sm font-semibold text-ink">
          Open subtitles · UTF-8
          <input
            className="mt-2 block w-full max-w-full text-sm file:mr-3 file:rounded-lg file:bg-irisdeep file:px-4 file:py-3 file:text-white"
            type="file"
            accept=".srt,.vtt"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) void open(f);
            }}
          />
        </label>
        <label className="text-sm text-muted">
          Format
          <select
            value={format}
            className={field}
            onChange={(e) => {
              read.current++;
              setFormat(e.target.value as Format);
              setReport(undefined);
              setMessage("");
            }}
          >
            <option value="auto">Auto detect</option>
            <option value="srt">SRT</option>
            <option value="vtt">WebVTT</option>
          </select>
        </label>
      </div>
      <label htmlFor="cues" className="block text-sm font-semibold text-ink">
        Paste or edit subtitle text
      </label>
      <textarea
        id="cues"
        ref={editor}
        className={field + " font-mono leading-6"}
        wrap="off"
        spellCheck={false}
        value={text}
        rows={7}
        placeholder="1&#10;00:00:00,000 --> 00:00:03,000&#10;Welcome."
        onChange={(e) => {
          read.current++;
          setText(e.target.value);
          setReport(undefined);
          setMessage("");
          if (!e.target.value) {
            setDemo(false);
            setRetry(false);
          }
        }}
      />
      <div className="flex flex-wrap gap-2">
        <button type="button" className={primary} onClick={() => check(text, format, demo, retry)}>
          {retry ? "Recheck subtitles" : "Check subtitles"}
        </button>
        <button
          type="button"
          className={secondary}
          onClick={() => {
            reset(sample, "srt", true);
            check(sample, "srt", true, false);
          }}
        >
          Try an overlap
        </button>
        <button type="button" className={secondary} onClick={() => reset("", "auto")}>
          Clear
        </button>
      </div>
      <p role="status" className="text-sm text-irislight">
        {message}
      </p>
      {report && (
        <>
          <div role="status" className="rounded-xl border border-line bg-canvas p-4">
            <strong className="block text-ink">
              {report.format} · {report.count} {report.count === 1 ? "cue" : "cues"} · {report.issues.length}{" "}
              {report.issues.length === 1 ? "flag" : "flags"}
            </strong>
            {report.issues.length
              ? "Select a line to edit it, then recheck. Overlap can be intentional."
              : "No issues found in these checks. Copy the edited text before leaving."}
          </div>
          {!!report.issues.length && (
            <>
              <div className="max-h-72 space-y-2 overflow-auto">
                {report.issues.slice(0, 100).map((v, i) => (
                  <button
                    key={i}
                    type="button"
                    className="block w-full rounded-lg border border-line px-3 py-2 text-left text-sm hover:border-irislight"
                    onClick={() => jump(v.line)}
                  >
                    <strong className="text-amber-300">
                      Line {v.line}
                      {v.other ? " · see line " + v.other : ""} · {v.code}
                    </strong>
                    <span className="mt-1 block">{advice[v.code]}</span>
                  </button>
                ))}
              </div>
              {report.issues.length > 100 && (
                <p>Showing the first 100 flags. The CSV includes every flagged line.</p>
              )}
              <button type="button" className={secondary} onClick={download}>
                Download issue report (.csv)
              </button>
            </>
          )}
          <button
            type="button"
            className={secondary + " ml-1"}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(text);
                setMessage("Subtitle text copied.");
              } catch {
                editor.current?.select();
                setMessage("Press Ctrl+C or use your device’s Copy action.");
              }
            }}
          >
            Copy subtitle text
          </button>
        </>
      )}
    </div>
  );
}
