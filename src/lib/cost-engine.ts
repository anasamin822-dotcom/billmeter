import { MODELS, getModel } from "./catalog";
import type {
  CommittedCapacity,
  LeverBreakdown,
  LineResult,
  ModelOption,
  ModelSpec,
  QualityBand,
  QualityRequirement,
  ReportResult,
  ReportTotals,
  TaskType,
  WorkloadLine,
} from "./types";

/** A is the top band, C the cheapest that still does the job. */
export const BAND_RANK: Record<QualityBand, number> = { A: 1, B: 2, C: 3 };

export const REQUIREMENT_RANK: Record<QualityRequirement, number> = {
  frontier: 1,
  "good-enough": 2,
  cheapest: 3,
};

/**
 * The weakest band we will ever recommend for a task, whatever the user asks for.
 * Sending agentic or code work to a light-duty model is not a saving, it is a rewrite.
 */
export const TASK_FLOOR: Record<TaskType, number> = {
  chat: 2,
  classification: 3,
  summarisation: 3,
  code: 2,
  rag: 2,
  agentic: 2,
};

/** Share of traffic we assume is easy enough to route to a smaller model. */
export const ROUTABLE_SHARE: Record<TaskType, number> = {
  chat: 0.35,
  classification: 0.5,
  summarisation: 0.3,
  code: 0.1,
  rag: 0.2,
  agentic: 0.05,
};

/** A frontier requirement means the hard half of the traffic must stay put. */
const FRONTIER_ROUTING_FACTOR = 0.5;

/** Anthropic bills cache writes. We assume one write per ten requests, i.e. a warm 5-minute window. */
const REQUESTS_PER_CACHE_WRITE = 10;

export const METERLINE_DISCOUNT = 0.2;

export function requiredBandRank(line: WorkloadLine): number {
  // Ranks run 1 (frontier) to 3 (light duty), so the stricter of the user's
  // requirement and the task floor wins with Math.min.
  return Math.min(REQUIREMENT_RANK[line.quality], TASK_FLOOR[line.taskType]);
}

export function meetsRequirement(model: ModelSpec, line: WorkloadLine): boolean {
  return BAND_RANK[model.bands[line.taskType]] <= requiredBandRank(line);
}

export function listPricePerRequest(model: ModelSpec, line: WorkloadLine): number {
  return (
    (line.avgInputTokens * model.input + line.avgOutputTokens * model.output) / 1_000_000
  );
}

export function cachedPricePerRequest(model: ModelSpec, line: WorkloadLine): number {
  const base = listPricePerRequest(model, line);
  if (model.cacheRead === null || line.cacheableShare <= 0) return base;

  const cachedTokens = line.avgInputTokens * line.cacheableShare;
  const freshTokens = line.avgInputTokens - cachedTokens;
  const readCost = (cachedTokens * model.cacheRead) / 1_000_000;
  const writeCost =
    model.cacheWrite === null
      ? 0
      : (cachedTokens * model.cacheWrite) / 1_000_000 / REQUESTS_PER_CACHE_WRITE;
  const outputCost = (line.avgOutputTokens * model.output) / 1_000_000;

  return (freshTokens * model.input) / 1_000_000 + readCost + writeCost + outputCost;
}

export function batchPricePerRequest(model: ModelSpec, line: WorkloadLine): number {
  const cached = cachedPricePerRequest(model, line);
  return cached * (1 - line.batchableShare * model.batchDiscount);
}

export function monthlyCost(model: ModelSpec, line: WorkloadLine): number {
  return listPricePerRequest(model, line) * line.requestsPerMonth;
}

export function optimizedMonthlyCost(model: ModelSpec, line: WorkloadLine): number {
  return batchPricePerRequest(model, line) * line.requestsPerMonth;
}

