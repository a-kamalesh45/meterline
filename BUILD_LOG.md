# Meterline implementation decisions

## Phase 9 · Transactional email

Resend was already installed. The Express request waits for the SDK, which removes the need for a separate worker. Lead persistence commits first. A PostgreSQL row lock, per-attempt completion check and stable provider idempotency key coordinate retries. Without webhooks the strongest claim available is provider acceptance. An uncertain send remains pending. No background action discovers or emails historical leads.

Files include server/src/config/resend.ts, services/email.service.ts, services/email-status.service.ts, services/report-email.template.ts, the lead controller, report service, schemas, client lead service and report-actions.tsx. Apply server/database/phase9.sql.

## Phase 10 · Sharing

A single Express projection serves the saved-report route and validates that the emailed report is displayable. Explicit schemas strip nested free text. Generic workload labels protect names while sharing volumes and model choices. A forwarded URL grants read access. Metadata contains aggregate estimates only. The read-only page reuses CombinedReport and fetches the saved snapshot with no-store. The image can be cached because report results are immutable. Draft recreation goes through local browser storage with a replacement confirmation. There is no server-side copy until the visitor runs a new analysis.

Files include the report controller, report schema and service, client/src/app/reports/[id]/page.tsx and og/route.tsx, public-report.tsx, share-report.tsx, combined-report.tsx, report-actions.tsx, workloads.tsx, public-report.ts and shared analysis and workload schemas. No new table or social SDK was necessary.

## Phase 11 · Abuse and spending

The original usage totals and holds remain authoritative. Exact numeric balances and integer microdollar RPC arguments avoid floating-point deductions. The model context ceiling is deliberately much larger than normal prompts, reducing concurrency near the daily limit in exchange for a conservative bound. The ledger retains ambiguous costs indefinitely. Short and daily counters share one locked row per address hash and action per day. This adds one database round trip and makes protected endpoints dependent on PostgreSQL. The deterministic calculation path stays independent of these checks.

Files include server/database/phase11.sql, server/src/app.ts, config/env.ts, config/openai.ts, routes/api.routes.ts, schemas/intake.schema.ts, services/intake.service.ts, services/intake-budget.ts, services/rate-limit.ts, both example environment files, client/.gitignore and PROMPTS.md.

See [deployment and verification](DEPLOYMENT.md) for migration order, limitations and manual checks.
