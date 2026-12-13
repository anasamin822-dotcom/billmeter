# Pricing sources

Every number the engine uses, the page it was read from, and the day it was read.
All prices are USD per 1M tokens. Checked **2026-12-11**; the same date is in
`PRICES_CHECKED_ON` in `src/lib/catalog.ts`, and the results page prints it so a
report always says which day its prices came from.

Six providers, 17 models: flagship, mid and small for each of the five API
providers, and three open-weight models on Groq. DeepSeek publishes two tiers, so
it has two rows; I did not invent a third.

## OpenAI

Source: https://platform.openai.com/docs/pricing - checked 2026-12-11

- GPT-6.2 Astra: input $8.00 / output $40.00 per 1M tokens - https://platform.openai.com/docs/pricing - checked 2026-12-11
- GPT-6.2 Sol: input $2.00 / output $10.00 per 1M tokens - https://platform.openai.com/docs/pricing - checked 2026-12-11
- GPT-6 Luna: input $0.05 / output $0.25 per 1M tokens - https://platform.openai.com/docs/pricing - checked 2026-12-11
- Prompt caching: read $0.40 (Astra), $0.10 (Sol), $0.005 (Luna) per 1M tokens; no separate write charge - https://platform.openai.com/docs/pricing - checked 2026-12-11
- Batch: 50% off input and output - https://platform.openai.com/docs/pricing - checked 2026-12-11

## Anthropic

Source: https://docs.anthropic.com/en/docs/about-claude/pricing - checked 2026-12-11

- Claude Fable 5.2: input $8.00 / output $40.00 per 1M tokens - https://docs.anthropic.com/en/docs/about-claude/pricing - checked 2026-12-11
- Claude Sonnet 5.5: input $2.00 / output $10.00 per 1M tokens - https://docs.anthropic.com/en/docs/about-claude/pricing - checked 2026-12-11
- Claude Haiku 5.5: input $0.10 / output $0.50 per 1M tokens - https://docs.anthropic.com/en/docs/about-claude/pricing - checked 2026-12-11
- Prompt caching: write $10.00 / read $0.20 (Fable 5.2); write $2.50 / read $0.10 (Sonnet 5.5); write $0.125 / read $0.01 (Haiku 5.5) per 1M tokens. The write is the 5-minute cache, which is 1.25x input; reads are 0.1x for the flagship and 0.05x for the others - https://docs.anthropic.com/en/docs/about-claude/pricing - checked 2026-12-11
- Batch: 50% off, and it stacks with caching - https://docs.anthropic.com/en/docs/about-claude/pricing - checked 2026-12-11

## Google Gemini

Source: https://ai.google.dev/gemini-api/docs/pricing - checked 2026-12-11

- Gemini 4 Carbon: input $4.00 / output $20.00 per 1M tokens - https://ai.google.dev/gemini-api/docs/pricing - checked 2026-12-11
- Gemini 4 Hydrogen: input $1.50 / output $7.50 per 1M tokens - https://ai.google.dev/gemini-api/docs/pricing - checked 2026-12-11
- Gemini 3.5 Flash-Lite: input $0.30 / output $2.50 per 1M tokens - https://ai.google.dev/gemini-api/docs/pricing - checked 2026-12-11
- Prompt caching: implicit only, no write charge. Read $0.20 (Carbon), $0.075 (Hydrogen), $0.03 (Flash-Lite) per 1M tokens - https://ai.google.dev/gemini-api/docs/pricing - checked 2026-12-11
- Batch: 50% off - https://ai.google.dev/gemini-api/docs/pricing - checked 2026-12-11

## Mistral

Source: https://docs.mistral.ai/inference/pricing - checked 2026-12-11

