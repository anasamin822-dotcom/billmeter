# Architecture

BillMeter is a Next.js app on Vercel with four moving parts: a client-side cost
engine, one server route that reads plain English, Postgres behind PostgREST for
leads and shared reports, and Resend for the email. The audit itself never needs
the network.

## The shape of it

```mermaid
flowchart TD
  subgraph Browser
    A[Workload form<br/>6 providers, multi-line, persisted] --> C
    B[Plain-English box] -->|POST /api/intake| S
    S[Intake result<br/>fields marked inferred] --> C
    C[Cost engine<br/>src/lib/cost-engine.ts] --> R[Results page]
    R --> L[Lead form]
    R --> SH[Share button]
  end

  subgraph Vercel server
    S[/api/intake/route.ts<br/>rate limit, length cap, budget gate/]
    G[Gemini API<br/>structured output]
    S -->|one call, 16s timeout,<br/>fallback model| G
    LD[/api/leads/route.ts<br/>validate, store, mail/]
    RP[/api/reports/route.ts<br/>strip PII, store snapshot/]
    PUB[/r/id + opengraph-image/]
  end

  subgraph Data
    DB[(Supabase Postgres<br/>leads, reports, daily_spend)]
    M[Resend<br/>report link email]
  end

  L --> LD --> DB
  LD --> M
  SH --> RP --> DB
  PUB -->|get_report id| DB
```

The same diagram as text, if Mermaid is not your thing:

```
form ──┐
       ├─► cost engine (browser) ──► results ──┬─► lead form ──► /api/leads ──┬─► Postgres
plain ─┘                                       │                            └─► Resend
english ──► /api/intake ──► Gemini ──► form     └─► share ──► /api/reports ──► Postgres
                                                                                  │
                                        /r/<id> ◄── get_report(id) ◄──────────────┘
```

## Data flow: plain English to final report

1. **Typed in.** The user writes a sentence in the intake box. That text stays in
   the browser until they press "Read it".
2. **Server route.** `POST /api/intake` with `{ description }`. Before anything
   else the route checks: per-IP rate limit (6 requests a minute), length between
   12 and 1200 characters, and the daily spend ceiling (worst case: 1200 input
   characters and 8000 output tokens). A rejection returns a code and a sentence a
   person can act on, not a stack trace.
3. **One model call.** `callIntakeModel` posts to Gemini with a fixed system
   prompt, `temperature: 0.1`, `responseMimeType: application/json` and a
   `responseSchema`, so the reply is shaped by the API rather than by hope. The
   first model is `gemini-3-flash-preview`; if it returns 429 or 5xx, the same
   request goes once to `gemini-flash-lite-latest`. No retry loops.
4. **Validation, then rejection if needed.** The reply is parsed as JSON (fences
   stripped), then run through a zod schema in `src/lib/intake-schema.ts`: known
   provider, known model id, token counts inside sane bounds, shares clamped to
   0-1. Anything that fails is thrown away and the user is told the reader
   returned something unusable, with the manual form still there. The model is
   never trusted to fill the form directly.
5. **Review.** Fields the model filled come back as `inferred`, and the form marks
   them. The user can change any of them; the mark clears when they do.
6. **Pricing, in the browser.** The cost engine takes the workload lines and the
   price table in `src/lib/catalog.ts` and computes, per line: current monthly
   cost, the cheapest model that clears the quality floor, then the four levers in
   order on what is left (downgrade, caching, batch, routing). No network, no
   model, no per-report cost.
7. **Results.** Headline monthly and annual numbers, per-line rationale, top three
   models side by side, lever chart, and the Meterline committed-capacity line
   computed separately from the headline saving.
8. **Share.** The share button posts the workload lines only, through a zod schema
   that has no field for email, name or IP. The server recomputes the report from
   those lines, stores the snapshot in `reports`, and returns a 12-character id.
   `/r/<id>` reads it back through `get_report`, a `security definer` function
   that takes an id, so there is no way to list other people's reports.
9. **Lead.** The lead form posts email plus optional company name, role and spend band.
   The route validates, inserts into `leads`, saves the report, and asks Resend to
   mail the report link. If mail fails, the lead is still stored and the response
   says which part worked.

## Why this stack

**Next.js 16 with the App Router.** One deploy for the page, the three API routes
and the dynamic OG image. The OG image is a route handler that renders JSX to a
PNG at the edge of the build, which is the cheapest way to get a real social card
without a screenshot service. Route handlers also give me server-only code
boundaries for the model key without a separate backend.

**React 19 and TypeScript.** The results page is a pure function of the workload
lines, which is exactly what React is good at, and TypeScript is what makes the
price table safe to edit: a missing `cacheRead` is a compile error, not a
discount that silently becomes zero.

**Tailwind 4, no component library, no chart library.** The lever chart is inline
SVG. A chart library would have added 40-100 kB to the first load for four bars,
and the Lighthouse budget for mobile is 85. The design is one dark surface, one
off-white text colour and yellow only on the primary action, which is easier to
keep consistent by hand than through a theme layer.

