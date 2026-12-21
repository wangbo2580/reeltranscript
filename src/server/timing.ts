import { normalizeSegments, type Segment } from "./srt";

// Reject the whole track rather than dropping a bad cue and selling a partial export.
export function checkedTrack(value: unknown, duration = 3600): Segment[] {
  if (!Array.isArray(value) || !value.length || value.length > 2000) return [];
  const segments = normalizeSegments(value);
  if (segments.length !== value.length) return [];
  let previous = 0;
  for (const { start, end, text } of segments) {
    const begin = Math.round(start * 1000);
    const finish = Math.round(end * 1000);
    if (begin < previous || finish <= begin || end > duration + 0.05 ||
        (finish - begin < 500 && text.replace(/\s/g, "").length > 10)) return [];
    previous = finish;
  }
  return segments.map(({start, end, text}) => ({
    start: Math.round(start * 1000) / 1000, end: Math.round(end * 1000) / 1000, text,
  }));
}

export function matchesTrack(text: string, segments: Segment[]): boolean {
  const compact = (s: string) => s.normalize("NFKC").replace(/[\s\p{P}]/gu, "");
  return compact(text) === compact(segments.map(s => s.text).join(""));
}
