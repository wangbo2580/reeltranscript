"use client";

import type { JobStage } from "@/lib/job-progress";
import { JobWait } from "../JobWait";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { FFmpeg as FFmpegInstance } from "@ffmpeg/ffmpeg";
import { failureCategory, trackEvent } from "@/lib/analytics";
import { TimingCheck } from "@/components/tools/TimingCheck";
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
  const checkOnly = slug === "instagram-reels-no-audio";
  const [copyBlocked, setCopyBlocked] = useState(false);
  const toSrt = slug === "video-to-srt";
  const [size, setSize] = useState(0);
  const [duration, setDuration] = useState(0);
  const [quiet, setQuiet] = useState(false);
  const [heard, setHeard] = useState("");
  const isMp3Converter = slug === "video-to-mp3";
  const outputFormat: ExtractFormat = isMp3Converter || toSrt ? "mp3" : extractFormat;
  const auth = useAuth();
  const audioBlobRef = useRef<Blob | null>(null);
  const transcribeSeq = useRef(0);
  const [phase, setPhase] = useState<JobStage>("uploading");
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
    if (!file || transcriptStatus === "working") return;
    setDuration(0);
    setQuiet(false);
    setHeard("");
    setError("");
    audioBlobRef.current = null;
    transcribeSeq.current += 1;
    setTranscriptStatus("idle");
    setCopyBlocked(false);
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
      let noTrack = false;
      const inspect = ({ message }: { message: string }) => {
        if (/matches no streams/i.test(message)) noTrack = true;
      };
      ff.on("log", inspect);
      const args =
        checkOnly
          ? ["-i", inName, "-map", "0:a:0", "-vn", "-ac", "1", "-ar", "16000", "-acodec", "pcm_s16le", outName]
          : outputFormat === "wav"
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
              toSrt ? "128k" : `${mp3Bitrate}k`,
              outName,
            ];
      let data: Uint8Array;
      try {
        if ((await ff.exec(args)) !== 0) {
          setStatus("error");
          setError(noTrack
            ? "No audio track found. Export the original project again with audio enabled."
            : "Could not decode this file. Try a shorter MP4 with AAC audio or a different export.");
          return;
        }
        const output = await ff.readFile(outName);
        if (typeof output === "string" || !output.length) throw new Error("Empty audio");
        data = output;
      } finally {
        ff.off("log", inspect);
        await ff.deleteFile(inName).catch(() => {});
        await ff.deleteFile(outName).catch(() => {});
      }

      const blob = new Blob([data.slice().buffer], {
        type: outputFormat === "wav" ? "audio/wav" : "audio/mpeg",
      });
      if (checkOnly) {
        const context = new OfflineAudioContext(1, 1, 16000);
        const audio = await context.decodeAudioData(await blob.arrayBuffer());
        setQuiet(!audio.getChannelData(0).some((sample) => Math.abs(sample) > 0.001));
        setDuration(audio.duration);
      } else if (toSrt) {
        setDuration(await readAudioDuration(blob));
      }
      setSize(blob.size);
      audioBlobRef.current = blob;
      setOutUrl(URL.createObjectURL(blob));
      setResultFormat(outputFormat);
      setResultBitrate(outputFormat === "mp3" ? (toSrt ? "128" : mp3Bitrate) : null);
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

  const busy = status === "loading" || status === "working" || transcriptStatus === "working";
  const tooLarge = size > (auth.plan === "pro" ? 80 : 8) * 1024 * 1024;
  const label =
    status === "loading"
      ? "Loading converter…"
      : status === "working"
        ? `Extracting… ${progress}%`
        : checkOnly ? "Check a local video" : toSrt ? "Choose video & preview audio" : isMp3Converter
          ? "Choose a video to convert"
          : "Choose a video to extract";

  async function startTranscribe() {
    const blob = audioBlobRef.current;
    if (transcriptStatus === "working" || !blob || checkOnly || tooLarge || duration > 3600 || (toSrt && !duration)) return;
    const seq = ++transcribeSeq.current;
    setPhase("uploading");
    setTranscriptStatus("working");
    setCopyBlocked(false);
    setTranscript(null);
    setTranscriptError("");
    try {
      const durationSec = await readAudioDuration(blob);
      if (seq !== transcribeSeq.current) return;
      // uploadAndTranscribe owns the submit/success funnel events; passing this
      // tool's surface keeps exactly one event (and one GA4 key conversion) per
      // action instead of the previous duplicates.
      const result = await uploadAndTranscribe(blob, downloadName() || "extracted-audio.wav", {
        durationSec,
        subtitles: toSrt || undefined,
        report: setPhase,
        surface: slug,
      });
      if (seq !== transcribeSeq.current) return;
      setTranscript(result);
      setTranscriptStatus("done");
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
    if (toSrt && !navigator.clipboard) {
      setCopyBlocked(true);
      return;
    }
    void navigator.clipboard.writeText(transcript.transcript).then(() => {
      setCopyBlocked(false);
      setCopiedTranscript(true);
      trackEvent("result_copy", {
        platform: "upload",
        surface: slug,
        workflow_mode: "single",
        result_type: "transcript",
        outcome: "succeeded",
      });
      window.setTimeout(() => setCopiedTranscript(false), 1800);
    }).catch(() => setCopyBlocked(true));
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
      // downloadSubtitleExport reports the result_download funnel event; pass
      // this tool's surface so the action reports exactly once.
      await downloadSubtitleExport(format, transcript, "transcript", { surface: slug });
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
        {!checkOnly && !toSrt && <fieldset className="mb-4" disabled={busy}>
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
        </fieldset>}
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
        <p className="mt-3 break-all text-[13px] text-muted">
          {fileName
            ? `Selected: ${fileName}`
            : `MP4, MOV, WebM, MKV and more · ${
                isMp3Converter ? `${mp3Bitrate} kbps MP3` : `${outputFormat.toUpperCase()} output`
              } · runs in your browser`}
        </p>
        {slug === "audio-extractor" && (
          <p className="mt-3 text-sm text-irislight">
            <Link href="/video-to-srt">Make SRT subtitles</Link> ·{" "}
            <Link href="/guides/instagram-reels-no-audio">Check a silent Reel</Link>
          </p>
        )}
        {(status === "loading" || status === "working") && (
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-canvas">
            <div
              className="h-full rounded-full bg-iris transition-[width] duration-200"
              style={{ width: `${status === "loading" ? 8 : progress}%` }}
            />
          </div>
        )}
        {status === "loading" && (
          <p className="mt-2 text-[12px] text-faint">
            First run loads the converter (~31 MB) once, then it&apos;s cached.
          </p>
        )}
      </div>

      {status === "error" && (
        <p className="mt-3 text-sm text-red-400" role="alert">
          {error}
        </p>
      )}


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

          {checkOnly ? (
            <div className="mt-4 space-y-3 text-sm leading-6 text-body">
              <p role="status" className="font-semibold text-ink">
                {Math.ceil(duration)} seconds · {quiet
                  ? "Silent or very quiet first track. Check mute and volume settings in the original edit."
                  : "Audio detected. Listen for spoken words before transcribing."}
              </p>
              <label className="block">What can you hear?
                <select value={heard} onChange={(e) => setHeard(e.target.value)}
                  className="mt-1 block min-h-11 w-full rounded-lg border border-line bg-canvas px-3">
                  <option value="">Choose after listening</option>
                  <option value="voice">Spoken words</option>
                  <option value="music">Only music or effects</option>
                  <option value="silent">Nothing</option>
                </select>
              </label>
              <p role="status">{heard === "voice" ? <><Link className="text-irislight underline" href="/tools/mp3-to-text">Upload the audio</Link> after downloading it, or use the original public Reel link.</>
                : heard === "music" ? "Use the voiceover track or the original recording. Music alone cannot supply the missing dialogue."
                : heard === "silent" ? "Check player volume, then export with the microphone or voiceover track enabled. Text burned into the picture has no audio."
                : ""}</p>
            </div>
          ) : <>
            <div className="mt-4 flex flex-col gap-3 rounded-xl border border-iris/30 bg-overlay p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[13px] leading-[1.6] text-body">
                {toSrt && (duration ? `${Math.ceil(duration)}s · ${(size / 1048576).toFixed(2)} MB · ` : "Duration unavailable. Try another export. ")}
                {tooLarge || duration > 3600
                  ? "Over the upload limit. Trim the clip or choose a smaller export."
                  : "Only the extracted audio will be uploaded. Free allowance: 3 per day, up to 5 minutes each."}
                {toSrt && duration > 300 && " This exceeds the free length limit."}
              </p>
              <button
                type="button"
                onClick={startTranscribe}
                disabled={transcriptStatus === "working" || tooLarge || duration > 3600 || (toSrt && (!duration || !!transcript))}
                className="inline-flex min-h-10 flex-shrink-0 items-center justify-center rounded-lg border border-irislight/35 bg-iris px-4 text-[13px] font-semibold text-white transition-colors hover:bg-irisdeep disabled:opacity-60"
              >
                {transcriptStatus === "working" ? "Transcribing…" : toSrt ? transcript ? "Transcript ready" : "Upload audio & transcribe" : "Transcribe this audio →"}
              </button>
            </div>

            {transcriptStatus === "working" && <JobWait file stage={phase} />}
            {transcriptError && <p role="alert" className="mt-3 text-sm text-red-400">{transcriptError}</p>}
            {toSrt && transcript && !transcript.timestamps?.length &&
              <p role="status" className="mt-3 text-body">Timing unavailable. Copy or download TXT below.</p>}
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
                {toSrt && copyBlocked && <p role="status">Copy blocked. Select the text above or download the TXT file.</p>}
                {toSrt && !transcript.timestamps?.length && <TimingCheck original={transcript.transcript} />}
                {auth.plan !== "pro" && (!toSrt || Boolean(transcript.timestamps?.length)) ? (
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
          </>}
        </div>
      )}
    </div>
  );
}
