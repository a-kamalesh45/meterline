# Pricing sources — research snapshot

Research date: 2026-12-20. Verify the rates against the official pages again during the submission week. All token rates are USD per million billable text tokens, unless noted. Standard rates are uncached and exclude optional tools, speed tiers, taxes, regional surcharges and discounts negotiated by customers. Model categories are approved catalogue proposals, separate from task-specific quality.

This snapshot comes from prior documentation research. The linked prices have not been checked against invoices or refreshed during submission preparation. Use [models.ts](server/src/data/models.ts) for the rates actually loaded by the [cost engine](server/src/services/cost-engine) and [batch policies](server/src/data/batch-policies.ts) for compatibility. The Gemini API used for text entry has [separate accounting](PROMPTS.md). Its live diagnostics do not validate this catalogue.

## Standard and batch prices

| Provider | API model ID | Category | Input | Output | Cached input | Batch input | Batch output | Batch cached input |
|---|---|---|---:|---:|---:|---:|---:|---:|
| openai | `gpt-6.3-astra` | flagship | $8 | $40 | $0.4 | $4 | $20 | $0.2 |
| openai | `gpt-6.2-sol` | mid-tier | $2 | $10 | $0.1 | $1 | $5 | $0.05 |
| openai | `gpt-6.1-terra` | mid-tier | $1 | $5 | $0.05 | $0.5 | $2.5 | $0.025 |
| openai | `gpt-6-luna` | small | $0.1 | $0.5 | $0.01 | $0.05 | $0.25 | $0.005 |
| anthropic | `claude-fable-5-2` | flagship | $8 | $40 | $0.2 | $4 | $20 | $0.1 |
| anthropic | `claude-opus-5-5` | flagship | $4 | $20 | $0.2 | $2 | $10 | $0.1 |
| anthropic | `claude-sonnet-5-5` | mid-tier | $2 | $10 | $0.1 | $1 | $5 | $0.05 |
| anthropic | `claude-haiku-5-5` | small | $0.1 | $0.5 | $0.01 | $0.05 | $0.25 | $0.005 |
| google | `gemini-4-carbon` | flagship | $4 | $20 | $0.2 | $2 | $10 | $0.1 |
| google | `gemini-4-neon` | mid-tier | $3 | $15 | $0.15 | $1.5 | $7.5 | $0.075 |
| google | `gemini-helium` | mid-tier | $1.5 | $7.5 | $0.075 | $0.75 | $3.75 | $0.0375 |
| google | `gemini-3.1-flash-lite` | small | $0.25 | $1.5 | $0.025 | $0.125 | $0.75 | $0.0125 |
| mistral | `mistral-large-4-0` | flagship | $0.7 | $2.1 | $0.07 | $0.35 | $1.05 | — |
| mistral | `mistral-5-flash` | mid-tier | $0.21 | $0.6 | $0.025 | $0.105 | $0.3 | — |
| mistral | `mistral-5-nano` | small | $0.105 | $0.3 | $0.0125 | $0.0525 | $0.15 | — |
| mistral | `ministral-3-3b-25-12` | small | $0.1 | $0.1 | — | $0.05 | $0.05 | — |
| deepseek | `deepseek-v4-pro` | flagship | $1.32 | $3.96 | $0.044 | — | — | — |
| deepseek | `deepseek-flash` | small | $0.3 | $1.2 | $0.006 | — | — | — |
| together | `moonshotai/Kimi-K3.1-Pro` | flagship | $2 | $10 | $0.2 | $2 | $10 | — |
| together | `meta-models/Muse-Glimmer-30B` | mid-tier | $0.35 | $1.5 | $0.04 | $0.35 | $1.5 | — |
| together | `Qwen/Qwen3.5-9B` | small | $0.17 | $0.25 | — | $0.17 | $0.25 | — |

A dash means a rate was not listed, not applicable, or not verified. It never means free. Together's listed batch rates are represented at the standard rates because these text models have no documented batch discount.

## OpenAI

- Pricing: https://developers.openai.com/api/docs/pricing — checked 2026-12-20.
- Cache behavior: https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-20.
- All four models: minimum cacheable prefix 1,024 tokens. Above 272,000 input tokens, standard and batch input/cache rates double and output rates increase by 1.5x, for the entire request.
- Cache write rates replace ordinary input charges for written tokens. Batch cache read and write rates are half of standard.

