# Same-sample benchmark methodology

Date: 2026-08-01

## Scope and publication rule

The fixed set contains 20 public videos: 10 TikTok and 10 Instagram. The same URL must be used for every product. A URL may be replaced only when the public post is removed; the replacement and date must be recorded. No paid plan, CAPTCHA bypass, anti-bot bypass, private content, or temporary production access switch is permitted.

This benchmark is `partial` until every claimed comparison has an observed result. A quota, login wall, paywall, unsupported platform, or inaccessible result is a measured boundary, not a loss. There is no publishable winner until the rows and manual review are complete.

## Sample design

- Platform: 10 TikTok + 10 Instagram.
- Language strata: expected English, Spanish, Portuguese, Indonesian, Korean/Spanish, Japanese, Arabic, and English/Chinese. These are discovery expectations only; detected audio language remains `missing` until a transcript succeeds.
- Noise, speaker count, and duration are recorded as unknown until a resolver result or manual review verifies them. Captions are not treated as proof of audio content.
- Provenance: public posts embedded by TikTok Newsroom or the existing public/indexed 46-URL Instagram gate set.

## Measures

| Measure | Definition | Evidence requirement |
|---|---|---|
| URL success rate | usable transcripts / URLs actually reaching the resolver and ASR | Exclude quota/paywall/login rows from the denominator; keep them visible. |
| time-to-transcript | submit to non-empty transcript | milliseconds from the same runner/browser clock |
| time-to-usable-brief | submit to a Hook/Problem/Solution/Proof/CTA brief | Includes analysis generation; never substitute page-load time. |
| evidence coverage | brief fields with transcript-grounded evidence / 5 | 0.00–1.00; manual edits marked separately. |
| correction cost | manual seconds and edit count needed for a usable transcript/brief | Requires human listening/review; otherwise `missing_manual_review`. |
| batch friction | clicks, repeated input, retries, and context switches for the 20 rows | Requires browser observation. |
| export usefulness | completeness, stable labels, evidence/time links, and spreadsheet/Markdown usability | Manual 0–5 rubric plus notes. |
| error quality | whether the error names the stage/reason and gives a safe next action | `actionable` or `opaque`, with raw bounded reason. |

## Reproduction

```powershell
npx tsx scripts/benchmark-runner.mts --origin https://reeltranscript.com --manifest operations/benchmark/2026-08-01-sample-manifest.json --out operations/benchmark/2026-08-01-reeltranscript-results.csv --delay 2000
```

The runner stores no transcript text, usernames, cookies, tokens, IPs, or checkout IDs. It stores URLs that are already public, aggregate timings, result dimensions, and bounded failure reasons.

## Competitor protocol

For GetTranscribe, TokScript, SocialKit, VEED, and Kapwing: use only a public free flow or an already available free allowance. Record `waiting_authorization` when the only remaining path requires payment, and `missing` when the test cannot be observed. Stop at CAPTCHA, anti-bot challenge, new-account requirement, or explicit platform refusal. Do not infer quality from a marketing page.
