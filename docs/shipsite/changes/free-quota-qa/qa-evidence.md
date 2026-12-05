# Free quota & paid-upgrade contract — QA evidence

Change: `chg-fdda47343e6d4f8d9ca8-v1` — 免费可用、付费解锁更多：把免费额度与付费升级点装进转写流程
Pinned base commit: `4a080e62dec56ca30419480b60d1ff5e7eb0da21`
QA run: static source review of the repository snapshot at the pinned base.
Writable scope: this QA task writes only this evidence record (`docs/shipsite/changes/free-quota-qa/**`); no source files were changed by the QA run.

## Evidence method and limits

- Verdicts below are **static-review** verdicts: each cited source was read at the pinned base commit.
- The required checks `check` (`npm run typecheck && npm run lint && npm run test && npm run build`, per `package.json`) and `preview` are executed and recorded by the runtime pipeline. This document deliberately does **not** self-report their results; verdicts that depend on them are marked `DELEGATED`.
- `src/app/api/transcribe/route.ts` and `src/lib/site.ts` were indexed but not included in the QA snapshot. Criteria 1–2 are therefore evidenced at the enforcement-module level (`src/server/ratelimit.ts`, `tests/duration-policy.test.ts`), the deployed vars (`wrangler.jsonc`), and the frontend error contract in `src/components/TranscribeTool.tsx`. Route-level wiring is additionally exercised by `src/app/api/transcribe/route.test.ts` when the required `check` runs.

## Verdict matrix

| # | Change acceptance criterion | Verdict | Primary evidence |
|---|---|---|---|
| 1 | 4th same-day transcribe request → server limit response; tool page shows upgrade notice linking `/#pricing` | PASS (static) | `reserveFreeSlot` 429/`daily`; quota panel + `/#pricing` link |
| 2 | Free plan rejects >5-minute videos server-side; page shows duration cap + upgrade entry | PASS (static) | `classifyDuration` → `free_max` at 301 s; `duration_gate` panel |
| 3 | SRT/VTT export locked on free (server + UI); TXT copy/download stays free | PASS (static) | export routes 402 `upgrade_required`; `subtitleExportUnlocked` gate; unconditional TXT handlers |
| 4 | Tool area shows today's remaining free count, decreasing per success | PASS (static) | `/api/usage` free branch; `Free today: …` line; success decrement |
| 5 | One gentle post-success upgrade nudge, pricing identical to `/#pricing` | PASS (static) | dismissible nudge block; shared `PRICE` constants |
| 6 | Three-tier pricing and Creem checkout buttons unchanged | PASS (static) | `Pricing.tsx` exact labels; `tests/paid-contract.test.ts`; `tests/repair-copy-contract.test.ts` |
| 7 | `check` pipeline passes; `/` and `/sitemap.xml` respond 200; no page changes outside the transcription flow | DELEGATED (checks) + PASS (static scope/route review) | required `check`/`preview`; static `page.tsx`/`sitemap.ts` sources |

## Criterion 1 — 4th same-day request is rejected server-side

- `src/server/ratelimit.ts` — `reserveFreeSlot`:
  - declared contract: `daily: FREE_DAILY_LIMIT (default 3) successful transcripts / IP / UTC day`;
  - `const dailyLimit = intVar(env.FREE_DAILY_LIMIT, 3);`
  - `if (dailyCount > dailyLimit) { await unbump(env, ip, dayKey(now)); return { ok: false, status: 429, reason: "daily", dailyLimit }; }` → the 4th reservation in one UTC day (count 4 > 3) returns a 429 limit decision, and the rejected slot is returned via `unbump` so only successful transcripts consume quota (`refundDaily` exists for failed jobs).
- `wrangler.jsonc` vars: `"FREE_DAILY_LIMIT": "3"` — deployed value equals the documented 3/day.
- Anonymous identity: the daily key is HMAC-SHA256(client IP + day window) under `RATE_LIMIT_SECRET`; the raw IP is never stored, giving a pseudonymous per-visitor identity.
- Frontend (`src/components/TranscribeTool.tsx`, `handleSubmit`): `if (res.status === 429 || body?.stage === "quota") { setLimitNotice("quota"); … }` renders the upgrade panel — heading `You've used all 3 free transcriptions for today`, body naming the 200-minute pack (`PRICE.creditPack` = $4.99) or Pro (`$8/month`, `$59/year`), and a `Link href="/#pricing"` labelled `See plans and pricing` (tracked as `upgrade_cta_click`, location `free_limit_notice`). It also pins the usage line to `remaining: 0`.

