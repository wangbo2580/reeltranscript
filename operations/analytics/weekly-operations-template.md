# ReelTranscript weekly operating table

Week: `YYYY-MM-DD` to `YYYY-MM-DD`
Data freshness cutoff: `[UTC timestamp]`
Overall evidence state: `verified / partial / missing / waiting_platform_refresh`

| Layer | Metric | This week | Prior week | Source | Evidence state | Reconciliation / action |
|---|---|---:|---:|---|---|---|
| Search | Qualified non-brand impressions |  |  | GSC/Bing | missing | Keep Google and Bing windows separate |
| Search | Non-brand clicks |  |  | GSC/Bing | missing |  |
| Search | Queries in Top 20 |  |  | GSC/Bing | missing |  |
| Acquisition | Qualified landing views |  |  | GA4/Plausible | missing | Exclude internal/test traffic if configured |
| Acquisition | Valid referral domains gained |  |  | Backlink/distribution ledger | missing | Count relevant, live, clickable domains only |
| Use | Transcript submits |  |  | GA4/Plausible + D1 | missing |  |
| Reliability | Resolver success rate |  |  | D1 operational metrics/funnel | missing | Split platform/provider |
| Reliability | Transcription completion rate |  |  | D1 operational funnel | missing | Split reason and workflow mode |
| Speed | Median/P90 time to transcript |  |  | GA4 export/benchmark | missing | Client wall time |
| Activation | Result adoption rate |  |  | GA4/Plausible | missing | Copy/download/save at least once |
| Activation | Batch item completion rate |  |  | GA4 + D1 | missing | `succeeded / item_count` |
| Activation | Markdown/CSV export users |  |  | GA4/Plausible | missing |  |
| Retention | 7-day returning research users |  |  | GA4 | missing | Do not infer before enough elapsed time |
| Commercial | Pricing views |  |  | GA4/Plausible | missing |  |
| Commercial | Checkout starts |  |  | GA4 + D1 | missing |  |
| Commercial | Confirmed purchases |  |  | Creem + D1 | missing | Exclude samples/unpaid checkouts |
| Cost | Resolver calls / ASR minutes |  |  | D1 | missing | Split TikWM/RapidAPI/upload |

## Weekly decision

- Facts:
- Judgment:
- Actions (maximum three, each with owner and verification point):
- Gaps:
- Decision: `Kill / Iterate / Scale / insufficient_data`
- Decision evidence state: `verified / partial / missing / waiting_platform_refresh`

No Kill/Iterate/Scale conclusion is valid while core events are not verified or a platform is still refreshing.
