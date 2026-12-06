/**
 * Facts of the location pages (state + city) worked out from the pipeline's
 * page files and the state's ZIP list. Pure functions (no file access), so
 * every number on the page is tested and comes from data.
 */

import type { StateCountySplits } from "@/lib/data/loaders";
import { distanceMiles, type LatLng } from "@/lib/search/geo";
import type { ZipRecord } from "@/lib/search/inclusion";

/** A ZIP with the largest value of a field (data/{cc}/pages/*.json). */
export type TopZip = { zip: string; value: number; place: string };

/** Facts both page files share (resources/scripts/build_pages.py area_facts). */
export type AreaFacts = {
  zips: number;
  area_zips: number;
  po_zips: number;
  zip_range: [string, string] | null;
  counties: { fips: string; name: string | null; zips: number }[];
  largest_land: TopZip | null;
  most_people: TopZip | null;
  zcta_population_sum: number | null;
  zcta_population_missing: number;
  zip_list: string[];
};

/** A named point with its source ("GeoNames 4699066" or the manual override). */
export type PlacePoint = LatLng & { name?: string; source: string };

/** data/{cc}/pages/{st}.json */
export type StatePageFile = AreaFacts & {
  code: string;
  name: string;
  biggest_city: (PlacePoint & { name: string }) | null;
  cities: { name: string; zips: number }[];
};

/** data/{cc}/pages/{st}-{slug}.json */
export type CityPageFile = AreaFacts & {
  state: string;
  slug: string;
  name: string;
  rule: string;
  /** New York City: the five boroughs (county FIPS + label). */
  county_groups: { fips: string; label: string; zips: number }[] | null;
  center: PlacePoint | null;
  noindex: boolean;
};

/** Pages with fewer ZIPs than this get noindex (PAGES.md §7, MIN_CITY_ZIPS in config.py). */
export const MIN_INDEX_ZIPS = 5;

/** True when the page should not be indexed: too few ZIPs or missing facts. */
export function needsNoindex(f: AreaFacts & { noindex?: boolean }): boolean {
  return (
    !!f.noindex ||
    f.zips < MIN_INDEX_ZIPS ||
    !f.zip_range ||
    !f.largest_land ||
    !f.most_people ||
    f.zcta_population_sum === null
  );
}

/** The page's ZIP records, in ZIP order (the file's zip_list decides membership). */
export function pickMembers(
  stateZips: readonly ZipRecord[],
  zipList: readonly string[],
): ZipRecord[] {
  const wanted = new Set(zipList);
  return stateZips
    .filter((z) => wanted.has(z.zip))
    .sort((a, b) => a.zip.localeCompare(b.zip));
}

export type NearZip = { zip: string; miles: number };

/**
 * "Downtown ZIP": the area ZIP with people (population > 0) and land (> 0.0 sq mi)
 * nearest to the city center – not a building or government ZIP (SR 2026-12-05:
 * 30334, 92132, 75270 have no residents; 98164 is one tower, 0.0 sq mi).
 * `needPeople` false: the plain nearest area ZIP (to say why it was skipped).
 */
export function downtownZip(
  members: readonly ZipRecord[],
  center: LatLng,
  needPeople = true,
): NearZip | null {
  let best: NearZip | null = null;
  for (const z of members) {
    if (z.type !== "area" || (needPeople && (!z.pop || !z.landSqMi))) continue;
    const miles = distanceMiles(center, z);
    if (!best || miles < best.miles) best = { zip: z.zip, miles };
  }
  return best;
}

/** Area ZIP with the smallest land area (> 0), or null. */
export function smallestAreaZip(
  members: readonly ZipRecord[],
): ZipRecord | null {
  let best: ZipRecord | null = null;
  for (const z of members)
    if (
      z.type === "area" &&
      z.landSqMi &&
      (!best || z.landSqMi < best.landSqMi!)
    )
      best = z;
  return best;
}

/** Land area sum (sq mi) and population sum of the area ZIPs. */
export function areaSums(members: readonly ZipRecord[]): {
  landSqMi: number;
  population: number;
} {
  let landSqMi = 0;
  let population = 0;
  for (const z of members) {
    if (z.type !== "area") continue;
    landSqMi += z.landSqMi ?? 0;
    population += z.pop ?? 0;
  }
  return { landSqMi, population };
}

