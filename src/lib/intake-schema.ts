import { z } from "zod";
import { MODEL_BY_ID } from "./catalog";
import { PROVIDERS, QUALITY_REQUIREMENTS, TASK_TYPES } from "./types";
import type { WorkloadLine } from "./types";

/**
 * The contract we hold the model to. Every field is required so a half-filled
 * line fails here instead of producing a wrong bill later.
 */
export const intakeLineSchema = z.object({
  label: z.string().trim().min(1).max(60),
  provider: z.enum(PROVIDERS),
  modelId: z.string().min(1),
  requestsPerMonth: z.number().int().min(0).max(50_000_000),
  avgInputTokens: z.number().int().min(1).max(1_000_000),
  avgOutputTokens: z.number().int().min(1).max(100_000),
  taskType: z.enum(TASK_TYPES),
  quality: z.enum(QUALITY_REQUIREMENTS),
  cacheableShare: z.number().min(0).max(1),
  batchableShare: z.number().min(0).max(1),
  inferred: z.array(z.string().max(40)).max(12).default([]),
});

export const intakeResponseSchema = z.object({
  lines: z.array(intakeLineSchema).min(1).max(6),
  assumptions: z.array(z.string().max(200)).max(6).default([]),
});

export type IntakePayload = z.infer<typeof intakeResponseSchema>;
export type IntakeLine = z.infer<typeof intakeLineSchema>;

export type IntakeResult =
  | { ok: true; lines: WorkloadLine[]; assumptions: string[] }
  | { ok: false; errors: string[] };

/**
 * Validates a raw model response and turns it into workload lines. Anything the
 * model got wrong about the catalogue is rejected rather than guessed at.
 */
export function parseIntake(raw: unknown): IntakeResult {
  const parsed = intakeResponseSchema.safeParse(raw);
  if (!parsed.success) {
    const errors = parsed.error.issues.map((issue) => {
      const path = issue.path.join(".");
      return path ? `${path}: ${issue.message}` : issue.message;
    });
    return { ok: false, errors };
  }

  const errors: string[] = [];
  const lines: WorkloadLine[] = [];

  parsed.data.lines.forEach((line, index) => {
    const model = MODEL_BY_ID.get(line.modelId);
    if (!model) {
      errors.push(`lines.${index}.modelId: ${line.modelId} is not in the catalogue`);
      return;
    }
    if (model.provider !== line.provider) {
      errors.push(
        `lines.${index}.provider: ${line.provider} does not match ${model.name}, which is ${model.provider}`,
      );
      return;
    }
    lines.push({
      id: `line-${index + 1}`,
      label: line.label,
      provider: line.provider,
      modelId: line.modelId,
      requestsPerMonth: line.requestsPerMonth,
      avgInputTokens: line.avgInputTokens,
      avgOutputTokens: line.avgOutputTokens,
      taskType: line.taskType,
      quality: line.quality,
      cacheableShare: line.cacheableShare,
      batchableShare: line.batchableShare,
      inferred: line.inferred,
    });
  });

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, lines, assumptions: parsed.data.assumptions };
}

export function emptyLine(id: string): WorkloadLine {
  return {
    id,
    label: "New workload",
    provider: "openai",
    modelId: "gpt-6.2-sol",
    requestsPerMonth: 10_000,
    avgInputTokens: 1_500,
    avgOutputTokens: 400,
    taskType: "chat",
    quality: "good-enough",
    cacheableShare: 0,
    batchableShare: 0,
    inferred: [],
  };
}
