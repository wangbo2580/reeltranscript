# ReelTranscript same-sample benchmark — report draft

Evidence state: `partial`

## What is verified

- A fixed, reusable 20-video manifest and scoring schema exist.
- ReelTranscript production was invoked against every row without changing production access controls.
- The raw result table is the source of truth for observed successes, failures, and quota rows.

## What is not yet publishable

- There is no winner claim.
- Rows stopped by ReelTranscript's anonymous daily allowance did not reach the resolver and are excluded from URL-success scoring.
- Correction cost, browser batch friction, and export usefulness require human/browser observation and remain `missing` where not observed.
- Competitor quality remains `missing` or `waiting_authorization` until a public free flow is completed on the identical URLs.

## First competitor observation on TT-01

| Product | Evidence state | Observed boundary |
|---|---|---|
| GetTranscribe | `verified` for the public demo only | Same URL resolved and a structured overview appeared; full transcript/export stopped at sign-up. |
| TokScript | `verified` for the public single-item flow | Same URL resolved and transcript text appeared without login; exact timing and human correction review were not instrumented. |
| VEED | `partial` | Landing copy described URL paste, while the launched public editor exposed upload only; the same-URL run was not reached. |
| Kapwing | `waiting_authorization` | The URL field was read-only and the UI explicitly required Upgrade for pasted-link upload. No purchase was made. |
| SocialKit | `missing` | A free API allowance is advertised, but testing requires a new account/API credential, which this task prohibits. |

These observations establish access/friction only. They do not establish a benchmark winner.

## Required next evidence

1. Run the 20 ReelTranscript rows from an authorized Pro account, or obtain explicit authorization for a one-time controlled production gate run; do not silently enable `PRELAUNCH_OPEN_ACCESS`.
2. Listen to successful rows and record correction seconds/edit count, speaker count, noise, and language.
3. Repeat identical rows in each competitor's public free flow and preserve screenshots/timings without buying a plan.
4. Publish only denominator-aware metrics and raw missing/partial counts.
