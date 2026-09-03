import { cuesToSrt, cuesToVtt, type Cue } from "@/lib/subtitles";

export type TimedTranscriptSegment = {
  start: number;
  end: number;
  text: string;
};

export function transcriptSegmentsToCues(segments: TimedTranscriptSegment[]): Cue[] {
  return segments
    .filter(
      (segment) =>
        Number.isFinite(segment.start) &&
        Number.isFinite(segment.end) &&
        segment.start >= 0 &&
        segment.end > segment.start &&
        segment.text.trim().length > 0,
    )
    .map((segment, index) => ({
      index: index + 1,
      startMs: Math.round(segment.start * 1000),
      endMs: Math.round(segment.end * 1000),
      text: segment.text.trim(),
    }));
}

export function transcriptSegmentsToSubtitle(
  segments: TimedTranscriptSegment[],
  format: "srt" | "vtt",
): string {
  const cues = transcriptSegmentsToCues(segments);
  return format === "srt" ? cuesToSrt(cues) : cuesToVtt(cues);
}
