/**
 * Result totals and number formats for the radius tool.
 */

import { COUNTRY } from "@/lib/data/country";
import { fromMiles, type Unit } from "./geo";
import type { ZipHit } from "./inclusion";

export type Totals = {
  zips: number;
  cities: number;
  counties: number;
  states: number;
  /** Sum of ACS ZCTA population estimates of the included area ZIPs. */
  population: number;
  /** Area ZIPs without a published estimate (left out of the sum). */
  populationMissing: number;
};

/** Count ZIPs, cities, counties and states, and add up population, for included hits. */
export function computeTotals(hits: readonly ZipHit[]): Totals {
  const cities = new Set<string>();
  const counties = new Set<string>();
  const states = new Set<string>();
  let population = 0;
  let populationMissing = 0;
  for (const { zip } of hits) {
    cities.add(`${zip.city}|${zip.state}`);
    if (zip.countyFips) counties.add(zip.countyFips);
    states.add(zip.state);
    if (zip.type !== "area") continue;
    if (zip.pop === null) populationMissing++;
    else population += zip.pop;
  }
  return {
    zips: hits.length,
    cities: cities.size,
    counties: counties.size,
    states: states.size,
    population,
    populationMissing,
  };
}

/** Whole number with the country's thousands separators: 40,977. */
export function formatCount(n: number): string {
  return n.toLocaleString(COUNTRY.locale);
}

/** Short population text: 36,531 · 512K · 2.41M. */
export function formatPopulation(n: number): string {
  // Compare after rounding: 999,600 would otherwise show as "1000K".
  if (Math.round(n / 1e3) >= 1e3) return `${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e4) return `${Math.round(n / 1e3)}K`;
  return formatCount(n);
}

/** Distance in the chosen unit with one decimal, e.g. "4.2". */
export function formatDistance(miles: number, unit: Unit): string {
  return fromMiles(miles, unit).toFixed(1);
}

/** Column header for distances: "Miles" or "Km". */
export function distanceHeader(unit: Unit): string {
  return unit === "mi" ? "Miles" : "Km";
}

/** Number with separators and a fixed number of decimals: 1,234.5. */
export function formatDecimal(n: number, digits = 1): string {
  return n.toLocaleString(COUNTRY.locale, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

/** "3 ZIP codes", "1 county" (`many` for irregular plurals). */
export function plural(n: number, one: string, many = `${one}s`): string {
  return `${formatCount(n)} ${n === 1 ? one : many}`;
}

/** "A", "A and B", "A, B and C". */
export function andList(items: readonly string[]): string {
  if (items.length < 2) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

/** The first `max` items, then "and N more": "A, B, C and 4 more" (or andList when ≤ max). */
export function listWithMore(items: readonly string[], max: number): string {
  const more = items.length - max;
  return more > 0
    ? `${items.slice(0, max).join(", ")} and ${formatCount(more)} more`
    : andList(items);
}

/** "Fort Bend, TX" → "fort-bend-tx" (file names, URL slugs), at most `max` chars. */
export function slugify(text: string, max = 40): string {
  // Cut first, then trim dashes: a cut never leaves a trailing "-".
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, max)
    .replace(/^-+|-+$/g, "");
}
