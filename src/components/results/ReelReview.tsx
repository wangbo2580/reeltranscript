import type { Segment } from "@/server/srt";

export function ReelReview({ cues, duration }: { cues: Segment[]; duration?: number }) {
  const first = cues[0];
  const last = cues.at(-1);
  if (!first || !last) return null;
  return (
    <section className="mb-4 rounded-xl border border-iris/30 bg-overlay p-4 text-left text-sm text-body">
      <h2 className="font-bold text-ink">Check the opening and closing words</h2>
      <p className="my-2 text-xs text-irislight">
        {cues.length} timed {cues.length === 1 ? "cue" : "cues"} · Clip duration {duration ? duration.toFixed(2) + "s" : "unknown"}
      </p>
      <dl className="grid gap-3 sm:grid-cols-2">
        {[first, last].map((cue, i) => (
          <div className="min-w-0" key={i}>
            <dt className="text-xs text-muted">{i ? "Last" : "First"} · {cue.start.toFixed(2)}–{cue.end.toFixed(2)}s</dt>
            <dd className="[overflow-wrap:anywhere]">{cue.text}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-xs leading-5 text-muted">
        {duration && duration - last.end > 1
          ? "Listen to the final " + (duration - last.end).toFixed(1) + "s for speech after the last cue. "
          : "Listen once for any speech outside these cues. "}
        Use SRT for an editing timeline or VTT for web playback. Keep TXT if the words need work.
      </p>
    </section>
  );
}
