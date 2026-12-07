"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { FFmpeg as FFmpegInstance } from "@ffmpeg/ffmpeg";
import { failureCategory, trackEvent } from "@/lib/analytics";
import { ToolBridge } from "@/components/tools/ToolBridge";
import { useAuth } from "@/lib/useAuth";
import {
  downloadSubtitleExport,
  readAudioDuration,
  uploadAndTranscribe,
  type UploadedTranscript,
} from "@/components/tools/upload-transcribe";

// In-browser audio extraction via ffmpeg.wasm. The controller and its class
// Worker are bundled with the app so browsers can start the Worker from the
// same origin. The large single-threaded core is fetched only when the user
// chooses a file. Everything runs client-side; the file is never uploaded.
const CORE_BASE = "https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd";

type Status = "idle" | "loading" | "working" | "done" | "error";
type TranscribeStatus = "idle" | "working" | "error" | "done";
type ExtractFormat = "wav" | "mp3";
type Mp3Bitrate = "128" | "192" | "256";

let ffmpegSingleton: FFmpegInstance | null = null;
let reportFfmpegProgress: (progress: number) => void = () => {};

async function getFfmpeg(onProgress: (p: number) => void): Promise<FFmpegInstance> {
  reportFfmpegProgress = onProgress;
  if (ffmpegSingleton) return ffmpegSingleton;
  const [ffMod, utilMod] = await Promise.all([
    import("@ffmpeg/ffmpeg"),
    import("@ffmpeg/util"),
  ]);
  const { FFmpeg } = ffMod;
  const { toBlobURL } = utilMod;
  const ff = new FFmpeg();
  ff.on("progress", ({ progress }) =>
    reportFfmpegProgress(Math.min(99, Math.round(progress * 100))),
  );
  let coreURL: string;
  let wasmURL: string;
  try {
    coreURL = await toBlobURL(`${CORE_BASE}/ffmpeg-core.js`, "text/javascript");
  } catch (cause) {
    throw new Error("Could not download the ffmpeg JavaScript core", { cause });
  }
  try {
    wasmURL = await toBlobURL(`${CORE_BASE}/ffmpeg-core.wasm`, "application/wasm");
  } catch (cause) {
    throw new Error("Could not download the ffmpeg WebAssembly core", { cause });
  }
  try {
    await ff.load({ coreURL, wasmURL });
  } catch (cause) {
    const detail = cause instanceof Error ? `${cause.name}: ${cause.message}` : String(cause);
    throw new Error(`Could not start the in-browser ffmpeg worker (${detail})`, { cause });
  }
  ffmpegSingleton = ff;
  return ff;
}

type Props = {
  slug: string;
  bridge: { line: string; ctaLabel: string; ctaHref: string };
};

