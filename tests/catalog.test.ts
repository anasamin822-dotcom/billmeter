import { describe, expect, it } from "vitest";
import { MODELS, PRICES_CHECKED_ON, getModel, modelsForProvider } from "../src/lib/catalog";
import { PROVIDERS, TASK_TYPES, type ModelSize } from "../src/lib/types";

/**
 * The catalogue is the one file every number in the product comes from. These
 * tests are the guard rails on it: a row that loses its source URL, a cache price
 * that is higher than the full price, a provider that quietly drops its flagship.
 */
describe("price catalogue", () => {
  it("covers all six providers, including one open-weight host", () => {
    expect(PROVIDERS.length).toBe(6);
    for (const provider of PROVIDERS) {
      expect(modelsForProvider(provider).length, `${provider} has no models`).toBeGreaterThanOrEqual(2);
    }
    expect(modelsForProvider("groq").length).toBeGreaterThanOrEqual(3);
  });

  it("gives every model an official https source", () => {
    for (const model of MODELS) {
      expect(model.source, `${model.id} has no source`).toMatch(/^https:\/\//);
    }
  });

  it("keeps every price positive and every cache read cheaper than the full price", () => {
    for (const model of MODELS) {
      expect(model.input, `${model.id} input`).toBeGreaterThan(0);
      expect(model.output, `${model.id} output`).toBeGreaterThan(0);
      if (model.cacheRead !== null) {
        expect(model.cacheRead, `${model.id} cache read`).toBeGreaterThanOrEqual(0);
        expect(model.cacheRead, `${model.id} cache read vs input`).toBeLessThan(model.input);
      }
      if (model.cacheWrite !== null) {
        expect(model.cacheWrite, `${model.id} cache write`).toBeGreaterThan(0);
      }
    }
  });

  it("keeps batch discounts a real fraction", () => {
    for (const model of MODELS) {
      expect(model.batchDiscount).toBeGreaterThanOrEqual(0);
      expect(model.batchDiscount).toBeLessThan(1);
    }
  });

  it("gives every model a quality band for every task type", () => {
    for (const model of MODELS) {
      for (const task of TASK_TYPES) {
        expect(["A", "B", "C"]).toContain(model.bands[task]);
      }
    }
  });

  it("has a flagship and a mid tier for every provider", () => {
    for (const provider of PROVIDERS) {
      const sizes = modelsForProvider(provider).map((model) => model.size);
      expect(sizes, `${provider} flagship`).toContain<ModelSize>("flagship");
      expect(sizes, `${provider} mid tier`).toContain<ModelSize>("mid");
    }
    // DeepSeek publishes two tiers, so it has no small row. Everyone else has one.
    for (const provider of PROVIDERS.filter((p) => p !== "deepseek")) {
      expect(modelsForProvider(provider).map((model) => model.size), `${provider} small`).toContain<ModelSize>("small");
    }
  });

  it("uses unique ids and a checked date in ISO form", () => {
    const ids = MODELS.map((model) => model.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(PRICES_CHECKED_ON).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    for (const id of ids) {
      expect(getModel(id).id).toBe(id);
    }
  });
});
