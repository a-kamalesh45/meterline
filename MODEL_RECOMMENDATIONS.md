# Meterline model recommendations

## Phase 6 — combined financial plan

Each analysis returns a project `combined` summary and one `combined` plan per
workload. The price comparison is independent of the three ranked standalone
alternatives. Ranking preferences change the comparison list. They never
lower the quality floor or restrict the financial search to three models.

### Search and eligibility

1. Include the unchanged baseline. If quality or context cannot be established
   for the current model, keep it only as a reference fallback. Check every
   alternative against provider permission, task quality and token limits.
   A model with an equal or higher ordinary price may still cost less after
   technical changes. Use the entire eligible catalogue for full switches.
2. Compare keeping, switching all requests, and (for a share strictly between
   zero and one) routing that share to each cheaper eligible small model.
   Routing requires the retained model to qualify too. A full switch and a
   partial route are mutually exclusive. At 100%, the full switch search
   already includes all eligible small models.
3. For each model allocation, independently price standard, cached standard,
   batch with a standard remainder, and each valid cache choice on those
   segments. Reuse that model's effective list, peak, long-context, cache
   read/write and batch prices from [pricing sources](PRICING_SOURCES.md).
   The batch option moves all declared eligible requests or stays off.
   Routed allocations inherit the same average token lengths, batch share,
   repeated prefix and estimated hit rate. Each model needs its own cache.
4. Only verified batch-cache combinations may use batch-specific cache rates.
   Otherwise the batch segment pays ordinary batch rates and only the standard
   remainder can use caching. Missing rates never become free tokens. For one
   shared cache instance count one 730-hour storage bill. When both segments
   use it, budget the higher applicable storage charge once. Separate models
   never share a cache instance or hits. No live storage-priced model currently
   has all eligibility metadata verified.
5. Each allocation has independent costs and no shared model capacity constraint,
   so minimizing each segment separately minimizes their sum. Compare final
   monthly costs including the hypothetical discount, rejecting any technical
   total above baseline. Exact ties prefer keeping, then switching, then routing,
   then lower technical cost and ascending model ID. Within a segment the first
   minimum wins, considering ordinary pricing before caching and batching.
   Partial routing can lose to both pure strategies because the per-request
   prices are linear and both models can serve the entire workload.

### Savings attribution

Let B be baseline, A the selected allocation at standard prices, D that same
allocation after batching, T remaining token charges including writes after
caching, and S separate storage. Technical monthly cost C = T + S.

- Allocation savings = B − A, assigned to either switching or routing, never both.
- Batch savings = A − D. Cache savings = D − C.
- Hypothetical commitment savings = 0.20 × T. Storage is excluded.
- Final monthly cost F = C − commitment savings.
- Technical savings = B − C. Total savings = B − F. Annual amounts multiply
  monthly values by 12. Divide savings by baseline and multiply by 100 for
  percentages, with zero for a zero baseline.

These signed contributions telescope to total savings. An intermediate step
can increase cost if it enables a larger later saving. Never sum the standalone
comparisons. Project totals sum workload costs and contributions, then compute
percentages against the project baseline. The **20%** discount is fixed by the
assignment. Availability, eligibility of all remaining token charges and
stacking are hypothetical commercial assumptions. No contract, provider job,
classification gateway, lead capture or notification subscription is created.

Example with same-provider OpenAI chat, cheapest acceptable quality, 1,000
requests, 4,000 input and 200 output tokens each, 50% prefix reuse, 80% hits
and 50% batch eligibility. Astra costs $40. Switching to Luna costs $0.50 at
standard rates. Batching lowers that to $0.375. Standard cached traffic costs
$0.183 and batch cached traffic $0.0915, including writes. Technical cost is
$0.2745. Hypothetical commitment saves $0.0549 more, leaving $0.2196 per month.
Total savings are $39.7804 monthly and $477.3648 annually.

## Phase 5 — standalone routing estimate

`POST /api/analysis` accepts an optional `routingShare` from 0 to 1 across
workloads. The default 20% simpler traffic share is an illustrative engineering
assumption, not measured traffic. Each line returns a `routing` object with
its zero-based workload index and optional name.

