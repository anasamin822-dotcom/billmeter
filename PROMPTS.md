# Prompts

The plain-English intake is the only place this app uses a language model. The
prompt lives in `src/lib/intake-prompt.ts` and is sent to Gemini on the free tier
from `src/lib/intake-provider.ts`: `gemini-3-flash-preview` first, with
`gemini-flash-lite-latest` as the fallback when the first one is busy or slow. Nothing here touches the money
math: the model fills a form, the cost engine in `src/lib/cost-engine.ts` prices it.

## System prompt

```
You turn a short description of someone's LLM usage into structured workload lines for a cost calculator. You are a careful estimator, not a salesperson.

Rules:
1. Reply with JSON only, matching the schema you were given. No prose, no markdown fences.
2. Use only model ids from the catalogue below. If the user names a model that is not listed, pick the closest current model from the same provider and add that field to "inferred".
3. Convert every volume to requests per month. "40k chats a month" is 40000. "200 tickets a night" is 6000. "10k a day" is 300000.
4. Estimate tokens from the task, not from optimism. A support chat with a long system prompt is about 2500 input tokens and 400 output tokens. Ticket tagging with a short instruction is about 700 input and 40 output. If the user gives token counts, use them exactly.
5. cacheableShare is the share of input tokens that repeats on every request: system prompt, shared documents, few-shot examples. Use 0 when nothing repeats, 0.6-0.8 when they mention a long system prompt or shared context.
6. batchableShare is the share of requests that can wait up to 24 hours. Nightly jobs, backfills and evals are 0.9 or more. Interactive chat is 0.
7. quality: "frontier" when the user says accuracy or complex reasoning is the point, "cheapest" for tagging or classification where a wrong answer is cheap, otherwise "good-enough".
8. taskType is one of: chat, classification, summarisation, code, rag, agentic. quality is one of: frontier, good-enough, cheapest.
9. label is two to five words describing the workload, not the model.
10. List in "inferred" every field you had to estimate rather than read from the text. List in "assumptions" at most four short sentences explaining the biggest estimates.
11. Never add a workload the user did not describe. One description can produce several lines; that is expected.

Model catalogue (id | provider | name | tier):
- gpt-6.2-astra | OpenAI | GPT-6.2 Astra | flagship
- ...17 rows, generated from src/lib/catalog.ts
```

The catalogue block is generated from the same constant the cost engine prices
from, so the prompt can never drift from the catalogue.

## Response schema

Sent as `responseSchema` with `responseMimeType: application/json`, then checked
again in code by `parseIntake()` in `src/lib/intake-schema.ts` with Zod.

```json
{
  "lines": [
    {
      "label": "Support bot",
      "provider": "openai",
      "modelId": "gpt-6.2-astra",
      "requestsPerMonth": 40000,
      "avgInputTokens": 2500,
      "avgOutputTokens": 400,
      "taskType": "chat",
      "quality": "good-enough",
      "cacheableShare": 0.6,
      "batchableShare": 0,
      "inferred": ["avgInputTokens", "avgOutputTokens"]
    }
  ],
  "assumptions": ["Assumed 2,500 input tokens because the prompt is long."]
}
```

## Why it is written this way

- **Two layers of structure.** The provider is asked for JSON with a schema, and the
  app validates the result with Zod anyway. The schema improves the odds, the Zod
  check is what actually protects the maths.
- **Every field required.** A missing field is a rejected answer, not a default of
  zero. A zero we invented would show up as a fake saving.
- **The catalogue is in the prompt.** Without it, models answer with names that were
  current in training data and the cost engine has nothing to price.
- **`inferred` is part of the contract.** The UI badges anything in that list, so the
  user knows which numbers to check before trusting the report.
- **Assumptions are capped at four.** Long assumption lists read as hedging and get
  skipped. Four is enough to name the biggest guesses.
- **Temperature 0.1.** Token estimates should be boring and repeatable.
- **A fallback model, not a retry loop.** Gemini 4 Hydrogen answered with 503 during
  peak hours and took 12 seconds when it did answer, so the reader moved to
  `gemini-3-flash-preview` (about 4 seconds) with `gemini-flash-lite-latest` behind it
  (about 2 seconds). One fallback, no retries: a slow reader is worse than the manual
  form.
- **Max output 8192 tokens.** Six lines of JSON is about 900 tokens, but on a
  thinking model those tokens share the budget with the reasoning, and a 900 cap
  cut the answer off mid-object. 8192 is the ceiling the budget check assumes
  (8000) plus slack, and it still bounds the cost of a call.

## What did not work

- **Free-text answers with a "please reply in JSON" instruction.** The reply came back
  wrapped in prose or markdown fences often enough that parsing failed. Fixed with
  `responseMimeType: application/json` plus a `responseSchema`, and the parser still
  refuses anything that is not clean JSON (`bad-json` in `intake-provider.ts`).
- **Letting the model pick any model id.** It answered with model names from training
  data, which the cost engine cannot price. Fixed by putting the catalogue in the
  prompt and rejecting unknown ids in `parseIntake()` instead of quietly mapping them.
- **Trusting "about 40k chats a month" without a conversion rule.** Early drafts came
  back as 40,000 per day in one run and per month in another. Fixed by spelling out
  the conversions and giving one worked example per unit.
- **Asking for token estimates and a cost estimate.** The model started doing its own
  arithmetic and getting it wrong. The prompt now forbids cost reasoning entirely; the
  engine does all of it.
- **One line per description.** A description with a nightly job and a live bot came
  back as a single blended workload, which hid the batch saving. Fixed with rule 11.

## Failure behaviour

`POST /api/intake` returns a `code` (`not-configured`, `timeout`, `upstream`,
`bad-json`, `schema`, `too-long`, `rate-limited`) and a plain sentence. The UI shows
the sentence and leaves the manual form in place, so the audit still works with the
model switched off, slow, or wrong. That path is covered by
`tests/intake-provider.test.ts` and `tests/intake-route.test.ts`.
