# GA4 and Creem attribution checklist

Date: 2026-08-01
Current evidence: GA4 previously showed `creem.io / referral` in a two-session sample. This is a real contamination risk but the GA4 admin setting is not modified by this task.

## Safe code mitigation completed locally

- GA4 `page_location` and `page_path` now contain the pathname only; checkout identifiers and arbitrary query values are not sent as page dimensions.
- Allowlisted first-touch UTM fields and referrer hostname are retained only for the current tab and attached to events after the Creem return.
- `purchase` keeps GA4's transaction id for deduplication but does not expose it as a page URL.
- No global `ignore_referrer=true` override was added because that could discard legitimate acquisition sources.

## Exact GA4 admin action — waiting for explicit backend authorization

1. Open the GA4 property that owns web stream `G-GKT8HWPBPM`.
2. Go to **Admin → Data collection and modification → Data streams**.
3. Open the ReelTranscript Web stream.
4. Open **Configure tag settings → Show all → List unwanted referrals**.
5. Add a condition using **Referral domain contains `creem.io`**. If live checkout network inspection shows a more specific Creem checkout hostname, add that hostname as a separate condition; do not add unrelated Creem documentation or marketing hosts.
6. Save. Editor-or-higher property permission is required.
7. Run one authorized checkout test from a uniquely tagged landing URL.
8. In Realtime/DebugView confirm `checkout_start` and `purchase` keep the original `entry_source/entry_medium/entry_campaign` and that the return is no longer attributed as `creem.io / referral`.
9. Recheck standard Acquisition reports after platform processing. Record `waiting_platform_refresh` until the report window has refreshed; old polluted sessions are historical and should not be rewritten as fixed.

Google documents unwanted-referral configuration specifically for third-party payment processors: https://support.google.com/analytics/answer/10327750
