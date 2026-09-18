// Client-side subtitle parsing/formatting — pure functions, no deps.
// Powers the /tools/srt-to-txt, /tools/vtt-to-srt, /tools/srt-editor funnel tools.
// Everything runs in the browser; nothing is uploaded.

export type Cue = {
  index: number;
  startMs: number;
  endMs: number;
  text: string;
};

/** Parse "00:01:02,500" (SRT) or "00:01:02.500" (VTT) → milliseconds. */
function timeToMs(value: string): number {
  const m = value.trim().match(/(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})/);
  if (!m) {
    // mm:ss.mmm fallback (VTT allows 2-field timestamps)
    const m2 = value.trim().match(/(\d{1,2}):(\d{2})[,.](\d{1,3})/);
    if (!m2) return 0;
    return (Number(m2[1]) * 60 + Number(m2[2])) * 1000 + Number(m2[3].padEnd(3, "0"));
  }
  return (
    (Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3])) * 1000 +
    Number(m[4].padEnd(3, "0"))
  );
}

function pad(n: number, len = 2): string {
  return String(n).padStart(len, "0");
}

/** milliseconds → "00:01:02,500" (SRT comma) or "00:01:02.500" (VTT dot). */
export function msToTime(ms: number, sep: "," | "." = ","): string {
  const clamped = Math.max(0, Math.round(ms));
  const h = Math.floor(clamped / 3600000);
  const m = Math.floor((clamped % 3600000) / 60000);
  const s = Math.floor((clamped % 60000) / 1000);
  const millis = clamped % 1000;
  return `${pad(h)}:${pad(m)}:${pad(s)}${sep}${pad(millis, 3)}`;
}

const TIME_LINE = /(\d{1,2}:\d{2}(?::\d{2})?[,.]\d{1,3})\s*-->\s*(\d{1,2}:\d{2}(?::\d{2})?[,.]\d{1,3})/;

/** Parse SRT or WebVTT into cues. Tolerant of blank lines, BOM, and VTT headers. */
export function parseSubtitles(raw: string): Cue[] {
  const text = raw.replace(/^﻿/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const blocks = text.split(/\n{2,}/);
  const cues: Cue[] = [];
  let index = 1;

  for (const block of blocks) {
    const lines = block.split("\n").filter((l) => l.trim() !== "");
    if (lines.length === 0) continue;
    if (/^WEBVTT/i.test(lines[0])) continue; // VTT header block

    const timeLineIdx = lines.findIndex((l) => TIME_LINE.test(l));
    if (timeLineIdx === -1) continue; // not a cue (NOTE / STYLE / stray text)

    const m = lines[timeLineIdx].match(TIME_LINE);
    if (!m) continue;
    const body = lines
      .slice(timeLineIdx + 1)
      .join("\n")
      .trim();

    const startMs = timeToMs(m[1]);
    const endMs = timeToMs(m[2]);
    if (endMs <= startMs) continue;

    cues.push({
      index: index++,
      startMs,
      endMs,
      text: body,
    });
  }

  return cues;
}

/** Cues → plain text (strips timecodes + indices). One cue per line, blank line between paragraphs optional. */
export function cuesToPlainText(cues: Cue[], joinAsParagraph = false): string {
  const lines = cues.map((c) => c.text.replace(/\n/g, " ").trim()).filter(Boolean);
  return joinAsParagraph ? lines.join(" ") : lines.join("\n");
}

export function cuesToSrt(cues: Cue[]): string {
  return (
    cues
      .map(
        (c, i) =>
          `${i + 1}\n${msToTime(c.startMs, ",")} --> ${msToTime(c.endMs, ",")}\n${c.text}`,
      )
      .join("\n\n") + "\n"
  );
}

export function cuesToVtt(cues: Cue[]): string {
  return (
    "WEBVTT\n\n" +
    cues
      .map((c) => `${msToTime(c.startMs, ".")} --> ${msToTime(c.endMs, ".")}\n${c.text}`)
      .join("\n\n") +
    "\n"
  );
}

/** Shift every cue by deltaMs (can be negative). Clamps at 0. */
export function shiftCues(cues: Cue[], deltaMs: number): Cue[] {
  const earliestStart = cues.reduce(
    (earliest, cue) => Math.min(earliest, cue.startMs),
    Number.POSITIVE_INFINITY,
  );
  const safeDelta = Number.isFinite(earliestStart)
    ? Math.max(Math.round(deltaMs), -earliestStart)
    : Math.round(deltaMs);
  return cues.map((c) => ({
    ...c,
    startMs: c.startMs + safeDelta,
    endMs: c.endMs + safeDelta,
  }));
}

export type MergeMode = "append" | "interleave";

/** Merge several subtitle tracks and rebuild cue numbering. */
export function mergeCueTracks(
  tracks: Cue[][],
  mode: MergeMode,
  gapMs = 0,
): Cue[] {
  const validTracks = tracks.filter((track) => track.length > 0);
  if (validTracks.length === 0) return [];

  const merged: Cue[] = [];
  let cursorMs: number | null = null;
  const safeGapMs = Math.max(0, Math.round(gapMs));

  for (const track of validTracks) {
    if (mode === "interleave") {
      merged.push(...track.map((cue) => ({ ...cue })));
      continue;
    }

    const firstStart = Math.min(...track.map((cue) => cue.startMs));
    const offset: number = cursorMs === null ? 0 : cursorMs - firstStart;
    const shifted: Cue[] = track.map((cue): Cue => ({
      ...cue,
      startMs: cue.startMs + offset,
      endMs: cue.endMs + offset,
    }));
    merged.push(...shifted);
    cursorMs = Math.max(...shifted.map((cue) => cue.endMs)) + safeGapMs;
  }

  return merged
    .sort((a, b) => a.startMs - b.startMs || a.endMs - b.endMs)
    .map((cue, index) => ({ ...cue, index: index + 1 }));
}

const STANDALONE_TIMESTAMP = /^\s*(?:\[|\()?\d{1,2}:\d{2}(?::\d{2})?(?:[,.]\d{1,3})?(?:\]|\))?\s*(?:[-–—|:]\s*)?/;
const ARROW_TIMESTAMP = /^\s*\d{1,2}:\d{2}(?::\d{2})?[,.]\d{1,3}\s*-->\s*\d{1,2}:\d{2}(?::\d{2})?[,.]\d{1,3}.*$/;

/** Remove common transcript/subtitle timestamps while preserving readable text. */
export function stripTranscriptTimestamps(raw: string): string {
  const normalized = raw.replace(/^﻿/, "").replace(/\r\n?/g, "\n").trim();
  if (!normalized) return "";

  const lines = normalized.split("\n").map((line) => line.trim());
  const cleaned: string[] = [];

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (!line || /^WEBVTT(?:\s|$)/i.test(line) || ARROW_TIMESTAMP.test(line)) continue;

    // An SRT cue number is only structural when the next non-empty line is a time range.
    // Numeric-only transcript content (prices, counts, answers) must remain intact.
    if (/^\d+$/.test(line)) {
      const nextNonEmpty = lines.slice(index + 1).find(Boolean) ?? "";
      if (ARROW_TIMESTAMP.test(nextNonEmpty)) continue;
    }

    const withoutTimestamp = line.replace(STANDALONE_TIMESTAMP, "").trim();
    if (withoutTimestamp) cleaned.push(withoutTimestamp);
  }

  return cleaned.join("\n");
}
