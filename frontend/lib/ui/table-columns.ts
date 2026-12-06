/**
 * Which optional table columns are shown (bulk tables), saved per table in
 * localStorage. Pure parsing is tested; storage access never throws.
 */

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
  try {
    return parseColumns(localStorage.getItem(key), known);
  } catch {
    return null; // storage blocked: defaults
  }
}

/** Remember a table's choice (private mode: just not remembered). */
export function saveColumns(key: string, shown: readonly string[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(shown));
  } catch {
    // ignore
  }
}
