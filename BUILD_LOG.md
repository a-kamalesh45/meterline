# Building Meterline

I found the Credex assignment late. I had about two and a half days of the six-day window to build Meterline. If a team changes its model, how much of the original bill is still available to save through caching and batching?

## Starting with a bill I could check by hand

The [first commit](https://github.com/a-kamalesh45/meterline/commit/2fe424e) already contains pricing research, task tiers, a baseline calculator, eligibility, ranking and tests. That ordering mattered. A polished savings number would be hard to defend if it depended on a language model remembering a price.

Take 2,000 monthly calls with 4,000 input tokens and 200 output tokens. At the snapshot Astra rates the inputs cost $64 and the outputs $16. That $80 fixture became a way to check several decisions with the same traffic. A cheaper model can still be a bad recommendation if it misses the user's task-specific quality requirement. I kept the baseline visible even when evidence for its quality was missing, and excluded unrated alternatives for the requested task.

I used provider pricing pages for token rates, then looked at task-specific evidence separately. A model positioned as a flagship could still lack evidence for a particular task. I left those ratings unknown. [Prices](PRICING_SOURCES.md) and [quality judgments](MODEL_TIERS.md) have different evidence and can go stale independently. The catalogue includes preview and conditional rates. I would ask a team to run a task evaluation before treating any proposed substitution as safe.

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

I made the planner evaluate allocations, price each segment and attribute the differences between consecutive amounts. The test checks that contributions sum to $79.4876. This deliberately extreme example checks arithmetic. It says nothing about what a real support team can save. I also separated the ranked alternatives from the lowest-cost combined plan. Changing a display preference should not silently change which traffic can be batched.

## Turning text into editable inputs

A description like "our support chatbot handles 2k requests per month" gives a useful volume and says nothing about output length. Treating every absent field as zero would make incomplete information look like a bargain. The [prompt](PROMPTS.md) asks for a value, its provenance and an explanation for inferences. The editor lets the user correct the draft. The analysis endpoint then validates the ordinary workload again.

This split limited the effect of the later provider change. The language model only prepares a draft. It cannot add a model to the catalogue, quote a price or select the winning plan.

## Redesigning the path through the app

The first version already had a dashboard. In `9daba0d` I changed the landing page, workload editor and results flow. I wanted someone with no usage data handy to be able to judge the output first. The landing page offers a sample alongside New analysis. The dashboard labels its sample data, and the sample analysis runs a predefined workload through the API.

As I added more controls, the report needed to answer two questions in order. What changes the bill today? What would require a commercial agreement? I kept technical savings separate from committed capacity and reused the combined report view for shared results. Otherwise the extra discount could look like savings a developer could achieve just by changing code.

## Saving and sharing a result

I grouped several changes in `d34ef22`. Reports needed to survive a page reload and stay meaningful after a price update. I stored the inputs, assumptions and result together in Supabase. A retry uses a request ID and revision so that an uncertain write can be retried without silently replacing the calculation. The later `96eccb3` changes touched storage, configuration and the client API calls. A completed calculation can still be displayed if saving fails.

I used a public UUID and a small, explicit set of shareable fields. This kept the report easy to forward. There is a real privacy trade-off. Anyone who gets the link can see the workload volumes and model choices even though names and contact data are omitted.

I saved the lead before attempting a Resend email. The request waits for the provider, which avoided a separate worker but left an uncertain result if the request timed out. The database tracks attempts and the sender reuses an idempotency key. A provider ID tells me the email was accepted. I have no evidence of inbox delivery.

I also moved rate checks and spending reservations into Postgres. Separate Vercel instances cannot rely on one process's counters. A row lock lets them agree on what is still available. That extra database dependency became important later.

## Deploying the web app and API

I deployed the frontend and Express API as separate Vercel projects. A successful health request left a second question open. Could the browser read the response? In `96eccb3` I changed the CORS callback to compare the browser origin with `CLIENT_URL`. The client needs the API origin without `/api` because the request helper adds that path.

The next few commits were small because I was working through deployment failures. `146e928` adjusted TypeScript imports, `17e85ec` changed the build and entry point, and `e960c4b` dealt with Helmet in an ES module. The [server entry](server/index.js) exports the app compiled by the project's own TypeScript settings. Local development uses a separate listener. I also went through two OpenAI-specific fixes for callback types and the named SDK import.

## Replacing the extractor

OpenAI returned HTTP 429 because the account was out of credits. I switched extraction to Gemini 3.1 Flash-Lite for its free-tier option. I kept the OpenAI entries in the optimizer. A person estimating an OpenAI bill should still be able to select the model they actually use.

This work landed in `fdab772`. Several failures looked alike in the browser, so I worked through them in smaller steps.

1. **Availability.** Model lookup succeeded, but even “Reply OK” returned a high-demand 503. A later minimal response took about ten seconds. The API has a 15-second deadline and the browser allows 18 seconds. I kept the deadline and added up to two short retries with jitter for explicit 503 responses when time permits.
2. **Schema complexity.** One retry got through the overload and exposed a 400. The full JSON schema produced too many states for Gemini. I removed selected length, array and numeric bounds from the provider schema and kept them in Zod. Sending the whole local schema had seemed like the simplest way to avoid drift. It made generation fail before there was anything to validate.
3. **Budget accounting.** Failed attempts left outstanding reservations. The $5 allowance filled up, and changing an environment variable alone could not raise the SQL ceiling. I added a $100 test ceiling migration that preserves history. The isolated PostgreSQL check enforced both smaller budgets and the new ceiling. A live Gemini retry extracted 2,000 monthly requests and settled there. One hosted attempt returned `LEDGER_UNAVAILABLE`. That distinction matters when setting up another deployment.
4. **Draft validation.** A later `invalid_draft` log told me JSON parsing had succeeded, but gave me no field name. I added limited whitespace, case and blank-value normalization and started logging field paths and rule failures without the original text. I couldn't recover the exact offending field from the earlier log.

## Getting CI and Vercel green

The new validation introduced a TypeScript problem. Inside the generic Zod helper, TypeScript could see provenance and explanation but could not prove that `value` existed. In `3e5c7e0` I moved those checks to the concrete draft and kept the issue paths on the affected fields. This preserved the validation rules without casts or suppressed errors.

A clean install then exposed missing Rolldown platform packages before Vitest could start. I restored the lockfile entries at the existing version and updated the workflow actions. The focused suite passed locally, as did 158 regression tests at that stage. The final Helmet change came afterwards.

The Gemini changes had brought back a direct Helmet import. In `aee3eba` I restored `createRequire(import.meta.url)` in the Express app. Both Vercel deployments and GitHub CI passed on the demonstrated revision.

In my three-workload demo, the monthly baseline was $308.50 and the technical plan came to $295.825. The $12.675 difference was much smaller than in the arithmetic fixture. The hypothetical commitment brought the estimate to $236.66. Keeping those numbers separate made it clear what would depend on a contract.

## How I used AI assistance

I used Codex to trace the extraction path, draft SDK changes, add mocked responses, investigate the budget functions and help organize these notes. I set boundaries in the [development prompts](PROMPTS.md). The provider change had to preserve the optimizer, and the budget change had to keep existing records.

I checked the work against the data that came back. When the first explanation pointed to provider demand, I asked for a minimal call followed by structured extraction. That exposed the separate schema problem. When a local run passed, I checked which database it used. I also asked for the exact workflow commands after CI caught the type error. A passing example and a clean installation answer different questions.

## What I would still check

The estimates depend on averages, public rates and judgment about quality. I would compare one real invoice with the same period's usage and evaluate a proposed switch on representative prompts. Repeated failed extractions can still consume the day's internal allowance. Price-drop requests record interest, and a shared report is accessible to anyone who has the link. Those limits matter before offering this to a team with sensitive production traffic.
