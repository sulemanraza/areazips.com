/**
 * Facts read from the data files at build time (server components only).
 * The numbers end up as text in the HTML; the JSON files are not shipped to the browser this way.
 */

import { buildDataFile, publicDataFile, readJsonFile } from "./country-files";
import type { StateInfo } from "./loaders";

/** One row of data/{country}/sources.json (written by the pipeline: write_sources.py). */
export type DataSource = {
  id: string;
  name: string;
  publisher: string;
  licence: string;
  licence_url?: string;
  version?: string;
  used_for: string;
  url: string;
  downloaded_at: string;
};

/** City rule exception (New York City: the five borough counties). */
type CityException = { rule: string; counties: Record<string, string> };
type CenterOverride = { lat: number; lng: number; reason: string };

/** The rules the pipeline and pages use, in plain words (sources.json "rules"). */
export type DataRules = {
  zip_location: string;
  zip_type: string;
  primary_county: string;
  city_default: string;
  city_exceptions: Record<string, CityException>;
  city_center: string;
  state_biggest_city: string;
  downtown_zip: string;
  city_center_overrides: Record<string, CenterOverride>;
};

export type SourcesFile = {
  generated_at: string;
  sources: DataSource[];
  rules: DataRules;
  limits: string[];
  state_notes: Record<string, string>;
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

/** Version of one source in sources.json ("2026 Q2"), or "" if missing. */
export function sourceVersion(id: string): string {
  return sources.sources.find((s) => s.id === id)?.version ?? "";
}

/** ZIP counts (all, area, PO Box / unique) of the given states, or of all 50 + DC. */
export function zipTypeCounts(codes?: readonly string[]): {
  zips: number;
  area: number;
  po: number;
  states: number;
} {
  const list = codes
    ? states.states.filter((s) => codes.includes(s.code))
    : states.states;
  return {
    zips: list.reduce((n, s) => n + s.zips, 0),
    area: list.reduce((n, s) => n + s.area, 0),
    po: list.reduce((n, s) => n + s.po, 0),
    states: list.length,
  };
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

/** Day the data files were made, "2026-12-06" (sources.json generated_at; sitemap lastmod). */
export function dataDate(): string {
  return sources.generated_at;
}

/** The whole sources file: sources, rules, limits, state notes (/data-sources/). */
export function sourcesFile(): SourcesFile {
  return sources;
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
