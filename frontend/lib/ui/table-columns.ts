/**
 * Which optional table columns are shown (bulk tables), saved per table in
 * localStorage. Pure parsing is tested; storage access never throws.
 */

import { readStored, writeStored } from "./browser-prefs";

/** Keep only known column ids from a saved value; null = nothing usable saved. */
export function parseColumns(
  saved: string | null,
  known: readonly string[],
): string[] | null {
  if (saved === null) return null;
  try {
    const list: unknown = JSON.parse(saved);
    if (!Array.isArray(list)) return null;
    return known.filter((id) => list.includes(id));
  } catch {
    return null;
  }
}

/** Saved choice of a table, or null (storage blocked or nothing saved). */
export function loadColumns(
  key: string,
  known: readonly string[],
): string[] | null {
  return parseColumns(readStored(key), known);
}

/** Remember a table's choice. */
export function saveColumns(key: string, shown: readonly string[]): void {
  writeStored(key, JSON.stringify(shown));
}
