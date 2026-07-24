// Convert timestamped transcript segments into a .srt subtitle file.
// Timestamps are in seconds (FunASR returns ms; the funasr client converts).

export type Segment = { start: number; end: number; text: string };

export function normalizeSegments(value: unknown): Segment[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is Segment => {
      if (!item || typeof item !== "object") return false;
      const segment = item as Partial<Segment>;
      return (
        typeof segment.start === "number" &&
        Number.isFinite(segment.start) &&
        segment.start >= 0 &&
        typeof segment.end === "number" &&
        Number.isFinite(segment.end) &&
        segment.end >= segment.start &&
        typeof segment.text === "string" &&
        segment.text.trim().length > 0 &&
        segment.text.length <= 2_000
      );
    })
    .slice(0, 2_000);
}

function srtTime(seconds: number): string {
  const ms = Math.max(0, Math.round(seconds * 1000));
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  const millis = ms % 1000;
  const pad = (n: number, w = 2) => String(n).padStart(w, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)},${pad(millis, 3)}`;
}

function vttTime(seconds: number): string {
  return srtTime(seconds).replace(",", ".");
}

export function segmentsToSrt(segments: Segment[]): string {
  return segments
    .map((seg, i) => {
      const text = seg.text.trim();
      return `${i + 1}\n${srtTime(seg.start)} --> ${srtTime(seg.end)}\n${text}\n`;
    })
    .join("\n");
}

export function segmentsToVtt(segments: Segment[]): string {
  const cues = segments
    .map((segment) => {
      const text = segment.text.trim();
      return `${vttTime(segment.start)} --> ${vttTime(segment.end)}\n${text}`;
    })
    .join("\n\n");

  return `WEBVTT\n\n${cues}\n`;
}
