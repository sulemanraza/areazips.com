import { COUNTRY } from "@/lib/data/country";
import { encodeShareState } from "@/lib/search/url-state";
import { MAP_RADIUS_LINK_MILES } from "@/lib/site";

/** Radius tool link with one center ("77002" or "Pasadena, TX") and one ring. */
export function radiusLink(center: string): string {
  return `/${encodeShareState({
    centers: [center],
    rings: [MAP_RADIUS_LINK_MILES],
    unit: COUNTRY.defaultUnit,
    mode: "center",
    state: null,
    excluded: [],
    tab: "area",
  })}`;
}

/** Distance tool, prefilled with a start ZIP. */
export const distanceLink = (zip: string) =>
  `/zip-code-distance/?from=${encodeURIComponent(zip)}`;

/** County lookup, prefilled with a ZIP. */
export const countyLink = (zip: string) =>
  `/county-by-zip-code/?zip=${encodeURIComponent(zip)}`;
