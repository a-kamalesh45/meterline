# Retrospective

I found the assignment late and had about two and a half days to build Meterline. Starting with one bill I could calculate by hand helped me decide what to keep when time was tight.

## What worked

An $80 fixture showed that adding individual opportunities could produce $127.52 of savings. Showing the cost after each change made it possible to explain the overlap. That was also useful in the three-workload demo, where technical savings were only $12.675 a month. A migration could easily cost more than that.

Keeping the model call in the editor paid off when OpenAI credits ran out. I could change the extractor without changing how the optimizer prices an OpenAI workload. Structured entry also gives the user a way forward during an outage.

## What took longer than expected

Provider overload, schema rejection and local validation errors looked similar from the browser. I added field-level diagnostics late. The original invalid draft could have been easier to understand if I had logged the stage and field path from the start.

The ledger intentionally keeps uncertain reservations. A few slow requests can leave less budget for the next person even when the provider charge is unknown. Increasing the test ceiling gave me room to investigate, but the underlying trade-off remains.

## What I would improve

1. Show a comparison against a redacted invoice for the same period. Look at contract prices, cache hits and the distribution of context lengths before recommending a switch.
2. Add a small task evaluation alongside each candidate. An estimated quality tier cannot tell me whether a cheaper model handles a particular support policy correctly.
3. Give operators a way to reconcile uncertain holds with provider records. Keep an audit trail and avoid releasing a hold just because it is old.
4. Watch developers recreate their own spend without coaching. The informal demos with friends are a starting point. They do not establish demand or willingness to pay.