| Model | 30m cache write | 12h cache write | Batch 30m write | Batch 12h write |
|---|---:|---:|---:|---:|
| GPT-6.3 Astra | $10 | $20 | $5 | $10 |
| GPT-6.2 Sol | $2.5 | $5 | $1.25 | $2.5 |
| GPT-6.1 Terra | $1.25 | $2.5 | $0.625 | $1.25 |
| GPT-6 Luna | $0.125 | $0.25 | $0.0625 | $0.125 |

## Anthropic

- Pricing: https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-20.
- Cache behavior: https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-20.
- Batch caching: https://platform.claude.com/docs/en/build-with-claude/batch-processing — checked 2026-12-20.
- All four models have a 512-token cache minimum. Batch input, output and cache prices use the documented 50% discount; actual cache hits are best effort.
- Haiku 5.5 standard and batch input, output, cache read and cache write rates increase fivefold above 100,000 input tokens. The entire request is billed at the higher prices.

| Model | 5m cache write | 1h cache write | Batch 5m write | Batch 1h write |
|---|---:|---:|---:|---:|
| Claude Fable 5.2 | $10 | $16 | $5 | $8 |
| Claude Opus 5.5 | $5 | $8 | $2.5 | $4 |
| Claude Sonnet 5.5 | $2.5 | $4 | $1.25 | $2 |
| Claude Haiku 5.5 | $0.125 | $0.2 | $0.0625 | $0.1 |

## Google

- Pricing: https://aistudio.google.com/docs/pricing — checked 2026-12-20.
- Cache policy: https://aistudio.google.com/docs/caching — checked 2026-12-20.
- Gemini 4 Carbon, Neon and Helium support implicit caching with a 4,096-token minimum and no separate storage or write charge on the research date.
- Gemini 3.1 Flash-Lite explicit cache storage: $1.00 per million cached tokens per hour, or $0.50 in batch mode. The exact model-specific minimum prefix remains to be verified.
- Google has scheduled a Gemini 4 cache-writing rate of 1.25x the applicable ordinary input rate, starting January 12, 2027. The announced minimum default cache retention is 5 minutes. Record the effective date and verify again before using these future prices.
- Output token rates include billable thinking tokens.

## Mistral

- Pricing: https://docs.mistral.ai/inference/pricing — checked 2026-12-20.
- Cache policy: https://docs.mistral.ai/inference/conversations/advanced/prompt-caching — checked 2026-12-20.
- Batch policy: https://docs.mistral.ai/inference/batch-processing — checked 2026-12-20.
- Model availability and preview rates: https://docs.mistral.ai/resources/release-notes/2026-12-17-mistral-5-nano-and-flash-public-preview — checked 2026-12-20.
- Batch input/output values are derived from the provider's 50% discount. Combined cache rates in batch mode remain unverified and must not be assumed.
- Supported cache hits are counted in 64-token blocks. The Ministral 3 (3B) pricing table has no separate cached-input rate.
- Mistral 5 Flash and Nano are public preview models as of the research date.

## DeepSeek

- Pricing: https://api-docs.deepseek.com/quick_start/pricing/ — checked 2026-12-20.
- Cache policy: https://api-docs.deepseek.com/guides/kv_cache/ — checked 2026-12-20.

| Model | Peak input | Peak output | Peak cache hit | Off-peak input | Off-peak output | Off-peak cache hit |
|---|---:|---:|---:|---:|---:|---:|
| DeepSeek V4 Pro | $1.32 | $3.96 | $0.044 | $0.66 | $1.98 | $0.022 |
| DeepSeek V4.1 Flash 1214 | $0.3 | $1.2 | $0.006 | $0.15 | $0.6 | $0.003 |

Peak windows: 01:00–04:00 and 06:00–10:00 UTC on weekdays, excluding Chinese public holidays. Off-peak applies otherwise. No separate batch discount was verified. Caching is automatic and actual hit rates depend on reuse. The provider lists only two distinct direct API models, and legacy Flash aliases resolve to the current Flash model. The catalogue documents the deviation from the assignment's three-model-per-provider target.

## Together AI

- Serverless prices and exact API IDs: https://docs.together.ai/docs/serverless/models — checked 2026-12-20.
- Pricing: https://www.together.ai/pricing — checked 2026-12-20.
- Batch policy: https://docs.together.ai/docs/inference/batch/overview — checked 2026-12-20.
- The selected text models are not in the documented batch discount list. Their batch rates are therefore set equal to standard rates, resulting in zero batch discount.
- Batch caching behavior and model-specific minimum cacheable prefix were not established. Qwen3.5 9B does not have a listed cache rate.

