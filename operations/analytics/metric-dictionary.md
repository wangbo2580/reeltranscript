# ReelTranscript metric dictionary

Date: 2026-10-09
Evidence state: existing events are live; the attributed commercial funnel is `LOCAL_VERIFIED / NOT_DEPLOYED` until migration `0009_attributed_commercial_funnel.sql` and the matching application release are applied in that order. Migration `0006_operational_funnel.sql` remains the production aggregate baseline.
Privacy rule: never send or store source URLs, transcript text, filenames, email, user id, raw IP, checkout URL, or free-form provider errors.

## Canonical funnel events

| Event | Trigger | Required dimensions | Success check |
|---|---|---|---|
| `landing_view` | First view in a tab of `/`, `/tiktok-script-extractor`, or the noindex Instagram beta page | `page_path`, `platform`, `login_state`, `plan_type`, `workflow_mode`, `landing_type`, safe first-touch fields | One event per page path per tab |
| `transcript_submit` | Valid source or upload is submitted | `page_path`, `platform`, `login_state`, `workflow_mode`, `surface`, `outcome=started` | Client count reconciles directionally with server aggregate |
| `resolver_succeeded` | Server returned a resolved source and the client received the completed response | above + `provider`, `outcome=succeeded` | Never exceeds submit |
| `resolver_failed` | URL validation/fetch/resolver fails | above + `failure_reason`, optional `http_status`, `outcome=failed` | Reason is a bounded code, never raw URL/error |
| `transcription_started` | ASR work began | above + `provider`, `outcome=started` | Server count is authoritative for cost exposure |
| `transcription_completed` | Non-empty transcript returned | above + `provider`, `elapsed_ms`, optional `duration_sec`, `outcome=succeeded` | Primary successful-use denominator |
| `transcription_failed` | Quota, duration, ASR, network, or server failure | above + `failure_reason`, optional `http_status`, `outcome=failed` | Reasons reconcile to server logs/aggregates |
| `analysis_viewed` | Script structure is rendered from a completed or saved result | above + `evidence_coverage`, `outcome=viewed` | Never exceeds completed plus saved-result views |
| `result_copy` | Transcript/segment copied | above + `result_type`, `outcome=succeeded` | Adoption numerator |
| `result_download` | TXT/SRT/VTT/CSV/JSON/Markdown export downloaded | above + `format`, `outcome=succeeded` | Adoption numerator by format |
| `library_save` | Explicit save attempt completes | above + `outcome`, and for Batch `saved/failed/item_count` | Success only after API success |
| `batch_started` | Pro Batch run begins | `page_path=/batch`, `platform`, `login_state`, `workflow_mode=batch`, `item_count`, `outcome=started` | Batch denominator |
| `batch_completed` | Every submitted Batch row reaches a terminal state | above + `succeeded`, `failed`, `elapsed_ms`, `outcome` | `succeeded + failed = item_count` |
| `batch_paused_for_upgrade` | A Free Batch hits an upgrade-eligible quota/duration boundary before all rows become terminal | above + `succeeded`, `failed`, `remaining`, `elapsed_ms`, `outcome=paused` | Never count as `batch_completed`; local draft remains recoverable |
| `pricing_view` | Pricing section reaches 35% viewport | `page_path`, `login_state`, `workflow_mode=billing`, `outcome=viewed` | Once per tab |
| `checkout_start` | Signed-in user starts Creem checkout creation | above + `plan`, `provider=creem`, `outcome=started` | Reconcile to local pending order requests |
| `checkout_started` | Authenticated server accepts a valid monthly/annual checkout request | `provider=creem`, `login_state=signed_in`, `workflow_mode=billing`, bounded attribution | D1 server denominator before provider create/resume |
| `limit_upgrade_click` | User accepts the inline upgrade recovery after a real quota/duration gate | `workflow_mode`, bounded `failure_reason`, `plan=monthly` | Intent only; original task is retained locally, not sent to analytics |
| `paid_workflow_resumed` | Confirmed Pro user returns to the saved single or Batch task | `workflow_mode`, bounded `failure_reason` | Resume signal; not a payment or completed-task claim |
| `purchase` | Success page confirms the matching signed Creem purchase | above + GA commerce fields | Reconcile exactly to completed production orders, excluding dashboard samples |
| `cancellation_recovery_view` | A signed-in account with renewal canceled sees the recovery card | `page_path=/account`, `login_state=signed_in`, `plan_type`, `provider=creem`, `traffic_class` | Once per tab; does not imply the user read or acted on it |
| `cancellation_reason_submitted` | A signed-in user saves a structured cancellation reason | above + bounded `reason`, `follow_up_consent` | Client event plus privacy-safe D1 aggregate; reconcile to an `account_or_billing` feedback row; no payment details or private transcript content |
| `cancellation_recovery_portal_open` | The user opens Creem billing management from the recovery card | above + `provider=creem` | Intent only; Creem subscription state remains authoritative |

