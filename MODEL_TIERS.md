# Model tiers

The engine does not rank models on a single "quality score". It answers one
question per line: which is the cheapest model that still clears the quality bar
this workload needs, for this kind of task? That needs two things: a task type,
and a band per model per task type.

## The three bands

| Band | What it means in this engine |
| --- | --- |
| **A** | Frontier. The model is a provider's flagship and is the safe choice for work where a wrong answer is expensive: code that ships, multi-step agent loops, customer-facing prose with no review step. |
| **B** | Production. Clears the bar for defined work: chat with a good system prompt, summarisation, extraction, RAG over your own documents. Needs a spot check, not a rewrite. |
| **C** | Light duty. Fine when the task is narrow and the output is checked by a program or a human anyway: classification into fixed labels, tagging, routing, short reformatting. Not for open-ended generation. |

The user's quality requirement maps to a floor: **frontier** requires band A,
**good-enough** requires B, **cheapest** accepts C. The downgrade lever only
proposes a model that is at or above the floor for that line's task type, and the
routing lever only sends the easy share of traffic to a model that still clears
it. `tests/cost-engine.test.ts` covers the floor directly ("never recommends below
the frontier band when the user asks for frontier").

## Bands per task type

### Chat assistant

| Model | Band | Basis |
| --- | --- | --- |
| GPT-6.2 Astra | A | OpenAI flagship; top of the Artificial Analysis Intelligence Index on the check date |
| Claude Fable 5.2 | A | Anthropic flagship; top of the same index |
| Gemini 4 Carbon | A | Google flagship |
| GPT-6.2 Sol | B | OpenAI mid tier, model card positions it for production chat |
| Claude Sonnet 5.5 | B | Anthropic mid tier, the documented production default |
| Gemini 4 Hydrogen | B | Google mid tier |
| Mistral Large 4 | B | Mistral's largest model; strong on European languages, behind the flagships on open-ended reasoning |
| Llama 3.3 70B (Groq) | B | Open-weight 70B, well established for chat with a good prompt |
| Llama 4 Scout (Groq) | B | Open-weight MoE, competitive on chat, weaker on multi-step work |
| Claude Haiku 5.5 | C | Small tier: fine for short replies, drops detail on long answers |
| Gemini 3.5 Flash-Lite | C | Small tier |
| GPT-6 Luna | C | Small tier |
| Mistral Small 4 | C | Small tier |
| Ministral 3 (8B) | C | 8B model |
| Llama 3.1 8B (Groq) | C | 8B model |
| DeepSeek Flash | C | Fast tier, thin on long-form coherence |

### Classification and extraction

| Model | Band | Basis |
| --- | --- | --- |
| GPT-6.2 Astra, Claude Fable 5.2, Gemini 4 Carbon | A | Flagships; overkill for fixed-label work, kept at A so a frontier requirement is never quietly downgraded |
| GPT-6.2 Sol, Claude Sonnet 5.5, Gemini 4 Hydrogen, Mistral Large 4, Llama 3.3 70B, Llama 4 Scout, DeepSeek Flash | B | Mid tiers clear a well-specified extraction task; this is where most classification traffic should sit |
| Claude Haiku 5.5, Gemini 3.5 Flash-Lite, GPT-6 Luna, Mistral Small 4 | B | Small models hold up when the label set is closed and the schema is strict, which is the case here |
| Ministral 3 (8B), Llama 3.1 8B | C | 8B models are inconsistent on extraction with more than a handful of labels |
| DeepSeek V4 Pro | B | Reasoning model, capable but priced above the small tiers for a task that does not need it |

The small models sitting at B for classification is the most consequential call in
this table. It is what makes the classification example in the app show a real
saving instead of a lecture about how you already run the cheapest thing.

### Summarisation

| Model | Band | Basis |
| --- | --- | --- |
| Flagships (Astra, Fable 5.2, Carbon) | A | Kept at A for frontier requests |
| Sol, Sonnet 5.5, Hydrogen, Mistral Large 4, Llama 3.3 70B, Llama 4 Scout | B | Mid tiers summarise long input reliably |
| Haiku 5.5, Flash-Lite, Luna, Mistral Small 4, DeepSeek Flash | B | Small tiers are adequate when the summary is short and the source is provided |
| Ministral 3, Llama 3.1 8B | C | Judgment: 8B models lose facts as the source gets long; not measured here |
| DeepSeek V4 Pro | B | Capable, but priced for reasoning work |

### Code generation

| Model | Band | Basis |
| --- | --- | --- |
| GPT-6.2 Astra | A | OpenAI flagship, the family that leads SWE-bench Verified submissions |
| Claude Fable 5.2 | A | Anthropic flagship, same reason |
| Gemini 4 Carbon | A | Google flagship |
| DeepSeek V4 Pro | A | Reasoning-first model, strongest price/quality on code of anything in the mid price band |
| GPT-6.2 Sol, Claude Sonnet 5.5, Gemini 4 Hydrogen, Mistral Large 4 | B | Mid tiers write code that compiles and needs review, not rewriting |
| Llama 3.3 70B, DeepSeek Flash | B | Usable for small, well-specified functions |
| Llama 4 Scout | C | Chat-tuned; code quality falls off on anything longer than a function |
| Haiku 5.5, Flash-Lite, Luna, Mistral Small 4, Ministral 3, Llama 3.1 8B | C | Small tiers, not for code that ships |

### RAG / Q&A over your own documents

| Model | Band | Basis |
| --- | --- | --- |
| Astra, Fable 5.2, Carbon | A | Flagships, for answers where a wrong citation matters |
| Sol, Sonnet 5.5, Hydrogen, Mistral Large 4, Llama 3.3 70B, Llama 4 Scout | B | Follow the retrieved context and cite it |
| Haiku 5.5 | B | Judgment: the small tier that stays closest to the retrieved text |
| DeepSeek V4 Pro | B | Capable, priced above what grounded Q&A needs |
| Flash-Lite, Luna, Mistral Small 4, Ministral 3, Llama 3.1 8B, DeepSeek Flash | C | Skip retrieved passages and answer from memory more often than the B band |

### Agentic / multi-step

| Model | Band | Basis |
| --- | --- | --- |
| Astra, Fable 5.2, Carbon | A | The only place a tool-calling loop should start |
| Sol, Sonnet 5.5, Hydrogen, Mistral Large 4, Llama 3.3 70B, DeepSeek V4 Pro | B | Reliable for two or three steps with a strict tool schema |
| Everything else | C | Loses the thread or repeats a tool call |

## Where I had to use judgment

Being specific about this matters more than the table itself.

1. **Bands are relative to this 17-row table, not absolute scores.** A model at C
   here is not a bad model; it is a model that would cost you more in review time
   than it saves on tokens for that task. I did not convert benchmark scores into
   bands arithmetically, because the scores do not map cleanly onto "is this
   output good enough for this job".
2. **New models are placed by their provider's own tier claim first.** Where a
   model appears on the Artificial Analysis Intelligence Index or the LMArena
   leaderboard, the ordering was consistent with the placement. Where it does not
   appear yet, the provider's model card is the only public source, and I treated
   it as the tier claim it is rather than independent evidence.
3. **The small-tier-at-B call for classification, summarisation and grounded Q&A.**
   The public leaderboards say small models are clearly behind on hard reasoning.
   They say much less about a closed-label extraction task, where a strict schema
   and a program checking the output do most of the quality work. I placed them at
   B there and at C everywhere else.
4. **DeepSeek V4 Pro at A for code but B for agentic.** Its strength is reasoning
   over a single large problem; long tool-calling loops are a different skill and
   I did not have evidence for it, so it stays at B.
5. **Groq's Llama models are placed as open-weight models, not as Groq products.**
   The host is fast; the weights are what set the band. Speed is not quality, and
   the engine treats tokens-per-second as a separate thing a user might care about
   (it shows the host in the comparison, it does not score it).
6. **No band was set to make a saving appear.** Where the honest answer is that a
   workload is already lean, the engine says "no savings" rather than proposing a
   downgrade that would put a B task on a C model. That path has its own test.

## Sources

- Provider model cards, checked 2026-12-11: [OpenAI models](https://platform.openai.com/docs/models), [Anthropic models overview](https://docs.anthropic.com/en/docs/about-claude/models/overview), [Gemini models](https://ai.google.dev/gemini-api/docs/models), [Mistral models](https://docs.mistral.ai/getting-started/models/models_overview/), [Groq supported models](https://console.groq.com/docs/models), [DeepSeek models and pricing](https://api-docs.deepseek.com/quick_start/pricing)
- Cross-model comparison: [Artificial Analysis Intelligence Index](https://artificialanalysis.ai/models) and the [LMArena leaderboard](https://lmarena.ai/leaderboard), checked 2026-12-11
- Code: [SWE-bench leaderboards](https://www.swebench.com/), checked 2026-12-11
- Prices for each row: [PRICING_SOURCES.md](PRICING_SOURCES.md)

The bands live in `src/lib/catalog.ts` as the `bands` field on each model, and the
engine reads them from there. This file is the written-down version of that
field: if a band changes in code, it changes here in the same commit, because a
routing policy nobody can read is a routing policy nobody can check.
