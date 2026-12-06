# ReelTranscript distribution asset pack

Evidence state: `verified` for copy/product facts; no external submission has been made.

## Core facts

- Name: ReelTranscript
- Home: https://reeltranscript.com/
- Script research page: https://reeltranscript.com/tiktok-script-extractor
- One line: Turn a public TikTok or Instagram Reel into a transcript and an evidence-linked script brief.
- Pricing: anonymous Free tier, 3 transcripts/day, up to 5 minutes each; Pro is $8/month with 300 jobs, 900 minutes, up to 60 minutes each and 10-URL Batch.
- Platforms: TikTok and public Instagram Reels. Instagram was released to the index on 2026-12-06 (see operations/logs/operations-log.md); private, deleted, age-restricted, and region-locked posts are unsupported and must not be promised.
- Outputs: transcript, timestamps when provided, Hook/Problem/Solution/Proof/CTA analysis, copy/download/save, Batch CSV/Markdown research exports.
- Privacy-safe claim: no sign-up is required for the anonymous free tier. Do not claim unlimited, perfect accuracy, or support for private posts.

## Directory copy

### 80 characters

Public TikTok/Reel transcripts with evidence-linked script analysis.

### Short description

ReelTranscript turns public TikTok and Instagram Reel URLs into readable transcripts, then maps Hook, Problem, Solution, Proof, and CTA back to transcript evidence. The free tier needs no account.

### Long description

ReelTranscript is a short-form video research workspace for creators and marketers. Paste a public TikTok or Instagram Reel URL to get a transcript, timestamps when the provider returns them, and a structured Hook / Problem / Solution / Proof / CTA brief. Batch mode compares up to 10 URLs, highlights repeated hook terms and evidence gaps, supports corrections, and exports Markdown or CSV. The anonymous free tier allows 3 transcripts per day up to 5 minutes each; private, removed, region-restricted, or provider-blocked posts may fail.

### Categories and tags

AI Tools; Transcription; Social Media Marketing; Creator Tools; Content Research; TikTok; Instagram Reels; Speech to Text.

## Channel variants

### Product directory

ReelTranscript is for people who need a usable research brief, not just a wall of transcript text. It keeps claims connected to transcript evidence, supports corrections, and exports a cross-video research table. Free use needs no account; limits are shown before submission.

### Show HN / developer community

I built a privacy-conscious social-video transcription workflow on Cloudflare Workers, D1, and R2. The interesting parts are resolver fallback, quota-safe provider routing, evidence-linked analysis, and a funnel that aggregates outcomes without storing URLs, transcript text, email, IP, or checkout IDs. I can share the benchmark schema and the failure cases; this is not a downloader and it does not support private posts.

### Creator community disclosure

Disclosure: I work on ReelTranscript. The answer below is the workflow I would use even without it; the product link is one optional implementation. Public URLs only, and I would test a few real samples before trusting any transcript tool.

### Editorial pitch angle

Proposed article: “Transcript accuracy is not the whole workflow: a reproducible benchmark for short-form video research.” The article would publish the 20-URL method, time-to-usable-brief, evidence coverage, correction cost, batch friction, export usefulness, error quality, and all missing/blocked rows. It will not claim a winner without complete observations.

## Asset checklist

- Logo/icon: reuse current site assets after a visual review; `missing` in this pack because no new image export was requested.
- Product screenshots: `missing`; capture after the current local changes are deployed and visually verified.
- Demo URL: home for generic transcript intent; `/tiktok-script-extractor` for script/hook/research intent.
- Benchmark: method and draft exist under `operations/benchmark/`; results remain `partial`.
- UTM URLs: generated in `referral-targets-30.csv`; use the exact row assigned to each domain.
- Submission state: all `not_submitted` by instruction.

## Prohibited copy

Do not write “unlimited,” “99.9% accurate,” “works with any video,” “best,” “winner,” or “Instagram launch-ready.” Do not imply that captions equal audio verification, that a quota row is a resolver failure, or that current local changes are already in production.
