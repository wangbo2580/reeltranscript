#!/usr/bin/env node
// Resolver smoke test — measures the real-URL success rate that gates indexing
// (see productList/reeltranscript/00, decision A7: >= 90% before we drop noindex).
//
//   node scripts/resolver-smoke.mjs --file scripts/urls-instagram.txt
//   node scripts/resolver-smoke.mjs --file scripts/urls-instagram.txt --origin <isolated-test-origin> --allow-billable-asr --max-requests 3 --out <new-output-file>
//
// Notes
//  - Default mode only validates the fixture; it makes no network requests.
//  - Live mode hits /api/transcribe and can consume resolver/ASR quota. Use a
//    controlled test origin, never relax production access to run this script.
//  - Lines marked EXPECT_FAIL in the URL file are scored separately: they are
//    supposed to fail, and are checked for a clean error rather than a 500.

import { existsSync, readFileSync, writeFileSync } from "node:fs";

const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};

const ORIGIN = arg("origin", "https://reeltranscript.com").replace(/\/$/, "");
const FILE = arg("file", "scripts/urls-instagram.txt");
const DELAY_MS = Number(arg("delay", "3000"));
const OUT = arg("out", "scripts/resolver-smoke-results.csv");

const urls = readFileSync(FILE, "utf8")
  .split(/\r?\n/)
  .map((l) => l.trim())
  .filter((l) => l && !l.startsWith("#"));

// The invalid-shortcode probe is expected to fail cleanly.
const EXPECT_FAIL = new Set(urls.filter((u) => /\/ZZZZZZZZZZZ$/.test(u)));
const malformed = urls.filter((value) => {
  try {
    const parsed = new URL(value);
    return !["http:", "https:"].includes(parsed.protocol) ||
      !["instagram.com", "www.instagram.com"].includes(parsed.hostname) ||
      !/^\/(reel|p)\/[A-Za-z0-9_-]+\/?$/.test(parsed.pathname);
  } catch {
    return true;
  }
});
if (malformed.length > 0 || new Set(urls).size !== urls.length) {
  console.error(`Fixture invalid: malformed=${malformed.length}, duplicate=${urls.length - new Set(urls).size}`);
  process.exit(1);
}

const live = args.includes("--allow-billable-asr");
if (!live) {
  console.log(`DRY RUN: ${urls.length} unique Instagram URL shapes, ${EXPECT_FAIL.size} expected-fail probe; 0 network requests.`);
  console.log("Full resolver + ASR reliability remains unverified. Live mode requires explicit billing and request caps.");
  process.exit(0);
}
const maxRequests = Number(arg("max-requests", ""));
if (!Number.isSafeInteger(maxRequests) || maxRequests < 1 || maxRequests > urls.length ||
    !Number.isSafeInteger(DELAY_MS) || DELAY_MS < 0 || !args.includes("--out") || existsSync(OUT)) {
  console.error("Live mode requires --max-requests 1..fixture-size and --out pointing to a new file.");
  process.exit(1);
}
let parsedOrigin;
try {
  parsedOrigin = new URL(ORIGIN);
} catch {
  console.error("--origin must be an absolute URL for an isolated test environment.");
  process.exit(1);
}
if (!(["https:", "http:"].includes(parsedOrigin.protocol)) ||
    ["reeltranscript.com", "www.reeltranscript.com"].includes(parsedOrigin.hostname)) {
  console.error("Run billable probes only on an isolated test origin; do not relax production access.");
  process.exit(1);
}
const selectedUrls = urls.slice(0, maxRequests);

// Plan/quota refusals are NOT resolver failures — the link resolved fine and the
// tier rules then declined the job. Keep them out of the success-rate denominator.
const PLAN_GATE_RE = /Pro required|Over \d+ ?min|free limit|used all \d+ Pro/i;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const rows = [];
let ok = 0;
let failed = 0;
let expectedFailClean = 0;
let expectedFailDirty = 0;
let blocked = 0; // rate limited — not a resolver verdict, must not pollute the rate
let gated = 0;   // plan/duration refusal — resolver DID work, also excluded

console.log(`origin=${ORIGIN}  urls=${selectedUrls.length}/${urls.length}  delay=${DELAY_MS}ms\n`);