export function AudioExtractTool({ slug, bridge }: Props) {
  const [status, setStatus] = useState<Status>("idle");
  const [fileName, setFileName] = useState("");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [outUrl, setOutUrl] = useState<string>("");
  const [resultFormat, setResultFormat] = useState<ExtractFormat | null>(null);
  const [resultBitrate, setResultBitrate] = useState<Mp3Bitrate | null>(null);
  const [extractFormat, setExtractFormat] = useState<ExtractFormat>("wav");
  const [mp3Bitrate, setMp3Bitrate] = useState<Mp3Bitrate>("192");
  const fileRef = useRef<HTMLInputElement>(null);
  const isMp3Converter = slug === "video-to-mp3";
  const outputFormat: ExtractFormat = isMp3Converter ? "mp3" : extractFormat;
  const auth = useAuth();
  const audioBlobRef = useRef<Blob | null>(null);
  const transcribeSeq = useRef(0);
  const [transcriptStatus, setTranscriptStatus] = useState<TranscribeStatus>("idle");
  const [transcript, setTranscript] = useState<UploadedTranscript | null>(null);
  const [transcriptError, setTranscriptError] = useState("");
  const [copiedTranscript, setCopiedTranscript] = useState(false);
  const [exportingFormat, setExportingFormat] = useState<"srt" | "vtt" | null>(null);

  useEffect(
    () => () => {
      if (outUrl) URL.revokeObjectURL(outUrl);
    },
    [outUrl],
  );

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    audioBlobRef.current = null;
    transcribeSeq.current += 1;
    setTranscriptStatus("idle");
    setTranscript(null);
    setTranscriptError("");
    setOutUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return "";
    });
    setResultFormat(null);
    setResultBitrate(null);
    setFileName(file.name);
    setProgress(0);
    trackEvent("tool_submit", {
      location: "tool",
      tool: slug,
      format: outputFormat,
      ...(outputFormat === "mp3" ? { bitrate_kbps: Number(mp3Bitrate) } : {}),
    });

    try {
      setStatus("loading");
      const ff = await getFfmpeg(setProgress);

      setStatus("working");
      const inName = "input";
      const outName = `output.${outputFormat}`;
      const bytes = new Uint8Array(await file.arrayBuffer());
      await ff.writeFile(inName, bytes);
      const args =
        outputFormat === "wav"
          ? ["-i", inName, "-map", "0:a:0", "-vn", "-acodec", "pcm_s16le", outName]
          : [
              "-i",
              inName,
              "-map",
              "0:a:0",
              "-vn",
              "-acodec",
              "libmp3lame",
              "-b:a",
              `${mp3Bitrate}k`,
              outName,
            ];
      await ff.exec(args);
      const data = await ff.readFile(outName);
      if (typeof data === "string") throw new Error("Unexpected text output from audio conversion");
      await ff.deleteFile(inName).catch(() => {});
      await ff.deleteFile(outName).catch(() => {});

      const blob = new Blob([data.slice().buffer], {
        type: outputFormat === "wav" ? "audio/wav" : "audio/mpeg",
      });
      audioBlobRef.current = blob;
      setOutUrl(URL.createObjectURL(blob));
      setResultFormat(outputFormat);
      setResultBitrate(outputFormat === "mp3" ? mp3Bitrate : null);
      setProgress(100);
      setStatus("done");
      trackEvent("tool_result_view", {
        location: "tool",
        tool: slug,
        format: outputFormat,
        ...(outputFormat === "mp3" ? { bitrate_kbps: Number(mp3Bitrate) } : {}),
      });
    } catch (err) {
      console.error(err);
      setStatus("error");
      setError(
        "Couldn't process this file in the browser. Try a different video, or a smaller file.",
      );
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function downloadName(): string {
    const base = fileName.replace(/\.[^.]+$/, "") || "audio";
    return `${base}.${resultFormat ?? outputFormat}`;
  }

  const busy = status === "loading" || status === "working";
  const label =
    status === "loading"
      ? "Loading converter…"
      : status === "working"
        ? `Extracting… ${progress}%`
        : isMp3Converter
          ? "Choose a video to convert"
          : "Choose a video to extract";

  async function startTranscribe() {
    const blob = audioBlobRef.current;
    if (!blob) return;
    const seq = ++transcribeSeq.current;
    setTranscriptStatus("working");
    setTranscript(null);
    setTranscriptError("");
    trackEvent("transcript_submit", {
      platform: "upload",
      surface: slug,
      workflow_mode: "single",
      outcome: "started",
    });
    try {
      const durationSec = await readAudioDuration(blob);
      if (seq !== transcribeSeq.current) return;
      const result = await uploadAndTranscribe(blob, downloadName() || "extracted-audio.wav", {
        durationSec,
      });
      if (seq !== transcribeSeq.current) return;
      setTranscript(result);
      setTranscriptStatus("done");
      trackEvent("transcription_completed", {
        platform: "upload",
        surface: slug,
        workflow_mode: "single",
        outcome: "succeeded",
        duration_sec: result.durationSec,
      });
    } catch (err) {
      if (seq !== transcribeSeq.current) return;
      const message =
        err instanceof Error ? err.message : "Transcription failed. Please try again.";
      setTranscriptStatus("error");
      setTranscriptError(message);
      trackEvent("transcription_failed", {
        platform: "upload",
        surface: slug,
        workflow_mode: "single",
        outcome: "failed",
        failure_reason: failureCategory(message),
      });
    }
  }

  function copyTranscript() {
    if (!transcript) return;
    void navigator.clipboard.writeText(transcript.transcript).then(() => {
      setCopiedTranscript(true);
      trackEvent("result_copy", {
        platform: "upload",
        surface: slug,
        workflow_mode: "single",
        result_type: "transcript",
        outcome: "succeeded",
      });
      window.setTimeout(() => setCopiedTranscript(false), 1800);
    });
  }

  function downloadTranscriptTxt() {
    if (!transcript) return;
    const href = URL.createObjectURL(
      new Blob([transcript.transcript], { type: "text/plain;charset=utf-8" }),
    );
    const anchor = document.createElement("a");
    anchor.href = href;
    anchor.download = "transcript.txt";
    anchor.click();
    URL.revokeObjectURL(href);
    trackEvent("result_download", {
      platform: "upload",
      surface: slug,
      workflow_mode: "single",
      format: "txt",
      outcome: "succeeded",
    });
  }

  async function exportTranscriptSubtitles(format: "srt" | "vtt") {
    if (!transcript) return;
    setExportingFormat(format);
    try {
      await downloadSubtitleExport(format, transcript, "transcript");
      trackEvent("result_download", {
        platform: "upload",
        surface: slug,
        workflow_mode: "single",
        format,
        outcome: "succeeded",
      });
    } catch (err) {
      setTranscriptError(
        err instanceof Error ? err.message : `${format.toUpperCase()} export failed.`,
      );
    } finally {
      setExportingFormat(null);
    }
  }

  return (
    <div className="relative z-10 w-full text-left">
      <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
        <fieldset className="mb-4" disabled={busy}>
          <legend className="mb-2 text-xs font-semibold uppercase tracking-[0.07em] text-muted">
            {isMp3Converter ? "MP3 quality" : "Output format"}
          </legend>
          <div className="flex flex-wrap gap-2">
            {isMp3Converter
              ? (["128", "192", "256"] as const).map((bitrate) => (
                  <label
                    key={bitrate}
                    className={`cursor-pointer rounded-lg border px-3 py-2 text-sm transition-colors ${
                      mp3Bitrate === bitrate
                        ? "border-irislight bg-iris/15 text-ink"
                        : "border-line text-muted hover:border-iris"
                    }`}
                  >
                    <input
                      type="radio"
                      name="mp3-bitrate"
                      value={bitrate}
                      checked={mp3Bitrate === bitrate}
                      onChange={() => setMp3Bitrate(bitrate)}
                      className="sr-only"
                    />
                    {bitrate} kbps
                  </label>
                ))
              : (["wav", "mp3"] as const).map((format) => (
                  <label
                    key={format}
                    className={`cursor-pointer rounded-lg border px-3 py-2 text-sm transition-colors ${
                      extractFormat === format
                        ? "border-irislight bg-iris/15 text-ink"
                        : "border-line text-muted hover:border-iris"
                    }`}
                  >
                    <input
                      type="radio"
                      name="extract-format"
                      value={format}
                      checked={extractFormat === format}
                      onChange={() => setExtractFormat(format)}
                      className="sr-only"
                    />
                    {format.toUpperCase()}
                    <span className="ml-1 text-xs text-faint">
                      {format === "wav" ? "editing" : "smaller"}
                    </span>
                  </label>
                ))}
          </div>
        </fieldset>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={busy}
          className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-irislight/35 bg-iris px-6 text-[15px] font-semibold text-white transition-colors hover:bg-irisdeep disabled:opacity-60 sm:w-auto"
        >
          {label}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="video/*,audio/*"
          onChange={onFile}
          disabled={busy}
          className="hidden"
        />
        <p className="mt-3 text-[13px] text-muted">
          {fileName
            ? `Selected: ${fileName}`
            : `MP4, MOV, WebM, MKV and more · ${
                isMp3Converter ? `${mp3Bitrate} kbps MP3` : `${outputFormat.toUpperCase()} output`
              } · runs in your browser`}
        </p>
        {busy && (
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-canvas">
            <div
              className="h-full rounded-full bg-iris transition-[width] duration-200"
              style={{ width: `${status === "loading" ? 8 : progress}%` }}
            />
          </div>
        )}
        {status === "loading" && (
          <p className="mt-2 text-[12px] text-faint">
            First run loads the converter (~25 MB) once, then it&apos;s cached.
          </p>
        )}
      </div>

      {status === "error" && (
        <p className="mt-3 text-sm text-red-400" role="alert">
          {error}
        </p>
      )}
      {transcriptError && transcriptStatus !== "working" ? (
        <p className="mt-3 text-sm text-red-400" role="alert">
          {transcriptError}
        </p>
      ) : null}

      {status === "done" && outUrl && (
        <div className="mt-4 rounded-xl border border-line bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold uppercase tracking-[0.07em] text-irislight">
              Audio ready · {(resultFormat ?? outputFormat).toUpperCase()}
            </span>
            <a
              href={outUrl}
              download={downloadName()}
              onClick={() =>
                trackEvent("result_download", {
                  platform: "upload",
                  surface: slug,
                  workflow_mode: "single",
                  format: resultFormat ?? outputFormat,
                  ...(resultFormat === "mp3" && resultBitrate
                    ? { bitrate_kbps: Number(resultBitrate) }
                    : {}),
                  outcome: "succeeded",
                })
              }
              className="rounded-lg border border-iris/50 px-4 py-1.5 text-xs font-medium text-irislight transition-colors hover:bg-iris/[0.08]"
            >
              Download .{resultFormat ?? outputFormat}
            </a>
          </div>
          <audio controls src={outUrl} className="mt-4 w-full" />

            <div className="mt-4 flex flex-col gap-3 rounded-xl border border-iris/30 bg-overlay p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[13px] leading-[1.6] text-body">
                Send the extracted audio straight through transcription — free: 3 per day, up to 5
                minutes each.
              </p>
              <button
                type="button"
                onClick={startTranscribe}
                disabled={transcriptStatus === "working"}
                className="inline-flex min-h-10 flex-shrink-0 items-center justify-center rounded-lg border border-irislight/35 bg-iris px-4 text-[13px] font-semibold text-white transition-colors hover:bg-irisdeep disabled:opacity-60"
              >
                {transcriptStatus === "working" ? "Transcribing…" : "Transcribe this audio →"}
              </button>
            </div>

            {transcriptStatus === "done" && transcript ? (
              <div className="mt-4 rounded-xl border border-line bg-surface p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-semibold uppercase tracking-[0.07em] text-irislight">
                    Transcript{transcript.language ? ` · ${transcript.language}` : ""}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={copyTranscript}
                      className="rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:border-iris hover:text-body"
                    >
                      {copiedTranscript ? "Copied ✓" : "Copy"}
                    </button>
                    <button
                      type="button"
                      onClick={downloadTranscriptTxt}
                      className="rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:border-iris hover:text-body"
                    >
                      Download .txt
                    </button>
                    {(auth.plan === "pro" || Boolean(transcript.creditJobId)) &&
                      Boolean(transcript.timestamps?.length) ? (
                      <>
                        <button
                          type="button"
                          disabled={exportingFormat === "srt"}
                          onClick={() => exportTranscriptSubtitles("srt")}
                          className="rounded-lg border border-iris/50 px-3 py-1.5 text-xs font-medium text-irislight transition-colors hover:bg-iris/[0.08] disabled:opacity-60"
                        >
                          {exportingFormat === "srt" ? "Preparing…" : "Download .srt"}
                        </button>
                        <button
                          type="button"
                          disabled={exportingFormat === "vtt"}
                          onClick={() => exportTranscriptSubtitles("vtt")}
                          className="rounded-lg border border-iris/50 px-3 py-1.5 text-xs font-medium text-irislight transition-colors hover:bg-iris/[0.08] disabled:opacity-60"
                        >
                          {exportingFormat === "vtt" ? "Preparing…" : "Download .vtt"}
                        </button>
                      </>
                    ) : null}
                  </div>
                </div>
                <textarea
                  value={transcript.transcript}
                  readOnly
                  rows={8}
                  className="max-h-80 w-full resize-y rounded-lg border border-linesub bg-canvas px-3 py-2.5 text-[13px] leading-[1.65] text-body outline-none focus:border-iris"
                />
                {auth.plan !== "pro" ? (
                  <p className="mt-3 text-[12px] text-muted">
                    Timestamped SRT/VTT export is included with minute credits or Pro.{" "}
                    <Link
                      href="/#pricing"
                      className="font-semibold text-irislight hover:underline"
                    >
                      See plans
                    </Link>
                  </p>
                ) : null}
                <ToolBridge
                  line="Convert SRT/VTT between formats or produce Word and PDF with the free subtitle converter."
                  ctaLabel="Open Subtitle Converter"
                  ctaHref="/tools/subtitle-converter"
                  from={slug}
                />
              </div>
            ) : null}

            <ToolBridge {...bridge} from={slug} />
        </div>
      )}
    </div>
  );
}
