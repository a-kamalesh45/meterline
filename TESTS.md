# Meterline tests

Use the latest Node.js 22 release and npm. From the repository root, run the same checks as CI.

```sh
npm ci --prefix client
npm ci --prefix server
npm run lint --prefix client
npm run lint --prefix server
npm run typecheck --prefix client
npm run typecheck --prefix server
cd server
npm test
```

## Eight assignment tests

Vitest runs once and exits. These tests use local catalogue data and Zod schemas. They need no credentials, environment files, network access or running server. Both files live in [server/src/tests](server/src/tests).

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

**LLM validation.** Local objects represent decoded JSON. The tests call the same [extraction schema](server/src/schemas/intake.schema.ts) used after OpenAI returns, then check catalogue membership or rejection by the [analysis schema](server/src/schemas/analysis.schema.ts). They never initialize an OpenAI client.

## Retained regression tests

From `server`, `npm run test:all` discovers the eight tests above and the pre-existing Vitest cases below. The HTTP suite opens a temporary loopback listener. It is separate from the eight offline CI checks. Related parameterized cases are grouped by file.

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

The existing [browser test](client/tests/analysis.test.mjs) checks draft restoration, model selection, reranking and conditional actions. It requires local services and is outside Vitest and CI.

## GitHub Actions

[CI](.github/workflows/ci.yml) runs on every push to `main` and pull request targeting `main`. A single Ubuntu job installs both lockfiles with Node.js 22, lints and type-checks both packages, then runs the eight tests. A failed command fails the job. No deployment or production secrets are configured. Open **Actions → CI** and check the run for the submitted commit.
