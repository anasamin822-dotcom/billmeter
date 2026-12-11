import { insertRow, storeIsDurable } from "./store";
import type { LeadPayload } from "./lead-schema";

export interface StoredLead extends Record<string, unknown> {
  email: string;
  name: string | null;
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
    name: lead.name ?? null,
    monthlySpend: lead.monthlySpend,
    monthlySaving: lead.monthlySaving,
    workloads: lead.workloads,
    createdAt: new Date().toISOString(),
  };

  if (storeIsDurable) {
    // Postgres columns are snake_case; the app speaks camelCase.
    const written = await insertRow("leads", {
      email: row.email,
      name: row.name,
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