Supporting product events: `research_correction`, `evidence_jump`, and `library_update`. They explain whether the new research workflow is adopted but are not substitutes for the canonical funnel.

## Retention events

| Event | Trigger | Required dimensions | Truth boundary |
|---|---|---|---|
| `library_save_intent` | An anonymous user explicitly chooses **Sign in & save** after a completed result | `page_path`, `platform`, `surface`, `login_state=anonymous`, `workflow_mode=single`, `outcome=started` | Intent only; never count as a saved item |
| `second_success_cross_day` | A successful transcript completes and this browser has a successful result from before today's local midnight | `signal=prior_day_local_history`, `outcome=succeeded` plus shared context | Conservative device-level cross-day signal; not a unique-user or subscription-retention claim |
| `library_return_cross_day` | A signed-in Library response contains at least one item created before today's local midnight | `surface=library`, `workflow_mode=single`, `outcome=viewed` plus shared context | Indicates a Library opened with older work; not proof that the same item was reused |

The pre-login save draft is held only in the current tab's `sessionStorage`, expires after 15 minutes, and is uploaded only after the user has explicitly chosen **Sign in & save** and authentication succeeds. Never include its content in analytics.

## Safe dimensions

| Dimension | Values/format |
|---|---|
| `platform` | `tiktok`, `instagram`, `facebook`, `upload`, `mixed`, `not_applicable`, `unknown` |
| `page_path` | Path only; query strings are deliberately removed |
| `login_state` | `anonymous`, `signed_in`, `unknown` |
| `plan_type` | `free`, `pro`, `monthly`, `annual`, `unknown` as currently produced by auth context |
| `workflow_mode` | `single`, `batch`, or `billing` |
| `provider` | `tikwm`, `rapidapi`, `upload`, `creem`, `unknown` |
| `failure_reason` | Bounded code such as `invalid_source`, `daily_limit`, `provider_unavailable`, `free_duration_limit`, `server_error` |
| first-touch fields | Allowlisted UTM values plus referrer hostname only, stored for the current tab in sessionStorage |
| `traffic_class` | `natural` by default; `release_qa` or `synthetic` only when the controlled `rt_traffic` query flag is supplied, then retained for the tab |
| `source_class` | Closed first-touch bucket: `chatgpt`, `google`, `bing`, `direct`, `referral`, `other`; no referrer URL or query is written to D1 |
| `landing_family` | Closed product family: `home`, `transcript`, `script_extractor`, `subtitle`, `translator`, `audio_extractor`, `batch`, `library`, `account`, `content`, `utility`, `other` |

## Formulas

- URL success rate = `transcription_completed / transcript_submit` for social platforms, excluding `quota` and explicit plan gates only when reporting resolver reliability.
- Resolver success rate = `resolver_succeeded / (resolver_succeeded + resolver_failed)`.
- Transcription completion rate = `transcription_completed / transcription_started`.
- Result adoption rate = distinct completed workflows with at least one `result_copy`, `result_download`, or successful `library_save` / `transcription_completed`.
- Batch completion rate = `batch_completed with succeeded > 0 / batch_started` and separately `sum(succeeded) / sum(item_count)`.
- Evidence coverage = matched or manually reviewed Hook/Problem/Solution/Proof/CTA fields / all five fields.
- Checkout conversion = `purchase / checkout_start`; authoritative revenue comes from Creem/D1, not GA4 alone.
- Time to transcript = `elapsed_ms` on `transcription_completed` (client-visible wall time).
- Time to usable brief = benchmark stopwatch from submit until a usable copy/download; it is not inferred from page duration.

## Reconciliation sources

1. GA4/Plausible: page, acquisition, UI adoption, and consent-aware funnel direction.
2. D1 `operational_funnel`: backward-compatible privacy-safe server stages and failure counts; migration 0006 is present in production.
3. D1 `operational_funnel_attributed`: the same server stages split only by bounded `traffic_class`, `source_class`, and `landing_family`; this source is unavailable until migration 0009 and the matching application release are deployed.
4. D1 `operational_metrics`: resolver/ASR attempts, successes, and billable duration by provider.
5. D1 billing tables and Creem: checkout/order/subscription truth.
6. Benchmark raw rows: stopwatch, correction cost, evidence and export scores.

Do not sum rolling and completed reporting windows. Do not treat GA4 absence as zero usage until the event is verified in DebugView/Realtime and Plausible.
