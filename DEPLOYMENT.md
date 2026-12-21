# Meterline phases 9–11

Both projects run on Vercel. Use the [two-project deployment guide](README.md#deploy) for the current entry points and origins. Older hosting comments in the environment examples are historical.

## Install and migrate

Use Node 22 and run `npm ci` in both server and client. The server already declares Resend 6.50.0. To add it separately to a checkout missing the dependency, run `npm install resend@6.50.0` inside server. No new runtime dependency is necessary.

Stop writes from older API versions. Apply only missing scripts, once each, as the Supabase database owner in the SQL Editor.

1. [schema.sql](server/database/schema.sql) creates the initial tables on a fresh database.
2. [intake.sql](server/database/intake.sql) creates the original holds table.
3. [phase8.sql](server/database/phase8.sql) adds public IDs and immutable report snapshots.
4. [phase9.sql](server/database/phase9.sql) adds email state and two server-only RPCs. No historical sends.
5. [phase11.sql](server/database/phase11.sql) retains balances and existing holds, retires the earlier spend RPC grants, adds settlement history and persistent counters. Phase 10 needs no migration.
6. [intake-budget-100.sql](server/database/intake-budget-100.sql) raises the database ceiling to $100. Apply before configuring a test allowance over $5. It preserves historical usage and pending holds.

Start Express and rebuild Next.js after configuring both environments. Use the same UTC budget, model, pricing, rate limits and hash secret on all instances. Do not run old API builds after migration.

## Configuration

Copy only missing settings from [server/.env.example](server/.env.example) and [client/.env.example](client/.env.example). Keep real secrets out of source control.

| Setting | Use |
| --- | --- |
| CLIENT_URL | Public frontend origin, e.g. https://meterline.example.com. Express uses this for CORS and builds the same canonical URL for email, sharing and social metadata. |
| NEXT_PUBLIC_API_URL | Express origin without /api. Must be reachable from both Next.js and the browser. |
| SUPABASE_URL, SUPABASE_SECRET_KEY | Server-only project URL and backend key, with service_role access. |
| GEMINI_API_KEY | Server-only Gemini Developer API key from Google AI Studio. Use a free-tier project for free quota. |
| GEMINI_MODEL | Defaults to gemini-3.1-flash-lite, the only model priced for intake. |
| DAILY_LLM_BUDGET_USD | Positive decimal up to 100 inclusive, maximum six fractional digits. Default 5. Set 100 only on test servers and redeploy. |
| INTAKE_MAX_LENGTH, INTAKE_MAX_OUTPUT_TOKENS | Defaults 4000 and 16384. Server input may be lowered. Output range 8192–32768. |
| INTAKE_PER_MINUTE, INTAKE_PER_DAY | Defaults 5 and 30 per IP. |
| LEADS_PER_TEN_MINUTES, LEADS_PER_DAY | Defaults 5 and 20 per IP across all intents, including retries. |
| IP_HASH_SECRET | Random server-only secret, at least 32 characters. If omitted the service key is the HMAC key with a separate context. Rotating keys resets matching counters. |
| TRUSTED_PROXIES | Omit for direct traffic. Otherwise a comma-separated list of exact trusted reverse proxy addresses or CIDRs. No blanket trust. |
| RESEND_API_KEY, EMAIL_FROM | Configure together for email. Use a sending key and bare sender mailbox. Omitting both leaves other workflows usable. |
| EMAIL_RETRY_COOLDOWN_SECONDS, EMAIL_MAX_ATTEMPTS | Default 60 seconds and 3 attempts per report and normalized save address. Allowed ranges 15–3600 and 1–10. |

For production use HTTPS, restrict origin access to the intended proxies, and ensure the last trusted proxy removes or rewrites untrusted forwarding headers. Validate req.ip with the deployed topology. See [Express proxy guidance](https://expressjs.com/en/guide/behind-proxies.html). Do not configure RESEND_DEBUG or payload logging. Redact report paths and contact data in access logs.

## Email

[Add and verify your sender domain](https://resend.com/docs/dashboard/domains/introduction) in Resend using the DNS records it supplies, including SPF and DKIM. Create a sending-only API key scoped to the domain. Use reports@your-verified-domain as EMAIL_FROM. The backend adds the Meterline display name. The [resend.dev development sender](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain) is limited to the Resend account address. Use onboarding@resend.dev only for that test. A localhost report link is only usable on a computer running the local app.

POST /api/leads keeps the [Phase 8 fields](PHASE8.md). To expressly request a report send:

```json
{"reportId":"29f3b55f-9d79-42f2-ae2c-0dc09b204c3b","email":"person@example.org","intent":"save_report","sendReport":true}
```

Omitting sendReport defaults to false. Other intents cannot request email. The response for an accepted provider request is:

```json
{"success":true,"data":{"accepted":true,"email":{"status":"sent"}}}
```

accepted refers to lead persistence. Email states include not_requested, sent, failed, pending and unknown. A retryable response includes retryAfter in seconds. limited indicates no further attempts are allowed. A missing response from the API can mean the write succeeded. Retrying the same intent and address is safe within the configured constraints.

The report and lead commit before a row-locked sending claim. The SDK sends HTML and text synchronously with a six-second timeout. A provider message ID is required for sent. This means provider acceptance only. Failures never delete the lead. The completion RPC checks the attempt number. Pending with zero attempts includes historical and non-email leads. Pending after an attempt can indicate a crash, timeout or uncertain outcome. Repeated submissions of accepted leads skip sending. Retries use the same lead-based idempotency key and stop 23 hours after the first attempt, inside [Resend’s 24-hour key lifetime](https://resend.com/docs/dashboard/emails/idempotency-keys). Do not change the sender, template or origin during ambiguous retries. Inspect provider logs for unresolved cases. No worker, marketing, scheduling, monitoring, PDF, delivery webhook or automatic historical send is included.

Example for a locally calculated snapshot:

> Meterline · Your Meterline cost report  
> Estimated monthly savings $15.80  
> Current monthly spend $16.00 · Optimized monthly spend $0.20  
> Estimated annual savings $189.60 · Cost reduction 98.75%  
> View Report  
> Estimates use saved inputs and prices. Actual costs may vary. Hypothetical commitment discounts are excluded.

## API and public sharing

| Route | Purpose |
| --- | --- |
| GET /api/health and GET /api/models | Health and catalogue |
| POST /api/intake | Structured extraction with persistent limits and budget reservation |
| POST /api/analysis | Explicit snapshot or preview, unchanged calculations |
| POST /api/leads | Lead capture and optional report email |
| GET /api/reports/:id | Public UUID v4 lookup, JSON allowlist, 404 for invalid or missing snapshots |
| GET /reports/:id | Next.js saved report, or existing named sample |
| GET /reports/:id/og | Next.js 1200 × 630 PNG, generic image on failure |

A public UUID is a bearer link. Anyone with it can see costs, volumes, token counts, optimization preferences, task and quality settings, model choices, alternatives and pricing assumptions. The backend projects fixed schema keys, canonical model IDs and stored provider prices. It excludes custom names, descriptions, contact data, internal IDs, request keys, raw explanations and administrative data. Missing legacy snapshots cannot be reconstructed from current prices. The public presentation labels workloads by position. The technical plan drives email and social numbers. Hypothetical capacity is shown separately.

The page uses [Next metadata](https://nextjs.org/docs/app/api-reference/functions/generate-metadata) and [ImageResponse](https://nextjs.org/docs/app/api-reference/functions/image-response). Do not block social crawlers in robots.txt or at the gateway. Noindex discourages search indexing but cannot prevent copying or third-party caching. The API and metadata avoid indexing and page referrers. Share actions use the configured canonical URL. Finalize revised previews before sharing. Recreating copies sanitized workload inputs and the provider preference into the editor after confirmation if a draft exists. It never changes the source snapshot. New calculations use current catalogue entries and the usual editor defaults.

## Gemini verification

Set both Gemini variables in the Vercel server project and redeploy. Keep the Node.js runtime and allow time for the IP check plus the 15-second extraction deadline. Google may use free-tier content to improve its products. Avoid sensitive descriptions. See [Gemini pricing and data use](https://ai.google.dev/gemini-api/docs/pricing#gemini-3.1-flash-lite).

From the configured server directory, run `npx tsx src/tests/check-gemini.ts` for a synthetic live extraction. This uses quota and the Supabase intake ledger. A provider 429 returns PROVIDER_QUOTA. Structured entry remains available during failures.

## Fixed windows and budget

PostgreSQL locks one api_windows row per scope, hashed address and UTC date. It increments the short and daily counters together. Fixed windows allow a burst on either side of a boundary. The lower lead frequency limits unwanted mail while intake allows a few prompt corrections. Invalid requests can count against limits. Only exact normalized IPs are counted. NAT can group users and rotating IPs can evade individual limits. A rejected request returns 429 with Retry-After and error.retryAfter. Counter outages fail closed with 503. Use a database-owner maintenance task weekly or manually:

```sql
delete from public.api_windows where utc_day < (now() at time zone 'UTC')::date - 2;
```

Never run this cleanup against intake_holds or llm_usage. [Intake pricing](PROMPTS.md) is maintained independently of the analysis catalogue. The entire 1,048,576-token context bounds all prompts, schema, request formatting and description. Another 16,384 output tokens by default include reasoning. Integer math rounds up to microdollars before the RPC. SQL stores exact NUMERIC amounts. A row lock and the table check enforce spent plus reserved at or below $100. A smaller configured budget also applies. The default maximum reservation is $0.286720, so some remaining balance may be unusable.

A valid reservation UUID must exist before the SDK call. SDK retries are disabled. The service retries only explicit HTTP 503 responses up to twice with exponential backoff and jitter within the same deadline and reservation. [Google counts these errors against quota without billing tokens](https://ai.google.dev/gemini-api/docs/billing#am-i-charged-for-failed-requests). Exhausted retries retain the hold. Usage settles once, even for refusals or truncated responses. Cached input is billed separately where reported, and reasoning is recorded as part of output. The same transaction releases only the difference and records usage and charge. Invalid or missing usage, crashes and ambiguous failures retain the full reservation. A lost settlement response can also mean settlement already committed. Check the ledger before taking any operational action.

The authoritative day is the PostgreSQL UTC reservation date. The final minute of the day is closed to new reservations, longer than the 15-second call deadline. A late result settles the original date. There is no carry-forward of unused allowance or automatic release of prior holds. Provider invoice timestamps can differ from application reservation dates. The guarantee assumes a dedicated key used only here, a common ledger, correct clocks, supported standard global text rates, no optional tools, regional surcharges, priority pricing, third-party usage or hidden retries. Review rates before changing model or billing arrangements. Unknown models fail closed. The budget covers Gemini intake only. Manual analysis remains available even when persistence fails.

## Manual verification

1. Submit an analysis with a distinctive private name. Open its link in a private window. Inspect API JSON and page source for the absence of that name, email, internal IDs and raw text. Check invalid IDs and a missing UUID.
2. Compare current, optimized, annual savings and alternatives to the original. Change preferences in the private editor and confirm the prior report is unchanged. Cancel draft replacement, then confirm it separately.
3. Copy and share a saved link. Check a social crawler’s HTML, noindex, canonical and image URL. Open /og and verify dimensions and figures. Test from a reachable deployed origin.
4. Request an email using an authorized test inbox. Verify the link opens the same report. Repeat, then try concurrent submissions. Inspect one lead, attempts and provider ID. Try a rejection or timeout in staging and verify the cooldown. Confirm other intents send nothing.
5. In staging exercise five short-window requests and a sixth rejection. Restart the API and verify the counters remain. Lower the daily limits to test UTC rejection independently.
6. Set the intake budget to 0.10 in staging. Verify BUDGET_FULL without any provider call. Restore the configured allowance, verify usage reconciliation and compare concurrent reservations against the ledger check. Never clear live holds to test. Test a missing ledger or network outage and verify the manual editor still works.