## Phase 1 baseline cost

Baseline cost is an estimated undiscounted list-price expenditure, not an actual invoice.
Use `calculateWorkloadBaseline` for one workload or `calculateBaseline` for 1–20.
Both accept the exact API ID or composite ID with the matching provider and return
the composite ID. Quality ratings never exclude the current model.

### Decisions and trade-offs

1. Use standard list prices for comparable estimates. Actual billed rates may differ.
2. Use USD only. Currency conversion and exchange-rate fluctuations are outside this estimate.
3. Keep unrounded JavaScript numbers through aggregation. Round only displayed values.
   Binary floating point can introduce small errors, including loss of unit precision at large volumes.
4. Use average input tokens per request to determine long-context pricing. Only a value
   strictly above the catalogue threshold triggers both multipliers on the entire request.
   Averages can hide a mixture of short and long requests.
5. Assume peak pricing when traffic schedules are unavailable. Standard rates are the
   catalogue peak rates, so this may overestimate off-peak traffic.
6. Assume no existing discounts. Ignore caching, batch eligibility, routing, committed
   capacity and model substitutions. Eligibility alone does not establish actual savings.
7. Use pure TypeScript functions for pricing, workload calculations and aggregation.
   Results are reproducible for a fixed catalogue, which requires manual price updates.

### Formulas

For each direction (input and output), calculate independently.

- Monthly tokens = requests per month × average tokens per request.
- Effective price = standard USD per million tokens × applicable long-context multiplier (otherwise 1).
- Monthly cost for that direction = monthly tokens × effective price / 1,000,000.
- Total monthly cost = monthly input cost + monthly output cost.
- Annual cost = monthly cost × 12, assuming the same usage and prices each month.
- Sum the monthly and annual amounts separately across all workload lines.

For example, 10,000 GPT-6.3 Astra requests averaging 1,000 input and 250 output
tokens yield 10 million input and 2.5 million output tokens. At $8 and $40 per
million, this costs $80 + $100 = $180 monthly or $2,160 annually. Adding 10 million
DeepSeek Flash peak input tokens with zero output adds $3 monthly, bringing totals
to $183 monthly and $2,196 annually.

Invalid workloads, unknown models, missing or invalid standard prices and malformed
long-context rules fail the estimate. If the token-price product overflows, the
engine divides tokens by one million first. Non-finite totals raise an error
instead of returning a partial estimate.

## Phase 3 — standalone prompt caching

POST /api/analysis accepts an optional numeric `cacheHitRate` from 0 to 1. Each
workload returns a separate `caching` scenario on the current model. Never add
these savings to the alternative-model savings. No cache is created.

### Decisions and limitations

1. The default hit rate is 80%. It is an adjustable estimate, not measured traffic.
   100% represents an idealized warm cache. Actual reuse depends on traffic patterns,
   exact prefix matches, TTL, eviction and provider behavior. Automatic caching may
   already reduce the bill, so incremental savings may be lower.
2. Estimate eligibility using average input tokens per request. Multiply by the
   repeated prefix share, floor to complete documented blocks (otherwise whole
   tokens), then enforce the catalogue minimum. This cannot capture the actual
   distribution of request sizes or provider-selected breakpoints.
3. Choose the shortest documented write lifetime. This minimizes retention in
   the scenario but does not predict the hit rate. For OpenAI and Anthropic the
   scenario marks only the eligible prefix for writing. Misses on that prefix
   pay the total write price once, without adding the ordinary input rate.
   Automatic Gemini 4 and Mistral misses use normal input rates in this snapshot.
4. Where separate storage applies, assume one shared prefix continuously stored
   for 730 hours. This is a simplified estimate, not a cache lifecycle simulation.
   Storage does not guarantee hits. A missed read does not recreate the stored
   object. No separate creation or renewal schedule is verified in the current
   catalogue. A storage model with write charges requires verified lifecycle
   rules before it can be recommended.
5. Skip unsupported or unverified rates, modes and eligibility conditions.
   Flash-Lite's storage rate is known but its minimum is unknown. DeepSeek and
   the Together models with read prices also lack verified minima. The storage
   test supplies a synthetic minimum only in the test. No unknown rate is priced
   as free. Reverify the announced Gemini changes before using later pricing.

### Monthly calculation

