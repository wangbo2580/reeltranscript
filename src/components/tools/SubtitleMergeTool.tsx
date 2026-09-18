"use client";

import { useRef, useState } from "react";
import { ToolBridge } from "@/components/tools/ToolBridge";
import { trackEvent } from "@/lib/analytics";
import { cuesToSrt, mergeCueTracks, parseSubtitles, type MergeMode } from "@/lib/subtitles";

type Props = {
  bridge: { line: string; ctaLabel: string; ctaHref: string };
};

type LoadedTrack = { id: string; name: string; text: string };

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_TRACKS = 20;

export function SubtitleMergeTool({ bridge }: Props) {
  const [tracks, setTracks] = useState<LoadedTrack[]>([]);
  const [mode, setMode] = useState<MergeMode>("append");
  const [gapSeconds, setGapSeconds] = useState(0);
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  async function onFiles(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.currentTarget.value = "";
    if (files.length > MAX_TRACKS) {
      setError(`Choose no more than ${MAX_TRACKS} SRT files at a time.`);
      setOutput("");
      return;
    }
    const oversized = files.find((file) => file.size > MAX_FILE_BYTES);
    if (oversized) {
      setError(`${oversized.name} is larger than the 5 MB local-processing limit.`);
      setOutput("");
      return;
    }
    const loaded = await Promise.all(
      files.map(async (file, index) => ({
        id: `${file.name}-${file.size}-${file.lastModified}-${index}`,
        name: file.name,
        text: await file.text(),
      })),
    );
    setTracks(loaded);
    setOutput("");
    setError("");
  }

  function moveTrack(index: number, delta: -1 | 1) {
    setTracks((current) => {
      const destination = index + delta;
      if (destination < 0 || destination >= current.length) return current;
      const reordered = [...current];
      [reordered[index], reordered[destination]] = [reordered[destination], reordered[index]];
      return reordered;
    });
    setOutput("");
    setError("");
  }

  function changeMode(nextMode: MergeMode) {
    setMode(nextMode);
    setOutput("");
    setError("");
  }

  function merge() {
    if (tracks.length < 2) {
      setError("Choose at least two valid SRT files to merge.");
      setOutput("");
      return;
    }
    const parsed = tracks.map((track) => parseSubtitles(track.text));
    const invalid = parsed.findIndex((track) => track.length === 0);
    if (invalid >= 0) {
      setError(`${tracks[invalid].name} does not contain valid timed subtitle cues.`);
      setOutput("");
      return;
    }
    const merged = mergeCueTracks(parsed, mode, Math.max(0, gapSeconds) * 1000);
    setError("");
    setOutput(cuesToSrt(merged));
    trackEvent("tool_result_view", {
      location: "tool",
      tool: "merge-srt-files",
      merge_mode: mode,
      source_count: tracks.length,
      outcome: "succeeded",
    });
  }

  function download() {
    if (!output) return;
    const href = URL.createObjectURL(new Blob([output], { type: "text/plain;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = href;
    anchor.download = "merged-subtitles.srt";
    anchor.click();
    URL.revokeObjectURL(href);
    trackEvent("result_download", {
      platform: "upload",
      surface: "merge-srt-files",
      workflow_mode: "batch",
      format: "srt",
      outcome: "succeeded",
    });
  }

  return (
    <div className="relative z-10 w-full text-left">
      <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="inline-flex min-h-11 items-center justify-center rounded-lg border border-irislight/35 bg-iris px-5 text-[15px] font-semibold text-white transition-colors hover:bg-irisdeep"
        >
          Choose 2 or more SRT files
        </button>
        <input ref={fileRef} type="file" accept=".srt,application/x-subrip,text/plain" multiple onChange={onFiles} className="hidden" />

        {tracks.length > 0 ? (
          <ol className="mt-4 grid gap-2 sm:grid-cols-2">
            {tracks.map((track, index) => (
              <li key={track.id} className="flex items-center gap-2 rounded-lg border border-linesub bg-canvas/50 px-3 py-2 text-[13px] text-body">
                <span className="text-irislight">{index + 1}.</span>
                <span className="min-w-0 flex-1 truncate" title={track.name}>{track.name}</span>
                <button type="button" onClick={() => moveTrack(index, -1)} disabled={index === 0} aria-label={`Move ${track.name} earlier`} title="Move earlier" className="h-8 w-8 rounded border border-line text-muted hover:border-iris hover:text-body disabled:cursor-not-allowed disabled:opacity-35">↑</button>
                <button type="button" onClick={() => moveTrack(index, 1)} disabled={index === tracks.length - 1} aria-label={`Move ${track.name} later`} title="Move later" className="h-8 w-8 rounded border border-line text-muted hover:border-iris hover:text-body disabled:cursor-not-allowed disabled:opacity-35">↓</button>
              </li>
            ))}
          </ol>
        ) : null}

        <fieldset className="mt-4">
          <legend className="mb-2 text-xs font-semibold uppercase tracking-[0.07em] text-muted">Merge mode</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className={`cursor-pointer rounded-lg border p-3 ${mode === "append" ? "border-irislight bg-iris/10" : "border-line"}`}>
              <input type="radio" name="merge-mode" value="append" checked={mode === "append"} onChange={() => changeMode("append")} className="sr-only" />
              <span className="block text-sm font-semibold text-ink">Append parts in order</span>
              <span className="mt-1 block text-xs leading-5 text-muted">Move each next track after the previous one ends.</span>
            </label>
            <label className={`cursor-pointer rounded-lg border p-3 ${mode === "interleave" ? "border-irislight bg-iris/10" : "border-line"}`}>
              <input type="radio" name="merge-mode" value="interleave" checked={mode === "interleave"} onChange={() => changeMode("interleave")} className="sr-only" />
              <span className="block text-sm font-semibold text-ink">Keep the shared timeline</span>
              <span className="mt-1 block text-xs leading-5 text-muted">Sort existing timecodes for parallel or bilingual tracks.</span>
            </label>
          </div>
        </fieldset>

        {mode === "append" ? (
          <label className="mt-4 block text-sm text-body">
            Gap between parts (seconds)
            <input type="number" min="0" step="0.1" value={gapSeconds} onChange={(event) => { setGapSeconds(Number(event.target.value) || 0); setOutput(""); setError(""); }} className="mt-2 block min-h-10 w-40 rounded-lg border border-line bg-canvas px-3 text-body outline-none focus:border-iris" />
          </label>
        ) : null}

        <button type="button" onClick={merge} className="mt-4 inline-flex min-h-10 items-center justify-center rounded-lg border border-line px-5 text-sm font-semibold text-body hover:border-iris">
          Merge SRT Files
        </button>
      </div>

      {error ? <p className="mt-3 text-sm text-red-400" role="alert">{error}</p> : null}
      {output ? (
        <div className="mt-4 rounded-xl border border-line bg-surface p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <span className="text-xs font-semibold uppercase tracking-[0.07em] text-irislight">Merged SRT ready</span>
            <button type="button" onClick={download} className="rounded-lg border border-iris/50 px-3 py-1.5 text-xs font-medium text-irislight hover:bg-iris/[0.08]">Download .srt</button>
          </div>
          <textarea value={output} onChange={(event) => setOutput(event.target.value)} rows={11} className="max-h-80 w-full resize-y rounded-lg border border-linesub bg-canvas px-3 py-2.5 font-mono text-[13px] leading-[1.6] text-body outline-none focus:border-iris" />
          <ToolBridge {...bridge} from="merge-srt-files" />
        </div>
      ) : null}
    </div>
  );
}
