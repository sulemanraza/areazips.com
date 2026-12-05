/**
 * Facts read from the data files at build time (server components only).
 * The numbers end up as text in the HTML; the JSON files are not shipped to the browser this way.
 */

import sources from "@/data/sources.json";
import states from "@/public/data/states.json";

/** "ACS 5-year 2020–2024" from data/sources.json (en dash between the years). */
export function acsLabel(): string {
  const acs = sources.sources.find((s) => s.id === "acs");
  return (acs?.version ?? "ACS 5-year").replace(/(\d{4})-(\d{4})/, "$1–$2");
}

/** Number of ZIP codes in the data (50 states + DC). */
export function totalZipCount(): number {
  return states.states.reduce((sum, s) => sum + s.zips, 0);
}

/** Lowercase state code → state name, for all 50 states + DC. */
export function stateNameMap(): Record<string, string> {
  return Object.fromEntries(states.states.map((s) => [s.code, s.name]));
}
