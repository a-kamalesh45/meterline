# Unit economics

**Planning scenario in USD.** The repository contains no subscription checkout, revenue history, provider invoices or measured average usage. These assumptions are for evaluating a possible paid team plan. They are not current offers or vendor quotes.

## Cost of one extraction

Manual analysis runs the cost engine without an LLM call. Text entry uses Gemini. The [intake ledger](server/src/services/intake-budget.ts) uses the [standard text rates recorded for this project](PROMPTS.md), even when a free quota applies.

| Illustrative input | Calculation | Cost |
| --- | --- | ---: |
| 3,000 uncached prompt tokens | 3,000 × $0.25 / 1,000,000 | $0.00075 |
| 1,000 output tokens including thinking | 1,000 × $1.50 / 1,000,000 | $0.00150 |
| One successful extraction | Sum | $0.00225 |

For cached prompt tokens, replace the uncached rate for that portion with $0.025 per million. Actual token counts depend on catalogue size, schema and workload count. The default $0.286720 hold covers the entire input context and configured output allowance. It is a reservation, not the typical cost of a request. A $100 internal test cap does not grant $100 of Gemini credits.

## Hypothetical monthly plan

Assume 25 paying teams at $19 each, 100 successful extractions per team, a $0.50 email and variable infrastructure allowance per team, and $50 of shared monthly hosting and database expense. The allowances are estimates chosen for sensitivity analysis. No actual Vercel, Supabase or Resend bill is available.

| Item | Calculation | Monthly USD |
| --- | --- | ---: |
| Revenue | 25 × $19 | 475.00 |
| Gemini | 2,500 × $0.00225 | 5.625 |
| Other variable expense | 25 × $0.50 | 12.50 |
| Shared infrastructure | Assumed | 50.00 |
| Remainder before omitted costs | Revenue less the three expenses | 406.875 |

Contribution before shared costs is $18.275 per team, about 96.2% of hypothetical revenue. Three such teams would cover $50 of shared expense. At ten times the extraction volume per team, contribution falls to $16.25 and the same expense requires four teams. These figures exclude support time, free users, taxes, acquisition, payment fees and development. They do not establish profitability.

## What would change the decision

Measure tokens per successful analysis including abandoned drafts, infrastructure usage, support minutes and the share of users returning with another bill. Compare those with actual invoices before choosing a price. There is no defensible acquisition cost, lifetime value or payback estimate yet.
