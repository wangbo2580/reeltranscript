import type { ScriptAnalysis, ScriptEvidence, ScriptSectionKey } from "@/lib/script-analysis";
import { formatTimestamp } from "@/lib/time";

export type BatchReportRow = {
  url: string;
  collected?: string;
  status: "queued" | "working" | "done" | "error";
  transcript?: string;
  language?: string;
  analysis?: ScriptAnalysis;
  error?: string;
};

const SECTION_KEYS: ScriptSectionKey[] = ["hook", "problem", "solution", "proof", "cta"];

function csvCell(value: string): string {
  if (/^[\s\uFEFF]*[=+@-]/u.test(value)) value = "'" + value;
  return `"${value.replaceAll('"', '""')}"`;
}
function evidenceTime(evidence: ScriptEvidence | undefined): string {
  return typeof evidence?.start === "number" ? formatTimestamp(evidence.start) : "";
}

function evidenceCell(evidence: ScriptEvidence | undefined): string {
  if (!evidence) return "Not available";
  const time = evidenceTime(evidence);
  const method = evidence.method === "manual" ? "manually reviewed" : evidence.method;
  return `${markdownCell(evidence.text)}${time ? ` [${time}; ${method}]` : ` [${method}]`}`;
}

function markdownCell(value: string): string {
  return value.replace(/[\r\n]+/g, " ").replace(/[\\|\x60*_{}[\]<>!~]/g, "\\$&");
}

function sourceLink(url: string) {
  try {
    const source = new URL(url);
    if (source.protocol === "https:") {
      return "[Open source](" + source.href.replace(/[()|]/g, char => "%" + char.charCodeAt(0).toString(16)) + ")";
    }
  } catch { /* Show invalid entries as text. */ }
  return markdownCell(url);
}

export function buildEvidenceCsv(rows: BatchReportRow[]): string {
  const header = [
    "source_url",
    "status",
    "error",
    "language",
    ...SECTION_KEYS.flatMap((key) => [`${key}_text`, `${key}_timestamp`, `${key}_evidence_state`]),
    "transcript",
    "collected_at_utc",
    ...SECTION_KEYS.flatMap((key) => [key + "_segment_number", key + "_end_seconds"]),
  ];
  const lines = rows.map((row) => {
    const values = [row.url, row.status, row.error ?? "", row.language ?? ""];
    for (const key of SECTION_KEYS) {
      const evidence = row.analysis?.[key];
      values.push(evidence?.text ?? "", evidenceTime(evidence), evidence?.method ?? "missing");
    }
    values.push(row.transcript ?? "", row.collected ?? "");
    for (const key of SECTION_KEYS) {
      const item = row.analysis?.[key];
      values.push(item?.segmentIndex == null ? "" : String(item.segmentIndex + 1), String(item?.end ?? ""));
    }
    return values.map(csvCell).join(",");
  });
  return [header.join(","), ...lines].join("\n");
}

export function buildEvidenceMarkdown({
  rows,
  title,
  tags,
  repeatedHookTerms,
}: {
  rows: BatchReportRow[];
  title: string;
  tags: string[];
  repeatedHookTerms: string[];
}): string {
  const completed = rows.filter((row) => row.status === "done" && row.analysis && row.transcript);
  const failed = rows.filter((row) => row.status === "error");
  const pending = rows.filter(row => !completed.includes(row) && row.status !== "error");
  const matched = completed.reduce(
    (sum, row) => sum + Object.values(row.analysis!).filter((item) => item.method !== "unresolved").length,
    0,
  );
  const coverage = completed.length
    ? Math.round((matched / (completed.length * SECTION_KEYS.length)) * 100)
    : 0;
  const lines = [
    `# ${markdownCell(title)}`,
    "",
    "## Audit summary",
    "",
    `- Sources submitted: ${rows.length}`,
    `- Completed: ${completed.length}`,
    `- Failed or unavailable: ${failed.length}`,
    `- Pending or incomplete: ${pending.length}`,
    `- Evidence coverage: ${coverage}% of the five review fields`,
    `- Repeated hook terms: ${repeatedHookTerms.length ? repeatedHookTerms.map(markdownCell).join(", ") : "none found in at least two hooks"}`,
    ...(tags.length ? [`- Project tags: ${tags.map(markdownCell).join(", ")}`] : []),
    "",
    "## Evidence matrix",
    "",
    "Times in the source column record collection in UTC, not publication. Segment numbers in the CSV start at one.",
    "",
    "| Source | Hook | Audience pain | Offer / solution | Proof | CTA |",
    "|---|---|---|---|---|---|",
    ...completed.map((row) =>
      [
        sourceLink(row.url) + " · " + markdownCell(row.collected || "collection time unavailable"),
        evidenceCell(row.analysis!.hook),
        evidenceCell(row.analysis!.problem),
        evidenceCell(row.analysis!.solution),
        evidenceCell(row.analysis!.proof),
        evidenceCell(row.analysis!.cta),
      ]
        .join(" | ")
        .replace(/^/, "| ")
        .concat(" |"),
    ),
    "",
    "## Failed or unavailable sources",
    "",
    ...(failed.length
      ? failed.map((row) => `- ${sourceLink(row.url)} — ${markdownCell(row.error || "No result returned")}`)
      : ["- None"]),
    "",
    ...pending.map(row => "- Pending or incomplete · " + sourceLink(row.url)),
    "",
    "## Evidence boundary",
    "",
    "Each field is a rule-based draft linked to the available transcript timestamp. Manually reviewed fields are marked. Missing evidence remains explicit. This report does not claim that a video performed well or that any script element caused performance.",
  ];
  return lines.join("\n");
}
