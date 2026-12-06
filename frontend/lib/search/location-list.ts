/**
 * The ZIP list of a state or city page: rows (with miles from the center and
 * the HUD county split), search / type / county filter, sort and totals.
 * Pure functions, shared by the build (first rows in the HTML) and the browser.
 */

import type { CountySplit } from "@/lib/data/loaders";
import { distanceMiles, type LatLng } from "@/lib/search/geo";
import type { ZipRecord, ZipType } from "@/lib/search/inclusion";
import { countyAnswer, othersText } from "@/lib/us/county-shares";
import { normalizeName } from "@/lib/us/zip-input";

/** One row of the location table. */
export type LocRow = {
  zip: string;
  type: ZipType;
  city: string;
  county: string;
  countyFips: string;
  landSqMi: number | null;
  pop: number | null;
  /** Straight-line miles from the page's center (null: no center). */
  miles: number | null;
  /** HUD address share of the main county when the ZIP is split, else null. */
  share: number | null;
  /** The other counties of a split ZIP: "Fort Bend County (8.0%)", else "". */
  others: string;
};

/** Rows of the page's ZIPs. `splits` null (not loaded yet): no split shown. */
export function toLocRows(
  records: readonly ZipRecord[],
  center: LatLng | null,
  splits: ReadonlyMap<string, CountySplit> | null,
): LocRow[] {
  return records.map((z) => {
    const split = splits?.get(z.zip) ?? null;
    const isSplit = !!split && split.hud.length > 1;
    const a = isSplit ? countyAnswer(z, split) : null;
    return {
      zip: z.zip,
      type: z.type,
      city: z.city,
      county: z.county,
      countyFips: z.countyFips,
      landSqMi: z.type === "area" ? z.landSqMi : null,
      pop: z.type === "area" ? z.pop : null,
      miles: center ? Math.round(distanceMiles(center, z) * 10) / 10 : null,
      share: a?.share ?? null,
      others: a ? othersText(a.others) : "",
    };
  });
}

export type TypeFilter = "all" | "area" | "po";

export type LocFilter = {
  /** ZIP digits (prefix) or part of a city / county name. */
  q: string;
  type: TypeFilter;
  /** County FIPS, "" = all counties. */
  county: string;
};

export const NO_FILTER: LocFilter = { q: "", type: "all", county: "" };

/** True when any filter narrows the list. */
export function isFiltered(f: LocFilter): boolean {
  return f.q.trim() !== "" || f.type !== "all" || f.county !== "";
}

/** Rows that pass the filters (order kept). */
export function filterRows(rows: readonly LocRow[], f: LocFilter): LocRow[] {
  const q = f.q.trim();
  const digits = /^\d{1,5}$/.test(q) ? q : null;
  const name = digits ? "" : normalizeName(q);
  return rows.filter((r) => {
    if (f.type !== "all" && r.type !== f.type) return false;
    if (f.county && r.countyFips !== f.county) return false;
    if (digits) return r.zip.startsWith(digits);
    if (!name) return true;
    return (
      normalizeName(r.city).includes(name) ||
      normalizeName(r.county).includes(name)
    );
  });
}

export type LocSortKey =
  "zip" | "city" | "county" | "type" | "land" | "pop" | "miles";

/** Number of a numeric column (missing values sort last in both directions). */
function numberOf(r: LocRow, key: "land" | "pop" | "miles"): number | null {
  return key === "land" ? r.landSqMi : key === "pop" ? r.pop : r.miles;
}

/** Table order by one column; ties by ZIP. Missing numbers always go last. */
export function sortRows(
  rows: readonly LocRow[],
  key: LocSortKey,
  dir: 1 | -1,
): LocRow[] {
  return [...rows].sort((a, b) => {
    let c = 0;
    if (key === "land" || key === "pop" || key === "miles") {
      const x = numberOf(a, key);
      const y = numberOf(b, key);
      if (x === null || y === null) {
        if (x !== y) return x === null ? 1 : -1;
      } else c = x - y;
    } else if (key !== "zip") {
      c = a[key].localeCompare(b[key]);
    }
    return c * dir || a.zip.localeCompare(b.zip);
  });
}

export type LocTotals = {
  zips: number;
  area: number;
  po: number;
  counties: number;
  /** Sum of ZCTA population estimates of the area ZIPs. */
  population: number;
  /** Sum of land area (sq mi) of the area ZIPs. */
  landSqMi: number;
};

/** Counts and sums of a list (the stats bar follows the filters). */
export function rowTotals(rows: readonly LocRow[]): LocTotals {
  let area = 0;
  let population = 0;
  let landSqMi = 0;
  const counties = new Set<string>();
  for (const r of rows) {
    counties.add(r.countyFips);
    if (r.type !== "area") continue;
    area++;
    population += r.pop ?? 0;
    landSqMi += r.landSqMi ?? 0;
  }
  return {
    zips: rows.length,
    area,
    po: rows.length - area,
    counties: counties.size,
    population,
    landSqMi,
  };
}

/** Filters in words for file notes and the list line: "search “katy”, Harris County". */
export function describeFilter(
  f: LocFilter,
  countyLabel: string | null,
): string {
  const q = f.q.trim();
  return [
    q && `search “${q}”`,
    f.type === "po" && "PO Box / unique only",
    f.type === "area" && "area ZIPs only",
    f.county && countyLabel,
  ]
    .filter(Boolean)
    .join(", ");
}
