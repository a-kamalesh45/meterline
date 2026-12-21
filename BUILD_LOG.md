# Building Meterline

I found the Credex assignment late. I had about two and a half days of the six-day window to build Meterline. If a team changes its model, how much of the original bill is still available to save through caching and batching?

This account follows the repository history and development troubleshooting notes. Several phases landed together. Commit order is a better guide to the work than a reconstructed hour-by-hour diary.

## Starting with a bill I could check by hand

The [first commit](https://github.com/a-kamalesh45/meterline/commit/2fe424e) already contains pricing research, task tiers, a baseline calculator, eligibility, ranking and tests. That ordering mattered. A polished savings number would be hard to defend if it depended on a language model remembering a price.

Take 2,000 monthly calls with 4,000 input tokens and 200 output tokens. At the snapshot Astra rates the inputs cost $64 and the outputs $16. That $80 fixture became a way to check several decisions with the same traffic. A cheaper model can still be a bad recommendation if it misses the user's task-specific quality requirement. I kept the baseline visible even when evidence for its quality was missing, and excluded unrated alternatives for the requested task.

The cost of that decision is ongoing maintenance. [Prices](PRICING_SOURCES.md) and [quality judgments](MODEL_TIERS.md) have different evidence and can go stale independently. The catalogue includes preview and conditional rates. I would ask a team to run a task evaluation before treating any proposed substitution as safe.

## The mistake a savings calculator can make

Commit `9daba0d` brought together the editor, sample results, extraction, routing, batching and combined estimates. The difficult part was getting individual recommendations and a portfolio total to tell the same story.

With half the input repeated, 80% cache hits and a quarter of requests eligible for batch, the [combined fixture](server/src/tests/cost-engine.test.ts) shows how adding standalone opportunities would suggest $127.52 of savings on an $80 baseline. A full switch already moves every request. There is no traffic left on the original model to earn a second routing credit.

| Step in that fixture | Monthly cost remaining |
| --- | ---: |
| Original model | $80.00 |
| Switch all traffic with basic quality allowed | $1.00 |
| Apply eligible batch rates | $0.875 |
| Price caching on compatible traffic | $0.6405 |
| Apply the hypothetical commitment | $0.5124 |

The planner therefore evaluates allocations, prices each segment and attributes the differences between consecutive amounts. The test checks that contributions sum to $79.4876. This deliberately extreme example checks arithmetic. It says nothing about what a real support team can save. I also separated the ranked alternatives from the lowest-cost combined plan. Changing a display preference should not silently change which traffic can be batched.

## Turning text into editable inputs

A description like "our support chatbot handles 2k requests per month" gives a useful volume and says nothing about output length. Treating every absent field as zero would make incomplete information look like a bargain. The [prompt](PROMPTS.md) asks for a value, its provenance and an explanation for inferences. The editor lets the user correct the draft. The analysis endpoint then validates the ordinary workload again.

This split limited the effect of the later provider change. The language model only prepares a draft. It cannot add a model to the catalogue, quote a price or select the winning plan.

## Saving a result without losing it to a storage error

Commit `d34ef22` groups several features, including the [snapshot design](PHASE8.md), email, sharing, counters and CI. A failed response after a write is ambiguous. Repeating the insert with a new identity could create a duplicate. The server returns a retry identity and a revision. If a recalculation changes the result, a conflict requires another review. If saving is unavailable, a completed calculation can still be shown. The later `96eccb3` changes touched both report handling and the boundaries between the web app and API.

## Phase 9 · Transactional email

Resend was already installed. The Express request waits for the SDK, which removes the need for a separate worker. Lead persistence commits first. A PostgreSQL row lock, per-attempt completion check and stable provider idempotency key coordinate retries. Without webhooks the strongest claim available is provider acceptance. An uncertain send remains pending. No background action discovers or emails historical leads.

Files include server/src/config/resend.ts, services/email.service.ts, services/email-status.service.ts, services/report-email.template.ts, the lead controller, report service, schemas, client lead service and report-actions.tsx. Apply server/database/phase9.sql.

## Phase 10 · Sharing

A single Express projection serves the saved-report route and validates that the emailed report is displayable. Explicit schemas strip nested free text. Generic workload labels protect names while sharing volumes and model choices. A forwarded URL grants read access. Metadata contains aggregate estimates only. The read-only page reuses CombinedReport and fetches the saved snapshot with no-store. The image can be cached because report results are immutable. Draft recreation goes through local browser storage with a replacement confirmation. There is no server-side copy until the visitor runs a new analysis.

Files include the report controller, report schema and service, client/src/app/reports/[id]/page.tsx and og/route.tsx, public-report.tsx, share-report.tsx, combined-report.tsx, report-actions.tsx, workloads.tsx, public-report.ts and shared analysis and workload schemas. No new table or social SDK was necessary.

## Phase 11 · Abuse and spending

The original usage totals and holds remain authoritative. Exact numeric balances and integer microdollar RPC arguments avoid floating-point deductions. The model context ceiling is deliberately much larger than normal prompts, reducing concurrency near the daily limit in exchange for a conservative bound. The ledger retains ambiguous costs indefinitely. Short and daily counters share one locked row per address hash and action per day. This adds one database round trip and makes protected endpoints dependent on PostgreSQL. The deterministic calculation path stays independent of these checks.

See the [ledger functions](server/database/phase11.sql), [budget checks](server/src/services/intake-budget.ts) and [rate limiter](server/src/services/rate-limit.ts).

See [deployment and verification](DEPLOYMENT.md) for migration order, limitations and manual checks.

## Getting the two Vercel projects to agree

The browser and the Next.js server both need to reach Express. `96eccb3` changed the CORS origin callback. The frontend build takes an API origin without `/api`, while the API compares the browser origin with `CLIENT_URL`. A successful health request from a terminal alone cannot prove a browser will be allowed to read the response.

The deployment commits show several attempts. `146e928` added synthetic default import support, `17e85ec` adjusted the server entry and dependencies, and `e960c4b` addressed Helmet module loading. `f6cb778` and `f9955ef` dealt with OpenAI callback types and imports. Some intermediate fixes are gone. The submitted [Vercel entry](server/index.js) exports the Express app compiled by the project's TypeScript build, and the current app imports Helmet directly. Local development starts a listener separately. Both projects are deployed according to the developer. The exact production revision still needs a browser smoke check.

## Debugging the provider migration

The original OpenAI integration returned HTTP 429 for exhausted credits. I moved extraction to Gemini 3.1 Flash-Lite for its free-tier option. The OpenAI catalogue rows still belong in a cost comparison. Commit `fdab772` includes the SDK replacement, accounting changes and draft diagnostics. Its subject says "extractor fixed". The evidence supports a narrower conclusion.

| Observation | Decision and remaining risk |
| --- | --- |
| Model lookup succeeded and listed content generation. Even a tiny request returned a high-demand 503, then later succeeded. | Retry explicit 503s at most twice with backoff and jitter inside 15 seconds. Slow responses can still exhaust the deadline. |
| A retry exposed a separate HTTP 400 about too many schema states. | Remove selected numeric, string and array bounds from the provider schema. Keep the strict Zod checks locally. |
| Repeated failed attempts left conservative reservations. A full day returned `BUDGET_FULL`. | Support a $100 testing ceiling with a separate migration. Preserve historical holds and keep $5 as the unset default. This cannot increase provider quota. |
| A live Gemini request against isolated PostgreSQL recovered from a 503, returned 2,000 monthly requests and settled. The hosted attempt returned `LEDGER_UNAVAILABLE`. | Treat provider success and hosted persistence as separate checks. Confirm the hosted migration before using the higher ceiling. |
| A later `invalid_draft` log identified no field. | Normalize limited formatting differences and log field paths, types and rules. The original bad field is unknown. The last change still needs a repeat run. |

The most useful debugging step was reducing the request to "Reply OK". It isolated a provider failure before I spent more time changing the schema. The next successful connection then exposed a second, independent problem.

## AI-assisted work and review

I used Codex to inspect the code, propose and edit the Gemini integration, trace API errors, add simulated responses, investigate the SQL ceiling and prepare this documentation. [Prompt excerpts](PROMPTS.md) record the scope I gave it. A useful constraint was to keep the pricing engine and model catalogue untouched during provider work. Another was to leave live holds alone and exercise the migration against an isolated database.

The main review lesson was to ask which layer a passing check actually exercised. A mocked SDK response can verify request shape. A live provider response can verify structured generation. Neither establishes that the deployed browser, API and hosted ledger worked together. The [test record](TESTS.md) separates these checks. The latest normalization pass was explicitly left for manual testing.

## Where I stopped

Under the shorter build window I kept model evaluation, invoice imports and automatic production routing outside the implementation. The business documents describe proposals. No customer evidence or realized savings were supplied. My first follow-up would be to confirm one deployed round trip with a synthetic workload, inspect the saved snapshot, and compare the result with the hand calculation above.
