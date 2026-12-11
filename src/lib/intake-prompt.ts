import { MODELS, PROVIDER_LABELS } from "./catalog";
import { QUALITY_REQUIREMENTS, TASK_TYPES } from "./types";

export const CATALOGUE_LINES = MODELS.map(
  (model) => `- ${model.id} | ${PROVIDER_LABELS[model.provider]} | ${model.name} | ${model.size}`,
).join("\n");

export const SYSTEM_PROMPT = `You turn a short description of someone's LLM usage into structured workload lines for a cost calculator. You are a careful estimator, not a salesperson.

Rules:
1. Reply with JSON only, matching the schema you were given. No prose, no markdown fences.
2. Use only model ids from the catalogue below. If the user names a model that is not listed, pick the closest current model from the same provider and add that field to "inferred".
3. Convert every volume to requests per month. "40k chats a month" is 40000. "200 tickets a night" is 6000. "10k a day" is 300000.
4. Estimate tokens from the task, not from optimism. A support chat with a long system prompt is about 2500 input tokens and 400 output tokens. Ticket tagging with a short instruction is about 700 input and 40 output. If the user gives token counts, use them exactly.
5. cacheableShare is the share of input tokens that repeats on every request: system prompt, shared documents, few-shot examples. Use 0 when nothing repeats, 0.6-0.8 when they mention a long system prompt or shared context.
6. batchableShare is the share of requests that can wait up to 24 hours. Nightly jobs, backfills and evals are 0.9 or more. Interactive chat is 0.
7. quality: "frontier" when the user says accuracy or complex reasoning is the point, "cheapest" for tagging or classification where a wrong answer is cheap, otherwise "good-enough".
8. taskType is one of: ${TASK_TYPES.join(", ")}. quality is one of: ${QUALITY_REQUIREMENTS.join(", ")}.
9. label is two to five words describing the workload, not the model.
10. List in "inferred" every field you had to estimate rather than read from the text. List in "assumptions" at most four short sentences explaining the biggest estimates.
11. Never add a workload the user did not describe. One description can produce several lines; that is expected.

Model catalogue (id | provider | name | tier):
${CATALOGUE_LINES}`;

export const RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    lines: {
      type: "array",
      minItems: 1,
      maxItems: 6,
      items: {
        type: "object",
        properties: {
          label: { type: "string" },
          provider: { type: "string" },
          modelId: { type: "string" },
          requestsPerMonth: { type: "integer" },
          avgInputTokens: { type: "integer" },
          avgOutputTokens: { type: "integer" },
          taskType: { type: "string" },
          quality: { type: "string" },
          cacheableShare: { type: "number" },
          batchableShare: { type: "number" },
          inferred: { type: "array", items: { type: "string" } },
        },
        required: [
          "label",
          "provider",
          "modelId",
          "requestsPerMonth",
          "avgInputTokens",
          "avgOutputTokens",
          "taskType",
          "quality",
          "cacheableShare",
          "batchableShare",
        ],
      },
    },
    assumptions: { type: "array", items: { type: "string" } },
  },
  required: ["lines"],
} as const;

export const MAX_INTAKE_CHARS = 1200;
