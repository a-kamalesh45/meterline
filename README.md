# Meterline

[![CI](https://github.com/a-kamalesh45/meterline/actions/workflows/ci.yml/badge.svg)](https://github.com/a-kamalesh45/meterline/actions/workflows/ci.yml)

**[▶ Watch the demo video](https://drive.google.com/file/d/1CHhsOyqinS2BvE_qM5dtsLpCKibHE9ND/view?usp=sharing)**

[Live app](https://meterline-beta.vercel.app) · [Sample analysis](https://meterline-beta.vercel.app/analysis/sample) · [API](https://meterline-87uk.vercel.app) · [Health](https://meterline-87uk.vercel.app/api/health) · [Repository](https://github.com/a-kamalesh45/meterline)

Meterline estimates the monthly cost of running LLM workloads. Enter usage directly or describe up to 20 workloads and review the fields Gemini extracts. Compare models by task quality and cost, then see how routing, caching and batching interact on the same traffic.

The report separates technical savings from a hypothetical committed-capacity discount. You can save a snapshot and share it by link. Anyone with the link can see model choices and volumes. Meterline does not redirect traffic or read provider invoices.

## Screenshots

| Landing page | New analysis |
| :---: | :---: |
| [![Landing page with sample portfolio and methodology](screenshots/landing.png)](screenshots/landing.png) | [![Workload editor with model selection, token counts and quality settings](screenshots/new-analysis.png)](screenshots/new-analysis.png) |
| **Sample analysis** | **Sample report** |
| [![Sample analysis with savings breakdown and recommended actions](screenshots/sample-analysis.png)](screenshots/sample-analysis.png) | [![Sample report comparing current and optimized spend across workloads](screenshots/sample-report.png)](screenshots/sample-report.png) |

Select an image to view it at full size.

## Try the calculation

Open [New analysis](https://meterline-beta.vercel.app/analysis/new) and use structured entry. Select OpenAI GPT-6.3 Astra for chat with good-enough quality. Enter 2,000 monthly requests, 4,000 average input tokens and 200 average output tokens. Set repeated prefix and batch eligibility to 0%.

At the [catalogue rates](PRICING_SOURCES.md), 8 million input tokens at $8 per million cost $64. Another 400,000 output tokens at $40 per million cost $16. Expect an **$80 monthly baseline** and **$960 annual baseline**. Change the quality floor to see how it affects eligible alternatives.

## Project structure

| Path | Responsibility |
| --- | --- |
| [client/src](client/src) | Next.js, React, TypeScript, React Hook Form and Zod. Editor, comparison views and public reports |
| [server/src](server/src) | Express, TypeScript, Zod, Google Gen AI SDK, Supabase and optional Resend email |
| [Cost engine](server/src/services/cost-engine) and [catalogue](server/src/data) | Deterministic pricing and recommendations across 21 models from six providers |
| [server/database](server/database) | Supabase Postgres migrations for reports, leads, counters and budget accounting |

## Local setup

Use a recent Node.js 22 release and npm. Run these commands from the repository root.

```sh
npm ci --prefix server
npm ci --prefix client
```

Create `client/.env.local` and `server/.env` from the [client](client/.env.example) and [server](server/.env.example) examples. Keep credentials on the server. Use the Vercel instructions below for deployment.

### Environment variables

| Variable | Value or default |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Client only. Use `http://localhost:5000` without `/api` |
| `CLIENT_URL`, `PORT` | Server settings. Use `http://localhost:3000` and `5000` locally |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | Project URL and backend key with service role privileges |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | A key is required at startup. Only `gemini-3.1-flash-lite` is priced for extraction and it is the default |
| `DAILY_LLM_BUDGET_USD` | Defaults to 5 if omitted. The example uses 100 for testing. Positive USD amount up to 100 with at most six decimal places |
| `INTAKE_MAX_LENGTH`, `INTAKE_MAX_OUTPUT_TOKENS` | 4,000 characters maximum. Output defaults to 16,384 tokens, allowed range 8,192–32,768 |
| `INTAKE_PER_MINUTE`, `INTAKE_PER_DAY` | 5 and 30 requests per IP |
| `LEADS_PER_TEN_MINUTES`, `LEADS_PER_DAY` | 5 and 20 requests per IP across lead actions |
| `IP_HASH_SECRET`, `TRUSTED_PROXIES` | Optional random secret of at least 32 characters and comma-separated trusted IPs or CIDRs. Omit proxies for direct connections |
| `RESEND_API_KEY`, `EMAIL_FROM` | Set both for email or omit both. Use a sending key and a bare mailbox on a [verified domain](https://resend.com/docs/dashboard/domains/introduction) |
| `EMAIL_RETRY_COOLDOWN_SECONDS`, `EMAIL_MAX_ATTEMPTS` | Defaults 60 and 3. Allowed ranges 15–3,600 seconds and 1–10 attempts |

### Database setup

Stop older API writers. In the Supabase SQL Editor, apply only missing scripts as the database owner, once each in this order.

1. [schema.sql](server/database/schema.sql) creates the base tables on a fresh project.
2. [intake.sql](server/database/intake.sql) adds the original holds.
3. [phase8.sql](server/database/phase8.sql) adds public report IDs and snapshots.
4. [phase9.sql](server/database/phase9.sql) adds email state and attempt tracking.
5. [phase11.sql](server/database/phase11.sql) adds persistent limits and replaces the original spending functions.
6. [intake-budget-100.sql](server/database/intake-budget-100.sql) raises the database ceiling. Apply before configuring more than $5. Existing balances and holds remain.

Start `npm run dev --prefix server` and `npm run dev --prefix client` in separate terminals. Open [localhost:3000](http://localhost:3000) and check [API health](http://localhost:5000/api/health).

## Deploy

Create two Vercel projects from the same repository.

| Project | Root directory | Preset | Notes |
| --- | --- | --- | --- |
| API | `server` | Express | [`vercel.json`](server/vercel.json) runs `npm run build`, which compiles `src/` to `dist/` with `tsc`. The root [`index.js`](server/index.js) exports the compiled app from `dist/app.js`. |
| Web | `client` | Next.js | `NEXT_PUBLIC_API_URL` must be set at build time. The build fails without it, and in production it must be an HTTPS origin that is not localhost. |

Set the API's `CLIENT_URL` to the exact public HTTPS frontend origin, because it sets the CORS origin and the report links in saved reports and emails. Set the web project's `NEXT_PUBLIC_API_URL` to the API origin without `/api`. Both the browser and Next.js server must be able to reach it. Redeploy after changing either origin.

Check the browser origin, request limits and a saved report from another browser. Health alone checks only the running API. See [operational details](ARCHITECTURE.md#operating-the-api) and [verification](TESTS.md).

## Credex Round 1 submission

- [Build log](BUILD_LOG.md) · [Git history notes](DEVLOG.md) · [Retrospective](RETRO.md)
- [Architecture](ARCHITECTURE.md) · [Model tiers](MODEL_TIERS.md) · [Prompts](PROMPTS.md)
- [Landing copy](LANDING_COPY.md) · [Go-to-market plan](GTM.md) · [Peer feedback](CUSTOMER_CONVERSATIONS.md)
- [Unit economics](UNIT_ECONOMICS.md) · [Metrics](METRICS.md)
