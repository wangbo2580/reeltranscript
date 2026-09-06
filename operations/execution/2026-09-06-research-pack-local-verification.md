# Research pack expansion — 2026-09-06

Status: LOCAL_VERIFIED / BROWSER_PARTIAL / NOT_COMMITTED / NOT_DEPLOYED.

## Authorized scope

User approved the expansion plan and explicitly retained acquisition responsibility. No outreach, external publishing, automated monitoring, payment/model calls or production changes performed. Previous repair changes and unrelated operations files preserved.

## Implemented

- Shared browser-local research pack on successful single-link transcription results (not translated output) and completed batch results. Existing TXT/CSV/JSON/Markdown exports remain unchanged. Separate upload-only tool not modified.
- Three explicit tasks: compare evidence, build a brief, plan original content. Pack contains source IDs, safe provenance links, full source transcript, supplied segment times and current matched/manual/unresolved fields. Failed or unfinished sources remain explicit without exporting raw errors.
- No additional provider call, quota charge, cloud save or automatic AI transmission. User reviews a read-only snapshot before explicitly copying to their own assistant. Clipboard-denied path exposes a manual-copy preview.
- Signed query parameters, fragments and credential-bearing/non-HTTP source URLs are excluded from provenance. Transcript text remains user-visible evidence; the user must review it before sharing.
- Long JSON payloads split losslessly at 10,000 Unicode code points, with numbered parts, task instructions repeated and wait-until-complete guidance. Character limit is not a token/model context guarantee. Users with oversized inputs should use a smaller source set. No excerpt picker added in this version.
- Source content is explicitly untrusted evidence, not instructions. Prompt asks downstream AI to distinguish evidence/inference and avoid performance or causal claims. This is guidance, not a guarantee of downstream AI correctness or prompt-injection immunity.
- Existing /batch page includes an isolated original fictional three-script walkthrough, illustrative timestamps, explicit manual review and unresolved proof, plus a human-authored sample brief. It is NOT an actual video transcription, customer case, provider canary, or verified performance case. No fake video URLs, customer metrics, automatic batch submission or draft overwrite.
- Events research_pack_prepared and research_pack_copied carry only surface, task, demo flag and part counts; no transcripts, source URLs, project names or prompts. Copy event fires only after clipboard success; multi-part copies are events, not unique adopted users. Demo remains separate. Existing analytics consent applies.

## Verification

- npm run check: PASS — TypeScript, ESLint, Node 48/48, Vitest 71/71, Next production build.
- Six new pack tests cover provenance, unsafe URLs, failed sources, empty inputs, Unicode-safe reassembly, demo/manual/unresolved states.
- Existing quota-refund/payment/paid-rights regression tests retained and passing.
- git diff --check: PASS (Windows line-ending notices only).
- React review: shared component, browser interaction in event handlers, no extra fetch/effects, serializable server-to-client demo data, native labelled controls and live status. Next.js client boundary rules applied.
- Browser CLI unavailable; application browser loaded local production /batch successfully and exposed the original batch controls plus collapsed example without blank page/error overlay in the accessibility snapshot. Clipboard success/failure, narrow-screen layout and full interactive flow NOT browser-verified. No real transcript submitted.
- Existing Next middleware deprecation warning remains, unrelated to this work.
- On stopping the local server, logs showed auth/me calls fail under plain next start because Cloudflare context is absent. The rendered page is not proof of working local auth/entitlements. Full backend/browser acceptance requires the Cloudflare preview runtime; no production fault inferred and runtime configuration was not changed. Local server stopped after the check.

## Next gate

Finish clipboard/mobile interaction QA and obtain deployment authorization. Acquisition belongs to the user. After release, evaluate real non-demo task adoption before adding persistent projects, MCP or automation; do not treat these changes as proven conversion/retention improvement.
