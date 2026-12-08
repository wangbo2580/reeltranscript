# TikTok Transcript Generator launch — pre-approval check record

Change: 新增 /tiktok-transcript-generator/ 工具页
Task: task_2bc18b0c9d364303a396 — 核验并微调工具页与 sitemap，运行必需 check
Base commit: 47b291357d29839a5bdc8313c064ce565901e3b3
Change branch: shipsite/change-chg-94bc0215b7e54b93ae9f-v2

This record documents what was verified in source before the owner-approval
gate. It deliberately does not self-report check outcomes: `npm run check` is
executed by the repository CI runtime, and the CI check record is the
authoritative pass/fail evidence.

## Scope guard

Files touched by this task:

- `src/app/sitemap.ts` — comment-only fine-tune on the launch entry (see below)
- `docs/shipsite/changes/tiktok-transcript-generator-launch/check-results.md` — this file

`src/app/tiktok-transcript-generator/page.tsx` was verified and required no
fix, so it is unchanged. No other file is modified. No deploy and no merge
are triggered by this task; the change remains AWAITING_OWNER_APPROVAL until
the owner approves the preview.

## Page verification — src/app/tiktok-transcript-generator/page.tsx

| Acceptance item | Evidence in source | Result |
| --- | --- | --- |
| Route exists for `/tiktok-transcript-generator/` | App Router route file at `src/app/tiktok-transcript-generator/page.tsx`; the HTTP 200 for the deployed path is confirmed by the CI build/preview, not by this record | verified in source |
| Working tool is the first screen | Hero section renders `<TranscribeTool trackLocation="tiktok_transcript_generator" />` directly below the H1, before any prose — paste a TikTok link to generate a transcript | PASS |
| Title targets keyword incl. free/online | `TikTok Transcript Generator — Free & Online, No Signup` | PASS |
| Meta description targets keyword incl. free/online | "Paste a public TikTok link into this free online TikTok transcript generator…" | PASS |
| H1 targets keyword incl. free/online | `TikTok Transcript Generator — Free & Online` | PASS |
| Canonical points to the page itself | `alternates: { canonical: "/tiktok-transcript-generator" }` | PASS |
| Not duplicating homepage / alternatives / blog tutorial | Page keeps a one-job scope (paste link → editable text) with FAQ and hand-off links; homepage owns the product pitch, `/tiktok-transcript-generator-alternatives` owns the vendor comparison, `/blog/transcribe-tiktok-video` owns the step-by-step workflow | PASS |
| Internal link to `/tiktok-transcript-with-timestamps` | Prose section ("One job done well…") + Related card | PASS |
| Internal link to `/tiktok-script-extractor` | Prose section + Related card | PASS |

## Sitemap verification — src/app/sitemap.ts

| Acceptance item | Evidence in source | Result |
| --- | --- | --- |
| Exactly one `/tiktok-transcript-generator` mount | Single line in `EXTRA_STATIC_ENTRIES`; the path is not in `STATIC_ROUTES`, so `extraEntries` emits it once and `staticEntries` cannot duplicate it | PASS |
| Listed in sitemap.xml with launch priority | Priority `0.9`, `changeFrequency: "monthly"`; `robots.ts` declares the sitemap and allows crawling the page | PASS |
| `lastModified` equals the actual launch date | The page has **not launched yet** — owner approval gates merge and deploy. Per the file's own rule ("only publish dates we can tie to a real release", never the request time), the entry keeps the planned ship date `2026-10-27`; this task adds a comment requiring the merger to update that one line to the real approval/launch date if it differs | GATED ON APPROVAL |

### lastModified policy applied

No launch date was invented. Because approval had not happened when this
record was written, the only truthful value available is the planned ship
date. The minimal fix in this task is a comment on the `EXTRA_STATIC_ENTRIES`
entry so the merge commit carries the real date instead of silently keeping a
wrong one.

## Required check — `npm run check`

Chain (package.json): `typecheck` → `lint` → `test:node` → `test:vitest` →
`build` (production Next build).

- Status at the time this file was written: **AWAITING CI EXECUTION**. The
  deterministic runtime / repository CI runs the chain and records the
  authoritative result; this document only records the verification inputs.
- Re-run locally with `npm run check`.

Relevant existing coverage that touches this change:

- `tests/seo-acquisition-routing.test.ts` and `tests/subtitle-expansion.test.ts` call `src/app/sitemap()` directly. Neither pins an entry or date for `/tiktok-transcript-generator`, so the approval-gated date above cannot break them.
- `tests/json-ld.test.ts` covers `safeJsonLd`, which serializes this page's JSON-LD graph.

Residual items deliberately left to CI rather than asserted here:

- `typecheck` validates the `trackLocation="tiktok_transcript_generator"` value against the `TranscribeTool` prop union.
- `build` exercises static generation of the route (the 200 behind the deployed URL).

## Pre-merge checklist

1. Owner reviews the preview and approves the change (required before any merge/deploy).
2. If the approval/launch day differs from `2026-10-27`, update the single `EXTRA_STATIC_ENTRIES` line in `src/app/sitemap.ts` to the real launch date in the merge commit.
3. Merge and deploy are performed only after owner approval, by the owner/runtime — never by this task.
