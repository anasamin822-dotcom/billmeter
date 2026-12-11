import { RESPONSE_SCHEMA, SYSTEM_PROMPT } from "./intake-prompt";

const MODEL = "gemini-4-hydrogen";
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
const TIMEOUT_MS = 22_000;

export function isIntakeConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

export type ProviderResult =
  | { ok: true; raw: unknown; latencyMs: number }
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
  try {
    const response = await fetch(ENDPOINT, {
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
          maxOutputTokens: 900,
          responseMimeType: "application/json",
          responseSchema: RESPONSE_SCHEMA,
        },
      }),
    });

    if (!response.ok) {
      return {
        ok: false,
        code: "upstream",
        message: `The reader is having a bad minute (HTTP ${response.status}). Fill the fields in by hand and try again later.`,
      };
    }

    const payload = (await response.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = payload.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("") ?? "";

    try {
      return { ok: true, raw: JSON.parse(text), latencyMs: Date.now() - started };
    } catch {
      return {
        ok: false,
        code: "bad-json",
        message: "The reader answered in a shape we could not read, so we did not use it. The manual form is below.",
      };
    }
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    return {
      ok: false,
      code: timedOut ? "timeout" : "upstream",
      message: timedOut
        ? "The reader took too long, so we stopped waiting. Fill the fields in by hand and everything still works."
        : "We could not reach the reader. The manual form still works.",
    };
  }
}
