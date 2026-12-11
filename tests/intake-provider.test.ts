import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { callIntakeModel, isIntakeConfigured } from "../src/lib/intake-provider";

const validPayload = {
  lines: [
    {
      label: "Support bot",
      provider: "openai",
      modelId: "gpt-6.2-astra",
      requestsPerMonth: 40_000,
      avgInputTokens: 2_500,
      avgOutputTokens: 400,
      taskType: "chat",
      quality: "good-enough",
      cacheableShare: 0.6,
      batchableShare: 0,
      inferred: ["avgInputTokens"],
    },
  ],
  assumptions: ["Assumed 2,500 input tokens for a long system prompt."],
};

function geminiReply(text: string) {
  return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

describe("intake provider", () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
  });

  afterEach(() => {
    delete process.env.GEMINI_API_KEY;
    vi.unstubAllGlobals();
  });

  it("reports itself unconfigured when the key is missing", async () => {
    delete process.env.GEMINI_API_KEY;
    expect(isIntakeConfigured()).toBe(false);
    const result = await callIntakeModel("a support bot with 40k chats a month");
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe("not-configured");
  });

  it("returns parsed JSON from the provider", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => geminiReply(JSON.stringify(validPayload))),
    );
    const result = await callIntakeModel("a support bot with 40k chats a month");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.raw).toEqual(validPayload);
  });

  it("reports bad JSON instead of passing garbage on", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => geminiReply("Sure! Here is your JSON: { lines: [...] }")),
    );
    const result = await callIntakeModel("a support bot with 40k chats a month");
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe("bad-json");
  });

  it("reports upstream failures without throwing", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("quota", { status: 429 })),
    );
    const result = await callIntakeModel("a support bot with 40k chats a month");
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe("upstream");
  });
});