function cheapest(models: ModelSpec[], line: WorkloadLine): ModelSpec | null {
  let best: ModelSpec | null = null;
  let bestCost = Infinity;
  for (const model of models) {
    const cost = batchPricePerRequest(model, line);
    if (cost < bestCost) {
      best = model;
      bestCost = cost;
    }
  }
  return best;
}

export function easyRoutingModel(line: WorkloadLine): ModelSpec | null {
  const ceiling = line.taskType === "classification" || line.taskType === "summarisation" ? 3 : 2;
  const allowed = MODELS.filter((m) => BAND_RANK[m.bands[line.taskType]] <= ceiling);
  return cheapest(allowed, line);
}

function routableShare(line: WorkloadLine): number {
  const base = ROUTABLE_SHARE[line.taskType];
  return line.quality === "frontier" ? base * FRONTIER_ROUTING_FACTOR : base;
}

function tradeoffText(model: ModelSpec, current: ModelSpec, line: WorkloadLine): string {
  if (model.id === current.id) return "What you run today.";
  const band = model.bands[line.taskType];
  const pct = Math.round(
    (1 - batchPricePerRequest(model, line) / batchPricePerRequest(current, line)) * 100,
  );
  if (band === "A") return `Frontier-class, ${pct}% cheaper per request than today.`;
  if (band === "B") return `Production quality, ${pct}% cheaper per request than today.`;
  return `Light duty only, ${pct}% cheaper per request. Fine for simple inputs, test before switching.`;
}

export function evaluateLine(line: WorkloadLine): LineResult {
  const currentModel = getModel(line.modelId);
  const eligible = MODELS.filter((m) => meetsRequirement(m, line));
  const bestEligible = cheapest(eligible, line);
  const recommendedModel =
    bestEligible && optimizedMonthlyCost(bestEligible, line) < optimizedMonthlyCost(currentModel, line)
      ? bestEligible
      : currentModel;

  const requests = line.requestsPerMonth;
  const baseline = requests * listPricePerRequest(currentModel, line);
  const afterDowngrade = requests * listPricePerRequest(recommendedModel, line);
  const afterCaching = requests * cachedPricePerRequest(recommendedModel, line);
  const afterBatch = requests * batchPricePerRequest(recommendedModel, line);

  const easy = easyRoutingModel(line);
  const share = routableShare(line);
  const afterRouting =
    easy === null
      ? afterBatch
      : requests * ((1 - share) * batchPricePerRequest(recommendedModel, line) + share * batchPricePerRequest(easy, line));

  const optimized = afterRouting;
  const monthlySavings = baseline - optimized;

  const rawLevers: LeverBreakdown[] = [
    {
      lever: "downgrade",
      monthlySavings: baseline - afterDowngrade,
      shareOfSavings: 0,
      explanation:
        recommendedModel.id === currentModel.id
          ? "No cheaper model clears your quality bar for this task."
          : `${recommendedModel.name} meets the bar for ${line.taskType} work.`,
    },
    {
      lever: "caching",
      monthlySavings: afterDowngrade - afterCaching,
      shareOfSavings: 0,
      explanation:
        recommendedModel.cacheRead === null
          ? `${recommendedModel.name} has no published cached-input price, so this lever is skipped.`
          : line.cacheableShare <= 0
            ? "You reported no repeated prefix, so there is nothing to cache."
            : `${Math.round(line.cacheableShare * 100)}% of input is a repeated prefix, billed at the cached rate.`,
    },
    {
      lever: "batch",
      monthlySavings: afterCaching - afterBatch,
      shareOfSavings: 0,
      explanation:
        line.batchableShare <= 0
          ? "No traffic can wait, so the batch price does not apply."
          : `${Math.round(line.batchableShare * 100)}% of requests can wait and take the 50% batch price.`,
    },
    {
      lever: "routing",
      monthlySavings: afterBatch - afterRouting,
      shareOfSavings: 0,
      explanation:
        easy === null || easy.id === recommendedModel.id
          ? "Nothing cheaper clears the quality bar for this traffic, so no request moves."
          : `${Math.round(share * 100)}% of requests go to ${easy.name}, the rest stay on ${recommendedModel.name}. That split is an assumption by task type, not a measurement of your traffic.`,
    },
  ];

  const levers = rawLevers.map((lever) => ({
    ...lever,
    shareOfSavings: monthlySavings > 0 ? lever.monthlySavings / monthlySavings : 0,
  }));

  const committedCapacity: CommittedCapacity = {
    rate: METERLINE_DISCOUNT,
    monthlyCost: optimized * (1 - METERLINE_DISCOUNT),
    monthlySavings: optimized * METERLINE_DISCOUNT,
    annualSavings: optimized * METERLINE_DISCOUNT * 12,
  };

  const options: ModelOption[] = eligible
    .map((model) => ({
      modelId: model.id,
      name: model.name,
      provider: model.provider,
      band: model.bands[line.taskType],
      monthlyCost: optimizedMonthlyCost(model, line),
      tradeoff: tradeoffText(model, currentModel, line),
    }))
    .sort((a, b) => a.monthlyCost - b.monthlyCost)
    .slice(0, 3);

  const notes: string[] = [];
  if (!meetsRequirement(currentModel, line)) {
    notes.push(
      `${currentModel.name} is below the quality floor we set for ${line.taskType} work. Fix the model first; the savings below only count the pricing levers.`,
    );
  }
  if (recommendedModel.id === currentModel.id && monthlySavings > 0) {
    notes.push("You are already on the cheapest model that clears your bar here.");
  }
  if (monthlySavings <= 0) {
    notes.push("This line is already efficient at current list prices.");
  }
  if (line.cacheableShare > 0 && recommendedModel.cacheRead === null) {
    notes.push(`${recommendedModel.name} does not publish a cached-input price, so caching is not counted.`);
  }

  return {
    line,
    currentModel,
    recommendedModel,
    currentMonthlyCost: baseline,
    optimizedMonthlyCost: optimized,
    monthlySavings,
    annualSavings: monthlySavings * 12,
    savingsShare: baseline > 0 ? monthlySavings / baseline : 0,
    levers,
    committedCapacity,
    options,
    notes,
  };
}