**Verdict: PASS (static).** Caveat: the `/api/transcribe` call into `reserveFreeSlot` and the `stage: "quota"` payload live in `src/app/api/transcribe/route.ts`, which is not in the QA snapshot; that wiring is covered by `src/app/api/transcribe/route.test.ts` executed under the required `check`.

## Criterion 2 — >5-minute videos are blocked server-side on the free plan

- `tests/duration-policy.test.ts` (executed by `npm run check`), with `freeMax: 300, hardMax: 3600`:
  - `classify(false, 301)` → reason `"free_max"` (test name: `post-ASR free and hard limits cannot be bypassed`);
  - Pro passes 301 s; only `"hard_max"` blocks Pro past 3600 s;
  - unknown duration (no reported length, no segments) is rejected (`"unknown"`), and `effectiveDurationSec` falls back to the last ASR segment, so a client cannot under-report length.
- `wrangler.jsonc`: `"FREE_MAX_DURATION_SEC": "300"` (5 minutes), `"HARD_MAX_DURATION_SEC": "3600"`.
- Upload surface (`src/app/api/upload/route.ts`): free cap `FREE_MAX_BYTES = 8 * 1024 * 1024` (about 5 min of MP3) with message `File too large for the free tier (~5 minutes). Upgrade to Pro for longer files.` — the upload path states the same 5-minute boundary.
- Frontend: `body?.stage === "duration_gate"` → `setLimitNotice("duration")` renders the panel heading `Free transcriptions cover videos up to 5 minutes`, body with the same $4.99 / $8-month / $59-year pricing, and the `See plans and pricing` link to `/#pricing`.

**Verdict: PASS (static).** Same route-wiring caveat as criterion 1 (route test runs under `check`).

## Criterion 3 — SRT/VTT locked on free; TXT copy/download free

Server (both route sources loaded and fully reviewed):

- `src/app/api/export/srt/route.ts` and `src/app/api/export/vtt/route.ts`: `if (!user || (!isPro(user) && !creditAccess)) return upgradeRequired(…)` → structured **402** with `code: "upgrade_required"`, `upgradeUrl: "/#pricing"`, and pricing `{ creditPack: { title: "Buy 200 minutes", price: "$4.99" }, pro: { title: "Get Pro", price: "$8/month", annual: { title: "Save with annual", price: "$59/year" } } }`. This applies to free **and anonymous** callers; Pro users and credit-funded jobs (`canAccessCreditJob`) keep 200 responses built by `segmentsToSrt` / `segmentsToVtt` with the original content types.
- `tests/paid-contract.test.ts` pins exactly this contract for both endpoints and pins the paid paths (see the assertion match below).

UI (`src/components/TranscribeTool.tsx`):

- `const subtitleExportUnlocked = auth.plan === "pro" || Boolean(result?.creditJobId);`
- SRT/VTT buttons: `disabled={locked || downloadingFormat !== null}` with `locked = !subtitleExportUnlocked`; locked label `🔒 Download .srt` / `🔒 Download .vtt`; tooltip `SRT/VTT export unlocks with the 200-minute pack or Pro. TXT stays free.` The same lock applies on the subtitle-tool surface (`mode === "subtitle"`), so even the client-side builder is button-gated.
- Locked-state note above the result: `🔒 SRT/VTT subtitle export is locked on the free plan. TXT copy and download stay free — unlock SRT/VTT with the 200-minute pack ($4.99) or Pro ($8/month, $59/year).` plus a `See pricing` link to `/#pricing` (location `locked_export_note`).
- TXT remains free: `handleCopy` and `handleDownloadTxt` carry no plan/lock condition.

**Verdict: PASS (static).**

## Criterion 4 — remaining free count is shown and decrements per success

