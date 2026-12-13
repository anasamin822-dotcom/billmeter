import { z } from "zod";
import { shareSchema } from "./report-share";

/**
 * A lead is an email address and the numbers that were on screen when someone
 * typed it. Nothing else: no IP, no user agent, no free text field that could
 * collect something we did not ask for.
 */
export const SPEND_BANDS = ["under-500", "500-2000", "2000-10000", "10000-plus"] as const;

export const leadSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(6)
    .max(160)
    .regex(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, "That does not look like an email address."),
  /** Optional company name. The database column is still called `name`. */
  company: z.string().trim().max(60).optional(),
  role: z.string().trim().max(60).optional(),
  spendBand: z.enum(SPEND_BANDS).optional(),
  /** The workload lines, so the email can link to a saved report. Optional. */
  lines: shareSchema.shape.lines.optional(),
  monthlySpend: z.number().min(0).max(100_000_000),
  monthlySaving: z.number().min(0).max(100_000_000),
  workloads: z.number().int().min(1).max(6),
  /** Hidden field. A person never fills it; a script usually does. */
  companyWebsite: z.string().max(200).optional(),
});

export type LeadPayload = z.infer<typeof leadSchema>;

export type ParsedLead =
  | { ok: true; lead: LeadPayload }
  | { ok: false; code: "honeypot" | "invalid"; message: string; errors?: string[] };

export function parseLead(input: unknown): ParsedLead {
  const parsed = leadSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "invalid",
      message: "Check the email address and send it again.",
      errors: parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`),
    };
  }

  if (parsed.data.companyWebsite) {
    return { ok: false, code: "honeypot", message: "That form was not meant for you." };
  }

  return { ok: true, lead: parsed.data };
}