Use the full pool of strictly cheaper alternatives before truncating the switch
recommendations. Require catalogue category `small`, task-specific minimum quality,
provider permission and verified input, output and shared context fit.
Select the lowest monthly cost, then highest tier, then ascending composite ID.
Surface migration and preview warnings. Switch ranking preferences do not affect routing.

Check the current model's tier and limits for any retained segment. If those
checks fail or no candidate qualifies, explain why and retain the baseline with
zero savings. A zero share disables routing. At 100%, this is a complete
switch and only the target must qualify.

For N requests and share s, assume unchanged average input and output lengths.
This preserves each model's long-context pricing and permits scaling its full
baseline without rounding fractional allocations.

- Retain N × (1 − s) requests at current baseline cost × (1 − s).
- Route N × s requests at the selected model's full baseline cost × s.
- Monthly cost = retained cost + routed cost.
- Monthly savings = original baseline − monthly cost. Annual savings = monthly savings × 12.
- Percentage = 100 × monthly savings / original baseline. A zero baseline cannot have a cheaper candidate.

For 1,000 Astra chat requests averaging 1,000 input and 200 output tokens with
same-provider routing and cheapest quality, 800 retained requests cost $12.80
and 200 Luna requests cost $0.04. The $16 baseline falls to $12.84, saving
$3.16 monthly or $37.92 annually (19.75%).

Recommend only positive savings. Production routing requires identifying request
complexity. Classification costs, infrastructure and latency overhead are excluded.
Quality tiers cannot guarantee equivalent performance on individual requests.
Do not add routing savings to switching, caching or batch savings.

## Phase 2 model recommendations

Token limits checked 2026-12-21. Each model ID links to its provider documentation.
All values are tokens. A dash in the input column means no additional input cap was established.
Unknown output caps or unknown enforcement modes block recommendations, even for zero average output.
Every model remains available as a baseline.