- `src/app/api/usage/route.ts` (free branch): `{ plan: "free", dailyLimit: intVar(env.FREE_DAILY_LIMIT, 3), usedToday, remaining: Math.max(0, limit - used) }`, where `used` comes from the **same** `dailyUsed` day-window store that `reserveFreeSlot` enforces against — the displayed count reads the identical counter the server enforces.
- `TranscribeTool` fetches `/api/usage` (no-store) on mount; the code comment states the intent: `Daily free allowance comes from the server so the displayed count matches what /api/transcribe enforces.` It renders, when `usage && !usage.pro`: `Free today: X of 3 transcriptions left · Need more? See upgrade options` linking `/#pricing` (location `tool_usage_line`). Pro users intentionally see no free-count line.
- Decrement on success: after a completed transcription, `setUsage` applies `{ usedToday + 1, remaining: max(0, remaining − 1) }`; on a 429/quota failure it pins `remaining: 0`. The authoritative value re-syncs from `/api/usage` on the next tool mount.

**Verdict: PASS (static).**

## Criterion 5 — one gentle upgrade nudge in the results area

- The result block contains a single dismissible panel, gated by `!subtitleExportUnlocked && !upgradeNudgeDismissed`: heading `Transcribing regularly?`, copy `The free plan covers 3 transcriptions a day for videos up to 5 minutes. Go further with a one-time 200-minute pack — $4.99 — or Pro at $8/month ($59/year). Paid plans also unlock SRT/VTT subtitle export.`, CTA `Compare plans` → `/#pricing` (location `result_upgrade_nudge`), and a dismiss ✕ button (`aria-label="Dismiss upgrade suggestion"`).
- Pricing strings bind to `PRICE.creditPack` / `PRICE.proMonthly` / `PRICE.proAnnual` from `src/lib/site` — the same constants behind the `/#pricing` section, so nudge copy cannot drift from pricing copy. `tests/paid-contract.test.ts` pins those constants to `$4.99` / `$8` / `$59` (execution under `check`).
- `upgradedNudgeDismissed` resets only on the next submission, so the nudge appears once per result, not repeatedly.

**Verdict: PASS (static).**

## Criterion 6 — pricing tiers and Creem checkout unchanged

- `src/components/sections/Pricing.tsx` (snapshot) contains the exact contract labels: `"Buy 200 minutes — $4.99"` (credits card → `POST /api/checkout/creem`, plan `credits_200`); `` `Get Pro — ${PRICE.proMonthly}/month` `` (renders `Get Pro — $8/month`); `` `Save with annual — ${PRICE.proAnnual}/year` `` (renders `Save with annual — $59/year`). The annual button keeps its pending-approval variant; no checkout flow logic was altered.
- `tests/paid-contract.test.ts` asserts `PRICE.proMonthly === "$8"`, `PRICE.proAnnual === "$59"`, `PRICE.creditPack === "$4.99"`, the Pro card `$8` price and `$59/year` note, and the Pro feature set (300 transcripts, 900 transcription minutes, 60-minute item cap, up to 10 URLs, Library, SRT & VTT).
- `tests/repair-copy-contract.test.ts` asserts the audit-export copy remains Free-labelled (`Client-ready Audit Export` with `pro: false`; free feature `Export an evidence CSV`) — guarding against accidental Pro-only drift.
- Assertion-by-assertion match of the paid-contract export-lock test against the loaded route sources:

| paid-contract expectation | srt route | vtt route |
|---|---|---|
| `upgradeRequired("srt_export"` / `"vtt_export"` | present | present |
| `code: "upgrade_required"` | present | present |
| `upgradeUrl: "/#pricing"` | present | present |
| `status: 402` | present | present |
| `"$4.99"` / `"$8/month"` / `"$59/year"` | present | present |
| `"Buy 200 minutes"` / `"Get Pro"` / `"Save with annual"` | present | present |
| `!isPro(user) && !creditAccess` | present | present |
| `canAccessCreditJob` | present | present |
| paid path: encoder call, `content-type` (`application/x-subrip` / `text/vtt`), `status: 200`, `isPro(user)` | present | present |

- Scope check: the owner log records the change's implementation patches as the server/API quota-export work plus `src/components/TranscribeTool.tsx` (1 file, 14 edits); `Pricing.tsx`, checkout routes, and `wrangler.jsonc` product IDs (`CREEM_PRODUCT_MONTHLY` / `CREEM_PRODUCT_ANNUAL` / `CREEM_PRODUCT_CREDITS`) match the contract expectations in this snapshot.

