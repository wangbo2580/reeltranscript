#!/usr/bin/env node

import { readFileSync, writeFileSync } from "node:fs";
import { analyzeTranscript } from "../src/lib/script-analysis";

type Sample = {
  sample_id: string;
  platform: string;
  url: string;
  language_stratum: string;
};

const args = process.argv.slice(2);
const arg = (name: string, fallback: string) => {
  const index = args.indexOf(`--${name}`);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};
const origin = arg("origin", "https://reeltranscript.com").replace(/\/$/, "");
const manifestPath = arg("manifest", "operations/benchmark/2026-08-01-sample-manifest.json");
const outPath = arg("out", "operations/benchmark/2026-08-01-reeltranscript-results.csv");
const delayMs = Number(arg("delay", "2000"));
const samples = JSON.parse(readFileSync(manifestPath, "utf8")) as Sample[];
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const csv = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;

const rows: Record<string, unknown>[] = [];
const writeCheckpoint = () => {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  writeFileSync(
    outPath,
    [headers.join(","), ...rows.map((row) => headers.map((key) => csv(row[key])).join(","))].join("\n"),
    "utf8",
  );
};
for (const [index, sample] of samples.entries()) {
  const started = Date.now();
  let status = 0;
  let evidenceState = "missing";
  let verdict = "missing";
  let failureStage = "";
  let failureReason = "";
  let durationSec: number | string = "";
  let transcriptChars: number | string = "";
  let language = "";
  let evidenceCoverage: number | string = "";
  let timeToTranscriptMs: number | string = "";
  let timeToUsableBriefMs: number | string = "";
  let errorQuality = "";

  try {
    const response = await fetch(`${origin}/api/transcribe`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ url: sample.url, workflowMode: "batch" }),
      signal: AbortSignal.timeout(180_000),
    });
    status = response.status;
    const body = (await response.json().catch(() => ({}))) as Record<string, unknown>;
    const elapsed = Date.now() - started;
    if (response.ok && typeof body.transcript === "string" && body.transcript.trim()) {
      const analysisStarted = Date.now();
      const segments = Array.isArray(body.timestamps) ? body.timestamps : [];
      const analysis = analyzeTranscript(body.transcript, segments as never[]);
      const resolved = Object.values(analysis).filter((entry) => entry.method !== "unresolved").length;
      evidenceCoverage = Number((resolved / 5).toFixed(2));
      timeToTranscriptMs = elapsed;
      timeToUsableBriefMs = elapsed + (Date.now() - analysisStarted);
      transcriptChars = body.transcript.trim().length;
      durationSec = typeof body.durationSec === "number" ? body.durationSec : "";
      language = typeof body.language === "string" ? body.language : "";
      verdict = "success";
      evidenceState = "verified";
      errorQuality = "not_applicable";
    } else {
      failureStage = typeof body.stage === "string" ? body.stage : "unknown";
      failureReason = typeof body.reason === "string" ? body.reason : `http_${status}`;
      verdict = status === 429 ? "quota_not_reached" : "failed";
      evidenceState = status === 429 ? "partial" : "verified";
      errorQuality = typeof body.error === "string" && body.error.trim() ? "actionable" : "opaque";
    }
  } catch (error) {
    failureStage = "network";
    failureReason = error instanceof Error ? error.message : String(error);
    verdict = "failed";
    evidenceState = "partial";
    errorQuality = "actionable";
  }

  rows.push({
    sample_id: sample.sample_id,
    platform: sample.platform,
    url: sample.url,
    expected_language: sample.language_stratum,
    http_status: status,
    verdict,
    evidence_state: evidenceState,
    failure_stage: failureStage,
    failure_reason: failureReason,
    time_to_transcript_ms: timeToTranscriptMs,
    time_to_usable_brief_ms: timeToUsableBriefMs,
    duration_sec: durationSec,
    detected_language: language,
    transcript_chars: transcriptChars,
    evidence_coverage: evidenceCoverage,
    correction_cost: "missing_manual_review",
    batch_friction: "missing_browser_run",
    export_usefulness: "missing_manual_review",
    error_quality: errorQuality,
  });
  writeCheckpoint();
  console.log(`${index + 1}/${samples.length} ${sample.sample_id} ${verdict} HTTP ${status}`);
  if (index < samples.length - 1) await sleep(delayMs);
}

writeCheckpoint();
console.log(`wrote ${outPath}`);
