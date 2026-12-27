const segmenter = () => new Intl.Segmenter("en", { granularity: "grapheme" });
const stamp = /^(\d{2,5}):([0-5]\d):([0-5]\d),(\d{3})$/;
function millis(value: string) {
  const match = stamp.exec(value);
  return match ? ((+match[1] * 60 + +match[2]) * 60 + +match[3]) * 1000 + +match[4] : NaN;
}

const cjk = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;
const closing = /^[，。！？、：；,.!?;:）】”」』)]/u;
const opening = /[（【“「『(]$/u;
function wrap(chars: string[], width: number) {
  const lines: string[] = [];
  let start = 0;
  while (start < chars.length) {
    let end = Math.min(chars.length, start + width);
    if (end < chars.length) {
      let best = -1;
      let bestScore = -1;
      for (let i = start + 1; i <= end; i++) {
        const left = chars[i - 1], right = chars[i];
        if (!/\s/.test(right) && !cjk.test(left + right)) continue;
        if (opening.test(left) || closing.test(right) || left === " ") continue;
        if (/\d/.test(right) && /[,.]/.test(left)) continue;
        const score = i - start + (closing.test(left) ? width * 0.25 : 0);
        if (score > bestScore) { best = i; bestScore = score; }
      }
      if (best > start) end = best;
      else while (end < chars.length && !/\s/.test(chars[end]) && !cjk.test(chars[end])) end++;
    }
    lines.push(chars.slice(start,end).join(""));
    start = end;
    if (chars[start] === " ") start++;
  }
  return lines;
}

export function reviewSrt(input: string, limit: number, speed: boolean) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw Error("Choose a whole number from 1 to 100.");
  if (input.length > 200000) throw Error("Work in sections of up to 200,000 characters.");
  if (!input.trim()) throw Error("Paste numbered SRT cues or try the example.");
  const split = segmenter();
  const blocks = input.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").trim().split(/\n(?:[ \t]*\n)+/);
  if (blocks.length > 2000) throw Error("Check up to 2,000 cues at once.");
  let lastEnd = 0;
  const rows = blocks.map((block, index) => {
    const [id, clock = "", ...rest] = block.split("\n");
    const parts = clock.split(/[ \t]+-->[ \t]+/);
    const start = millis(parts[0]), end = millis(parts[1] ?? "");
    const before = rest.join("\n");
    const message = "Block " + (index + 1) + " — ";
    if (!/^[1-9]\d{0,8}$/.test(id) || parts.length !== 2 || !(end > start) || before.includes("-->"))
      throw Error(message + "check numbering, blank lines and start/end times (HH:MM:SS,mmm).");
    if (start < lastEnd) throw Error(message + "overlaps or starts out of order. Check the timeline first.");
    lastEnd = end;
    if (!before.trim() || /<[^>]*>|\{\\|[\u0000\uFFFD]/.test(before) || before.length > 4000)
      throw Error(message + "use plain UTF-8 text without styling, up to 4,000 characters per cue.");
    const flat = before.trim().replace(/\s+/g, " ");
    const chars = Array.from(split.segment(flat), x => x.segment);
    const lines = speed ? rest : wrap(chars, limit);
    const ms = end - start;
    const extra = Math.max(0, Math.ceil(chars.length * 1000 / limit) - ms);
    const wide = !speed && lines.some(l => Array.from(split.segment(l)).length > limit);
    return { id, clock, start, end, before, after:lines.join("\n"), ms, count:chars.length,
      cps:chars.length * 1000 / ms, extra, wide, flag:speed ? extra > 0 : wide || lines.length > 2 };
  });
  const output = speed ? ["cue,start_ms,end_ms,characters,duration_ms,cps,target_cps,extra_ms,over_target",
    ...rows.map(r => [r.id,r.start,r.end,r.count,r.ms,r.cps.toFixed(3),limit,r.extra,Number(r.flag)].join(","))]
    .join("\r\n") : rows.map(r=>[r.id,r.clock,r.after].join("\n")).join("\n\n") + "\n";
  return {rows, output};
}
