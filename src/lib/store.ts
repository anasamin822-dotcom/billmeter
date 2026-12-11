/**
 * One small PostgREST client. Supabase is the backend because it speaks plain
 * HTTPS, so there is no client library to keep in sync and nothing to run.
 *
 * With no SUPABASE_URL and SUPABASE_SERVICE_KEY set, every write falls back to
 * process memory. That keeps the app honest in a local run and on a preview
 * deploy, and `storeIsDurable` is what the UI checks before promising anyone
 * that their email was kept.
 */
const baseUrl = (process.env.SUPABASE_URL ?? "").replace(/\/+$/, "");
const serviceKey = process.env.SUPABASE_SERVICE_KEY ?? process.env.SUPABASE_KEY ?? "";

export const storeIsDurable = Boolean(baseUrl && serviceKey);

function headers(): Record<string, string> {
  return {
    apikey: serviceKey,
    authorization: `Bearer ${serviceKey}`,
    "content-type": "application/json",
  };
}

export async function insertRow(table: string, row: Record<string, unknown>): Promise<boolean> {
  if (!storeIsDurable) return false;
  try {
    const response = await fetch(`${baseUrl}/rest/v1/${table}`, {
      method: "POST",
      headers: { ...headers(), prefer: "return=minimal" },
      body: JSON.stringify(row),
      signal: AbortSignal.timeout(6_000),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function readRow<T>(path: string): Promise<T | null> {
  if (!storeIsDurable) return null;
  try {
    const response = await fetch(`${baseUrl}/rest/v1/${path}`, {
      headers: headers(),
      signal: AbortSignal.timeout(6_000),
    });
    if (!response.ok) return null;
    const rows = (await response.json()) as T[];
    return rows[0] ?? null;
  } catch {
    return null;
  }
}

export async function callRpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T | null> {
  if (!storeIsDurable) return null;
  try {
    const response = await fetch(`${baseUrl}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(6_000),
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export async function upsertRow(table: string, row: Record<string, unknown>): Promise<boolean> {
  if (!storeIsDurable) return false;
  try {
    const response = await fetch(`${baseUrl}/rest/v1/${table}`, {
      method: "POST",
      headers: { ...headers(), prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify(row),
      signal: AbortSignal.timeout(6_000),
    });
    return response.ok;
  } catch {
    return false;
  }
}
