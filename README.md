# BillMeter

BillMeter is a free LLM cost audit for teams paying for OpenAI, Anthropic, Gemini,
Mistral, DeepSeek or an open-weight host. You describe your workload, either in a
form or in plain English, and it prices every line from current list prices, then
shows which cheaper model clears the quality bar you set and what caching, batch
pricing and routing are worth on top. It is built for the person who owns the API
bill at a 10 to 200 person company: the founder, the tech lead, or the one
engineer who gets asked why the invoice doubled.

Live: **https://billmeter.vercel.app**

![The landing page and workload form](docs/screenshots/01-hero.png)

## The demo

- Video: [docs/billmeter-walkthrough.mp4](docs/billmeter-walkthrough.mp4) (74 s,
  1080p, 3.4 MB, with a voice-over). It is a labelled screenshot walkthrough, not
  a screen recording, and the first frame says so. Scene timings and the notes on
  how it was made are in [docs/README.md](docs/README.md).
- A report anyone can open without an account:
  [billmeter.vercel.app/r/gqmxv6r8rdpz](https://billmeter.vercel.app/r/gqmxv6r8rdpz)

![The headline result](docs/screenshots/04-results.png)

![Line by line, with the reasoning for each lever](docs/screenshots/05-line-by-line.png)

![Share link and the email capture](docs/screenshots/06-share-and-email.png)

![The public report, PII stripped](docs/screenshots/07-shared-report.png)

## Lighthouse, mobile

Measured with Lighthouse 13 against the deployed URL, one run each, no tuning
after the fact:

| Page | Performance | Accessibility | Best Practices | SEO |
| --- | --- | --- | --- | --- |
| Home | 97 | 100 | 100 | 100 |
| A shared report (`/r/...`) | 96 | 100 | 100 | 100 |

Both JSON reports are in `docs/lighthouse/`, from a run on 14 December 2026. LCP
is 0.9-1.2 s on a throttled mobile profile. An earlier run scored the report page
90 on SEO for a missing meta description that the served HTML clearly has; it has
not reproduced since, so I treat that run as a snapshot artefact rather than a
page defect.

## What it does

1. **Intake, two ways.** A multi-line form (provider, model, task type, monthly
   input and output tokens, requests per month, caching, batch eligibility) that
   persists across reloads, plus a plain-English box that reads a sentence like
   "we run 40 million input tokens a month through GPT-6.2 Astra for support chat,
   half of it cached" and fills the form in. Every field the model filled is
   marked as inferred and can be corrected before you run the audit. If the model
   is unavailable, the box says so and the manual form works exactly as normal.
2. **A deterministic cost engine.** 17 models across 6 providers, including one
   open-weight host (Groq). Four levers, applied in a fixed order on the spend
   that is left after the previous one: downgrade, caching, batch, routing. A
   lever never prices a saving on money another lever already removed.
3. **A results page** with the headline monthly and annual numbers, a per-line
   rationale for every recommendation, the top three models side by side, and a
   chart of what each lever is worth. Meterline's 20% committed capacity is
   quoted as a separate line, never folded into the headline saving.
4. **Lead capture on a real backend.** Email plus optional company name, role and monthly
   spend band, stored in Postgres, with the report emailed as a link. IP rate
   limited, input length capped, and a hard $5/day ceiling on the model call.
5. **Public report links.** `/r/<id>` strips the email and any free text, and
   carries its own Open Graph image and X card.

## Quick start

```bash
git clone https://github.com/anasamin822-dotcom/billmeter.git
cd billmeter
npm install
npm run dev        # http://localhost:3000
```

Node 20 or newer. Tests, lint and type-check:

```bash
npm test           # 63 tests, vitest
npm run lint
npm run typecheck
npm run build
npm run check      # all four, in that order
```

### Environment variables

Every one of them is optional. With none set, the app runs the full cost engine,
the form and the results page; the plain-English box explains that the reader is
not configured, and the lead form says plainly that nothing was stored.

| Variable | What it does | If it is missing |
| --- | --- | --- |
| `GEMINI_API_KEY` | Server-side key for the plain-English intake | The intake box shows a manual-only message; the form still works |
| `SUPABASE_URL` | Postgres over PostgREST: leads, reports, daily spend | Writes fall back to process memory, and the UI stops promising persistence |
| `SUPABASE_KEY` | The anon/publishable key for the same project | Same as above |
| `SUPABASE_SERVICE_KEY` | Optional override if you use a service key instead | Falls back to `SUPABASE_KEY` |
| `RESEND_API_KEY` | Sends the report link after a lead submits | The lead is stored, the email is skipped, the UI says so |
| `LEAD_MAIL_FROM` | From address for that mail, e.g. `onboarding@resend.dev` | Defaults to Resend's sandbox sender |

None of these are in the repo or the client bundle. The model key is only read in
`src/app/api/intake/route.ts`, which is a server route.

### Deploy

The live site is on Vercel. To deploy your own copy: import the repo at
vercel.com, framework preset Next.js, no build settings to change, then add the
environment variables above under Project Settings, and deploy. A push to `main`
redeploys automatically.

### Backend

The deployed project uses three tables (`leads`, `reports`, `daily_spend`) and
three functions (`get_report`, `spend_today`, `add_spend`) in Supabase. The
`reports` table takes inserts from the public key and answers reads only through
`get_report(id)`, which is `security definer`, so nobody can list what other
people shared. `add_spend` adds in a single statement so two concurrent requests
cannot overwrite each other's counter. The app speaks plain HTTPS to PostgREST,
so there is no client library in the dependency tree.

## Decisions

Five trade-offs worth naming. The rest of the reasoning is in
[ARCHITECTURE.md](ARCHITECTURE.md).

**1. The cost engine is deterministic code, not a model call.** An LLM asked to
do arithmetic on 17 price rows will occasionally be plausible and wrong, and the
one thing this tool cannot do is quote a number the user cannot check. So the
model is only allowed near the messy part, which is reading a sentence into
structured fields; the money is computed by TypeScript with the price table in
`src/lib/catalog.ts` and covered by tests. The cost is that the engine has to be
told about each new model by hand. That is a ten line change with a source URL
next to it, and it keeps every price auditable.

**2. Levers are applied in sequence, on the money that is left.** The obvious
implementation sums what each lever would save in isolation, which is how you
end up promising a 140% saving. Here the order is fixed: downgrade first, then
caching on the remaining tokens, then batch on what is still pay-as-you-go, then
routing. One test in `tests/cost-engine.test.ts` proves the sum of the levers
never exceeds the original bill, and another proves a fully cached, fully batched
line is not discounted twice.

**3. Gemini behind a server route, with a manual form as the real product.** The
plain-English box is the demo, not the dependency. Intake returns JSON validated
against a zod schema, and anything that fails validation is rejected with the
reason rather than passed through. If the key is missing, the quota is gone or
the model returns garbage, the form below is still there and still correct. The
alternative, calling the model from the browser, would have shipped a key to
every visitor.

**4. Supabase through plain HTTPS, not the client SDK.** Three fetch calls
(`insertRow`, `readRow`, `callRpc`) in `src/lib/store.ts` cover the whole backend
surface. That keeps the bundle small for the Lighthouse budget, keeps the
dependency tree short enough to read, and makes the local fallback obvious: if
there is no URL and key, writes go to process memory and the UI says they are not
durable instead of pretending. The cost is that I write the SQL myself rather than
get migrations from a toolkit.

**5. A shared report is a stored snapshot, not a query.** When someone shares,
the app writes the computed report to `reports` with the email and free text
removed, and `/r/<id>` reads that snapshot. So a shared link can never leak the
lead's address, and it keeps showing the number that was quoted even after a
price change. The trade-off is that old links do not self-update when prices
move; a report is a statement about the day it was made, and the page says which
day that was.

## Screenshots and the video are of the real thing

Everything in `docs/screenshots/` was captured from the deployed site, not
mocked up. The walkthrough video is built from those same captures with captions
added, because a silent screen recording of a form is harder to follow than five
labelled stills.

## Known limits

- The email is sent from Resend's sandbox sender (`onboarding@resend.dev`), which
  only delivers to the account owner's address until a domain is verified. Leads
  are stored correctly either way; the send is the part that is limited, and the
  form says so before you submit.
- The plain-English intake sends that text to this app's server and to Google's
  Gemini API. The input has that disclosure next to it. Nothing else leaves the
  browser: the workload form and the engine are entirely client-side until you
  ask for a report link or leave an email.
- Prices are list prices checked on the date in `PRICING_SOURCES.md`. Enterprise
  discounts, committed-use rates and regional pricing are not modelled.
- Where a provider publishes no cached-input price, the caching lever counts zero
  for that model rather than guessing a discount.

## Docs

- [ARCHITECTURE.md](ARCHITECTURE.md) - diagram, data flow, stack, cost and latency bounds
- [BUILD_LOG.md](BUILD_LOG.md) - one entry per day
- [DEVLOG.md](DEVLOG.md) - the milestones behind those entries, with the commit for each
- [RETRO.md](RETRO.md) - five questions, answered
- [TESTS.md](TESTS.md) - every test, what it covers, how to run it
- [PRICING_SOURCES.md](PRICING_SOURCES.md) - every price with its official URL and check date
- [MODEL_TIERS.md](MODEL_TIERS.md) - quality bands per task type and where judgment was used
- [PROMPTS.md](PROMPTS.md) - the intake prompt, the schema, and what did not work
- [GTM.md](GTM.md), [UNIT_ECONOMICS.md](UNIT_ECONOMICS.md) - how this reaches people and what it would cost to run
- [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md) - three real conversations, with screenshots
- [LANDING_COPY.md](LANDING_COPY.md), [METRICS.md](METRICS.md) - the copy and the numbers that would tell us if it works
