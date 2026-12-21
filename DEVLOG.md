# Development record

I discovered the assignment late and worked for about 2.5 days of the six available. This is a sequence of changes reconstructed from Git and development notes. The commits group multiple pieces of work, so they do not support an hourly breakdown.

| Git checkpoint | What changed | Decision or difficulty |
| --- | --- | --- |
| `2fe424e` | Catalogue, pricing sources, quality tiers, baseline, alternatives and initial tests | Keep rate calculations reproducible. Separate task evidence from price. |
| `9daba0d` | Workload editor, sample and results pages, text intake, routing, batching and combined planning | Validate model output before review. Reprice remaining traffic to avoid crediting the same request twice. |
| `d34ef22` | CI, report snapshots, lead capture, email, sharing and persistent request limits | Use durable IDs, revisions and database locks across serverless requests. |
| `96eccb3` | Storage handling, API configuration, CORS and client services | Preserve access to calculated results when saving fails. Check the browser origin independently of API health. |
| `146e928`, `17e85ec`, `e960c4b` | TypeScript import settings, Vercel build and Express entry point | Local execution and deployment used different module-loading paths. |
| `f6cb778`, `f9955ef` | OpenAI callback types and import changes | These patches document the old integration. The provider was subsequently replaced. |
| `fdab772` | Google SDK, structured extraction, usage accounting, test cap migration and diagnostics | Distinguish provider overload, invalid schema, invalid draft and ledger failure. |
| `3e5c7e0` | Fixed TypeScript inference in the draft validator, restored Rolldown platform dependencies and updated Actions | The concrete workload shape preserves field paths and clean installs can start Vitest. |
| `aee3eba` | Restored Helmet loading through Node's `createRequire` | The demonstrated revision passed GitHub CI and both Vercel deployments. |

[Build decisions](BUILD_LOG.md) · [Verification scope](TESTS.md)
