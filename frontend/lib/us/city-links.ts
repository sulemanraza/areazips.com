/**
 * Links between location pages: a state's namesake city (New York → NYC) and
 * the "More city ZIP code pages" block of a city page. Pure, tested.
 */

import { distanceMiles, type LatLng } from "@/lib/search/geo";
import { formatCount } from "@/lib/search/totals";
import { groupsLabel } from "./location-faq";
import { LAUNCH_CITIES } from "./locations";

/** City pages listed under "More city ZIP code pages". */
export const MORE_CITY_PAGES = 6;

/** A link line under a state's answer box to its namesake city page. */
export type FeaturedCity = {
  name: string;
  href: string;
  zips: number;
  groups: number;
  boroughs: boolean;
};

/**
 * The launch city whose name starts with the state's name (New York →
 * New York City): most searches for "{state} ZIP codes" mean that city.
 */
export function namesakeCity(state: string, stateName: string) {
  return LAUNCH_CITIES.find(
    (c) => c.state === state && c.name.startsWith(stateName),
  );
}

/** "Looking for New York City? 311 ZIPs in the 5 boroughs". */
export function featuredCityText(f: FeaturedCity): string {
  const where = `${f.boroughs ? "the " : ""}${groupsLabel(f.groups, f.boroughs)}`;
  return `Looking for ${f.name}? ${formatCount(f.zips)} ZIPs in ${where}`;
}

/** One launch city page as a link target. */
export type CityPageLink = {
  /** "Houston, TX". */
  name: string;
  state: string;
  href: string;
  zips: number;
  center: LatLng | null;
  /** Straight-line miles from the page that lists it (set by moreCityPages). */
  miles?: number;
};

/**
 * Other launch city pages for a city page: same state first, then the rest,
 * each group nearest first (cities without a center go last, by name).
 */
export function moreCityPages(
  self: { href: string; state: string; center: LatLng | null },
  all: readonly CityPageLink[],
  limit = MORE_CITY_PAGES,
): CityPageLink[] {
  const withMiles = all
    .filter((c) => c.href !== self.href)
    .map((c) => ({
      ...c,
      miles:
        self.center && c.center
          ? distanceMiles(self.center, c.center)
          : undefined,
    }));
  const rank = (c: CityPageLink) => (c.state === self.state ? 0 : 1);
  return withMiles
    .sort(
      (a, b) =>
        rank(a) - rank(b) ||
        (a.miles ?? Infinity) - (b.miles ?? Infinity) ||
        a.name.localeCompare(b.name),
    )
    .slice(0, limit);
}
