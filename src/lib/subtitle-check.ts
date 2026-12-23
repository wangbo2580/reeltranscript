export type Issue = { line: number; code: keyof typeof advice; other?: number };
export const advice = {
  header: "Put WEBVTT on line 1 and leave a blank line before the first cue.",
  timing: "Use start --> end with valid minutes, seconds and three millisecond digits.",
  separator: "Use a comma before milliseconds in SRT and a dot in VTT.",
  duration: "Set the end later than the start.",
  empty: "Add visible caption text or remove this cue.",
  number: "Use a positive SRT cue number on its own line.",
  sequence: "Check skipped, repeated or reversed SRT cue numbers.",
  order: "Move this cue after earlier start times.",
  overlap: "Check the overlapping time range. Keep it only if simultaneous speech is intentional.",
  gap: "Insert a blank line before this cue.",
  missing: "Add a timing line for this block or remove stray text.",
  none: "No timed cues found. Paste subtitle text with timestamps.",
} as const;

function clock(token: string, vtt: boolean) {
  const match = /^(?:(\d{2,6}):)?([0-5]\d):([0-5]\d)([.,])(\d{3})$/.exec(token);
  if (!match || (!vtt && !match[1])) return null;
  const ms =
    ((Number(match[1] || "0") * 60 + Number(match[2])) * 60 + Number(match[3])) * 1000 + Number(match[5]);
  return { ms, wrong: match[4] !== (vtt ? "." : ",") };
}

export function inspectSubtitles(text: string, format: "auto" | "srt" | "vtt" = "auto") {
  const lines = text
    .replace(/^\uFEFF/, "")
    .replace(/\r\n?/g, "\n")
    .split("\n");
  const header = /^WEBVTT(?:[ \t].*)?$/.test(lines[0]);
  const vtt = format === "vtt" || (format === "auto" && header);
  const issues: Issue[] = [];
  let previous: { start: number; line: number } | undefined;
  const intervals: { start: number; end: number; line: number }[] = [];
  let count = 0,
    valid = 0,
    expected = 1;
  const add = (line: number, code: Issue["code"], other?: number) => issues.push({ line, code, other });
  if (vtt && (!header || lines[0].includes("-->") || lines[1]?.trim())) add(1, "header");
  const timingLike = (s: string) => s.includes("-->") || /^\d{1,6}:\d{2}[:.,]\S*\s*[-=→]/u.test(s);
  let i = vtt && header ? 1 : 0;
  while (i < lines.length) {
    if (!lines[i].trim()) {
      i++;
      continue;
    }
    const start = i;
    while (i < lines.length && lines[i].trim()) i++;
    if (vtt && /^(NOTE(?:[ \t]|$)|STYLE$|REGION$)/.test(lines[start])) continue;
    const times: number[] = [];
    for (let j = start; j < i; j++) if (timingLike(lines[j])) times.push(j);
    if (!times.length) {
      add(start + 1, "missing");
      continue;
    }
    for (let t = 0; t < times.length; t++) {
      const at = times[t],
        line = at + 1;
      const id = at > start && /^\d+$/.test(lines[at - 1].trim());
      count++;
      if (t) add(id ? at : line, "gap");
      if (!t && at - start > 1) add(start + 1, "missing");
      if (!vtt) {
        const n = id ? Number(lines[at - 1].trim()) : 0;
        if (!Number.isSafeInteger(n) || n <= 0) add(id ? at : line, "number");
        else {
          if (n !== expected) add(at, "sequence");
          expected = n + 1;
        }
      }
      let until = times[t + 1] ?? i;
      if (until < i && until > at + 1 && /^\d+$/.test(lines[until - 1].trim())) until--;
      const caption = lines
        .slice(at + 1, until)
        .join(" ")
        .replace(/<[^<>]*>/g, "")
        .trim();
      if (!caption) add(line, "empty");
      const parts = /^(\S+)[ \t]+-->[ \t]+(\S+)(?:[ \t]+(.+))?$/.exec(lines[at].trim());
      if (
        !parts ||
        (parts[3] &&
          (!vtt ||
            !parts[3].split(/\s+/).every((v) => /^(line|position|size|align|vertical|region):\S+$/.test(v))))
      ) {
        add(line, "timing");
        continue;
      }
      const from = clock(parts[1], vtt),
        to = clock(parts[2], vtt);
      if (!from || !to) {
        add(line, "timing");
        continue;
      }
      if (from.wrong || to.wrong) add(line, "separator");
      if (to.ms <= from.ms) {
        add(line, "duration");
        continue;
      }
      valid++;
      if (previous && from.ms < previous.start) add(line, "order", previous.line);
      previous = { start: from.ms, line };
      intervals.push({ start: from.ms, end: to.ms, line });
    }
  }
  let active: (typeof intervals)[number] | undefined;
  for (const interval of intervals.sort((a, b) => a.start - b.start)) {
    if (active && interval.start < active.end) add(interval.line, "overlap", active.line);
    if (!active || interval.end > active.end) active = interval;
  }
  if (!count) add(1, "none");
  return { format: vtt ? "VTT" : "SRT", count, valid, issues: issues.sort((a, b) => a.line - b.line) };
}

// Fixed labels and numeric line references only. Never echo untrusted subtitle cells.
export function issueCsv(issues: Issue[]) {
  return [
    "Line,Check,Related line,What to review",
    ...issues.map((i) => [i.line, i.code, i.other ?? "", '"' + advice[i.code] + '"'].join(",")),
  ].join("\r\n");
}