**zod at every boundary.** Intake output, lead payload, share payload and the
stored report all go through a schema. It is the same library on the client and
the server, and it means the only thing that can reach the cost engine is a shape
the engine already knows how to price.

**Supabase over plain PostgREST, three fetch helpers.** `insertRow`, `readRow` and
`callRpc` in `src/lib/store.ts` are the whole data layer. No client SDK in the
bundle, no ORM, and an obvious fallback: with no URL and key, writes go to process
memory and the UI stops promising durability.

**Resend for mail.** One HTTP call, no SMTP, and a sandbox sender that works
without a domain.

**Vercel.** Push to main, it builds, it is live. The free tier covers this.

## The one number in the engine that is an assumption

Every price traces to a provider page, and every quality band is written down in
MODEL_TIERS.md. The routing lever needs one more thing: how much of a workload
could actually move to a smaller model. Nothing in a workload form tells you that,
so the engine assumes a share by task type and says so on the page:

| Task type | Share assumed routable | Why |
| --- | --- | --- |
| Classification / extraction | 50% | A closed label set: the easy half is genuinely easy |
| Chat assistant | 35% | Most chat turns are short; the rest need the bigger model |
| Summarisation | 30% | Short documents route, long ones do not |
| RAG / Q&A | 20% | Answers that cite retrieved text need the stronger model |
| Code generation | 10% | A wrong line costs more than the tokens saved |
| Agentic / multi-step | 5% | Loops fail quietly on small models |

A "must stay frontier" requirement halves each of those shares, because the hard
half of the traffic has to stay where it is. The routing rationale on every report
prints the percentage it used and says plainly that it is an assumption rather
than a measurement, so nobody reads it as a fact about their own traffic.

## How LLM cost and latency stay bounded

The model is used for exactly one thing, and it is the only thing that can spend
money. Five bounds, all in code:

| Bound | Value | Where |
| --- | --- | --- |
| Input length | 1200 characters | `MAX_INTAKE_CHARS`, enforced before the call |
| Output length | 8000 tokens, thinking included | `maxOutputTokens` in the request |
| Timeout | 16 s per attempt | `AbortSignal.timeout` |
| Attempts | 2 models, no retries | one fallback only on 429/5xx |
| Daily spend | $5, with $0.50 of headroom for races | `src/lib/budget.ts` |

The budget check runs on the **worst case** for the request: 1200 characters in
and 8000 tokens out is about $0.062 at the intake rates, so the cap allows roughly
72 of those per day. A real read is closer to $0.004 (a few hundred output
tokens), so in practice the ceiling is about a thousand reads a day. The counter
is a Postgres function that adds in a single statement, so two concurrent requests
cannot overwrite each other; the $0.50 headroom is what covers the read-then-check
race that remains. When the cap is hit the route returns 429 with a sentence
saying the reader is out for the day and the manual form still works.

Latency: the engine is client-side and takes single-digit milliseconds. The only
slow path is intake, and it is capped at 16 s, with a warm Gemini Flash call
landing around 2-4 s in testing. If it times out, the user gets the manual form
rather than a spinner, and the form is where the audit actually happens.

Nothing else costs money per use: sharing a report is one insert, the OG image is
generated from stored data, and the engine runs on the user's CPU.

## What I would change for 10,000 reports a day

10,000 reports a day is about 7 a minute on average, maybe 30 at peak. That is
not a traffic problem, it is a few specific things:

1. **A real rate-limit store.** The current limiter is a per-instance Map. With
   more instances, the effective limit multiplies. I would move it to Redis (or
   Postgres with a token bucket) so the limit is global, and key it on a hashed IP
   rather than the raw header.
2. **A queue for the email.** Right now the request waits on Resend. At 10k a day
   I would insert the lead, return immediately, and send from a background job
   with retries, so a slow mail provider cannot make the form feel broken.
3. **Report reads from the edge.** `/r/<id>` is a database read per view, and
   shared links get more views than the reports they point at. Reports are
   immutable snapshots, so they are ideal for `s-maxage` caching with the id as
   the key, plus on-demand revalidation if a report is ever deleted.
4. **Table hygiene.** `reports` would get a retention policy (a report nobody has
   opened in 90 days is not worth a row), `daily_spend` would become a table of
   per-day rows with an index rather than a single aggregate the function sums,
   and both would be partitioned by month once the row count justifies it.
5. **A wider id space.** 12 characters of a 31-symbol alphabet is about 59 bits,
   which is fine at this scale but I would add a collision check on insert and
   move to 16 characters before it ever mattered.
6. **Observability.** Structured logs for intake outcome by code (rate-limited,
   schema, timeout, upstream), a counter for how often the fallback model is used,
   and a daily check that spend is where the budget function thinks it is. Right
   now the only signal is the response itself.
7. **The engine server-side too.** If reports ever needed to be generated in a
   batch (a weekly digest, say), the engine is already a pure function, so it
   moves to a shared package with no change in behaviour.

The thing I would **not** change is the split: the model still only reads
sentences, and the money is still computed by tested code. That split is what
makes 10,000 reports a day cheap, since only a fraction of visitors use the
intake box and the audit itself costs nothing to run.
