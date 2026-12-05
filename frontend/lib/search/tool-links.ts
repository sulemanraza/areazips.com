/**
 * Links between the tools, prefilled (one place, so every page links the same way).
 */

import { COUNTRY } from "@/lib/data/country";
import { MAP_RADIUS_LINK_MILES } from "@/lib/site";
import { encodeShareState } from "./url-state";

/** Radius tool with one center ("77002" or "Pasadena, TX") and one ring (miles). */
export function radiusLink(
  center: string,
  miles: number = MAP_RADIUS_LINK_MILES,
): string {
  return `/${encodeShareState({
    centers: [center],
    rings: [miles],
    unit: COUNTRY.defaultUnit,
    mode: "center",
    state: null,
    excluded: [],
    tab: "area",
  })}`;
}

/** ZIP code map, showing one ZIP. */
export const mapLink = (zip: string) => `/zip-code-map/#zip=${zip}`;

/** Distance tool, prefilled with a start ZIP (and an end, if given). */
export const distanceLink = (from: string, to?: string) =>
  `/zip-code-distance/?from=${encodeURIComponent(from)}${to ? `&to=${encodeURIComponent(to)}` : ""}`;

/** County lookup, prefilled with a ZIP. */
export const countyLink = (zip: string) =>
  `/county-by-zip-code/?zip=${encodeURIComponent(zip)}`;
