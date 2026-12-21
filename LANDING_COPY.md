# Landing page copy

The following is the copy from the [current landing page](client/src/app/page.tsx). The intended reader is an engineer or founder deciding where to investigate model spend.

## Hero

**Chart your LLM costs.**

Find lower-cost models and see how caching and routing could reduce your monthly AI bill. Start for free.

| Action | Destination |
| --- | --- |
| New analysis | `/analysis/new` |
| Sample report | `/analysis/sample` |

## Feature descriptions

**Map your usage**  
Describe up to 20 workloads or enter request volumes and token counts manually.

**Compare models**  
Rank eligible models by cost or quality. Route simpler requests to smaller models.

**See the full plan**  
Combine caching and batch pricing without counting savings twice. Explore committed capacity separately.

## Methodology

We use published USD token rates. Check the source and verification date beside each model in the workload editor. Your contract and regional rates may differ.

## Positioning notes

The sample portfolio illustrates potential monthly savings using [example data](client/src/mocks/reports.ts). The report link lets a visitor inspect the assumptions before entering their own usage. Routing describes a cost scenario. Meterline does not intercept or redirect production requests. Keep the word “potential” beside savings and avoid implying that a demo result came from a customer.
