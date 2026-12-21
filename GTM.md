# Go-to-market plan

**Status** Proposed experiments. No campaign performance, signed customers or willingness-to-pay evidence was supplied.

## First audience

Start with a founder or engineering lead at a small SaaS company running recurring support, summarization or extraction workloads. A useful trigger is a rising provider invoice just before a pricing or margin review. The engineer can estimate request and token volume. The founder needs a defensible number before approving a migration.

A team that needs continuous invoice reconciliation, private access controls or production traffic management is a poor initial fit. Those workflows are outside the current product.

## Positioning

Bring one workload and leave with a shortlist of changes worth testing. A spreadsheet can reproduce the baseline. The reason to try Meterline is to see which requests remain eligible for each discount after the proposed model change, with a report another person can inspect.

## First experiments

| Channel | Offer | Signal to collect |
| --- | --- | --- |
| Founder and engineering communities | Publish the worked $80 example, including why adding standalone savings fails. Link to the sample. | Sample viewers who start and finish their own analysis |
| Direct, permission-based outreach | Offer a short review with anonymized volumes. Ask the participant to recreate a recent bill first. | Baseline discrepancies and reasons for abandoning entry |
| Technical content | Compare a delay-tolerant batch queue with an interactive workload using the same model. | Readers who change an assumption and compare the result |
| Report sharing | Invite the recipient to check assumptions before scheduling an evaluation. Explain link visibility. | Recipients who identify a concrete next experiment |

## What happens after the report

A developer can send the public link to the person approving a change. Model names, volumes and costs remain visible, so use a sanitized example when those details are sensitive. Saving a report by email gives the team a way to return to the calculation.

The [report actions](client/src/components/report-actions.tsx) depend on technical monthly savings. Above $1,000 a team can request a call about committed capacity. Below $50 it can register price-drop interest instead of spending engineering time on a small migration. The API records that request. It does not monitor prices or send automated alerts. Count the three intents separately when evaluating interest.

## Decision rule

For an initial proposed cohort of five walkthroughs, ask whether at least three participants can reproduce a baseline and name a change they would test without coaching. If they struggle with inputs, simplify the workflow before buying traffic. If they distrust quality tiers, prioritize task evaluation evidence. Only explore paid recurring reports after someone asks to repeat the exercise.

[Interview notes](CUSTOMER_CONVERSATIONS.md) · [Measurement plan](METRICS.md) · [Financial assumptions](UNIT_ECONOMICS.md)
