import { reviewSrt } from "./cue-review";

function track(input: string, label: string) {
  try { return reviewSrt(input, 20, true).rows; }
  catch (err) { throw Error(label + " — " + (err as Error).message); }
}

export function pairTracks(original: string, translated: string) {
  const a = track(original, "Original"), b = track(translated, "Translation");
  if (a.length !== b.length)
    throw Error("Found " + a.length + " original and " + b.length + " translated cues. Restore missing lines or split and align both tracks before pairing.");
  return a.map((cue, i) => {
    const other = b[i];
    if (cue.end <= other.start || cue.start >= other.end)
      throw Error("Block " + (i + 1) + " has no shared time. Check the cut or correct the offset.");
    if (b[i-1]?.end > cue.start || b[i+1]?.start < cue.end)
      throw Error("Block " + (i + 1) + " overlaps multiple translations. Align the cue boundaries first.");
    return { clock:cue.clock, targetClock:other.clock, source:cue.before.trim(), target:other.before.trim(),
      shifted:cue.start !== other.start || cue.end !== other.end };
  });
}
export function pairedSrt(rows: ReturnType<typeof pairTracks>, reverse: boolean, approved: boolean) {
  if (!approved && rows.some(row => row.shifted)) throw Error("Review timing differences first.");
  return rows.map(({source,target,clock},i) =>
    [String(i+1),clock,...(reverse ? [target,source] : [source,target]).map(t=>t.replace(/\n/g,"\r\n"))].join("\r\n")
  ).join("\r\n\r\n") + "\r\n";
}
