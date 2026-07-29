#!/usr/bin/env node
// Resolver smoke test — measures the real-URL success rate that gates indexing
// (see productList/reeltranscript/00, decision A7: >= 90% before we drop noindex).
//
//   node scripts/resolver-smoke.mjs --file scripts/urls-instagram.txt
//   node scripts/resolver-smoke.mjs --file scripts/urls-instagram.txt --origin http://localhost:3000
//
// Notes
//  - Hits the real /api/transcribe, so it also exercises ASR end to end. That is
//    deliberate: a link that resolves but produces no transcript is not a success.
//  - Free tier is 3/day per IP. Turn PRELAUNCH_OPEN_ACCESS on for the run and off after.
//  - Lines marked EXPECT_FAIL in the URL file are scored separately: they are
//    supposed to fail, and are checked for a clean error rather than a 500.

import { readFileSync, writeFileSync } from "node:fs";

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

console.log(`origin=${ORIGIN}  urls=${urls.length}  delay=${DELAY_MS}ms\n`);

for (const [i, url] of urls.entries()) {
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
      body: JSON.stringify({ url }),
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
    `${String(i + 1).padStart(3)}/${urls.length}  ${verdict.padEnd(24)} ${String(status).padEnd(4)} ${String(ms).padStart(6)}ms  ${url}${detail ? `  — ${detail}` : ""}`,
  );

  if (i < urls.length - 1) await sleep(DELAY_MS);
}

const scored = ok + failed;
const rate = scored ? (100 * ok) / scored : 0;

console.log("\n──────── summary ────────");
console.log(`scored (real URLs)   : ${scored}`);
console.log(`  success            : ${ok}`);
console.log(`  failure            : ${failed}`);
console.log(`blocked (rate limit) : ${blocked}   <-- excluded; if >0 turn on PRELAUNCH_OPEN_ACCESS and rerun`);
console.log(`gated (plan/duration): ${gated}   <-- excluded; resolver worked, the tier rules declined the job`);
console.log(`expected-fail clean  : ${expectedFailClean}`);
console.log(`expected-fail DIRTY  : ${expectedFailDirty}   <-- must be 0 (invalid links must not 500)`);
console.log(`\nSUCCESS RATE         : ${rate.toFixed(1)}%`);
console.log(rate >= 90 ? "GATE PASS  -> safe to drop noindex" : "GATE FAIL  -> keep noindex, fix or switch provider");

const csv = [
  "n,url,status,verdict,detail,durationSec,chars,ms",
  ...rows.map((r) =>
    [r.i, r.url, r.status, r.verdict, `"${String(r.detail).replace(/"/g, "'")}"`, r.durationSec, r.chars, r.ms].join(","),
  ),
].join("\n");
writeFileSync(OUT, csv, "utf8");
console.log(`\nwrote ${OUT}`);
