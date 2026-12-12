import { z } from "zod";
import { getModel } from "./catalog";
import { PROVIDERS, QUALITY_REQUIREMENTS, TASK_TYPES, type WorkloadLine } from "./types";

/**
 * What a shared audit is allowed to contain. The workload lines only: no email,
 * no name, no IP, nothing that identifies the person who ran it. The numbers are
 * recomputed from these lines on the server, so a shared page can never show
 * totals that the engine did not produce.
 */
export const MAX_SHARED_LINES = 6;

const lineSchema = z.object({
  label: z.string().trim().max(60).default(""),
  provider: z.enum(PROVIDERS),
  modelId: z.string().trim().min(1).max(60),
  requestsPerMonth: z.number().min(1).max(100_000_000),
  avgInputTokens: z.number().min(1).max(5_000_000),
  avgOutputTokens: z.number().min(1).max(5_000_000),
  taskType: z.enum(TASK_TYPES),
  quality: z.enum(QUALITY_REQUIREMENTS),
  cacheableShare: z.number().min(0).max(1),
  batchableShare: z.number().min(0).max(1),
});

export const shareSchema = z.object({
  lines: z.array(lineSchema).min(1).max(MAX_SHARED_LINES),
});

export type SharePayload = { v: 1; lines: WorkloadLine[] };

export type NormalisedShare = { ok: true; lines: WorkloadLine[] } | { ok: false; message: string };

export function normaliseShare(input: unknown): NormalisedShare {
  const parsed = shareSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "That audit has a field we cannot share. Run it again and retry." };
  }

  const lines: WorkloadLine[] = [];
  for (const [index, row] of parsed.data.lines.entries()) {
    if (!modelIsKnown(row.modelId)) {
      return { ok: false, message: `Workload ${index + 1}: that model is not in the price table.` };
    }
    lines.push({
      id: `line-${index + 1}`,
      label: row.label || `Workload ${index + 1}`,
      provider: row.provider,
      modelId: row.modelId,
      requestsPerMonth: Math.round(row.requestsPerMonth),
      avgInputTokens: Math.round(row.avgInputTokens),
      avgOutputTokens: Math.round(row.avgOutputTokens),
      taskType: row.taskType,
      quality: row.quality,
      cacheableShare: row.cacheableShare,
      batchableShare: row.batchableShare,
    });
  }

  return { ok: true, lines };
}

/** Ids are 12 characters of an alphabet without look-alikes, so a link can be read aloud. */
const ID_ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz";
export const REPORT_ID = /^[23456789abcdefghjkmnpqrstuvwxyz]{12}$/;

export function newReportId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(bytes, (byte) => ID_ALPHABET[byte % ID_ALPHABET.length]).join("");
}

export function modelIsKnown(modelId: string): boolean {
  try {
    getModel(modelId);
    return true;
  } catch {
    return false;
  }
}
