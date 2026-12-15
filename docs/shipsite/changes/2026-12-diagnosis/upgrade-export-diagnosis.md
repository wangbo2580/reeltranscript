# Diagnosis — upgrade & paid export permission path (2026-12)

Task: `task_edd4d4ba8dbe4fbd9180` · pinned base `7fabc7995564` · production
`reeltranscript.com` (Shipsite deploys the merge; this agent never deploys,
charges, or runs live checks).

Status legend: ✅ verified by this agent from the repository snapshot ·
⏳ performed by the runtime/deploy agent (verdict recorded by ShipSite, never
self-reported here) · ⚠️ residual / unproven.

## 1. Scope and method

Reviewed: both export routes, `/api/usage`, `src/server/quota.ts`,
`src/server/credits.ts`, `src/server/billing.ts`, `src/lib/checkout-session.ts`,
`src/components/results/*`, `TrackedLink`, `Pricing`, the Library API, the
2026-10-09 commercial-funnel recovery log, and the fix-prod-stats QA evidence.
Writable scope limited edits to the export routes, usage route, quota,
credits, `TranscriptBody`, `tests/paid-contract.test.ts`, and this document.
Prices, Creem product ids, and payment configuration were read, not changed.

## 2. Problem evidence (from the pinned base source)

### D1 — the UI bypassed the paid export gate entirely (highest priority)

Before the fix, `src/components/results/TranscriptBody.tsx` built SRT/VTT **in
the browser** with `cuesToSrt()` / `cuesToVtt()` + `downloadText()`, then
called `trackDownload(format)` (`result_download`, `outcome: "succeeded"`) —
with no request to `/api/export/srt` or `/api/export/vtt`. Provable from
source, no browser needed:

- A free or anonymous visitor clicking "Download .srt/.vtt" received the paid
  file. The structured 402 (`upgrade_required`) both API routes return was
  unreachable from the UI; the gate only protected direct API callers.
- Every click — authorized or not — recorded a *successful* paid-format
  download event. This violated both "failure or unauthorized must not pass"
  and "permission rejection must not fire success events".

### D2 — the advertised credit-pack unlock was dead

Both export routes' 402 copy promises: *"buy 200 minutes ($4.99) to unlock
SRT/VTT export"*. The gate, however, only accepted `creditJobId` — a job id no
client caller ever sent (no readable client component POSTs `/api/export/*`).
A user who bought the pack therefore had no working unlock path from the UI.
✅ source evidence · ⚠️ whether any tool page holds a `creditJobId` for
credit-paid results is unproven; parent tool pages are outside this task's
readable globs.

### D3 — minor robustness: `creditJobId` type unvalidated

`body.creditJobId` went straight to a D1 binding; a non-string value would
surface as a 500 instead of a clean rejection.

### D4 — analytics: statistical window vs real mis-reporting

- **Real over-reporting (structural, not a stats window):** the pre-fix
  `result_download` `outcome: "succeeded"` fired unconditionally for SRT/VTT
  regardless of authorization, so historical paid-format success counts are
  inflated by an unknown amount. Post-fix, "succeeded" equals server-
  authorized (HTTP 200) exports; a post-fix drop versus history is a
  *correction*, not breakage.
- **Real missing event (not a window effect):** no upgrade-prompt or
  upgrade-CTA event existed for export rejections, so everything after a
  rejection was invisible in funnels.
- **Window effects that do NOT explain the above:** GA4/Plausible processing
  lag (~24–48h) and day-boundary attribution can only explain small
  short-term discrepancies. ⚠️ Unproven: absolute production volumes — needs
  live review of GA4 `G-GKT8HWPBPM` / Clarity `zl2ai7td6i` / Plausible by the
  runtime (no analytics access from this task).

## 3. Verified correct — no change (✅)

- `/api/usage`: pro users get monthly transcript/minute limits and expiry;
  free users get the daily counter. Export entitlement is intentionally
  decided per export request, so no extra field is required here.
- `src/server/quota.ts`: free-gate rejections (`free_daily_limit` 429,
  `free_duration_limit` 400) carry `upgradeUrl`, eligibility flags, and live
  pricing copy; RapidAPI budget logic fails open with a `degraded` flag.
- Free export path: `.txt` download and segment copy remain client-side and
  free by design; `TranscriptBody` keeps them unchanged.
- `src/server/credits.ts`: `canAccessCreditJob` enforces ownership
  (`user_id = ?2`); reservations are optimistic and idempotent;
  refunds/disputes revoke grants.
