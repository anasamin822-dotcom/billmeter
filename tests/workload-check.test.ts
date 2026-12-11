import { describe, expect, it } from "vitest";
import { emptyLine } from "@/lib/intake-schema";
import { workloadProblems } from "@/lib/workload-check";

function line(overrides: Partial<ReturnType<typeof emptyLine>> = {}) {
  return { ...emptyLine("line-1"), label: "Support bot", ...overrides };
}

describe("workloadProblems", () => {
  it("passes a line with ordinary numbers, including token counts that are not round", () => {
    expect(workloadProblems([line({ requestsPerMonth: 40_000, avgInputTokens: 2_600, avgOutputTokens: 380 })])).toEqual(
      [],
    );
  });

  it("asks for a request count when a line has none", () => {
    const problems = workloadProblems([line({ requestsPerMonth: 0 })]);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain("Support bot");
    expect(problems[0]).toContain("requests per month");
  });

  it("names the line that is wrong, not just the field", () => {
    const problems = workloadProblems([
      line({ requestsPerMonth: 1_000, avgInputTokens: 500 }),
      line({ label: "Ticket tagging", avgOutputTokens: 0 }),
    ]);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain("Ticket tagging");
    expect(problems[0]).toContain("output tokens");
  });

  it("reports every broken field on one line", () => {
    const problems = workloadProblems([line({ requestsPerMonth: 0, avgInputTokens: 0, avgOutputTokens: 0 })]);
    expect(problems).toHaveLength(3);
  });

  it("falls back to a numbered name when the label is blank", () => {
    const problems = workloadProblems([line({ label: "  ", requestsPerMonth: 0 })]);
    expect(problems[0]).toContain("Workload 1");
  });
});