- Mistral Large 4: input $0.70 / output $2.10 per 1M tokens - https://docs.mistral.ai/inference/pricing - checked 2026-12-11
- Mistral Small 4: input $0.15 / output $0.60 per 1M tokens - https://docs.mistral.ai/inference/pricing - checked 2026-12-11
- Ministral 3 (8B): input $0.15 / output $0.15 per 1M tokens - https://docs.mistral.ai/inference/pricing - checked 2026-12-11
- Prompt caching: Large 4 read $0.07 per 1M tokens, no write charge. Small 4 and Ministral 3 publish no cached-input price, so the caching lever counts zero for them - https://docs.mistral.ai/inference/pricing - checked 2026-12-11
- Batch: 50% off - https://docs.mistral.ai/inference/pricing - checked 2026-12-11

## DeepSeek

Source: https://api-docs.deepseek.com/quick_start/pricing - checked 2026-12-11

- DeepSeek V4 Pro: input $1.32 / output $3.96 per 1M tokens (peak-hour list price) - https://api-docs.deepseek.com/quick_start/pricing - checked 2026-12-11
- DeepSeek Flash: input $0.30 / output $1.20 per 1M tokens (peak-hour list price) - https://api-docs.deepseek.com/quick_start/pricing - checked 2026-12-11
- Prompt caching: read $0.044 (V4 Pro), $0.006 (Flash) per 1M tokens; no write charge - https://api-docs.deepseek.com/quick_start/pricing - checked 2026-12-11
- Off-peak: half the peak price. That is what the batch lever uses for DeepSeek - https://api-docs.deepseek.com/quick_start/pricing - checked 2026-12-11
- Only two tiers are published, so there is no small tier in the table. The engine does not invent one.

## Groq (open weights)

Source: https://home.cloud.groq.io/pricing - checked 2026-12-11

- Llama 3.3 70B: input $0.59 / output $0.79 per 1M tokens - https://home.cloud.groq.io/pricing - checked 2026-12-11
- Llama 4 Scout: input $0.11 / output $0.34 per 1M tokens - https://home.cloud.groq.io/pricing - checked 2026-12-11
- Llama 3.1 8B: input $0.05 / output $0.08 per 1M tokens - https://home.cloud.groq.io/pricing - checked 2026-12-11
- Prompt caching: Groq does not support prompt caching for these Llama models, so the cache read price is null and the caching lever reports zero rather than a made-up discount - https://home.cloud.groq.io/pricing - checked 2026-12-11

## What is an assumption rather than a published price

Four things in the engine are not read off a page, and each is marked here so
nobody has to guess which numbers are quoted and which are modelled.

1. **The batch lever is 50% for every model.** That is the published batch or
   off-peak discount for OpenAI, Anthropic, Google, Mistral and DeepSeek. Groq
   publishes no batch tier; the engine still applies 50% to the share of requests
   a user marks as batchable, which is an assumption. Batch eligibility is an
   input, not a guess: a line with zero batchable share gets zero from that lever.
2. **Meterline's committed capacity is 20% off the optimised spend.** That is the
   fictional company's stated offer, not a market price, and it is always shown
   as its own line under the headline saving rather than folded into it.
3. **The routing split is a modelling assumption.** The share of traffic that
   could move to a smaller model is set per task type (35% for chat, 50% for
   classification, 30% summarisation, 20% RAG, 10% code, 5% agentic, halved when
   the user needs frontier quality). The table and the reasoning are in
   [ARCHITECTURE.md](ARCHITECTURE.md), and every report prints the percentage it
   used.
4. **Nothing else is modelled.** No enterprise discounts, no committed-use
   pricing, no regional multipliers, no free tiers. The engine prices list rates
   and says so.

## How to re-check a price

Every model row carries its `source` field, and the UI prints the source next to
the model on the results page. When a page changes: edit the row in
`src/lib/catalog.ts`, bump `PRICES_CHECKED_ON`, update this file, and run
`npm test`. `tests/cost-engine.test.ts` fails if a hand-computed price in the test
disagrees with the table, which is the guard against a typo in a row.
