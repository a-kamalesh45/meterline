# Meterline model tiers

Research date 2026-12-21. I estimated suitability from public materials. I did not independently benchmark these models. Suitability does not guarantee equivalent performance on your workloads. Validate candidates on representative inputs before switching.

- **F — frontier** means strong evidence of leading performance for this task.
- **G — good** means estimated suitability for ordinary production tasks.
- **B — basic** means a fit for simple, well-defined work.
- **U — null** means insufficient evidence. This is not a negative performance result.

## Task matrix

Extract includes classification. Code means code generation. QA includes retrieval-augmented answers. Agents means multi-step execution. Each linked model points to the primary evidence for that row. Ratings are independent of price and catalogue category.

| Model | Catalogue ID | Chat | Extract | Summary | Code | QA | Agents | Evidence and judgment |
|---|---|---|---|---|---|---|---|---|
| [GPT-6.3 Astra](https://developers.openai.com/api/docs/guides/model-selection) | `openai/gpt-6.3-astra` | F | G | G | F | G | F | Complex debugging and persistent research support leading code and agent tiers. Arena led at Max. Research and document handling inform the other three ratings. |
| [GPT-6.2 Sol](https://developers.openai.com/api/docs/guides/model-selection) | `openai/gpt-6.2-sol` | G | G | G | G | G | G | Recommended general API starting point at medium effort. All six ordinary-use ratings extrapolate from broad workflow coverage. |
| [GPT-6.1 Terra](https://developers.openai.com/api/docs/guides/model-selection) | `openai/gpt-6.1-terra` | G | B | G | B | B | G | Visual reasoning and UI navigation support interactive, synthesis and agent use. Reading charts informs simple extraction and QA. UI work gives only indirect support for basic code. |
| [GPT-6 Luna](https://developers.openai.com/api/docs/guides/model-selection) | `openai/gpt-6-luna` | B | G | B | B | U | B | Repeated short jobs suit routine labels and simple rewriting, scripts and automation. No clear evidence of grounded QA. |
| [Claude Fable 5.2](https://platform.claude.com/docs/en/about-claude/models/choosing-a-model) | `anthropic/claude-fable-5-2` | F | G | G | F | G | F | Top Arena group and long research sessions support chat and agents. Complex engineering informs code. Finished documents and research inform the three information tasks. |
| [Claude Opus 5.5](https://platform.claude.com/docs/en/about-claude/models/choosing-a-model) | `anthropic/claude-opus-5-5` | F | G | G | F | G | F | High Arena placement and sustained software work support chat, code and agents. Knowledge work informs extraction, summaries and QA. |
| [Claude Sonnet 5.5](https://platform.claude.com/docs/en/about-claude/models/choosing-a-model) | `anthropic/claude-sonnet-5-5` | G | G | G | G | G | G | Scoped coding, agents, content and data analysis support ordinary use. Chat and QA inferred from interactive analysis. |
| [Claude Haiku 5.5](https://platform.claude.com/docs/en/about-claude/models/choosing-a-model) | `anthropic/claude-haiku-5-5` | B | G | B | U | B | B | Real-time processing supports short conversations and routine classification. Other basic tasks extrapolate from reasoning and subagent use. Coding evidence insufficient. |
| [Gemini 4 Carbon](https://docs.cloud.google.com/gemini/platform/models/gemini/choosing-a-model) | `google/gemini-4-carbon` | F | G | G | F | G | F | High Arena placement and demanding long-horizon engineering support chat, code and agents. Research with documents informs the remaining tasks. |
| [Gemini 4 Neon](https://docs.cloud.google.com/gemini/platform/models/gemini/choosing-a-model) | `google/gemini-4-neon` | F | G | G | F | G | F | High Arena placement plus complex coding and agent guidance support the leading tiers. Office inputs and analytical reasoning inform document tasks. |
| [Gemini Helium](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-helium/) | `google/gemini-helium` | G | G | G | G | G | G | Everyday use, coding and multistep execution support general use. Document processing and answering are indirect estimates. |
| [Gemini 3.1 Flash-Lite](https://deepmind.google/models/model-cards/gemini-3-1-flash-lite/) | `google/gemini-3.1-flash-lite` | B | G | B | U | B | U | Explicit classification focus. Question and summary inputs support simple text work. Insufficient evidence here for reliable code or extended agents. |
| [Mistral Large 4](https://docs.mistral.ai/models/mistral-large-4-0) | `mistral/mistral-large-4-0` | G | G | G | G | G | G | Instruction following, domain reasoning and agents support ordinary use. Code inferred from technical work, document tasks from analysis. |
| [Mistral 5 Flash](https://docs.mistral.ai/resources/release-notes/2026-12-17-mistral-5-nano-and-flash-public-preview) | `mistral/mistral-5-flash` | U | U | U | G | U | G | Preview guidance explicitly targets coding and agents. No separate support for ordinary chat, extraction, summaries or grounded QA. |
| [Mistral 5 Nano](https://docs.mistral.ai/resources/release-notes/2026-12-17-mistral-5-nano-and-flash-public-preview) | `mistral/mistral-5-nano` | B | B | B | U | U | G | High-volume reasoning supports short exchanges and simple transformations by inference. Agents explicitly targeted. Code and grounded QA unclear. |
| [Ministral 3 (3B)](https://docs.mistral.ai/models/ministral-3-3b-25-12) | `mistral/ministral-3-3b-25-12` | B | B | B | U | B | U | Instruction and reasoning variants support only simple prompted tasks by inference, including answering from short supplied passages. No reliable code or extended agent evidence. |
| [DeepSeek V4 Pro](https://api-docs.deepseek.com/updates/) | `deepseek/deepseek-v4-pro` | G | G | G | G | G | G | Production agent improvements and coding evaluations support code and agents. General chat, text processing and QA inferred from reasoning and tool workflows. |
| [DeepSeek V4.1 Flash 1214](https://api-docs.deepseek.com/news/news261214/) | `deepseek/deepseek-flash` | G | G | G | G | G | G | December 1214 update reports autonomous tool and coding work. Search and information synthesis inform QA and text tasks. Chat inferred from interaction. |
| [Kimi K3.1 Pro](https://huggingface.co/moonshotai/Kimi-K3.1-Pro) | `together/moonshotai/Kimi-K3.1-Pro` | G | G | G | F | G | F | Competitive Terminal-Bench and automation results support leading code and agents within the published comparison. Knowledge and document tests inform ordinary text use. |
| [Meta Muse Glimmer 30B](https://huggingface.co/meta-models/Muse-Glimmer-30B) | `together/meta-models/Muse-Glimmer-30B` | G | B | B | G | G | G | DeepSearch QA, software and tool evaluations support QA, code and agents. Interaction supports chat. Simple transformations inferred conservatively. |
| [Qwen3.5 9B](https://huggingface.co/Qwen/Qwen3.5-9B) | `together/Qwen/Qwen3.5-9B` | G | B | B | B | B | B | Instruction following supports chat. Knowledge, coding guidance and function calling support constrained QA, scripts and tools. Simple text transformations inferred. |

## Evidence limits

The [OpenAI catalogue](https://developers.openai.com/api/docs/models) and [Claude overview](https://platform.claude.com/docs/en/models/overview) supplement the selection guides. [Text Arena](https://arena.ai/leaderboard/chat/text) informs frontier chat judgments for Astra, Carbon, Neon, Fable and Opus. Preference votes vary by prompt mix and reasoning effort. These placements reflect high-effort configurations, not guaranteed defaults. [Artificial Analysis](https://artificialanalysis.ai/leaderboards/models/) provides cross-model context only. Composite ranks do not establish individual task tiers.

[Verified software issues](https://www.swebench.com/verified) measure repository repairs under a harness. [BFCL](https://gorilla.cs.berkeley.edu/leaderboard) evaluates tool calling. Neither alone establishes end-to-end agent reliability. Code generation and editing differ. Provider comparisons can vary in tool permissions, reasoning budgets, sampling, context length, retries, grading and harness. Together-hosted versions may differ from published weights. Search results are indirect evidence for RAG and cannot establish citation fidelity. No retrieval system was tested.

Where a row relies on general instruction following, document work or automation, the transfer to specific tasks is judgment, especially for summaries and extraction. Preview positioning is weak evidence. Flash has four unknowns and Nano has unknown QA because the release notes do not establish those uses. Reassess when task-specific evidence or serving versions change.

## Eligibility

Frontier accepts F only. Good-enough accepts F or G. Cheapest accepts F, G or B. U is always excluded for the selected task. The baseline remains available regardless of tier. An empty candidate list means no eligible alternative. The [quality filter](server/src/services/quality.service.ts) does not compare prices. The [eligibility checks](server/src/services/cost-engine/eligibility.ts) also account for provider restrictions and token limits. The standalone recommendation list requires a cheaper option.

## Ranking after eligibility

[Ranking](server/src/services/cost-engine/ranking.ts) returns up to three candidates. Cost-first orders by monthly cost. Quality-first orders by task tier. Balanced mode uses `costWeight * savingsRatio + (1 - costWeight) * qualityScore`, with a default weight of 0.5. Frontier scores 1, good 0.5 and basic 0. Ties resolve by cost, then quality, then model ID. These scores encode ordering preferences. They do not measure accuracy.

The [combined planner](server/src/services/cost-engine/combined.ts) considers the eligible set independently of that shortlist. A plan can therefore include a model outside the displayed top three. See [combined optimization](ARCHITECTURE.md#how-the-numbers-fit-together).
