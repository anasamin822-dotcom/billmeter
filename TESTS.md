# TESTS

63 tests in 9 files, run with `npm test`. Everything below runs without a
network, a database or an API key, which is the point: the parts that decide a
number are the parts that get tested on every push, and CI runs the same
command.

| File | What it protects |
| --- | --- |
| `tests/cost-engine.test.ts` | Prices, levers, recommendations, totals (16 tests) |
| `tests/intake.test.ts` | The schema the model's answer has to satisfy (6) |
| `tests/intake-route.test.ts` | The `/api/intake` route end to end, with the model stubbed (3) |
| `tests/intake-provider.test.ts` | Talking to the model: missing key, good JSON, bad JSON, upstream error (4) |
| `tests/leads.test.ts` | Lead validation, honeypot, storage honesty, optional fields (10) |
| `tests/report-share.test.ts` | What a public report may contain, and the route (8) |
| `tests/workload-check.test.ts` | The form check that names the field that is wrong (5) |
| `tests/budget.test.ts` | The daily model cap (4) |
| `tests/catalog.test.ts` | The price table itself: sources, positive prices, cache prices below full price, a band for every task, every provider's tiers (7) |

## The five the brief asks for: cost engine, including no double counting

1. **`prices a request from the published per-token rates`** takes one request
   with a known input and output size and checks the monthly figure against
   arithmetic done by hand from the catalogue's per-million prices.
2. **`bills cache reads and amortises the cache write`** checks that a cached
   prefix is charged at the cached-input rate and that the cache write is
   amortised over the month instead of being ignored.
3. **`halves the batchable share when the provider offers batch pricing`**
   checks the 50% async price applies to exactly the share of traffic marked as
   able to wait, and to nothing else.
4. **`lever savings add up to the headline saving`**, run for five different
   models including an open-weight one. This is the no-double-counting test:
   the four levers are priced one after another on what the previous one left,
   and the sum of their savings has to equal current spend minus optimised
   spend, to the cent. If caching were priced on the old model while the model
   had already been replaced, this test fails.
5. **`counts caching on the recommended model, not the model being replaced`**
   pins the same rule from the other side: the caching saving must be smaller
   after a downgrade, because the cheaper model has less left to cache.

Two more that matter for defensibility: **`never recommends below the frontier
band when the user asks for frontier`** and **`reports no savings for a workload
that is already lean`** (the honest zero, which the results page has to show as
zero rather than inventing a number).

## The two the brief asks for: LLM output validation

1. **`rejects a model reply that fails the schema`** feeds the intake route a
   model answer with a made-up model id and checks the route returns a 422 with
   a readable message instead of passing the line into the form.
2. **`rejects a provider that does not own the model`** and
   **`rejects shares outside 0-1 and missing fields`** cover the same gate at
   the schema level: a model that exists but belongs to another provider, a
   cache share of 4, a missing token count.
3. **`accepts provider and model names the way a model writes them`** is the
   other half of validation: the model writes "OpenAI" and "Balanced", and the
   normaliser has to accept that instead of failing a correct answer.

## The ones that exist because something broke

- **`says so plainly when the build has no database instead of pretending`**:
  the share route answers 503 with a sentence, not a link that goes nowhere.
- **`keeps only the workload fields, even when the request carries more`**:
  asserts the exact key set of a stored report, so a field added to the form
  later cannot leak an email address into a public page.
- **`never names the same model as both the destination and the fallback`**:
  the routing lever used to read "35% of requests go to Mistral Large 4, the
  rest stay on Mistral Large 4".
- **`names the line that is wrong, not just the field`**: the form used to block
  submit silently on a step mismatch; now it says which workload needs what.
- **`refuses once the cap minus headroom is spent`**: the $5/day cap holds even
  when the estimate is right at the limit.

## What is not tested

The browser is not driven by tests. Form persistence, the share button and the
Open Graph image were checked by hand on the deployed URL, and the build log
records what that caught (the audit not submitting at all, and the social card
returning 500). Pretending a unit test covers those would be the wrong kind of
green.
