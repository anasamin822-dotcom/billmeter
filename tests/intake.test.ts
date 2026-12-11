import { describe, expect, it } from "vitest";
import { parseIntake } from "../src/lib/intake-schema";

const validLine = {
  label: "Support bot",
  provider: "openai",
  modelId: "gpt-6.2-sol",
  requestsPerMonth: 40_000,
  avgInputTokens: 2_000,
  avgOutputTokens: 350,
  taskType: "chat",
  quality: "good-enough",
  cacheableShare: 0.6,
  batchableShare: 0.2,
  inferred: ["requestsPerMonth", "avgInputTokens"],
};

describe("intake validation", () => {
  it("accepts a well-formed payload and keeps the inferred field list", () => {
    const result = parseIntake({ lines: [validLine], assumptions: ["Assumed 2k token prompts"] });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.lines).toHaveLength(1);
    expect(result.lines[0].inferred).toEqual(["requestsPerMonth", "avgInputTokens"]);
    expect(result.assumptions[0]).toContain("2k token");
  });

  it("rejects a model that is not in the catalogue", () => {
    const result = parseIntake({ lines: [{ ...validLine, modelId: "gpt-9-imaginary" }] });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors[0]).toContain("not in the catalogue");
  });

  it("rejects a provider that does not own the model", () => {
    const result = parseIntake({ lines: [{ ...validLine, provider: "anthropic" }] });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors[0]).toContain("does not match");
  });

  it("rejects shares outside 0-1 and missing fields", () => {
    const result = parseIntake({ lines: [{ ...validLine, cacheableShare: 1.4 }] });
    expect(result.ok).toBe(false);

    const missing = parseIntake({ lines: [{ label: "x" }] });
    expect(missing.ok).toBe(false);
    if (missing.ok) return;
    expect(missing.errors.length).toBeGreaterThan(2);
  });

  it("rejects an empty workload", () => {
    const result = parseIntake({ lines: [] });
    expect(result.ok).toBe(false);
  });
});

describe("case from the model", () => {
  it("accepts provider and model names the way a model writes them", () => {
    const parsed = parseIntake({
      lines: [
        {
          label: "Support bot",
          provider: "OpenAI",
          modelId: "GPT-6.2-Sol",
          requestsPerMonth: 40000,
          avgInputTokens: 2000,
          avgOutputTokens: 400,
          taskType: "Chat",
          quality: "Balanced",
          cacheableShare: 0.8,
          batchableShare: 0,
          inferred: [],
        },
      ],
      assumptions: [],
    });
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.lines[0].provider).toBe("openai");
      expect(parsed.lines[0].modelId).toBe("gpt-6.2-sol");
      expect(parsed.lines[0].quality).toBe("good-enough");
    }
  });
});
