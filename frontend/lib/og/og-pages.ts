/**
 * Text of every Open Graph image (1200×630), made at build time by
 * app/og/[name]/route.tsx. Node only (reads the location data from disk).
 */

import { loadCityPage, loadStatePage } from "@/lib/data/build-locations";
import { plural } from "@/lib/search/totals";
import {
  LAUNCH_CITIES,
  LAUNCH_STATE_CODES,
  getState,
  stateAbbr,
} from "@/lib/us/locations";

export type OgText = { title: string; line: string };

/**
 * Default image (/og-image.png: home, hub and text pages) and the tool pages.
 * Names = PageMeta.og in lib/seo.ts (state "tx", city "tx-houston").
 */
const FIXED: Readonly<Record<string, OgText>> = {
  default: {
    title: "ZIP codes inside any radius",
    line: "Free US ZIP code maps, lists and Excel export",
  },
  "zip-code-map": {
    title: "US ZIP code map",
    line: "Search and explore ZIP code boundaries, free",
  },
  "zip-code-distance": {
    title: "ZIP code distance calculator",
    line: "Straight-line miles and km between ZIP codes",
  },
  "county-by-zip-code": {
    title: "County by ZIP code",
    line: "Find any ZIP code’s county, one or 1,000 at a time",
  },
};

/** "2,600 ZIP codes · map and full list" from a page's ZIP count. */
function countLine(zips: number): string {
  return `${plural(zips, "ZIP code")} · map and full list`;
}

/** Every image name with its text: fixed pages + launch states and cities with data. */
export function ogImages(): Map<string, OgText> {
  const out = new Map(Object.entries(FIXED));
  for (const st of LAUNCH_STATE_CODES) {
    const page = loadStatePage(st);
    const name = getState(st)?.name;
    if (page && name)
      out.set(st, {
        title: `${name} ZIP codes`,
        line: countLine(page.summary.zips),
      });
  }
  for (const city of LAUNCH_CITIES) {
    const page = loadCityPage(city.state, city.slug);
    if (page)
      out.set(`${city.state}-${city.slug}`, {
        title: `${city.name}, ${stateAbbr(city.state)} ZIP codes`,
        line: countLine(page.summary.zips),
      });
  }
  return out;
}
