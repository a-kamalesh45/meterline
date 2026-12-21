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

The combined planner always includes a baseline reference. It can optimize the current model only when its quality and context limits qualify. A full switch can use any eligible alternative, including one that becomes cheaper only after discounts. A partial route requires a qualifying retained model and a cheaper eligible small model. At 100% the full switch search covers that case.

Each routed segment inherits the workload averages and eligible shares. It prices each resulting segment using compatible batch and cache options. Routing defaults to 20%, cache hits to 80% of the eligible prefix. Batch replaces the applicable rates for eligible traffic. Cache costs can include writes, reads and storage. Only verified batch-cache combinations receive batch cache rates. The standard remainder can still use caching. One shared cache on a model incurs one 730-hour storage estimate at the higher applicable rate. Separate models need separate caches.

The planner rejects technical plans above baseline and orders the rest by final monthly cost independently of the displayed shortlist. Exact ties prefer keeping the model, then a switch, then routing. Remaining ties use lower technical cost and stable model ID order. The standalone and combined calculations can therefore recommend different models.

Each contribution is the change from the previous cost. Switching a request removes it from the original model's traffic. A hypothetical 20% commitment applies to remaining token charges, excluding storage. Summing the differences must reproduce baseline minus final cost. [Worked example](TESTS.md)

## Frontend routes

| Route | Purpose | Data |
| --- | --- | --- |
| `/` | Landing page, methodology | Sample data |
| `/dashboard` | Sample portfolio overview | Demonstration data |
| `/analysis/new` | Workload editor, manual or described | `GET /api/models`, `POST /api/intake` |
| `/analysis/results` | Results of the current tab's submission | `sessionStorage`; shows an empty state without one |
| `/analysis/sample` | Interactive sample analysis | `POST /api/analysis` |
| `/reports` | Sample reports and a form to open a saved report by link or ID | Sample data |
| `/reports/[id]` | A sample example (`production`, `support`, `developer`, `documents`) or a saved report by UUID | Sample data, or `GET /api/reports/:id` |
| `/reports/[id]/og` | Social preview image for saved reports. Unknown IDs return 404 | `GET /api/reports/:id` |

Unknown paths and reports render the [not-found page](client/src/app/not-found.tsx). Report pages are not indexed.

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

## Snapshots and contact requests

A preview runs without saving. An explicit analysis can supply a UUID request ID and the expected SHA-256 revision of the inputs and result. The same request ID and revision recover the existing public ID on a duplicate insert. Changed results require a fresh review. Older rows without a usable snapshot cannot safely be reconstructed using today's prices.

The public API looks up a UUID at `/api/reports/:id`. Invalid or absent IDs return 404. The [public page](client/src/app/reports/[id]/page.tsx) also supports named examples. The public projection omits custom names, contact data, request keys and raw explanations. It retains the technical assumptions and saved prices. The `/reports/:id/og` image and email use technical savings. Social previews can be cached. Recreating a report copies sanitized inputs into the local editor after confirmation if a draft exists. The original snapshot stays unchanged.

Lead actions use the stored technical savings. `save_report` can request email with `sendReport: true`. `request_call` requires monthly savings above $1,000 and `price_alert` requires less than $50. The latter records interest only.

The API persists the lead before claiming an email attempt under a row lock. The [email sender](server/src/services/email.service.ts) waits up to six seconds. A provider ID means acceptance. Delivery is unconfirmed. Completion checks the attempt number. Uncertain sends may remain pending. Repeated requests use the same lead-based idempotency key and stop after 23 hours from the first attempt or the configured limit. Keep the sender, template and origin stable during retries. There is no automatic resend worker.

## Operating the API

- Vercel runs [the compiled Express entry](server/index.js). Helmet loads through Node's `createRequire`. Express accepts JSON bodies up to 32 KB. Configure the exact CORS origin and [trusted proxies](https://expressjs.com/en/guide/behind-proxies.html) so the last trusted proxy rewrites forwarded headers. Verify the observed client IP. Never log credentials, report URLs, workload text or email addresses.
- The limiter allows 2.5 seconds for its database check. PostgreSQL increments short and UTC-day windows together. Invalid attempts can count. Shared networks can group users. A limit returns 429 with `Retry-After` and a counter outage returns 503. The IP hash uses the service key if no separate secret is supplied. Use the same secret across instances. Rotation changes counter identities.
- The database owner can periodically prune `api_windows` rows older than two UTC days. Leave `intake_holds` and `llm_usage` intact. The final UTC minute is closed to new reservations. Settlement uses the reservation date, even across midnight.
- The API uses integer microdollars and Postgres numeric balances. With the [current settings](README.md#environment-variables), keep model, cap and limits consistent across instances. A full allowance, missing migration and provider quota error are distinct problems. Confirm the [migration order](README.md#database-setup) before raising a cap. Follow [extraction diagnostics](PROMPTS.md#deployment-and-recovery) for provider errors.

## Trade-offs

Saved snapshots preserve the decision a recipient saw even after prices change. Reanalysis can produce a different result. The explicit public projection reduces accidental disclosure, but link sharing lacks individual access control. Static rates make calculations reproducible and create a maintenance obligation. The sample portfolio in [client mocks](client/src/mocks/reports.ts) is separate from persisted reports.
