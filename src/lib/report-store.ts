import { callRpc, insertRow } from "./store";
import type { SharePayload } from "./report-share";

/**
 * Reports live in the same Supabase project as the leads. The table takes
 * inserts from the public key and answers reads only through one function that
 * takes an id, so nobody can list what other people shared.
 */
export async function saveReport(id: string, payload: SharePayload): Promise<boolean> {
  return insertRow("reports", { id, payload });
}

export async function getReport(id: string): Promise<SharePayload | null> {
  const row = await callRpc<SharePayload | null>("get_report", { report_id: id });
  if (!row || !Array.isArray(row.lines) || row.lines.length === 0) return null;
  return row;
}
