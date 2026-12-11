import { describe, expect, it } from "vitest";
import {
  batchPricePerRequest,
  cachedPricePerRequest,
  evaluateLine,
  evaluateWorkload,
  listPricePerRequest,
  METERLINE_DISCOUNT,
} from "../src/lib/cost-engine";
import { getModel } from "../src/lib/catalog";
import { emptyLine } from "../src/lib/intake-schema";
import type { WorkloadLine } from "../src/lib/types";

function line(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: "line-1",
    label: "Support bot",
    provider: "openai",
    modelId: "gpt-6.2-astra",
    requestsPerMonth: 100_000,
    avgInputTokens: 1_000,
    avgOutputTokens: 500,
    taskType: "chat",
    quality: "good-enough",
    cacheableShare: 0,
    batchableShare: 0,
    ...overrides,
  };
}

describe("list prices", () => {
  it("prices a request from the published per-token rates", () => {
    const model = getModel("gpt-6.2-astra");
    // 1,000 input at $8/1M plus 500 output at $40/1M = $0.028 per request
    expect(listPricePerRequest(model, line())).toBeCloseTo(0.028, 10);
    expect(evaluateLine(line()).currentMonthlyCost).toBeCloseTo(2_800, 6);
  });

  it("bills cache reads and amortises the cache write", () => {
    const model = getModel("claude-fable-5.2");
    const cached = cachedPricePerRequest(model, line({ cacheableShare: 0.8, avgInputTokens: 10_000 }));
    const uncached = listPricePerRequest(model, line({ cacheableShare: 0.8, avgInputTokens: 10_000 }));
    expect(cached).toBeLessThan(uncached);
    // 8k cached tokens: 8k * $0.20/1M read + one $10/1M write per ten requests
    const expected =
      (2_000 * 8) / 1_000_000 +
      (8_000 * 0.2) / 1_000_000 +
      ((8_000 * 10) / 1_000_000) / 10 +
      (500 * 40) / 1_000_000;
    expect(cached).toBeCloseTo(expected, 10);
  });

  it("halves the batchable share when the provider offers batch pricing", () => {
    const model = getModel("gpt-6.2-sol");
    const half = batchPricePerRequest(model, line({ batchableShare: 0.5 }));
    const none = cachedPricePerRequest(model, line({ batchableShare: 0.5 }));
    expect(half).toBeCloseTo(none * 0.75, 10);
  });
});

describe("levers do not double count", () => {
  const cases: WorkloadLine[] = [
    line(),
    line({ modelId: "claude-fable-5.2", provider: "anthropic", cacheableShare: 0.7, batchableShare: 0.4 }),
    line({ modelId: "gpt-6.2-astra", taskType: "classification", cacheableShare: 0.5, batchableShare: 0.9 }),
    line({ modelId: "deepseek-v4-pro", provider: "deepseek", taskType: "code", cacheableShare: 0.3 }),
    line({ modelId: "llama-3.3-70b", provider: "groq", cacheableShare: 0.6, batchableShare: 0.2 }),
  ];

  it.each(cases)("lever savings add up to the headline saving ($modelId)", (workload) => {
    const result = evaluateLine(workload);
    const leverSum = result.levers.reduce((acc, l) => acc + l.monthlySavings, 0);
    expect(leverSum).toBeCloseTo(result.monthlySavings, 6);
    expect(result.monthlySavings).toBeCloseTo(
      result.currentMonthlyCost - result.optimizedMonthlyCost,
      6,
    );
  });

  it("counts caching on the recommended model, not the model being replaced", () => {
    // This workload lands on a Llama model on Groq, where prompt caching is not
    // offered. Caching must report zero instead of a saving priced on the model
    // we just left.
    const result = evaluateLine(
      line({
        provider: "groq",
        modelId: "llama-3.3-70b",
        taskType: "classification",
        quality: "cheapest",
        cacheableShare: 0.9,
        requestsPerMonth: 50_000,
      }),
    );
    expect(result.recommendedModel.cacheRead).toBeNull();
    const caching = result.levers.find((l) => l.lever === "caching");
    expect(caching?.monthlySavings).toBe(0);
  });

  it("never recommends below the frontier band when the user asks for frontier", () => {
    const result = evaluateLine(line({ quality: "frontier" }));
    expect(result.recommendedModel.bands.chat).toBe("A");
    // Already on the cheapest frontier model, so nothing to gain by switching.
    const onCheapestFrontier = evaluateLine(
      line({ provider: "google", modelId: "gemini-4-carbon", quality: "frontier" }),
    );
    expect(onCheapestFrontier.recommendedModel.id).toBe("gemini-4-carbon");
    expect(
      onCheapestFrontier.levers.find((l) => l.lever === "downgrade")?.monthlySavings,
    ).toBe(0);
  });
});

