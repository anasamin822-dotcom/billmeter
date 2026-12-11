import { describe, expect, it, beforeEach } from "vitest";
import { CAP_HEADROOM_USD, DAILY_CAP_USD, canSpend, charge, dayKey, estimateUsd, resetBudgetForTests, spentToday } from "../src/lib/budget";

const noon = new Date("2026-12-11T12:00:00Z");

describe("daily model budget", () => {
  beforeEach(() => resetBudgetForTests());

  it("prices tokens at the intake ceiling rate", () => {
    expect(estimateUsd(1_000_000, 0)).toBeCloseTo(1.5, 6);
    expect(estimateUsd(0, 1_000_000)).toBeCloseTo(7.5, 6);
  });

  it("allows a read when there is room", async () => {
    await charge(1, noon);
    expect(await canSpend(0.01, noon)).toBe(true);
  });

  it("refuses once the cap minus headroom is spent", async () => {
    await charge(DAILY_CAP_USD - CAP_HEADROOM_USD - 0.01, noon);
    expect(await canSpend(0.02, noon)).toBe(false);
  });

  it("counts each day separately", async () => {
    await charge(3, noon);
    const nextDay = new Date("2026-12-12T12:00:00Z");
    expect(await spentToday(nextDay)).toBe(0);
    expect(dayKey(nextDay)).toBe("2026-12-12");
  });
});
