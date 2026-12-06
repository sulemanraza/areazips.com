/**
 * Facts read from the data files at build time (server components only).
 * The numbers end up as text in the HTML; the JSON files are not shipped to the browser this way.
 */

import { buildDataFile, publicDataFile, readJsonFile } from "./country-files";
import type { StateInfo } from "./loaders";

type SourcesFile = {
  generated_at: string;
  sources: { id: string; version?: string }[];
};

// Read once per build; paths come from COUNTRY (data/{country}/, public/data/{country}/).
const sources = readJsonFile<SourcesFile>(buildDataFile("sources.json"));
const states = readJsonFile<{ states: StateInfo[] }>(
  publicDataFile("states.json"),
);

/** "ACS 5-year 2020–2024" from data/{country}/sources.json (en dash between the years). */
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

/** ZIP counts of one state (lowercase code), or undefined. */
export function stateInfo(code: string): StateInfo | undefined {
  return states.states.find((s) => s.code === code);
}

/** Month the data files were made, e.g. "December 2026" (sources.json generated_at). */
export function dataUpdated(): string {
  const [y, m] = sources.generated_at.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}


/** All 50 states + DC with their ZIP counts (states.json). */
export function allStates(): readonly StateInfo[] {
  return states.states;
}
