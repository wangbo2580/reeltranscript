"use client";

import { useEffect, useRef, useState } from "react";
import type { FFmpeg as FFmpegInstance } from "@ffmpeg/ffmpeg";
import { trackEvent } from "@/lib/analytics";
import { ToolBridge } from "@/components/tools/ToolBridge";

// In-browser audio extraction via ffmpeg.wasm. The controller and its class
// Worker are bundled with the app so browsers can start the Worker from the
// same origin. The large single-threaded core is fetched only when the user
// chooses a file. Everything runs client-side; the file is never uploaded.
const CORE_BASE = "https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd";

type Status = "idle" | "loading" | "working" | "done" | "error";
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
          <ToolBridge {...bridge} from={slug} />
        </div>
      )}
    </div>
  );
}
