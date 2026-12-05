/**
 * Result totals and number formats for the radius tool.
 */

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

/** Short population text: 36,531 · 512K · 2.41M. */
export function formatPopulation(n: number): string {
  if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e4) return `${Math.round(n / 1e3)}K`;
  return n.toLocaleString("en-US");
}

/** Distance with one decimal, e.g. "4.2". */
export function formatDistance(value: number): string {
  return value.toFixed(1);
}
