import { readRow, storeIsDurable, upsertRow } from "./store";

/**
 * The language model is the only thing here that costs money per use, so it
 * gets a hard daily ceiling. Five dollars a day at the intake rates below is
 * roughly four thousand reads, which is far past any real use of this tool.
 *
 * The counter lives in the database when one is attached. Read then write is
 * not atomic, so the cap keeps a fifty cent headroom: two requests that race
 * can both pass, and the headroom is what stops the race from spending past
 * five dollars.
 */
export const DAILY_CAP_USD = 5;
export const CAP_HEADROOM_USD = 0.5;

/** Conservative ceiling for the intake model, at the Gemini Hydrogen list rate. */
export const INPUT_USD_PER_M = 1.5;
export const OUTPUT_USD_PER_M = 7.5;

const memory = new Map<string, number>();

export function dayKey(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function estimateUsd(inputTokens: number, outputTokens: number): number {
  return (inputTokens / 1_000_000) * INPUT_USD_PER_M + (outputTokens / 1_000_000) * OUTPUT_USD_PER_M;
}

export function resetBudgetForTests(): void {
  memory.clear();
}

export async function spentToday(now: Date = new Date()): Promise<number> {
  const day = dayKey(now);
  if (storeIsDurable) {
    const row = await readRow<{ usd: number }>(`daily_spend?day=eq.${day}&select=usd`);
    if (row) return Number(row.usd) || 0;
  }
  return memory.get(day) ?? 0;
}

export async function charge(usd: number, now: Date = new Date()): Promise<void> {
  const day = dayKey(now);
  const total = (memory.get(day) ?? 0) + usd;
  memory.set(day, total);
  if (storeIsDurable) {
    await upsertRow("daily_spend", { day, usd: total });
  }
}

export async function canSpend(estimatedUsd: number, now: Date = new Date()): Promise<boolean> {
  const spent = await spentToday(now);
  return spent + estimatedUsd <= DAILY_CAP_USD - CAP_HEADROOM_USD;
}
