import { insertRow, storeIsDurable } from "./store";
import type { LeadPayload } from "./lead-schema";

export interface StoredLead extends Record<string, unknown> {
  email: string;
  company: string | null;
  role: string | null;
  spendBand: string | null;
  monthlySpend: number;
  monthlySaving: number;
  workloads: number;
  createdAt: string;
}

/** Newest first, capped. Only used when there is no database attached. */
const memory: StoredLead[] = [];
const MEMORY_LIMIT = 200;

export function leadsInMemory(): StoredLead[] {
  return [...memory];
}

export async function saveLead(lead: LeadPayload): Promise<{ stored: boolean; durable: boolean }> {
  const row: StoredLead = {
    email: lead.email,
    company: lead.company ?? null,
    role: lead.role ?? null,
    spendBand: lead.spendBand ?? null,
    monthlySpend: lead.monthlySpend,
    monthlySaving: lead.monthlySaving,
    workloads: lead.workloads,
    createdAt: new Date().toISOString(),
  };

  if (storeIsDurable) {
    // Postgres columns are snake_case; the app speaks camelCase.
    const written = await insertRow("leads", {
      email: row.email,
      // The column predates the label; it holds the company name.
      name: row.company,
      role: row.role,
      spend_band: row.spendBand,
      monthly_spend: row.monthlySpend,
      monthly_saving: row.monthlySaving,
      workloads: row.workloads,
      created_at: row.createdAt,
    });
    if (written) return { stored: true, durable: true };
  }

  memory.unshift(row);
  if (memory.length > MEMORY_LIMIT) memory.length = MEMORY_LIMIT;
  return { stored: true, durable: false };
}
