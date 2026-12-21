# Product metrics

## Evidence available today

| Observation | What it establishes |
| --- | --- |
| 21 catalogue entries across six providers | Static coverage in [models.ts](server/src/data/models.ts). No inference about customer adoption. |
| 158 server tests passed in 11 files on an earlier run | Regression evidence before the last normalization edits. [Scope](TESTS.md) |
| One documented live extraction returned 2,000 monthly requests after a 503 retry and settled at $0.000433 in an isolated ledger | One synthetic example. The ledger amount is an estimate, and the result does not establish a production success rate. |

No verified counts were supplied for visitors, active teams, completed customer analyses, conversions, revenue or realized savings. Sample portfolio values and test requests are excluded from product results.

## Proposed primary measure

Count weekly **unique teams that complete an analysis and identify a change they intend to test**. Confirm intent in a follow-up or explicit feedback form. This is more useful than summing projected savings across repeated edits of the same workload. The current app lacks a reliable team identity and that confirmation event, so this cannot yet be computed.

## Measurement plan

| Question | Definition | Evidence needed |
| --- | --- | --- |
| Can people finish? | Sessions with a successful non-sample analysis divided by sessions starting a new workload | Anonymous start and result events, deduplicated per session |
| Is text entry useful? | Reviewed drafts reaching analysis divided by extraction attempts | Attempt, review and submission events, including fallback |
| How often does extraction fail? | Failed intake requests by reason divided by total intake requests | HTTP outcomes and sanitized reason codes, separating 429, timeout, invalid draft and ledger failure |
| How long does a result take? | Median and 95th percentile from submit to rendered result | Client timings for manual and text flows separately |
| Do reports persist? | Saved results divided by non-preview save attempts | Distinct request IDs and storage outcomes, including failures |
| Do users request contact? | Distinct reports with a lead divided by eligible saved reports | Deduplicated report and lead records, split by intent |
| Were savings realized? | Comparable pre-change cost minus post-change cost at matched volume and task mix | Voluntary invoice follow-up and quality checks, separate from modeled savings |

## Collection boundaries

Reports show successful saves. They miss previews, failed writes and abandoned sessions. Ledger entries include reservations and failures, so request counts cannot serve as a success denominator. An email accepted by a provider is not evidence that the report was read.

Start with weekly aggregates, exclude synthetic and internal runs, and report denominators alongside rates. Avoid recording prompts, emails, link IDs or raw IP addresses in analytics. **Author input needed** Add only dated measurements with an identifiable source and observation window.