describe("recommendations", () => {
  it("sends classification traffic to a cheaper model that clears the floor", () => {
    const result = evaluateLine(line({ taskType: "classification", quality: "cheapest" }));
    expect(result.recommendedModel.id).not.toBe("gpt-6.2-astra");
    expect(result.monthlySavings).toBeGreaterThan(0);
    expect(result.options).toHaveLength(3);
    expect(result.options[0].monthlyCost).toBeLessThanOrEqual(result.options[1].monthlyCost);
  });

  it("reports no savings for a workload that is already lean", () => {
    const result = evaluateLine(
      line({
        provider: "groq",
        modelId: "llama-3.1-8b",
        taskType: "classification",
        quality: "cheapest",
        requestsPerMonth: 5_000,
        avgInputTokens: 200,
        avgOutputTokens: 40,
      }),
    );
    expect(result.monthlySavings).toBeLessThan(0.01);
    expect(result.notes.join(" ")).toContain("already efficient");
  });

  it("skips the batch lever when nothing can wait", () => {
    const result = evaluateLine(line({ batchableShare: 0 }));
    expect(result.levers.find((l) => l.lever === "batch")?.monthlySavings).toBe(0);
  });

  it("prices Meterline committed capacity at 20% off the optimised spend", () => {
    const result = evaluateLine(line({ cacheableShare: 0.4, batchableShare: 0.5 }));
    expect(result.committedCapacity.rate).toBe(METERLINE_DISCOUNT);
    expect(result.committedCapacity.monthlySavings).toBeCloseTo(
      result.optimizedMonthlyCost * 0.2,
      6,
    );
  });
});

describe("workload totals", () => {
  it("adds lines up and keeps the lever totals consistent", () => {
    const report = evaluateWorkload([
      line({ id: "a", cacheableShare: 0.5, batchableShare: 0.3 }),
      line({
        id: "b",
        provider: "anthropic",
        modelId: "claude-sonnet-5.5",
        taskType: "summarisation",
        quality: "good-enough",
        requestsPerMonth: 20_000,
        cacheableShare: 0.2,
        batchableShare: 0.8,
      }),
    ]);
    const expectedCurrent = report.lines.reduce((acc, r) => acc + r.currentMonthlyCost, 0);
    expect(report.totals.currentMonthlyCost).toBeCloseTo(expectedCurrent, 6);
    const leverSum = report.totals.levers.reduce((acc, l) => acc + l.monthlySavings, 0);
    expect(leverSum).toBeCloseTo(report.totals.monthlySavings, 6);
    expect(report.totals.annualSavings).toBeCloseTo(report.totals.monthlySavings * 12, 6);
  });
});

describe("routing explanation", () => {
  it("never names the same model as both the destination and the fallback", () => {
    const report = evaluateWorkload([
      {
        ...emptyLine("line-1"),
        label: "Support bot",
        provider: "openai",
        modelId: "gpt-6.2-astra",
        requestsPerMonth: 40_000,
        avgInputTokens: 2_600,
        avgOutputTokens: 380,
        taskType: "chat",
        quality: "good-enough",
        cacheableShare: 0.65,
        batchableShare: 0,
      },
    ]);
    const routing = report.lines[0].levers.find((lever) => lever.lever === "routing");
    expect(routing).toBeDefined();
    const text = routing!.explanation;
    const destination = text.match(/requests go to ([^,]+), the rest stay on ([^.]+)\./);
    if (destination) expect(destination[1]).not.toEqual(destination[2]);
    if (routing!.monthlySavings === 0) expect(text).toContain("no request moves");
  });
});
