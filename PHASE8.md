# Report snapshots and lead capture

> Historical phase notes. Current setup uses [Gemini and two Vercel projects](DEPLOYMENT.md). Phase 10 added an allowlisted public report endpoint.

## Setup

1. On an existing Meterline database, run [server/database/phase8.sql](server/database/phase8.sql) once in the Supabase SQL Editor as the schema owner. A fresh project needs the original [schema.sql](server/database/schema.sql) first. Do not rerun schema.sql on an existing project. Intake still uses its own migration.
2. Keep SUPABASE_URL and SUPABASE_SECRET_KEY on the Express server. Use a server secret with service_role privileges. Keep the existing CLIENT_URL, OpenAI configuration and NEXT_PUBLIC_API_URL. No new variables, SMTP configuration or frontend database credentials are required.
3. Deploy the API and client together. The client uses a new session cache version so old results without report metadata must be analyzed again. Workload drafts are retained.

## Database

The migration is transactional and targets the constraints in the original schema. It preserves rows, assigns random public and retry IDs to older reports and leaves unknown historical metadata and intents null. NOT VALID constraints still enforce required fields on new writes. Legacy leads are never treated as opt-ins. The previous unique constraint on report and email is replaced by uniqueness per intent.

| Table | Final fields |
| --- | --- |
| reports | id UUID PK, public_id UUID unique, request_id UUID unique, workloads JSONB, preferences JSONB, results JSONB, assumptions JSONB, current_monthly_cost NUMERIC, optimized_monthly_cost NUMERIC, annual_savings NUMERIC, created_at TIMESTAMPTZ |
| leads | id UUID PK, report_id UUID FK to reports.id, email TEXT, company_name TEXT optional, role TEXT optional, spend_band TEXT optional, intent TEXT, created_at TIMESTAMPTZ |

One report can have many leads. The unique index uses report_id, lower(trim(email)) and intent. A repeat keeps the original details. Different intents or revisions are separate requests. Contact information lives only in leads. The existing lead report index remains, with additional date and intent indexes.

RLS stays enabled with no browser access. The service role can select and insert reports and insert leads. It has no update or delete grants on either table. Database owners retain administrative access. No GET route exposes reports or contacts. The public ID is a reference only. A future public view must explicitly allowlist fields and remove user-entered names and any sensitive content repeated in results. Never publish a whole database row.

## POST /api/analysis

Explicit analyses save automatically. The example below includes a caller-generated UUID v4. Generate a fresh requestId per explicit analysis and reuse it for network retries. Without it the server generates one, so a lost first response cannot be deduplicated by a caller that did not send a key.

```json
{
  "requestId": "6c1026ab-1af3-4122-bfc9-7d444b8e4389",
  "workloads": [{
    "provider": "openai",
    "model": "openai/gpt-6.3-astra",
    "requestsPerMonth": 1000,
    "averageInputTokens": 1000,
    "averageOutputTokens": 200,
    "taskType": "chat",
    "qualityRequirement": "cheapest",
    "repeatedPrefixShare": 0,
    "batchEligibleShare": 0
  }],
  "allowProviderSwitch": false,
  "mode": "balanced",
  "costWeight": 0.5,
  "cacheHitRate": 0.8,
  "routingShare": 0.2
}
```

Example 200 response excerpt, with the revision abbreviated and remaining analysis fields omitted for space.

```json
{
  "success": true,
  "data": {
    "reportId": "29f3b55f-9d79-42f2-ae2c-0dc09b204c3b",
    "requestId": "6c1026ab-1af3-4122-bfc9-7d444b8e4389",
    "revision": "<64 hexadecimal characters>",
    "storage": "saved",
    "baseline": {"monthlyCost": 16, "annualCost": 192}
  }
}
```

- The backend validates inputs and calculates the full response before writing. The snapshot includes all recommendations, assumptions, catalogue prices, sources, task tiers, limits, batch policies and discount. Summary columns use the technical plan. Hypothetical commitment estimates remain in results.combined.final. The raw description and extraction annotations are excluded.
- Send `"preview": true` for samples or temporary edits. The response includes storage "preview" and reportId null. To finalize, resubmit the reviewed input with preview omitted, the returned requestId and its full revision as expectedRevision. An explicit revision creates a separate snapshot. No LLM call is involved.
- Storage failures return HTTP 200, the calculation, storage "unavailable" and reportId null. Retry with the same input, requestId and expectedRevision. Duplicate inserts resolve to the prior public ID only for identical inputs and results. A changed revision or conflicting key returns 409. Run a new analysis and review the updated estimate.
- Bad inputs return 400. Numeric overflow returns 422. Neither creates a report. Internal getReport(publicId) reads the stored snapshot without recalculating it.

## POST /api/leads

```json
{
  "reportId": "29f3b55f-9d79-42f2-ae2c-0dc09b204c3b",
  "email": "Person@example.org",
  "companyName": "Example",
  "role": "Engineer",
  "monthlySpendBand": "Under $1,000",
  "intent": "save_report"
}
```

Both first and repeated submissions return HTTP 200.

```json
{"success":true,"data":{"accepted":true}}
```

Email is trimmed, lowercased, validated and limited to 254 characters. Optional company, role and spend band are trimmed and limited to 120, 80 and 60 characters respectively. Blank optional values become null. The server uses the stored technical monthly savings before display rounding. Hypothetical discounts cannot qualify a lead.

| Intent | Eligibility |
| --- | --- |
| save_report | Any existing report |
| request_call | Strictly above $1,000 per month |
| price_alert | Strictly below $50 per month, including zero |

Exactly $50 and $1,000 allow save only. Invalid requests including extra client savings return 400, unknown reports 404, ineligible actions 422 and storage failures 503. Example error body follows.

```json
{"success":false,"error":{"message":"This report does not qualify for that action."}}
```

Saving a report from the dialog links only the chosen email and intent. No marketing, monitoring, email delivery or booking takes place. Unverified emails are expressions of interest only. Sample dashboards remain separate from saved reports.

## Manual verification

- Run the migration, analyze a valid workload and check one reports row, matching public reference and no lead. Try an invalid workload and a sample report. Neither should add a row.
- Change ranking, routing and caching. Confirm the count stays fixed. Finalize once, then retry with the same request ID and revision. Verify one new row and unchanged original JSON.
- Save with a mixed-case email and repeat in lowercase. Check one normalized lead. Submit another eligible intent and verify a second lead with the same internal report_id.
- Check the two strict boundaries, unknown report IDs and an extra savings field. Confirm no lead is created on rejection.
- In a disposable environment, disconnect storage. Confirm the calculation remains visible. Restore storage and retry. Confirm anonymous database access is denied and no contact details are in session storage or report JSON.