- Upgrade CTA → checkout state passing: `Pricing` fires
  `pricing_cta_click` / `upgrade_cta_click` / `select_item` → `checkout_start`
  / `begin_checkout`, stores `checkoutId` + plan via
  `rememberPendingCreemCheckout()` (validated: version, 24h TTL, plan
  whitelist, id format) and `markRecentCheckoutDeparture()` **before**
  redirecting; the browser hint can never grant Pro — entitlement comes only
  from the signed webhook or the server-side reconcile that re-checks request
  id, metadata user/plan, product, mode, and subscription
  (`checkoutMatchesLocalPurchase`). The CTA only opens Creem-hosted checkout;
  no charge happens without completing payment there, and nothing in this
  task creates a checkout or submits a payment. Now pinned by unit tests.
  ⚠️/⏳ live authenticated no-charge checkout smoke remains pending (same
  blocked status as the 2026-10-09 recovery log: no authorized test session).

## 4. Fix (this change)

1. `TranscriptBody` routes SRT/VTT through `POST /api/export/{format}`
   (`credentials: "include"`, timestamps in seconds):
   - 402 → renders the server's error copy plus a `TrackedLink` upgrade CTA
     to `/#pricing` (event `export_upgrade_click`), records `result_download`
     with `outcome: "upgrade_required"` — never "succeeded";
   - transport/5xx failure → visible retry message, `outcome: "failed"`;
   - success → file saved only from the 200 body, then `outcome: "succeeded"`;
   - double-click lock (`exportingFormat`) prevents duplicate events;
   - local `cuesToSrt`/`cuesToVtt` generation removed.
   No transcript text is included in any analytics event; the export POST
   goes only to the first-party API.
2. Export routes accept a third entitlement branch — an **active credit pack**
   (`hasActiveCreditPack` in `credits.ts`: active, unexpired, minutes > 0) —
   making the 402 copy truthful; the per-job branch (`canAccessCreditJob`) is
   kept, and the id is now type-guarded. Free/anonymous users without a pack
   or job still get the structured 402; nothing unauthorized passes.
3. `tests/paid-contract.test.ts` additions cover the permission branches:
   client contract (export goes through the API; distinct
   upgrade_required/failed/succeeded outcomes; local subtitle generation
   gone), route contract (gate consults `hasActiveCreditPack` and the guarded
   `canAccessCreditJob`), and pure units: `billableCreditMinutes`,
   `planCreditAllocations`, `evaluateBudget`, `billingPeriodStart`, free-gate
   rejection shapes, `parsePendingCreemCheckout` (TTL/plan/id),
   `isConfirmedPurchaseReconcile`, `parseRecentCheckoutDeparture`.

## 5. Before / after verification

Before (source-level, reproducible): free session + "Download .srt" → local
file + `result_download succeeded` (D1 evidence above).

After, enforced by tests: rejection paths record non-success outcomes only;
the 402 prompt renders the server's pricing copy; pack buyers pass via the
active-pack branch; unauthorized users cannot obtain a file from the UI.

⏳ Runtime/CI (never self-reported here): `typecheck`, `lint`, `test`
(`test:node` + `test:vitest`), then a **no-charge** smoke after deploy:
- anonymous `POST /api/export/srt` with a minimal timestamps payload → 402
  `upgrade_required` JSON; free signed-in without pack/job → 402;
- authorized Pro test session → 200 `.srt` (exports never touch billing; no
  charge is possible);
- click the in-UI upgrade CTA → Creem checkout opens → close **without
  paying** → order stays `pending`/open, no `completed` order, no
  subscription row.
Blocked items stay ⏳/⚠️ — not counted as pass.

## 6. Residual / unproven (⚠️)

- `isPro()` expiry semantics live in `src/server/auth.ts` (outside readable
  globs) — expiry behavior is asserted nowhere.
- Whether tool pages can pass a `creditJobId` for credit-paid results is
  unproven; the active-pack branch already covers pack buyers, so no parent
  change is required for this fix to work.
- Historical `result_download` inflation magnitude needs live analytics
  review (runtime).
- Carried from prior QA: legacy `NEXT_PUBLIC_GA_ID` var in `wrangler.jsonc`.

## 7. Results log (append-only)

| Item | Result | Evidence |
|------|--------|----------|
| Source diagnosis (§2–§4) | ✅ this document | pinned base `7fabc7995564` |
| Permission/state tests (§4.3) | authored; execution recorded by CI | `tests/paid-contract.test.ts` |
| `typecheck` / `lint` / `test` | pending runtime | required checks |
| No-charge export + checkout smoke (§5) | pending runtime | §5 checklist |
| Live analytics volume review (§2/D4) | pending runtime | §2/D4 |
