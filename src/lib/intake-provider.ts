import { RESPONSE_SCHEMA, SYSTEM_PROMPT } from "./intake-prompt";

/**
 * Free-tier reality: the big model gets busy and answers with 503, and one
 * slow call should not cost the user the feature. So: a fast model first,
 * a smaller one as the fallback, both on the free tier.
 */
const MODELS = ["gemini-3-flash-preview", "gemini-flash-lite-latest"];
const TIMEOUT_MS = 16_000;

/**
 * Models sometimes wrap JSON in fences or add a sentence before it even with
 * responseMimeType set. Keep the first object in the reply and drop the rest.
 */
export function cleanJson(text: string): string {
  const trimmed = text.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  return start === -1 || end <= start ? trimmed : trimmed.slice(start, end + 1);
}

export function isIntakeConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

export type ProviderResult =
  | { ok: true; raw: unknown; latencyMs: number; inputTokens: number; outputTokens: number }
  | { ok: false; code: "not-configured" | "timeout" | "upstream" | "bad-json"; message: string };

/**
 * One call, one retry-free shot. The tool is a calculator first: if the model
 * is slow or broken we hand the user the manual form instead of a spinner.
 */
export async function callIntakeModel(description: string): Promise<ProviderResult> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    return {
      ok: false,
      code: "not-configured",
      message: "The plain-English reader is not switched on yet. Fill the fields in by hand and everything still works.",
    };
  }

  const started = Date.now();
  for (const model of MODELS) {
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": key,
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ role: "user", parts: [{ text: description }] }],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 8192,
          responseMimeType: "application/json",
          responseSchema: RESPONSE_SCHEMA,
        },
      }),
    });

    if (!response.ok) {
      const retryable = response.status === 429 || response.status >= 500;
      if (retryable && model !== MODELS[MODELS.length - 1]) continue;
      return {
        ok: false,
        code: "upstream",
        message: `The reader is having a bad minute (HTTP ${response.status}). Fill the fields in by hand and try again later.`,
      };
    }

    const payload = (await response.json()) as {
      candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
      usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
    };
    const inputTokens = payload.usageMetadata?.promptTokenCount ?? 0;
    const outputTokens = payload.usageMetadata?.candidatesTokenCount ?? 0;
    const parts = payload.candidates?.[0]?.content?.parts ?? [];
    const text = parts
      .filter((part) => !part.thought)
      .map((part) => part.text ?? "")
      .join("");

    try {
      return { ok: true, raw: JSON.parse(cleanJson(text)), latencyMs: Date.now() - started, inputTokens, outputTokens };
    } catch {
      return {
        ok: false,
        code: "bad-json",
        message: "The reader answered in a shape we could not read, so we did not use it. The manual form is below.",
      };
    }
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    if (timedOut && model !== MODELS[MODELS.length - 1]) continue;
    return {
      ok: false,
      code: timedOut ? "timeout" : "upstream",
      message: timedOut
        ? "The reader took too long, so we stopped waiting. Fill the fields in by hand and everything still works."
        : "We could not reach the reader. The manual form still works.",
    };
  }
  }
  return {
    ok: false,
    code: "upstream",
    message: "We could not reach the reader. The manual form still works.",
  };
}
