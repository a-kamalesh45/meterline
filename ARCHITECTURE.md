# Meterline architecture

The two Vercel projects share an HTTP contract. The browser owns editable inputs. Express owns the catalogue, validation, calculations and persistence. Only the API uses provider credentials.

```text
Browser -> Next.js web app -> Express API
Browser --------------------> Express API
                               |-- catalogue + cost engine
                               |-- Supabase Postgres
                               |-- Gemini for draft extraction
                               +-- Resend for requested email
```

## From input to a decision

1. **Catalogue and entry.** `GET /api/models` supplies model IDs and rate information. The editor accepts 1–20 workloads. A workload includes provider, model, monthly requests, average input/output tokens, task, quality floor, repeated prefix and batch-eligible shares. The name is optional. The browser can restore a local draft.
2. **Optional extraction.** `POST /api/intake` validates the description, consumes an IP-based allowance and reserves budget. Gemini receives instructions, catalogue identifiers and the description separately. The server settles reported usage, checks completion, parses JSON, normalizes limited formatting differences and validates the result. Each field has provenance. The user reviews missing and inferred values before analysis. [Prompt and constraints](PROMPTS.md)
3. **Analysis.** `POST /api/analysis` validates the unwrapped values again. The [controller](server/src/controllers/analysis.controller.ts) calculates results before attempting persistence. A preview skips the insert. On a storage exception it can return the calculation with `storage: unavailable` and a retry key. Revision conflicts return 409.
4. **Sharing.** `GET /api/reports/:id` returns an allowlisted snapshot with generic workload labels. Next.js renders the public page and social preview. A shared URL grants access without login. Generic labels still leave model choices and traffic volumes visible.
5. **Contact.** `POST /api/leads` associates a lead with a saved report. A separate explicit send request can trigger email after persistence. Resend acceptance does not establish inbox delivery.

## How the numbers fit together

[Engine source](server/src/services/cost-engine) · [Rates](PRICING_SOURCES.md) · [Eligibility](MODEL_TIERS.md)

For each workload, monthly list cost is `requests × (average input × input rate + average output × output rate) / 1,000,000`. Applicable rates depend on the model and context rules. Annual estimates multiply monthly figures by 12. Average lengths hide variation around pricing thresholds.

The comparison list filters by task quality, context, provider permission and positive savings. It shows up to three alternatives. Balanced mode combines savings ratio and ordinal quality. Cost-first and quality-first change the ordering.

The combined planner evaluates keeping the model, switching it or routing a share of requests. It prices each resulting segment using compatible batch and cache options. Routing defaults to 20%, cache hits to 80% of the eligible prefix. Batch replaces the applicable rates for eligible traffic. Cache costs can include writes, reads and storage. The planner compares final costs independently of the displayed shortlist.

Each contribution is the change from the previous cost. Switching a request removes it from the original model's traffic. A hypothetical 20% commitment applies to remaining token charges, excluding storage. Summing the differences must reproduce baseline minus final cost. [Worked example](TESTS.md)

## State and failure boundaries

| Postgres table | Responsibility |
| --- | --- |
| `reports` | Immutable input and result snapshots, public ID, retry identity and revision |
| `leads` | Report relationship, contact intent and email attempt state |
| `api_windows` | Short and daily counters per scope, hashed address and UTC date |
| `llm_usage` | Daily requests, token totals, spent and reserved dollars |
| `intake_holds` | Per-attempt reservation ticket, model, status and settlement details |

[SQL migrations](server/database) enable row-level security and restrict writes. Persistent counters allow separate serverless invocations to coordinate. The reservation function locks the UTC balance and checks spent plus reserved plus the proposed hold. Settlement replaces the hold with measured usage. Ambiguous attempts retain their hold. A provider error, an exhausted internal allowance and an inaccessible ledger require different remedies.

The service retries explicit Gemini 503 responses up to twice within one deadline and reservation. A failed extraction leaves structured entry available. The calculation uses local data, so it can run without a successful provider request. Environment validation still runs at startup.

## Trade-offs

Saved snapshots preserve the decision a recipient saw even after prices change. Reanalysis can produce a different result. The explicit public projection reduces accidental disclosure, but link sharing lacks individual access control. Static rates make calculations reproducible and create a maintenance obligation. The sample portfolio in [client mocks](client/src/mocks/reports.ts) is separate from persisted reports.
