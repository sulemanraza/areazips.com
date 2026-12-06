/**
 * Example tables for static HTML, read from the data files at build time
 * (server components only): distances from a popular ZIP, ZIP codes by county.
 */

import { compassPoint, bearingDegrees, distanceMiles, type CompassPoint } from "@/lib/search/geo";
import type { ZipRecord } from "@/lib/search/inclusion";
import { publicDataFile, readJsonFile } from "./country-files";
import {
  decodeCountySplits,
  decodeStateZips,
  type RawStateZips,
  type StateCountySplits,
} from "./loaders";

/** One decode per state file per build process (several cards and the HUD version read the same file). */
function cached<T>(load: (code: string) => T): (code: string) => T {
  const memo = new Map<string, T>();
  return (code) => {
    if (!memo.has(code)) memo.set(code, load(code));
    return memo.get(code)!;
  };
}

/** All ZIPs of a state file (decoded once per build). */
export const stateZips = cached((code): ZipRecord[] =>
  decodeStateZips(readJsonFile<RawStateZips>(publicDataFile("zips", `${code}.json`))),
);

/** HUD + Census county splits of a state file (decoded once per build). */
export const stateSplits = cached((code): StateCountySplits =>
  decodeCountySplits(
    readJsonFile<Parameters<typeof decodeCountySplits>[0]>(publicDataFile("county", `${code}.json`)),
  ),
);

export type DistanceExample = {
  from: ZipRecord;
  rows: { to: ZipRecord; miles: number; direction: CompassPoint }[];
};

/**
 * Nearest area ZIPs with people to `zip` (its own state file), nearest first.
 * Returns null if the ZIP is not in the data (then the page leaves the table out).
 */
export function distanceExample(zip: string, count: number): DistanceExample | null {
  const prefixes = readJsonFile<{ prefixes: Record<string, string[]> }>(
    publicDataFile("zip3.json"),
  ).prefixes;
  const state = prefixes[zip.slice(0, 3)]?.[0];
  if (!state) return null;
  const zips = stateZips(state);
  const from = zips.find((z) => z.zip === zip);
  if (!from) return null;
  const rows = zips
    .filter((z) => z.zip !== zip && z.type === "area" && (z.pop ?? 0) > 0)
    .map((to) => ({
      to,
      miles: distanceMiles(from, to),
      direction: compassPoint(bearingDegrees(from, to)),
    }))
    .sort((a, b) => a.miles - b.miles)
    .slice(0, count);
  return { from, rows };
}

export type CountyCard = {
  name: string;
  fips: string;
  stateName: string;
  /** ZIPs with addresses in the county; partial = only part of the ZIP is in it. */
  zips: { zip: string; partial: boolean }[];
  /** All ZIPs before the card's limit was applied. */
  total: number;
};

/** HUD share from which a ZIP counts as wholly in a county (rounding). */
const WHOLE_SHARE = 0.995;

/**
 * A county's ZIP codes: main-county ZIPs from zips/{st}.json plus ZIPs whose
 * HUD addresses reach into it; partial when its HUD share there is below 100%.
 */
export function countyCard(fips: string, state: string, stateName: string, max: number): CountyCard | null {
  const zips = stateZips(state);
  const splits = stateSplits(state);
  const main = zips.filter((z) => z.countyFips === fips);
  if (!main.length) return null;
  // Every ZIP with addresses in the county: its main ZIPs plus ZIPs that reach into it.
  const zipSet = new Set(main.map((z) => z.zip));
  for (const [zip, s] of splits.zips) {
    if (s.hud.some((c) => c.fips === fips)) zipSet.add(zip);
  }
  const all = [...zipSet].sort().map((zip) => {
    const share = splits.zips.get(zip)?.hud.find((c) => c.fips === fips)?.share;
    return { zip, partial: share !== undefined && share < WHOLE_SHARE };
  });
  return {
    name: main[0].county,
    fips,
    stateName,
    zips: all.slice(0, max),
    total: all.length,
  };
}

/** HUD file quarter of a state's county file, e.g. "2026 Q2" (for page text). */
export function hudVersionOf(state: string): string {
  return stateSplits(state).hudVersion;
}
