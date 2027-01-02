import { checkedTrack, matchesTrack } from "@/server/timing";
import type { Segment } from "@/server/srt";
import { inspectReel } from "./instagram";
import { cleanTikTokLink } from "./tiktok-check";

export type ReviewLine = {
  text: string;
  start?: number;
  end?: number;
  label: string;
  note: string;
  draft: string;
  choice: "pending" | "original" | "revision" | "unchanged";
};

export function reviewSource(input: string) {
  const reel = inspectReel(input).url;
  if (reel) return reel;
  const video = cleanTikTokLink(input);
  if (!video) return "";
  const url = new URL(video);
  return url.origin + url.pathname;
}

export function initialLines(text: string, cues?: Segment[]): ReviewLine[] {
  const track = checkedTrack(cues);
  const items: Array<Partial<Segment> & { text: string }> =
    track.length && matchesTrack(text, track)
      ? track
      : text.split(/\r?\n/).filter(s => s.trim()).map(text => ({ text }));
  return items.map(({ text, start, end }, i) => ({
    start, end, text, draft: text, note: "", choice: "unchanged",
    label: i === 0 ? "Opening" : i === items.length - 1 ? "Closing" : "Body",
  }));
}

export function propose(row: ReviewLine, draft: string): ReviewLine {
  if (draft === row.draft) return row;
  return { ...row, draft, choice: draft === row.text ? "unchanged" : "pending" };
}

export function compareLines(rows: ReviewLine[], input: string) {
  const parts = input.replace(/\r\n?/g, "\n").replace(/\n$/, "").split("\n");
  if (parts.length !== rows.length || parts.some(part => !part.trim())) return null;
  return rows.map((row, i) => propose(row, parts[i]));
}

export function finalText(row: ReviewLine) {
  return row.choice === "revision" && row.draft.trim() ? row.draft : row.text;
}

export function reviewExport(source: string, rows: ReviewLine[], format: "csv" | "txt") {
  if (!rows.length || rows.some(row => row.choice === "pending" || !row.draft.trim())) return "";
  if (format === "txt") {
    return [source ? "Source: " + source : "Source URL omitted", ...rows.map((row, i) =>
      ["#"+(i+1)+" · "+row.label+" · "+(row.start === undefined ? "Untimed" : row.start+"–"+row.end+"s"),
       "Transcript: "+row.text,
       row.choice === "revision" ? "Approved revision: "+row.draft : "",
       row.note.trim() ? "Reviewer note: "+row.note : ""].filter(Boolean).join("\n")
    )].join("\n\n");
  }
  function cell(value: string) {
    const safe = /^[\s\uFEFF]*[=+\-@]/u.test(value) ? "'" + value : value;
    return '"' + safe.replaceAll('"', '""') + '"';
  }
  return [
    "source_url,line,start_seconds,end_seconds,section,original,proposal,decision,reviewed,reviewer_note",
    ...rows.map((row, i) => [
      source, String(i+1), String(row.start ?? ""), String(row.end ?? ""), row.label,
      row.text, row.draft, row.choice, finalText(row), row.note,
    ].map(cell).join(",")),
  ].join("\r\n");
}
