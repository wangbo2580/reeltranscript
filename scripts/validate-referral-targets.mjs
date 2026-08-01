#!/usr/bin/env node

import { readFileSync, writeFileSync } from "node:fs";

const source = process.argv[2] ?? "operations/distribution/referral-targets-source.json";
const output = process.argv[3] ?? "operations/distribution/referral-targets-30.csv";
const targets = JSON.parse(readFileSync(source, "utf8"));
const quote = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;

async function probe(url) {
  const started = Date.now();
  try {
    const response = await fetch(url, {
      redirect: "follow",
      signal: AbortSignal.timeout(20_000),
      headers: { "user-agent": "ReelTranscript-operations-audit/1.0" },
    });
    return {
      http_status: response.status,
      final_url: response.url,
      reachable: response.status >= 200 && response.status < 400,
      latency_ms: Date.now() - started,
    };
  } catch (error) {
    return {
      http_status: 0,
      final_url: "",
      reachable: false,
      latency_ms: Date.now() - started,
      probe_error: error instanceof Error ? error.message : String(error),
    };
  }
}

const results = [];
for (let index = 0; index < targets.length; index += 5) {
  const batch = targets.slice(index, index + 5);
  const probes = await Promise.all(batch.map((target) => probe(target.submission_entry)));
  for (let offset = 0; offset < batch.length; offset += 1) {
    const target = batch[offset];
    const probeResult = probes[offset];
    const accessBoundary =
      target.domain === "easywithai.com" ? "paid_listing_waiting_authorization" :
      target.domain === "toolpilot.ai" ? "reciprocal_link_decision_required" :
      target.domain === "futuretools.io" ? "captcha_do_not_bypass" :
      ["reddit.com", "github.com", "producthunt.com", "news.ycombinator.com", "indiehackers.com", "dzone.com"].includes(target.domain) ? "account_required_no_external_action" :
      "manual_submission_no_external_action";
    results.push({
      id: index + offset + 1,
      ...target,
      utm_url: `${target.landing_page}?utm_source=${target.domain.replace(/[^a-z0-9]+/gi, "_").replace(/^_|_$/g, "")}&utm_medium=${target.kind.includes("directory") ? "directory" : target.kind.includes("editorial") ? "referral" : target.kind.includes("community") ? "community" : "backlink"}&utm_campaign=launch_reeltranscript_202608&utm_content=${target.kind.replace(/[^a-z0-9]+/gi, "_").replace(/^_|_$/g, "")}`,
      validation_status: probeResult.reachable ? "verified" : "partial",
      submission_status: "not_submitted",
      access_boundary: accessBoundary,
      checked_at: "2026-08-01",
      ...probeResult,
    });
    console.log(`${index + offset + 1}/30 ${target.domain} HTTP ${probeResult.http_status}`);
  }
}

const headers = Object.keys(results[0]);
writeFileSync(output, [headers.join(","), ...results.map((row) => headers.map((header) => quote(row[header])).join(","))].join("\n"), "utf8");
const utmOutput = output.replace(/referral-targets-30\.csv$/, "utm-links.csv");
const utmHeaders = ["domain", "landing_page", "utm_url", "kind", "submission_status"];
writeFileSync(utmOutput, [utmHeaders.join(","), ...results.map((row) => utmHeaders.map((header) => quote(row[header])).join(","))].join("\n"), "utf8");
console.log(`wrote ${output}`);
console.log(`wrote ${utmOutput}`);
