# BillMeter

A free LLM cost audit for teams paying for OpenAI, Anthropic, Gemini, Mistral,
DeepSeek or open-weight APIs. You describe your workload, BillMeter prices it
from current list prices, then shows which cheaper model clears your quality bar
and what caching, batch pricing and routing are worth on top.

Live: https://billmeter.vercel.app

## What is here

- `src/lib/catalog.ts` — 17 models across 6 providers, every price with its source URL.
- `src/lib/cost-engine.ts` — deterministic pricing and the four levers, applied in order.
- `src/lib/intake-*.ts` — the plain-English reader, its prompt and its schema.
- `src/app/api/intake/route.ts` — the only server route that calls a model.
- `tests/` — cost engine, intake schema, provider and route tests.

## Run it

```bash
npm install
npm test
npm run dev
```

Environment variables:

- `GEMINI_API_KEY` — optional. Without it the plain-English box explains itself and
  the manual form works as normal. Server-side only; never exposed to the browser.

## Docs

- [ARCHITECTURE.md](ARCHITECTURE.md) — system diagram and data flow
- [PROMPTS.md](PROMPTS.md) — the intake prompt, schema and what did not work
- [PRICING_SOURCES.md](PRICING_SOURCES.md) — every price with its official URL
- [MODEL_TIERS.md](MODEL_TIERS.md) — quality bands per task type
- [TESTS.md](TESTS.md) — what each test covers
- [BUILD_LOG.md](BUILD_LOG.md) — one entry per day