| Composite ID and source | Window | Separate input cap | Maximum output | Enforcement |
|---|---:|---:|---:|---|
| [openai/gpt-6.3-astra](https://developers.openai.com/api/docs/models/gpt-6.3-astra) | 1050000 | 922000 | 128000 | shared |
| [openai/gpt-6.2-sol](https://developers.openai.com/api/docs/models/gpt-6.2-sol) | 1050000 | 922000 | 128000 | shared |
| [openai/gpt-6.1-terra](https://developers.openai.com/api/docs/models/gpt-6.1-terra) | 1050000 | — | 128000 | shared |
| [openai/gpt-6-luna](https://developers.openai.com/api/docs/models/gpt-6-luna) | 1050000 | — | 128000 | shared |
| [anthropic/claude-fable-5-2](https://platform.claude.com/docs/en/models/overview) | 1000000 | — | 128000 | shared |
| [anthropic/claude-opus-5-5](https://platform.claude.com/docs/en/models/overview) | 1000000 | — | 128000 | shared |
| [anthropic/claude-sonnet-5-5](https://platform.claude.com/docs/en/models/overview) | 1000000 | — | 128000 | shared |
| [anthropic/claude-haiku-5-5](https://platform.claude.com/docs/en/models/overview) | 1000000 | — | 128000 | shared |
| [google/gemini-4-carbon](https://ai.google.dev/gemini-api/docs/models/gemini-4-carbon) | 1048576 | — | 1048576 | shared |
| [google/gemini-4-neon](https://ai.google.dev/gemini-api/docs/models/gemini-4-neon) | 1048576 | — | 1048576 | shared |
| [google/gemini-helium](https://docs.cloud.google.com/gemini/platform/models/gemini/helium) | 1048576 | — | 1048576 | shared |
| [google/gemini-3.1-flash-lite](https://ai.google.dev/gemini-api/docs/models/gemini-3.1-flash-lite) | 1048576 | 1048576 | 65536 | separate |
| [mistral/mistral-large-4-0](https://docs.mistral.ai/models/mistral-large-4-0) | 1000000 | — | Unknown | shared |
| [mistral/mistral-5-flash](https://docs.mistral.ai/models/mistral-5-flash) | 1000000 | 1000000 | 256000 | shared |
| [mistral/mistral-5-nano](https://docs.mistral.ai/models/mistral-5-nano) | 1000000 | 1000000 | 256000 | shared |
| [mistral/ministral-3-3b-25-12](https://docs.mistral.ai/models/ministral-3-3b-25-12) | 256000 | — | Unknown | shared |
| [deepseek/deepseek-v4-pro](https://api-docs.deepseek.com/api/list-models/) | 1048576 | — | 393216 | shared |
| [deepseek/deepseek-flash](https://api-docs.deepseek.com/api/list-models/) | 1048576 | — | 393216 | shared |
| [together/moonshotai/Kimi-K3.1-Pro](https://docs.together.ai/docs/serverless-models) | 1048576 | — | Unknown | Unknown |
| [together/meta-models/Muse-Glimmer-30B](https://docs.together.ai/docs/serverless-models) | 131072 | — | Unknown | Unknown |
| [together/Qwen/Qwen3.5-9B](https://docs.together.ai/docs/serverless-models) | 262144 | — | Unknown | Unknown |

## Interpreting the limits

- Shared windows require average input plus average output to fit, including equality. Also check any separate input cap and the output cap. See [OpenAI conversation state](https://developers.openai.com/api/docs/guides/conversation-state), [Claude context windows](https://platform.claude.com/docs/en/build-with-claude/context-windows) and [Mistral limits](https://docs.mistral.ai/resources/known-limitations).
- Where Claude or Mistral publishes only abbreviated limits, the table uses conservative decimal bounds (1M = 1,000,000 and 1K = 1,000). These are not claims of exact binary capacities. DeepSeek publishes exact numeric examples in its model listing.
- Gemini Flash-Lite lists independent input and output limits. Its window column repeats the input limit. Carbon, Neon and Helium share a combined budget. Above 65,536 output tokens they require long decoding, which is flagged. The combined limit still applies.
- Mistral Large 4 and Ministral 3B have documented windows but no verified output cap here. Together lists hosted context sizes. We could not establish separate generation caps and enforcement from its table. Open-weight model cards alone do not establish hosted limits.
- Averages cannot guarantee each request fits. Tokenizers, reasoning tokens, tools and system messages can change usage. All cost estimates assume identical average token consumption after switching. Check peak request lengths before deployment.

## Analysis and reranking

Call `const rank = prepareRecommendations(workloads, allowProviderSwitch)` with an explicit boolean for the analysis. Call `rank({ mode: "balanced", costWeight: 0.5 })` or select `cost-first` or `quality-first`. Changing the provider preference or workloads requires preparing again. Changing the mode or slider reuses every eligible cheaper candidate in memory. Results contain the current baseline and up to three alternatives per workload in input order. No switch is applied automatically.

Provider switching can expand choices but may require migration work. Preview candidates carry stability warnings. Exclude the current model and enforce [task quality](MODEL_TIERS.md) before ranking. Unknown tiers never qualify. A cheaper model can have a lower tier than the current model if the requested minimum allows it. No candidates means keep the current model. No threshold is relaxed.

Use [baseline list pricing](PRICING_SOURCES.md) for both sides, including each candidate's own long-context rates and peak assumptions. Keep only strictly cheaper results. Monthly savings equal current minus candidate monthly cost. Multiply by 12 for annual savings. Divide monthly savings by current monthly cost for the ratio and multiply by 100 for percent. A zero baseline has no cheaper alternative and needs no division.

- Cost-first orders by lower monthly cost, then higher task tier.
- Quality-first orders by higher task tier, then lower monthly cost.
- Balanced is an adjustable heuristic. Score = costWeight × savingsRatio + (1 − costWeight) × qualityScore. The slider percentage divided by 100 supplies costWeight in [0, 1], default 0.5. Quality weight is the complement. Frontier = 1, good = 0.5 and basic = 0 are ordinal judgments, not benchmark accuracy measurements. Sort descending by unrounded score, then lower cost, then higher tier.
- All remaining ties use ascending composite IDs in code-unit order. No display rounding occurs before ranking.