for (const [i, url] of selectedUrls.entries()) {
  const started = Date.now();
  let status = 0;
  let verdict = "";
  let detail = "";
  let durationSec = "";
  let chars = "";

  try {
    const res = await fetch(`${ORIGIN}/api/transcribe`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url, attribution: { trafficClass: "release_qa", sourceClass: "direct", landingFamily: "other" } }),
    });
    status = res.status;
    const body = await res.json().catch(() => ({}));

    const msg = String(body.error ?? "");

    if (res.ok && typeof body.transcript === "string" && body.transcript.trim().length > 0) {
      verdict = "ok";
      durationSec = body.durationSec ?? "";
      chars = body.transcript.trim().length;
    } else if (res.ok) {
      // 200 but empty transcript — counts as a failure, silence is not success
      verdict = "empty";
      detail = "200 with empty transcript";
    } else if (status === 429) {
      verdict = "blocked";
      detail = msg || "rate limited";
    } else if (PLAN_GATE_RE.test(msg)) {
      // The resolver WORKED — it returned a duration, and the free/Pro plan then
      // refused the job. Scoring this as a resolver failure would make the A7
      // denominator wrong. Observed live 2026-07-29:
      //   "Over 5 min — Pro required for longer files."
      verdict = "gated";
      detail = msg;
    } else {
      verdict = "fail";
      detail = msg || `HTTP ${status}`;
    }
  } catch (err) {
    verdict = "fail";
    detail = `network: ${err?.message ?? err}`;
  }

  const ms = Date.now() - started;

  if (EXPECT_FAIL.has(url) && verdict === "blocked") {
    // Rate-limited before we ever reached the resolver — this probe proved
    // nothing either way, so do not report it as a dirty failure.
    blocked++;
    verdict = "blocked (expected-fail probe not reached)";
  } else if (EXPECT_FAIL.has(url)) {
    // A clean 4xx with a human-readable message is the correct behaviour here.
    const clean = status >= 400 && status < 500 && detail && !/^HTTP /.test(detail);
    if (clean) {
      expectedFailClean++;
      verdict = "expected-fail(clean)";
    } else {
      expectedFailDirty++;
      verdict = `expected-fail(DIRTY status=${status})`;
    }
  } else if (verdict === "ok") ok++;
  else if (verdict === "blocked") blocked++;
  else if (verdict === "gated") gated++;
  else failed++;

  rows.push({ i: i + 1, url, status, verdict, detail, durationSec, chars, ms });
  console.log(
    `${String(i + 1).padStart(3)}/${selectedUrls.length}  ${verdict.padEnd(24)} ${String(status).padEnd(4)} ${String(ms).padStart(6)}ms  ${url}${detail ? `  — ${detail}` : ""}`,
  );

  if (i < selectedUrls.length - 1) await sleep(DELAY_MS);
}

const scored = ok + failed;
const rate = scored ? (100 * ok) / scored : 0;

console.log("\n──────── summary ────────");
console.log(`scored (real URLs)   : ${scored}`);
console.log(`  success            : ${ok}`);
console.log(`  failure            : ${failed}`);
console.log(`blocked (rate limit) : ${blocked}   <-- excluded; investigate the isolated test environment`);
console.log(`gated (plan/duration): ${gated}   <-- excluded; resolver worked, the tier rules declined the job`);
console.log(`expected-fail clean  : ${expectedFailClean}`);
console.log(`expected-fail DIRTY  : ${expectedFailDirty}   <-- must be 0 (invalid links must not 500)`);
console.log(`\nSUCCESS RATE         : ${rate.toFixed(1)}%`);
console.log(selectedUrls.length === urls.length && blocked === 0 && gated === 0 &&
  expectedFailClean === EXPECT_FAIL.size && expectedFailDirty === 0 && scored === urls.length - EXPECT_FAIL.size && rate >= 90
  ? "SAMPLE GATE PASS — review quota/ASR evidence before dropping noindex"
  : "GATE NOT MET — keep noindex; partial or failed sample is not launch evidence");

const csv = [
  "n,url,status,verdict,detail,durationSec,chars,ms",
  ...rows.map((r) =>
    [r.i, r.url, r.status, r.verdict, `"${String(r.detail).replace(/"/g, "'")}"`, r.durationSec, r.chars, r.ms].join(","),
  ),
].join("\n");
writeFileSync(OUT, csv, { encoding: "utf8", flag: "wx" });
console.log(`\nwrote ${OUT}`);
