# Meterline

**Credex Web Dev Intern Assignment · Round 1**

Meterline estimates what a team spends on text generation and which changes could lower that bill. Enter request volumes and token counts, or describe a workload and review the extracted fields. The result compares the current model with a combined plan that accounts for overlapping savings.

[Build log](BUILD_LOG.md) · [Architecture](ARCHITECTURE.md) · [Tests and verification](TESTS.md) · [Deployment](DEPLOYMENT.md) · [Repository](https://github.com/a-kamalesh45/meterline)

**Deployment** Both the web app and API are deployed on Vercel. **Author input needed** Add the public frontend URL and API health URL here before handoff. The deployed revision has not been verified in this review.

## Try the calculation

1. Open `/analysis/sample` for a prefilled scenario, or `/analysis/new` for your own. Structured entry skips Gemini.
2. For a reproducible baseline, select OpenAI GPT-6.3 Astra for chat. Enter 2,000 requests per month, 4,000 input and 200 output tokens per request. Set quality to good-enough and both eligible shares to zero.
3. At the catalogue snapshot rates, 8 million input tokens cost $64 and 400,000 output tokens cost $16. Expect an $80 monthly baseline. Change the quality floor or provider constraint and inspect which alternatives remain.
4. Compare the individual levers with the combined plan. Inspect the technical estimate separately from the hypothetical commitment discount. A saved report can be shared by link. Anyone with the link can see workload volumes and model choices.

The catalogue contains 21 entries across six providers. Task ratings are judgments, and output figures are scenarios. Meterline does not inspect invoices, benchmark your outputs or change production traffic. The landing page and dashboard examples use sample data.

## Run locally

Use a recent Node.js 22 release and npm. The client uses Next.js, React, TypeScript, React Hook Form and Zod. The API uses Express, TypeScript, Zod, Supabase Postgres, the Google Gen AI SDK and optional Resend email.

From the repository root, install each package separately.

```sh
npm ci --prefix server
npm ci --prefix client
```

Create `server/.env` and `client/.env.local` from the respective example files only if missing. Keep credentials on the server. The old Render comments in the examples are historical. Both deployment targets use Vercel.

| Location | Variables | Local setup |
| --- | --- | --- |
| Client | `NEXT_PUBLIC_API_URL` | `http://localhost:5000` without `/api` |
| Server | `CLIENT_URL`, `PORT` | `http://localhost:3000` and `5000` |
| Server | `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | Project URL and server credential with service role access |
| Server | `GEMINI_API_KEY`, `GEMINI_MODEL` | Key required by startup validation, model defaults to `gemini-3.1-flash-lite` |
| Server | `DAILY_LLM_BUDGET_USD` | Omit for $5. The example sets $100 for testing and requires the cap migration. |
| Server | `RESEND_API_KEY`, `EMAIL_FROM` | Set both for email or omit both |

Apply the [database scripts in order](DEPLOYMENT.md#install-and-migrate) to a new Supabase project. Existing projects need only missing migrations. See [configuration](DEPLOYMENT.md#configuration) for request limits, proxy settings, email attempts and timeouts.

Run `npm run dev --prefix server` and `npm run dev --prefix client` in separate terminals. Open [localhost:3000](http://localhost:3000) and check [API health](http://localhost:5000/api/health). Health confirms the process responds. It does not check Gemini, email or storage.

## Deploy

Use two Vercel projects from this repository. Set the API root to `server` with the Express preset. Its build runs `npm run build` and `index.js` exports the compiled app. Set the web root to `client` with the Next.js preset. Supply the public HTTPS frontend origin as `CLIENT_URL` on the server and the API origin as `NEXT_PUBLIC_API_URL` on the client. Redeploy both after changing origins. Check CORS from the actual browser origin and verify a saved link in a second browser. See [deployment checks](DEPLOYMENT.md).

## Submission guide

- [Development record](DEVLOG.md), [build decisions and AI use](BUILD_LOG.md), [retrospective](RETRO.md)
- [Pricing sources](PRICING_SOURCES.md), [model tiers](MODEL_TIERS.md), [prompts](PROMPTS.md)
- [Landing copy](LANDING_COPY.md), [go-to-market plan](GTM.md), [customer evidence](CUSTOMER_CONVERSATIONS.md)
- [Unit economics](UNIT_ECONOMICS.md), [metrics](METRICS.md)

The last recorded server suite passed before the latest draft normalization changes. Hosted budget migration and end-to-end extraction remain unconfirmed. See [verification scope](TESTS.md) before relying on a deployment.
