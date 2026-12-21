import type { ScriptAnalysis, ScriptEvidence, ScriptSectionKey } from "@/lib/script-analysis";
import { formatTimestamp } from "@/lib/time";

export type BatchReportRow = {
  url: string;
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
  return `${evidence.text}${time ? ` [${time}; ${method}]` : ` [${method}]`}`;
}

function markdownCell(value: string): string {
  return value.replaceAll("|", "\\|").replaceAll("\n", " ");
}

export function buildEvidenceCsv(rows: BatchReportRow[]): string {
  const header = [
    "source_url",
    "status",
    "error",
    "language",
    ...SECTION_KEYS.flatMap((key) => [`${key}_text`, `${key}_timestamp`, `${key}_evidence_state`]),
    "transcript",
  ];
  const lines = rows.map((row) => {
    const values = [row.url, row.status, row.error ?? "", row.language ?? ""];
    for (const key of SECTION_KEYS) {
      const evidence = row.analysis?.[key];
      values.push(evidence?.text ?? "", evidenceTime(evidence), evidence?.method ?? "missing");
    }
    values.push(row.transcript ?? "");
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
  const matched = completed.reduce(
    (sum, row) => sum + Object.values(row.analysis!).filter((item) => item.method !== "unresolved").length,
    0,
  );
  const coverage = completed.length
    ? Math.round((matched / (completed.length * SECTION_KEYS.length)) * 100)
    : 0;
  const lines = [
    `# ${title}`,
    "",
    "## Audit summary",
    "",
    `- Sources submitted: ${rows.length}`,
    `- Completed: ${completed.length}`,
    `- Failed or unavailable: ${failed.length}`,
    `- Evidence coverage: ${coverage}% of the five review fields`,
    `- Repeated hook terms: ${repeatedHookTerms.length ? repeatedHookTerms.join(", ") : "none found in at least two hooks"}`,
    ...(tags.length ? [`- Project tags: ${tags.join(", ")}`] : []),
    "",
    "## Evidence matrix",
    "",
    "| Source | Hook | Audience pain | Offer / solution | Proof | CTA |",
    "|---|---|---|---|---|---|",
    ...completed.map((row) =>
      [
        `[Open source](${row.url})`,
        evidenceCell(row.analysis!.hook),
        evidenceCell(row.analysis!.problem),
        evidenceCell(row.analysis!.solution),
        evidenceCell(row.analysis!.proof),
        evidenceCell(row.analysis!.cta),
      ]
        .map(markdownCell)
        .join(" | ")
        .replace(/^/, "| ")
        .concat(" |"),
    ),
    "",
    "## Failed or unavailable sources",
    "",
    ...(failed.length
      ? failed.map((row) => `- ${row.url} — ${row.error || "No result returned"}`)
      : ["- None"]),
    "",
    "## Evidence boundary",
    "",
    "Each field is a rule-based draft linked to the available transcript timestamp. Manually reviewed fields are marked. Missing evidence remains explicit. This report does not claim that a video performed well or that any script element caused performance.",
  ];
  return lines.join("\n");
}
