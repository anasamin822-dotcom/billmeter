import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "../src/app/api/intake/route";

function request(body: unknown) {
  return new Request("http://localhost/api/intake", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": "203.0.113.9" },
    body: JSON.stringify(body),
  });
}

const goodLine = {
  label: "Support bot",
  provider: "openai",
  modelId: "gpt-6.2-sol",
  requestsPerMonth: 40_000,
  avgInputTokens: 2_500,
  avgOutputTokens: 400,
  taskType: "chat",
  quality: "good-enough",
  cacheableShare: 0.6,
  batchableShare: 0,
  inferred: ["avgInputTokens"],
};

describe("intake route", () => {
  beforeEach(() => {
    process.env.GEMINI_API_KEY = "test-key";
  });

  afterEach(() => {
    delete process.env.GEMINI_API_KEY;
    vi.unstubAllGlobals();
  });

  it("turns a model reply into workload lines", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              candidates: [{ content: { parts: [{ text: JSON.stringify({ lines: [goodLine], assumptions: [] }) }] } }],
            }),
            { status: 200 },
          ),
      ),
    );

    const response = await POST(request({ description: "support bot, 40k chats a month, long system prompt" }));
    const payload = (await response.json()) as { ok: boolean; lines?: { modelId: string }[] };
    expect(payload.ok).toBe(true);
    expect(payload.lines?.[0].modelId).toBe("gpt-6.2-sol");
  });

  it("rejects a model reply that fails the schema", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              candidates: [
                {
                  content: {
                    parts: [{ text: JSON.stringify({ lines: [{ ...goodLine, modelId: "gpt-9-imaginary" }] }) }],
                  },
                },
              ],
            }),
            { status: 200 },
          ),
      ),
    );

    const response = await POST(request({ description: "support bot, 40k chats a month, long system prompt" }));
    const payload = (await response.json()) as { ok: boolean; code: string };
    expect(payload.ok).toBe(false);
    expect(payload.code).toBe("schema");
  });

  it("refuses an oversized description before spending a token", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const response = await POST(request({ description: "x".repeat(5000) }));
    expect(response.status).toBe(413);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