export function evaluateWorkload(lines: WorkloadLine[]): ReportResult {
  const results = lines.map(evaluateLine);
  const sum = (pick: (r: LineResult) => number) => results.reduce((acc, r) => acc + pick(r), 0);

  const currentMonthlyCost = sum((r) => r.currentMonthlyCost);
  const optimizedMonthlyCost = sum((r) => r.optimizedMonthlyCost);
  const monthlySavings = currentMonthlyCost - optimizedMonthlyCost;

  const leverKeys = ["downgrade", "caching", "batch", "routing"] as const;
  const levers: LeverBreakdown[] = leverKeys.map((key) => {
    const monthly = results.reduce(
      (acc, r) => acc + (r.levers.find((l) => l.lever === key)?.monthlySavings ?? 0),
      0,
    );
    const explanation =
      results
        .map((r) => r.levers.find((l) => l.lever === key)?.explanation ?? "")
        .find((text) => text.length > 0) ?? "";
    return {
      lever: key,
      monthlySavings: monthly,
      shareOfSavings: monthlySavings > 0 ? monthly / monthlySavings : 0,
      explanation,
    };
  });

  const committedCapacity: CommittedCapacity = {
    rate: METERLINE_DISCOUNT,
    monthlyCost: optimizedMonthlyCost * (1 - METERLINE_DISCOUNT),
    monthlySavings: optimizedMonthlyCost * METERLINE_DISCOUNT,
    annualSavings: optimizedMonthlyCost * METERLINE_DISCOUNT * 12,
  };

  const totals: ReportTotals = {
    currentMonthlyCost,
    optimizedMonthlyCost,
    monthlySavings,
    annualSavings: monthlySavings * 12,
    levers,
    committedCapacity,
  };

  return { lines: results, totals };
}