/** One "by county" card: county (or borough) with its ZIPs and people. */
export type CountyGroup = {
  fips: string;
  /** "Harris County" or "Brooklyn (Kings County)". */
  label: string;
  zips: string[];
  /** Sum of the ZCTA population estimates of its area ZIPs. */
  population: number;
};

/**
 * ZIPs grouped by primary county, most ZIPs first (ties by name). `labels`
 * renames groups (New York City's boroughs) and keeps their order.
 */
export function countyGroups(
  members: readonly ZipRecord[],
  labels?: readonly { fips: string; label: string }[] | null,
): CountyGroup[] {
  const groups = new Map<string, CountyGroup>();
  for (const z of members) {
    let g = groups.get(z.countyFips);
    if (!g) {
      g = { fips: z.countyFips, label: z.county, zips: [], population: 0 };
      groups.set(z.countyFips, g);
    }
    g.zips.push(z.zip);
    if (z.type === "area") g.population += z.pop ?? 0;
  }
  if (labels?.length) {
    return labels.flatMap(({ fips, label }) => {
      const g = groups.get(fips);
      return g ? [{ ...g, label }] : [];
    });
  }
  return [...groups.values()].sort(
    (a, b) => b.zips.length - a.zips.length || a.label.localeCompare(b.label),
  );
}

/** A place near a city: its ZIP count and the miles from the city center. */
export type NearbyPlace = { name: string; zips: number; miles: number };

/**
 * Places of the same state nearest to `center`, measured to the middle of
 * each place's ZIP points (area ZIPs when it has any). The city's own ZIPs
 * and places named like the city are left out.
 */
export function nearbyPlaces(
  stateZips: readonly ZipRecord[],
  members: ReadonlySet<string>,
  cityName: string,
  center: LatLng,
  limit: number,
): NearbyPlace[] {
  const byPlace = new Map<string, ZipRecord[]>();
  for (const z of stateZips) {
    if (members.has(z.zip) || !z.city || z.city === cityName) continue;
    const list = byPlace.get(z.city) ?? [];
    list.push(z);
    byPlace.set(z.city, list);
  }
  const places = [...byPlace].map(([name, zips]) => {
    const area = zips.filter((z) => z.type === "area");
    const pts = area.length ? area : zips;
    const mid = {
      lat: pts.reduce((s, z) => s + z.lat, 0) / pts.length,
      lng: pts.reduce((s, z) => s + z.lng, 0) / pts.length,
    };
    return { name, zips: zips.length, miles: distanceMiles(center, mid) };
  });
  return places
    .sort((a, b) => a.miles - b.miles || a.name.localeCompare(b.name))
    .slice(0, limit);
}

/** A ZIP split across counties, with its HUD address shares (largest first). */
export type SplitExample = {
  zip: string;
  parts: { name: string; share: number }[];
};

/** Split ZIPs (HUD, 2+ counties) and the one with the largest second share. */
export function splitFacts(
  members: readonly ZipRecord[],
  splits: StateCountySplits,
) {
  let count = 0;
  let example: SplitExample | null = null;
  let best = 0;
  for (const z of members) {
    const hud = splits.zips.get(z.zip)?.hud ?? [];
    if (hud.length < 2) continue;
    count++;
    if (hud[1].share > best) {
      best = hud[1].share;
      example = {
        zip: z.zip,
        parts: hud.map((c) => ({ name: c.name, share: c.share })),
      };
    }
  }
  return { splitCount: count, splitExample: example };
}

/** Place names of ZIPs with their ZIP count, most first (ties by name). */
export function placeCounts(
  zips: readonly ZipRecord[],
): { name: string; zips: number }[] {
  const n = new Map<string, number>();
  for (const z of zips) if (z.city) n.set(z.city, (n.get(z.city) ?? 0) + 1);
  return [...n]
    .map(([name, count]) => ({ name, zips: count }))
    .sort((a, b) => b.zips - a.zips || a.name.localeCompare(b.name));
}