Let N be requests, I average input tokens, P eligible prefix tokens per request,
and h estimated hit rate. Use USD per million tokens and the same peak and
long-context rules as the baseline, with the catalogue's distinct read and
write multipliers where applicable.

- Eligible tokens = N × P. Hits = N × P × h. Misses = N × P × (1 − h).
- Non-cacheable tokens = N × I − N × P.
- Input cost = (non-cacheable tokens × input rate + hits × read rate + misses × applicable miss rate) / 1,000,000.
- Separate storage cost, when applicable = P / 1,000,000 × hourly storage rate × 730.
- Total = input cost + storage cost + unchanged baseline output cost.
- Monthly savings = baseline − total. Annual savings = monthly savings × 12.
  Percentage = 100 × monthly savings / baseline, or zero for a zero baseline.
  Only positive savings qualify. Negative differences are diagnostics, never recommendations.

For 1,000 Astra requests with 4,000 input and 200 output tokens, a 50% repeated
prefix and 80% hit rate give $16 ordinary input, $0.64 reads, $4 writes and
$8 output. The monthly estimate falls from $40 to $28.64, saving $11.36 per
month or $136.32 per year. At zero hits, the same writes bring the total to
$44, so caching is not recommended.

## Phase 4 — standalone batch processing

The existing `batchEligibleShare` is the fraction of a workload that can wait
up to 24 hours. This scenario moves all of that fraction to batch processing.
It assumes equal average input and output lengths for both groups. Interactive
traffic should stay on standard processing. No jobs are submitted. Do not add
these estimates to model switching or caching savings.

### Timing evidence checked 2026-12-21

The engine requires a documented processing window or timeout within 24 hours.
Expiry bounds the wait but does not guarantee successful completion. Estimates
assume successful processing and exclude retries. Actual delays, queue limits,
file sizes and throughput vary by provider.

| Provider | Treatment |
|---|---|
| [OpenAI](https://developers.openai.com/api/docs/guides/batch) | Use the 24-hour window. Unfinished work can expire. |
| [Anthropic](https://platform.claude.com/docs/en/build-with-claude/batch-processing) | Use the 24-hour expiry. Some messages may remain unfinished. |
| [Mistral](https://docs.mistral.ai/resources/faq) | Use the default 24-hour timeout. Longer custom timeouts are outside this estimate. |
| [Google](https://ai.google.dev/gemini-api/docs/batch-api) | The 24-hour turnaround is a target. Withhold a recommendation. |
| [Together AI](https://docs.together.ai/docs/inference/batch/overview) | Jobs may exceed the best-effort window. The listed models also have no price reduction. |
| [DeepSeek](https://api-docs.deepseek.com/quick_start/pricing) | No verified batch rates in the catalogue. |

### Calculation

For N monthly requests and share s, the proposed batch volume is N × s and
standard volume is N × (1 − s). Keep fractional volumes. In each group multiply
its volume by the average input and output tokens per request separately.

- Group cost = (input tokens × group input price + output tokens × group output price) / 1,000,000 USD.
- Use the two catalogue rate pairs directly. Apply the documented OpenAI and Haiku long-context multipliers to both modes only above the per-request threshold.
- Original monthly cost uses standard rates for all requests. Scenario cost = standard group cost + batch group cost.
- Monthly savings = original − scenario. Annual savings = monthly savings × 12. Percentage = monthly savings / original × 100, or zero for a zero baseline.

Only positive savings on compatible workloads are recommended. A missing estimate
indicates no declared traffic, missing rates or unverified compatibility.
Proposed volumes in those cases describe user intent only.

For 1,000 Astra requests averaging 1,000 input and 200 output tokens, a 25%
share gives 750 standard requests ($12) and 250 batch requests ($2). The
total falls from $16 to $14, saving $2 per month or $24 per year (12.5%).

## Limitations for the cost engine

- The current workload schema gives average input/output tokens, repeated-prefix share and batch eligibility. It does not provide actual cache hits, cache writes, time-of-day volume, or the distribution of prompt lengths. Real savings depend on those values.
- Standard prices are a baseline estimate. Automatic caching may already lower a customer's actual bill.
- Future effective prices, regional/speed tier pricing, storage, long-context thresholds and off-peak traffic need explicit handling. Do not silently apply unverified discounts or combine incompatible levers.
- The category labels are model lineup proposals. Task ratings and explicit unknowns are documented in [MODEL_TIERS.md](MODEL_TIERS.md).
