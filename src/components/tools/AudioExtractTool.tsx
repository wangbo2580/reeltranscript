"use client";

import { useRef, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { ToolBridge } from "@/components/tools/ToolBridge";

// In-browser audio extraction via ffmpeg.wasm. We load the single-threaded core
// from a CDN at runtime (webpackIgnore) so there's no npm dependency and no
// SharedArrayBuffer / COOP-COEP requirement. Everything runs client-side —
// the video file is never uploaded.
//
// Trade-off (documented for ops): this depends on the esm.sh / unpkg CDN being
// reachable. If that's a concern, pin the packages into the bundle instead.
const FFMPEG_ESM = "https://esm.sh/@ffmpeg/ffmpeg@0.12.10";
const UTIL_ESM = "https://esm.sh/@ffmpeg/util@0.12.1";
const CORE_BASE = "https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm";

type FFmpegLike = {
  on: (event: string, cb: (e: { progress: number }) => void) => void;
  load: (opts: { coreURL: string; wasmURL: string }) => Promise<void>;
  writeFile: (name: string, data: Uint8Array) => Promise<void>;
  exec: (args: string[]) => Promise<number>;
  readFile: (name: string) => Promise<Uint8Array>;
  deleteFile: (name: string) => Promise<void>;
};

type Status = "idle" | "loading" | "working" | "done" | "error";

let ffmpegSingleton: FFmpegLike | null = null;

async function getFfmpeg(onProgress: (p: number) => void): Promise<FFmpegLike> {
  if (ffmpegSingleton) return ffmpegSingleton;
  const [ffMod, utilMod] = await Promise.all([
    import(/* webpackIgnore: true */ FFMPEG_ESM) as Promise<{ FFmpeg: new () => FFmpegLike }>,
    import(/* webpackIgnore: true */ UTIL_ESM) as Promise<{
      toBlobURL: (url: string, mime: string) => Promise<string>;
    }>,
  ]);
  const { FFmpeg } = ffMod;
  const { toBlobURL } = utilMod;
  const ff = new FFmpeg();
  ff.on("progress", ({ progress }) => onProgress(Math.min(99, Math.round(progress * 100))));
  await ff.load({
    coreURL: await toBlobURL(`${CORE_BASE}/ffmpeg-core.js`, "text/javascript"),
    wasmURL: await toBlobURL(`${CORE_BASE}/ffmpeg-core.wasm`, "application/wasm"),
  });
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
  const fileRef = useRef<HTMLInputElement>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setOutUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return "";
    });
    setFileName(file.name);
    setProgress(0);
    trackEvent("tool_submit", { location: "tool", tool: slug });

    try {
      setStatus("loading");
      const ff = await getFfmpeg(setProgress);

      setStatus("working");
      const inName = "input";
      const outName = "output.mp3";
      const bytes = new Uint8Array(await file.arrayBuffer());
      await ff.writeFile(inName, bytes);
      // -vn drops video; libmp3lame at quality 2 ≈ 190kbps VBR.
      await ff.exec(["-i", inName, "-vn", "-acodec", "libmp3lame", "-q:a", "2", outName]);
      const data = await ff.readFile(outName);
      await ff.deleteFile(inName).catch(() => {});
      await ff.deleteFile(outName).catch(() => {});

      const blob = new Blob([data.slice().buffer], { type: "audio/mpeg" });
      setOutUrl(URL.createObjectURL(blob));
      setProgress(100);
      setStatus("done");
      trackEvent("tool_result_view", { location: "tool", tool: slug });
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
    return `${base}.mp3`;
  }

  const busy = status === "loading" || status === "working";
  const label =
    status === "loading"
      ? "Loading converter…"
      : status === "working"
        ? `Extracting… ${progress}%`
        : "Choose a video";

  return (
    <div className="relative z-10 w-full text-left">
      <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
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
          {fileName ? `Selected: ${fileName}` : "MP4, MOV, WebM, MKV and more · runs in your browser"}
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
              Audio ready · MP3
            </span>
            <a
              href={outUrl}
              download={downloadName()}
              onClick={() =>
                trackEvent("result_download", {
                  platform: "upload",
                  surface: slug,
                  workflow_mode: "single",
                  format: "mp3",
                  outcome: "succeeded",
                })
              }
              className="rounded-lg border border-iris/50 px-4 py-1.5 text-xs font-medium text-irislight transition-colors hover:bg-iris/[0.08]"
            >
              Download .mp3
            </a>
          </div>
          <audio controls src={outUrl} className="mt-4 w-full" />
          <ToolBridge {...bridge} from={slug} />
        </div>
      )}
    </div>
  );
}
