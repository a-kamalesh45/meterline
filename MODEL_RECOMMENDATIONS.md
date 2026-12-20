# Phase 2 model recommendations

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
