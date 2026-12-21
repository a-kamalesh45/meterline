# Meterline tests

Use the latest Node.js 22 release and npm. From the repository root, run the same checks as CI.

```sh
npm ci --prefix client
npm ci --prefix server
npm run lint --prefix client
npm run lint --prefix server
npm run typecheck --prefix client
npm run typecheck --prefix server
npm test --prefix server
```

## Verification record

| Check | Recorded outcome |
| --- | --- |
| GitHub Actions on `aee3eba` | Passed. CI checks both packages and runs the 14 focused server cases. |
| Frontend and backend on Vercel | Both deployments passed on the demonstrated revision. |
| Full server regression suite | 158 tests passed across 11 files during the earlier CI repair, before the final Helmet change. |
| Live Gemini with isolated PostgreSQL | A synthetic 2k monthly request description returned 2,000 after a 503 retry. The ledger settled. |
| Isolated budget migration | Example history and holds survived. A smaller caller cap and the $100 boundary were enforced. |

The deployment result does not establish browser automation coverage or email delivery. The live extraction check used an isolated ledger.

## Manual demonstration

The three-workload run produced these monthly estimates. Values retain the demonstrated precision.

| Calculation | USD |
| --- | ---: |
| Baseline | $308.50 |
| Technical plan | $295.825 |
| Technical savings, $308.50 minus $295.825 | $12.675 |
| Hypothetical commitment, $295.825 × 0.8 in this example | $236.66 |

The commitment scenario is separate from the technical savings. The [single-workload example](README.md#try-the-calculation) gives exact inputs for a reproducible baseline.

## Eight original assignment scenarios

The original six calculation tests and two validation tests are listed below. The current CI selection also includes six Gemini cases. The suite uses simulated provider and database responses and opens a loopback listener for HTTP checks. Both files live in [server/src/tests](server/src/tests).

| Test | File | Expected behavior |
| --- | --- | --- |
| Baseline cost | cost-engine.test.ts | 2,000 calls with 4,000 input and 200 output tokens each cost $64 + $16 per month, or $960 per year. |
| Model downgrade | cost-engine.test.ts | Terra meets the good chat quality floor. It costs $10 monthly and saves $70. The cheaper basic model cannot win. |
| Prompt caching | cost-engine.test.ts | Half the input repeats. At 80% hits, reads cost $1.28 and writes cost $8. Output stays at $16. Total cost is $57.28. |
| Batch processing | cost-engine.test.ts | 1,500 standard requests cost $60 and 500 batched requests cost $10. Only the latter receive the discount. |
| Combined optimization | cost-engine.test.ts | Switching, batching and caching leave $0.6405 before commitment. All contributions reconcile to $79.4876 in final savings. |
| Committed capacity | cost-engine.test.ts | A local copy of Flash-Lite assumes a known cache minimum to exercise storage. The 20% discount saves $1.88 on $9.40 of tokens. Storage stays at $1.46, giving an $8.98 total. |
| Valid LLM output | intake-validation.test.ts | The catalogue ID and provider match. Provided values, the inferred task and explanation, and a missing batch share survive parsing. |
| Invalid LLM output | intake-validation.test.ts | An unknown model and negative volume produce errors on both fields. The analysis schema also rejects the raw draft and its invalid unwrapped values. |

**Double-counting.** With basic quality allowed, the engine can route 400 calls or switch all 2,000 to Luna. A full switch leaves $1 and no separate routing credit. Batch pricing lowers the cost to $0.875. Caching then saves $0.2345. Adding isolated estimates would claim $127.52 against an $80 bill. The test checks the intermediate amounts, the independent final cost of $0.5124 and the sum of contributions against baseline minus final cost.

**LLM validation.** Local objects represent decoded JSON. The tests call the same [extraction schema](server/src/schemas/intake.schema.ts) used after Gemini returns, then check catalogue membership or rejection by the [analysis schema](server/src/schemas/analysis.schema.ts). The additional tests run the Google SDK against a simulated HTTP response. They cover a successful retry with cache and thinking-token accounting, credential rejection, quota exhaustion, sustained 503, gateway timeout and malformed JSON. They also check that private test strings stay out of the response and logs.

## Retained regression tests

From `server`, `npm run test:all` discovers the focused files above and the additional Vitest cases below. The HTTP suite opens a temporary loopback listener. The broader API suite is outside the focused CI selection. Related parameterized cases are grouped by file.

| File under server/src/tests | Behaviors covered |
| --- | --- |
| cost-engine/baseline.test.ts | List rates, fractional tokens, zero output, peak pricing, identifiers, invalid input, overflow and invalid prices. |
| cost-engine/recommendations.test.ts | Context limits, quality and provider filters, preview and migration warnings, long decoding, savings, ranking weights, ties, reranking, fallback and invalid weights. |
| cost-engine/caching.test.ts | Write rates, hit rates, prefix thresholds, block rounding, unsupported conditions, shared storage, long context and zero costs. |
| cost-engine/batch.test.ts | Zero, partial, full and fractional traffic, replacement pricing, missing and non-beneficial rates, turnaround limits and zero costs. |
| cost-engine/routing.test.ts | Default, boundary, fractional and invalid shares, model category, quality, context, provider constraints, ties, fallback and long-context rates. |
| cost-engine/combined.test.ts | Attribution, fallback, split traffic, cache stacking, batch exclusion, long context, shared storage, quality floors, ties and aggregate reconciliation. |
| catalogue.test.ts | Provider and ID matching, uniqueness, aliases, cache, batch, context and storage prices, unavailable features and quality separation. |
| quality.test.ts | Task coverage per model, task-specific ratings, unavailable tiers, unrated baselines and current-model exclusion. |
| api.test.ts | Health, CORS, catalogue, complete plans, routing, batching, caching, invalid settings, aggregation, ranking, switching and safe error responses. |

The existing [browser test](client/tests/analysis.test.mjs) checks draft restoration, model selection, reranking and conditional actions. It requires local services, Chrome and Playwright resolvable by Node. Playwright is not declared in the client package. Run `node --test client/tests/analysis.test.mjs` from the root against a disposable test project. It is outside Vitest and CI.

## Additional commands

From the repository root after installing dependencies, run the following separately from the CI checks.

```sh
npm run test:all --prefix server
npm run build --prefix server
npm run build --prefix client
```

## Optional integration checks

1. With a test Supabase project migrated, compare the [README baseline](README.md#try-the-calculation) with structured input. Check a saved snapshot in another browser. Verify generic labels and absence of contact data.
2. From `server`, `npx tsx src/tests/check-gemini.ts` makes a real request and uses ledger capacity. It expects 2,000 monthly requests. Use a test project and synthetic inputs. This check alone does not exercise browser CORS.
3. Exercise a missing field, a blank explanation, an unsupported enum, a numeric string and a mismatched provider in controlled fixtures. Confirm invalid drafts are rejected, safe paths appear in logs and the editor remains usable.
4. Verify email only with a controlled recipient. Distinguish saved lead, accepted send and inbox delivery. See [email handling](ARCHITECTURE.md#snapshots-and-contact-requests).

## GitHub Actions

[CI](.github/workflows/ci.yml) runs on every push to `main` and pull request targeting `main`. A single Ubuntu job installs both lockfiles with Node.js 22, lints and type-checks both packages, then runs the two focused server files. A failed command fails the job. The workflow runs without production credentials. The full regression suite and browser check are separate commands.
