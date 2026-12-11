import type { WorkloadLine } from "./types";

/**
 * What a line needs before the engine can price it. Native form validation was
 * silently blocking the whole form on a step mismatch (a token count that is
 * not a multiple of 100 is not "invalid" in any way a person can see), so the
 * numbers are checked here and the reason is shown next to the button.
 */
export function workloadProblems(lines: WorkloadLine[]): string[] {
  const problems: string[] = [];

  lines.forEach((line, index) => {
    const where = line.label.trim() || `Workload ${index + 1}`;
    if (!Number.isFinite(line.requestsPerMonth) || line.requestsPerMonth < 1) {
      problems.push(`${where}: requests per month has to be at least 1.`);
    }
    if (!Number.isFinite(line.avgInputTokens) || line.avgInputTokens < 1) {
      problems.push(`${where}: average input tokens has to be at least 1.`);
    }
    if (!Number.isFinite(line.avgOutputTokens) || line.avgOutputTokens < 1) {
      problems.push(`${where}: average output tokens has to be at least 1.`);
    }
  });

  return problems;
}