**Verdict: PASS (static)** — label structure verified in source; constant values and `PRICING`/`Features.tsx` targets are pinned by the two contract tests, whose execution is part of the required `check`.

## Criterion 7 — pipeline, site integrity, and change scope

- Pipeline composition (`package.json`): `check` = `typecheck` (`tsc --noEmit`) → `lint` (`eslint src`) → `test` (`tsx --test tests/*.test.ts` plus `vitest run`, the latter covering `src/**/*.test.ts` including `src/app/api/transcribe/route.test.ts`) → `build` (`next build`). **The `check` and `preview` required checks are runtime-executed and recorded by the pipeline; this document does not self-report their outcomes.**
- `/`: `src/app/page.tsx` is a fully static component tree (no dynamic APIs) and sits outside this change's edit set. Its JSON-LD free offer — `3 transcripts per day, up to 5 minutes, no account required` — is consistent with the now-enforced `FREE_DAILY_LIMIT=3` / `FREE_MAX_DURATION_SEC=300`, and `src/app/layout.tsx` metadata keeps the same 3/day claim. Static review finds no route-generation change that could alter its 200 status; runtime confirmation belongs to the required `preview` check.
- `/sitemap.xml`: `src/app/sitemap.ts` is a pure static `MetadataRoute.Sitemap` export with fixed last-modified dates (e.g. `/` → `2026-10-20`); `tests/seo-acquisition-routing.test.ts` and `tests/subtitle-expansion.test.ts` pin its routes and dates. No sitemap input changed in this change.
- Change scope: this QA run writes only `docs/shipsite/changes/free-quota-qa/**`. Per the owner log, the change's implementation touched the transcription server/API surface and `TranscribeTool.tsx`; no marketing, legal, pricing, or checkout page sources deviate from their pinned contracts in this snapshot (pricing labels above, sitemap dates, legal-page metadata untouched).

**Verdict: DELEGATED for `check`/`preview` execution; PASS (static) for scope and route-integrity review.**

## Contract-test inventory relevant to this change (all executed by `npm run check`)

| Test file | Pins |
|---|---|
| `tests/paid-contract.test.ts` | $4.99/$8/$59 pricing; Pro card features; SRT/VTT 402 upgrade contract; paid export paths intact |
| `tests/repair-copy-contract.test.ts` | Audit exports remain Free-labelled (no accidental Pro-only drift) |
| `tests/duration-policy.test.ts` | `free_max` above 300 s for non-Pro; `hard_max` 3600 s; unknown-duration rejection |
| `tests/seo-acquisition-routing.test.ts`, `tests/subtitle-expansion.test.ts` | sitemap routes/dates (site integrity) |
| `src/app/api/transcribe/route.test.ts` (vitest) | `/api/transcribe` quota/duration wiring (route file itself not in the QA snapshot) |

## Task-acceptance mapping

- Per-criterion pass/fail evidence → verdict matrix + criterion sections above.
- Pricing contract tests confirmed with no pricing/checkout change → criterion 6 (source assertion match + contract-test inventory); execution delegated to `check`.
- No page changes outside the transcription flow/tool UI → criterion 7 scope review (QA patch is docs-only; snapshot cross-checked against pinned contracts).
- Full typecheck/lint/test/build pipeline → delegated to the required `check` and `preview` checks; composition and the covered test inventory are recorded above.

## Observations (non-blocking)

1. **Copy drift risk:** the `/tiktok-subtitle-downloader` FAQ still says the free tier includes `single-video SRT or VTT downloads from this page`, while the tool now locks SRT/VTT for free users on every surface. Editing that page is out of this change's scope (不改其他页面); recommend a follow-up copy change.
2. **Route-file visibility:** `src/app/api/transcribe/route.ts` was not in the QA snapshot; criteria 1–2 rest on the enforcement modules, deployed vars, the frontend contract, and the colocated route test executed under `check`.
3. **Same-day semantics:** the free window is a **UTC calendar day** (`dayKey` = ISO date). UI copy says `today`, which matches visitors only insofar as UTC days align; this is the documented, tested behavior.
4. The remaining-count decrement after a success is optimistic client state; the authoritative value re-syncs from `/api/usage` on the next tool mount, so the display cannot permanently diverge from server truth.
