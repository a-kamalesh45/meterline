# Retrospective

## What held up

The most useful fixture was an $80 monthly bill. It exposed a case where adding individual savings produced $127.52. Keeping intermediate costs in the result made the error explainable and gave the tests a stronger check than a rounded total.

The separation between drafting and analysis also paid off. When OpenAI credits ran out, replacing extraction left the optimizer's OpenAI rows and the calculation path intact. The structured form remained a way to demonstrate the core product during provider outages.

## What I underestimated

A 503 in the UI covered several different failure paths. A minimal prompt reproduced provider overload, but a later attempt exposed an incompatible schema. A valid JSON document could still fail local rules. I should have logged safe field paths and failure stages from the first implementation.

The ledger protects the budget by retaining ambiguous reservations. During repeated failures that also consumed the available allowance without evidence of equivalent charges. Raising the test ceiling gave more room for diagnostics. It did not solve reconciliation.

The two-and-a-half-day window left less time for customer evidence and deployed verification. The sample reports demonstrate the interaction. They cannot establish whether a team would change an integration or pay for the advice.

## What I would do next

1. Confirm hosted migrations and record one browser run against the deployed revision. Include a saved report opened independently and a structured fallback after a failed extraction.
2. Add fixtures for missing keys, blank explanations, mixed-case enums, invalid numeric strings and inconsistent provider/model pairs. Check both rejection and sanitized diagnostics.
3. Compare a redacted invoice with a baseline over the same time period. Inspect differences caused by cache hits, context thresholds and contract prices before recommending a switch.
4. Ask an engineer to evaluate the proposed replacement on representative prompts. Record quality regressions and migration effort alongside estimated savings.

I would prioritize the first two before expanding the catalogue. A reviewer needs to reproduce a result and understand a failure more than they need another model choice.
