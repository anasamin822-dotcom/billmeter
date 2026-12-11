export const TASK_TYPES = [
  "chat",
  "classification",
  "summarisation",
  "code",
  "rag",
  "agentic",
] as const;

export type TaskType = (typeof TASK_TYPES)[number];

export const QUALITY_REQUIREMENTS = ["frontier", "good-enough", "cheapest"] as const;

export type QualityRequirement = (typeof QUALITY_REQUIREMENTS)[number];

export const PROVIDERS = [
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "groq",
] as const;

export type Provider = (typeof PROVIDERS)[number];

/** A, B and C are capability bands: A frontier, B production, C light duty. */
export type QualityBand = "A" | "B" | "C";

export type ModelSize = "flagship" | "mid" | "small";

export interface ModelSpec {
  id: string;
  name: string;
  provider: Provider;
  size: ModelSize;
  /** USD per 1M tokens. */
  input: number;
  output: number;
  /** Cached input price per 1M tokens, null when the provider has no prompt cache for this model. */
  cacheRead: number | null;
  /** Extra charge per 1M tokens to write the cache, null when writes are free or unsupported. */
  cacheWrite: number | null;
  /** Fraction taken off input and output by the batch or off-peak price. 0 when unsupported. */
  batchDiscount: number;
  /** Capability band per task type, used for downgrade and routing decisions. */
  bands: Record<TaskType, QualityBand>;
  /** Official pricing page this row was read from. */
  source: string;
  /** Notes that show up in the UI and in PRICING_SOURCES.md. */
  note?: string;
}

export interface WorkloadLine {
  id: string;
  label: string;
  provider: Provider;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  quality: QualityRequirement;
  /** Share of input tokens that repeat on every request (system prompt, shared context). 0-1. */
  cacheableShare: number;
  /** Share of requests that can wait up to 24 hours. 0-1. */
  batchableShare: number;
  /** Fields that came from the plain-English intake rather than the user typing them. */
  inferred?: string[];
}

export interface LeverBreakdown {
  lever: "downgrade" | "caching" | "batch" | "routing";
  monthlySavings: number;
  shareOfSavings: number;
  explanation: string;
}

export interface ModelOption {
  modelId: string;
  name: string;
  provider: Provider;
  band: QualityBand;
  monthlyCost: number;
  tradeoff: string;
}

export interface CommittedCapacity {
  /** 20% off Meterline's committed-use list price, applied to the optimised spend. */
  rate: number;
  monthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
}

export interface LineResult {
  line: WorkloadLine;
  currentModel: ModelSpec;
  recommendedModel: ModelSpec;
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
  savingsShare: number;
  levers: LeverBreakdown[];
  committedCapacity: CommittedCapacity;
  options: ModelOption[];
  notes: string[];
}

export interface ReportTotals {
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
  levers: LeverBreakdown[];
  committedCapacity: CommittedCapacity;
}

export interface ReportResult {
  lines: LineResult[];
  totals: ReportTotals;
}
